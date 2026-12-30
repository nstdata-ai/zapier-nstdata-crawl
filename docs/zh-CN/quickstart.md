[中文首页](../../README.zh-CN.md) · [English](../en/quickstart.md) · [安装教程](../../INSTALL.zh-CN.md) · [下载和试跑工作流](../../workflows/README.zh-CN.md)

# 第一个 Zap，把网址变成标题和摘要

先准备一张测试表。第一行放列名 `source`、`url`、`title`、`excerpt`、`task_id`，第二行在前两列填 `A` 和 `https://example.com/`。也可以把[示例 CSV](../../examples/pages.csv) 导入 Google Sheets。

## 1. 让表格触发工作流

在 Zapier 新建一个 Zap。Zap 就是一条自动运行的工作流。第一步 **Trigger** 决定什么时候运行，后面的 **Action** 决定运行时做什么。

选 **Google Sheets → New Spreadsheet Row**。连接 Google 账号，选测试表和对应工作表，点击 **Test trigger**，选中网址那一行。看不到网址时，先检查是不是把列名放在了第一行。

## 2. 连接 nstdata crawl

1. 在触发器下面点 **+** 增加动作，搜索 **nstdata crawl**，选择 **Read Web Page**。搜不到时检查当前账号是否已接受 1.0.0 的邀请。
2. 在 **Setup** 选已有连接，或添加新连接。在 [Nstdata 控制台](https://app.nstdata.io/) 中，个人密钥从 **Settings → Account** 获取，团队成员密钥从 **Members** 获取。选择有 Crawl 权限的 API Key，只粘贴到连接窗口。[查看密钥获取说明](https://docs.nstdata.io/docs/quick-start/overview)。
3. 在 **Configure** 找到带红星的 **Page URL**。点输入框右侧 **+**，选择第一步的 `url`。看到带有上一步名称的字段标签，就说明每次都会读新行的网址。直接输入固定网址会让每一行都读取同一个页面。
4. 其余选项先留空。打开 **Test** 测试动作，在 **Data out** 找到 **Title**、**Excerpt**、**Markdown** 和 **Task ID**。示例页通常会返回 `Example Domain`，网页内容可能随时间改变。

## 3. 让结果回到原行

再加一步 **Google Sheets → Update Spreadsheet Row**。选择同一张表。**Row** 用触发步骤返回的行号或行 ID。把第二步的 **Title**、**Excerpt**、**Task ID** 分别映射到后三列，保留前两列原值。测试写入后回到表格，检查 A 行已补全且没有多出一行。

确认无误再点 **Publish** 启用自己的工作流。追加一行 `B` 和一个获准访问的网址，在 **Zap History** 查看这次运行是否成功。编辑器中测试成功只说明该步骤能工作。测试可以真实写表、生成文件或消耗额度，多步骤工作流需要相应的 Zapier 套餐权限。

## 1.0.0 里留空会怎样

红星表示必填。没有红星的选项可以先跳过。布尔按钮都没选时，按下表解释。想保留导航栏等内容，可以明确选 **Only Main Content → False**。

| 配置 | 留空时 | 什么时候改 |
| --- | --- | --- |
| Only Main Content | Read Web Page、Start Page Task、Start Batch Tasks 按 True，Start Website Crawl 按 False | 只要文章正文时选 True。页面很短、正文为空时试 False |
| Include HTML | False | 需要额外返回 HTML 时开启，结果会更大 |
| Mobile View | 不启用移动视图 | 检查手机排版时选 True |
| Include URLs、Exclude URLs | 不额外过滤网址 | 整站采集时可限定跟随链接的范围，每行填一条网址规则 |
| Ignore Query Parameters | 不启用 | 仅当不同查询参数仍代表同一内容时开启 |
| Target CSS Selector、Remove CSS Selectors | 不额外筛选 | 例如只取 `article`。移除规则一行一条 |
| Wait for CSS Selector、Wait in Milliseconds | 不额外等待 | 内容较晚出现时等 `h1`。同步读页和 PDF 最多 10,000 毫秒，后台任务最多 30,000 毫秒 |
| Proxy Country | 不指定国家 | 可填两位国家代码。短时间内对同一网址切换国家时，缓存可能返回上一个地区的内容。对比前请核实实际地区 |
| Max Pages、Max Depth | 3 页、1 层 | 只用于网站采集。可设 1–100 页、1–5 层 |
| Page Limit、After Cursor | 一次 2 条，从头开始 | 只用于 Get Crawled Pages。可设 1–4 条 |

## 排查常见问题

- 连接失败时，检查密钥是否有效、是否有 Crawl 权限及可用额度。请勿将密钥放进表格、网址或截图。
- 有 Task ID 但未拿到结果时，用 **Get Page Result** 查原编号。若 **Ready** 为 False，稍后再次查询。**Test** 不会持续轮询。
- 没有正文时，先清空 CSS 筛选，确认无需登录即可打开页面。较慢的页面可以改用 **Start Page Task**。
- 警告限流或提交未确认时，先查 Zap History 和原任务记录。仅在确认没有创建任务后重提，避免重复计费。

[接着搭建其他工作流](workflows.md)
