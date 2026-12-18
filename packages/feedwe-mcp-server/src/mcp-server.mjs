import { FeedWeApiError, FeedWeClient, SUPPORTED_PLATFORMS } from './feedwe-client.mjs';

export const SERVER_INFO = {
  name: 'feedwe-mcp-server',
  version: '0.2.0',
};

const SUPPORTED_PROTOCOL_VERSIONS = [
  '2025-03-26',
  '2024-11-05',
];

export const TOOL_DEFINITIONS = [
  {
    name: 'list_sources',
    description:
      '列出用户在 FeedWe 监控的全网多平台信息源（微信公众号、小红书/RedNote、抖音、微博、Twitter/X、微信视频号等，持续扩展中），包含自定义分组、监控状态与最近抓取时间。List monitored multi-platform sources and custom groups.',
    annotations: {
      title: 'List Monitored Sources',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {
        platform: {
          type: 'string',
          description: `可选，按平台筛选，多个用英文逗号分隔：${SUPPORTED_PLATFORMS.join(', ')}`,
        },
        group: {
          type: 'string',
          description: '可选，按订阅分组名称精确筛选（如 "AI资讯"、"核心竞品"）。',
        },
        includeInactive: {
          type: 'boolean',
          description: '是否包含已暂停的订阅，默认 false。',
        },
      },
    },
  },
  {
    name: 'get_latest_contents',
    description:
      '拉取 FeedWe 全网多平台最新监控内容流（按发布时间倒序），支持按平台、分组、来源 ID、关键词、时间窗口与 cursor 翻页。Fetch latest real-time monitored feeds across WeChat, Xiaohongshu, Douyin, Weibo, Twitter/X, WeChat Channels, and more.',
    annotations: {
      title: 'Get Latest Contents',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {
        platform: {
          type: 'string',
          description: `可选，按平台筛选，多个用逗号分隔：${SUPPORTED_PLATFORMS.join(', ')}`,
        },
        group: {
          type: 'string',
          description: '可选，按订阅分组名筛选。',
        },
        sourceId: {
          type: 'string',
          description: '可选，按来源 sourceId 筛选（多个用逗号分隔，可先从 list_sources 获取）。',
        },
        sourceName: {
          type: 'string',
          description: '可选，直接按监控账号名称模糊匹配（如 "机器之心" 或 "OpenAI,机器之心"），无需先查 sourceId。',
        },
        q: {
          type: 'string',
          description: '可选，按标题、摘要或正文关键词模糊过滤。',
        },
        since: {
          type: 'string',
          description: '可选，起始发布时间（ISO 8601 或 YYYY-MM-DD，按北京时间 00:00:00 解析）。',
        },
        hours: {
          type: 'number',
          description: '可选，快捷时间窗口（如 24 表示最近 24 小时；未传 since 时生效）。',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 50,
          default: 20,
          description: '返回条数，默认 20，最大 50。',
        },
        cursor: {
          type: 'string',
          description: '分页游标，传入上一次返回的 nextCursor 获取下一页。',
        },
      },
    },
  },
  {
    name: 'search_contents',
    description:
      '在已监控的全网多平台内容中按关键词搜索标题、摘要与正文，可叠加平台、分组与时间范围过滤。Search monitored titles, summaries, and bodies by keyword.',
    annotations: {
      title: 'Search Monitored Contents',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      required: ['query'],
      properties: {
        query: {
          type: 'string',
          description: '搜索关键词（必填）。',
        },
        platform: {
          type: 'string',
          description: `可选，按平台筛选：${SUPPORTED_PLATFORMS.join(', ')}`,
        },
        group: {
          type: 'string',
          description: '可选，按分组筛选。',
        },
        since: {
          type: 'string',
          description: '可选，起始时间（YYYY-MM-DD 或 ISO 8601）。',
        },
        hours: {
          type: 'number',
          description: '可选，快捷时间窗口（小时数，如 72 表示最近 3 天）。',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 50,
          default: 20,
          description: '返回条数，默认 20，最大 50。',
        },
      },
    },
  },
  {
    name: 'get_wechat_article_detail',
    description:
      '按需拉取单篇或多篇（最多 5 篇）微信公众号文章的完整正文。默认自动将 HTML 转为干净纯文本以便 AI 总结；需要原始清洗后 HTML 时可传 format="html"。Fetch full text of one or up to 5 monitored WeChat Official Account articles.',
    annotations: {
      title: 'Get WeChat Article Full Text',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: '单篇文章 ID（从 get_latest_contents 或 search_contents 返回的 item.id 获取）。',
        },
        ids: {
          type: 'array',
          items: { type: 'string' },
          maxItems: 5,
          description: '可选，批量精读多篇公众号文章 ID 列表（最多 5 篇，自动均分 maxChars 预算）。',
        },
        url: {
          type: 'string',
          description: '公众号文章 URL（当未传 id 时使用）。',
        },
        format: {
          type: 'string',
          enum: ['text', 'html'],
          default: 'text',
          description: '返回格式：text（纯文本，默认）或 html（清洗后的完整 HTML）。',
        },
        maxChars: {
          type: 'integer',
          minimum: 500,
          maximum: 50000,
          default: 12000,
          description: '仅 format="text" 生效，纯文本最大字符数，默认 12000。',
        },
      },
    },
  },
  {
    name: 'build_digest_bundle',
    description:
      '一键聚合指定时间窗口（如最近 24 小时）和分组/平台内的跨平台监控内容，按分组整理为结构化 Markdown 资料包（自动翻页，最多 100 条），非常适合直接生成每日晨报、竞品周报或行业快讯。Build a grouped Markdown digest bundle for daily briefings or competitor watch.',
    annotations: {
      title: 'Build Cross-Platform Digest Bundle',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {
        hours: {
          type: 'number',
          minimum: 1,
          maximum: 168,
          default: 24,
          description: '回溯小时数，默认 24，最大 168（7 天）。',
        },
        platform: {
          type: 'string',
          description: `可选，按平台筛选：${SUPPORTED_PLATFORMS.join(', ')}`,
        },
        group: {
          type: 'string',
          description: '可选，按订阅分组筛选。',
        },
        sourceName: {
          type: 'string',
          description: '可选，按监控账号名称模糊筛选（多个用逗号分隔）。',
        },
        maxItems: {
          type: 'integer',
          minimum: 1,
          maximum: 100,
          default: 50,
          description: '最多收录条数，默认 50，最大 100。',
        },
        maxSnippetChars: {
          type: 'integer',
          minimum: 100,
          maximum: 2000,
          default: 320,
          description: '每条摘要最大保留字符数，默认 320；需要保留小红书/微博/X长帖细节时可调大至 800~2000。',
        },
      },
    },
  },
  {
    name: 'check_connection',
    description:
      '检查 FeedWe API Key 连通性并汇总当前账号在各平台的活跃监控源数量与分组；若未配置密钥，返回免费试用注册引导。Check FeedWe connection health, platform breakdown, or onboarding guide.',
    annotations: {
      title: 'Check FeedWe Connection & Sources Summary',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

export const PROMPT_DEFINITIONS = [
  {
    name: 'daily_briefing',
    description: '基于 FeedWe 跨平台监控内容生成结构化每日情报晨报',
    arguments: [
      { name: 'group', description: '可选，限定某个分组（如 AI资讯、竞品）', required: false },
      { name: 'hours', description: '可选，时间范围小时数，默认 24', required: false },
    ],
  },
  {
    name: 'competitor_watch',
    description: '汇总指定分组或关键词相关的竞品动态与行业变化',
    arguments: [
      { name: 'group', description: '可选，竞品分组名称', required: false },
      { name: 'keyword', description: '可选，重点聚焦的关键词或竞品名', required: false },
      { name: 'hours', description: '可选，回溯小时数，默认 72', required: false },
    ],
  },
];

function jsonRpcResult(id, result) {
  return { jsonrpc: '2.0', id, result };
}

function jsonRpcError(id, code, message, data) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  return { jsonrpc: '2.0', id: id ?? null, error };
}

function toolSuccess(text) {
  return {
    content: [{ type: 'text', text }],
  };
}

function toolError(message) {
  return {
    isError: true,
    content: [{ type: 'text', text: message }],
  };
}

export function createFeedweMcpHandler(options = {}) {
  const client = options.client instanceof FeedWeClient
    ? options.client
    : new FeedWeClient({
        apiKey: options.apiKey,
        baseUrl: options.baseUrl,
        fetchImpl: options.fetchImpl,
        timeoutMs: options.timeoutMs,
      });

  async function callTool(name, args = {}) {
    try {
      switch (name) {
        case 'list_sources': {
          const data = await client.listSources({
            platform: args.platform,
            group: args.group,
            includeInactive: Boolean(args.includeInactive),
          });
          return toolSuccess(JSON.stringify(data, null, 2));
        }
        case 'get_latest_contents': {
          const data = await client.getContents({
            platform: args.platform,
            group: args.group,
            sourceId: args.sourceId,
            sourceName: args.sourceName,
            q: args.q,
            since: args.since,
            hours: args.hours,
            limit: args.limit,
            cursor: args.cursor,
          });
          return toolSuccess(JSON.stringify(data, null, 2));
        }
        case 'search_contents': {
          const query = typeof args.query === 'string' ? args.query.trim() : '';
          if (!query) {
            return toolError('缺少必填参数 query（搜索关键词）。');
          }
          const data = await client.getContents({
            q: query,
            platform: args.platform,
            group: args.group,
            since: args.since,
            hours: args.hours,
            limit: args.limit,
          });
          return toolSuccess(JSON.stringify(data, null, 2));
        }
        case 'get_wechat_article_detail': {
          const data = await client.getWechatArticleDetail({
            id: args.id,
            ids: args.ids,
            url: args.url,
            format: args.format === 'html' ? 'html' : 'text',
            maxChars: args.maxChars,
          });
          return toolSuccess(JSON.stringify(data, null, 2));
        }
        case 'build_digest_bundle': {
          const bundle = await client.buildDigestBundle({
            hours: args.hours,
            platform: args.platform,
            group: args.group,
            sourceName: args.sourceName,
            maxItems: args.maxItems,
            maxSnippetChars: args.maxSnippetChars,
          });
          return toolSuccess(bundle.markdown);
        }
        case 'check_connection': {
          const status = await client.checkConnection();
          return toolSuccess(JSON.stringify(status, null, 2));
        }
        default:
          return toolError(`未知工具: ${name}`);
      }
    } catch (error) {
      if (error instanceof FeedWeApiError) {
        return toolError(`FeedWe API 错误 (${error.status}): ${error.message}`);
      }
      return toolError(`执行工具 ${name} 失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  function getPrompt(name, args = {}) {
    if (name === 'daily_briefing') {
      const group = args.group ? `「${args.group}」分组` : '全部关注分组';
      const hours = args.hours || '24';
      return {
        description: '生成 FeedWe 跨平台每日情报晨报',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `请帮我生成一份 FeedWe 跨平台每日情报晨报（范围：${group}，最近 ${hours} 小时）。`,
                '执行步骤：',
                `1. 调用 build_digest_bundle（hours=${hours}${args.group ? `, group="${args.group}"` : ''}）获取跨平台资料包。`,
                '2. 如有 1~3 篇特别重要的微信公众号文章仅含标题/摘要，可按需调用 get_wechat_article_detail 读取正文。',
                '3. 按以下结构输出中文晨报：',
                '   - 【今日 Top 3 核心信号】（每条 1~2 句话讲清事实与影响）',
                '   - 【分主题 / 分组速览】（合并跨平台重复信息，标注来源平台与账号）',
                '   - 【值得深读的原文链接】（附上可直接点击的 URL）',
              ].join('\n'),
            },
          },
        ],
      };
    }

    if (name === 'competitor_watch') {
      const hours = args.hours || '72';
      const scopeParts = [
        args.group ? `分组=${args.group}` : null,
        args.keyword ? `关键词=${args.keyword}` : null,
        `最近 ${hours} 小时`,
      ].filter(Boolean).join('，');
      return {
        description: '追踪竞品动态与行业变化',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `请基于 FeedWe 监控数据整理一份竞品与行业动态追踪简报（条件：${scopeParts}）。`,
                args.keyword
                  ? `1. 请先调用 search_contents（query="${args.keyword}", hours=${hours}${args.group ? `, group="${args.group}"` : ''}）。`
                  : `1. 请先调用 build_digest_bundle（hours=${hours}${args.group ? `, group="${args.group}"` : ''}）。`,
                '2. 提炼：产品/功能发布、营销与定价动作、关键观点/舆情变化，以及给我们的可执行建议，所有结论都需附来源链接。',
              ].join('\n'),
            },
          },
        ],
      };
    }

    return null;
  }

  async function handleMessage(message) {
    if (!message || typeof message !== 'object' || message.jsonrpc !== '2.0') {
      return jsonRpcError(message?.id, -32600, 'Invalid Request');
    }

    const { id, method, params } = message;
    const isNotification = id === undefined || id === null;

    if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
      return null;
    }

    switch (method) {
      case 'initialize': {
        const clientVersion = params?.protocolVersion;
        const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(clientVersion)
          ? clientVersion
          : SUPPORTED_PROTOCOL_VERSIONS[0];
        return jsonRpcResult(id, {
          protocolVersion,
          capabilities: {
            tools: {},
            prompts: {},
          },
          serverInfo: SERVER_INFO,
          instructions:
            'FeedWe MCP Server provides read-only real-time access to the user\'s monitored feeds across multiple social & content platforms (WeChat Official Accounts, Xiaohongshu/RedNote, Douyin, Weibo, Twitter/X, WeChat Channels, and more). Prefer build_digest_bundle for daily briefings or competitor summaries, and call get_wechat_article_detail only on demand for key WeChat articles.',
        });
      }
      case 'ping':
        return jsonRpcResult(id, {});
      case 'tools/list':
        return jsonRpcResult(id, { tools: TOOL_DEFINITIONS });
      case 'tools/call': {
        const toolName = params?.name;
        if (!toolName || typeof toolName !== 'string') {
          return jsonRpcError(id, -32602, 'Missing tool name');
        }
        const result = await callTool(toolName, params?.arguments || {});
        return jsonRpcResult(id, result);
      }
      case 'prompts/list':
        return jsonRpcResult(id, { prompts: PROMPT_DEFINITIONS });
      case 'resources/list':
        return jsonRpcResult(id, { resources: [] });
      case 'prompts/get': {
        const promptName = params?.name;
        if (!promptName || typeof promptName !== 'string') {
          return jsonRpcError(id, -32602, 'Missing prompt name');
        }
        const prompt = getPrompt(promptName, params?.arguments || {});
        if (!prompt) {
          return jsonRpcError(id, -32602, `Unknown prompt: ${promptName}`);
        }
        return jsonRpcResult(id, prompt);
      }
      default:
        if (isNotification) return null;
        return jsonRpcError(id, -32601, `Method not found: ${method}`);
    }
  }

  return { handleMessage, client };
}

/**
 * 启动标准 MCP stdio 传输（兼容标准换行分隔 JSON-RPC 与 LSP Content-Length 帧头）。
 */
export function startStdioServer(options = {}) {
  const { handleMessage } = createFeedweMcpHandler(options);
  const input = options.input || process.stdin;
  const output = options.output || process.stdout;
  const stderr = options.stderr || process.stderr;

  let buffer = Buffer.alloc(0);
  let chain = Promise.resolve();

  function sendResponse(payload) {
    if (!payload) return;
    output.write(`${JSON.stringify(payload)}\n`);
  }

  function enqueueJsonText(rawText) {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    chain = chain.then(async () => {
      let msg;
      try {
        msg = JSON.parse(trimmed);
      } catch {
        sendResponse(jsonRpcError(null, -32700, 'Parse error'));
        return;
      }
      try {
        const res = await handleMessage(msg);
        if (res) sendResponse(res);
      } catch (err) {
        stderr.write(`[feedwe-mcp-server] internal error: ${err instanceof Error ? err.stack || err.message : String(err)}\n`);
        if (msg?.id !== undefined && msg?.id !== null) {
          sendResponse(jsonRpcError(msg.id, -32603, 'Internal error'));
        }
      }
    });
  }

  function drainBuffer() {
    while (buffer.length > 0) {
      // 跳过前导空白
      let start = 0;
      while (start < buffer.length && (buffer[start] === 0x0d || buffer[start] === 0x0a || buffer[start] === 0x20 || buffer[start] === 0x09)) {
        start += 1;
      }
      if (start > 0) {
        buffer = buffer.subarray(start);
      }
      if (buffer.length === 0) return;

      // 兼容 Content-Length: xxx\r\n\r\n 帧格式
      if (buffer.subarray(0, 15).toString('ascii').toLowerCase().startsWith('content-length:')) {
        const headerEnd = buffer.indexOf('\r\n\r\n');
        const sepLen = headerEnd !== -1 ? 4 : 2;
        const altHeaderEnd = headerEnd !== -1 ? headerEnd : buffer.indexOf('\n\n');
        if (altHeaderEnd === -1) return;

        const headerText = buffer.subarray(0, altHeaderEnd).toString('ascii');
        const match = /content-length:\s*(\d+)/i.exec(headerText);
        if (!match) {
          buffer = buffer.subarray(altHeaderEnd + sepLen);
          continue;
        }
        const contentLen = Number.parseInt(match[1], 10);
        const bodyStart = altHeaderEnd + sepLen;
        if (buffer.length < bodyStart + contentLen) return;

        const bodyText = buffer.subarray(bodyStart, bodyStart + contentLen).toString('utf8');
        buffer = buffer.subarray(bodyStart + contentLen);
        enqueueJsonText(bodyText);
        continue;
      }

      // 标准 MCP stdio：按换行分隔 JSON
      const newlineIdx = buffer.indexOf(0x0a);
      if (newlineIdx === -1) return;
      const line = buffer.subarray(0, newlineIdx).toString('utf8');
      buffer = buffer.subarray(newlineIdx + 1);
      enqueueJsonText(line);
    }
  }

  input.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)]);
    drainBuffer();
  });

  input.on('end', () => {
    if (buffer.length > 0) {
      const rest = buffer.toString('utf8').trim();
      buffer = Buffer.alloc(0);
      if (rest) enqueueJsonText(rest);
    }
  });
}
