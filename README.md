# ChatGPT Local MCP

A Windows local MCP server for coding agents. It uses OpenAI's Sign in with ChatGPT DevKit for OAuth and eligible ChatGPT plan requests. Chat history, projects, pins, supplied file contents, and skill/plugin context are stored separately on this computer in `%LOCALAPPDATA%\ChatGPTLocalMCP` (or `CHATGPT_MCP_DATA_DIR`). They do not appear in the ChatGPT website sidebar.

The OpenAI DevKit currently uses a noncommercial license. Keep the included license notices when using or distributing this server, and do not use the DevKit code commercially without a separate license from OpenAI.

## Build

Requirements: Windows, Node.js 22.12+, npm.

```powershell
npm install
npm run build
```

Build output is in `dist/`. The MCPB bundle contents are assembled in `bundle/`; the `.mcpb` file is `dist/chatgpt-local-mcp.mcpb` after packaging.

## Connect an account and view history

Add the server to a coding agent, then call `open_dashboard` or `connect_chatgpt`. Sign-in opens the system browser at OpenAI. Use the ChatGPT account's usual login option there, including Google if that account is configured with Google sign-in, and approve ChatGPT plan usage if offered. Eligible plan usage and available models depend on the account and OpenAI's current terms.

The local dashboard opens at `http://127.0.0.1:43127`. Recent chats, projects, messages, pin state, and attachments are visible there. MCP tools can also list and read local chats. There is no supported API access to ChatGPT website conversations or projects.

## MCP tools

- `open_dashboard`, `connect_chatgpt`
- `new_chat`, `send_prompt`, `list_recent_chats`, `get_chat`
- `create_project`, `list_recent_projects`, `pin_chat`
- `attach_file` (text content supplied by the agent)
- `add_prompt_context` (supplied plugin or `@skill` text; does not install or execute ChatGPT plugins)
- `copy_response` (copies a saved answer to the Windows clipboard)

## Quick start

The fastest setup is to give this repository URL to the coding agent where you want to use the MCP:

```text
https://github.com/abdurrahmanmahir6-hue/ChatGPT-MCP.git
```

Copy the URL above and send your agent a request like this (replace the agent name):

```text
Add this repository as a local stdio MCP server in [Codex / Claude Code / OpenCode / Antigravity / your agent]:
https://github.com/abdurrahmanmahir6-hue/ChatGPT-MCP.git

Read the repository README. On Windows, clone the repo, run npm install and npm run build, then register the built dist/index.js with this agent using its supported MCP configuration. Use the correct absolute path and the agent's documented config format. Show me where you added it and how to restart or reload the agent. Do not commit or push changes.
```

This server currently requires Windows and Node.js 22.12 or later. After the agent has added it, ask the agent to call `open_dashboard` or `connect_chatgpt` to sign in.

## Manual stdio configuration

If you prefer to configure it yourself, first clone the repository and build it:

```powershell
git clone https://github.com/abdurrahmanmahir6-hue/ChatGPT-MCP.git
cd ChatGPT-MCP
npm install
npm run build
```

Then register the built `dist/index.js` as a local stdio MCP server in your coding agent. The exact configuration file and key names vary by agent; use its MCP setup instructions. The common server entry has this shape (replace the path with the absolute path to your clone):

```json
{
  "mcpServers": {
    "chatgpt-local": {
      "command": "node",
      "args": ["D:/path/to/ChatGPT-MCP-Server/dist/index.js"]
    }
  }
}
```

Restart or reload the coding agent after saving its MCP configuration. For Claude Desktop, install the generated MCPB file from `dist/chatgpt-local-mcp.mcpb` instead.

## Local data and credentials

Conversation history is stored as `history.json` in the data directory. ChatGPT OAuth credentials use Windows DPAPI through the current Windows account. The dashboard binds only to IPv4 loopback and accepts requests with its own local origin.

OpenAI-authored Sign in with ChatGPT DevKit code is in `vendor/siwc-local` and is covered by the included `LICENSE.SIWC` and package license. Review those terms before redistribution.
