## What this domain tests
Turning on GitHub Secret Protection (formerly secret scanning) at repository, organization and enterprise level; how push protection stops leaks at the source; validity checks; the alert lifecycle and correct remediation; and governance features – delegated bypass, alert recipients, exclusions and custom patterns.

## Key concepts

### Enable and configure Secret Protection
- **Repository:** Settings → **Advanced Security** → Secret Protection (then push protection).
- **Organization / enterprise:** create or edit a **security configuration** and apply it to repositories (preferred at scale).
- Secret scanning covers the **entire Git history on all branches**, plus issue and PR titles/descriptions/comments, discussions, wikis and secret gists. GitHub rescans when new secret types are added.

| Setting (in a configuration) | What it adds | Notes |
|---|---|---|
| Secret Protection | Secret scanning user alerts | Paid for private/internal repos |
| Push protection | Blocks pushes containing supported secrets | Bypass creates an alert |
| Validity checks | Asks the issuer whether a secret is still active | Shows active / inactive / unknown |
| Extended metadata | Extra context such as the secret's owner | Requires validity checks |
| Generic patterns | Private keys, connection strings, generic API keys | Alerts go to the **generic** list |
| AI-detected secrets | Unstructured secrets such as passwords | Generic list; push protection for these is in preview |
| Bypass privileges | Delegated bypass for push protection | See below |
| Prevent direct alert dismissals | Delegated alert dismissal | Dismissal becomes a request |

**Availability by repository type**

| Repository | Secret scanning |
|---|---|
| Public on GitHub.com | Runs automatically, free |
| Organization-owned private/internal | Needs GitHub Secret Protection (GitHub Team or Enterprise Cloud) |
| User-owned | Only with Enterprise Managed Users on GitHub Enterprise Cloud |
| GitHub Enterprise Server | When the enterprise has Secret Protection; alert types are user + push protection (no partner alerts) |

- **Partner program:** a leaked partner token found in public code (or a public npm package) is reported straight to the provider, who may revoke it.
- **Public monitoring** (enterprise, preview) watches your members' activity in public repositories across GitHub.

### Prevent secret exposure
**Push protection** scans the push itself and rejects it with an explanation. The contributor removes the secret and pushes again; a secret buried in an earlier local commit must be removed from the branch history first.

- Blocks: partner patterns that support push protection, generic patterns (if enabled and included in the push protection pattern configuration), custom patterns where you turned it on, and AI-detected secrets (preview).
- Surfaces: command line pushes, commits in the web UI, file uploads, REST API requests and GitHub MCP server interactions (public repos).

| | Push protection for **repositories** | Push protection for **users** |
|---|---|---|
| Scope | Protected repositories | Your account, pushes to public repos |
| Requires | Secret Protection | Nothing (GitHub.com only) |
| Default | Off; enabled by repo admin, org owner, security manager or enterprise owner | On; you can disable it |
| Bypass creates alert? | Yes | No (unless the repo also has push protection) |

**Bypass reasons and resulting alert**

| Reason chosen | Alert created |
|---|---|
| It's used in tests | Closed, resolved as "used in tests" |
| It's a false positive | Closed, resolved as "false positive" |
| I'll fix it later | **Open** alert |

A bypass also writes an **audit log** event and emails owners, security managers and watching repo admins.

**Validity checks and prioritized alerting**

- GitHub periodically tests supported detected secrets against the issuer's API (least-intrusive endpoints) and shows **Active / Inactive / Unknown**; most secrets also support an on-demand check.
- Fix **active** secrets first.
- Alerts are split into a **default** list (provider patterns + custom patterns) and a **generic** list (generic patterns + AI-detected; higher false-positive rate, max 5,000 per repo, not in security overview summaries).
- Paired credentials (for example key ID + secret) only alert when **both parts** are in the same file; the same secret repeated in one file creates one alert.

### Manage and respond to Secret Protection alerts
```text
Detected (or bypassed) ──► Open ──► Closed as: Revoked | False positive | Used in tests | Won't fix
                                     (system: ignored by configuration, pattern edited/deleted)
                           ▲                           │
                           └────────── Reopen ◄────────┘
```
- Alerts are **not** closed automatically when you delete the token from the code – close them yourself.
- **Remediation order:** treat the secret as compromised → check validity → **revoke/rotate at the provider** → update dependent services → review the provider's logs → close as *Revoked* with a comment.
- Removing the secret from Git history is slow and usually unnecessary once it is revoked.
- For GitHub PATs found in private repos you can **Report leak** (preview) so GitHub revokes it like a public leak.
- A branch ruleset can require secret scanning alerts to be resolved; an open alert introduced by a PR then **blocks merging**.

**Implications of dismissing:** closing does not invalidate the credential; "Won't fix"/"False positive" should carry a comment for auditors; with **delegated alert dismissal**, users with write access must request dismissal and owners/security managers approve.

### Control access, policies, and customization
**Default bypass:** anyone with **write** access can bypass by giving a reason. **Delegated bypass** replaces that:

| Actor | Effect |
|---|---|
| Bypass list (roles, teams) | Can bypass themselves **and** review others' requests |
| Exempt actors | Push protection skipped entirely – meant for trusted automation (migration bots, service accounts) |
| Everyone else | Must submit a **bypass request**; it expires after **7 days** |
| Always allowed reviewers | Org owners, security managers, custom roles with "review and manage secret scanning bypass requests" |

- Secret teams can't be added to the bypass list; configuring delegated bypass at org/enterprise level disables the repository-level setting.

**Alert recipients**

| Scan | Who is notified |
|---|---|
| Incremental (new push) | Users with alert access per their watch settings (repo admins, security managers, custom roles, owners who administer the repo) – **commit author always** |
| Historical scan | Owners and security managers when the scan generates alerts; repo admins etc. per preferences – **not** commit authors |

To get emails: **Watch → Custom → Security alerts** (or All activity) and choose email delivery.

**Exclusions** – `.github/secret_scanning.yml`:
```yaml
paths-ignore:
  - "docs/**"          # sample keys in documentation
  - "test/fixtures/*.json"
```
Matching alerts are auto-closed as **"ignored by configuration"** and the paths are excluded from push protection. Only the first 1,000 entries are used; a file over 1 MB is ignored.

**Custom patterns** (repository, organization or enterprise):
- Regex uses the **Hyperscan** subset of PCRE.
- Fields: *Secret format*, optional *Before secret* (default `\A|[^0-9A-Za-z]`), *After secret* (default `\z|[^0-9A-Za-z]`), *Additional match requirements*.
- **Save and dry run** → review up to 1,000 sample matches (org: all repos or up to 10 selected) → **Publish** → optionally **Enable** push protection (only after publishing).
- Limits: 500 per organization/enterprise, 100 per repository. Enterprise-level patterns can only be edited/dry-run by their creator. AI can draft the regex.

## Exam traps
- Closing an alert ≠ revoking the secret. The first action is always rotate/revoke at the provider.
- "I'll fix it later" leaves an **open** alert; the other two bypass reasons create **closed** alerts.
- Exempt actors never see push protection; bypass-list actors still see the block but may bypass.
- `secret_scanning.yml` closes alerts as *ignored by configuration* – it is not a dismissal reason you pick.
- Push protection for custom patterns can't be enabled until the pattern is **published** (after a dry run).
- Partner alerts are not visible in your repository; user alerts are.
- Validity checks need Secret Protection; extended metadata needs validity checks.

## Try it
Protect a repository end to end (15–20 minutes):

1. Fork or generate the **GitHub Skills "Introduction to secret scanning"** exercise into a public repo.
2. Enable secret scanning and review the alerts; open one, check its validity state, and close it as **Revoked** with a comment.
3. Enable push protection, then try to commit a fake token in the web editor and observe the block; choose *It's used in tests* and confirm a **closed** alert appears.
4. Add `.github/secret_scanning.yml` with `paths-ignore: ["docs/**"]`, commit a test key under `docs/`, and confirm no new open alert.
5. (Org with Secret Protection) Create a custom pattern such as `ACME-[A-Z0-9]{12}`, run a dry run, publish, then enable push protection for it.

**Docs:** [Push protection](https://docs.github.com/en/code-security/concepts/secret-security/push-protection) · [Defining custom patterns](https://docs.github.com/en/code-security/how-tos/secure-your-secrets/customize-leak-detection/define-custom-patterns) · [Excluding folders and files from secret scanning](https://docs.github.com/en/enterprise-cloud@latest/code-security/how-tos/secure-your-secrets/customize-leak-detection/exclude-folders-and-files) · [Resolving alerts from secret scanning](https://docs.github.com/en/code-security/how-tos/manage-security-alerts/manage-secret-scanning-alerts/resolving-alerts)

## Self-check
- Which bypass reason leaves the alert open?
- What is the difference between a bypass-list member and an exempt actor?
- How long does a push protection bypass request stay valid?
- Which file excludes paths from secret scanning, and what status do matching alerts get?
- What must you do before you can enable push protection on a new custom pattern?
- Who is notified about a secret found in a historical scan? Is the commit author?
- Why do generic-pattern alerts live in a separate list?
