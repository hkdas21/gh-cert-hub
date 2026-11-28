## What this domain tests
The day-to-day running of an enterprise: knowing what you fix yourself and what goes to GitHub Support, collecting diagnostics on GitHub Enterprise Server (GHES), setting team standards for branching, reviews, workflows and releases, picking a deployment model, and explaining how licenses are counted and billed.

## Key concepts

### Admin vs GitHub Support
- **Support entitlement:** enterprise owners and billing managers can open tickets automatically. Owners can grant support entitlements to members of their organizations.
- **Check GitHub Status first.** An active incident explains many "everything is slow" tickets.
- **Support tiers:** Enterprise Support is included with GHEC and GHES. **Premium Support** can be purchased. It adds 24/7 written and callback support, an SLA on initial response, escalation and incident management, and health checks. **Premium Plus** also adds upgrade assistance and technical advisory hours.
- **Usually outside Support's scope:**
  - your SAML/IdP configuration
  - third-party CI or tools (Jenkins, Jira)
  - Azure DevOps
  - writing scripts or new CodeQL queries
  - cloud networking (VNets, firewalls, proxies)
  - Kubernetes setup
  - preview features
  - interpreting metered-usage or Copilot spending trends
- **Pricing, renewals and quotes** go to GitHub Sales, not Support.
- **Discontinued GHES releases aren't supported.** Upgrade first.
- **Private repo access:** if Support needs to see a private repo, the owner has **20 days** to accept the request. Access then lasts **5 days**, with unlocks of up to 2 hours at a time, and every action is audit-logged.
- **Security incidents** (credential exposure, account compromise) are handled in writing through tickets only.

| Usually the admin's job | Usually a Support ticket |
|---|---|
| Roles, team membership, base permissions | Platform errors or outages not explained by GitHub Status |
| Policies, rulesets, Actions settings | GHES appliance faults (attach a support bundle) |
| IdP/SAML/SCIM configuration on the IdP side | Resetting the EMU setup user (`SHORTCODE_admin`) password |
| Runner networking, proxies, ARC on Kubernetes | Bugs in GA features you can reproduce |

### Support bundles and diagnostics (GHES)
| Data | Contents | How to create |
|---|---|---|
| Diagnostic file | Plaintext: license, version, network, auth method, counts | Management Console → **Support → Download diagnostics info**, or `ghe-diagnostics` |
| Support bundle | Diagnostics plus sanitized logs from the last **2 days** | Management Console → **Download support bundle**, or `ghe-support-bundle -o` |
| Extended support bundle | Logs from the last **8 days** | **SSH only:** `ghe-support-bundle -o -x` |

```shell
ssh -p 122 admin@HOSTNAME -- 'ghe-diagnostics' > diagnostics.txt
ssh -p 122 admin@HOSTNAME -- 'ghe-support-bundle -o' > support-bundle.tgz
ssh -p 122 admin@HOSTNAME -- 'ghe-support-bundle -u'   # upload directly
```
- **Clusters and geo-replication** use `ghe-cluster-support-bundle`.
- **Sanitization:** tokens, keys and secrets are stripped from the bundled logs.
- **Uploading a bundle:** use the ticket link, `support.github.com/uploads`, or the GHEC enterprise account under **Settings → License → Upload a support bundle**.
- **GHES-only customers** should still create a GHEC enterprise account. It makes contacting Support and sharing bundles easier.

### Standards for workflows, branching, reviews and releases
- **Branching:** protect default and release branches with **rulesets**, which beat classic branch protection because they layer, have statuses and are visible to readers.
  - Typical rules: require a pull request and approvals, require status checks, block force pushes.
  - Use org or enterprise rulesets so every repository follows the same standard.
- **Reviews:** a `CODEOWNERS` file auto-requests reviewers.
  - GitHub looks for it in `.github/`, then the root, then `docs/`, and uses the first one it finds.
  - The **last matching pattern wins**.
  - Owners need **write** access. A team owner must be visible and have explicit write access.
  - With "Require review from Code Owners", **one** owner's approval is enough.
  - Protect the `CODEOWNERS` file itself by giving it an owner.
- **Workflows:** publish **workflow templates** from the org's `.github` repo, enforce mandatory CI with a ruleset's "Require workflows to pass before merging", and share **reusable workflows** (Domain 4).
- **Releases:** releases are built on Git tags and need write access to manage.
  - Use auto-generated release notes.
  - Publish a **security advisory** when a release fixes a vulnerability.
  - Limits: up to 1,000 assets per release, each under 2 GiB.

### Deployment scenarios
| Scenario | Hosting and identity | Fits when… |
|---|---|---|
| **GHEC + personal accounts** | GitHub.com. Users own accounts; optional SAML at org or enterprise level; SCIM only per org | Developers also contribute to open source, and IdP-driven lifecycle is too complex |
| **GHEC + EMU** | GitHub.com. IdP provisions managed users (SAML or OIDC + SCIM) | Central identity control, no public content, isolation from the public community |
| **GHEC with data residency + EMU** | Dedicated `SUBDOMAIN.ghe.com` in a chosen region (EU, Australia, US, Japan); EMU is **mandatory** | Data must stay in a region without self-hosting |
| **GHES** | Self-hosted virtual appliance (Hyper-V, OpenStack KVM, VMware ESXi, AWS, Azure, GCP); auth via built-in, CAS, LDAP or SAML | Strict network control or regulatory isolation; you run upgrades, backups and HA |

- **GHE.com differences:**
  - API calls go to `api.SUBDOMAIN.ghe.com`.
  - IP ranges and SSH fingerprints differ from GitHub.com.
  - There are no public repositories; use internal repositories for innersource.
  - Some Copilot features are not yet available.
- **Running GHES:**
  - You apply upgrade packages or hotpatches yourself.
  - Back up with **Backup Utilities**.
  - Add a passive replica for failover, or active replicas for performance.
  - **GitHub Connect** links GHES to GHEC for license sync and access to Actions from GitHub.com.

### Licensing and billing models
- **Unique-user licensing:** the GitHub Enterprise plan covers **both GHEC and GHES**. A person uses one license however many orgs or GHES instances they use, but only if you **sync license usage**. GitHub matches users across environments by email address.
- **Two billing models:**
  - **Usage-based (metered):** billed monthly for licenses actually used. This is the default for trials created on or after 1 August 2024.
    - GHES licenses are self-generated, cover the consumed Cloud licenses at the time you generate them, and are valid for 12 months.
    - GHES 3.13+ with GitHub Connect is required.
  - **Volume / subscription:** a fixed number of licenses through Sales, invoiced. It continues until the agreement ends, and you can switch to metered at renewal.
- **What a GHEC bill contains:**
  - licenses
  - metered usage above the plan allowances (Actions, Codespaces, Packages)
  - add-ons such as Copilot, GitHub Secret Protection and GitHub Code Security
- **Payment:** card or PayPal, a connected **Azure subscription**, or invoice.
- **Metered billing cycle:** 00:00 UTC on the 1st to the end of the last day of the month.
  - Adding users mid-cycle is prorated.
  - **Removing a user doesn't reduce the current bill.**

| Consumes a GHEC license | Does not consume a license |
|---|---|
| Org members and owners | Billing managers (enterprise or org) |
| Enterprise owners who belong to at least one org | Enterprise owners in no org |
| Outside collaborators on private/internal repos (not forks) | Outside collaborators on public repos |
| Dormant users who are still org members | Suspended managed users; EMU setup user |
| Pending invitations (only without usage-based billing or EMU) | Unaffiliated users; guest collaborators with no org or repo access |

### Monitoring license usage
- **Licensing page:** Enterprise → **Billing and licensing → Licensing** shows User, GitHub Enterprise, and Secret Protection/Code Security licenses, with a CSV download.
- **People page:** **Enterprise → People** groups members by role, license type and deployment (cloud, server, both). Its "Total consumed" figure can be higher than the Cloud-only count used to generate a GHES license, so don't use it for that.
- **Free up licenses** by removing **dormant users** (Domain 5) and outside collaborators who no longer need access.

## Exam traps
- **"Configure our SAML app in Okta"** is the admin's or IdP owner's job. It's out of scope for GitHub Support.
- **Extended support bundles** need SSH (`-x`). The Management Console only makes the standard 2-day bundle.
- **Data residency always means EMU.** Personal accounts and public repositories aren't available on GHE.com.
- **A GitHub Enterprise license already includes GHES rights.** Without license sync, though, the same person can be counted twice.
- **Billing managers never consume a license.** Enterprise owners only do when they belong to an organization.
- **Pricing and renewal questions** go to Sales. Usage-trend analysis isn't a Support deliverable.

## Try it
1. Sort these into *admin* or *Support*:
   - a SAML assertion attribute error in Entra ID
   - a GHES 500 error after an upgrade
   - "why did our Actions spend spike?"
   - a lost EMU setup-user password
   - a self-hosted runner behind a proxy
   - a reproducible bug in a GA feature
2. In a GHEC trial, open **Billing and licensing → Licensing**, download the CSV, and compare it with the counts on **People**.
3. In a test repo, add `.github/CODEOWNERS` with `* @org/maintainers`. Create a branch ruleset that requires a pull request with code-owner review. Open a PR and check who is auto-requested.
4. If you have a GHES lab, run `ghe-diagnostics`, then `ghe-support-bundle -o`, and list the log folders inside the bundle.

**Docs:** [About GitHub Support](https://docs.github.com/en/enterprise-cloud@latest/support/learning-about-github-support/about-github-support) · [Providing data to GitHub Support](https://docs.github.com/en/enterprise-server@latest/support/contacting-github-support/providing-data-to-github-support) · [About code owners](https://docs.github.com/en/enterprise-cloud@latest/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners) · [Gathering insights on your spending](https://docs.github.com/en/enterprise-cloud@latest/billing/tutorials/gather-insights)

## Self-check
- Who can open support tickets for an enterprise without being granted an entitlement?
- What is the difference between a support bundle and an extended support bundle, and how do you create each one?
- A regulator requires code to be stored in the EU, but the company doesn't want to run servers. Which deployment do you recommend, and what does it require for identity?
- How does GitHub avoid charging twice for a developer who uses both GHEC and GHES?
- You remove 50 users on the 10th of the month under metered billing. When does the bill go down?
- List three people who appear in your enterprise but don't consume a license.
