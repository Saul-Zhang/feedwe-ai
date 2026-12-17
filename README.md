# FeedWe 公众号/小红书/抖音/微博/Twitter/视频号全网内容实时监控 — MCP Server & Agent Skill

[![npm version](https://img.shields.io/npm/v/feedwe-mcp-server.svg)](https://www.npmjs.com/package/feedwe-mcp-server)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Official open-source AI integration bundle for **[FeedWe](https://feedwe.top)** — connect Claude, Cursor, Windsurf, Codex, OpenClaw, Qoder, WorkBuddy, Trae, Dify, Coze, and n8n to your real-time monitored feeds across **WeChat Official Accounts, Xiaohongshu (RedNote), Douyin, Weibo, Twitter (X), WeChat Channels**, and more platforms (continuously expanding):

- **WeChat Official Accounts (微信公众号)** — including on-demand full-text article extraction
- **Xiaohongshu / RedNote (小红书)**
- **X (Twitter)**
- **Weibo (微博)**
- **Douyin (抖音)**
- **WeChat Channels (微信视频号)**

> Get your personal API key at **[feedwe.top/api-keys](https://feedwe.top/api-keys)** (new accounts include a **3-day free trial**).

---

## What's Inside

| Path | Description |
| --- | --- |
| [`packages/feedwe-mcp-server`](./packages/feedwe-mcp-server) | Official zero-dependency **MCP Server** (`npx -y feedwe-mcp-server`) with 5 read-only tools & 2 briefing prompts |
| [`skills/feedwe`](./skills/feedwe) | Standard **Agent Skill (`SKILL.md`)** + zero-dependency CLI helper for Claude Code, Cursor, Codex, OpenClaw, Trae, Antigravity |
| [`templates/dify-feedwe-openapi.yaml`](./templates/dify-feedwe-openapi.yaml) | OpenAPI 3.1 schema for one-click import into **Dify / Coze** |
| [`templates/n8n-daily-ai-digest.json`](./templates/n8n-daily-ai-digest.json) | Ready-to-import **n8n** workflow for automated daily AI briefings |
| [`server.json`](./server.json) | Official MCP Registry manifest (`2025-12-11` schema) |

---

## 1. Install via MCP (Claude / Cursor / Windsurf / Codex / Trae)

```bash
# Claude Code
claude mcp add feedwe -e FEEDWE_API_KEY="fw_your_api_key_here" -- npx -y feedwe-mcp-server

# Codex
codex mcp add feedwe --env FEEDWE_API_KEY="fw_your_api_key_here" -- npx -y feedwe-mcp-server
```

Or add to `claude_desktop_config.json` / `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "feedwe": {
      "command": "npx",
      "args": ["-y", "feedwe-mcp-server"],
      "env": {
        "FEEDWE_API_KEY": "fw_your_api_key_here"
      }
    }
  }
}
```

See [packages/feedwe-mcp-server/README.md](./packages/feedwe-mcp-server/README.md) for all tools, prompts, and Windows compatibility notes.

---

## 2. Install as an Agent Skill (`SKILL.md`)

```bash
# Via Vercel skills CLI (skills.sh)
npx skills add Saul-Zhang/feedwe-ai --skill feedwe
```

Or copy `skills/feedwe/` into your agent's skills directory (`~/.agents/skills/feedwe/`, `~/.claude/skills/feedwe/`, `~/.cursor/skills/feedwe/`, `~/.codex/skills/feedwe/`) and set `FEEDWE_API_KEY`.

You can also visit **[feedwe.top/ai](https://feedwe.top/ai)** for one-prompt automatic installation and personal ZIP downloads.

---

## 3. 中文简介

**FeedWe 公众号/小红书/抖音/微博/Twitter/视频号全网内容实时监控** 是一款全网多平台内容监控与情报聚合工具（持续接入更多平台）。本公开仓库提供官方零依赖 **MCP Server**、标准 **Agent Skill (`SKILL.md`)** 以及 **Dify / 扣子 / TRAE 轻量版 OpenAPI** 和 **n8n 每日晨报工作流模板**。

- 所有接口均为**只读**请求，仅访问 `https://feedwe.top`，零第三方运行依赖（Node.js 18+ 原生 `fetch`）。
- 前往 [https://feedwe.top/api-keys](https://feedwe.top/api-keys) 注册即可领取 **3 天免费试用**并生成 API Key。
- 适合高频场景：每日跨平台 AI 情报晨报、竞品与行业动态追踪、关键词检索、微信公众号长文精读。

---

## Security & Privacy

- Read-only API access only — never writes to or modifies external social accounts.
- Zero runtime npm dependencies — easy to audit every line of source code.
- Never commit `config.json` or `.env` containing your `FEEDWE_API_KEY`.

## License

[MIT](./LICENSE)
