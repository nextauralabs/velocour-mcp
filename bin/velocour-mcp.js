#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { connectBridge } from '../lib/bridge.js';

if (process.argv.length === 3 && ['--help', '-h'].includes(process.argv[2])) {
  process.stderr.write('Velocour MCP: set VELOCOUR_API_KEY to your dedicated key, then run npx -y @velocour/mcp.\n');
} else {
  const key = process.env.VELOCOUR_API_KEY?.trim();
  if (!key || !/^vc_live_[A-Za-z0-9_-]{20,64}$/.test(key)) {
    process.stderr.write('Set VELOCOUR_API_KEY to a dedicated Velocour API key from Integrations.\n');
    process.exitCode = 1;
  } else {
    try {
      const bridge = await connectBridge({ key, transport: new StdioServerTransport() });
      process.stdin.once('end', () => { void bridge.close(); });
    } catch {
      // The upstream error might contain auth details. Do not forward it to stderr.
      process.stderr.write('Cannot connect to Velocour. Confirm your API key is active and https://velocour.com/mcp is reachable.\n');
      process.exitCode = 1;
    }
  }
}
