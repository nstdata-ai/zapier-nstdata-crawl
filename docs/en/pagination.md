[Home](../../README.md) · [简体中文](../zh-CN/pagination.md) · [Installation](../../INSTALL.md) · [Runnable examples](../../workflows/README.md)

# Resume a website crawl without duplicating pages

**Max Pages** caps the total crawl. **Page Limit** controls one retrieval. To practice pagination, set them to 2 and 1 respectively. A second batch is available only if two pages were discovered.

## Prepare two tables

Use [crawls.csv](../../examples/crawls.csv) for the job table. One row represents one crawl. Store a safe resume position in `next_cursor` only after the preceding batch has been written.

In the results table use `page_key`, `crawl_id`, `page_task_id`, `url`, `status`, `title`, `markdown` and `page_error`. Form `page_key` by joining **Crawl ID** and **Page Task ID** with a vertical bar.

## Start once

Run **Start Website Crawl** with a permitted public documentation page, **Max Pages** 2 and **Max Depth** 1. Save **Crawl ID** in the job table immediately. The two website lookup actions both use this ID. A single-page task has a separate ID.

## Use a second Zap to retrieve one batch per run

1. On a schedule, find one unfinished job. Avoid concurrent updates to that job. Pass its **Crawl ID** to **Get Crawl Status**.
2. If **Finished** is false, save the status and check again on the next run. If true, inspect **Status**, **Completed Pages** and **Failed Pages**. Handle failed, cancelled or expired jobs separately.
3. Once the status is `completed`, call **Get Crawled Pages** with the same **Crawl ID** and **Page Limit** 1. Leave **After Cursor** blank initially. On subsequent requests map the last saved cursor.
4. For each **Page Task ID**, find the row by `page_key`. Update it if present or create it once. For **Page Succeeded = True**, save **Page Title** and **Page Markdown**. For a failed page, record **Page Status** and **Page Error** without erasing existing text.
5. After all writes succeed, read **Has More**. If true, save **Next Cursor** for the next run. If false, reconcile distinct page keys with **Total Pages** and the success and failure counts before closing the job. Stop on an unexpected count or a missing or repeated continuation cursor.

## Practice an interrupted write

| Run | After Cursor | What happened | Saved progress |
| --- | --- | --- | --- |
| First | Empty | Page 1 was written. The run stopped before saving progress | Still empty |
| Retry | Empty | Page 1 arrives again. Update the existing key | Save the returned cursor |
| Next | Saved cursor | Write page 2. Has More is false | Reconcile counts and finish |

Use the cursor exactly as returned. Each lookup reads one batch. The schedule handles later runs.

**Check** for one job and two distinct page rows. Replaying the first batch should leave the row count unchanged. For a 5 MiB output error, try a Page Limit of 1 on the original crawl. If a single page still exceeds the limit, narrow the selected content for a new job.

[Back to the three workflows](workflows.md)
