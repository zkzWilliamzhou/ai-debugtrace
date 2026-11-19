/**
 * AI-DebugTrace MCP Server
 * Model Context Protocol server for AI-powered debugging and bug tracing
 */

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { CallToolRequestSchema, ListToolsRequestSchema } = require('@modelcontextprotocol/sdk/types.js');
const { DebugCore } = require('../debug-core/debug-core');

class AIDebugTraceMCPServer {
  constructor(options = {}) {
    this.debugCore = new DebugCore({ projectPath: options.projectPath || process.cwd() });
    this.server = new Server(
      {
        name: 'ai-debugtrace',
        version: '1.0.0'
      },
      {
        capabilities: {
          tools: {}
        }
      }
    );

    this._setupTools();
  }

  _setupTools() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        // Analysis
        {
          name: 'debug_analyze',
          description: 'Analyze code for potential bugs',
          inputSchema: {
            type: 'object',
            properties: {
              file: { type: 'string', description: 'File path to analyze' },
              type: { type: 'string', enum: ['common', 'logic', 'performance', 'security'], default: 'common' },
              severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'], default: 'medium' }
            },
            required: ['file']
          }
        },
        // Trace
        {
          name: 'debug_trace',
          description: 'Trace a bug through codebase',
          inputSchema: {
            type: 'object',
            properties: {
              bugId: { type: 'string', description: 'Bug ID to trace' },
              depth: { type: 'string', enum: ['shallow', 'medium', 'deep'], default: 'medium' }
            },
            required: ['bugId']
          }
        },
        // Reproduce
        {
          name: 'debug_reproduce',
          description: 'Generate reproduction script for bug',
          inputSchema: {
            type: 'object',
            properties: {
              bugId: { type: 'string', description: 'Bug ID' },
              language: { type: 'string', enum: ['javascript', 'typescript', 'python'], default: 'javascript' }
            },
            required: ['bugId']
          }
        },
        // Fix
        {
          name: 'debug_fix',
          description: 'AI-assisted bug fixing',
          inputSchema: {
            type: 'object',
            properties: {
              bugId: { type: 'string', description: 'Bug ID to fix' },
              approach: { type: 'string', enum: ['conservative', 'aggressive', 'refactor'], default: 'conservative' }
            },
            required: ['bugId']
          }
        },
        // History
        {
          name: 'debug_history',
          description: 'Show debug history and learnings',
          inputSchema: {
            type: 'object',
            properties: {
              limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 }
            }
          }
        },
        // Learn
        {
          name: 'debug_learn',
          description: 'Add a new debugging pattern/learning',
          inputSchema: {
            type: 'object',
            properties: {
              pattern: { type: 'string', description: 'Debugging pattern description' },
              category: { type: 'string', default: 'common' }
            },
            required: ['pattern']
          }
        }
      ]
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        await this.debugCore.initialize();

        switch (name) {
          case 'debug_analyze': {
            const result = await this.debugCore.analyze(args.file, {
              type: args.type,
              severity: args.severity
            });
            return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
          }

          case 'debug_trace': {
            const result = await this.debugCore.traceBug(args.bugId, {
              depth: args.depth
            });
            return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
          }

          case 'debug_reproduce': {
            const result = await this.debugCore.generateReproduction(args.bugId, {
              language: args.language
            });
            return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
          }

          case 'debug_fix': {
            const result = await this.debugCore.fixBug(args.bugId, {
              approach: args.approach
            });
            return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
          }

          case 'debug_history': {
            const history = await this.debugCore.showHistory(args.limit);
            return { content: [{ type: 'text', text: JSON.stringify(history, null, 2) }] };
          }

          case 'debug_learn': {
            const result = await this.debugCore.addLearning(args.pattern, {
              category: args.category
            });
            return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
          }

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [{ type: 'text', text: `Error: ${error.message}` }],
          isError: true
        };
      }
    });
  }

  async start() {
    await this.debugCore.initialize();

    const transport = new StdioServerTransport();
    await this.server.connect(transport);

    console.error('🔍 AI-DebugTrace MCP Server started');
  }
}

async function startMCPServer(port = 3033, dev = false) {
  const server = new AIDebugTraceMCPServer({ projectPath: process.cwd() });
  await server.start();
}

module.exports = { AIDebugTraceMCPServer, startMCPServer };
