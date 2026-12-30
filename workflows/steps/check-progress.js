// Code by Zapier > Run JavaScript. Use only after saving one page (Page Limit = 1).
function checkProgress({ site, page, written, next, saved, total, more }) {
  if (!site || !page || written !== site + '|' + page)
    throw Error('Page key mismatch. Keep the previous cursor.');
  const n = Number(saved) + 1;
  const size = Number(total);
  const flag = String(more).trim().toLowerCase();
  if (!/^\d+$/.test(String(saved)) || !/^\d+$/.test(String(total)) ||
      !['true', 'false', '1', '0'].includes(flag) ||
      !Number.isSafeInteger(n) || !Number.isSafeInteger(size) || n > size)
    throw Error('Invalid count or flag. Keep the previous cursor.');
  const hasMore = flag === 'true' || flag === '1';
  if (hasMore !== (n < size) || hasMore !== Boolean(String(next ?? '').trim()))
    throw Error('Cursor and count disagree. Check saved pages.');
  return { state: hasMore ? 'waiting' : 'done',
    cursor: hasMore ? next : 'END', saved_count: n };
}

if (typeof inputData !== 'undefined') return checkProgress(inputData);
module.exports = checkProgress;
