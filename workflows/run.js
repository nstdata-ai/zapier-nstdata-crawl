'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const demo = require('./sample');
const readPage = require('./read-page');
const savePdf = require('./save-pdf');
const crawlWebsite = require('./crawl-website');
const batch = require('./batch');

async function main(name) {
  const run = demo();
  const row = { source: 'A', url: 'https://example.com/' };
  switch (name) {
    case 'page':
    case 'async':
      return readPage(run, row, name === 'async');
    case 'pdf':
      return savePdf(run, row.url, async (file, bytes) => {
        const dir = path.join(__dirname, 'output');
        await fs.mkdir(dir, { recursive: true });
        const folder = await fs.mkdtemp(path.join(dir, 'sample-'));
        const target = path.join(folder, file);
        await fs.writeFile(target, bytes, { flag: 'wx' });
        return path.relative(__dirname, target);
      });
    case 'batch':
      return batch(run, [row, { ...row, source: 'B' }]);
    case 'crawl': {
      const pages = new Map();
      let job = { start_url: row.url };
      for (let i = 0; i < 3 && job.state !== 'done'; i++) {
        job = await crawlWebsite(run, job, async (key, page) => {
          pages.set(key, page);
          return key;
        });
      }
      return { job, pages: [...pages.values()] };
    }
    default:
      throw Error('Use node workflows/run.js page | async | pdf | crawl | batch');
  }
}

main(process.argv[2]).then(
  (result) => console.log(JSON.stringify({ offline: true, result }, null, 2)),
  (error) => { console.error(error.message); process.exitCode = 1; },
);
