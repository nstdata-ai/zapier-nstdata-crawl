[Home](README.md) · [简体中文](INSTALL.zh-CN.md) · [Workflows](workflows/README.md)

# Install and connect nstdata crawl 1.0.0

| Goal | Start at | Requirements |
| --- | --- | --- |
| Read a page in Zapier | Section 1 | An invited Zapier account and a Nstdata API key with Crawl access and credits |
| Try the examples without an invitation | Section 2 | Node.js, npm and this repository |
| Test, modify or package the integration | Section 3 | Dependencies installed in section 2 |
| Deploy a private development copy | Section 4 | Your own Zapier developer account with deployment rights |

## 1. Add the app in Zapier

**All you need is a browser.** Access to the hosted [private app](https://help.zapier.com/hc/en-us/articles/8496312360461-Use-private-apps-with-Zapier) is by invitation. The GitHub ZIP contains source files for local development. The Zap editor cannot install that archive.

1. **Accept the invitation.** Request access to 1.0.0 from the Nstdata team providing the integration. Sign in to the Zapier account that will own the Zap, open the invitation and accept it.
2. **Get an API key.** Open the [Nstdata dashboard](https://app.nstdata.io/). Go to **Settings → Account** for a personal key or **Members** for a team member key. Check Crawl access and available credits. [Find your key](https://docs.nstdata.io/docs/quick-start/overview).
3. **Create a trigger.** Import [pages.csv](examples/pages.csv) into a test Google Sheet. Create a Zap in [Zapier](https://zapier.com/). Choose **Google Sheets → New Spreadsheet Row**, connect Google and select your spreadsheet and worksheet. Click **Test trigger** and select the row containing `https://example.com/`.
4. **Add the action.** Click **+** below the trigger. Search for **nstdata crawl** and select **Read Web Page**. In **Setup → Account**, choose a connection or create one. Paste the API key only in the connection window. Keep it out of URLs, spreadsheets, code and GitHub.
5. **Map the URL.** In **Configure → Page URL**, click **+** and insert `url` from your trigger. Only starred fields are required. Leave the other fields blank. In 1.0.0, single-page reads extract the main content by default. Set **Only Main Content** to **False** to keep navigation.
6. **Test.** Use **Test** to run the action. This requests a real page and may consume credits. Check **Data out** for **Title**, **Excerpt** and **Task ID**. The expected title is usually `Example Domain`. Follow the [first Zap guide](docs/en/quickstart.md) to write back to the same row. Verify the result before clicking **Publish** to enable your Zap.

## 2. Download the source and try a local workflow

Install [Node.js](https://nodejs.org/) 22 or later and npm. [Download the ZIP](https://github.com/nstdata-ai/zapier-nstdata-crawl/archive/refs/heads/main.zip), extract it and open a terminal in the folder containing `plugin` and `workflows`. Alternatively, use Git.

```sh
git clone https://github.com/nstdata-ai/zapier-nstdata-crawl.git
cd zapier-nstdata-crawl
```

Run these commands from the repository root. Installing dependencies needs npm registry access on a fresh machine. The demo uses synthetic data and requires no account or API key.

```sh
node --version
npm --version
npm ci --prefix plugin
node workflows/run.js page
```

Look for `"offline": true`, `"title": "Example Domain"` and `"task_id": "demo-1"` in the result. [Try the PDF, batch and pagination examples](workflows/README.md).

## 3. Validate and package

Start in the repository root. The last three npm commands run inside `plugin` using the bundled CLI dependency.

```sh
node --test workflows/workflows.test.js
cd plugin
npm test
npm run validate
npm run package
```

| Command | What it checks or produces |
| --- | --- |
| `node --test workflows/workflows.test.js` | Offline workflow behavior, field handling and failure cases |
| `npm test` | The 35 integration tests for 1.0.0 |
| `npm run validate` | Local structural validation. Marketplace approval is a separate process |
| `npm run package` | Local archives at `plugin/build/build.zip` and `plugin/build/source.zip` |

## 4. Optional private deployment

For developers authorized to manage a separate test integration. Start with a fresh copy. In `plugin`, check that there is no `.zapierapprc`. That file binds your directory to a remote integration. If it exists, stop and verify the account and target before making changes.

1. Run `npx zapier-platform login` and sign in with your own developer account. For single sign-on use `npx zapier-platform login --sso`. Deployment credentials are separate from a Nstdata API key.
2. Run `npx zapier-platform register` to create your own private integration. Give it a distinct test name and describe your role and intended use accurately.
3. Verify the account and new application name, then run `npx zapier-platform push` to upload the code. Check the version in the developer dashboard. Search for your own test name in the Zap editor and follow section 1 to connect.

Keep local bindings and credentials out of version control. See the [Zapier CLI tutorial](https://docs.zapier.com/integrations/quickstart/cli-tutorial).

## Troubleshooting

| Symptom | First check |
| --- | --- |
| App is missing | Check the invited account and version. Search in an action after the trigger. The app has eight actions |
| Connection or credit error | Check the key, Crawl permission and available credits. Reconnect after rotating a key |
| You have a task ID but no content | Use **Get Page Result** with that **Task ID** until **Ready** is true. Resubmitting may incur an additional charge |
| Missing module or package.json | Run `npm ci --prefix plugin` from the repository root and check your Node.js version |
| You want the whole Zap | Follow the [field mappings](docs/en/workflows.md) and connect your own accounts. The examples contain no account bindings |
