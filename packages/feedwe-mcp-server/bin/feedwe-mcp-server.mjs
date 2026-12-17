#!/usr/bin/env node
import { DEFAULT_BASE_URL } from '../src/feedwe-client.mjs';
import { SERVER_INFO, startStdioServer } from '../src/mcp-server.mjs';

function parseCliArgs(argv) {
  const parsed = {
    apiKey: process.env.FEEDWE_API_KEY || '',
    baseUrl: process.env.FEEDWE_BASE_URL || DEFAULT_BASE_URL,
    help: false,
    version: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      parsed.help = true;
    } else if (arg === '-v' || arg === '--version') {
      parsed.version = true;
    } else if (arg === '--api-key' && argv[i + 1]) {
      parsed.apiKey = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--api-key=')) {
      parsed.apiKey = arg.slice('--api-key='.length);
    } else if (arg === '--base-url' && argv[i + 1]) {
      parsed.baseUrl = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--base-url=')) {
      parsed.baseUrl = arg.slice('--base-url='.length);
    }
  }

  return parsed;
}

const args = parseCliArgs(process.argv.slice(2));

if (args.version) {
  process.stdout.write(`${SERVER_INFO.name} v${SERVER_INFO.version}\n`);
  process.exit(0);
}

if (args.help) {
  process.stdout.write(
    [
      `${SERVER_INFO.name} v${SERVER_INFO.version}`,
      '',
      'Official MCP (Model Context Protocol) stdio server for FeedWe.',
      '',
      'Environment variables:',
      '  FEEDWE_API_KEY     Your FeedWe API key from https://feedwe.top/api-keys (required; 3-day free trial on signup)',
      `  FEEDWE_BASE_URL    FeedWe API base URL (default: ${DEFAULT_BASE_URL})`,
      '',
      'Options:',
      '  --api-key <key>    Override FEEDWE_API_KEY',
      '  --base-url <url>   Override FEEDWE_BASE_URL',
      '  -v, --version      Show version',
      '  -h, --help         Show help',
      '',
    ].join('\n'),
  );
  process.exit(0);
}

startStdioServer({
  apiKey: args.apiKey,
  baseUrl: args.baseUrl,
});
