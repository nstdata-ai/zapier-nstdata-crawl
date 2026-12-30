'use strict';
const sheetRow = require('./steps/sheet-row');

// Use a trigger row. Run once now, or resume a saved background task.
module.exports = async function readPage(run, row, background = false) {
  let task = row.task_id;
  if (background && !task) task = (await run('start_page_task', { url: row.url })).id;
  const result = task
    ? await run('get_page_result', { task_id: task })
    : await run('read_web_page', { url: row.url });
  if (result.ready === false) return { ...row, task_id: task, ready: false };
  return sheetRow({ ...row, title: result.title, excerpt: result.excerpt, task_id: result.id });
};
