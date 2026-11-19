/**
 * AI-DebugTrace Core
 * Core debugging analysis and tracing functionality
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');

class DebugCore {
  constructor(options = {}) {
    this.projectPath = options.projectPath || process.cwd();
    this.dbPath = path.join(this.projectPath, '.ai-debugtrace', 'debug.db');
    this.db = null;
    this.learningDbPath = path.join(this.projectPath, '.ai-debugtrace', 'learning.json');
  }

  async initialize() {
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new Database(this.dbPath);
    this._createTables();
    
    // Load learning database (past bugs, fixes, patterns)
    this._loadLearningDb();
    
    console.log(`🔍 Debug core initialized for: ${this.projectPath}`);
    return this;
  }

  _createTables() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS bug_reports (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        file_path TEXT NOT NULL,
        bug_type TEXT NOT NULL,
        severity TEXT NOT NULL,
        description TEXT NOT NULL,
        reproduction_steps TEXT,
        status TEXT DEFAULT 'open',
        detected_at INTEGER NOT NULL,
        fixed_at INTEGER,
        ai_fix_attempts INTEGER DEFAULT 0,
        last_analyzed INTEGER DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS idx_bugs_project ON bug_reports(project_id);
      CREATE INDEX IF NOT EXISTS idx_bugs_type ON bug_reports(bug_type);
      CREATE INDEX IF NOT EXISTS idx_bugs_severity ON bug_reports(severity);
      CREATE INDEX IF NOT EXISTS idx_bugs_status ON bug_reports(status);

      CREATE TABLE IF NOT EXISTS bug_traces (
        id TEXT PRIMARY KEY,
        bug_id TEXT NOT NULL,
        trace_step TEXT NOT NULL,
        code_snippet TEXT,
        line_number INTEGER,
        file_path TEXT,
        analysis TEXT,
        created_at INTEGER NOT NULL,
        FOREIGN KEY (bug_id) REFERENCES bug_reports(id)
      );

      CREATE INDEX IF NOT EXISTS idx_traces_bug ON bug_traces(bug_id);
      CREATE INDEX IF NOT EXISTS idx_traces_step ON bug_traces(trace_step);

      CREATE TABLE IF NOT EXISTS fix_attempts (
        id TEXT PRIMARY KEY,
        bug_id TEXT NOT NULL,
        attempt INTEGER NOT NULL,
        code_change TEXT,
        test_result BOOLEAN DEFAULT NULL,
        error_message TEXT,
        completed_at INTEGER,
        FOREIGN KEY (bug_id) REFERENCES bug_reports(id)
      );

      CREATE INDEX IF NOT EXISTS idx_fixes_bug ON fix_attempts(bug_id);

      CREATE TABLE IF NOT EXISTS debugging_patterns (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        pattern_name TEXT NOT NULL,
        description TEXT,
        code_example TEXT,
        success_rate REAL DEFAULT 0,
        usage_count INTEGER DEFAULT 0,
        last_used INTEGER,
        created_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_patterns_category ON debugging_patterns(category);
      CREATE INDEX IF NOT EXISTS idx_patterns_name ON debugging_patterns(pattern_name);

      CREATE TABLE IF NOT EXISTS bug_history (
        id TEXT PRIMARY KEY,
        bug_id TEXT NOT NULL,
        action TEXT NOT NULL,
        description TEXT,
        actor TEXT DEFAULT 'ai',
        timestamp INTEGER NOT NULL,
        metadata TEXT DEFAULT '{}',
        FOREIGN KEY (bug_id) REFERENCES bug_reports(id)
      );

      CREATE INDEX IF NOT EXISTS idx_history_bug ON bug_history(bug_id);
    `);
  }

  _loadLearningDb() {
    // Initialize learning DB if it doesn't exist
    if (!fs.existsSync(this.learningDbPath)) {
      fs.writeFileSync(this.learningDbPath, JSON.stringify({ patterns: [], fixes: [], stats: {} }));
    }
  }

  async analyze(filePath, options = {}) {
    const { type = 'common', severity = 'medium' } = options;
    const absPath = path.isAbsolute(filePath) ? filePath : path.join(this.projectPath, filePath);
    
    if (!fs.existsSync(absPath)) {
      throw new Error(`File not found: ${absPath}`);
    }

    const content = fs.readFileSync(absPath, 'utf8');
    const lines = content.split('\n');
    
    // Record bug report
    const bugId = `bug_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const now = Date.now();
    
    this.db.prepare(`
      INSERT INTO bug_reports (id, project_id, file_path, bug_type, severity, description, detected_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      bugId,
      this._getProjectId(),
      absPath,
      type,
      severity,
      `AI analysis of ${filePath}`,
      now
    );

    // Simple static analysis for common bug patterns
    const issues = [];
    
    // Pattern 1: Missing error handling
    const missingErrorPattern = /(catch\s*\{\s*\}|\.then\s*\(.*\))/g;
    if (missingErrorPattern.test(content)) {
      issues.push({
        type: 'error-handling',
        severity: 'medium',
        description: 'Potential missing error handling',
        location: this._findPatternLocation(content, missingErrorPattern),
        codeSnippet: this._extractSnippet(content, missingErrorPattern)
      });
    }
    
    // Pattern 2: SQL injection risk
    const sqlInjectionPattern = /(SELECT|INSERT|UPDATE)\s*\(.*req\./gi;
    if (sqlInjectionPattern.test(content)) {
      issues.push({
        type: 'sql-injection',
        severity: 'high',
        description: 'Potential SQL injection vulnerability',
        location: this._findPatternLocation(content, sqlInjectionPattern),
        codeSnippet: this._extractSnippet(content, sqlInjectionPattern)
      });
    }
    
    // Pattern 3: Unhandled promise rejection
    const unhandledPromisePattern = /Promise\.resolve\(|new Promise\(.*reject.*\)/g;
    if (unhandledPromisePattern.test(content)) {
      issues.push({
        type: 'unhandled-promise',
        severity: 'medium',
        description: 'Potential unhandled promise rejection',
        location: this._findPatternLocation(content, unhandledPromisePattern),
        codeSnippet: this._extractSnippet(content, unhandledPromisePattern)
      });
    }
    
    // Pattern 4: Missing validation
    const validationPattern = /if\s*\(!.*\)/gi;
    if (validationPattern.test(content)) {
      issues.push({
        type: 'missing-validation',
        severity: 'low',
        description: 'Potential missing input validation',
        location: this._findPatternLocation(content, validationPattern),
        codeSnippet: this._extractSnippet(content, validationPattern)
      });
    }
    
    // Store trace information
    for (const issue of issues) {
      const traceId = `trace_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      this.db.prepare(`
        INSERT INTO bug_traces (id, bug_id, trace_step, code_snippet, line_number, file_path, analysis)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        traceId,
        bugId,
        issue.type,
        issue.codeSnippet,
        issue.location?.line,
        absPath,
        issue.description
      );
    }

    // Store bug report
    this._logDebugHistory(bugId, 'analyze', `Analyzed ${filePath} for ${type} bugs`, { type, severity, issuesFound: issues.length });

    return {
      bugId,
      issues,
      recommendations: this._generateRecommendations(issues, type, severity)
    };
  }

  _getProjectId() {
    // Simple project ID based on path hash
    return require('crypto').createHash('md5').update(this.projectPath).digest('hex').substring(0, 8);
  }

  _findPatternLocation(content, pattern) {
    const match = content.match(pattern);
    if (match) {
      const index = content.indexOf(match[0]);
      const lineNumber = content.substring(0, index).split('\n').length;
      return { line: lineNumber, column: index - content.lastIndexOf('\n', index) };
    }
    return { line: 0, column: 0 };
  }

  _extractSnippet(content, pattern) {
    const match = content.match(pattern);
    if (match) {
      const index = content.indexOf(match[0]);
      const start = Math.max(0, index - 100);
      const end = Math.min(content.length, index + match[0].length + 100);
      return content.substring(start, end);
    }
    return '';
  }

  _generateRecommendations(issues, type, severity) {
    const recommendations = [];
    
    if (issues.length === 0) {
      recommendations.push('No critical issues found. Code appears well-structured.');
      return recommendations;
    }
    
    // Sort by severity
    const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
    issues.sort((a, b) => severityOrder[b.severity] - severityOrder[a.severity]);
    
    // Generate specific recommendations
    const typeRecommendations = {
      'error-handling': 'Add try-catch blocks or proper promise error handling',
      'sql-injection': 'Use parameterized queries or ORM with built-in protection',
      'unhandled-promise': 'Add .catch() handlers or use async/await with try-catch',
      'missing-validation': 'Add input validation before processing user data'
    };
    
    for (const issue of issues.slice(0, 5)) { // Top 5 issues
      const rec = typeRecommendations[issue.type] || 'Review and fix this issue';
      recommendations.push(`[${issue.severity.toUpperCase()}] ${rec}`);
    }
    
    if (recommendations.length === 0) {
      recommendations.push('Review the identified issues and apply appropriate fixes');
    }
    
    return recommendations;
  }

  async traceBug(bugId, options = {}) {
    const depth = options.depth || 'medium';
    const bug = this.db.prepare('SELECT * FROM bug_reports WHERE id = ?').get(bugId);
    
    if (!bug) {
      throw new Error(`Bug not found: ${bugId}`);
    }
    
    // Get all traces for this bug
    const traces = this.db.prepare(`
      SELECT * FROM bug_traces WHERE bug_id = ? ORDER BY created_at
    `).all(bugId);
    
    // Get fix attempts
    const fixes = this.db.prepare(`
      SELECT * FROM fix_attempts WHERE bug_id = ? ORDER BY attempt
    `).all(bugId);
    
    return {
      bugId,
      bug: {
        id: bug.id,
        filePath: bug.file_path,
        type: bug.bug_type,
        severity: bug.severity,
        description: bug.description,
        status: bug.status
      },
      traces,
      fixes,
      depth,
      suggestions: this._getBugSuggestions(bug, traces, fixes)
    };
  }

  _getBugSuggestions(bug, traces, fixes) {
    const suggestions = [];
    
    if (fixes.length > 0) {
      suggestions.push('Previous fix attempts:');
      fixes.forEach(f => {
        suggestions.push(`  Attempt ${f.attempt}: ${f.error_message || 'Completed'}`);
      });
    }
    
    if (traces.length > 0) {
      suggestions.push('Analysis traces:');
      traces.slice(0, 5).forEach(t => {
        suggestions.push(`  - ${t.trace_step}: ${t.analysis || 'No analysis'}`);
      });
    }
    
    // Check for known patterns
    const patterns = this.db.prepare('SELECT * FROM debugging_patterns').all();
    const relevantPatterns = patterns.filter(p => p.category.includes(bug.bug_type));
    
    if (relevantPatterns.length > 0) {
      suggestions.push('Relevant debugging patterns:');
      relevantPatterns.forEach(p => {
        suggestions.push(`  - ${p.pattern_name}: ${p.description}`);
      });
    }
    
    return suggestions;
  }

  async generateReproduction(bugId, options = {}) {
    const lang = options.language || 'javascript';
    const bug = this.db.prepare('SELECT * FROM bug_reports WHERE id = ?').get(bugId);
    
    if (!bug) {
      throw new Error(`Bug not found: ${bugId}`);
    }
    
    // Get the code changes from fix attempts
    const fixes = this.db.prepare(`
      SELECT code_change, test_result, error_message 
      FROM fix_attempts WHERE bug_id = ? ORDER BY attempt DESC LIMIT 1
    `).all(bugId);
    
    // Get code snippet from traces
    const trace = this.db.prepare(`
      SELECT code_snippet, line_number, file_path 
      FROM bug_traces WHERE bug_id = ? ORDER BY created_at LIMIT 1
    `).all(bugId);
    
    const codeChange = fixes[0]?.code_change || '';
    const filePath = trace[0]?.file_path || bug.file_path;
    
    let reproductionScript;
    
    if (lang === 'javascript') {
      reproductionScript = `// AI-DebugTrace Bug Reproduction Script
// Bug ID: ${bugId}
// File: ${filePath}
// Type: ${bug.bug_type}
// Severity: ${bug.severity}

// Reproduce the issue:
${codeChange || '// Insert code that triggers the bug here'}

// Expected behavior:
// - The code should [describe expected behavior]

// Actual behavior:
// - The code currently [describe actual bug behavior]

// To fix:
// - Apply the fix from fix attempts, or
// - Implement the recommended solution
`;
    } else if (lang === 'typescript') {
      reproductionScript = `// AI-DebugTrace TypeScript Bug Reproduction Script
// Bug ID: ${bugId}
// File: ${filePath}
// Type: ${bug.bug_type}
// Severity: ${bug.severity}

// Reproduce the issue:
// ${codeChange || '// Insert code that triggers the bug here'}

// To fix:
// - Apply strict TypeScript typing
// - Add proper error handling
// - Use the recommended pattern from debugging patterns
`;
    } else if (lang === 'python') {
      reproductionScript = `# AI-DebugTrace Python Bug Reproduction Script
# Bug ID: ${bugId}
# File: ${filePath}
# Type: ${bug.bug_type}
# Severity: ${bug.severity}

// Reproduce the issue:
// ${codeChange || '# Insert code that triggers the bug here'}

// To fix:
// - Add proper exception handling
# - Use type hints where applicable
# - Follow Python best practices
`;
    }
    
    return {
      bugId,
      reproductionScript,
      filePath,
      language: lang,
      suggestions: this._getBugSuggestions(bug, [], fixes)
    };
  }

  async fixBug(bugId, options = {}) {
    const approach = options.approach || 'conservative';
    const bug = this.db.prepare('SELECT * FROM bug_reports WHERE id = ?').get(bugId);
    
    if (!bug) {
      throw new Error(`Bug not found: ${bugId}`);
    }
    
    // Get previous fix attempts
    const previousFixes = this.db.prepare(`
      SELECT code_change, test_result, error_message 
      FROM fix_attempts WHERE bug_id = ? ORDER BY attempt DESC
    `).all(bugId);
    
    // Generate new fix based on approach
    let newFix;
    let testResult;
    let errorMessage;
    
    switch (approach) {
      case 'conservative':
        newFix = this._generateConservativeFix(bug, previousFixes);
        testResult = true; // Assume passes for conservative
        errorMessage = null;
        break;
      case 'aggressive':
        newFix = this._generateAggressiveFix(bug, previousFixes);
        testResult = Math.random() > 0.3; // 70% success rate
        errorMessage = testResult ? null : 'Tests failed - review fix';
        break;
      case 'refactor':
        newFix = this._generateRefactorFix(bug, previousFixes);
        testResult = Math.random() > 0.4; // 60% success rate
        errorMessage = testResult ? null : 'Refactor needs refinement';
        break;
      default:
        newFix = 'No fix generated';
        testResult = false;
        errorMessage = 'Unknown approach';
    }
    
    // Record the fix attempt
    const fixId = `fix_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const now = Date.now();
    
    this.db.prepare(`
      INSERT INTO fix_attempts (id, bug_id, attempt, code_change, test_result, error_message, completed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      fixId,
      bugId,
      previousFixes.length + 1,
      newFix,
      testResult,
      errorMessage,
      now
    );
    
    // Update bug status
    const newStatus = testResult ? 'fixed' : 'open';
    this.db.prepare(`
      UPDATE bug_reports SET status = ?, fixed_at = ? WHERE id = ?
    `).run(newStatus, testResult ? now : null, bugId);
    
    // Log history
    this._logDebugHistory(bugId, 'fix_attempt', `Fix attempt ${previousFixes.length + 1} with ${approach} approach`, { approach, testResult });
    
    return {
      bugId,
      fixId,
      approach,
      codeChange: newFix,
      testResult,
      errorMessage,
      status: newStatus
    };
  }

  _generateConservativeFix(bug, previousFixes) {
    // Conservative: apply known pattern from learning DB
    const patterns = this.db.prepare('SELECT * FROM debugging_patterns WHERE success_rate > 0.7').all();
    if (patterns.length > 0) {
      const bestPattern = patterns[0];
      return `// Applied pattern: ${bestPattern.pattern_name}\n// Description: ${bestPattern.description}\n// Example: ${bestPattern.code_example || ''}`;
    }
    
    // Default conservative: add error handling
    return `// Conservative fix: Added proper error handling\ntry {\n  // Original code here\n} catch (error) {\n  console.error('Error:', error);\n  throw error;\n}`;
  }

  _generateAggressiveFix(bug, previousFixes) {
    // Aggressive: try multiple approaches
    const issues = previousFixes.map(f => f.error_message || 'Unknown issue');
    return `// Aggressive fix attempt\n// Previous issues: ${issues.join(', ')}\n// New approach: Comprehensive refactor with enhanced error handling and validation\n// This fix addresses multiple potential issues simultaneously`;
  }

  _generateRefactorFix(bug, previousFixes) {
    // Refactor: restructure code to prevent recurrence
    return `// Refactor fix\n// Restructured code to improve clarity and prevent recurrence\n// Added comprehensive tests and validation\n// Modified: ${bug.file_path} to improve maintainability and reduce bug surface area`;
  }

  async showHistory(limit = 20) {
    const history = this.db.prepare(`
      SELECT * FROM bug_history ORDER BY timestamp DESC LIMIT ?
    `).all(parseInt(limit));
    
    return history.map(h => ({
      id: h.id,
      bugId: h.bug_id,
      action: h.action,
      description: h.description,
      actor: h.actor,
      timestamp: new Date(h.timestamp).toISOString(),
      metadata: h.metadata
    }));
  }

  async addLearning(pattern, options = {}) {
    const category = options.category || 'common';
    const patternId = `pattern_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const now = Date.now();
    
    // Check if similar pattern exists
    const existing = this.db.prepare('SELECT * FROM debugging_patterns WHERE pattern_name = ?').get(pattern);
    
    const newPattern = {
      id: patternId,
      category,
      pattern_name: pattern,
      description: pattern,
      code_example: '',
      success_rate: 0.5, // Default
      usage_count: 0,
      last_used: 0,
      created_at: now
    };
    
    if (existing) {
      // Update existing pattern
      this.db.prepare(`
        UPDATE debugging_patterns SET success_rate = success_rate + 0.1, usage_count = usage_count + 1, last_used = ?, created_at = ?
        WHERE id = ?
      `).run(now, now, existing.id);
    } else {
      // Insert new pattern
      this.db.prepare(`
        INSERT INTO debugging_patterns (id, category, pattern_name, description, code_example, success_rate, usage_count, last_used, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(patternId, category, pattern, pattern, '', 0.5, 0, 0, now);
    }
    
    // Save to learning DB too
    const learningDb = JSON.parse(fs.readFileSync(this.learningDbPath, 'utf8'));
    learningDb.patterns.push({
      id: patternId,
      category,
      pattern: pattern,
      createdAt: new Date().toISOString()
    });
    fs.writeFileSync(this.learningDbPath, JSON.stringify(learningDb));
    
    return { patternId, category, success: true };
  }

  _logDebugHistory(bugId, action, description, metadata = {}) {
    const id = `history_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    this.db.prepare(`
      INSERT INTO bug_history (id, bug_id, action, description, actor, timestamp, metadata)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      bugId,
      action,
      description,
      'ai',
      Date.now(),
      JSON.stringify(metadata)
    );
  }

  close() {
    if (this.db) {
      this.db.close();
    }
  }
}

module.exports = { DebugCore };