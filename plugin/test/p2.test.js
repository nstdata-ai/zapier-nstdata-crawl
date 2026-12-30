'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('..');
const ok = (data) => ({ status: 200, data: { code: 200, err: false, data } });
const completed = (data) =>
  ok({ id: 'task1', success: true, status: 'completed', data });
const file = (value) => ({
  status: 200,
  buffer: async () => Buffer.from(value),
});
const bundle = (inputData) => ({
  inputData,
  authData: { apiKey: 'test-only' },
});
const url = 'https://example.com/';
const run = (key, z, input) =>
  app.creates[key].operation.perform(z, bundle(input));
function stub(...responses) {
  const calls = [];
  return {
    calls,
    request: async (req) => {
      calls.push(req);
      const response = responses.shift();
      if (response instanceof Error) throw response;
      assert.ok(response);
      return response;
    },
    dehydrateFile: (fn, input) => ({ name: fn.name, input }),
    stashFile: (...args) => args,
  };
}
const lookup = (z) => run('get_page_result', z, { task_id: 'task1' });
const query = (z, after_cursor) =>
  run('get_crawled_pages', z, { crawl_id: 'crawl1', after_cursor });
const row = (taskId, data = { markdown: 'sample' }) => ({
  taskId,
  url,
  status: 'completed',
  success: true,
  data,
});
test('the eight release actions have distinct fields and safe samples', () => {
  assert.deepEqual(Object.keys(app.creates).sort(), [
    'generate_pdf',
    'get_crawl_status',
    'get_crawled_pages',
    'get_page_result',
    'read_web_page',
    'start_batch_tasks',
    'start_page_task',
    'start_website_crawl',
  ]);
  for (const [key, { display, operation, ...item }] of Object.entries(
    app.creates,
  )) {
    assert.equal(item.key, key);
    assert.match(display.description, /\.$/);
    assert.doesNotMatch(
      JSON.stringify(operation.sample),
      /Ref|apiKey|test-only/,
    );
    for (const fields of [operation.inputFields, operation.outputFields]) {
      assert.equal(new Set(fields.map((f) => f.key)).size, fields.length);
    }
  }
});
test('user choices map to the current SDK request and only selected data is returned', async () => {
  const z = stub(
    completed({
      markdownRef: 'secret-text',
      htmlRef: 'secret-html',
      links: [url],
      rawDataRef: 'secret-raw',
    }),
    file('text'),
    file('<p>text</p>'),
  );
  const out = await run('read_web_page', z, {
    url,
    include_html: 'true',
    only_main_content: 'false',
    wait_ms: '500',
    selector: 'h1',
    target_selector: 'article',
    remove_selectors: 'footer\nnav',
    mobile: 'true',
    country: 'GB',
  });
  assert.deepEqual(z.calls[0].body, {
    url,
    formats: ['markdown', 'html', 'links'],
    timeout: 18000,
    onlyMainContent: false,
    mobile: true,
    proxy: { country: 'gb' },
    jsRender: { waitFor: 500, waitForSelector: 'h1' },
    targetSelector: 'article',
    removeSelectors: ['footer', 'nav'],
  });
  assert.equal(out.html, '<p>text</p>');
  assert.equal(out.markdown, 'text');
  assert.deepEqual(out.links, [{ url }]);
  assert.doesNotMatch(JSON.stringify(out), /secret/);
});
test('all inputs are checked prior to batch and site submission', async () => {
  const z = stub();
  for (const input of [
    { wait_ms: 1.5 },
    { country: 'USA' },
    { include_html: 'maybe' },
    { mobile: 'nope' },
    { target_selector: 123 },
  ]) {
    await assert.rejects(
      run('start_batch_tasks', z, { pages: [{ url }], ...input }),
    );
  }
  for (const input of [
    { max_depth: 0 },
    { max_pages: 101 },
    { max_depth: 6 },
    { max_pages: -2 },
  ]) {
    await assert.rejects(run('start_website_crawl', z, { url, ...input }));
  }
  await assert.rejects(
    run('get_crawled_pages', z, { crawl_id: 'crawl1', limit: 5 }),
  );
  assert.equal(z.calls.length, 0);
});
test('permission, credit, rate, authentication, missing and service errors are actionable and sanitized', async () => {
  for (const [status, code] of [
    [401, 'auth'],
    [402, 'credits'],
    [403, 'permission'],
    [429, 'rate_limited'],
    [410, 'expired'],
    [503, 'lookup'],
  ]) {
    for (const res of [
      { status },
      {
        status: 200,
        data: { code: status, err: true, message: 'private snapshot' },
      },
    ]) {
      await assert.rejects(lookup(stub(res)), (error) => {
        assert.doesNotMatch(error.message, /private snapshot|test-only/);
        assert.equal(
          error.code,
          status === 503 && res.status === 200 ? 'response' : code,
        );
        return true;
      });
    }
  }
  await assert.rejects(
    lookup(stub(new Error('private snapshot'))),
    /Retry this lookup/,
  );
});
test('failed, expired, mismatched or oversized results never yield blank text', async () => {
  for (const r of [
    ok({ status: 'expired' }),
    ok({ status: 'failed', errorCode: 'private snapshot' }),
    ok({ id: 'other', status: 'processing' }),
    completed({ markdown: '   ' }),
    completed({ markdown: 'x'.repeat(5 * 1024 * 1024) }),
  ]) {
    await assert.rejects(
      lookup(stub(r)),
      (err) => !err.message.includes('private snapshot'),
    );
  }
  for (const buf of [Buffer.alloc(0), Buffer.alloc(10 * 1024 * 1024 + 1)]) {
    await assert.rejects(
      lookup(stub(completed({ markdownRef: 'ref' }), file(buf))),
      /10 MiB/,
    );
  }
});
test('mixed rejection and duplicate URLs retain positional keys and earlier IDs; no automatic retries', async () => {
  const z = stub(
    ok({ id: 'one', status: 'processing' }),
    { status: 422 },
    ok({ id: 'three', status: 'queued' }),
    { status: 402 },
  );
  const pages = ['row1', 'row2', 'row3', 'row4'].map((source) => ({
    url,
    source,
  }));
  const actual = await run('start_batch_tasks', z, { pages });
  assert.equal(actual.accepted, 2);
  assert.equal(z.calls.length, 4);
  assert.deepEqual(
    actual.results.map((x) => [x.source, x.state, x.task_id]),
    [
      ['row1', 'accepted', 'one'],
      ['row2', 'rejected', undefined],
      ['row3', 'accepted', 'three'],
      ['row4', 'credits', undefined],
    ],
  );
});
test('ambiguous server errors preserve unknown receipt and stop the batch', async () => {
  const z = stub({ status: 500 });
  const { results } = await run('start_batch_tasks', z, {
    pages: [{ url }, { url }],
  });
  assert.deepEqual(
    results.map((r) => r.state),
    ['unconfirmed', 'not_attempted'],
  );
  assert.equal(z.calls.length, 1);
});
test('only PDF downloads are registered and no field advertises a screenshot', () => {
  assert.deepEqual(Object.keys(app.hydrators), ['downloadPdf']);
  assert.doesNotMatch(JSON.stringify(app), /screenshot|page\.png/i);
});
test('legacy screenshot-only tasks cannot return a file or fetch its storage', async () => {
  const z = stub(completed({ screenshotRef: 'private-ref' }));
  await assert.rejects(lookup(z), /No readable markdown/);
  assert.equal(z.calls.length, 1);
  assert.equal(z.calls[0].method || 'GET', 'GET');
});
test('a delayed PDF can still be retrieved by task ID, with file save failures reported', async () => {
  const data = {
    pdf: Buffer.from('%PDF-1.7\nfixture\n%%EOF').toString('base64'),
  };
  const z = stub(completed(data), completed(data), completed(data));
  const result = await lookup(z);
  assert.deepEqual(result.file, {
    name: 'downloadPdf',
    input: { task_id: 'task1' },
  });
  const download = () =>
    app.hydrators.downloadPdf(z, bundle(result.file.input));
  const args = await download();
  assert.equal(args[2], 'page-task1.pdf');
  assert.equal(args[3], 'application/pdf');
  z.stashFile = async () => {
    throw new Error('private snapshot');
  };
  await assert.rejects(download(), /Retry the file step/);
});
test('website crawl is bounded and a finished job can contain failed pages', async () => {
  const z = stub(
    ok({ id: 'crawl1', status: 'processing' }),
    ok({
      id: 'crawl1',
      status: 'completed',
      total: 3,
      pending: 0,
      failed: 1,
      completed: 2,
    }),
  );
  await run('start_website_crawl', z, {
    url,
    include_urls: '/docs/\n/blog/',
    exclude_urls: '/old/',
    ignore_query: true,
  });
  assert.deepEqual(z.calls[0].body, {
    url,
    formats: ['markdown'],
    maxDepth: 1,
    maxPages: 3,
    onlyMainContent: false,
    timeout: 55000,
    includeUrls: ['/docs/', '/blog/'],
    excludeUrls: ['/old/'],
    ignoreQuery: true,
  });
  const status = await run('get_crawl_status', z, { crawl_id: 'crawl1' });
  assert.equal(status.finished, true);
  assert.equal(status.failed, 1);
});
test('resume 2+1 pages after partial write with stable keys including individual failures', async () => {
  const first = ok({
    data: [
      row('a', { markdownRef: 'hidden' }),
      {
        url,
        taskId: 'b',
        status: 'failed',
        success: false,
        errorMessage: 'private snapshot',
        errorCode: 'timeout',
      },
    ],
    nextCursor: 'next+/',
  });
  const z = stub(
    first,
    file('one'),
    first,
    file('one'),
    ok({ data: [row('c')], nextCursor: null }),
  );
  const a = await query(z);
  assert.equal(a.count, 2);
  assert.equal(a.pages[1].error, 'timeout');
  assert.equal(a.has_more, true);
  assert.doesNotMatch(JSON.stringify(a), /private snapshot|hidden/);
  const store = new Map();
  const put = (r) => store.set(a.id + '/' + r.task_id, r);
  put(a.pages[0]);
  (await query(z)).pages.forEach(put);
  const last = await query(z, a.next_cursor);
  last.pages.forEach(put);
  assert.equal(store.size, 3);
  assert.equal(last.has_more, false);
  assert.equal(last.next_cursor, '');
  assert.deepEqual(z.calls.at(-1).params, { limit: 2, after_cursor: 'next+/' });
  assert.ok(z.calls.every((r) => r.method !== 'POST'));
});
test('empty pages are safe and repeated cursors, missing contents or repeated IDs cannot advance progress', async () => {
  const empty = await query(stub(ok({ data: null })));
  assert.equal(empty.count, 0);
  assert.equal(empty.has_more, false);
  for (const item of [
    { data: [row('a')], nextCursor: 'same' },
    { data: [row('a', {}), row('b')] },
    { data: [row('a'), row('a')] },
  ]) {
    await assert.rejects(query(stub(ok(item)), 'same'));
  }
});
