'use strict';
const checkProgress = require('./steps/check-progress');

// Advance a saved job by at most one page per call.
module.exports = async function crawlWebsite(run, job, writePage) {
  if (job.state === 'done') return job;
  if (!job.crawl_id) {
    const start = await run('start_website_crawl', {
      url: job.start_url, max_pages: 2, max_depth: 1,
    });
    return { ...job, crawl_id: start.id, state: 'waiting', saved_count: 0, cursor: '' };
  }
  const status = await run('get_crawl_status', { crawl_id: job.crawl_id });
  if (!status.finished) return job;
  if (status.status !== 'completed') throw Error('Check crawl status before continuing.');
  const batch = await run('get_crawled_pages', {
    crawl_id: job.crawl_id, limit: 1, after_cursor: job.cursor,
  });
  const [page] = batch.pages;
  if (!page) throw Error('Expected a page. Keep the previous cursor.');
  const key = job.crawl_id + '|' + page.task_id;
  const written = await writePage(key, page);
  const progress = checkProgress({
    site: job.crawl_id, page: page.task_id, written,
    next: batch.next_cursor, saved: job.saved_count, total: status.total, more: batch.has_more,
  });
  return { ...job, ...progress };
};
