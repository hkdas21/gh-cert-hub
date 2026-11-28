## What this domain tests
This is the biggest domain (25–30%). It covers:
- governing many orgs through enterprise and organization **policies**, **rulesets** and **security configurations**
- hardening access with IP allow lists, SSH CAs and audit log streaming
- turning on and running secret scanning, CodeQL code scanning and Dependabot
- responding to vulnerabilities and leaked secrets
- controlling API access through PAT policies, app approval and rate-limit awareness

## Key concepts

### Enterprise and organization policies
- **How enterprise policies work:**
  - An unenforced enterprise policy ("let organizations decide") leaves the choice to org owners.
  - An **enforced** policy applies to every org, and org owners **can't override** it.
  - No enterprise policies are enforced by default.
- **Where policies live (Enterprise → Policies):**
  - Member privileges (repository management)
  - Code (rulesets)
  - Advanced Security
  - Actions
  - Personal access tokens
  - AI controls (Copilot)
- **Repository management policies** (enterprise owners only):
  - base repository permission (none, read, write, admin)
  - who can create public, private or internal repos
  - forking of private/internal repos
  - who can invite outside collaborators
  - changing visibility
  - deleting and transferring repos
  - deploy keys
- Disabling deploy keys by policy **disables existing keys** as well.

### Rulesets
| | Rulesets | Classic branch protection |
|---|---|---|
| How many apply to a branch | Many; rules are aggregated and the **most restrictive wins** | One rule per branch |
| Levels | Repository, organization, **enterprise** | Repository only |
| Status | Active, Evaluate (report only, see Rule Insights), Disabled | On/off (delete to disable) |
| Who can view | Anyone with read access | Admins |
| Bypass | Bypass list of roles, teams, GitHub Apps; "for pull requests only" option | Limited to admins / named actors |

- **Org rulesets** can target all repos, a selected list, name patterns or **custom properties**. Org owners (or a custom role with the rulesets permission) manage them; repo admins can only add stricter repo-level rules.
- **Enterprise rulesets** live under **Policies → Code**. They target orgs (all, a list, a pattern or org properties), then repos, then branches.
- **Push rulesets** block pushes by file path, extension, path length or file size. They apply to private and internal repos and to the whole fork network.
- **Custom properties** are typed metadata on repos (text, single select, multi select, true/false). Rulesets target repos by them, and they appear as claims in Actions OIDC tokens.
- **Limits:** 75 rulesets per repo and 75 per org. Rule history goes back 180 days.

### Security posture and data protection
- **IP allow list:**
  - Set at Enterprise **Settings → Authentication security**, as CIDR ranges. Add your own IP before you enable it.
  - It covers web, API and Git access, including PATs, SSH keys, OAuth tokens and GitHub App tokens (including `GITHUB_TOKEN`), and it **applies to owners** too.
  - Enterprise entries are inherited by org allow lists.
  - "Enable IP allow list configuration for installed GitHub Apps" adds the apps' declared IPs automatically.
  - **EMU + OIDC (Entra ID)** can use the IdP **CAP** instead of GitHub's list.
- **SSH certificate authorities:** with "Require SSH Certificates" on, users can't use HTTPS or unsigned keys. Deploy keys, GitHub Apps, Actions and Codespaces are exempt.
- **Security configurations** bundle enablement settings (secret scanning, push protection, code scanning, Dependabot and so on).
  - Use the **GitHub-recommended** configuration or build **custom** ones at org or enterprise level.
  - Apply them to all repos or to unconfigured repos, and mark one as the **default for new repos**.
  - **Enforce** a configuration to stop repo owners from changing it.
- **Licensing:**
  - **GitHub Secret Protection** covers secret scanning, push protection, custom patterns, delegated bypass and dismissal, and AI-detected secrets.
  - **GitHub Code Security** covers CodeQL code scanning, Copilot Autofix, dependency review and custom auto-triage rules.
  - Both are billed per **unique active committer** (someone who pushed in the last 90 days) and need GitHub Team or Enterprise.
  - The dependency graph and Dependabot alerts are free on every plan.

### Audit logging and reporting
- **Retention:** 180 days, but **Git events only 7 days**. The UI shows 3 months by default; use `created:` to go further back.
- **Search** with qualifiers only: `action:`, `actor:`, `repo:`, `operation:`, `country:`, `created:`. Events are named `category.operation`, for example `repo.create`.
- **Export** as JSON or CSV. Git events are exported separately as compressed JSON.
- **Streaming** (enterprise owners) sends events to a SIEM or long-term storage.
  - Destinations: Splunk, Azure Event Hubs, Azure Blob Storage, Amazon S3, Google Cloud Storage, Datadog.
  - Delivery is at-least-once, and a paused stream is buffered for 7 days.
  - **API request events** are an opt-in setting.
- **Source IP disclosure** is **off by default**. When you enable it, IPs appear for new and existing events.
- **Audit log REST API** needs the `read:audit_log` scope and allows 1,750 queries per hour. The GraphQL API can't return Git events.

### Repository security features
| Feature | What it does | Needs |
|---|---|---|
| Dependency graph | Inventory of dependencies from manifests, lock files and the submission API; SBOM export | Free |
| Dependabot alerts | Alert when a dependency matches an advisory (default branch) | Free |
| Dependabot security updates | PR that bumps to the **minimum patched version** | Alerts + dependency graph |
| Dependabot version updates | Scheduled PRs configured in `.github/dependabot.yml` | Config file |
| Dependency review | Shows dependency changes and vulnerabilities in PRs; action can fail the PR | Public repo or Code Security |
| Secret scanning | Scans the full Git history and issues/PRs/discussions/wikis for secrets | Public free; private needs Secret Protection |
| Push protection | Blocks secrets at push time; bypass needs a reason | Secret Protection (private) |
| Code scanning (CodeQL) | Static analysis alerts on PRs and branches | Public free; private needs Code Security |

- **Code scanning setup:**
  - **Default setup** needs no workflow file. It runs on push and PR to the default or protected branches, plus a weekly schedule, and can be enabled at scale through security configurations.
  - **Advanced setup** uses your own workflow, or the CodeQL CLI or SARIF uploads from another CI system.
- **Push protection:**
  - Bypass reasons are *used in tests* and *false positive* (both create a closed alert) and *I'll fix it later* (creates an open alert).
  - With **delegated bypass**, a designated reviewer approves bypass requests, which expire after 7 days.
- **Validity checks** label detected secrets as active, inactive or unknown. **Custom patterns** can be defined per repo, org or enterprise; dry-run them before publishing.
- **Dependabot auto-triage rules** can auto-dismiss low-impact alerts, for example development-only npm dependencies.

### Security response plan
1. **Prepare:**
   - Add a `SECURITY.md` security policy.
   - Enable **private vulnerability reporting** on public repos.
   - Stream the audit log and enable IP disclosure.
2. **Triage:** use security overview and alert filters, and assign owners (security campaigns help with this at scale).
3. **Fix:**
   - Draft a **repository security advisory** and collaborate in a **temporary private fork**.
   - Request a **CVE**; GitHub is a CNA.
   - Publish the advisory, which lets Dependabot alert downstream users.
4. **Leaked secret:**
   - **Revoke it at the provider first.** Deleting the commit does not make it safe.
   - Rotate the secret and update the services that use it.
   - Check audit logs for misuse.
   - Optionally rewrite history.
   - Close the alert as *revoked*.
   - Enforce push protection.

### Personal access tokens
| | Fine-grained PAT | PAT (classic) |
|---|---|---|
| Scope | One resource owner (user or org), chosen repos | Everything the user can access |
| Permissions | Granular read/write per permission | Broad OAuth scopes (`repo`, `admin:org`…) |
| Org approval | Can be required; pending tokens read public resources only | Not available |
| SAML SSO | Authorized at creation | Must be authorized ("Configure SSO") |
| Prefix | `github_pat_` | `ghp_` |

- **Org policy:**
  - Allow or restrict each token type separately.
  - Require approval of fine-grained PATs (the default is "Require administrator approval").
  - Set a **maximum lifetime**. Non-compliant tokens are blocked, not revoked.
- **Enterprise policy** (Policies → Personal access tokens):
  - Restrict, allow, or "allow organizations to configure".
  - Require or disable approval.
  - Set a max lifetime, with an option to exempt administrators.
  - Orgs can't override it.

### Rate limits (REST, per hour)
| Caller | Primary limit |
|---|---|
| Unauthenticated | 60 |
| User (PAT, OAuth user token) | 5,000 |
| GitHub App installation | 5,000 minimum, scaling up to 12,500; **15,000** on GHEC |
| App or OAuth app owned/approved by a GHEC org, for a member | 15,000 |
| `GITHUB_TOKEN` | 1,000 per repo; 15,000 for GHEC resources |

- **Secondary limits** cap concurrency (100) and bursts, for example 80 content-creating requests per minute. Exceeding any limit returns **403 or 429**; watch the `x-ratelimit-*` headers.
- **GraphQL** counts points: 5,000 per hour per user, 10,000 for GHEC-owned apps and installations.

### GitHub Apps vs OAuth apps and approval
| | GitHub App | OAuth app |
|---|---|---|
| Permissions | Fine-grained, chosen repos at install | Scopes, all the user's repos |
| Acts as | Itself (installation) or on behalf of a user | Only on behalf of a user |
| Tokens | Installation token expires after **1 hour** | Long-lived (optional expiry) |
| Webhooks | Built-in, central | Per repo/org |
| User leaves | App keeps working | Access tied to the authorizing user |

- **OAuth app access restrictions** are **on by default for new orgs**. Members *request* apps and owners approve them under **Settings → Third-party Access**.
- **App access requests:** org owners choose who can request apps (members and outside collaborators, members only, or nobody).
- **GitHub Apps** aren't governed by the OAuth app policy.
  - Repo admins can install apps that don't request org-level or repository-administration permissions, and owners can turn that off.
  - Apps requesting org permissions need owner approval.
  - **GitHub App managers** manage app registrations but can't install apps.

## Exam traps
- **An enforced enterprise policy** can't be loosened by an org owner. "Let orgs decide" is the only way to delegate.
- **Ruleset "Evaluate" mode** reports violations without blocking. Use it to test before you go Active.
- **Rulesets have no priority order.** All matching rules apply and the strictest one wins.
- **The IP allow list also covers `GITHUB_TOKEN`.** GitHub-hosted runners then need static IPs or private networking (Domain 4).
- **Removing a leaked secret in a new commit doesn't fix anything.** Revoke and rotate it.
- **Dependabot alerts are free.** Dependency review and private-repo secret or code scanning need Code Security or Secret Protection.
- **Fine-grained PATs are tied to one owner.** A token that must reach repos in two orgs needs two tokens, or a GitHub App.
- **A GitHub App installation token lasts 1 hour.** Don't treat it as a long-lived credential.

## Try it
In a trial org (about 20 minutes):
1. Create a custom property `tier` (single select: `critical`, `standard`) and tag two repos.
2. Create an org **branch ruleset** in **Evaluate** mode targeting `tier = critical`. Require a PR with one approval and block force pushes. Push directly, then check Rule Insights.
3. Apply the **GitHub-recommended security configuration** to a public test repo, or to one covered by Secret Protection. Push a commit containing a sample credential in a supported provider format and watch **push protection** block it.
4. In Settings → Personal access tokens, require approval for fine-grained tokens. Request one from a second account and approve it.
5. Export the org audit log as CSV and find the ruleset and token-policy events you created.

**Docs:** [About rulesets](https://docs.github.com/en/enterprise-cloud@latest/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets) · [Managing custom properties](https://docs.github.com/en/enterprise-cloud@latest/organizations/managing-organization-settings/managing-custom-properties-for-repositories-in-your-organization) · [Push protection](https://docs.github.com/en/enterprise-cloud@latest/code-security/concepts/secret-security/push-protection) · [Setting a PAT policy for your organization](https://docs.github.com/en/enterprise-cloud@latest/organizations/managing-programmatic-access-to-your-organization/setting-a-personal-access-token-policy-for-your-organization)

## Self-check
- What happens to org settings when an enterprise owner enforces a repository-creation policy?
- Two rulesets target `main`: one requires 1 approval, the other requires 2. How many approvals are needed?
- Which audit log events are kept for only 7 days, and how do you keep them longer?
- A developer bypasses push protection with "I'll fix it later". What alert state results?
- Which Dependabot feature opens a PR to the minimum patched version, and which one uses `dependabot.yml`?
- Give two reasons to prefer a GitHub App over a PAT for an org-wide automation.
- What is the REST limit for a GitHub App installed on a GHEC organization?
