[Home](../../README.md) · [简体中文](../zh-CN/quickstart.md) · [Installation](../../INSTALL.md) · [Runnable examples](../../workflows/README.md)

# Turn a URL into a title and an excerpt with your first Zap

Import [pages.csv](../../examples/pages.csv) into a test Google Sheet. Keep the column names in row 1 and the example URL in row 2. You need a Zapier plan that supports the steps you enable. Testing can consume credits and change the destination.

## 1. Pick a trigger

Create a Zap. The **Trigger** starts a run and each **Action** performs one step. Choose **Google Sheets → New Spreadsheet Row**. Connect Google, select the spreadsheet and worksheet, and use **Test trigger** to load the row containing `https://example.com/`.

## 2. Read the page

1. Click **+** below the trigger and choose **nstdata crawl → Read Web Page**. If the private app is missing, check that the signed-in account accepted the invitation for 1.0.0.
2. In **Setup**, select an existing connection or add one. In the [Nstdata dashboard](https://app.nstdata.io/), open **Settings → Account** for a personal API key, or **Members** for a team member key. Use a key with Crawl access. Paste it only in the connection window. [Find your API key](https://docs.nstdata.io/docs/quick-start/overview).
3. In **Configure**, select the **+** inside **Page URL** and insert the trigger’s `url` field. The field token makes each run use its own row. A typed URL would stay the same on every run.
4. Leave the other fields empty. Under **Test**, run the action. Look for **Title**, **Excerpt**, **Markdown** and **Task ID** in **Data out**. The example title is usually `Example Domain`.

## 3. Write to the original row

Add **Google Sheets → Update Spreadsheet Row**. Choose the same sheet and map **Row** to the row number or ID from the trigger. Map **Title**, **Excerpt** and **Task ID** to the final three columns. Preserve `source` and `url`. Test the step. Check that a single row now contains both the original URL and the result.

To go live, click **Publish** on your own Zap and add a new row with a permitted public URL. Check **Zap History** for a successful run. An editor test alone does not show that new rows are triggering the Zap.

## What empty fields mean in 1.0.0

Required fields have an asterisk. An unselected toggle can still have a default. To retain navigation and other page content, explicitly choose **False** for **Only Main Content**.

| Setting | When empty | When to change it |
| --- | --- | --- |
| Only Main Content | True for Read Web Page, Start Page Task and Start Batch Tasks. False for Start Website Crawl | Use False if a short page returns no article text |
| Include HTML | False | Enable to add HTML to text output |
| Mobile View | Mobile profile is off | Enable for a mobile layout |
| Include URLs, Exclude URLs | No extra URL filters | For a website crawl, enter one URL rule per line to limit which pages are followed |
| Ignore Query Parameters | Off | Enable only when query parameters do not distinguish pages |
| Target CSS Selector, Remove CSS Selectors | No extra filters | Try `article` for the target. Enter one removal rule per line |
| Wait for CSS Selector, Wait in Milliseconds | No extra wait | Wait for an element such as `h1` or set a delay up to 10,000 ms for synchronous reads and PDFs or 30,000 ms for background jobs |
| Proxy Country | No country specified | Use a two-letter code. When switching countries quickly for the same URL, cached content may reflect the previous region. Verify the region before comparing results |
| Max Pages, Max Depth | 3 pages, 1 level | Website only. Choose 1–100 pages and 1–5 levels |
| Page Limit, After Cursor | 2 items, starting at the beginning | Get Crawled Pages only. Choose 1–4 items |

## If something goes wrong

- Check Crawl permissions, key validity and credits. Keep keys out of URLs, worksheets and screenshots.
- When a task exists, use **Get Page Result** with its ID. If **Ready** is false, check again later. A test performs one lookup.
- For an empty result, clear selectors and verify the page opens without login. For a slow page, use **Start Page Task**.
- For a rate limit or an uncertain submission, check Zap History and your original task record before creating another task.

[Build another workflow](workflows.md)
