import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

process.env.TZ = 'UTC';
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
// A parent npm script can set this to another package's version.
const env = { TZ: 'UTC', npm_package_version: '9.9.9' };
const name = 'ct_gov_studies';

async function connect(t) {
  const client = new Client({ name: 'test', version: '1' });
  t.after(() => client.close());
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: ['--import', './fixtures/study.js', 'build/index.js'], env,
  }));
  return client;
}

test('reports the package version from the CLI, MCP initialisation and requests', async t => {
  for (const childEnv of [{}, env]) {
    const run = flag => execFileSync(process.execPath, ['build/index.js', flag], { env: childEnv, encoding: 'utf8' });
    assert.equal(run('--version').trim(), version);
    assert.ok(run('--help').includes('v' + version + '\n'));
  }
  const client = await connect(t);
  assert.equal(client.getServerVersion().version, version);
  await assert.rejects(client.callTool({ name, arguments: { method: 'search', condition: 'example' } }),
    error => error.message.includes('sent ct.gov-mcp-server/' + version + ';'));
});

test('formats a study through the registered tool', async t => {
  const client = await connect(t);
  assert.deepEqual((await client.listTools()).tools.map(tool => tool.name), [name]);
  const result = await client.callTool({ name, arguments: { method: 'get', nctId: 'nct00000001' } });
  assert.equal(JSON.parse(result.content[0].text), readFileSync('fixtures/study-registered.md', 'utf8'));
});

test('keeps the layout of the unregistered get-study entry point', async () => {
  await import('../fixtures/study.js');
  const { definition, handler } = await import('../build/tools/ct-gov-get-study-tool.js');
  assert.equal(definition.name, 'ct_gov_get_study');
  assert.equal(await handler({ nctId: 'NCT00000001' }), readFileSync('fixtures/study-legacy.md', 'utf8'));
});

test('preserves calendar dates and their precision west of UTC', async () => {
  const { formatDate } = await import('../build/tools/study-details.js');
  const previous = process.env.TZ;
  try {
    process.env.TZ = 'America/Los_Angeles';
    assert.equal(formatDate('2021'), '2021');
    assert.equal(formatDate('2021-01'), 'January 2021');
    assert.equal(formatDate('2021-01-01'), 'January 1, 2021');
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test('both suggestion entry points send the package version', async t => {
  const client = await connect(t);
  const query = { input: 'test', dictionary: 'Condition' };
  const result = await client.callTool({ name, arguments: { method: 'suggest', ...query } });
  assert.match(result.content[0].text, /Test term/);
  await import('../fixtures/study.js');
  const { handler } = await import('../build/tools/ct-gov-suggest-tool.js');
  assert.match(await handler(query), /Test term/);
});
