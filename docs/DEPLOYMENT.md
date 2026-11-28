# Deployment guide

The site is plain static files (HTML, CSS, ES modules, JSON and Markdown). `npm run build` copies them
into `dist/`; there is no bundler and no runtime dependency. You can host the same build on
**GitHub Pages**, **Azure Static Web Apps**, or both at once.

| | GitHub Pages | Azure Static Web Apps |
|---|---|---|
| Workflow | `.github/workflows/deploy-github-pages.yml` | `.github/workflows/deploy-azure-static-web-apps.yml` |
| Turn on | Settings → Pages → Source: **GitHub Actions** | Secret `AZURE_STATIC_WEB_APPS_API_TOKEN` + variable `ENABLE_AZURE_SWA=true` |
| Turn off | Variable `ENABLE_GITHUB_PAGES=false` | Remove/unset `ENABLE_AZURE_SWA` |
| URL | `https://<owner>.github.io/<repo>/` | `https://<name>.<id>.azurestaticapps.net` |
| Pull request previews | – | Yes (staging environment per PR) |
| Security headers | `<meta>` CSP in `index.html` | Full headers from `staticwebapp.config.json` |
| Custom domain | Settings → Pages → Custom domain | Portal → Custom domains |
| Private / internal access | GitHub Enterprise Cloud: Pages visibility *Private* | Standard plan: Entra ID authentication or private endpoint |

Routing uses URL hashes (`#/gh-200/notes/d1`), so deep links work on both hosts without server rewrites,
and the site works from any base path such as `/<repo>/`.

---

## 1. Create the repository

```bash
git init -b main
git add .
git commit -m "GitHub Certification Study Hub"
gh repo create <owner>/gh-cert-hub --public --source . --push   # or --private / --internal
```

> Pages from a private repository needs GitHub Pro, Team or Enterprise. Azure Static Web Apps works with any repository visibility.

## 2. GitHub Pages

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. Push to `main` (or run **Actions → Deploy to GitHub Pages → Run workflow**).
3. The workflow validates content, runs tests, reads the Pages base path (for example `/gh-cert-hub/`) with
   `actions/configure-pages`, builds `dist/` with that base path, and deploys it with `actions/deploy-pages`.
4. The site URL appears on the workflow run and under **Settings → Pages**.

The `github-pages` environment is created automatically. Add protection rules there if you want an approval
before each production deployment.

## 3. Azure Static Web Apps

### 3a. Create the Static Web App

**Option A — Bicep (repeatable)**

```bash
az login
az group create --name rg-gh-cert-hub --location eastus2
az deployment group create --resource-group rg-gh-cert-hub \
  --template-file infra/main.bicep --parameters infra/main.parameters.json
```

**Option B — Azure CLI**

```bash
az staticwebapp create --name gh-cert-hub --resource-group rg-gh-cert-hub --location eastus2 --sku Free
```

**Option C — Azure portal:** Create a resource → *Static Web App* → plan *Free* → Deployment details: **Other**.

Choosing "Other" (or the CLI/Bicep options above) keeps Azure from generating its own workflow — this
repository already has one.

### 3b. Connect the workflow

```bash
# Get the deployment token
az staticwebapp secrets list --name gh-cert-hub --resource-group rg-gh-cert-hub --query "properties.apiKey" -o tsv

# Store it in GitHub and enable the workflow
gh secret set AZURE_STATIC_WEB_APPS_API_TOKEN --body "<token>"
gh variable set ENABLE_AZURE_SWA --body true
```

Push to `main` (or run the workflow manually). Pull requests from branches in the same repository get their own
preview URL, which the action posts as a PR comment; the preview is removed when the PR closes.

The workflow uses the GitHub environments `azure-swa-production` and `azure-swa-preview`. Add required
reviewers to `azure-swa-production` if production deployments need approval.

### 3c. Optional: deploy from your machine

```bash
npm run build
npx @azure/static-web-apps-cli deploy ./dist --deployment-token "<token>" --env production
```

### Configuration in `staticwebapp.config.json`

- **Security headers:** strict Content Security Policy (no inline script, no third-party origins), `X-Frame-Options`, `nosniff`, referrer and permissions policies.
- **Caching:** `content/*` revalidates every 5 minutes, so content updates show up quickly.
- **MIME types:** `.md` is served as `text/markdown`.
- **Navigation fallback:** unknown paths return `index.html`, which shows the home page.

## 4. Run both hosts

Leave both workflows enabled. Every push to `main` then deploys the same validated build to GitHub Pages and Azure.

## 5. Keep content healthy

| Workflow | When | What it does |
|---|---|---|
| `ci.yml` | Every PR and push | Validates content against the schema and documentation-link guardrails, runs scoring tests, builds `dist/` and uploads it as an artifact |
| `link-check.yml` | Weekly (Mondays) and on demand | Requests every documentation/course URL in `content/` and fails if any page returns an error |
| `dependabot.yml` | Weekly | Keeps the GitHub Actions used by the workflows up to date |

> **Hardening tip:** for regulated environments, pin each action to a full commit SHA (for example
> `actions/checkout@<sha> # v5`) and let Dependabot propose updates.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Pages workflow fails at *Configure Pages* with "Get Pages site failed" | Set **Settings → Pages → Source** to **GitHub Actions**, then re-run. |
| Pages site loads but styles/scripts 404 | Make sure you are using the workflow build (it sets `SITE_BASE_PATH`). All asset paths are relative, so only `404.html` depends on the base path. |
| Azure job is skipped | The repository variable `ENABLE_AZURE_SWA` must be exactly `true`. |
| Azure deploy fails with "deployment token is invalid" | Reset the token (`az staticwebapp secrets reset-api-key ...`) and update the secret. |
| PR from a fork has no Azure preview | By design: secrets are not available to forked PRs, so the job is skipped. |
| Content changes don't show up | `content/*` is cached for 5 minutes on Azure; hard-refresh the browser. |
