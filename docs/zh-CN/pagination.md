[中文首页](../../README.zh-CN.md) · [English](../en/pagination.md) · [安装教程](../../INSTALL.zh-CN.md) · [下载和试跑工作流](../../workflows/README.zh-CN.md)

# 网站采集写到一半，怎样从原位置恢复

**Max Pages** 限制这次最多采集多少页。**Page Limit** 限制一次取回几条结果。要演练跨批取回，可以把前者设为 2，后者设为 1。只有实际发现了两页，才会出现第二批。

## 准备两张表

任务表参考[示例 CSV](../../examples/crawls.csv)。一行对应一次采集，`next_cursor` 只存已经写完上一批后可安全使用的位置。页面表建 `page_key`、`crawl_id`、`page_task_id`、`url`、`status`、`title`、`markdown`、`page_error`。用 **Crawl ID + 竖线 + Page Task ID** 组成 `page_key`。

## 第一次只负责启动

用 **Start Website Crawl** 提交有权访问的公开文档入口，**Max Pages** 设 2，**Max Depth** 设 1。马上把输出的 **Crawl ID** 写入任务表。后续查进度、取结果都使用它。不要把单页的 Task ID 放进 Crawl ID。

## 另一条工作流每次只取一批

1. 定时查找一条待处理记录，避免两个运行同时操作它。将其 **Crawl ID** 映射到 **Get Crawl Status**。
2. **Finished = False** 时保存状态，下一轮再查。为 True 时仍要看 **Status**、**Completed Pages** 和 **Failed Pages**。失败、取消、过期的任务要单独处理。
3. 状态为 `completed` 后添加 **Get Crawled Pages**。填同一 **Crawl ID**，**Page Limit** 设 1。首次 **After Cursor** 留空，之后传入任务表已保存的游标。
4. 逐条读取 **Page Task ID**，按 `page_key` 查页面表。有则更新，无则新增。**Page Succeeded = True** 时保存 **Page Title** 和 **Page Markdown**。失败项保留 **Page Status** 与 **Page Error**，不要用空值覆盖已有正文。
5. 当批全部写入成功后，检查 **Has More**。为 True 时把 **Next Cursor** 写到任务表供下次使用。为 False 时先按唯一页面数核对 **Total Pages** 及成败数，再标记结束。若计数不符、游标重复或缺失，保留原位置并检查历史。

## 演练一次写入中断

| 运行 | After Cursor | 结果 | 任务表怎么变 |
| --- | --- | --- | --- |
| 第一次 | 空 | 第 1 页已写，保存进度前中断 | 保持为空 |
| 重试 | 空 | 又取到第 1 页，按 page_key 更新同一行 | 写入本次返回的游标 |
| 下一轮 | 上次游标 | 写入第 2 页，Has More 为 False | 核对数量，标记结束 |

游标由服务生成，请直接映射，不要手填页码。这个流程由后续定时触发继续执行。单个查询动作只读取一次。

**验收**　两张表分别只有一条任务、两条不同页面记录。重复执行第一批不会多出一行。若大页面触发 5 MiB 输出上限，先用 Page Limit 1 重试原编号。单页仍过大时再考虑缩小正文范围并新建任务。

[返回三个工作流](workflows.md)
