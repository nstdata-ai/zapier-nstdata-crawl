[中文首页](../../README.zh-CN.md) · [English](../en/workflows.md) · [安装教程](../../INSTALL.zh-CN.md) · [下载和试跑工作流](../../workflows/README.zh-CN.md)

# 三个工作流，从输入到验收

第一次搭建先看[连接和测试](quickstart.md)。以下是按界面逐步创建的示例。不要把示例值写死在需要随记录变化的字段里。测试写入前，选独立的表格或文件夹。

## 1. 给阅读清单自动补上标题

适合把零散网址整理成可搜索的阅读清单。导入[示例表](../../examples/pages.csv)，用已有行测试，再新增一行检查实际运行。

| 顺序 | 应用和事件 | 配置 |
| --- | --- | --- |
| 1 | Google Sheets → New Spreadsheet Row | 监听新行，选择阅读清单 |
| 2 | nstdata crawl → Read Web Page | Page URL 选第 1 步的 `url`。其余先留空 |
| 3 | Google Sheets → Update Spreadsheet Row | Row 选第 1 步返回的行号或 ID，保留 `source` 和 `url`。后三列分别取第 2 步的 Title、Excerpt、Task ID |

**验收**　原行出现标题和摘要。新增一条记录只触发一次。若写回时再次触发，检查第一步是否选成了“新建或更新行”。遇到慢网页可换用[后台读取](batch.md)。

## 2. 将正在看的公开网页存为 PDF

适合把公开文档按日期归档到 Google Drive。先连接 [Zapier Chrome extension](https://zapier.com/apps/zapier-chrome-extension/integrations)，准备一个测试文件夹。

1. 触发器选 **Zapier Chrome extension → New Push**。在 Chrome 打开 `https://example.com/`，通过扩展发送页面。在测试记录中核对 **Tab URL**。
2. 加 **nstdata crawl → Generate PDF**，将 **Tab URL** 放进 **Page URL**。测试后找 **PDF File**。
3. 加 **Google Drive → Upload File**。选文件夹，**File** 映射到 **PDF File**。文件名可由标题和时间戳组成，扩展名设为 `pdf`，关闭转换成 Google 文档的选项。
4. 打开 Drive 中的文件，检查标题、可读性及是否只有一份。浏览器内页和仅登录后可见的页面不适合此流程。

**没有文件时**　先看生成步骤是否返回了任务号。若有，使用 **Get Page Result** 查询原编号，等 **Ready** 为 True，再把它的 **Page File** 传给 Drive。仅上传失败时优先重试上传。1.0.0 会拒绝不完整或大于 10 MiB 的 PDF。

## 3. 从一条记录采集两页文档

适合定期查看小型文档站的入口和相关页面。按[示例表](../../examples/crawls.csv)的列名新建一张 Zapier Tables 任务表，每次采集对应一条新记录。示例行的页数上限为 2，深度为 1。

| 顺序 | 应用和事件 | 配置 |
| --- | --- | --- |
| 1 | Zapier Tables → New Record | 选任务表，检查样例中的 `start_url` 和记录 ID |
| 2 | nstdata crawl → Start Website Crawl | Page URL 取 `start_url`，Max Pages 取 `max_pages`，Max Depth 取 `max_depth` |
| 3 | Zapier Tables → Update Record | 用第 1 步的记录 ID，立即保存第 2 步的 Crawl ID 与 Status |
| 4 | Delay by Zapier → Delay For | 可先等 2 分钟。页面越复杂，可能等得越久 |
| 5 | nstdata crawl → Get Crawl Status | Crawl ID 取第 2 步。检查 Finished、Status 和 Failed Pages |
| 6 | nstdata crawl → Get Crawled Pages | Crawl ID 仍取第 2 步，Page Limit 填 2，After Cursor 首次留空 |
| 7 | Zapier Tables → Update Record | 用第 1 步的记录 ID 更新原行。将第 5 步的 Status、Completed Pages、Failed Pages 写入 `status`、`completed`、`failed`。将第 6 步的 Returned Pages、Page Title、Page URL 写入 `returned`、`titles`、`urls` |

**怎么看结果**　这是一次定时查询。第 5 步若仍在运行，第 6 步可能只有部分结果，保留任务号，稍后只重查状态和页面。正式使用时可在第 5 步后增加分支，把未完成项留在待查表，交给后续工作流查询。

当状态为 `completed`，逐条检查 **Page Succeeded** 与 **Page Markdown**。按示例最多采集 2 页，找不到第二个链接时可能只有 1 页。若 **Has More** 为 True，按[分批取回教程](pagination.md)继续。
