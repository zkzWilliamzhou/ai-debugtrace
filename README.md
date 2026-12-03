# AI-DebugTrace - AI-Powered Debugging & Problem-Tracing System

> **Install note (2026-12-03):** this project is not yet published to npm/PyPI. Source version is 1.0.0. Install directly from GitHub until the first registry release.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

AI-powered debugging tool that enables AI Agents to understand and fix complex bugs, supporting cross-language, cross-framework deep debugging.

## 🚀 Core Value

- **AI Agent Debugging Superpower** - Automatic bug root cause analysis
- **Cross-Project Bug Tracing** - Debug history knowledge base
- **Bug Pattern Recognition** - Identify common AI mistake types
- **Debug Strategy Engine** - Match best debugging approach for different bug types
- **Reproduction Environment Generation** - Automatically generate bug reproduction scripts
- **Fix Verification** - Automatically verify fix effectiveness

## 📦 Installation

```bash
npm install -g github:zkzWilliamzhou/ai-debugtrace
```

## 🔧 Usage Examples

```bash
# Start MCP server
ai-debugtrace server

# Analyze code for potential bugs
ai-debugtrace analyze src/auth/user.js --type security --severity high

# Trace a bug
ai-debugtrace trace bug_123456 --depth deep

# Generate reproduction script
ai-debugtrace reproduce bug_123456 --language typescript

# AI-assisted fix
ai-debugtrace fix bug_123456 --approach conservative

# View debug history
ai-debugtrace history --limit 20

# Add debug pattern
ai-debugtrace learn "JWT token expiration handling" --category authentication
```

## 📋 CLI Commands

| Command | Description |
|---------|-------------|
| `server` | Start MCP debug trace server |
| `analyze <file>` | Analyze code for potential bugs |
| `trace <bugId>` | Trace a bug through codebase |
| `reproduce <bugId>` | Generate reproduction script for bug |
| `fix <bugId>` | AI-assisted bug fixing |
| `history` | Show debug history and learnings |
| `learn <pattern>` | Add a new debugging pattern/learning |
| `dashboard` | Open debug analytics dashboard |

## 🔌 MCP Integration

Add to your Cursor/Claude Code/Windsurf MCP configuration:

```json
{
  "mcpServers": {
    "ai-debugtrace": {
      "command": "npx",
      "args": ["-y", "ai-debugtrace"],
      "env": {}
    }
  }
}
```

## 🛡️ Security

- No hardcoded secrets or API keys
- Uses stdio transport for MCP (no external HTTP endpoints)
- MIT License (permissive)
- Conservative fix approach as default (safer)

## 📜 License

MIT License

## 🗺️ Roadmap

- [ ] LLM-powered root cause analysis
- [ ] Cross-language debugging (JavaScript, TypeScript, Python, Go, Rust)
- [ ] Automated PR generation for bug fixes
- [ ] Debug pattern sharing across teams
- [ ] Integration with CI/CD pipelines
- [ ] Real-time debugging dashboard