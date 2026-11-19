#!/usr/bin/env node
/**
 * AI-DebugTrace - AI-Powered Debugging & Problem-Tracing System
 * Main CLI Entry Point
 */

const { Command } = require('commander');
const { startMCPServer } = require('../packages/mcp-tools/mcp-server');
const { DebugCore } = require('../packages/debug-core/debug-core');

const program = new Command();

program
  .name('ai-debugtrace')
  .description('AI-Powered Debugging & Problem-Tracing System for AI-Assisted Development')
  .version('1.0.0');

program
  .command('server')
  .description('Start MCP debug trace server')
  .option('-p, --port <port>', 'Port to run server on', '3033')
  .option('--dev', 'Development mode')
  .action(async (options) => {
    console.log('🔍 Starting AI-DebugTrace MCP Server...');
    await startMCPServer(parseInt(options.port), options.dev);
  });

program
  .command('analyze')
  .description('Analyze code for potential bugs')
  .argument('<file>', 'File to analyze')
  .option('--type <type>', 'Bug type: common, logic, performance, security', 'common')
  .option('--severity <severity>', 'Severity: low, medium, high, critical', 'medium')
  .action(async (file, options) => {
    const debug = new DebugCore({ projectPath: process.cwd() });
    await debug.initialize();
    await debug.analyze(file, options);
  });

program
  .command('trace')
  .description('Trace a bug through codebase')
  .argument('<bugId>', 'Bug ID to trace')
  .option('--depth <depth>', 'Trace depth: shallow, medium, deep', 'medium')
  .action(async (bugId, options) => {
    const debug = new DebugCore({ projectPath: process.cwd() });
    await debug.initialize();
    await debug.traceBug(bugId, options);
  });

program
  .command('reproduce')
  .description('Generate reproduction script for bug')
  .argument('<bugId>', 'Bug ID')
  .option('--language <lang>', 'Language: javascript, typescript, python', 'javascript')
  .action(async (bugId, options) => {
    const debug = new DebugCore({ projectPath: process.cwd() });
    await debug.initialize();
    await debug.generateReproduction(bugId, options);
  });

program
  .command('fix')
  .description('AI-assisted bug fixing')
  .argument('<bugId>', 'Bug ID to fix')
  .option('--approach <approach>', 'Fix approach: conservative, aggressive, refactor', 'conservative')
  .action(async (bugId, options) => {
    const debug = new DebugCore({ projectPath: process.cwd() });
    await debug.initialize();
    await debug.fixBug(bugId, options);
  });

program
  .command('history')
  .description('Show debug history and learnings')
  .option('--limit <limit>', 'Number of entries', '20')
  .action(async (options) => {
    const debug = new DebugCore({ projectPath: process.cwd() });
    await debug.initialize();
    await debug.showHistory(options.limit);
  });

program
  .command('learn')
  .description('Add a new debugging pattern/learning')
  .argument('<pattern>', 'Debugging pattern description')
  .option('--category <category>', 'Category: authentication, api, database, frontend, performance', 'common')
  .action(async (pattern, options) => {
    const debug = new DebugCore({ projectPath: process.cwd() });
    await debug.initialize();
    await debug.addLearning(pattern, options);
  });

program
  .command('dashboard')
  .description('Open debug analytics dashboard')
  .action(async () => {
    console.log('📊 Opening AI-DebugTrace dashboard...');
    // Would open a browser or start a UI server
  });

program.parse(process.argv);

if (!process.argv.slice(2).length) {
  console.log('🔍 Starting AI-DebugTrace MCP Server on default port 3033...');
  startMCPServer(3033, false);
}