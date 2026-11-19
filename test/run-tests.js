/**
 * AI-DebugTrace Test Suite
 * Comprehensive tests for debug core, analysis, tracing, reproduction, fixing, history, learning
 */

const { DebugCore } = require('../packages/debug-core/debug-core');
const path = require('path');
const fs = require('fs');
const os = require('os');

async function runTests() {
  console.log('🧪 Running AI-DebugTrace Tests...\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ ${message}`);
      passed++;
    } else {
      console.log(`  ❌ ${message}`);
      failed++;
    }
  }

  // Create a temp project directory for testing
  const testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aidebugtrace-test-'));
  console.log(`  📁 Test directory: ${testDir}`);

  try {
    // Test 1: Debug Core Initialization
    console.log('\n📦 Test Suite: Debug Core');
    const debug = new DebugCore({ projectPath: testDir });
    await debug.initialize();
    assert(debug.db !== null, 'Debug core initializes with database');

    // Test 2: Analyze Code
    const testFile = path.join(testDir, 'test-file.js');
    fs.writeFileSync(testFile, `
function processData(data) {
  const result = db.query("SELECT * FROM users WHERE id = " + data.id);
  return result.then(r => r).catch(e => {});
}
`);

    const analysis = await debug.analyze(testFile, {
      type: 'security',
      severity: 'high'
    });
    assert(analysis.bugId !== null, 'Analysis returns bug ID');
    assert(analysis.bugId.startsWith('bug_'), 'Bug ID has correct format');
    assert(Array.isArray(analysis.issues), 'Analysis returns issues array');
    assert(Array.isArray(analysis.recommendations), 'Analysis returns recommendations array');

    // Test 3: Trace Bug
    const trace = await debug.traceBug(analysis.bugId, { depth: 'medium' });
    assert(trace.bugId === analysis.bugId, 'Trace returns correct bug ID');
    assert(Array.isArray(trace.traces), 'Trace returns traces array');

    // Test 4: Generate Reproduction
    const reproduction = await debug.generateReproduction(analysis.bugId, {
      language: 'javascript'
    });
    assert(reproduction.bugId === analysis.bugId, 'Reproduction returns correct bug ID');
    assert(typeof reproduction.reproductionScript === 'string', 'Reproduction script is string');

    // Test 5: Fix Bug
    const fix = await debug.fixBug(analysis.bugId, { approach: 'conservative' });
    assert(fix.bugId === analysis.bugId, 'Fix returns correct bug ID');
    assert(fix.approach === 'conservative', 'Fix uses correct approach');
    assert(typeof fix.codeChange === 'string', 'Fix returns code change');

    // Test 6: History
    const history = await debug.showHistory(10);
    assert(Array.isArray(history), 'History returns array');
    assert(history.length > 0, 'History has entries');

    // Test 7: Add Learning
    const learning = await debug.addLearning('Test debugging pattern', {
      category: 'testing'
    });
    assert(learning.patternId !== null, 'Learning returns pattern ID');
    assert(learning.success === true, 'Learning marked as success');

    console.log('\n📊 Test Results:', { passed, failed });

    if (failed > 0) {
      process.exit(1);
    } else {
      console.log('🎉 All tests passed!');
    }
  } catch (e) {
    console.error('❌ Test suite error:', e.message);
    process.exit(1);
  } finally {
    // Cleanup
    debug.close();
    fs.rmSync(testDir, { recursive: true, force: true });
  }
}

runTests().catch(console.error);
