'use strict';

function integer(value, label, min, max, fallback) {
  if (value == null || value === '') return fallback;
  if (
    !['string', 'number'].includes(typeof value) ||
    !/^\d+$/.test(String(value)) ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) < min ||
    Number(value) > max
  ) {
    throw new Error(label + ' must be ' + min + ' to ' + max + '.');
  }
  return Number(value);
}
function flag(value, fallback = false) {
  if (value == null || value === '') return fallback;
  if ([true, 1, 'true', '1'].includes(value)) return true;
  if ([false, 0, 'false', '0'].includes(value)) return false;
  throw new Error('Choose Yes or No for each boolean option.');
}
function validateUrl(value) {
  let target;
  try {
    if (typeof value === 'string') target = new URL(value.trim());
  } catch {}
  if (
    !target ||
    !['http:', 'https:'].includes(target.protocol) ||
    target.username ||
    target.password ||
    target.href.length > 8192
  ) {
    throw new Error(
      'Provide a public HTTP or HTTPS page URL without embedded credentials.',
    );
  }
  return target.href;
}
function clean(value, label, max = 1000) {
  if (value == null || value === '') return '';
  if (typeof value !== 'string' || value.length > max || value.includes('\0'))
    throw new Error('Check ' + label + ' (up to ' + max + ' characters).');
  return value.trim();
}
function list(value, label) {
  const text = clean(value, label, 4000);
  return text
    .split(/\r?\n/)
    .map((v) => v.trim())
    .filter(Boolean);
}
function textFormats(data) {
  return ['markdown', ...(flag(data.include_html) ? ['html'] : []), 'links'];
}
function render(data, { asyncMode = false, file = false, site = false } = {}) {
  const out = { timeout: asyncMode ? 55000 : 18000 };
  const country = clean(data.country, 'Proxy Country', 4).toLowerCase();
  if (country && !/^[a-z]{2}$/.test(country))
    throw new Error('Use a two-letter Proxy Country such as US.');
  if (country) out.proxy = { country };
  if (flag(data.mobile)) out.mobile = true;
  const waitFor = integer(
    data.wait_ms,
    'Wait',
    0,
    asyncMode ? 30000 : 10000,
    0,
  );
  const selector = clean(data.selector, 'Wait for CSS Selector');
  if (waitFor || selector)
    out.jsRender = {
      ...(waitFor ? { waitFor } : {}),
      ...(selector ? { waitForSelector: selector } : {}),
    };
  if (!file) {
    out.onlyMainContent = flag(data.only_main_content, !site);
    const target = clean(data.target_selector, 'Target CSS Selector');
    const remove = list(data.remove_selectors, 'Remove CSS Selectors');
    if (target) out.targetSelector = target;
    if (remove.length) out.removeSelectors = remove;
  }
  return out;
}
function siteBody(data) {
  const body = {
    url: validateUrl(data.url),
    formats: ['markdown'],
    ...render(data, { asyncMode: true, site: true }),
    maxDepth: integer(data.max_depth, 'Max Depth', 1, 5, 1),
    maxPages: integer(data.max_pages, 'Max Pages', 1, 100, 3),
  };
  for (const [field, name] of [
    ['include_urls', 'includeUrls'],
    ['exclude_urls', 'excludeUrls'],
  ]) {
    const items = list(data[field], field);
    if (items.length) body[name] = items;
  }
  if (flag(data.ignore_query)) body.ignoreQuery = true;
  return body;
}
module.exports = {
  integer,
  flag,
  validateUrl,
  clean,
  textFormats,
  render,
  siteBody,
};
