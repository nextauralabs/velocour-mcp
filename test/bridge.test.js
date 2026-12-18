import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { connectBridge } from '../lib/bridge.js';

const fictionalKey = 'vc_live_0123456789abcdefghijklmno';
const tools = [
  { name: 'list_deliveries', inputSchema: { type: 'object' }, annotations: { readOnlyHint: true } },
  { name: 'cancel_delivery', inputSchema: { type: 'object' }, annotations: { destructiveHint: true } },
];

test('preserves tool identities, annotations, payload and result; keys stay in the Authorization header', async (t) => {
  const captured = [];
  const fixture = createServer(async (req, res) => {
    if (req.method !== 'POST') { res.writeHead(405).end(); return; }
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const msg = JSON.parse(Buffer.concat(chunks).toString());
    captured.push({ msg, key: req.headers.authorization, url: req.url });
    if (msg.id === undefined) { res.writeHead(202).end(); return; }
    const result = msg.method === 'initialize'
      ? { protocolVersion: msg.params.protocolVersion, serverInfo: { name: 'fictional-fixture', version: '1.0.0' }, capabilities: { tools: {} } }
      : msg.method === 'tools/list' ? { tools } : { content: [{ type: 'text', text: 'fictional lookup' }] };
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result }));
  });
  fixture.listen(0, '127.0.0.1');
  await once(fixture, 'listening');
  t.after(() => fixture.close());
  const [local, upstream] = InMemoryTransport.createLinkedPair();
  const adapter = await connectBridge({ key: fictionalKey, transport: upstream, remoteUrl: `http://127.0.0.1:${fixture.address().port}/mcp` });
  t.after(() => adapter.close());
  const client = new Client({ name: 'fictional-test', version: '1.0.0' });
  await client.connect(local);
  t.after(() => client.close());
  assert.equal(client.getInstructions().includes('confirm'), true);
  const listed = await client.listTools();
  assert.equal(listed.tools[0].annotations.readOnlyHint, true);
  assert.equal(listed.tools[1].annotations.destructiveHint, true);
  const args = { q: 'fictional house' };
  const result = await client.callTool({ name: 'list_deliveries', arguments: args });
  assert.equal(result.content[0].text, 'fictional lookup');
  assert.deepEqual(captured.find(({msg}) => msg.method === 'tools/call').msg.params.arguments, args);
  assert(captured.every(({ msg, key, url }) => key === `Bearer ${fictionalKey}` && url === '/mcp' && !JSON.stringify(msg).includes(fictionalKey)));
});

test('rejects missing credentials without sending anything to stdout', () => {
  const proc = spawnSync(process.execPath, ['bin/velocour-mcp.js'], { env: { VELOCOUR_API_KEY: '' }, encoding: 'utf8' });
  assert.equal(proc.status, 1);
  assert.equal(proc.stdout, '');
  assert.match(proc.stderr, /Set VELOCOUR_API_KEY/);
});
