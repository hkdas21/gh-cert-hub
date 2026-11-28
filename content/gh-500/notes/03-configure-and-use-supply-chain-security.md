## What this domain tests
Supply chain security (formerly "Dependabot/Dependency Review"): building and reading the dependency graph, exporting SBOMs, prioritizing Dependabot alerts (severity, EPSS, scope, reachability), remediating through pull requests, auto-triage rules, dependency review as a pre-merge gate, advanced `dependabot.yml` rules, and the permissions, webhooks and APIs around them.

## Key concepts

### Understand and manage dependency and supply chain risks
| Tool | What it does | Cost |
|---|---|---|
| Dependency graph | Inventory of dependencies parsed from manifests/lock files, plus anything sent through the **dependency submission API** | Free (not enabled by default) |
| GitHub Advisory Database | Curated vulnerability and malware advisories (OSV format, GHSA IDs) | Free |
| Dependabot alerts / malware alerts | Match the graph against GitHub-reviewed advisories | Free |
| Dependabot security updates | PRs that bump a vulnerable dependency to the minimum patched version | Free |
| Dependabot version updates | PRs that keep dependencies current (configured by `dependabot.yml`) | Free |
| Dependency review | Shows dependency changes and vulnerabilities in a PR | Free on public repos, **Code Security** on private |
| Custom auto-triage rules | Your own rules to dismiss/snooze or open PRs for alerts | **Code Security** (presets are free) |

**Dependency graph** (repository **Insights → Dependency graph**)
- For each dependency: version, license, the manifest that declared it, known vulnerabilities, and (where supported) the transitive path ("Show paths"). Vulnerable packages sort to the top.
- **Dependents** and the "Used by" sidebar exist only for **public** repositories ("Used by" needs more than 100 dependent repositories).
- Repository administrators enable/disable it; dependency review becomes available once it is on.

**Advisory types:** *GitHub-reviewed* (validated, mapped to an ecosystem – these trigger Dependabot alerts), *unreviewed* (imported from NVD – **no** alerts), *malware* (no fixed version – remove the package).

**SBOM export**
- Format: **SPDX** (industry standard); contains versions, package identifiers, licenses, transitive paths and copyright info – **not** dependents.
- UI: Insights → Dependency graph → **Export SBOM**. Anyone with read access can export.
- REST: request generation → poll the returned `sbom_url` while it returns **202** → follow the **302** redirect to download. (The old synchronous export endpoint closes after November 13, 2026.)
- From Actions: SPDX Dependency Submission Action (Microsoft SBOM Tool) or Anchore SBOM Action (Syft) produce SPDX artifacts; the SBOM Dependency Submission Action uploads a **CycloneDX** SBOM to the dependency submission API.

### Detect, prioritize, and respond to supply chain alerts
**When Dependabot alerts** (default branch only): a new GitHub-reviewed advisory is added, or the dependency graph changes (for example a push that edits a lock file). Archived repositories are not scanned; GitHub Actions alerts need semver references, not SHA pins.

| | Dependabot **alerts** | Dependabot **security updates** | Dependabot **version updates** |
|---|---|---|---|
| Purpose | Tell you a dependency is vulnerable | PR to the **minimum patched** version | PR to the **latest** version, vulnerable or not |
| Turn on | Setting (repo admin / org owner) | Setting; needs dependency graph + alerts | Commit `.github/dependabot.yml` |
| Branch | Default branch | Always the default branch | Default, or `target-branch` |
| Open PR limit | – | Fixed at 10 | `open-pull-requests-limit` (default 5) |

**Prioritize with signals** (repository alert list defaults to **Most important**):

| Signal | Meaning |
|---|---|
| Severity | CVSS-based: low, medium/moderate, high, critical |
| **EPSS** | FIRST's probability (0–1) that the CVE is exploited in the next 30 days, plus a percentile |
| Scope | `runtime` vs `development` – production first |
| Relationship | Direct vs transitive – direct is usually easier to fix |
| Reachability (preview) | JS/TS only: can your code call the vulnerable function? Don't dismiss solely on "Unreachable" |
| Patch availability | Is a fixed version published? |

The organization **Dependabot** view in security overview adds metrics (alerts fixed by Dependabot vs. manually dismissed vs. auto-dismissed in the last 30 days, most vulnerable packages, per-repository table).

**Remediate through pull requests**
- Merge the security update PR (or click **Create Dependabot security update** on the alert); merging closes the alert.
- **Grouped security updates** put many fixes for one ecosystem in a single PR (never mixed with version updates or across ecosystems).
- Assign an alert to **Copilot** or another enabled agent to get a draft fix PR (assignment needs a Code Security license, even on public repos).
- Security campaigns (code scanning and secret scanning alerts) are covered in Domain 5.

**Auto-dismiss (auto-triage rules)**
- **GitHub presets:** *Dismiss low impact issues for development-scoped dependencies* (npm; on by default for public repos, opt-in for private) and *Dismiss package malware alerts* (off by default; can hide a truly malicious package).
- **Custom rules** (Code Security): filter on metadata such as severity, package name or CWE, then dismiss/snooze, reopen, or choose which alerts get Dependabot PRs.
- Rules run **before notifications** (less noise). Auto-dismissed alerts keep the `auto_dismissed` state, stay reportable, can be reopened, and reopen automatically if metadata changes (for example scope becomes production).
- Tip: if you want PRs only for some alerts, leave security updates **off** and use a custom rule – enabling security updates opens PRs for every patchable alert.

### Secure dependencies during development
**Dependency review** shows a rich diff on the PR's **Files changed** tab: added/removed/updated packages, release dates, how many projects use them and known vulnerabilities (including transitive changes in lock files). Enforce it with the **dependency review action**:

```yaml
name: Dependency review
on: [pull_request]
permissions:
  contents: read
jobs:
  dependency-review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/dependency-review-action@v4
        with:
          fail-on-severity: moderate          # low | moderate | high | critical
          deny-licenses: LGPL-2.0, BSD-2-Clause # or allow-licenses (not both)
          fail-on-scopes: runtime             # development | runtime | unknown
          allow-ghsas: GHSA-abcd-1234-5679    # accepted risk
```
- By default the check **fails on any vulnerable package**; make it a required check, or require the workflow across the org with a **ruleset**.
- Options can also live in a file referenced with `config-file`.
- If you also submit dependencies at build time, run submission and review in the same workflow (or set `retry-on-snapshot-warnings`).

**Advanced update rules (`dependabot.yml`)**
```yaml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"        # daily | weekly | monthly | quarterly | semiannually | yearly | cron
    open-pull-requests-limit: 10
    groups:
      dev-tooling:
        dependency-type: "development"
        update-types: ["minor", "patch"]
      aws:
        patterns: ["@aws-sdk/*"]
        exclude-patterns: ["@aws-sdk/client-s3"]
      security-batch:
        applies-to: security-updates
        patterns: ["*"]
    ignore:
      - dependency-name: "express"
        update-types: ["version-update:semver-major"]
      - dependency-name: "lodash"
        versions: ["4.17.x"]
```
| Key | Remember |
|---|---|
| `groups` | First matching group wins; unmatched deps get individual PRs; `applies-to` defaults to `version-updates`; `group-by: dependency-name` groups across directories |
| `ignore` / `allow` | Matched by both → **ignored**; `update-types` here use `version-update:semver-*` |
| `target-branch` | Version updates only – options then no longer apply to security updates |
| `cooldown` | Default 3-day wait before a new release is proposed (version updates only) |
| `versioning-strategy` | `auto`, `increase`, `increase-if-necessary`, `lockfile-only`, `widen` |
| `open-pull-requests-limit: 0` | Temporarily disables version updates |

### Configure policies, permissions, and integrations
| Action | Who |
|---|---|
| Enable Dependabot alerts | Repository admins, org owners (enterprise policy can restrict repo admins) |
| View/dismiss alerts | Repo admins, org owners, users with write/maintain, plus people/teams granted access |
| Assign alerts | Write access or higher |
| Custom auto-triage rules | Repository settings, needs Code Security |

- **Workflow management:** Dependabot PRs can trigger Actions workflows; Dependabot signs its commits; it pauses updates when maintainers stop interacting with its PRs.
- **Notifications:** users with write/maintain/admin who watch the repo (security alerts or all activity); no flood of notifications for pre-existing vulnerabilities on first enablement; weekly digest available.
- **Webhooks:** `dependabot_alert` (including `assignees_changed`), `repository_advisory`, `security_advisory`.
- **REST:** Dependabot alerts for repo/org/enterprise with filters such as `scope`, `epss_percentage`, `has=patch` and states `open`, `fixed`, `dismissed`, `auto_dismissed`.
- **GitHub Enterprise Server:** enable **GitHub Connect** and the dependency graph first; reviewed advisories sync **hourly**; Dependabot updates need GitHub Actions with **self-hosted runners**.

## Exam traps
- Security updates require **both** the dependency graph and Dependabot alerts; version updates only need a `dependabot.yml`.
- Alerts cover the whole dependency graph, but security update PRs are only raised for dependencies declared in a manifest or lock file.
- Unreviewed advisories never create Dependabot alerts.
- `dependabot.yml` settings don't change *alerts*; they do shape security-update PRs unless `target-branch` is used.
- `update-types` syntax differs: `major/minor/patch` in `groups`, `version-update:semver-*` in `allow`/`ignore`.
- The dependency review action accepts `allow-licenses` **or** `deny-licenses`, not both.
- An SBOM lists what you depend on, not who depends on you.
- Reachability "Unreachable" lowers priority but is not a dismissal reason on its own.

## Try it
Harden a Node.js sample repo (20 minutes):

1. Copy the **GitHub Skills "Secure your repository's supply chain"** exercise and follow it to view the dependency graph and Dependabot alerts.
2. Enable Dependabot security updates and merge one PR; confirm the alert closes as fixed.
3. Add the `dependabot.yml` above (adjust names), wait for the weekly run or trigger "Check for updates", and observe grouped PRs.
4. Add the dependency review workflow, open a PR that adds an old vulnerable package, and watch the check fail.
5. Export the SBOM from **Insights → Dependency graph** and look for `purl` entries and licenses.

**Docs:** [Dependency graph](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-graph) · [Dependabot options reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference) · [Configuring the dependency review action](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/manage-your-dependency-security/configure-dependency-review-action) · [Exporting an SBOM](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/establish-provenance-and-integrity/export-dependencies-as-sbom)

## Self-check
- What two events cause Dependabot to raise a new alert?
- What does an EPSS score of 0.9 at the 95th percentile tell you?
- You want PRs only for critical runtime alerts. Which feature combination do you use?
- What happens when a dependency matches both an `allow` and an `ignore` rule?
- Which dependency review option blocks a PR that adds a GPL-licensed package?
- How do you get an SBOM through the REST API now that the synchronous endpoint is closing?
- What must an enterprise owner set up before Dependabot alerts work on GitHub Enterprise Server?
