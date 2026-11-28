## What this domain tests
Running security as an operation, not a one-off scan: speaking the vocabulary (CVE, CWE, GHSA, CVSS, EPSS), choosing what to fix first, remediating at scale with campaigns and bulk actions, documenting decisions, tuning detection to your risk, sharing ownership across roles, and pushing controls left so fewer alerts are created at all.

## Key concepts

### Understand vulnerability context and remediation frameworks
| Term | What it identifies | Where you meet it on GitHub |
|---|---|---|
| **CVE** | One publicly disclosed vulnerability | Advisories, Dependabot alerts. GitHub is a CVE Numbering Authority (CNA) |
| **CWE** | A *class* of weakness (for example path traversal) | Code scanning rule tags such as `external/cwe/cwe-022`; auto-triage presets; filters |
| **GHSA ID** | Every advisory in the GitHub Advisory Database (`GHSA-xxxx-xxxx-xxxx`) | Advisory pages, `allow-ghsas` in dependency review |
| **CVSS** | Severity score (v3.1 and v4.0) → Low, Medium/Moderate, High, Critical | Advisory and Dependabot severity; code scanning *security severity* |
| **EPSS** | FIRST's probability of exploitation in the next 30 days (+ percentile) | Advisory Database, Dependabot filters and metrics |

- Code scanning **security severity** for a query = the 75th-percentile CVSS score of CVEs that share the query's CWE tags.
- GitHub Advisory Database: *GitHub-reviewed* (drives Dependabot alerts), *unreviewed* (from NVD, no alerts) and *malware* advisories; data published in OSV format.

**Repository security advisories** (public repositories): create a draft → collaborate privately in a **temporary private fork** → request a CVE (GitHub usually reviews within 72 hours; requesting does not publish) → publish. GitHub then reviews it for the Advisory Database and may send Dependabot alerts to affected repos. Add a **fixed version** before publishing, or users are alerted with nothing to upgrade to. **Private vulnerability reporting** lets researchers report to you privately.

**End-to-end remediation loop**

1. **Detect** – alert or new advisory.
2. **Triage** – confirm it's real, check severity, EPSS, scope, reachability or validity; assign an owner.
3. **Contain** – revoke a leaked secret; keep a vulnerable change from merging.
4. **Fix** – PR from Dependabot, Copilot Autofix, an assigned agent or a developer.
5. **Verify** – the next scan marks the alert fixed (secret alerts must be closed manually).
6. **Document** – dismissal reason + comment; audit log.
7. **Prevent recurrence** – custom pattern, query, ruleset or configuration change.

### Prioritize and manage security work at scale
**Encode severity rules instead of debating them per alert**

| Control | Example rule |
|---|---|
| Ruleset – code scanning merge protection | Block merge when CodeQL finds a *High or higher* security alert, or the required tool hasn't finished/isn't configured |
| Ruleset – secret scanning | Block merge while a PR-introduced secret alert is open |
| Ruleset – required workflow | Dependency review must pass before merge, org-wide |
| Dependency review action | `fail-on-severity: high`, `fail-on-scopes: runtime` |
| Dependabot auto-triage rule | Open PRs only for critical alerts; auto-dismiss low-impact dev-scope alerts |

**Security campaigns** (orgs with Secret Protection or Code Security)
- Group closely related alerts – often from a **template** or security overview filters – across many repos, with a **campaign manager/point of contact**.
- Code alerts come from the **default branch**; secret scanning campaigns are in public preview.
- Developers are notified and see the campaign alerts in their normal workflow; Copilot Autofix is triggered automatically for code alerts.
- Assign alerts to users with write access, or (agentic autofix enabled) up to 25 code alerts to Copilot in one draft PR.
- Campaigns can be created and managed through the **REST API**.

**Bulk alert management**
- Code scanning: filter (for example by CWE tag or rule) and dismiss all matching alerts at once.
- Dependabot: select multiple alerts to dismiss or reopen; auto-triage rules for ongoing automation.
- Security overview: filter by alert type, severity, repository and more, view risk and coverage, **export CSV**.

**Automated dismissal and documentation**

| Mechanism | Resulting state |
|---|---|
| Dependabot auto-triage (preset or custom) | `auto_dismissed`; reopens if metadata changes |
| `.github/secret_scanning.yml` `paths-ignore` | Secret alert closed as "ignored by configuration" |
| Push protection bypass "used in tests" / "false positive" | Closed secret alert with that resolution |
| Code scanning dismissal | Dismissed in all branches with reason and `dismissed_comment` |

Always add a comment – it is stored on the alert timeline and is available through the API and audit log for reporting.

### Customize and optimize security detection
| Lever | Product | Effect |
|---|---|---|
| Query suite `default` → `security-extended` → `security-and-quality` | Code Security | More coverage, more false positives |
| Query/model packs, `query-filters`, `threat-models: local` | Code Security | Add frameworks, drop noisy rules, widen taint sources |
| Org-recommended query suite for default setup | Code Security | Owners/security managers set the baseline |
| Custom patterns, generic patterns, AI-detected secrets | Secret Protection | Detect internal tokens, private keys, passwords |
| Validity checks, extended metadata | Secret Protection | Rank by "still active" and owner |
| Auto-triage rules, reachability, dependency review config | Supply chain | Reduce noise, enforce license/severity policy |

**Tailor to risk profile:** create separate **security configurations** – for example, a "high-risk" configuration (Code Security with *advanced setup allowed* so those teams can run manual-build `security-extended` workflows, push protection with delegated bypass, delegated alert dismissal, enforced) and a lighter baseline (default setup) for internal tools.

### Collaborate across roles and enforce governance
| Role | Security powers |
|---|---|
| Organization owner | Everything, including assigning the security manager role and approving requests |
| **Security manager** | Read all repos, write all security alerts, configure security features at org and repo level |
| Custom organization role | Fine-grained, e.g. review bypass requests or dismissal requests without being an owner |
| Repository admin | Enable features on the repo (unless policy blocks it), manage alert access |
| Write | Fix and (unless delegated dismissal is on) dismiss code scanning alerts; bypass push protection unless delegated bypass is on |

- **Delegated exceptions:** *delegated bypass* (who may push a detected secret) and *delegated alert dismissal* (who may close code scanning, secret scanning and Dependabot alerts directly). Reviewers get email; requesters are told the outcome.
- **Ownership:** assign alerts to people, teams or AI agents; webhooks fire on assignment changes; campaigns name a contact; code scanning alerts can be linked to issues.

### Shift left and strengthen preventive security
| Stage | Preventive control |
|---|---|
| Push | Push protection for repositories (and for users on public repos) |
| Pull request | Dependency review action, CodeQL PR checks, AI Scan, Copilot Autofix suggestions |
| Merge | Rulesets: code scanning merge protection, required dependency review, resolved secret alerts |
| Backlog | Version updates keep dependencies current so security updates apply cleanly |

Measure the effect in security overview: the *Overview* dashboard tracks **Prevention**, the *Code scanning on pull requests* view shows fixes before merge, and push protection metrics show what was blocked or bypassed.

## Exam traps
- CVE = one vulnerability, CWE = a weakness class, GHSA = GitHub's advisory ID; a GHSA may or may not have a CVE.
- EPSS is a likelihood, CVSS is an impact severity – high CVSS with tiny EPSS can be lower priority.
- Requesting a CVE doesn't publish the advisory; publishing without a fixed version still alerts users.
- Campaigns remediate existing alerts; rulesets and push protection prevent new ones.
- Delegated dismissal ≠ delegated bypass: one governs closing alerts, the other pushing secrets.
- The security manager role grants **read** on code but **write** on security alerts.

## Try it
Run a mini security program in an org with Code Security (20 minutes):

1. In security overview, filter code scanning alerts by one CWE and note the count per repository; export the CSV.
2. Create a **security campaign** for those alerts with yourself as contact and a short description.
3. Open one alert from the campaign, generate a Copilot Autofix and open the PR.
4. Add a branch **ruleset** with a code scanning rule (CodeQL, block on High or higher) and confirm a PR with a new high alert can't merge.
5. Turn on **delegated alert dismissal** in a configuration, try to dismiss as a write user, and approve the request as owner.

**Docs:** [About security campaigns](https://docs.github.com/en/code-security/concepts/security-at-scale/about-security-campaigns) · [Code scanning merge protection](https://docs.github.com/en/code-security/concepts/code-scanning/merge-protection) · [Delegated alert dismissal](https://docs.github.com/en/code-security/concepts/security-at-scale/delegated-alert-dismissal) · [GitHub Advisory Database](https://docs.github.com/en/code-security/concepts/vulnerability-reporting-and-management/github-advisory-database)

## Self-check
- What is the GHSA ID format, and which advisories trigger Dependabot alerts?
- How is the security severity of a CodeQL query calculated?
- Which three conditions can make a code scanning merge protection rule block a PR?
- Which alerts can a security campaign include today, and from which branch?
- Name two automated ways an alert can be closed without a human choosing a dismissal reason.
- Which role should a security engineer get to manage alerts org-wide without full owner rights?
- What should you add to a repository security advisory before publishing it?
