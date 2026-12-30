<p align="center">
  <img src="docs/assets/nstdata.png" width="80" height="80" alt="">
</p>

<h1 align="center">Nstdata Crawl for Zapier</h1>

<p align="center">
  <a href="INSTALL.md">Installation</a> ·
  <a href="plugin/">Plugin source</a> ·
  <a href="workflows/">Workflows</a> ·
  <a href="https://github.com/nstdata-ai/zapier-nstdata-crawl/archive/refs/heads/main.zip">Download ZIP</a> ·
  <a href="README.zh-CN.md">中文说明</a> ·
  <a href="INSTALL.zh-CN.md">中文安装教程</a>
</p>

Use Zapier to fill in page titles and excerpts in Google Sheets, archive a browser tab as a PDF or collect Markdown from linked pages. **Version 1.0.0 provides eight actions** that work with triggers from other apps.

> **Access** · The source is public. The hosted **nstdata crawl** app on Zapier is invite-only. After accepting an invitation, add it as an action in the editor. Download the ZIP to try local examples or build a private development copy.

## Start here

| Goal | Open |
| --- | --- |
| Connect the app for the first time | [Accept the invitation, get a key, connect and test](INSTALL.md) |
| Build a Zap in the editor | [Sheets, PDF and website workflows](docs/en/workflows.md) |
| Try downloadable examples | [Four offline workflows and three copyable code steps](workflows/README.md) |
| Explore the plugin | [Action definitions](plugin/index.js) · [API and authentication](plugin/api.js) · [Content and file handling](plugin/actions.js) · [Input validation](plugin/inputs.js) · [Tests](plugin/test/) |

### Run locally without an invitation

Install Node.js 22 or later, extract the ZIP and open a terminal in the directory containing `plugin` and `workflows`.

```sh
npm ci --prefix plugin
node workflows/run.js page
```

Look for `Example Domain` in the result. The demo uses simulated responses and requires no API key or credits.

## Try your first Zap

1. Import [pages.csv](examples/pages.csv) into Google Sheets. Choose **New Spreadsheet Row** as the trigger.
2. Choose **nstdata crawl → Read Web Page**. Connect a [Nstdata account](https://app.nstdata.io/) with Crawl access and available credits. Map the row’s `url` to **Page URL**.
3. Add **Update Spreadsheet Row**. Use the original row ID and write **Title** and **Excerpt** back to that row.

[Follow the setup guide](docs/en/quickstart.md) for account setup, defaults and troubleshooting.

## Choose an action

| Goal | Action | Required input | Result to use next |
| --- | --- | --- | --- |
| Read one page now | Read Web Page | Page URL | Title, Excerpt, Markdown, Link Count, Link URL and optional HTML |
| Save a page as a document | Generate PDF | Page URL | PDF File for a file upload step |
| Start a slower read | Start Page Task | Page URL | Task ID |
| Submit several URLs | Start Batch Tasks | Pages (1–4), each with a Page URL | Submission State per item and Task ID if accepted |
| Check one page | Get Page Result | Task ID | Ready, then Markdown or Page File |
| Follow links from an entry page | Start Website Crawl | Page URL | Crawl ID |
| Check website progress | Get Crawl Status | Crawl ID | Finished, Status and page counts |
| Read a batch of results | Get Crawled Pages | Crawl ID | Page Task ID, Page Markdown, Has More and Next Cursor |

## Build a workflow

| What you want | Start here |
| --- | --- |
| Fill a spreadsheet row, archive a PDF or collect two linked pages | [Three workflows with field mappings](docs/en/workflows.md) |
| Submit duplicate URLs and keep each row paired with its own result | [Batch processing and retries](docs/en/batch.md) |
| Save more than one batch without skipping pages | [Pagination and recovery](docs/en/pagination.md) |

Use these guides to build Zaps manually in the editor. Use the sample CSV files for [one page](examples/pages.csv), [duplicate URLs](examples/batch.csv) or [a website crawl](examples/crawls.csv). The files supply test data only.

## Before you run

Use public pages you have permission to access. Respect site terms and applicable law. The service visits pages without your browser session. Enter a key only in the connection window. Testing a step can use credits or write to the connected destination. Start with one example in a test folder or sheet.

[Dashboard](https://app.nstdata.io/) · [Crawl guide](https://docs.nstdata.io/docs/crawl) · [Task lifecycle](https://docs.nstdata.io/docs/crawl/workflow) · [Privacy](https://www.nstdata.io/privacy)
