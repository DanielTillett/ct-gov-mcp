import test from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('distinguish missing provider fields from a valid empty result', async t => {
  for (const empty of [false, true]) {
    const client = new Client({ name: 'test', version: '1' });
    t.after(() => client.close());
    await client.connect(new StdioClientTransport({
      command: process.execPath,
      args: ['--import', './fixtures/response.js', 'build/index.js'],
      env: empty ? { EMPTY: 'yes' } : {},
    }));
    const name = 'ct_gov_studies';
    const search = client.callTool({ name, arguments: { method: 'search', condition: 'example' } });
    if (empty) assert.ok(!(await search).isError);
    else await assert.rejects(search, /Missing ClinicalTrials.gov studies/);
    await assert.rejects(client.callTool({
      name, arguments: { method: 'suggest', input: 'test', dictionary: 'Condition' },
    }), /Provider offline/);
  }
});
