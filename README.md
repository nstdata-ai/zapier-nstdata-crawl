# Nstdata Crawl for Zapier

[简体中文](README.zh-CN.md) · [Build your first Zap](docs/en/quickstart.md) · [Choose a workflow](docs/en/workflows.md)

Add a URL to Google Sheets and have a Zap write the page title and excerpt back to the same row. You can also save a page as a PDF in Google Drive or collect Markdown from a website.

> **Access · Version 1.0.0**
>
> This repository contains public guides and sample data. Access to the **nstdata crawl** app on Zapier requires an invitation. Sign in with the account that accepted it.

## Try your first Zap

1. Import [pages.csv](examples/pages.csv) into Google Sheets. Choose **New Spreadsheet Row** as the trigger.
2. Choose **nstdata crawl → Read Web Page**. Connect a [Nstdata account](https://app.nstdata.io/) with Crawl access and available credits. Map the row’s `url` to **Page URL**.
3. Add **Update Spreadsheet Row**. Use the original row ID and write **Title** and **Excerpt** back to that row.

[Follow the setup guide](docs/en/quickstart.md) for account setup, defaults and troubleshooting.

## Choose an action

Start your Zap with a trigger from another app, then select one of these eight actions.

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

These are instructions for building Zaps manually. Use the sample CSV files for [one page](examples/pages.csv), [duplicate URLs](examples/batch.csv) or [a website crawl](examples/crawls.csv). The files supply test data only.

## Before you run

Use public pages you have permission to access. Respect site terms and applicable law. The service visits pages without your browser session. Enter a key only in the connection window. Testing a step can use credits or write to the connected destination. Start with one example in a test folder or sheet.

[Dashboard](https://app.nstdata.io/) · [Crawl guide](https://docs.nstdata.io/docs/crawl) · [Task lifecycle](https://docs.nstdata.io/docs/crawl/workflow) · [Privacy](https://www.nstdata.io/privacy)
