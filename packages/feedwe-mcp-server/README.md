# FeedWe 公众号/小红书/抖音/微博/Twitter/视频号全网内容实时监控 (`feedwe-mcp-server`)

[![npm version](https://img.shields.io/npm/v/feedwe-mcp-server.svg)](https://www.npmjs.com/package/feedwe-mcp-server)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js >= 18](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](https://nodejs.org/)

Official **Model Context Protocol (MCP)** server for **[FeedWe](https://feedwe.top)** — give Claude, Cursor, Windsurf, Codex, Trae, and any MCP-compatible AI agent real-time, read-only access to your monitored creators across **WeChat Official Accounts, Xiaohongshu (RedNote), Douyin, Weibo, Twitter (X), WeChat Channels**, and more platforms (continuously expanding):

- **WeChat Official Accounts (微信公众号)** — including on-demand full-text article fetching with clean HTML-to-text conversion
- **Xiaohongshu / RedNote (小红书)**
- **X (Twitter)**
- **Weibo (微博)**
- **Douyin (抖音)**
- **WeChat Channels (微信视频号)**

**Zero runtime dependencies** (pure Node.js 18+ native `fetch`). Ideal for daily AI briefings, competitor monitoring, industry research, and cross-platform signal tracking.

---

[中文说明](#中文说明) | [Get API Key (3-Day Free Trial)](https://feedwe.top/api-keys) | [AI Skill & Workflow Hub](https://feedwe.top/ai)

---

## Quick Start

### 1. Get Your FeedWe API Key

Sign up at **[feedwe.top/api-keys](https://feedwe.top/api-keys)** (new accounts include a **3-day free trial**) and generate a personal `fw_...` API key.

### 2. Connect Your AI Client

#### Claude Code (CLI)

```bash
claude mcp add feedwe -e FEEDWE_API_KEY="fw_your_api_key_here" -- npx -y feedwe-mcp-server
```

#### OpenAI Codex (CLI)

```bash
codex mcp add feedwe --env FEEDWE_API_KEY="fw_your_api_key_here" -- npx -y feedwe-mcp-server
```

#### Claude Desktop / Cursor / Windsurf / Trae / Cline (`mcp.json`)

Add to `claude_desktop_config.json`, `.cursor/mcp.json`, or your client's MCP configuration:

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

| Tool | Description | Endpoint |
| --- | --- | --- |
| `list_sources` | List all monitored creators/accounts and custom groups across 6 platforms | `GET /api/v1/sources` |
| `get_latest_contents` | Fetch latest cross-platform content stream with `platform`, `group`, `sourceId`, `q`, `since`, `hours`, `cursor` | `GET /api/v1/contents` |
| `search_contents` | Search monitored titles, summaries, and bodies by keyword | `GET /api/v1/contents?q=...` |
| `get_wechat_article_detail` | Fetch full text of a WeChat Official Account article (clean plain text by default to save tokens, or cleaned HTML) | `GET /api/v1/articles/detail` |
| `build_digest_bundle` | Auto-paginate up to 100 items within a time window and build a grouped Markdown briefing bundle | `GET /api/v1/contents` |

## Built-in Prompts

- `daily_briefing` — Generate a structured daily intelligence briefing (`group`, `hours`)
- `competitor_watch` — Track competitor product launches, pricing, and community signals (`group`, `keyword`, `hours`)

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `FEEDWE_API_KEY` | Yes | — | Personal API key from `https://feedwe.top/api-keys` |
| `FEEDWE_BASE_URL` | No | `https://feedwe.top` | Custom API base URL (for self-hosted instances) |

## Example Prompts

- *"Use FeedWe to build a daily briefing for my `AI资讯` group over the past 24 hours and highlight the top 3 signals."*
- *"Search my monitored WeChat and X accounts for anything mentioning `MCP` or `Agent` in the last 3 days."*
- *"Fetch the full text of that WeChat article and extract 5 key takeaways."*

---

## 中文说明

**[FeedWe](https://feedwe.top) 公众号/小红书/抖音/微博/Twitter/视频号全网内容实时监控** 官方轻量 MCP（Model Context Protocol）服务器。**零外部运行依赖**，基于 Node.js 18+ 原生 `fetch`，所有工具均为只读操作（已标注 `readOnlyHint: true`），让 Claude Desktop、Claude Code、Cursor、Windsurf、Codex、Trae 等 AI 客户端实时读取你在 FeedWe 监控的全网多平台创作者动态（持续扩展中）：

- 微信公众号（支持按需拉取完整正文并自动转干净纯文本，节省 Token）
- 小红书、X (Twitter)、微博、抖音、微信视频号

### 使用步骤

1. 前往 [FeedWe 控制台 → API 密钥](https://feedwe.top/api-keys) 生成个人密钥（新用户注册即送 **3 天免费试用**）。
2. 将上方 `npx -y feedwe-mcp-server` 配置加入你的 AI 客户端并填入 `FEEDWE_API_KEY`。
3. 直接对 AI 说：「用 FeedWe 帮我整理过去 24 小时全部监控账号的每日情报晨报」。

### 安全说明

- 本 MCP Server 仅向 `FEEDWE_BASE_URL`（默认 `https://feedwe.top`）发起只读 `GET` 请求，不写入本地文件，不收集或上传任何本地隐私数据。
- API Key 仅通过环境变量或 `--api-key` 传入，可随时在 [feedwe.top/api-keys](https://feedwe.top/api-keys) 一键重置或吊销。
