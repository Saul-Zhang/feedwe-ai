#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = resolve(SCRIPT_DIR, '..');
const DEFAULT_BASE_URL = 'https://feedwe.top';

const PLATFORM_LABELS = {
  WECHAT: '微信公众号',
  XIAOHONGSHU: '小红书',
  X: 'X',
  WEIBO: '微博',
  DOUYIN: '抖音',
  WECHAT_CHANNEL: '微信视频号',
};

function loadLocalConfig() {
  const result = { apiKey: '', baseUrl: '' };

  const configPath = resolve(SKILL_DIR, 'config.json');
  if (existsSync(configPath)) {
    try {
      const parsed = JSON.parse(readFileSync(configPath, 'utf8'));
      if (typeof parsed.apiKey === 'string') result.apiKey = parsed.apiKey.trim();
      if (typeof parsed.baseUrl === 'string') result.baseUrl = parsed.baseUrl.trim();
    } catch {
      // ignore malformed local config
    }
  }

  const envPath = resolve(SKILL_DIR, '.env');
  if (existsSync(envPath)) {
    try {
      const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq <= 0) continue;
        const key = trimmed.slice(0, eq).trim();
        const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
        if (key === 'FEEDWE_API_KEY' && !result.apiKey) result.apiKey = val;
        if (key === 'FEEDWE_BASE_URL' && !result.baseUrl) result.baseUrl = val;
      }
    } catch {
      // ignore malformed .env
    }
  }

  return result;
}

function getConfig() {
  const local = loadLocalConfig();
  return {
    apiKey: (process.env.FEEDWE_API_KEY || local.apiKey || '').trim(),
    baseUrl: (process.env.FEEDWE_BASE_URL || local.baseUrl || DEFAULT_BASE_URL).trim().replace(/\/+$/, ''),
  };
}

function parseFlags(argv) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const eq = token.indexOf('=');
      if (eq !== -1) {
        flags[token.slice(2, eq)] = token.slice(eq + 1);
      } else {
        const next = argv[i + 1];
        if (next && !next.startsWith('--')) {
          flags[token.slice(2)] = next;
          i += 1;
        } else {
          flags[token.slice(2)] = 'true';
        }
      }
    } else {
      positional.push(token);
    }
  }
  return { flags, positional };
}

function htmlToPlainText(html, maxChars = 12000) {
  if (!html || typeof html !== 'string') return '';
  let text = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|section|h[1-6]|li|blockquote|tr|article)>/gi, '\n')
    .replace(/<(li)[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, '');

  const entities = {
    '&nbsp;': ' ',
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
  };
  text = text.replace(/&[a-zA-Z#0-9]+;/g, (entity) => {
    const lower = entity.toLowerCase();
    if (entities[lower]) return entities[lower];
    const dec = /^&#(\d+);$/.exec(lower);
    if (dec) return String.fromCodePoint(Number(dec[1]));
    const hex = /^&#x([0-9a-f]+);$/.exec(lower);
    if (hex) return String.fromCodePoint(Number.parseInt(hex[1], 16));
    return entity;
  });

  text = text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  if (maxChars > 0 && text.length > maxChars) {
    return `${text.slice(0, maxChars)}\n\n...(正文已截断，原文共 ${text.length} 字符)`;
  }
  return text;
}

async function apiGet(path, query = {}) {
  const { apiKey, baseUrl } = getConfig();
  if (!apiKey || apiKey === 'YOUR_FEEDWE_API_KEY') {
    throw new Error(`未配置 FEEDWE_API_KEY。请前往 ${baseUrl}/api-keys 获取密钥，并在环境变量或 config.json 中配置。`);
  }

  const url = new URL(`${baseUrl}${path}`);
  for (const [key, val] of Object.entries(query)) {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      url.searchParams.set(key, String(val).trim());
    }
  }

  const response = await fetch(url.toString(), {
    headers: {
      'x-api-key': apiKey,
      Accept: 'application/json',
      'User-Agent': 'feedwe-skill/1.0.0',
    },
  });

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.error || `HTTP ${response.status}`);
  }
  return body;
}

function resolveSince(flags) {
  if (flags.since) return flags.since;
  if (flags.hours) {
    const hours = Math.min(24 * 30, Math.max(1, Number(flags.hours) || 24));
    return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
  }
  return undefined;
}

function formatDigest(items, hours, platform, group) {
  const header = [
    `# FeedWe 跨平台内容资料包（最近 ${hours} 小时）`,
    `- 平台：${platform || '全部 6 大平台'} | 分组：${group || '全部分组'} | 共 ${items.length} 条`,
    '',
  ];
  if (items.length === 0) return `${header.join('\n')}暂无新内容。`;

  const grouped = new Map();
  for (const item of items) {
    const key = item?.source?.groupName || '未分组';
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(item);
  }

  const chunks = [];
  for (const [groupName, list] of grouped.entries()) {
    const lines = [`## 分组：${groupName}（${list.length} 条）`, ''];
    for (const item of list) {
      const label = PLATFORM_LABELS[item.platform] || item.platform;
      const rawSnippet = (item.body || item.summary || '').replace(/\s+/g, ' ').trim();
      const snippet = rawSnippet.slice(0, 260);
      lines.push(`### [${label} · ${item.source?.name || '未知'}] ${item.title}`);
      lines.push(`- ID: \`${item.id}\` | 时间: ${item.publishedAtBeijing || item.publishedAt}`);
      lines.push(`- 链接: ${item.url}`);
      if (snippet) lines.push(`- 摘要: ${snippet}${rawSnippet.length > 260 ? '...' : ''}`);
      if (item.detail?.quotedText) {
        const who = item.detail.quotedUserName ? `@${item.detail.quotedUserName}` : '原帖';
        lines.push(`- 引用 ${who}: ${item.detail.quotedText.replace(/\s+/g, ' ').trim().slice(0, 180)}`);
      }
      lines.push('');
    }
    chunks.push(lines.join('\n'));
  }

  return `${header.join('\n')}\n${chunks.join('\n')}`.trim();
}

function printHelp() {
  console.log([
    'FeedWe Agent Skill CLI (v1.0.0)',
    '',
    'Commands:',
    '  sources  [--platform WECHAT,X] [--group 分组名] [--include-inactive]',
    '  latest   [--hours 24] [--since YYYY-MM-DD] [--platform ...] [--group ...] [--limit 20]',
    '  search   <keyword> [--hours 72] [--platform ...] [--group ...] [--limit 20]',
    '  digest   [--hours 24] [--platform ...] [--group ...] [--max 50]',
    '  article  --id <articleId> | --url <articleUrl> [--format text|html] [--max-chars 12000]',
  ].join('\n'));
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === '-h' || command === '--help') {
    printHelp();
    return;
  }

  const { flags, positional } = parseFlags(rest);

  switch (command) {
    case 'sources': {
      const data = await apiGet('/api/v1/sources', {
        platform: flags.platform,
        group: flags.group,
        includeInactive: flags['include-inactive'] ? '1' : undefined,
      });
      console.log(JSON.stringify(data, null, 2));
      break;
    }
    case 'latest': {
      const data = await apiGet('/api/v1/contents', {
        platform: flags.platform,
        group: flags.group,
        sourceId: flags['source-id'] || flags.sourceId,
        q: flags.q,
        since: resolveSince(flags),
        limit: flags.limit || '20',
        cursor: flags.cursor,
      });
      console.log(JSON.stringify(data, null, 2));
      break;
    }
    case 'search': {
      const keyword = (positional.join(' ') || flags.q || flags.query || '').trim();
      if (!keyword) throw new Error('请提供搜索关键词，例如：node scripts/feedwe.mjs search "AI Agent"');
      const data = await apiGet('/api/v1/contents', {
        q: keyword,
        platform: flags.platform,
        group: flags.group,
        since: resolveSince(flags),
        limit: flags.limit || '20',
      });
      console.log(JSON.stringify(data, null, 2));
      break;
    }
    case 'digest': {
      const hours = Math.min(168, Math.max(1, Number(flags.hours) || 24));
      const maxItems = Math.min(100, Math.max(1, Number(flags.max) || 50));
      const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
      const items = [];
      let cursor = undefined;
      let pages = 0;

      while (items.length < maxItems && pages < 4) {
        const page = await apiGet('/api/v1/contents', {
          platform: flags.platform,
          group: flags.group,
          since,
          limit: String(Math.min(50, maxItems - items.length)),
          cursor,
        });
        const batch = Array.isArray(page?.items) ? page.items : [];
        items.push(...batch);
        pages += 1;
        if (!page?.hasMore || !page?.nextCursor) break;
        cursor = page.nextCursor;
      }

      console.log(formatDigest(items, hours, flags.platform, flags.group));
      break;
    }
    case 'article': {
      const id = flags.id || positional[0];
      const url = flags.url;
      if (!id && !url) throw new Error('请提供 --id 或 --url 参数');
      const detail = await apiGet('/api/v1/articles/detail', { id, url });
      if (flags.format === 'html') {
        console.log(JSON.stringify(detail, null, 2));
      } else {
        const maxChars = Number(flags['max-chars']) || 12000;
        console.log(
          JSON.stringify(
            {
              id: detail.id,
              title: detail.title,
              accountName: detail.accountName,
              author: detail.author,
              publishDate: detail.publishDate,
              url: detail.url,
              text: htmlToPlainText(detail.html, maxChars),
            },
            null,
            2,
          ),
        );
      }
      break;
    }
    default:
      throw new Error(`未知命令: ${command}（运行 --help 查看可用命令）`);
  }
}

main().catch((err) => {
  console.error(`[feedwe-skill] ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
