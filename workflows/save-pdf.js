'use strict';
const pdfName = require('./steps/pdf-name');

module.exports = async function savePdf(run, tabUrl, save) {
  const result = await run('generate_pdf', { url: tabUrl });
  const { file_name, extension } = pdfName({ title: result.title, task_id: result.id });
  const bytes = await result.file();
  const file = await save(file_name + '.' + extension, bytes);
  return { task_id: result.id, file, bytes: bytes.length };
};
