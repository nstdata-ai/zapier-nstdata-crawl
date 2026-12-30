'use strict';

// Keep each receipt intact. The same URL can occur more than once.
module.exports = async function batch(run, pages) {
  const { results } = await run('start_batch_tasks', { pages });
  const rows = results.map(({ source, task_id, state, position, url }) => ({
    source, url, task_id, position, submission_state: state,
  }));
  // Read the last item first to demonstrate out-of-order completion.
  for (const row of [...rows].reverse()) {
    if (row.submission_state !== 'accepted') continue;
    const result = await run('get_page_result', { task_id: row.task_id });
    row.ready = result.ready;
    if (result.ready) row.title = result.title;
  }
  return rows;
};
