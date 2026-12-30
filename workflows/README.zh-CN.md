[中文首页](../README.zh-CN.md) · [安装教程](../INSTALL.zh-CN.md) · [English](README.md)

# 工作流示例

**想在 Zapier 里运行？** 先[添加 nstdata crawl](../INSTALL.zh-CN.md)，再打开下表中的「搭建步骤」。每条流程都列出了触发器、动作和字段来源。下方的三个代码步骤可按需复制到 Zapier。

| 用途 | 在 Zapier 中的流程 | 搭建步骤 | 本地示例源码 |
| --- | --- | --- | --- |
| 补齐阅读清单 | Google Sheets 新行 → 读网页 → 写回原行 | [表格回填](../docs/zh-CN/workflows.md#1-给阅读清单自动补上标题) · [输入数据](../examples/pages.csv) | [read-page.js](read-page.js) |
| 归档当前标签页 | Chrome 扩展 → 生成 PDF → 上传 Drive | [PDF 归档](../docs/zh-CN/workflows.md#2-将正在看的公开网页存为-pdf) | [save-pdf.js](save-pdf.js) |
| 采集文档站 | Tables 新记录 → 启动采集 → 保存编号 → 等待 → 查询状态和结果 → 更新记录 | [网站采集](../docs/zh-CN/workflows.md#3-从一条记录采集两页文档) · [输入数据](../examples/crawls.csv) | [crawl-website.js](crawl-website.js) |
| 批量回填重复网址 | 提交批次 → 按来源保存编号 → 分别查结果 | [批量进阶](../docs/zh-CN/batch.md) · [输入数据](../examples/batch.csv) | [batch.js](batch.js) |

**能直接导入吗？** 当前版本是私有应用。[Zapier 的分享规则](https://help.zapier.com/hc/en-us/articles/8496292155405-Share-a-template-of-your-Classic-Zap)限制含私有应用或代码步骤的 Classic Zap 分享为副本。本目录没有一键安装链接或[原生导入 JSON](https://help.zapier.com/hc/en-us/articles/8496308481933-Import-and-export-Classic-Zaps-in-your-Team-or-Enterprise-account)。CSV 用于准备测试数据，实际连接由你在自己的 Zapier 账号中建立。

## 在本地看到结果

从解压后的仓库根目录执行。已按[安装教程](../INSTALL.zh-CN.md)安装过依赖时跳过第一行。

```sh
npm ci --prefix plugin
node workflows/run.js page
node workflows/run.js async
node workflows/run.js pdf
node workflows/run.js crawl
node workflows/run.js batch
```

| 命令末尾参数 | 预期结果 |
| --- | --- |
| `page` | 行 A 得到标题 `Example Domain`、摘要和任务编号 |
| `async` | 先提交后台任务，再用返回的编号查结果 |
| `pdf` | 在 `workflows/output/` 下的独立子目录生成一页示例 PDF |
| `crawl` | 每次取一页，最终 `saved_count` 为 2，`state` 为 `done` |
| `batch` | 两条相同网址先查 B 后查 A，A、B 分别保留自己的任务编号 |

[运行入口](run.js)调用[插件动作](../plugin/index.js)，[模拟响应](sample.js)替代网络请求。结果中的 `offline: true` 表示示例在本地运行。它们不会访问真实网页、写入 Google 账号或消耗采集额度。除 PDF 外，结果只输出到终端。

## 可以直接复制的 Zapier 步骤

在指定位置加 **Code by Zapier → Run JavaScript**，在 **Input Data** 按下文逐项填写左侧字段名，右侧用 **+** 选择上游输出。打开对应文件，复制全文到代码框，测试后再映射输出。无需输入密钥。详见 [Zapier 的 JavaScript 步骤说明](https://help.zapier.com/hc/en-us/articles/8496310939021-Use-JavaScript-code-in-Classic-Zaps)。

### 1. 表格回填前处理文本

在 **Read Web Page** 与 **Update Spreadsheet Row** 之间加入 [sheet-row.js](steps/sheet-row.js)。`source`、`url` 取自触发器，`task_id`、`title`、`excerpt` 分别映射读取动作的 **Task ID**、**Title**、**Excerpt**。写回时使用代码步骤的同名输出。**Row** 仍选触发器返回的行 ID。对可能被识别为公式的文本，脚本会在开头加单引号。

### 2. 为 PDF 生成文件名

在 **Generate PDF** 与 **Upload File** 之间加入 [pdf-name.js](steps/pdf-name.js)。`title` 取 **Title**，`task_id` 取 **Task ID**。把输出 `file_name` 和 `extension` 分别传给 Drive 的文件名和扩展名。**File** 仍选生成动作的 **PDF File**。例如 `A/B.pdf` 和 `one` 会得到 `A B-one.pdf`。

### 3. 确认写入成功后再推进游标

用于[分页与中断恢复](../docs/zh-CN/pagination.md)，**Page Limit** 固定为 1。先在任务表增加 `saved_count` 和 `state`，初始值为 `0`、`waiting`。仅当网站任务已完成、当前页按唯一键写入页面表之后，才执行 [check-progress.js](steps/check-progress.js)。

| Input Data | 从哪里取 |
| --- | --- |
| `site` | 任务表的 Crawl ID |
| `page` | Get Crawled Pages 的 Page Task ID |
| `written` | 实际写入或查回的 `page_key`，格式为 `Crawl ID`、竖线、`Page Task ID` 依次拼接 |
| `saved` | 任务表原有的 `saved_count` |
| `total` | Get Crawl Status 的 Total Pages |
| `more`、`next` | Get Crawled Pages 的 Has More、Next Cursor，最后一页允许 next 留空 |

将输出 `state`、`saved_count`、`cursor` 一次写回任务行的 `state`、`saved_count`、`next_cursor`。下轮只处理 `waiting`。`done` 和 `END` 表示已经结束，切勿把 `END` 当成下一次查询参数。校验报错时保留上次进度，检查页面键和计数。
