# FeedWe 公众号/小红书/抖音/微博/Twitter/视频号全网内容实时监控 (`feedwe-mcp-server`)

[![npm version](https://img.shields.io/npm/v/feedwe-mcp-server.svg)](https://www.npmjs.com/package/feedwe-mcp-server)
[![Glama MCP server](https://glama.ai/mcp/servers/Saul-Zhang/feedwe-ai/badge)](https://glama.ai/mcp/servers/Saul-Zhang/feedwe-ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js >= 18](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](https://nodejs.org/)

Official **Model Context Protocol (MCP)** server for **[FeedWe](https://feedwe.top)** — give Claude, Cursor, Windsurf, Codex, Qoder, WorkBuddy, Cherry Studio, Trae, Dify, and any MCP-compatible AI agent real-time, read-only access to your monitored creators across **WeChat Official Accounts, Xiaohongshu (RedNote), Douyin, Weibo, Twitter (X), WeChat Channels**, and more platforms (continuously expanding):

- **WeChat Official Accounts (微信公众号)** — including on-demand single or batch (up to 5) full-text article fetching with clean HTML-to-text conversion
- **Xiaohongshu / RedNote (小红书)**
- **Douyin (抖音)**
- **Weibo (微博)**
- **Twitter / X**
- **WeChat Channels (微信视频号)**

Supports **both Remote Streamable HTTP (`https://feedwe.top/api/mcp`, zero install)** and **local `stdio` (`npx -y feedwe-mcp-server`, zero runtime dependencies)**.

---

[中文说明](#中文说明) | [Get API Key (3-Day Free Trial)](https://feedwe.top/api-keys) | [AI Skill & Workflow Hub](https://feedwe.top/ai)

---

## Quick Start

### 1. Get Your FeedWe API Key

Sign up at **[feedwe.top/api-keys](https://feedwe.top/api-keys)** (new accounts include a **3-day free trial**) and generate a personal `fw_...` API key.

### 2. Connect Your AI Client

#### Option A: Remote Streamable HTTP (Recommended — No Node.js Required)

For **Cherry Studio, Cursor, Claude Code, Dify, TRAE Lite, Windsurf**, or any Streamable HTTP MCP client:

```json
{
  "mcpServers": {
    "feedwe": {
      "type": "streamable-http",
      "url": "https://feedwe.top/api/mcp",
      "headers": {
        "x-api-key": "fw_your_api_key_here"
      }
    }
  }
}
```

*(Also accepts `Authorization: Bearer fw_your_api_key_here`.)*

#### Option B: Local `stdio` via `npx`

**Claude Code (CLI):**

```bash
claude mcp add feedwe -e FEEDWE_API_KEY="fw_your_api_key_here" -- npx -y feedwe-mcp-server
```

**OpenAI Codex (CLI):**

```bash
codex mcp add feedwe --env FEEDWE_API_KEY="fw_your_api_key_here" -- npx -y feedwe-mcp-server
```

**Claude Desktop / Cursor / Windsurf / Trae / Cline (`mcp.json`):**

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

> **Windows tip**: If your client fails to spawn `npx` directly, use `"command": "cmd"` and `"args": ["/c", "npx", "-y", "feedwe-mcp-server"]`.

---

## Available Tools (All Read-Only)

| Tool | Description |
| --- | --- |
| `check_connection` | Verify API key connectivity, summarize active source counts by platform & group, or return free-trial setup guidance |
| `list_sources` | List all monitored creators/accounts and custom groups across all platforms |
| `get_latest_contents` | Fetch latest multi-platform content stream with `platform`, `group`, `sourceId`, **`sourceName`** (fuzzy creator match), `q`, `since`, `hours`, `cursor` |
| `search_contents` | Search monitored titles, summaries, and bodies by keyword |
| `get_wechat_article_detail` | Fetch full text of a single or batch (up to 5 via `ids`) WeChat Official Account articles (clean plain text by default to save tokens, or cleaned HTML) |
| `build_digest_bundle` | Auto-paginate up to 100 items within a time window and build a grouped Markdown briefing bundle with Beijing time window, platform counts, `sourceName`, and `maxSnippetChars` |

## Built-in Prompts

- `daily_briefing` — Generate a structured daily intelligence briefing (`group`, `hours`)
- `competitor_watch` — Track competitor product launches, pricing, and community signals (`group`, `keyword`, `hours`)

## Environment Variables (`stdio` mode)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `FEEDWE_API_KEY` | Yes | — | Personal API key from `https://feedwe.top/api-keys` |
| `FEEDWE_BASE_URL` | No | `https://feedwe.top` | Custom API base URL (for self-hosted instances) |

---

## 中文说明

**[FeedWe](https://feedwe.top) 公众号/小红书/抖音/微博/Twitter/视频号全网内容实时监控** 官方轻量 MCP（Model Context Protocol）服务器。**零外部运行依赖**，所有工具均为只读操作（已标注 `readOnlyHint: true`），同时支持 **免安装远程 Streamable HTTP (`https://feedwe.top/api/mcp`)** 与 **本地 `npx` (`stdio`)** 两种接入方式。

### 使用步骤

1. 前往 [FeedWe 控制台 → API 密钥](https://feedwe.top/api-keys) 生成个人密钥（新用户注册即送 **3 天免费试用**）。
2. 在 AI 客户端填入远程 URL `https://feedwe.top/api/mcp`（Header `x-api-key`）或本地 `npx -y feedwe-mcp-server`。
3. 直接对 AI 说：「用 FeedWe 帮我整理过去 24 小时全部监控账号的每日情报晨报」或「查一下我关注的 XX 公众号最近 3 天发了什么」。
