## What this domain tests
Administering the security products across an enterprise: where each feature is enabled (enterprise, organization, repository), how GitHub Enterprise Cloud and GitHub Enterprise Server differ, building and enforcing **security configurations**, enterprise policies and rulesets, roles and alert permissions, rolling out CodeQL at scale, and automating it all with the REST API and webhooks.

## Key concepts

### Roll out and manage security features at scale
| Level | Where | What you manage |
|---|---|---|
| Enterprise | Enterprise **Policies → Advanced Security**; enterprise **Settings → Advanced Security** | Product availability per org, repo-admin permissions, AI/Autofix policies, enterprise security configurations, enterprise custom patterns, enterprise security overview |
| Organization | **Settings → Advanced Security → Configurations / Global settings** | Security configurations, global settings (org-wide analysis options, custom patterns), security managers, security overview, campaigns |
| Repository | **Settings → Advanced Security** | Individual feature toggles (when not enforced/blocked), `dependabot.yml`, CodeQL workflows, `secret_scanning.yml` |

- **Buying:** GitHub Secret Protection and GitHub Code Security are bought by GitHub Team or GitHub Enterprise customers and billed **per active committer**. Applying a configuration shows the license impact first; when an API attach lacks licenses, only the free features are enabled.
- Typical rollout: pilot a few representative repos → apply the **GitHub recommended** or a custom configuration to everything → tune (custom patterns, query suites) → enforce.

**GitHub Enterprise Cloud vs. GitHub Enterprise Server (things the exam likes)**

| Topic | GHEC (GitHub.com) | GHES |
|---|---|---|
| Secret scanning alert types | User, push protection, **partner** | User and push protection (no partner alerts) |
| Push protection for users | Yes (GitHub.com account setting) | Not applicable |
| Dependabot alerts | Built in | Enterprise owner enables **GitHub Connect** + dependency graph; reviewed advisories sync **hourly** |
| Dependabot updates | Available for all repositories | Need GitHub Actions with **self-hosted runners** |
| SBOM / dependency graph | Includes license data | License information isn't retrieved |
| CodeQL packs from your own instance | – | Configure the `registries` input of the CodeQL `init` action |

### Configure security features and defaults
**Security configuration** = a named set of enablement settings applied to repositories. **Global settings** = organization-level options inherited by every repository (for example custom patterns or grouped security updates).

| Configuration section | Typical settings |
|---|---|
| Secret Protection | Validity checks, extended metadata, generic patterns, AI-detected secrets, push protection, bypass privileges, prevent direct alert dismissals |
| Code Security | Default setup (or "Enabled with advanced setup allowed"), runner type/labels, prevent direct alert dismissals |
| Dependency scanning | Dependency graph, automatic dependency submission, Dependabot alerts, security updates |
| Other | Private vulnerability reporting; **Enforce**; use as default for new repositories |

**Inheritance and enforcement rules**
- A configuration set as **default** is applied automatically only to **newly created** repositories; repositories **transferred** into the org need it applied manually.
- Configurations are also applied to **archived** repositories (secret scanning still runs there).
- **Enforced:** repository owners can't change features the configuration enables or disables; features left *not set* aren't enforced.
- **Unenforced:** repo admins can override a setting, which changes the repo's configuration status.
- **Enterprise configurations** can be applied across organizations; an enterprise default only applies to orgs that have no default of their own; enforcement values include `enforced`, `unenforced` and `enterprise_enforced`.
- **"Enabled with advanced setup allowed"** enables CodeQL default setup only where a CodeQL workflow isn't already running – safe to apply everywhere.
- Delegated bypass configured at org/enterprise level disables the repository-level bypass setting.

### Define governance, access, and Code Security workflows
**Enterprise policies (Policies → Advanced Security)**

| Policy | Key behavior |
|---|---|
| Availability of Secret Protection / Code Security per organization | Disallowing stops repo admins enabling it on *more* repos; already-enabled repos keep it |
| Repo admins can enable/disable each product | Only limits **repo admins** – org owners and security managers can always enable |
| Repo admins can manage Dependabot alerts | Same pattern |
| AI detection in secret scanning, Copilot Autofix, AI Scan (not allowed by default) | Control AI-powered features |
| Secret scanning of GitHub Actions workflow logs | Off by default |

- Code scanning can't run if **GitHub Actions** isn't available to the organization, even when the product is allowed.
- **Rulesets** add merge-time enforcement: code scanning merge protection (repository level, or organization level on Enterprise plans), a required dependency review workflow, and resolved secret scanning alerts.

**Exceptions and boundaries**

| Mechanism | Boundary it relaxes |
|---|---|
| Push protection bypass list / exemptions | Who can push a detected secret / who is never scanned at push |
| Delegated alert dismissal reviewers | Who can close alerts directly |
| Unenforced configuration | Lets repo admins diverge |
| Per-organization policy "allow for selected organizations" | Which orgs may use a product |

**Roles**

| Role | Security scope |
|---|---|
| Enterprise owner | Policies, enterprise configurations; sees enterprise security overview for orgs where they're owner/security manager |
| Organization owner | Assigns the **security manager** role (to members or teams), all org security settings |
| Security manager | Read on all repos, write on all security alerts, configure security features at org and repo level, full security overview |
| Custom organization role | Narrow or broader security duties (e.g. only secret scanning results and bypass requests, or security + audit log) |
| Repository admin | Enable features on the repo (unless restricted), grant access to Dependabot alerts |
| Write | Fix alerts; dismiss code scanning alerts and bypass push protection unless delegation is enabled |

### Manage CodeQL and security automation
- **Default setup at scale:** apply a configuration with default setup to all or filtered repositories. Eligible repos have no advanced setup, GitHub Actions enabled, and are public or have Code Security.
- **Customize without workflows:** model packs and a query suite recommendation in organization settings; require the `github-codeql-config-file` **repository property** with a default value to merge one custom config into every default setup; give default setup access to private registries.
- **Approved custom workflows:** for repos needing advanced setup, roll out a standard CodeQL workflow (GitHub documents a scripted approach) and share settings via a remote config file (`remote=org/repo@ref:path`) or an Actions variable.

**APIs and automation**

| Need | Interface |
|---|---|
| Create/list/update configurations | `GET/POST /orgs/{org}/code-security/configurations` (enterprise: `/enterprises/{enterprise}/…`) |
| Apply to repos | `POST …/configurations/{id}/attach` (`scope`, e.g. `all`, `all_without_configurations`) |
| Default for new repos | `PUT …/configurations/{id}/defaults` with `default_for_new_repos`: `all`, `none`, `private_and_internal`, `public` |
| Alerts at scale | REST endpoints for code scanning, secret scanning and Dependabot alerts at repo/org/enterprise level |
| Campaigns | REST endpoints for security campaigns |
| React to events | Webhooks `code_scanning_alert`, `secret_scanning_alert`, `dependabot_alert`, `repository_advisory`, `security_advisory` |

```bash
# Create an enforced org configuration, attach it everywhere, make it the default for private repos
curl -L -X POST -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" \
  https://api.github.com/orgs/ORG/code-security/configurations \
  -d '{"name":"baseline","description":"Org baseline","secret_scanning":"enabled","secret_scanning_push_protection":"enabled","dependabot_alerts":"enabled","code_scanning_default_setup":"enabled","enforcement":"enforced"}'
curl -L -X POST -H "Authorization: Bearer $TOKEN" https://api.github.com/orgs/ORG/code-security/configurations/ID/attach -d '{"scope":"all"}'
curl -L -X PUT  -H "Authorization: Bearer $TOKEN" https://api.github.com/orgs/ORG/code-security/configurations/ID/defaults -d '{"default_for_new_repos":"private_and_internal"}'
```

## Exam traps
- Default configurations don't touch existing or **transferred** repositories – apply them explicitly.
- Enforcement only locks features the configuration actually sets.
- Enterprise "disallow" policies don't switch off features already enabled, and never restrict org owners or security managers.
- The security manager role is granted by **organization owners** at organization level, to a team or a member.
- GHES Dependabot alerts depend on GitHub Connect; Dependabot updates on GHES depend on self-hosted Actions runners.
- Product allowed but Actions disabled for the org → no code scanning.
- Global settings ≠ security configuration: global settings apply org-wide; configurations are per-repository enablement bundles.

## Try it
Roll out a baseline in a test organization (15–20 minutes):

1. Assign a teammate (or a team) the **security manager** role.
2. Create a custom security configuration "baseline": dependency graph, Dependabot alerts, secret scanning + push protection, CodeQL default setup *with advanced setup allowed*.
3. Apply it to **all repositories without configurations**, mark it **Enforce**, and set it as default for new private/internal repositories.
4. Create a new repo and a transferred repo; check which one picked up the configuration.
5. Call `GET /orgs/ORG/code-security/configurations` with the API and find your configuration's `enforcement` value.

**Docs:** [Creating a custom security configuration](https://docs.github.com/en/code-security/how-tos/secure-at-scale/configure-organization-security/establish-complete-coverage/create-custom-configuration) · [Applying a custom security configuration](https://docs.github.com/en/code-security/how-tos/secure-at-scale/configure-organization-security/establish-complete-coverage/apply-custom-configuration) · [REST API: Configurations](https://docs.github.com/en/rest/code-security/configurations) · [Managing security managers](https://docs.github.com/en/organizations/managing-peoples-access-to-your-organization-with-roles/managing-security-managers-in-your-organization)

## Self-check
- What is the difference between a security configuration and global settings?
- A repository was transferred into your org. Does the default configuration apply automatically?
- What exactly does "Enforce" prevent repository owners from doing?
- Which enterprise policy behavior surprises people about already-enabled repositories?
- What two prerequisites does Dependabot have on GitHub Enterprise Server?
- Which REST call makes a configuration the default for new public repositories?
- When is "Enabled with advanced setup allowed" the right default setup choice?
