'use strict';
// Synthetic responses at the HTTP boundary. All actions run the plugin's own code.
const app = require('../plugin');

function samplePdf() {
  const text = 'BT /F1 18 Tf 24 96 Td (Example Domain - offline demo) Tj ET\n';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 360 180] /Contents 4 0 R ' +
      '/Resources << /Font << /F1 5 0 R >> >> >> >>',
    '<< /Length ' + text.length + ' >>\nstream\n' + text + 'endstream',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let result = '%PDF-1.4\n';
  const refs = ['0000000000 65535 f '];
  objects.forEach((obj, i) => {
    refs.push(String(result.length).padStart(10, '0') + ' 00000 n ');
    result += (i + 1) + ' 0 obj\n' + obj + '\nendobj\n';
  });
  const offset = result.length;
  result += 'xref\n0 6\n' + refs.join('\n') + '\ntrailer\n<< /Root 1 0 R /Size 6 >>\n';
  return Buffer.from(result + 'startxref\n' + offset + '\n%%EOF\n').toString('base64');
}

function demo() {
  const tasks = new Map();
  const site = 'demo-site';
  const done = { status: 'completed', success: true };
  const content = (title) => ({ metadata: { title }, markdown: '# ' + title, links: [] });

  function respond({ url, method, body, params }) {
    const path = new URL(url).pathname;
    const base = '/api/v1/crawl';
    if (method === 'POST' && path === base + '/scrape') {
      const id = 'demo-' + (tasks.size + 1);
      const data = content('Example Domain');
      if (body.formats.includes('pdf')) data.pdf = samplePdf();
      const task = { ...done, id, data };
      tasks.set(id, task);
      return new URL(url).searchParams.has('async') ? { id, status: 'processing' } : task;
    }
    if (path.startsWith(base + '/scrape/')) return tasks.get(path.split('/').pop());
    if (path === base && method === 'POST') return { id: site, status: 'processing' };
    if (path === base + '/' + site)
      return { id: site, status: 'completed', total: 2, completed: 2, failed: 0, pending: 0 };
    if (path === base + '/' + site + '/pages' && params.limit === 1) {
      const second = params.after_cursor === 'demo-next';
      if (params.after_cursor && !second) throw Error('Unknown cursor.');
      const page = { ...done, taskId: second ? 'detail' : 'home',
        url: second ? 'https://example.com/detail' : 'https://example.com/',
        data: content(second ? 'Detail' : 'Home') };
      return { data: [page], nextCursor: second ? '' : 'demo-next' };
    }
    throw Error('No matching demo response.');
  }

  const authData = { apiKey: 'fixture-only' };
  const z = {
    request: async (options) => ({
      status: 200, data: { err: false, code: 200, data: respond(options) },
    }),
    dehydrateFile: (download, inputData) => () => download(z, { authData, inputData }),
    stashFile: async (bytes) => bytes,
  };
  return (key, inputData) => app.creates[key].operation.perform(z, { authData, inputData });
}

module.exports = demo;
