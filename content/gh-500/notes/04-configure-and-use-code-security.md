## What this domain tests
GitHub Code Security (formerly "code scanning with CodeQL"): choosing between CodeQL and third-party tools, SARIF ingestion, default vs. advanced setup, workflow triggers and language matrices, reading data-flow results, the alert lifecycle with Copilot Autofix, dismissal and severity, and customizing or troubleshooting analysis.

## Key concepts

### Understand code scanning approaches and tooling
| Option | How results reach GitHub | Pick it when… |
|---|---|---|
| CodeQL **default setup** | GitHub-managed, no workflow file | You want coverage fast with minimal maintenance |
| CodeQL **advanced setup** (Actions) | `github/codeql-action` workflow | You need custom builds, a matrix, schedules or extra queries |
| **CodeQL CLI** in external CI | `codeql github upload-results` | Your builds run in Jenkins, Azure Pipelines, etc. |
| Third-party SAST | SARIF upload (Action, REST API) | You already use another analyzer or need languages CodeQL lacks |
| **AI Scan** | Runs during PR review | Languages/frameworks not covered by CodeQL |

- CodeQL languages: C/C++, C#, Go, Java/Kotlin, JavaScript/TypeScript, Python, Ruby, Rust, Swift and GitHub Actions workflows.
- Alerts from every tool appear together on the **Security and quality** tab; third-party alerts may lack some CodeQL-only details (for example fix guidance or data-flow paths).

**SARIF essentials**
- Code scanning accepts a subset of **SARIF 2.1.0** (JSON). Fields such as `shortDescription`/`fullDescription` and `location` drive the alert display.
- Upload via the `upload-sarif` action, the code scanning REST API, or the CodeQL CLI. The CodeQL action uploads automatically.
- Default: **one SARIF per analysis**. A second upload for the same commit with the same tool and **category** replaces the first; two uploads with the same category in one workflow run fail.
- `category` maps to `runAutomationDetails.id`; with `codeql-action/analyze` it defaults to the workflow file, the action name and any matrix values.
- If `partialFingerprints` are missing, `upload-sarif` computes them to avoid duplicate alerts (needs the source in the repo).

```yaml
permissions:
  security-events: write   # required to upload
  contents: read
  actions: read            # private repos
steps:
  - uses: actions/checkout@v6
  - run: npx eslint . -f @microsoft/eslint-formatter-sarif -o results.sarif || true
  - uses: github/codeql-action/upload-sarif@v4
    with:
      sarif_file: results.sarif
      category: eslint
```

### Set up and configure Code Security
**Default setup** scans CodeQL-supported languages: when enabled; on pushes to the default or protected branches; on PRs to those branches (not from forks); weekly if a push/PR triggered a scan in the last 180 days; every 30 days for inactive repos if an org owner turned that on. You can edit languages, the query suite (*Default* or *Extended*), threat models (preview) and model packs, or merge a custom config via the `github-codeql-config-file` repository property. Self-hosted runners need the `code-scanning` label (or a custom label).

Eligibility (default and advanced): GitHub Actions enabled, and the repo is public or has Code Security.

**Advanced setup** – a typical `codeql.yml`:
```yaml
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  merge_group:             # needed if you use a merge queue
  schedule:
    - cron: '20 14 * * 1'  # weekly scan of the default branch
jobs:
  analyze:
    runs-on: ubuntu-latest
    permissions:
      security-events: write
      contents: read
    strategy:
      fail-fast: false
      matrix:
        include:
          - language: javascript-typescript
            build-mode: none
          - language: java-kotlin
            build-mode: autobuild
    steps:
      - uses: actions/checkout@v6
      - uses: github/codeql-action/init@v4
        with:
          languages: ${{ matrix.language }}
          build-mode: ${{ matrix.build-mode }}
          queries: security-extended
      - uses: github/codeql-action/analyze@v4
        with:
          category: "/language:${{ matrix.language }}"
```
- **Matrix** runs one analysis per language in parallel; without a `languages` input CodeQL detects languages and runs **sequentially**, and one failure fails all.
- **Build modes:** `none` (C/C++, C#, Java, Rust – used by default setup), `autobuild`, `manual` (your own build steps; most accurate). Java+Kotlin repos need a build because Kotlin can't be analyzed with `none`.
- `on.pull_request.paths-ignore` decides **whether the workflow runs**, not which files are analyzed – use `paths`/`paths-ignore` in the CodeQL config file for that.
- Workflow templates for third-party tools live under **Actions → New workflow → Security**.

**External CI with the CodeQL CLI**
```bash
codeql database create codeql-dbs --db-cluster --language=java,python --command=./build.sh --source-root=src
codeql database analyze codeql-dbs/java java-code-scanning.qls --format=sarif-latest --sarif-category=java --output=java.sarif
codeql github upload-results --repository=my-org/app --ref=refs/heads/main --commit=<sha> --sarif=java.sarif
```

### Analyze, triage, and remediate code scanning results
- **Alert anatomy:** tool and rule ID, location, **severity** (Error / Warning / Note), **security severity** (Critical / High / Medium / Low – CVSS-based), CWE tags, affected branches, linked fix PRs, and timeline.
- **Data-flow analysis:** "Show paths" walks from the **source** (untrusted input) to the **sink** (dangerous use); several paths to the same sink are grouped in one alert.
- **Labels** Generated / Test / Library / Documentation come from the file path; you can't set them manually.
- The alert page shows **default-branch** status; other branches appear under *Affected branches*.
- In a PR, an alert is shown only if **all** its lines are in the diff; results surface as the "Code scanning results" check.

**Lifecycle:** Open → *Fixed* (no longer found on the default branch) or *Dismissed* (false positive, won't fix, used in tests) → can be reopened. Dismissal applies to **all branches**, records the reason and optional comment (`dismissed_comment` in REST), and the same code won't re-alert. Bulk-dismiss by filtering (for example one CWE). With delegated alert dismissal, write users submit a request instead.

| | **Copilot Autofix** | **Agentic autofix** |
|---|---|---|
| What you get | One suggested change for one alert; you click **Generate fix** → **Create PR with fix** | Copilot investigates, fixes, validates and opens a **draft PR** |
| Scope | Backlog alerts on the default branch (CodeQL) | Assign up to 25 alerts from the backlog or a campaign |
| Enablement | On by default wherever CodeQL runs; admins can disable (enterprise → org → repo cascade) | Org owner/security manager must enable |
| Cost | No Copilot license, no AI credits | Consumes AI credits + Actions minutes |

### Optimize and automate Code Security operations
**Customize analysis**

| Need | How |
|---|---|
| More (lower precision) security queries | `queries: security-extended` (default setup: *Extended*) |
| Add maintainability/reliability queries | `security-and-quality` (advanced setup only) |
| Extra/custom queries | `packs:` (query packs) or `queries:` (`.ql`, directory, `.qls`); prefix with `+` to add to a config file's list |
| Remove noisy queries | Config file `query-filters: - exclude: id: js/…` |
| Only custom queries | `disable-default-queries: true` |
| Treat local input as tainted | `threat-models: local` (preview, Java/Kotlin and C#) |
| Unknown frameworks | CodeQL **model packs** |
| One config for many repos | `config-file: remote=org/repo@ref:path`, an Actions variable via `config:`, or the `github-codeql-config-file` property for default setup |

**Troubleshooting quick table**

| Symptom | Likely fix |
|---|---|
| Compiled language extracts nothing / autobuild fails | Switch to `build-mode: manual` and add build commands |
| Kotlin code ignored | `none` doesn't cover Kotlin – use autobuild/manual |
| Merge-queue PRs never scanned | Add the `merge_group` trigger |
| Upload error "Code Security … must be enabled" | Enable Code Security on the private repo |
| Duplicate or replaced results | Give each tool/slice a unique `category` |
| Self-hosted runner failures | Put Git on `PATH`, size the machine, clean custom `db-location` |
| Slow or costly Swift scans | macOS runners are used – limit the scope to the build step |
| Out-of-date alerts from an old config | Remove the stale configuration from the branch on the alert page |
| Need to hand a DB to Support | `codeql database bundle` |

Use the **tool status page** to see each configuration, its last scan and the percentage of files scanned.

## Exam traps
- The default setup UI only offers the *Default* and *Extended* suites; `security-and-quality` and custom `.qls` suites are documented for advanced setup.
- `upload-sarif` needs `security-events: write`; on private repos also `actions: read` and `contents: read`.
- A second SARIF with the same tool and category **replaces** earlier results – it doesn't merge.
- Workflow-level `paths-ignore` ≠ analysis exclusion.
- A dismissed alert is dismissed everywhere; a *fixed* alert is about the default branch.
- Copilot Autofix needs no Copilot license; agentic autofix needs explicit enablement and consumes AI credits.
- Severity (Error/Warning/Note) and security severity (Critical…Low) are different fields; merge protection rules key off them.

## Try it
CodeQL from zero to fix (20 minutes):

1. Copy the **GitHub Skills "Introduction to CodeQL"** exercise, enable CodeQL, and wait for the first analysis.
2. Open the SQL injection alert, click **Show paths**, and identify the source and the sink.
3. Click **Generate fix** (Copilot Autofix) or edit the code to use a parameterized query; open a PR and watch the alert close.
4. Switch to advanced setup, add a language matrix and `queries: security-extended` (or use the **Configure CodeQL language matrix** exercise).
5. Upload a SARIF file from another linter with `upload-sarif` and a distinct `category`; confirm both tools appear in the tool filter.

**Docs:** [About setup types for code scanning](https://docs.github.com/en/code-security/concepts/code-scanning/setup-types) · [Workflow configuration options](https://docs.github.com/en/code-security/reference/code-scanning/workflow-configuration-options) · [Uploading a SARIF file](https://docs.github.com/en/code-security/how-tos/find-and-fix-code-vulnerabilities/integrate-with-existing-tools/upload-sarif-file) · [About autofix for code scanning](https://docs.github.com/en/code-security/concepts/code-scanning/autofix-for-code-scanning)

## Self-check
- Name three reasons to move from default to advanced setup.
- Which build mode does default setup use for Java, and when does it fall back to autobuild?
- What happens if you upload two SARIF files with the same category for one commit?
- Which permission must a SARIF upload job have?
- What do the source and sink in a data-flow path represent?
- Which query suite adds maintainability queries, and which setup type supports it?
- How does Copilot Autofix differ from agentic autofix in cost and enablement?
