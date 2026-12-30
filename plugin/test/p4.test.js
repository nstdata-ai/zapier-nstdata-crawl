'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('..');
const middleware = require('zapier-platform-core/src/http-middlewares/after/throw-for-throttling');
const run = (key, z, inputData) =>
  app.creates[key].operation.perform(z, {
    authData: { apiKey: 'fixture-only' },
    inputData,
  });
const url = 'https://example.org/';
const limited = (request) =>
  middleware({
    request,
    status: 429,
    headers: new Map([['retry-after', '2']]),
  });
test('the installed SDK throws on HTTP 429 despite skipThrowForStatus alone', () => {
  assert.throws(() => limited({ skipThrowForStatus: true }), {
    name: 'ThrottledError',
  });
});
test('single-page 429 through SDK becomes an explicit rate limit, without a second POST', async () => {
  let posts = 0;
  const z = {
    request: async (r) => {
      posts++;
      return limited(r);
    },
  };
  await assert.rejects(run('read_web_page', z, { url }), {
    code: 'rate_limited',
  });
  assert.equal(posts, 1);
});
test('SDK 429 after one receipt neither drops the ID nor replays a batch', async () => {
  let posts = 0;
  const z = {
    request: async (r) =>
      ++posts > 1
        ? limited(r)
        : {
            status: 201,
            data: {
              code: 200,
              err: false,
              data: { id: 'fixture-item', status: 'processing' },
            },
          },
  };
  const { results } = await run('start_batch_tasks', z, {
    pages: [{ url }, { url }, { url }],
  });
  assert.deepEqual(
    results.map((r) => r.state),
    ['accepted', 'rate_limited', 'not_attempted'],
  );
  assert.equal(results[0].task_id, 'fixture-item');
  assert.equal(posts, 2);
});
test('submission gating is per connection and does not delay read-only lookups', () => {
  for (const name of [
    'read_web_page',
    'generate_pdf',
    'start_page_task',
    'start_batch_tasks',
    'start_website_crawl',
  ]) {
    assert.deepEqual(app.creates[name].operation.throttle, {
      window: 5,
      limit: 1,
      scope: ['auth'],
      retry: true,
      key: 'crawl-submit',
    });
  }
  for (const name of [
    'get_page_result',
    'get_crawl_status',
    'get_crawled_pages',
  ])
    assert.equal(app.creates[name].operation.throttle, undefined);
});
