export const DEFAULT_BASE_URL = 'https://feedwe.top';

export const SUPPORTED_PLATFORMS = [
  'WECHAT',
  'XIAOHONGSHU',
  'X',
  'WEIBO',
  'DOUYIN',
  'WECHAT_CHANNEL',
];

export const PLATFORM_LABELS = {
  WECHAT: '微信公众号',
  XIAOHONGSHU: '小红书',
  X: 'X',
  WEIBO: '微博',
  DOUYIN: '抖音',
  WECHAT_CHANNEL: '微信视频号',
};

const HTML_ENTITY_MAP = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&mdash;': '—',
  '&ndash;': '–',
  '&hellip;': '…',
};

/**
 * 将清洗后的公众号 HTML 转为适合 LLM 阅读的纯文本，大幅节省 Token。
 */
export function htmlToPlainText(html, maxChars = 12000) {
  if (!html || typeof html !== 'string') return '';

  let text = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|section|h[1-6]|li|blockquote|tr|article)>/gi, '\n')
    .replace(/<(li)[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, '');

  text = text.replace(/&[a-zA-Z#0-9]+;/g, (entity) => {
    const lower = entity.toLowerCase();
    if (HTML_ENTITY_MAP[lower]) return HTML_ENTITY_MAP[lower];
    const decMatch = /^&#(\d+);$/.exec(lower);
    if (decMatch) {
      const code = Number(decMatch[1]);
      return Number.isFinite(code) ? String.fromCodePoint(code) : entity;
    }
    const hexMatch = /^&#x([0-9a-f]+);$/.exec(lower);
    if (hexMatch) {
      const code = Number.parseInt(hexMatch[1], 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : entity;
    }
    return entity;
  });

  text = text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  if (maxChars > 0 && text.length > maxChars) {
    return `${text.slice(0, maxChars)}\n\n...(正文已截断，原文共 ${text.length} 字符，可调大 maxChars 获取更多)`;
  }

  return text;
}

export function normalizePlatformInput(input) {
  if (!input) return '';
  const allowed = new Set(SUPPORTED_PLATFORMS);
  const rawList = Array.isArray(input) ? input : String(input).split(',');
  const cleaned = [];
  for (const part of rawList) {
    const upper = String(part).trim().toUpperCase();
    if (allowed.has(upper) && !cleaned.includes(upper)) {
      cleaned.push(upper);
    }
  }
  return cleaned.join(',');
}

export function resolveSinceIso({ since, hours, now = new Date() }) {
  if (since && String(since).trim()) {
    return String(since).trim();
  }
  if (hours !== undefined && hours !== null && hours !== '') {
    const num = Number(hours);
    if (Number.isFinite(num) && num > 0) {
      const clampedHours = Math.min(24 * 30, num);
      return new Date(now.getTime() - clampedHours * 60 * 60 * 1000).toISOString();
    }
  }
  return '';
}

export class FeedWeApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.name = 'FeedWeApiError';
    this.status = status;
    this.body = body;
  }
}

export class FeedWeClient {
  constructor({ apiKey, baseUrl = DEFAULT_BASE_URL, fetchImpl = globalThis.fetch, timeoutMs = 20000 } = {}) {
    this.apiKey = (apiKey || '').trim();
    this.baseUrl = (baseUrl || DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
    this.fetchImpl = fetchImpl;
    this.timeoutMs = timeoutMs;
  }

  ensureApiKey() {
    if (!this.apiKey) {
      throw new FeedWeApiError(
        '未配置 FEEDWE_API_KEY。请前往 https://feedwe.top/api-keys 生成个人 API 密钥（新用户注册即送 3 天免费试用），并通过环境变量 FEEDWE_API_KEY 或 --api-key 参数传入。(Missing FEEDWE_API_KEY: get one at https://feedwe.top/api-keys — 3-day free trial included.)',
        401,
        null,
      );
    }
  }

  async requestJson(path, query = {}) {
    this.ensureApiKey();
    if (typeof this.fetchImpl !== 'function') {
      throw new FeedWeApiError('当前 Node.js 环境不支持 fetch，请升级至 Node.js >= 18。', 500, null);
    }

    const url = new URL(`${this.baseUrl}${path}`);
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        url.searchParams.set(key, String(value).trim());
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await this.fetchImpl(url.toString(), {
        method: 'GET',
        headers: {
          'x-api-key': this.apiKey,
          Accept: 'application/json',
          'User-Agent': 'feedwe-mcp-server/0.1.0',
        },
        signal: controller.signal,
      });

      const rawText = await response.text();
      let payload = null;
      try {
        payload = rawText ? JSON.parse(rawText) : null;
      } catch {
        payload = { raw: rawText };
      }

      if (!response.ok) {
        const errMsg = payload?.error || `FeedWe API 请求失败 (HTTP ${response.status})`;
        throw new FeedWeApiError(errMsg, response.status, payload);
      }

      return payload;
    } catch (error) {
      if (error instanceof FeedWeApiError) throw error;
      if (error && error.name === 'AbortError') {
        throw new FeedWeApiError(`请求 FeedWe API 超时 (${this.timeoutMs}ms): ${path}`, 504, null);
      }
      throw new FeedWeApiError(
        `网络请求失败: ${error instanceof Error ? error.message : String(error)}`,
        502,
        null,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  async listSources({ platform, group, includeInactive } = {}) {
    return this.requestJson('/api/v1/sources', {
      platform: normalizePlatformInput(platform),
      group,
      includeInactive: includeInactive ? '1' : undefined,
    });
  }

  async getContents({ platform, group, sourceId, q, since, hours, limit, cursor } = {}) {
    const resolvedSince = resolveSinceIso({ since, hours });
    const parsedLimit = limit ? Math.min(50, Math.max(1, Math.floor(Number(limit)))) : 20;
    return this.requestJson('/api/v1/contents', {
      platform: normalizePlatformInput(platform),
      group,
      sourceId: Array.isArray(sourceId) ? sourceId.join(',') : sourceId,
      q,
      since: resolvedSince || undefined,
      limit: Number.isFinite(parsedLimit) ? parsedLimit : 20,
      cursor,
    });
  }

  async getWechatArticleDetail({ id, url, format = 'text', maxChars = 12000 } = {}) {
    if (!id && !url) {
      throw new FeedWeApiError('请提供文章 id 或 url 参数。', 400, null);
    }
    const detail = await this.requestJson('/api/v1/articles/detail', { id, url });
    if (format === 'html') {
      return detail;
    }
    const text = htmlToPlainText(detail?.html || '', maxChars);
    return {
      id: detail?.id ?? id ?? null,
      title: detail?.title ?? '',
      url: detail?.url ?? url ?? '',
      accountName: detail?.accountName ?? '',
      author: detail?.author ?? null,
      publishDate: detail?.publishDate ?? null,
      summary: detail?.summary ?? null,
      text,
      htmlLength: typeof detail?.html === 'string' ? detail.html.length : 0,
    };
  }

  async buildDigestBundle({ hours = 24, platform, group, maxItems = 50 } = {}) {
    const clampedHours = Math.min(168, Math.max(1, Number(hours) || 24));
    const clampedMax = Math.min(100, Math.max(1, Math.floor(Number(maxItems) || 50)));
    const since = resolveSinceIso({ hours: clampedHours });

    const items = [];
    let cursor = undefined;
    let pages = 0;

    while (items.length < clampedMax && pages < 4) {
      const remaining = clampedMax - items.length;
      const page = await this.getContents({
        platform,
        group,
        since,
        limit: Math.min(50, remaining),
        cursor,
      });
      const batch = Array.isArray(page?.items) ? page.items : [];
      items.push(...batch);
      pages += 1;
      if (!page?.hasMore || !page?.nextCursor) break;
      cursor = page.nextCursor;
    }

    const markdown = formatDigestMarkdown({
      items,
      hours: clampedHours,
      platform: normalizePlatformInput(platform),
      group: group ? String(group).trim() : '',
    });

    return {
      hours: clampedHours,
      since,
      totalCount: items.length,
      markdown,
      items,
    };
  }
}

export function formatDigestMarkdown({ items, hours, platform, group }) {
  const headerLines = [
    `# FeedWe 跨平台内容资料包（最近 ${hours} 小时）`,
    `- 筛选条件：平台=${platform || '全部 6 平台'} | 分组=${group || '全部分组'}`,
    `- 收录条目：${items.length} 条`,
    '',
  ];

  if (items.length === 0) {
    return `${headerLines.join('\n')}当前时间窗口内暂无匹配内容。`;
  }

  const byGroup = new Map();
  for (const item of items) {
    const key = item?.source?.groupName || '未分组';
    if (!byGroup.has(key)) byGroup.set(key, []);
    byGroup.get(key).push(item);
  }

  const sections = [];
  for (const [groupName, groupItems] of byGroup.entries()) {
    const lines = [`## 分组：${groupName}（${groupItems.length} 条）`, ''];
    for (const item of groupItems) {
      const platformLabel = PLATFORM_LABELS[item.platform] || item.platform;
      const snippetSource = item.body || item.summary || '';
      const snippet = snippetSource.replace(/\s+/g, ' ').trim().slice(0, 260);
      lines.push(`### [${platformLabel} · ${item.source?.name || '未知来源'}] ${item.title}`);
      lines.push(`- ID: \`${item.id}\` | 时间: ${item.publishedAtBeijing || item.publishedAt}`);
      lines.push(`- 链接: ${item.url}`);
      if (snippet) {
        lines.push(`- 内容摘要: ${snippet}${snippetSource.length > 260 ? '...' : ''}`);
      }
      if (item.detail?.quotedText) {
        const quotedBy = item.detail.quotedUserName ? `@${item.detail.quotedUserName}` : '原帖';
        lines.push(`- 引用 ${quotedBy}: ${item.detail.quotedText.replace(/\s+/g, ' ').trim().slice(0, 180)}`);
      }
      lines.push('');
    }
    sections.push(lines.join('\n'));
  }

  return `${headerLines.join('\n')}\n${sections.join('\n')}`.trim();
}
