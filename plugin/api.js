'use strict';
const { validateUrl, render, siteBody, integer, clean } = require('./inputs');
const BASE = 'https://api.nstdata.io/api/v1';
const CRAWL = '/crawl';
const MAX_BYTES = 10 * 1024 * 1024;
const pending = (status) =>
  ['pending', 'queued', 'processing', 'scraping', 'running'].includes(status);
// Only translate a service status, never page content or user mapping keys.
function displayStatus(status) {
  return status === 'scraping' ? 'processing' : status;
}
const safeId = (id) =>
  typeof id === 'string' && /^[A-Za-z0-9_-]{1,160}$/.test(id);
function checkId(id) {
  if (!safeId(id)) throw new Error('Enter a valid Nstdata task ID.');
  return id;
}
function problem(code, message) {
  return Object.assign(new Error(message), { code });
}
function unknown() {
  return problem(
    'unconfirmed',
    'Nstdata did not confirm submission. Check your task history before retrying.',
  );
}
function failStatus(code, submitting) {
  switch (code) {
    case 400:
    case 422:
      throw problem(
        'rejected',
        'Nstdata rejected these fields. Check the page URL and rendering options.',
      );
    case 401:
      throw problem(
        'auth',
        'Nstdata rejected the API key. Check your key and reconnect.',
      );
    case 403:
      throw problem(
        'permission',
        'Nstdata denied access. Check the API key and Crawl permissions.',
      );
    case 402:
      throw problem(
        'credits',
        'Insufficient Nstdata credits. Check the account balance.',
      );
    case 404:
    case 410:
      throw problem(
        'expired',
        'Nstdata task or file is missing or expired. Verify its ID and account.',
      );
    case 429:
      throw problem(
        'rate_limited',
        'Nstdata rate limit reached. Wait before trying again.',
      );
  }
  if (submitting) throw unknown();
  throw problem(
    'lookup',
    'Nstdata request failed (HTTP ' + code + '). Retry this lookup later.',
  );
}
async function request(z, bundle, path, opts = {}) {
  const key = bundle.authData?.apiKey?.trim();
  if (!key) throw problem('auth', 'Enter your Nstdata API key.');
  const post = opts.method === 'POST';
  let r;
  try {
    r = await z.request({
      url: BASE + path,
      headers: {
        'x-api-key': key,
        Accept: opts.raw ? '*/*' : 'application/json',
      },
      redirect: 'error',
      // Zapier Core 19 handles 429 before skipThrowForStatus. Return the
      // response so we can preserve preceding batch receipts without replay.
      throwForThrottlingEarly: false,
      skipThrowForStatus: true,
      size: MAX_BYTES,
      timeout: 10000,
      ...opts,
    });
  } catch {
    if (post) throw unknown();
    throw problem(
      'network',
      'Could not reach Nstdata. Retry this lookup later.',
    );
  }
  if (!(r.status >= 200 && r.status < 300)) failStatus(r.status, post);
  if (opts.raw) return r;
  const body = r.data;
  if (
    body?.err !== false ||
    body.code !== 200 ||
    !body.data ||
    typeof body.data !== 'object'
  ) {
    if ([400, 401, 402, 403, 404, 410, 422, 429].includes(body?.code))
      failStatus(body.code, post);
    if (post) throw unknown();
    throw problem('response', 'Nstdata returned an unsuccessful response.');
  }
  return body.data;
}
async function connect(z, bundle) {
  const user = await request(z, bundle, '/api/user/info');
  if (typeof user.email !== 'string' || !/^\S+@[^@\s]+$/.test(user.email))
    throw new Error('Could not verify the Nstdata account.');
  const [name, domain] = user.email.split('@');
  return { account: name.slice(0, 1) + '***@' + domain };
}
function completed(task) {
  if (pending(task.status))
    throw problem(
      'pending',
      'Task is still running. Look it up again with the same task ID.',
    );
  if (task.status === 'expired')
    throw problem(
      'expired',
      'The Nstdata task expired. Check the original task and retention period.',
    );
  if (task.status !== 'completed' || task.success !== true || !task.data) {
    const reason = [
      'timeout',
      'internal_error',
      'expired',
      'invalid_url',
      'blocked',
    ].includes(task.errorCode)
      ? task.errorCode
      : 'unsuccessful';
    throw problem(
      'failed',
      'Nstdata task failed (' + reason + '). Check the task before retrying.',
    );
  }
  return task.data;
}
function timeLeft(deadline, cap = 14000) {
  const remaining = Math.floor(deadline - Date.now());
  if (remaining < 400)
    throw problem(
      'budget',
      'Not enough time left. Retry the lookup with the original ID or a smaller page limit.',
    );
  return Math.min(cap, remaining);
}
async function fetchTask(z, bundle, id, timeout = 10000) {
  const task = await request(z, bundle, CRAWL + '/scrape/' + checkId(id), {
    timeout,
  });
  return { ...task, status: displayStatus(task.status) };
}
async function submit(z, bundle, formats, asyncMode = false) {
  const input = bundle.inputData;
  const file = formats.includes('pdf');
  const body = {
    url: validateUrl(input.url),
    formats,
    ...render(input, { asyncMode, file }),
  };
  const task = await request(
    z,
    bundle,
    CRAWL + '/scrape' + (asyncMode ? '?async=true' : ''),
    { method: 'POST', body, timeout: asyncMode ? 4500 : 24000 },
  );
  if (!asyncMode && !pending(task.status) && task.status !== 'completed')
    completed(task);
  if (!safeId(task.id)) throw unknown();
  if (asyncMode)
    return { id: task.id, status: displayStatus(task.status) || 'submitted' };
  if (pending(task.status))
    throw problem(
      'pending',
      'Use Get Page Result for task ' +
        task.id +
        ' instead of submitting again.',
    );
  return { id: task.id, data: completed(task) };
}
async function readStorage(z, bundle, ref, timeout = 14000) {
  if (!ref || typeof ref !== 'string')
    throw problem('missing', 'No file reference returned by Nstdata.');
  const r = await request(z, bundle, CRAWL + '/storage/read', {
    params: { st: ref },
    raw: true,
    timeout,
  });
  let bytes;
  try {
    bytes = await r.buffer();
  } catch {
    throw problem(
      'download',
      'Nstdata file could not be read within the size and time limits.',
    );
  }
  if (!Buffer.isBuffer(bytes) || !bytes.length || bytes.length > MAX_BYTES)
    throw problem(
      'size',
      'Nstdata returned an empty file or a file larger than 10 MiB.',
    );
  return bytes;
}
async function startSite(z, bundle) {
  const task = await request(z, bundle, CRAWL, {
    method: 'POST',
    body: siteBody(bundle.inputData),
  });
  if (!safeId(task.id)) throw unknown();
  return { id: task.id, status: displayStatus(task.status) || 'submitted' };
}
async function siteStatus(z, bundle) {
  const id = checkId(bundle.inputData.crawl_id);
  const res = await request(z, bundle, CRAWL + '/' + id);
  if (res.id && res.id !== id)
    throw new Error('The returned crawl ID did not match.');
  if (
    !pending(res.status) &&
    !['completed', 'failed', 'expired', 'cancelled', 'canceled'].includes(
      res.status,
    )
  )
    throw new Error('Nstdata returned an unknown crawl status.');
  const output = {
    id,
    status: displayStatus(res.status),
    finished: !pending(res.status),
  };
  for (const field of ['completed', 'pending', 'failed', 'total']) {
    if (res[field] != null)
      output[field] = integer(res[field], field, 0, Number.MAX_SAFE_INTEGER);
  }
  return output;
}
async function siteList(z, bundle) {
  const input = bundle.inputData,
    id = checkId(input.crawl_id);
  const limit = integer(input.limit, 'Page Limit', 1, 4, 2);
  const cursor = clean(input.after_cursor, 'After Cursor', 2048);
  const params = { limit, ...(cursor ? { after_cursor: cursor } : {}) };
  const r = await request(z, bundle, CRAWL + '/' + id + '/pages', { params });
  const next = clean(r.nextCursor, 'Next Cursor', 2048);
  if (next && next === cursor)
    throw new Error(
      'Nstdata repeated the cursor. Stop and keep the last saved cursor.',
    );
  if (r.data !== null && !Array.isArray(r.data))
    throw new Error('Nstdata returned an invalid crawl page list.');
  if ((r.data || []).length > limit)
    throw new Error(
      'The crawl page response exceeded the requested limit. Keep the current cursor.',
    );
  return { id, next, rows: r.data || [] };
}
module.exports = {
  validateUrl,
  displayStatus,
  checkId,
  pending,
  completed,
  connect,
  submit,
  readStorage,
  fetchTask,
  timeLeft,
  startSite,
  siteStatus,
  siteList,
};
