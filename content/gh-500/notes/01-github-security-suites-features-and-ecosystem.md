## What this domain tests
How GitHub packages its security features (GitHub Secret Protection, GitHub Code Security and the free supply chain features), what you get for free on public repositories versus what must be purchased, and how the pieces fit into a secure SDLC. Expect "which product/feature solves this?" questions, alert-type and role questions, and strategy questions (prevention-first vs. gate-based, security campaigns).

## Key concepts

### Understand GitHub Security suites and architecture
GitHub Advanced Security (GHAS) is now sold as **two products**, each purchasable on GitHub Team or GitHub Enterprise. Supply chain features sit partly in the free tier and partly in Code Security.

| Bucket | Main features | Notes |
|---|---|---|
| Free on every plan | Dependency graph, SBOM export, GitHub Advisory Database, Dependabot alerts + security updates, Dependabot version updates, security policy, repository security advisories, rulesets, push protection *for users*, secret scanning partner alerts | Most work on private repos too; some (partner alerts, push protection for users) relate to public code |
| **GitHub Secret Protection** | Secret scanning (user alerts), push protection for repositories, AI-detected secrets, custom patterns, delegated bypass, delegated alert dismissal, security campaigns, security overview | Formerly "secret scanning" |
| **GitHub Code Security** | Code scanning (CodeQL or third-party SARIF), CodeQL CLI, Copilot Autofix, AI Scan, custom Dependabot auto-triage rules, dependency review, security campaigns, security overview | Formerly "code scanning with CodeQL" + premium Dependabot features |

- **Public repositories** get secret scanning, code scanning, CodeQL CLI, Copilot Autofix and dependency review free of charge; private/internal repositories need the matching paid product.
- A legacy **GitHub Advanced Security** license still covers both products' features.
- **Navigation:** repository **Security and quality** tab (sidebar: Code scanning, Secret scanning, Dependabot); repository **Settings → Advanced Security** to enable features; organization **Settings → Advanced Security → Configurations / Global settings**.

**Security overview** (organization and enterprise *Security and quality* tab):

| View | Use it to… |
|---|---|
| Overview | Trend Detection, Remediation and Prevention over time |
| Risk | Find repositories at greatest risk, per alert type |
| Coverage / Enablement | See which repos have which features, and adoption speed |
| Assessments | Run the free secret risk assessment (Team/Enterprise orgs, even without GHAS) |
| Campaigns | Create and track security campaigns |
| Dependabot / Secret scanning / Code scanning on PRs | Prioritize Dependabot alerts, see push-protection blocks and bypasses, measure PR analysis impact |

- Data covers **default branches** only; filters change every metric; CSV export is available.
- Owners and security managers see all repositories; other members only see repositories where they can view alerts.

### Apply secure SDLC and security strategies
**Secret Protection vs. Code Security**

| | Secret Protection | Code Security |
|---|---|---|
| Finds | Credentials (tokens, keys, passwords) | Vulnerable code patterns, vulnerable dependencies (with dependency review) |
| How | Pattern/regex and AI detection across full Git history, issues, PRs, discussions, wikis | Semantic/data-flow analysis (CodeQL) or third-party SARIF; dependency diff on PRs |
| Prevent | Push protection blocks the push | PR checks, merge protection rulesets, Copilot Autofix |
| Remediate | Revoke/rotate the secret, then close the alert | Change the code or upgrade the dependency |

**End-to-end secure SDLC with GitHub**

1. **Push** – push protection stops secrets before they reach the repository.
2. **Pull request** – dependency review shows new vulnerable/unwanted dependencies; code scanning (and AI Scan) annotate the PR; Copilot Autofix suggests fixes.
3. **Merge gate** – rulesets require code scanning results / dependency review / resolved secret alerts.
4. **Default branch** – secret scanning, scheduled code scanning and Dependabot alerts catch what is already there or newly disclosed.
5. **Operate at scale** – security overview, campaigns, advisories, auto-triage rules.

| Strategy | Idea | GitHub examples |
|---|---|---|
| **Prevention-first** | Stop the problem at the source with fast developer feedback | Push protection, dependency review on PRs, code scanning PR annotations, Copilot Autofix |
| **Gate-based** | Block progress (merge/release) until checks pass | Rulesets for code scanning merge protection, required dependency review workflow, required secret-alert resolution |
| Detect-and-respond | Find and fix what already exists | Alerts on the default branch, campaigns, security overview |

**Security campaigns** group related alerts (code scanning on the default branch; secret scanning campaigns are in public preview), name a point of contact, notify developers in their normal workflow, and trigger Copilot Autofix for code alerts. They are the main tool for burning down security debt across many repositories.

### Detect, manage, and respond to security alerts
| Alert | Detection mechanism | Default viewers |
|---|---|---|
| Secret scanning (user alert) | Provider/partner patterns, generic patterns, custom regex, AI for passwords | Repo admins, org owners, security managers (+ commit author is notified) |
| Push protection alert | Created when someone **bypasses** a block | Same as above; filter `bypassed: true` |
| Partner alert | Leaked partner token in public code is reported to the **provider** | Not shown in your repository |
| Dependabot alert | Dependency graph matched against GitHub-reviewed advisories | Repo admins, org owners, users with write/maintain, plus explicitly granted users/teams |
| Code scanning alert | CodeQL or third-party SARIF results | Users with write access |

**Dismissing vs. fixing**

- Fixing removes the risk; dismissing only records a decision. Always add a dismissal comment for audit.
- Closing a secret alert does **not** revoke the secret – rotate it first.
- A dismissed code scanning alert is dismissed in **all branches** and the same code won't re-alert.
- Dependabot auto-dismissed alerts can be reopened automatically when alert metadata changes.
- **Delegated alert dismissal** turns direct dismissal into a request that owners/security managers approve.

| Role | Typical responsibility |
|---|---|
| Developer (write) | Fix alerts in PRs, respond to push protection, apply Autofix suggestions |
| Security manager / AppSec | Triage, prioritize, run campaigns, review bypass and dismissal requests, manage configurations |
| Org/enterprise admin | Purchase/enable products, apply configurations and policies, assign roles |

### Manage access, governance, and supply chain security
- **Security manager role** (org-level): read on all repos, write on all security alerts, can configure security features at org and repo level.
- **Delegated bypass** controls who may push a blocked secret; **delegated alert dismissal** controls who may close alerts directly.
- **Enforcement:** enforced security configurations, enterprise policies, rulesets.
- **Supply chain across the SDLC:** dependency graph (inventory) → SBOM export → dependency review (PR) → Dependabot alerts/security updates (after merge) → version updates (hygiene) → advisories (GHSA/CVE) feed alerts.

## Exam traps
- "GHAS" questions now expect the product split: secret scanning/push protection = **Secret Protection**; code scanning/Autofix/dependency review/custom auto-triage = **Code Security**.
- Dependabot alerts and security updates are **free** – they are not a reason to buy Code Security; *custom* auto-triage rules are.
- Partner alerts go to the token **provider**, not to the repository's Security tab.
- Push protection **for users** (personal setting, public repos) creates no alert on bypass; push protection **for repositories** does.
- Security overview shows **default-branch** data only, and only for repositories you can see.
- Campaigns are for *remediating existing* alerts; push protection and dependency review are *prevention*.

## Try it
Build a "security map" of a test repository (15 minutes):

1. Create a **public** repository from any sample app and open **Settings → Advanced Security**; note which features are available without purchase.
2. Enable the dependency graph, Dependabot alerts, secret scanning and push protection; enable CodeQL **default setup**.
3. Open the **Security and quality** tab and list each alert type you can see and where it lives in the sidebar.
4. Write a one-line "prevent / gate / detect" label next to each feature you enabled.
5. If you have an organization on GitHub Team, open its security overview and run the free secret risk assessment.

**Docs:** [About GitHub Advanced Security](https://docs.github.com/en/get-started/learning-about-github/about-github-advanced-security) · [GitHub security features](https://docs.github.com/en/code-security/getting-started/github-security-features) · [Security overview](https://docs.github.com/en/code-security/concepts/security-at-scale/security-overview)

## Self-check
- Which two products replace the single GHAS license, and which one includes dependency review?
- Name three security features a public repository gets without buying anything.
- What are the three secret scanning alert types, and which one never appears in your repository?
- Give one prevention-first control and one gate-based control and explain the difference.
- Who can see code scanning alerts by default? Who can see Dependabot alerts?
- What happens to a code scanning alert in other branches when you dismiss it?
- What problem do security campaigns solve that alerts alone don't?
