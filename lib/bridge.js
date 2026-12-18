import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const peer = { name: 'velocour-stdio-adapter', version: '1.0.0' };
const instructions = 'Creating or cancelling delivery requests affects real dispatch work. Show the courier exactly what will change and ask them to confirm before creating or cancelling.';

export async function connectBridge({ key, transport, remoteUrl = 'https://velocour.com/mcp' }) {
  const remote = new Client(peer);
  const http = new StreamableHTTPClientTransport(new URL(remoteUrl), {
    requestInit: { headers: { Authorization: `Bearer ${key}` }, redirect: 'error' },
    fetch: (url, init) => fetch(url, {
      ...init, redirect: 'error',
      signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(15_000)]) : AbortSignal.timeout(15_000),
    }),
  });
  const local = new Server(peer, { capabilities: { tools: {} }, instructions });
  try {
    await remote.connect(http, { timeout: 15_000 });
    local.setRequestHandler(ListToolsRequestSchema, (req, extra) => remote.listTools(req.params, { signal: extra.signal, timeout: 15_000 }));
    local.setRequestHandler(CallToolRequestSchema, (req, extra) => remote.callTool(req.params, undefined, { signal: extra.signal, timeout: 15_000 }));
    local.onclose = () => { void remote.close().catch(() => {}); };
    await local.connect(transport);
    return local;
  } catch (err) {
    await remote.close().catch(() => {});
    throw err;
  }
}
