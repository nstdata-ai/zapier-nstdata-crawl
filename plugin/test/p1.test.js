'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('..');
const api = require('../api');
const op = (key) => app.creates[key].operation.perform;
const bundle = (inputData) => ({
  authData: { apiKey: 'fixture-only' },
  inputData,
});
const success = (data) => ({
  status: 200,
  data: { code: 200, err: false, data },
});
const complete = (data) =>
  success({ id: 'test-1', status: 'completed', success: true, data });
const zStub = (...responses) => {
  const calls = [];
  return {
    calls,
    request: async (req) => {
      calls.push(req);
      if (!responses.length) throw new Error('Unexpected call');
      const next = responses.shift();
      if (next instanceof Error) throw next;
      return next;
    },
  };
};
const url = 'https://example.org/';
test('connect uses only a GET and returns a masked account', async () => {
  const z = zStub(success({ email: 'demo@example.org', balance: 500 }));
  assert.deepEqual(await app.authentication.test(z, bundle({})), {
    account: 'd***@example.org',
  });
  assert.ok(z.calls[0].url.endsWith('/api/user/info'));
  assert.equal(z.calls[0].body, undefined);
  assert.equal(z.calls[0].headers['x-api-key'], 'fixture-only');
  assert.equal(z.calls[0].redirect, 'error');
});
test('invalid keys and odd envelopes fail without echoing input', async () => {
  await assert.rejects(
    app.authentication.test(zStub({ status: 401 }), bundle({})),
    /API key/,
  );
  await assert.rejects(
    app.authentication.test(
      zStub({
        status: 200,
        data: { err: true, code: 200, data: { email: 'demo@example.org' } },
      }),
      bundle({}),
    ),
    /unsuccessful/,
  );
});
test('rejects embedded credentials and malformed task IDs before sending', async () => {
  const z = zStub();
  for (const value of [
    'file:///dev/null',
    'https://user:password@example.org',
    '',
  ])
    assert.throws(() => api.validateUrl(value));
  await assert.rejects(
    op('get_page_result')(z, bundle({ task_id: '../user/info' })),
    /valid/,
  );
  assert.equal(z.calls.length, 0);
});
test('maps a short unicode excerpt, title, and link count without references', async () => {
  const z = zStub(
    complete({
      metadata: { title: 'Page' },
      links: ['x'],
      markdown: '😀'.repeat(241),
      markdownRef: 'hidden',
    }),
  );
  const result = await op('read_web_page')(z, bundle({ url, selector: 'h1' }));
  assert.equal(Array.from(result.excerpt).length, 240);
  assert.equal(result.title, 'Page');
  assert.equal(result.link_count, 1);
  assert.equal(result.markdownRef, undefined);
  assert.deepEqual(z.calls[0].body.jsRender, { waitForSelector: 'h1' });
});
test('a completed HTTP request can still be a failed scrape', async () => {
  const z = zStub({
    ...success({
      status: 'failed',
      success: false,
      errorCode: 'internal_error',
    }),
    status: 201,
  });
  await assert.rejects(
    op('read_web_page')(z, bundle({ url })),
    /internal_error/,
  );
});
test('new task checks wait limit before sending, async request returns the id', async () => {
  const z = zStub(success({ id: 'task-1', status: 'processing' }));
  await assert.rejects(
    op('start_page_task')(z, bundle({ url, wait_ms: 30001 })),
    /30000/,
  );
  const item = await op('start_page_task')(z, bundle({ url, wait_ms: 30000 }));
  assert.equal(item.id, 'task-1');
  assert.equal(z.calls.length, 1);
  assert.equal(z.calls[0].body.jsRender.waitFor, 30000);
  assert.ok(z.calls[0].url.endsWith('?async=true'));
});
test('processing is not failure, same task can be completed and storage read without re-submission', async () => {
  const z = zStub(
    success({ status: 'processing', success: false }),
    complete({ markdownRef: 'a+b/c=' }),
    { status: 200, buffer: async () => Buffer.from('content') },
  );
  const query = () => op('get_page_result')(z, bundle({ task_id: 'test-1' }));
  const pending = await query();
  assert.equal(pending.ready, false);
  assert.ok(!('markdown' in pending));
  const done = await query();
  assert.equal(done.markdown, 'content');
  assert.ok(z.calls.every((x) => x.method !== 'POST'));
  assert.equal(z.calls[2].params.st, 'a+b/c=');
});
test('a PDF pointer carries only its job id, never a key or a storage reference', async () => {
  const z = zStub(complete({ pdfRef: 'hidden' }));
  z.dehydrateFile = (fn, input) => {
    assert.equal(fn, app.hydrators.downloadPdf);
    return input;
  };
  const item = await op('generate_pdf')(z, bundle({ url }));
  assert.deepEqual(item.file, { task_id: 'test-1' });
  assert.doesNotMatch(JSON.stringify(item), /hidden|fixture-only/);
});
test('invalid and expired PDFs are rejected before stashing', async () => {
  for (const file of [
    { status: 200, buffer: async () => Buffer.from('Not PDF') },
    { status: 410 },
  ]) {
    const z = zStub(complete({ pdfRef: 'hidden' }), file);
    await assert.rejects(
      app.hydrators.downloadPdf(z, bundle({ task_id: 'test-1' })),
      /PDF|expired/,
    );
  }
});
test('valid PDF is passed to stashing with its content type and size', async () => {
  const bytes = Buffer.from('%PDF-1.7\nfixture\n%%EOF');
  const z = zStub(complete({ pdfRef: 'hidden' }), {
    status: 200,
    buffer: async () => bytes,
  });
  z.stashFile = (...args) => args;
  assert.deepEqual(
    await app.hydrators.downloadPdf(z, bundle({ task_id: 'test-1' })),
    [bytes, bytes.length, 'page-test-1.pdf', 'application/pdf'],
  );
});
test('invalid and oversized batches cannot partially submit', async () => {
  const z = zStub();
  for (const pages of [
    [],
    Array(5).fill({ url }),
    [{ url }, { url: 'oops' }],
  ]) {
    await assert.rejects(op('start_batch_tasks')(z, bundle({ pages })));
  }
  assert.equal(z.calls.length, 0);
});
test('429 preserves prior IDs, stops before the next URL, and never repeats a submission', async () => {
  const z = zStub(success({ id: 'job', status: 'processing' }), {
    status: 429,
  });
  const { results, accepted } = await op('start_batch_tasks')(
    z,
    bundle({ pages: [{ url, source: 'row2' }, { url }, { url }] }),
  );
  assert.equal(accepted, 1);
  assert.equal(results[0].source, 'row2');
  assert.equal(results[0].task_id, 'job');
  assert.deepEqual(
    results.map((r) => r.state),
    ['accepted', 'rate_limited', 'not_attempted'],
  );
  assert.equal(z.calls.length, 2);
});
test('lost acknowledgement is unconfirmed, not silently resubmitted', async () => {
  const z = zStub(new Error('socket closed'));
  const { results } = await op('start_batch_tasks')(
    z,
    bundle({ pages: [{ url }, { url }] }),
  );
  assert.deepEqual(
    results.map((r) => r.state),
    ['unconfirmed', 'not_attempted'],
  );
  assert.equal(z.calls.length, 1);
});
