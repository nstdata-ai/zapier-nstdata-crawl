'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const demo = require('./sample');
const read = require('./read-page');
const batch = require('./batch');
const pdf = require('./save-pdf');
const crawl = require('./crawl-website');
const check = require('./steps/check-progress');
const row = { source: 'A', url: 'https://example.com/' };

test('read a row and map the result to its original source', async () => {
  assert.deepEqual(await read(demo(), row), {
    ...row, task_id: 'demo-1', title: 'Example Domain', excerpt: '# Example Domain',
  });
});

test('use the accepted task ID for background reads and subsequent checks', async () => {
  const run = demo();
  const result = await read(run, row, true);
  const pending = await read(async (name, data) => {
    assert.equal(name, 'get_page_result');
    assert.equal(data.task_id, result.task_id);
    return { ready: false };
  }, result, true);
  assert.equal(pending.ready, false);
  assert.deepEqual(await read(run, pending, true), result);
});

test('retrieve the PDF bytes through the file hydrator before saving', async () => {
  const result = await pdf(demo(), row.url, async (name, bytes) => {
    assert.ok(bytes.toString().startsWith('%PDF-'));
    assert.ok(bytes.toString().endsWith('%%EOF\n'));
    return name;
  });
  assert.equal(result.file, 'Example Domain-demo-1.pdf');
});

test('match duplicate URLs to different rows when the second result arrives first', async () => {
  const run = demo();
  const order = [];
  const results = await batch((name, data) => {
    if (data.task_id) order.push(data.task_id);
    return run(name, data);
  }, [row, { ...row, source: 'B' }]);
  assert.deepEqual(order, ['demo-2', 'demo-1']);
  assert.deepEqual(results.map(r => [r.source, r.task_id, r.ready]), [
    ['A', 'demo-1', true], ['B', 'demo-2', true],
  ]);
});

test('skip lookups for unconfirmed submissions', async () => {
  const results = await batch(async (name) => {
    assert.equal(name, 'start_batch_tasks');
    return { results: [{ ...row, position: 1, state: 'unconfirmed' }] };
  }, [row]);
  assert.equal(results[0].submission_state, 'unconfirmed');
  assert.equal(results[0].task_id, undefined);
});

test('retrying a saved page updates the same record and a completed job stops', async () => {
  const run = demo();
  const pages = new Map();
  const save = async (key, data) => { pages.set(key, data); return key; };
  const job = await crawl(run, { start_url: row.url }, save);
  await assert.rejects(crawl(run, job, async () => { throw Error('write failed'); }), /write failed/);
  assert.equal(job.cursor, '');
  const first = await crawl(run, job, save);
  assert.equal(first.cursor, 'demo-next');
  assert.deepEqual(await crawl(run, job, save), first);
  const last = await crawl(run, first, save);
  assert.equal(last.state, 'done');
  assert.equal(last.saved_count, 2);
  assert.equal(pages.size, 2);
  assert.equal(await crawl(assert.fail, last, assert.fail), last);
});

test('do not move the cursor on a mismatched key, count or flag', () => {
  const saved = { site: 's', page: 'p', written: 's|p', saved: '0', total: '2', more: 'true', next: 'n' };
  for (const change of [{ written: 's|q' }, { saved: '' }, { more: 'false' }, { next: '' }])
    assert.throws(() => check({ ...saved, ...change }));
});

test('the three snippets work as standalone Code by Zapier function bodies', () => {
  // Load only the local source files, never data supplied by a page or task.
  const step = (name) => new Function('inputData',
    fs.readFileSync(require.resolve('./steps/' + name), 'utf8'));
  const out = step('sheet-row')({ ...row, task_id: 'demo-1', title: '=1+1' });
  assert.equal(out.title, "'=1+1");
  assert.equal(step('pdf-name')({ title: 'A/B.pdf', task_id: 'one' }).file_name, 'A B-one');
  assert.deepEqual(step('check-progress')({
    site: 'c', page: 'p', written: 'c|p', saved: '1', total: '2', more: 'false',
  }), { state: 'done', cursor: 'END', saved_count: 2 });
});
