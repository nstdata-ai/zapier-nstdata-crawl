<p align="center">
  <img src="docs/assets/nstdata.png" width="80" height="80" alt="">
</p>

<h1 align="center">Nstdata Crawl for Zapier</h1>

<p align="center">
  <a href="INSTALL.zh-CN.md">安装与连接</a> ·
  <a href="plugin/">插件源码</a> ·
  <a href="workflows/README.zh-CN.md">工作流与代码示例</a> ·
  <a href="https://github.com/nstdata-ai/zapier-nstdata-crawl/archive/refs/heads/main.zip">下载 ZIP</a> ·
  <a href="README.md">English</a>
</p>

用 Zapier 把网页标题和摘要写回 Google 表格，将当前网页保存成 PDF，或者从一个入口批量采集文档。**1.0.0 提供 8 个动作**，工作流从表格、浏览器扩展等其他应用触发。

> **先看这里**　源码可公开下载。Zapier 上的 **nstdata crawl** 仍需邀请，接受邀请后在动作列表里添加即可。下载 ZIP 可以本地试跑，也可以用来开发自己的私有副本。

## 从哪里开始

| 我的目标 | 直接打开 |
| --- | --- |
| 第一次使用 Zapier | [接受邀请、获取 API Key、添加连接和测试](INSTALL.zh-CN.md) |
| 照着搭一个工作流 | [表格回填、PDF 归档、网站采集](docs/zh-CN/workflows.md) |
| 下载可运行的示例 | [4 个离线工作流示例和 3 个可复制的代码步骤](workflows/README.zh-CN.md) |
| 了解插件实现 | [8 个动作及字段](plugin/index.js) · [请求和鉴权](plugin/api.js) · [采集和文件处理](plugin/actions.js) · [输入验证](plugin/inputs.js) · [测试](plugin/test/) |

### 没有邀请也能本地试跑

安装 Node.js 22 或更高版本，下载并解压仓库，在包含 `plugin` 和 `workflows` 的目录中运行。

```sh
npm ci --prefix plugin
node workflows/run.js page
```

看到 `Example Domain` 就说明本地读页流程跑通。示例使用模拟响应，不需要密钥，不消耗采集额度。

## 试试第一条工作流

1. 把[示例表格](examples/pages.csv)导入 Google Sheets，选择 **New Spreadsheet Row** 作为触发器。
2. 添加 **nstdata crawl → Read Web Page**。连接已开通 Crawl 且有可用额度的 [Nstdata 账号](https://app.nstdata.io/)，把新行的 `url` 映射到 **Page URL**。
3. 添加 **Update Spreadsheet Row**，用触发器返回的行 ID 将 **Title** 和 **Excerpt** 写回原行。

[查看分步说明](docs/zh-CN/quickstart.md)，了解账号连接、默认参数和常见问题。

## 按用途选动作

第一步用其他应用触发，后续步骤可以从下面 8 个动作中选择。

| 想做什么 | 在 Zapier 选择 | 必填内容 | 下一步用什么 |
| --- | --- | --- | --- |
| 立即读取单页 | Read Web Page | Page URL | 标题、摘要、Markdown、链接数、链接，可加 HTML |
| 生成 PDF | Generate PDF | Page URL | PDF File 传给文件上传步骤 |
| 后台读取较慢的页面 | Start Page Task | Page URL | 保存 Task ID |
| 提交多个网址 | Start Batch Tasks | Pages (1–4) 中每条都填 Page URL | 逐条看 Submission State，保存受理项的 Task ID |
| 取单页结果 | Get Page Result | Task ID | Ready 为真时取 Markdown 或 Page File |
| 从入口页跟随链接 | Start Website Crawl | Page URL | 保存 Crawl ID |
| 查看网站采集进度 | Get Crawl Status | Crawl ID | Finished、Status 和页数 |
| 分批取回页面 | Get Crawled Pages | Crawl ID | Page Task ID、Page Markdown、Has More 和 Next Cursor |

## 选择教程

- [入门指南](docs/zh-CN/quickstart.md)从连接账号开始，解释红星、加号、留空默认值和测试结果。
- [三个手动搭建示例](docs/zh-CN/workflows.md)涵盖表格回填、网页转 PDF 和两页网站采集。
- [批量采集与补跑](docs/zh-CN/batch.md)演示同一个网址出现两次，怎样准确回填原行。
- [整站分批取回和恢复](docs/zh-CN/pagination.md)演示写到一半中断后，怎样避免重复或漏页。

示例表格有[单页](examples/pages.csv)、[重复网址](examples/batch.csv)和[整站任务](examples/crawls.csv)三份，只提供测试数据。请在 Zapier 里按步骤搭建工作流。当前没有公开模板安装链接。

## 测试前注意

只使用有权读取的公开网页，并遵守目标网站条款和适用法律。服务不会沿用浏览器的登录状态。密钥只填在连接窗口里。测试动作可能消耗采集额度或实际写入表格和云盘，第一次请用测试表或专用文件夹。

[控制台](https://app.nstdata.io/) · [Crawl 文档](https://docs.nstdata.io/docs/crawl) · [任务和结果说明](https://docs.nstdata.io/docs/crawl/workflow) · [隐私政策](https://www.nstdata.io/privacy)
