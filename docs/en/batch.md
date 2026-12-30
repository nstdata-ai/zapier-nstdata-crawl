[Home](../../README.md) · [简体中文](../zh-CN/batch.md) · [Installation](../../INSTALL.md) · [Runnable examples](../../workflows/README.md)

# Keep duplicate URLs tied to the right rows

Suppose A and B share a URL and B finishes first. Looking up a row by URL could update the wrong record. **Source Row** identifies the business record. **Task ID** identifies one submission. Keep both with the result.

## Submit two items

Start with [batch.csv](../../examples/batch.csv). Use a stable source key, adding a batch prefix such as `may-A` or `june-A` when a source repeats. Row numbers may change after sorting.

1. Supply line items from an earlier step, or enter two items under **Start Batch Tasks → Pages (1–4)** for a manual test. Use `https://example.com/` for both **Page URL** values. Set **Source Row** to `A` and `B`. Two separate spreadsheet triggers produce two runs, so group items before this action.
2. In **Test**, check **Accepted Count** and each **Submission State**. The action validates all inputs, then submits up to four items in sequence. Acceptance means the task was created.
3. Save **Source Row**, **Position**, **Submission State** and **Task ID** together. Use actual output fields when building your Zap. The IDs below illustrate the mapping.

| Source Row | Position | Submission State | Task ID | Next lookup |
| --- | --- | --- | --- | --- |
| A | 1 | accepted | first ID | Look up the first ID and update A |
| B | 2 | accepted | second ID | Look up the second ID and update B |

## Build a second Zap for lookups

Use a schedule and a table lookup to fetch one accepted, unfinished record with an ID. Map its single ID to **Get Page Result → Task ID**. A list of IDs cannot go in that field. In the sample table, use `submission_state` for the initial receipt and `ready` for the result of each lookup.

- If **Ready** is false, write false to `ready` and keep the ID for the next scheduled lookup.
- If **Ready** is true, verify the ID, find the row by its source key, write the title to `title` and set `ready` to true. Store Markdown separately if needed. Check B before A to test independence from order.
- For one slow page use **Start Page Task**, store the source key, Task ID and Status, then reuse this lookup flow.

## Handle partial acceptance

| Submission State | Next step |
| --- | --- |
| accepted | Save the ID and check its result. Recover the ID from Zap History if the table write fails |
| rejected | Correct just this input and submit it separately |
| not_attempted | The action did not send this item. Resolve the earlier issue before submitting it |
| rate_limited, auth, permission, credits | Wait or correct the account issue, then reconcile each item before retrying |
| unconfirmed | Check task history for the original request. Pause automatic retries if the outcome remains unclear |

Missing IDs can disappear from flattened lists. Check **Position + Source Row** on the original item before writing anything back. Never pair two shortened lists by index.

**Check** that B and A retain their own IDs, both rows receive their results and a later lookup skips completed records.

[Next, save a website in batches](pagination.md)
