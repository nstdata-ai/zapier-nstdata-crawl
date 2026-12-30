'use strict';
const api = require('./api');
const { validateUrl, clean, render, textFormats } = require('./inputs');

function checkedOutput(result) {
  if (Buffer.byteLength(JSON.stringify(result)) > 5 * 1024 * 1024)
    throw new Error(
      'Output exceeds 5 MiB. Reduce the page limit or narrow the requested content. No text was truncated.',
    );
  return result;
}
async function getText(z, bundle, data, key, deadline) {
  let value = data[key];
  if (!value?.trim?.() && data[key + 'Ref']) {
    const bytes = await api.readStorage(
      z,
      bundle,
      data[key + 'Ref'],
      api.timeLeft(deadline),
    );
    value = bytes.toString('utf8');
  }
  if (typeof value !== 'string' || !value.trim())
    throw new Error(
      'No readable ' + key + ' was returned by Nstdata. Check the filters.',
    );
  return value;
}
async function textResult(z, bundle, id, data, deadline, wantHtml = false) {
  const markdown = await getText(z, bundle, data, 'markdown', deadline);
  const links = Array.isArray(data.links)
    ? data.links.filter((l) => typeof l === 'string').map((url) => ({ url }))
    : [];
  const result = {
    id,
    title: data.metadata?.title || '',
    excerpt: Array.from(markdown.replace(/\s+/gu, ' ').trim().slice(0, 480))
      .slice(0, 240)
      .join(''),
    markdown,
    link_count: links.length,
    links,
  };
  if (wantHtml || data.html || data.htmlRef)
    result.html = await getText(z, bundle, data, 'html', deadline);
  return checkedOutput(result);
}
async function readPage(z, bundle) {
  const deadline = Date.now() + 25500;
  const formats = textFormats(bundle.inputData);
  const { id, data } = await api.submit(z, bundle, formats);
  try {
    return await textResult(
      z,
      bundle,
      id,
      data,
      deadline,
      formats.includes('html'),
    );
  } catch (e) {
    throw new Error(
      e.message +
        ' Check task ' +
        id +
        ' with Get Page Result before resubmitting.',
    );
  }
}
function startPage(z, bundle) {
  return api.submit(z, bundle, textFormats(bundle.inputData), true);
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function startBatch(z, bundle) {
  const input = bundle.inputData;
  if (
    !Array.isArray(input.pages) ||
    input.pages.length < 1 ||
    input.pages.length > 4
  )
    throw new Error('Provide one to four pages per batch.');
  const rows = input.pages.map((row, i) => ({
    position: i + 1,
    source: clean(row?.source, 'Source Row', 200) || String(i + 1),
    url: validateUrl(row?.url),
  }));
  // Validate the entire submission before creating even the first task.
  render(input, { asyncMode: true });
  textFormats(input);
  const deadline = Date.now() + 24500;
  const results = [];
  let halted = false;
  for (const row of rows) {
    if (!halted && row.position > 1) await sleep(1200);
    if (halted || Date.now() + 4600 >= deadline) {
      halted = true;
      results.push({ ...row, state: 'not_attempted' });
      continue;
    }
    try {
      const item = await startPage(z, {
        ...bundle,
        inputData: { ...input, url: row.url },
      });
      results.push({
        ...row,
        state: 'accepted',
        task_id: item.id,
        status: item.status,
      });
    } catch (e) {
      const known = [
        'rate_limited',
        'auth',
        'permission',
        'credits',
        'rejected',
        'unconfirmed',
      ].includes(e.code);
      const state = known ? e.code : 'unconfirmed';
      results.push({
        ...row,
        state,
        message: known
          ? e.message
          : 'Check the original request before resubmitting.',
      });
      halted = state !== 'rejected';
    }
  }
  return {
    results,
    accepted: results.filter((r) => r.state === 'accepted').length,
  };
}

async function taskData(z, bundle, id) {
  const task = await api.fetchTask(z, bundle, id);
  if (task.id && task.id !== id)
    throw new Error('The returned task ID did not match.');
  return task;
}
async function downloadPdf(z, bundle) {
  const id = api.checkId(bundle.inputData.task_id);
  const deadline = Date.now() + 21500;
  const data = api.completed(await taskData(z, bundle, id));
  let bytes;
  if (data.pdfRef)
    bytes = await api.readStorage(
      z,
      bundle,
      data.pdfRef,
      api.timeLeft(deadline),
    );
  else if (typeof data.pdf === 'string')
    bytes = Buffer.from(data.pdf, 'base64');
  if (!bytes?.length || bytes.length > 10 * 1024 * 1024)
    throw new Error(
      'Missing or oversized file. Check the original Nstdata task.',
    );
  if (
    bytes.subarray(0, 5).toString() !== '%PDF-' ||
    !bytes.subarray(-1024).includes('%%EOF')
  )
    throw new Error('Nstdata did not return a complete PDF.');
  try {
    return await z.stashFile(
      bytes,
      bytes.length,
      'page-' + id + '.pdf',
      'application/pdf',
    );
  } catch {
    throw new Error(
      'Could not save the file. Retry the file step with the original task ID.',
    );
  }
}
function pdfResult(z, id, data) {
  if (!data.pdfRef && !data.pdf)
    throw new Error('No PDF file was returned for task ' + id + '.');
  return {
    id,
    title: data.metadata?.title || '',
    file: z.dehydrateFile(downloadPdf, { task_id: id }),
  };
}
async function generatePdf(z, bundle) {
  const { id, data } = await api.submit(z, bundle, ['pdf']);
  return pdfResult(z, id, data);
}
async function getResult(z, bundle) {
  const id = api.checkId(bundle.inputData.task_id);
  const deadline = Date.now() + 25000;
  const task = await taskData(z, bundle, id);
  if (api.pending(task.status))
    return { id, status: task.status, ready: false };
  const data = api.completed(task);
  const output =
    data.pdfRef || data.pdf
      ? pdfResult(z, id, data)
      : await textResult(z, bundle, id, data, deadline);
  return { ...output, status: task.status, ready: true };
}
async function pages(z, bundle) {
  const deadline = Date.now() + 25000;
  const { id, next, rows } = await api.siteList(z, bundle);
  const pages = [];
  const seen = new Set();
  for (const row of rows) {
    const task_id = api.checkId(row?.taskId);
    if (seen.has(task_id))
      throw new Error('Duplicate page task ID. Keep the last saved cursor.');
    seen.add(task_id);
    const page = {
      task_id,
      url: validateUrl(row.url),
      status: api.displayStatus(row.status),
      success: row.success === true && row.status === 'completed',
    };
    if (page.success) {
      const data = api.completed(row);
      page.title = data.metadata?.title || '';
      page.markdown = await getText(z, bundle, data, 'markdown', deadline);
    } else if (!api.pending(page.status)) {
      if (
        !['completed', 'failed', 'expired'].includes(row.status) ||
        (row.success !== false && row.status === 'completed')
      )
        throw new Error(
          'Unexpected crawl page state. Keep the last saved cursor.',
        );
      page.error = [
        'timeout',
        'internal_error',
        'blocked',
        'expired',
        'invalid_url',
      ].includes(row.errorCode)
        ? row.errorCode
        : 'unsuccessful';
    }
    pages.push(page);
  }
  return checkedOutput({
    id,
    count: pages.length,
    has_more: Boolean(next),
    next_cursor: next,
    pages,
  });
}
module.exports = {
  startBatch,
  startPage,
  readPage,
  getResult,
  generatePdf,
  downloadPdf,
  pages,
};
