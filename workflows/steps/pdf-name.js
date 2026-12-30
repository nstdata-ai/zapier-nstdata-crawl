// Code by Zapier > Run JavaScript. Map title and task_id from Generate PDF.
function pdfName({ title, task_id }) {
  if (!/^[\w-]{1,160}$/.test(task_id || '')) throw Error('Missing or invalid task ID.');
  const name = String(title || '').replace(/[\\/:*?"<>|\x00-\x1f\x7f]/g, ' ')
    .replace(/\s+/g, ' ').trim().replace(/\.pdf$/i, '').replace(/^[. ]+|[. ]+$/g, '');
  const short = Array.from(name).slice(0, 40).join('') || 'page';
  return { file_name: short + '-' + task_id.slice(-16), extension: 'pdf' };
}

if (typeof inputData !== 'undefined') return pdfName(inputData);
module.exports = pdfName;
