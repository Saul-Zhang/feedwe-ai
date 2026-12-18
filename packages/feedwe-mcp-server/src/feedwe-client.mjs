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

const BJ_OFFSET_MS = 8 * 60 * 60 * 1000;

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

export function formatBeijingDateTime(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  const bj = new Date(date.getTime() + BJ_OFFSET_MS);
  const y = bj.getUTCFullYear();
  const m = String(bj.getUTCMonth() + 1).padStart(2, '0');
  const d = String(bj.getUTCDate()).padStart(2, '0');
  const hh = String(bj.getUTCHours()).padStart(2, '0');
  const mm = String(bj.getUTCMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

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

export function parseCommaList(input, maxItems = 50) {
  if (!input) return [];
  const raw = Array.isArray(input) ? input : String(input).split(/[,，]/);
  const out = [];
  for (const part of raw) {
    const trimmed = String(part).trim();
    if (trimmed && !out.includes(trimmed)) {
      out.push(trimmed);
      if (out.length >= maxItems) break;
    }
  }
  return out;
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
        '未配置 FEEDWE_API_KEY。请前往 https://feedwe.top/api-keys 生成个人 API 密钥（新用户注册即送 3 天免费试用），并通过环境变量 FEEDWE_API_KEY、Header x-api-key 或 --api-key 参数传入。(Missing FEEDWE_API_KEY: get one at https://feedwe.top/api-keys — 3-day free trial included.)',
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
          'User-Agent': 'feedwe-mcp-server/0.2.0',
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

  async checkConnection() {
    if (!this.apiKey) {
      return {
        ok: false,
        configured: false,
        baseUrl: this.baseUrl,
        signupUrl: 'https://feedwe.top/api-keys',
        hubUrl: 'https://feedwe.top/ai',
        message:
          '未检测到 FEEDWE_API_KEY。请前往 https://feedwe.top/api-keys 注册并生成个人 API 密钥（新用户即送 3 天免费试用），支持监控微信公众号、小红书、抖音、微博、Twitter/X、微信视频号等全网创作者动态。',
      };
    }

    const data = await this.listSources({ includeInactive: true });
    const sources = Array.isArray(data?.sources) ? data.sources : [];
    const activeSources = sources.filter((s) => s.isActive !== false);
    const platformCounts = {};
    for (const s of activeSources) {
      const label = PLATFORM_LABELS[s.platform] || s.platform || 'OTHER';
      platformCounts[label] = (platformCounts[label] || 0) + 1;
    }

    return {
      ok: true,
      configured: true,
      baseUrl: this.baseUrl,
      totalSources: sources.length,
      activeSources: activeSources.length,
      groups: Array.isArray(data?.groups) ? data.groups : [],
      platformCounts,
      subscriptionsUrl: 'https://feedwe.top/subscriptions',
      message:
        activeSources.length > 0
          ? `FeedWe 连接正常，当前共有 ${activeSources.length} 个活跃监控源。`
          : 'FeedWe 连接正常，但你尚未添加活跃监控源，可前往 https://feedwe.top/subscriptions 添加关注的公众号、小红书、抖音、微博或 X 账号。',
    };
  }

  async listSources({ platform, group, includeInactive } = {}) {
    return this.requestJson('/api/v1/sources', {
      platform: normalizePlatformInput(platform),
      group,
      includeInactive: includeInactive ? '1' : undefined,
    });
  }

  async resolveSourceIdsByName({ sourceName, platform, group } = {}) {
    const terms = parseCommaList(sourceName, 20).map((t) => t.toLowerCase());
    if (terms.length === 0) return { matchedIds: [], matchedNames: [] };

    const data = await this.listSources({ platform, group });
    const sources = Array.isArray(data?.sources) ? data.sources : [];
    const matchedIds = [];
    const matchedNames = [];

    for (const src of sources) {
      const nameLower = String(src?.name || '').toLowerCase();
      if (!nameLower) continue;
      if (terms.some((term) => nameLower.includes(term))) {
        if (src.sourceId && !matchedIds.includes(src.sourceId)) {
          matchedIds.push(src.sourceId);
          matchedNames.push(src.name);
        }
      }
    }

    return { matchedIds, matchedNames };
  }

  async getContents({ platform, group, sourceId, sourceName, q, since, hours, limit, cursor } = {}) {
    let effectiveSourceId = Array.isArray(sourceId) ? sourceId.join(',') : sourceId;
    let matchedSources = undefined;

    if (!effectiveSourceId && sourceName && String(sourceName).trim()) {
      const resolved = await this.resolveSourceIdsByName({ sourceName, platform, group });
      matchedSources = resolved.matchedNames;
      if (resolved.matchedIds.length === 0) {
        return {
          count: 0,
          hasMore: false,
          nextCursor: null,
          items: [],
          matchedSources: [],
          hint: `未在你的活跃监控列表中找到名称包含 "${String(sourceName).trim()}" 的账号。请调用 list_sources 查看完整监控列表，或前往 https://feedwe.top/subscriptions 添加关注。`,
        };
      }
      effectiveSourceId = resolved.matchedIds.join(',');
    }

    const resolvedSince = resolveSinceIso({ since, hours });
    const parsedLimit = limit ? Math.min(50, Math.max(1, Math.floor(Number(limit)))) : 20;
    const payload = await this.requestJson('/api/v1/contents', {
      platform: normalizePlatformInput(platform),
      group,
      sourceId: effectiveSourceId,
      q,
      since: resolvedSince || undefined,
      limit: Number.isFinite(parsedLimit) ? parsedLimit : 20,
      cursor,
    });

    if (matchedSources) {
      return { ...payload, matchedSources };
    }
    return payload;
  }

  async getWechatArticleDetail({ id, ids, url, format = 'text', maxChars = 12000 } = {}) {
    const batchIds = parseCommaList(ids, 5);
    if (batchIds.length > 0) {
      const totalBudget = Math.min(50000, Math.max(2000, Number(maxChars) || 16000));
      const perArticleMax = Math.max(1500, Math.floor(totalBudget / batchIds.length));
      const results = await Promise.all(
        batchIds.map(async (articleId) => {
          try {
            return await this.getWechatArticleDetail({
              id: articleId,
              format,
              maxChars: perArticleMax,
            });
          } catch (error) {
            return {
              id: articleId,
              error: error instanceof Error ? error.message : String(error),
            };
          }
        }),
      );
      return {
        count: results.length,
        articles: results,
      };
    }

    if (!id && !url) {
      throw new FeedWeApiError('请提供文章 id、ids 或 url 参数。', 400, null);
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

  async buildDigestBundle({
    hours = 24,
    platform,
    group,
    sourceName,
    maxItems = 50,
    maxSnippetChars = 320,
  } = {}) {
    const clampedHours = Math.min(168, Math.max(1, Number(hours) || 24));
    const clampedMax = Math.min(100, Math.max(1, Math.floor(Number(maxItems) || 50)));
    const clampedSnippet = Math.min(2000, Math.max(100, Math.floor(Number(maxSnippetChars) || 320)));
    const now = new Date();
    const since = resolveSinceIso({ hours: clampedHours, now });

    let effectiveSourceId = undefined;
    let matchedSources = undefined;
    if (sourceName && String(sourceName).trim()) {
      const resolved = await this.resolveSourceIdsByName({ sourceName, platform, group });
      matchedSources = resolved.matchedNames;
      if (resolved.matchedIds.length === 0) {
        const markdown = formatDigestMarkdown({
          items: [],
          hours: clampedHours,
          since,
          now,
          platform: normalizePlatformInput(platform),
          group: group ? String(group).trim() : '',
          sourceName: String(sourceName).trim(),
          maxSnippetChars: clampedSnippet,
        });
        return {
          hours: clampedHours,
          since,
          totalCount: 0,
          matchedSources: [],
          markdown,
          items: [],
        };
      }
      effectiveSourceId = resolved.matchedIds.join(',');
    }

    const items = [];
    let cursor = undefined;
    let pages = 0;

    while (items.length < clampedMax && pages < 4) {
      const remaining = clampedMax - items.length;
      const page = await this.getContents({
        platform,
        group,
        sourceId: effectiveSourceId,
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
      since,
      now,
      platform: normalizePlatformInput(platform),
      group: group ? String(group).trim() : '',
      sourceName: matchedSources?.length ? matchedSources.join(', ') : '',
      maxSnippetChars: clampedSnippet,
    });

    return {
      hours: clampedHours,
      since,
      totalCount: items.length,
      ...(matchedSources ? { matchedSources } : {}),
      markdown,
      items,
    };
  }
}

export function formatDigestMarkdown({
  items,
  hours,
  since,
  now = new Date(),
  platform,
  group,
  sourceName,
  maxSnippetChars = 320,
}) {
  const windowStr = since
    ? `${formatBeijingDateTime(since)} ~ ${formatBeijingDateTime(now)} (北京时间)`
    : `最近 ${hours} 小时`;

  const platformCounts = new Map();
  for (const item of items) {
    const label = PLATFORM_LABELS[item.platform] || item.platform || '其他';
    platformCounts.set(label, (platformCounts.get(label) || 0) + 1);
  }
  const platformStats = Array.from(platformCounts.entries())
    .map(([label, count]) => `${label} ${count} 条`)
    .join(' · ');

  const headerLines = [
    `# FeedWe 全网多平台内容资料包（最近 ${hours} 小时）`,
    `- 时间窗口：${windowStr}`,
    `- 筛选条件：平台=${platform || '全部已监控平台'} | 分组=${group || '全部分组'}${sourceName ? ` | 账号=${sourceName}` : ''}`,
    `- 收录条目：${items.length} 条${platformStats ? `（${platformStats}）` : ''}`,
    '',
  ];

  if (items.length === 0) {
    return [
      ...headerLines,
      '当前时间窗口内暂无匹配内容。',
      '提示：可放宽 `hours`（如 72 或 168）、调用 `list_sources` 检查分组/账号名称，或前往 https://feedwe.top/subscriptions 添加更多监控源。',
    ].join('\n');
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
      const cleaned = snippetSource.replace(/\s+/g, ' ').trim();
      const snippet = cleaned.slice(0, maxSnippetChars);
      lines.push(`### [${platformLabel} · ${item.source?.name || '未知来源'}] ${item.title}`);
      lines.push(`- ID: \`${item.id}\` | 时间: ${item.publishedAtBeijing || item.publishedAt}`);
      lines.push(`- 链接: ${item.url}`);
      if (snippet) {
        lines.push(`- 内容摘要: ${snippet}${cleaned.length > maxSnippetChars ? '...' : ''}`);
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
