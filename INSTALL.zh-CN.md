[中文首页](README.zh-CN.md) · [English](INSTALL.md) · [工作流](workflows/README.zh-CN.md)

# 安装和连接 nstdata crawl 1.0.0

| 你想做什么 | 从哪里开始 | 需要准备什么 |
| --- | --- | --- |
| 在 Zapier 读一个网页 | 第 1 节 | 已接受邀请的 Zapier 账号、可用的 Nstdata API Key 和采集额度 |
| 没有邀请，先看看结果 | 第 2 节 | Node.js、npm 和本仓库 |
| 修改插件、测试或打包 | 第 3 节 | 完成第 2 节安装 |
| 部署自己的私有测试副本 | 第 4 节 | 自己的 Zapier 开发者账号和部署权限 |

## 1. 在 Zapier 里添加和连接

**日常使用只需浏览器。** [私有应用](https://help.zapier.com/hc/en-us/articles/8496312360461-Use-private-apps-with-Zapier)通过邀请添加。GitHub 的 ZIP 供本地开发使用，无法在 Zapier 编辑器里直接安装。

1. **接受邀请。** 请向提供集成的 Nstdata 团队索取 1.0.0 的邀请。用准备运行工作流的 Zapier 账号登录，打开邀请并确认接受。切换账号后请重新确认使用权。
2. **准备密钥。** 进入 [Nstdata 控制台](https://app.nstdata.io/)。个人密钥在 **Settings → Account**，团队成员密钥在 **Members**。确认密钥已开通 Crawl 并有可用额度。[查看密钥说明](https://docs.nstdata.io/docs/quick-start/overview)。
3. **创建触发器。** 将 [pages.csv](examples/pages.csv) 导入一张 Google 测试表。打开 [Zapier](https://zapier.com/)，新建 Zap。选择 **Google Sheets → New Spreadsheet Row**，连接 Google 并选择刚才的表和工作表。点击 **Test trigger**，选中含 `https://example.com/` 的一行。
4. **添加插件。** 在触发器下方点 **+**，搜索 **nstdata crawl**，选择 **Read Web Page**。在 **Setup → Account** 选择已有连接，或新建连接，把 API Key 粘贴到连接窗口并确认。密钥不要填到网址、表格、代码或 GitHub。
5. **设置网址。** 在 **Configure → Page URL** 点输入框右侧 **+**，插入第一步的 `url`。只有带红星的字段必填，其余先留空。1.0.0 单页读取默认会过滤导航等内容，想保留整页可将 **Only Main Content** 设为 **False**。
6. **验证。** 点击 **Test** 测试动作，这会实际请求网页并可能消耗额度。在 **Data out** 检查 **Title**、**Excerpt**、**Task ID**。示例标题通常是 `Example Domain`。要自动写回原行，继续按[第一条工作流](docs/zh-CN/quickstart.md)配置最后一步，核对结果后再点 **Publish** 启用自己的 Zap。

## 2. 下载源码并试运行

安装 [Node.js](https://nodejs.org/) 22 或更高版本及 npm。可直接[下载 ZIP](https://github.com/nstdata-ai/zapier-nstdata-crawl/archive/refs/heads/main.zip)，解压后在包含 `plugin` 和 `workflows` 的目录打开终端。也可以使用 Git 获取仓库。

```sh
git clone https://github.com/nstdata-ai/zapier-nstdata-crawl.git
cd zapier-nstdata-crawl
```

在仓库根目录运行以下命令。首次安装需要下载 npm 依赖。运行示例用的是内置测试数据，无需登录或 API Key。

```sh
node --version
npm --version
npm ci --prefix plugin
node workflows/run.js page
```

看到 `"offline": true`、`"title": "Example Domain"` 和 `"task_id": "demo-1"` 就说明本地读取流程跑通了。[查看 PDF、批量和分页示例](workflows/README.zh-CN.md)。

## 3. 验证插件和打包

在仓库根目录运行。最后三条 npm 命令都在 `plugin` 目录执行。无需全局安装 Zapier CLI。

```sh
node --test workflows/workflows.test.js
cd plugin
npm test
npm run validate
npm run package
```

| 命令 | 验证内容 |
| --- | --- |
| `node --test workflows/workflows.test.js` | 检查离线工作流、字段处理和失败分支 |
| `npm test` | 运行 1.0.0 的 35 项插件测试 |
| `npm run validate` | 检查 Zapier 集成结构，不代表通过上架审核 |
| `npm run package` | 生成 `plugin/build/build.zip` 和 `plugin/build/source.zip`，只保存在本地 |

## 4. 可选，部署自己的私有副本

仅限有权管理测试应用的开发者。请使用全新下载的项目，在 `plugin` 目录确认没有 `.zapierapprc`。此文件会把目录关联到远端应用。如果已有绑定，请先停下核对账号与目标，避免更新现有应用。

1. 运行 `npx zapier-platform login`，按提示登录自己的 Zapier 开发者账号。使用单点登录时可用 `npx zapier-platform login --sso`。部署凭据和采集 API Key 用途不同。
2. 运行 `npx zapier-platform register`，填写独立的测试名称和真实用途，创建自己管理的私有集成。
3. 核对新应用名称与账号后运行 `npx zapier-platform push` 上传代码。在开发者后台核实版本，回到编辑器按第 1 节搜索自己设置的名称并测试连接。

不要提交本地绑定文件或凭据。[Zapier CLI 教程](https://docs.zapier.com/integrations/quickstart/cli-tutorial)介绍了注册和部署流程。

## 遇到问题

| 现象 | 先检查 |
| --- | --- |
| 搜不到插件 | 核对接受邀请的账号和版本。在触发器之后的动作里搜索，1.0.0 提供 8 个动作 |
| 连接失败或余额不足 | 核对密钥、Crawl 权限和剩余额度。更换密钥后重新连接 |
| 有任务号但没有正文 | 用 **Get Page Result** 查询原 **Task ID**，等 **Ready** 为 True。重复提交可能重复计费 |
| 找不到模块或没有 package.json | 在仓库根目录运行 `npm ci --prefix plugin`，确认运行目录和 Node.js 版本 |
| 需要还原一个完整 Zap | 依照[字段对照表](docs/zh-CN/workflows.md)在自己的账号里连接表格、云盘和应用。示例不包含账号绑定 |
