## What this domain tests
Whether you can write a workflow file from scratch: choose the right trigger, scope the `GITHUB_TOKEN`, arrange jobs and steps, and pass data between them. Expect YAML snippets in which you pick the missing key, predict which jobs run, or fix an expression. This is one of the two heaviest domains (20–25%).

## Key concepts

### Configure workflow triggers and events
Workflow files live in `.github/workflows/` and use the `.yml` or `.yaml` extension. `on:` takes one event, a list of events, or a map of events with filters.

| Need | Trigger | Remember |
|---|---|---|
| Code changes | `push`, `pull_request` | Filter with `branches`/`tags`/`paths`. By default, `pull_request` runs only for `opened`, `synchronize` and `reopened`. |
| Timed run | `schedule` (POSIX cron) | Times are UTC unless you set the optional `timezone`. Runs on the latest commit of the default branch; the minimum interval is 5 minutes. |
| Human click / CLI | `workflow_dispatch` | The **Run workflow** button only appears when the file is on the default branch. |
| Outside system | `repository_dispatch` | REST call with an `event_type` (≤ 100 chars) and an optional `client_payload` (≤ 10 top-level keys). |
| Called by another workflow | `workflow_call` | Makes the file a reusable workflow. |
| After another workflow | `workflow_run` | Can chain at most three levels of workflows. |

```yaml
on:
  push:
    branches: [main, 'releases/**']
    paths-ignore: ['docs/**']
  pull_request:
    types: [opened, synchronize]
  schedule:
    - cron: '30 5 * * 1-5'     # 05:30 UTC, Monday–Friday
  workflow_dispatch:
    inputs:
      environment:
        type: environment        # also: string, boolean, number, choice
        required: true
      log-level:
        type: choice
        options: [info, debug]
        default: info
```
- You can't use `branches` and `branches-ignore` (or `paths` and `paths-ignore`) on the same event. To mix include and exclude rules, use `branches` with `!` patterns. Pattern order matters.
- When you combine branch and path filters, both must match.
- `workflow_dispatch` allows at most 25 inputs. Read them through `inputs.*`, which keeps booleans as booleans; `github.event.inputs` turns them into strings.
- From the CLI: `gh workflow run deploy.yml -f log-level=debug --ref my-branch`.

**Permissions (scope):** `permissions:` at workflow level applies to every job, and a job-level block overrides it for that job. Any scope you don't list becomes `none`. Shorthands: `read-all`, `write-all`, `{}`. An OIDC token needs `id-token: write`.

**Reusable workflow interface (`workflow_call`):**
```yaml
# .github/workflows/deploy.yml (called)
on:
  workflow_call:
    inputs:
      target: { type: string, required: true }   # type: boolean | number | string
    secrets:
      cloud-token: { required: true }
    outputs:
      url:
        value: ${{ jobs.deploy.outputs.url }}
---
# caller
jobs:
  call:
    uses: octo-org/platform/.github/workflows/deploy.yml@v2
    with: { target: staging }
    secrets:
      cloud-token: ${{ secrets.CLOUD_TOKEN }}   # or: secrets: inherit
```

### Design and implement workflow structure
- Jobs run **in parallel** by default. `needs:` orders them. If a needed job fails or is skipped, its dependents are skipped unless their `if:` uses a status function such as `always()`.
- `if:` doesn't need `${{ }}`, except when the expression starts with `!` (which YAML reserves). A job-level `if` is evaluated **before** the matrix expands.
- Status functions: `success()` is applied by default; `failure()`, `cancelled()`, `always()`. To run a step whatever the result but not after a cancellation, prefer `!cancelled()`.
- `continue-on-error`, `timeout-minutes` (job default 360) and `defaults.run` (`shell`, `working-directory`) can be set per step or per job.
- **Environment variables:** a step-level `env` overrides job-level, which overrides workflow-level. Default `GITHUB_*` and `RUNNER_*` variables can't be overwritten.
- **Workflow commands:** `::error file=app.js,line=1::msg`, `::warning::`, `::notice::`, `::group::`/`::endgroup::` and `::add-mask::`. `::debug::` output only appears when `ACTIONS_STEP_DEBUG` is `true`.

**Service containers** (Linux runners only):
```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres
        env: { POSTGRES_PASSWORD: postgres }
        ports: ['5432:5432']        # needed because steps run on the host
        options: >-
          --health-cmd pg_isready --health-interval 10s
          --health-timeout 5s --health-retries 5
```
If the job runs on the runner host, reach the service at `localhost` plus the mapped port. If the job runs in a `container:`, use the service label (`postgres`) as the hostname; no port mapping is needed.

**Matrix:**
```yaml
strategy:
  fail-fast: false        # default true: one failure cancels the rest of the matrix
  max-parallel: 2
  matrix:
    os: [ubuntu-latest, windows-latest]
    node: [20, 22]
    exclude:
      - { os: windows-latest, node: 20 }
    include:
      - { os: ubuntu-latest, node: 24 }   # can't extend an original combo → added as a new one
```
- `exclude` is applied first, then `include`. Include entries extend combinations they match without overwriting original values; otherwise they add a new combination.
- One matrix can generate at most **256 jobs** per workflow run. Pair `continue-on-error: ${{ matrix.experimental }}` with `fail-fast` so known-flaky variants don't cancel the rest.
- **Runner image churn:** `-latest` labels move to new images. The Ubuntu 20.04 image was retired on 15 April 2025, and `windows-latest` moved to Windows Server 2025 in September 2025. Pin an explicit label such as `ubuntu-24.04` when you need stable tooling.

**YAML anchors and aliases** work only within the same file: `&name` defines a node and `*name` repeats it.
```yaml
jobs:
  test: &base
    runs-on: ubuntu-latest
    steps: [ { uses: actions/checkout@v6 }, { run: npm test } ]
  test-again: *base          # identical copy of the whole job
```
> **Note:** The docs show anchors and aliases only. Don't rely on the YAML merge key (`<<:`) to override part of an anchored mapping; use a composite action or a reusable workflow instead.

**Contexts and expressions:**

| Context | Holds | Typical use |
|---|---|---|
| `github` | Event, ref, sha, actor, repository | `github.ref == 'refs/heads/main'` |
| `env` / `vars` | Workflow env vars / configuration variables | `vars.REGION` |
| `secrets` | Secrets, including `GITHUB_TOKEN` | `secrets.NPM_TOKEN` |
| `inputs` | `workflow_dispatch` / `workflow_call` inputs | `inputs.target` |
| `matrix` / `strategy` | Current combination / `job-index`, `job-total` | `matrix.os` |
| `needs` | `result` and `outputs` of direct dependencies | `needs.build.outputs.tag` |
| `steps` | Step `outputs`, `outcome`, `conclusion` | `steps.test.outcome` |
| `job` / `runner` | Job status, service ports / OS, arch, temp | `runner.os` |

- Contexts are evaluated by GitHub **before** a job reaches a runner (for example in `if:` and `runs-on:`). Default environment variables such as `$GITHUB_REF` exist only **on** the runner.
- Availability is limited: `run-name` and workflow-level `concurrency` accept only `github`, `inputs` and `vars`, and a job-level `if` accepts `github`, `needs`, `vars` and `inputs`.
- Strings in expressions use single quotes. Comparisons ignore case and coerce types loosely.
- Functions: `contains`, `startsWith`, `endsWith`, `format`, `join`, `toJSON`, `fromJSON` (use it to build a dynamic matrix), `hashFiles`, `case`.
- **Preventing secret leaks:** secrets are redacted in logs only when they match exactly, so never store JSON blobs as secrets. Use `::add-mask::` for derived values, and don't print the whole `github` context. You can't reference secrets directly in `if:`; map them to `env` first.

**Editor tooling:** the GitHub Actions extension for VS Code provides syntax highlighting, schema and expression validation, code completion (including inputs and outputs of referenced actions and reusable workflows), and a view of runs and logs.

### Manage workflow execution and outputs

| | Cache (`actions/cache`, `setup-*` `cache:`) | Artifact (`upload-artifact`/`download-artifact`) |
|---|---|---|
| Purpose | Reuse dependencies between runs | Keep job outputs, or pass files between jobs |
| Lifetime | Evicted after 7 days without access; 10 GB per repository by default | 90 days by default (1–90 public, 1–400 private) |
| Key facts | `key` exact hit, then `restore-keys` prefix matches; a cache can't be updated in place | v4 artifacts are immutable, so each upload needs a unique name; `retention-days` can't exceed the configured maximum |

- **Step → job → workflow outputs:**
```yaml
jobs:
  build:
    runs-on: ubuntu-latest
    outputs:
      tag: ${{ steps.meta.outputs.tag }}
    steps:
      - id: meta
        run: echo "tag=v1.2.3" >> "$GITHUB_OUTPUT"
      - run: echo "BUILD_TIME=$(date +%T)" >> "$GITHUB_ENV"   # later steps in THIS job only
      - run: echo "### Built ${{ steps.meta.outputs.tag }} :rocket:" >> "$GITHUB_STEP_SUMMARY"
  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - run: echo "Deploying ${{ needs.build.outputs.tag }}"
```
- Outputs can be at most 1 MB per job and 50 MB per run. An output that may contain a secret is skipped.
- `GITHUB_ENV` and `GITHUB_PATH` affect only **later** steps of the same job. Use multiline values with the `NAME<<DELIM` syntax.
- `GITHUB_STEP_SUMMARY` takes Markdown, up to 1 MiB per step. Summaries are grouped per job on the run's summary page, and secrets are masked.
- **Retention via REST:** `PUT /repos/{owner}/{repo}/actions/permissions/artifact-and-log-retention` with `{"days": 30}` (an org-level endpoint also exists).
- **Status badge:** `https://github.com/OWNER/REPO/actions/workflows/ci.yml/badge.svg` (append `?branch=NAME` or `?event=push` to filter).
- **Environments:** `environment: production` (or `name:` and `url:`) applies its protection rules and exposes its secrets. Details are in chapter 5.
- **Concurrency:**
```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true     # also cancel the running one, not just the pending one
```
By default, a newer pending run replaces an older pending run in the same group. `queue: max` lets up to 100 runs wait instead, but you can't combine it with `cancel-in-progress: true`.

## Exam traps
- `workflow_dispatch`, `schedule` and `repository_dispatch` only fire when the workflow file is on the **default branch**.
- Pushes made with the `GITHUB_TOKEN` don't start new workflow runs; only `workflow_dispatch` and `repository_dispatch` are exempt. Pull requests opened with it create runs that need approval.
- Setting just one scope in `permissions:` silently sets every other scope to `none`.
- `github.event.inputs.flag == true` fails because the value is the string `'true'`. Use `inputs.flag`.
- `GITHUB_OUTPUT` sets **step** outputs. A downstream job needs them mapped to `jobs.<id>.outputs` and must list that job in `needs`.
- `env:` at workflow level is **not** passed into a called reusable workflow. Use `with:` inputs or `vars`.
- In a public repository, scheduled workflows are disabled automatically after 60 days without repository activity.

## Try it
**Mini project – "CI with a summary" (about 20 minutes)**
1. In a test repository, add `.github/workflows/ci.yml` triggered by `push` to `main`, `pull_request` and `workflow_dispatch`, with a `choice` input named `log-level`.
2. Set `permissions: contents: read` at the top and add a `concurrency` group with `cancel-in-progress: true`.
3. Add a `build` job that writes `version=1.0.${{ github.run_number }}` to `GITHUB_OUTPUT`, maps it to a job output, and uploads `dist/` with `retention-days: 5`.
4. Add a matrix `test` job (two OSes × two Node versions, excluding one pair) that `needs: build` and caches npm through `setup-node`.
5. Add a `report` job with `if: ${{ !cancelled() }}` that writes a Markdown table of `needs.*.result` to `GITHUB_STEP_SUMMARY`.
6. Run it manually with `gh workflow run ci.yml -f log-level=debug`, then add the status badge to `README.md`.

**Docs:** [Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) · [Passing information between jobs](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/pass-job-outputs) · [Running variations of jobs](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations) · [Adding a job summary](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands#adding-a-job-summary) · [Adding a workflow status badge](https://docs.github.com/en/actions/how-tos/monitor-workflows/add-a-status-badge)

## Self-check
- Which three events only trigger when the workflow file is on the default branch, and why does the **Run workflow** button sometimes not appear?
- A job has `permissions: { issues: write }`. What access does it have to `contents`?
- How do `exclude` and `include` interact, and what is the maximum number of jobs a matrix can create?
- Where does a service container's hostname come from, and when must you map ports?
- Why is `inputs.flag` safer than `github.event.inputs.flag`?
- What do you need to add so that `deploy` can read a value produced by a step in `build`?
- What is the difference between `cancel-in-progress: true` and the default behavior of a concurrency group?
