'use strict';

const api = require('./api');
const actions = require('./actions');
const field = (key, label, type = 'string') => ({ key, label, type });
const option = (key, label, helpText, type = 'string') => ({
  ...field(key, label, type),
  helpText,
});
const url = {
  ...field('url', 'Page URL'),
  required: true,
  placeholder: 'https://example.com/',
  helpText:
    'Use a public HTTP or HTTPS URL. Nstdata visits it without your browser session.',
};
const task = field('id', 'Task ID'),
  crawl = field('id', 'Crawl ID');
const status = field('status', 'Status'),
  title = field('title', 'Title'),
  ready = field('ready', 'Ready', 'boolean');
const crawlId = {
  ...option(
    'crawl_id',
    'Crawl ID',
    'Map Crawl ID from Start Website Crawl or a saved record.',
  ),
  required: true,
};
const taskId = {
  ...option(
    'task_id',
    'Task ID',
    'Map Task ID from Start Page Task, a single batch item or a saved record.',
  ),
  required: true,
};
function renderOptions(asyncMode = false) {
  return [
    option(
      'selector',
      'Wait for CSS Selector',
      'Wait for an element such as h1 before reading the page.',
    ),
    option(
      'wait_ms',
      'Wait in Milliseconds',
      'Optional rendering delay from 0 to ' + (asyncMode ? 30000 : 10000) + '.',
      'integer',
    ),
    option('mobile', 'Mobile View', 'Use a mobile browser profile.', 'boolean'),
    option(
      'country',
      'Proxy Country',
      'Optional two-letter country code such as US or GB.',
    ),
  ];
}
function contentOptions(site = false) {
  return [
    ...(site
      ? []
      : [
          option(
            'include_html',
            'Include HTML',
            'Also return the HTML alongside Markdown and links. Large pages may exceed the output limit.',
            'boolean',
          ),
        ]),
    option(
      'only_main_content',
      'Only Main Content',
      'Extract the main article and remove page navigation. Defaults to ' +
        (site ? 'No.' : 'Yes.'),
      'boolean',
    ),
    option(
      'target_selector',
      'Target CSS Selector',
      'Limit extraction to a matching element such as article.',
    ),
    option(
      'remove_selectors',
      'Remove CSS Selectors',
      'Remove matching elements. Enter one CSS selector per line.',
      'text',
    ),
  ];
}
const textOutputs = [
  task,
  title,
  field('excerpt', 'Excerpt'),
  field('markdown', 'Markdown'),
  field('html', 'HTML'),
  field('link_count', 'Link Count', 'integer'),
  field('links[]url', 'Link URL'),
];
const exampleUrl = 'https://example.com/';
const page = {
  id: 'example-task',
  title: 'Example Domain',
  excerpt: 'Example Domain',
  markdown: '# Example Domain',
  html: '<h1>Example Domain</h1>',
  link_count: 1,
  links: [{ url: 'https://www.iana.org/help/example-domains' }],
};
const crawlSample = { id: 'example-crawl', status: 'processing' };
const batchSample = {
  accepted: 1,
  results: [
    {
      position: 1,
      source: 'row-2',
      url: exampleUrl,
      task_id: page.id,
      state: 'accepted',
      status: 'processing',
    },
  ],
};
function create(
  key,
  noun,
  label,
  description,
  perform,
  inputFields,
  outputFields,
  sample,
) {
  return {
    key,
    noun,
    display: { label, description },
    operation: {
      perform,
      inputFields,
      outputFields,
      sample,
      // Gate bursts before execution. A delayed run has not sent a POST yet.
      ...([
        'read_web_page',
        'generate_pdf',
        'start_page_task',
        'start_batch_tasks',
        'start_website_crawl',
      ].includes(key)
        ? {
            throttle: {
              window: 5,
              limit: 1,
              key: 'crawl-submit',
              scope: ['auth'],
              retry: true,
            },
          }
        : {}),
    },
  };
}
const creates = [
  create(
    'read_web_page',
    'Web Page',
    'Read Web Page',
    'Reads a public page and returns its title, excerpt, Markdown, links and optional HTML.',
    actions.readPage,
    [url, ...contentOptions(), ...renderOptions()],
    textOutputs,
    page,
  ),
  create(
    'generate_pdf',
    'PDF',
    'Generate PDF',
    'Creates a PDF of a public page for a later file upload step.',
    actions.generatePdf,
    [url, ...renderOptions()],
    [task, title, field('file', 'PDF File', 'file')],
    { id: page.id, title: page.title, file: 'https://example.com/page.pdf' },
  ),
  create(
    'start_page_task',
    'Page Task',
    'Start Page Task',
    'Starts a background page read and returns a task ID.',
    actions.startPage,
    [url, ...contentOptions(), ...renderOptions(true)],
    [task, status],
    { id: page.id, status: 'processing' },
  ),
  create(
    'start_batch_tasks',
    'Batch',
    'Start Batch Tasks',
    'Submits up to four page reads and tracks each submission separately.',
    actions.startBatch,
    [
      {
        key: 'pages',
        label: 'Pages (1–4)',
        required: true,
        children: [
          url,
          option(
            'source',
            'Source Row',
            'Supply a unique row key to match results, including duplicate URLs.',
          ),
        ],
      },
      ...contentOptions(),
      ...renderOptions(true),
    ],
    [
      field('accepted', 'Accepted Count', 'integer'),
      field('results[]position', 'Position', 'integer'),
      field('results[]source', 'Source Row'),
      field('results[]url', 'Page URL'),
      field('results[]task_id', 'Task ID'),
      field('results[]state', 'Submission State'),
      field('results[]status', 'Task Status'),
      field('results[]message', 'Submission Message'),
    ],
    batchSample,
  ),
  create(
    'get_page_result',
    'Page Result',
    'Get Page Result',
    'Checks an existing page task and loads its content or file when ready.',
    actions.getResult,
    [taskId],
    [...textOutputs, status, ready, field('file', 'Page File', 'file')],
    { ...page, status: 'completed', ready: true },
  ),
  create(
    'start_website_crawl',
    'Website Crawl',
    'Start Website Crawl',
    'Starts a bounded website crawl and returns a crawl ID.',
    api.startSite,
    [
      url,
      option(
        'max_pages',
        'Max Pages',
        'Limit to 1–100 pages. Defaults to 3. Each page may use credits.',
        'integer',
      ),
      option(
        'max_depth',
        'Max Depth',
        'Follow links up to 1–5 levels deep. Defaults to 1.',
        'integer',
      ),
      option(
        'include_urls',
        'Include URLs',
        'Enter one Nstdata URL filter per line.',
        'text',
      ),
      option(
        'exclude_urls',
        'Exclude URLs',
        'Enter one Nstdata URL filter per line.',
        'text',
      ),
      option(
        'ignore_query',
        'Ignore Query Parameters',
        'Ignore URL query parameters when identifying duplicates.',
        'boolean',
      ),
      ...contentOptions(true),
      ...renderOptions(true),
    ],
    [crawl, status],
    crawlSample,
  ),
  create(
    'get_crawl_status',
    'Crawl Status',
    'Get Crawl Status',
    'Checks progress and page counts for an existing website crawl.',
    api.siteStatus,
    [crawlId],
    [
      crawl,
      status,
      field('finished', 'Finished', 'boolean'),
      field('total', 'Total Pages', 'integer'),
      field('completed', 'Completed Pages', 'integer'),
      field('failed', 'Failed Pages', 'integer'),
      field('pending', 'Pending Pages', 'integer'),
    ],
    {
      ...crawlSample,
      finished: false,
      total: 3,
      completed: 1,
      failed: 0,
      pending: 2,
    },
  ),
  create(
    'get_crawled_pages',
    'Crawled Pages',
    'Get Crawled Pages',
    'Retrieves one batch of page results and the next cursor for a website crawl.',
    actions.pages,
    [
      crawlId,
      option(
        'limit',
        'Page Limit',
        'Return 1–4 results at a time. Defaults to 2.',
        'integer',
      ),
      option(
        'after_cursor',
        'After Cursor',
        'Leave empty for the first batch. Save Next Cursor only after writing all current items.',
      ),
    ],
    [
      crawl,
      field('count', 'Returned Pages', 'integer'),
      field('has_more', 'Has More', 'boolean'),
      field('next_cursor', 'Next Cursor'),
      field('pages[]task_id', 'Page Task ID'),
      field('pages[]url', 'Page URL'),
      field('pages[]status', 'Page Status'),
      field('pages[]success', 'Page Succeeded', 'boolean'),
      field('pages[]title', 'Page Title'),
      field('pages[]markdown', 'Page Markdown'),
      field('pages[]error', 'Page Error'),
    ],
    {
      id: crawlSample.id,
      count: 1,
      has_more: false,
      next_cursor: '',
      pages: [
        {
          task_id: page.id,
          url: exampleUrl,
          status: 'completed',
          success: true,
          title: page.title,
          markdown: page.markdown,
        },
      ],
    },
  ),
];
module.exports = {
  version: require('./package.json').version,
  platformVersion: require('zapier-platform-core').version,
  flags: { cleanInputData: false },
  authentication: {
    type: 'custom',
    test: api.connect,
    connectionLabel: '{{account}}',
    fields: [
      {
        key: 'apiKey',
        type: 'password',
        label: 'API Key',
        required: true,
        helpText:
          'Open Crawl Playground in your [Nstdata dashboard](https://app.nstdata.io/) and copy an API key with Crawl access.',
      },
    ],
  },
  hydrators: {
    downloadPdf: actions.downloadPdf,
  },
  creates: Object.fromEntries(creates.map((item) => [item.key, item])),
};
