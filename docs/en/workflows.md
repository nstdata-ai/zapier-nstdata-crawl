[Home](../../README.md) · [简体中文](../zh-CN/workflows.md) · [Installation](../../INSTALL.md) · [Runnable examples](../../workflows/README.md)

# Three Zaps to build by hand

[Connect your account](quickstart.md) first. Use a test sheet or folder and map fields from the run that triggered the Zap. The examples below are manual recipes.

## 1. Enrich a reading list in Google Sheets

Import [pages.csv](../../examples/pages.csv). Use its existing row for the editor test. Add a fresh row for the live check.

| Step | Event | Mapping |
| --- | --- | --- |
| 1 | Google Sheets → New Spreadsheet Row | Select the reading list and worksheet |
| 2 | nstdata crawl → Read Web Page | Set Page URL to `url` from step 1. Leave optional settings empty |
| 3 | Google Sheets → Update Spreadsheet Row | Map Row to the original row number or ID. Keep `source` and `url`. Fill the last three columns from Title, Excerpt and Task ID |

**Check** the original row for a title and excerpt. One new row should cause one run. If writing back starts another run, check that the trigger watches new rows only. For slower pages, try [background reads](batch.md).

## 2. Save the public tab you are reading as a PDF

Connect the [Zapier Chrome extension](https://zapier.com/apps/zapier-chrome-extension/integrations) and prepare a test folder in Google Drive.

1. Choose **Zapier Chrome extension → New Push**. Open `https://example.com/` in Chrome and send the tab using the extension. Confirm the trigger receives **Tab URL**.
2. Add **nstdata crawl → Generate PDF**. Map **Tab URL** to **Page URL** and test the action.
3. Add **Google Drive → Upload File**. Select the folder and map **PDF File** to **File**. Use the title and timestamp for the name, set the extension to `pdf` and leave document conversion off.
4. Open the file. Check that one readable PDF exists and its title matches the page. The service cannot reuse your login or read internal browser pages.

**If the file is missing**, look for an existing task ID. Check it with **Get Page Result**. When **Ready** is true, pass **Page File** to Drive. Retry just the upload when it is the only failed step. The integration rejects incomplete PDFs and files over 10 MiB.

## 3. Collect up to two pages from a documentation site

Create a Zapier Tables job table using the columns in [crawls.csv](../../examples/crawls.csv). Each new record represents one crawl. Use the sample row to test a limit of two pages at depth one.

| Step | Event | Mapping |
| --- | --- | --- |
| 1 | Zapier Tables → New Record | Select the job table. Find the record ID and `start_url` |
| 2 | nstdata crawl → Start Website Crawl | Map `start_url` to Page URL. Map `max_pages` to Max Pages and `max_depth` to Max Depth |
| 3 | Zapier Tables → Update Record | Use the record ID from step 1 and save Crawl ID and Status from step 2 |
| 4 | Delay by Zapier → Delay For | Try 2 minutes initially. Completion time varies |
| 5 | nstdata crawl → Get Crawl Status | Use Crawl ID from step 2. Check Finished, Status and Failed Pages |
| 6 | nstdata crawl → Get Crawled Pages | Use the same Crawl ID. Set Page Limit to 2. Leave After Cursor empty |
| 7 | Zapier Tables → Update Record | Use the record ID from step 1. Map Status, Completed Pages and Failed Pages from step 5 to `status`, `completed` and `failed`. Map Returned Pages, Page Title and Page URL from step 6 to `returned`, `titles` and `urls` |

**Check** whether step 5 still shows a running job. A single delayed lookup can return partial data. Keep the ID and query status and pages again later. For recurring use, branch after step 5 and leave unfinished jobs in a queue for a later lookup.

When Status is `completed`, inspect **Page Succeeded** and **Page Markdown** for each item. With the example values, two is an upper bound. An entry page with no eligible links may yield one page. If **Has More** is true, continue with [pagination](pagination.md).
