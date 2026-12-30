[Home](../README.md) · [Installation](../INSTALL.md) · [简体中文](README.zh-CN.md)

# Workflow examples

**To run a Zap**, [connect nstdata crawl](../INSTALL.md), then follow the field mappings below. Each guide lists the triggers, actions and fields to use. The optional JavaScript steps below can be pasted into Zapier.

| Goal | Flow in Zapier | Field mappings | Local example |
| --- | --- | --- | --- |
| Enrich a reading list | Google Sheets new row → read page → update original row | [Sheets](../docs/en/workflows.md#1-enrich-a-reading-list-in-google-sheets) · [Sample](../examples/pages.csv) | [read-page.js](read-page.js) |
| Archive the current tab | Chrome extension → generate PDF → upload to Drive | [PDF archive](../docs/en/workflows.md#2-save-the-public-tab-you-are-reading-as-a-pdf) | [save-pdf.js](save-pdf.js) |
| Collect documentation | Tables new record → start crawl → save ID → delay → check status and pages → update record | [Website crawl](../docs/en/workflows.md#3-collect-up-to-two-pages-from-a-documentation-site) · [Sample](../examples/crawls.csv) | [crawl-website.js](crawl-website.js) |
| Match duplicate URLs to rows | Submit batch → save receipts by source → look up each result | [Batch guide](../docs/en/batch.md) · [Sample](../examples/batch.csv) | [batch.js](batch.js) |

**Can I import these files?** The hosted app is private. [Zapier limits sharing copies](https://help.zapier.com/hc/en-us/articles/8496292155405-Share-a-template-of-your-Classic-Zap) of Classic Zaps containing private apps or code steps. This directory includes no one-click template or [native import JSON](https://help.zapier.com/hc/en-us/articles/8496308481933-Import-and-export-Classic-Zaps-in-your-Team-or-Enterprise-account). The CSVs provide sample inputs. Connect your own accounts in Zapier.

## Run the examples locally

Run from the repository root. Skip the first line if you already installed dependencies using the [installation guide](../INSTALL.md).

```sh
npm ci --prefix plugin
node workflows/run.js page
node workflows/run.js async
node workflows/run.js pdf
node workflows/run.js crawl
node workflows/run.js batch
```

| Argument | Expected result |
| --- | --- |
| `page` | Row A receives the title `Example Domain`, an excerpt and a task ID |
| `async` | A background task starts and the result is retrieved using its ID |
| `pdf` | A one-page sample PDF appears in a new folder under `workflows/output/` |
| `crawl` | Retrieve one page at a time, ending with `saved_count` of 2 and `state` of `done` |
| `batch` | Query B before A for identical URLs and keep the two task IDs paired with the correct rows |

The [runner](run.js) uses the [plugin actions](../plugin/index.js) with [simulated responses](sample.js) in place of HTTP calls. The output identifies each run with `offline: true`. No web pages are fetched, Google accounts updated or credits used. Only the PDF is written to disk.

## Optional steps to paste into Zapier

Add **Code by Zapier → Run JavaScript** at the indicated point. Under **Input Data**, create the keys listed below and use **+** to map their values from earlier steps. Paste the entire linked file into the code box, test it and map its output. No API key is needed here. See [Zapier’s JavaScript guide](https://help.zapier.com/hc/en-us/articles/8496310939021-Use-JavaScript-code-in-Classic-Zaps).

### 1. Prepare text for Sheets

Insert [sheet-row.js](steps/sheet-row.js) between **Read Web Page** and **Update Spreadsheet Row**. Map `source` and `url` from the trigger and `task_id`, `title` and `excerpt` from **Task ID**, **Title** and **Excerpt**. Write the corresponding outputs to the sheet. Keep **Row** mapped to the trigger's row ID. The step prefixes formula-like text with an apostrophe.

### 2. Name a PDF

Insert [pdf-name.js](steps/pdf-name.js) between **Generate PDF** and **Upload File**. Map `title` to **Title** and `task_id` to **Task ID**. Send `file_name` and `extension` to the Drive filename and extension fields. Keep **File** mapped to **PDF File** from the generation step. A title of `A/B.pdf` and ID of `one` produce `A B-one.pdf`.

### 3. Advance a cursor after a successful write

Use [pagination and recovery](../docs/en/pagination.md) with **Page Limit** set to 1. Add `saved_count` and `state` columns to the job table, initially `0` and `waiting`. Run [check-progress.js](steps/check-progress.js) only once the crawl is complete and the page row has been saved by unique key.

| Input Data | Source |
| --- | --- |
| `site` | Crawl ID from the job row |
| `page` | Page Task ID from Get Crawled Pages |
| `written` | The `page_key` actually written or read back, formed by joining Crawl ID and Page Task ID with a vertical bar |
| `saved` | Previous `saved_count` from the job row |
| `total` | Total Pages from Get Crawl Status |
| `more` and `next` | Has More and Next Cursor from Get Crawled Pages. Next may be blank on the last page |

Write `state`, `saved_count` and `cursor` together to the job row's `state`, `saved_count` and `next_cursor`. Only process rows marked `waiting` on subsequent runs. Stop at `done` and never send the terminal marker `END` as a cursor. If a check fails, retain the previous progress and check the page key and counts.
