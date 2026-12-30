'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const app = require('..');
const id = 'site-1',
  url = 'https://example.com/scraping';
const inProgress = { id, status: 'scraping' };
const run = async (key, inputData, data) => {
  let calls = 0;
  const z = {
    request: async () => {
      calls += 1;
      return { status: 200, data: { code: 200, err: false, data } };
    },
  };
  const response = await app.creates[key].operation.perform(z, {
    inputData,
    authData: { apiKey: 'dummy' },
  });
  assert.equal(calls, 1);
  return response;
};
test('page and website submission expose the same public progress status', async () => {
  for (const key of ['start_page_task', 'start_website_crawl']) {
    assert.deepEqual(await run(key, { url }, inProgress), {
      id,
      status: 'processing',
    });
  }
});
test('batch normalizes only the task status, preserving URL and source key', async () => {
  const row = { url, source: 'scraping' };
  const result = await run('start_batch_tasks', { pages: [row] }, inProgress);
  assert.deepEqual(result.results[0], {
    ...row,
    task_id: id,
    status: 'processing',
    state: 'accepted',
    position: 1,
  });
});
test('progress queries keep Ready and Finished false until the job is complete', async () => {
  assert.deepEqual(await run('get_page_result', { task_id: id }, inProgress), {
    id,
    status: 'processing',
    ready: false,
  });
  assert.deepEqual(
    await run('get_crawl_status', { crawl_id: id }, inProgress),
    { id, status: 'processing', finished: false },
  );
});
test('a mixed website result preserves returned page title, URL and body verbatim', async () => {
  const result = await run(
    'get_crawled_pages',
    { crawl_id: id },
    {
      data: [
        { taskId: 'a', status: 'scraping', url },
        {
          taskId: 'b',
          status: 'completed',
          success: true,
          url,
          data: {
            metadata: { title: 'Scraping, crawling, and results' },
            markdown: '# scraping',
          },
        },
      ],
    },
  );
  assert.equal(result.pages[0].status, 'processing');
  assert.equal(result.pages[0].success, false);
  assert.equal(result.pages[1].status, 'completed');
  assert.equal(result.pages[1].url, url);
  assert.equal(result.pages[1].title, 'Scraping, crawling, and results');
  assert.equal(result.pages[1].markdown, '# scraping');
});
test('connection setup points to the dashboard and no visible metadata uses the internal status', () => {
  assert.match(app.authentication.fields[0].helpText, /Crawl Playground/);
  const visible = Object.values(app.creates).map(
    ({ display, noun, operation }) => [
      display,
      noun,
      operation.inputFields,
      operation.outputFields,
      operation.sample,
    ],
  );
  assert.doesNotMatch(
    JSON.stringify([visible, app.authentication.fields]),
    /scraping/i,
  );
});
