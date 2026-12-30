// Code by Zapier > Run JavaScript. Map source, url, task_id, title and excerpt.
function sheetRow({ source, url, task_id, title, excerpt }) {
  if (!source || !url || !task_id) throw Error('Missing row or task identity.');
  // Keep page text literal in spreadsheets that interpret formulas.
  const text = (value) => {
    const raw = String(value ?? '');
    return /^[\s\uFEFF]*[=+@-]/u.test(raw) ? "'" + raw : raw;
  };
  return {
    source: text(source), url: text(url), task_id: text(task_id),
    title: text(title), excerpt: text(excerpt),
  };
}

if (typeof inputData !== 'undefined') return sheetRow(inputData);
module.exports = sheetRow;
