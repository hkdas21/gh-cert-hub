## What this domain tests
Turning enterprise data into decisions. You need to know:
- where to find activity (audit logs, the audit log API, API request events)
- how to tell your own job from GitHub Support's
- which reports show adoption and idle licenses
- how to read metered-usage reports
- how budgets and cost centers keep spending under control

## Key concepts

### Analyze audit logs and API usage
- **Retention:** most events are kept for 180 days, but **Git events only 7 days**.
  - **Stream** to Splunk, Azure Event Hubs, Azure Blob Storage, Amazon S3, Google Cloud Storage or Datadog for long-term analysis.
- **Search qualifiers** (no free text): `action:`, `actor:`, `repo:`, `operation:`, `country:`, `created:`.
- **Typical investigations:**
  - who created repos last month: `action:repo.create created:>=YYYY-MM-DD`
  - what one user did: `actor:USERNAME`
  - activity from an unexpected country: `country:`
- **Access:** only owners (or a custom role with audit log access) can read an org's audit log.
- **Source IP disclosure** is off by default. Enable it for investigations; it then shows IPs for past events too.
- **API usage:**
  - **API request events** (streaming opt-in) capture security-relevant REST calls.
  - The **audit log REST API** needs `read:audit_log` and allows 1,750 queries/hour. Add `include=git` or `include=all` to get Git events.
  - The GraphQL audit log API can't return Git events.
- **Rate-limit monitoring:** read the `x-ratelimit-*` response headers. Status **403 or 429** means a primary or secondary limit was hit. Move heavy automation to a GitHub App (higher limits on GHEC).

### Admin responsibilities vs GitHub Support
- **The admin's job:**
  - interpreting usage and spend
  - tuning budgets
  - fixing IdP, runner and network configuration
  - first-line triage (check **GitHub Status** first)
- **Support handles** platform defects and GHES appliance issues, given a **diagnostic file** or **support bundle** (`ghe-diagnostics`, `ghe-support-bundle`, `-x` for 8 days).
- Support does **not** explain metered-billing trends or audit Copilot consumption.
- **Premium Support** adds a response SLA and health checks.

### Evaluate adoption, activity and underused features
| Question | Where to look |
|---|---|
| Who is inactive and still holding a license? | **Dormant users** report: Enterprise → **Compliance → Reports** (no qualifying activity for 30 days) |
| How many licenses are used, and of which type? | **Billing and licensing → Licensing** (User, GitHub Enterprise, Secret Protection/Code Security), CSV |
| Members by role, license and deployment | **Enterprise → People** overview, CSV export |
| Are security features actually enabled? | **Security overview → Coverage / Enablement** views |
| How heavily are Actions used, and how fast? | Org **Insights → Actions usage / performance metrics** (up to 1 year back, CSV) |
| Is Copilot being adopted? | **Copilot usage metrics** dashboards and API (data lands within two full UTC days) |
| Where is metered money going? | **Billing and licensing → Usage → Metered usage**, grouped by org, repo, product or SKU |

- **What counts as activity for dormancy:**
  - Counted: SAML SSO sign-ins, creating PRs, PR reviews and comments, pushes over HTTPS to internal repos, starring a repo, joining an org.
  - **Not** counted: access with PATs, SSH keys or GitHub Apps; Git operations on private repos; creating or commenting on issues.
  - You can't manually mark a dormant user as active.

### Interpret usage reports for metered products
- **Billing cycle:** metered products run from the 1st to the last day of each month (UTC). The usage graph shows calendar months, not your billing date.
- **Reports:**
  - **Get usage report** produces a detailed CSV, available only in the web UI.
  - The REST `/usage` endpoints return summarized data.
- **Actions billing:**
  - Your plan includes a monthly **included compute usage**, expressed in USD ($300 on GitHub Enterprise Cloud).
  - Charges go to the **repository owner**, not to whoever triggered the run.
  - Per-minute rates differ by OS, for example Linux 2-core $0.006, Windows 2-core $0.010, macOS $0.062.
- **Free Actions usage:** standard GitHub-hosted runners in **public** repos, and **self-hosted runners**.
- **Actions storage:**
  - Artifacts and Packages share one pool (50 GB on Enterprise Cloud). Cache is 10 GB per repo.
  - Storage accrues in **GB-hours**. Deleting artifacts stops future charges but doesn't remove what has already accrued.
- **Code Security and Secret Protection** are counted per **active committer**: anyone who pushed to an enabled repo in the last 90 days.

### Recommend license and resource optimizations
- **Licenses:**
  - Remove dormant members and outside collaborators who no longer need access. Billing managers and unaffiliated users don't consume licenses anyway.
  - **Sync GHES license usage** to GHEC so each person is counted only once.
  - Remember that removing a user mid-cycle still bills that whole cycle.
- **Budgets** (Billing and licensing → Budgets and alerts):
  - Types: product-level, SKU-level, or bundled AI-credit budgets.
  - Scopes: enterprise, org, repo, or cost center (plus per-user for AI credits).
  - Alerts fire at **75%, 90% and 100%**. Usage is only blocked if you tick **Stop usage when budget limit is reached**.
  - Avoid overlapping product and SKU budgets: whichever runs out first blocks the whole product.
  - For active-committer budgets, "Stop usage" prevents enabling new repos instead of disabling existing ones.
- **Cost centers** (up to 1,000 per enterprise) attribute spend to business units. You can add orgs, repos, users or enterprise teams, and **each resource belongs to only one cost center**. Azure-billed accounts can also attach an Azure ID.
- **Actions savings:**
  - Prefer Linux runners.
  - Shorten artifact and log retention.
  - Keep cache within the free 10 GB.
  - Run heavy or long jobs on autoscaled self-hosted runners (ARC).
  - Use larger runners only where they are needed.

## Exam traps
- **Commenting on an issue doesn't reset dormancy**, and neither does PAT or SSH activity. A daily CI bot account can still look dormant.
- **Budgets without "Stop usage…" only send alerts.** They never block spending.
- **Deleting artifacts on day 20** doesn't refund the storage already accrued that month.
- **The REST billing API won't reproduce the detailed CSV.** Download it from the UI.
- **Don't add up org-level Copilot metrics** to get an enterprise total. The same user can be counted in several orgs.
- **"Why did our spend spike?"** is the admin's analysis, not a Support ticket.
- **Audit log searches can't find Git pushes older than 7 days** unless you streamed them.

## Try it
1. Open Enterprise **Compliance → Reports** and generate a **Dormant Users** report. Pick three accounts and check what activity they lacked.
2. Under **Billing and licensing → Usage → Metered usage**, group by *Repository* for the current month and download **Get usage report**. Find the top Actions SKU.
3. Create a **cost center** with one org, then add a **$50 product-level budget** for Actions with alerts at 75/90/100% and *Stop usage* **off**.
4. In an org, open **Insights → Actions usage metrics** and find the workflow with the longest average queue time.
5. Filter the audit log with `action:repo.create` for the last 90 days (`created:`) and export the result as CSV.

**Docs:** [Managing dormant users](https://docs.github.com/en/enterprise-cloud@latest/admin/managing-accounts-and-repositories/managing-users-in-your-enterprise/managing-dormant-users) · [Gathering insights on your spending](https://docs.github.com/en/enterprise-cloud@latest/billing/tutorials/gather-insights) · [Setting up budgets](https://docs.github.com/en/enterprise-cloud@latest/billing/how-tos/set-up-budgets) · [Using cost centers](https://docs.github.com/en/enterprise-cloud@latest/billing/how-tos/products/use-cost-centers)

## Self-check
- A user pushes daily to private repos over SSH but has no other activity. Is the user dormant? Why?
- Where do you get a per-SKU CSV of last month's metered usage, and why not from the REST API?
- Who pays for Actions minutes when an outside contributor's PR triggers a workflow in your private repo?
- How do you make a budget actually block Codespaces spending in one org?
- What does a cost center let you do that an org-scoped budget does not?
- Which report would you use to show leadership that secret scanning is enabled on every critical repo?
