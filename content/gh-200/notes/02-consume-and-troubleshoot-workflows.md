## What this domain tests
Whether you can read a workflow you didn't write and explain what it does, why it didn't run, and why it failed. You also need to know how to find logs and artifacts in the UI, the GitHub CLI and the REST API, and how to consume templates and reusable workflows that someone else maintains. Weight: 15–20%.

## Key concepts

### Interpret workflow behavior and results
**Identify the trigger and its effects**
- The run list shows the event, and `github.event_name` holds it at run time. `run-name` (which can use `github` and `inputs`) makes runs easier to tell apart.
- The commit and ref a run uses depend on the event:

| Event | `GITHUB_SHA` | `GITHUB_REF` |
|---|---|---|
| `push` | Tip commit pushed | Updated branch or tag |
| `pull_request` | Merge commit of the PR merge branch | `refs/pull/N/merge` |
| `pull_request_target` | Last commit on the default branch | Default branch |
| `schedule`, `workflow_run`, `repository_dispatch` | Last commit on the default branch | Default branch |
| `workflow_dispatch` | Last commit on the chosen ref | Chosen branch or tag |
| `release` | Last commit in the tagged release | `refs/tags/<tag>` |

**"Why didn't my workflow run?" checklist**
- The workflow file isn't on the default branch (affects `workflow_dispatch`, `schedule`, `repository_dispatch`, `workflow_run`, `issues` and similar events).
- The change came from the `GITHUB_TOKEN`, which doesn't create new runs except for `workflow_dispatch` and `repository_dispatch`.
- A `branches`/`paths` filter excluded it. Checks from a skipped workflow stay **Pending** and can block a pull request that requires them.
- The pull request has a merge conflict (`pull_request` waits for it to be resolved; `pull_request_target` still runs).
- The run is waiting for approval because a first-time or outside contributor opened a fork pull request.
- A scheduled workflow was disabled automatically after 60 days of inactivity in a public repository, or because the repository is a fork.
- The workflow was **disabled**. You can't re-run its runs until you enable it again.
- The YAML is invalid. Every new commit then produces a failed run for that file.

**Diagnose failures**
- Open the run, then the job. Failed steps are expanded automatically. You can search the log (only expanded steps are searched) and link to a specific line.
- The **Set up job** step shows the runner image and links to its list of included software.
- For more detail, set the `ACTIONS_STEP_DEBUG` and/or `ACTIONS_RUNNER_DEBUG` secret or variable to `true`, or choose **Enable debug logging** when you re-run. The `runner.debug` context is `1` when debug logging is on.
- CLI: `gh run view RUN_ID --log` and `gh run view --job JOB_ID --log-failed`.
- `steps.<id>.outcome` is the result **before** `continue-on-error` is applied; `conclusion` is the result **after** it.

**Expand YAML anchors before reasoning**
```yaml
env: &common            # anchor
  NODE_ENV: test
jobs:
  unit:   { runs-on: ubuntu-latest, env: *common, steps: [ { run: npm test } ] }
  e2e:    { runs-on: ubuntu-latest, env: *common, steps: [ { run: npm run e2e } ] }
```
Mentally replace every `*common` with the anchored mapping. Both jobs get `NODE_ENV: test`, and editing the anchor changes **every** alias. Anchors only work within one file.

**Interpret matrix runs**
- Each combination runs as its own job. Combinations are created in the order the variables are declared, and `include`/`exclude` change the final set (see chapter 1).
- Set `name: test (${{ matrix.os }}, node ${{ matrix.node }})` so each job name shows its matrix values. `strategy.job-index` (zero-based) and `strategy.job-total` are also available.
- When `fail-fast: true` (the default), the first failure cancels the remaining in-progress and queued matrix jobs. Look for the job that actually **failed**, not the ones that were *cancelled*.

**Re-running**

| Option | What runs again |
|---|---|
| Re-run all jobs | Every job, with the same `GITHUB_SHA`/`GITHUB_REF` as the original run |
| Re-run failed jobs | Failed jobs **and the jobs that depend on them** |
| Re-run a single job (e.g., one matrix leg) | That job and its dependents; other jobs keep their earlier outputs |

- You can re-run within 30 days of the original run, up to 50 re-runs in total. A re-run uses the privileges of the original `github.actor`; `github.triggering_actor` shows who started the re-run.
- CLI: `gh run rerun RUN_ID --failed`, `gh run rerun --job JOB_ID --debug`.
- If a reusable workflow is referenced by tag or branch, re-running failed or specific jobs uses the same commit as the first attempt, while **Re-run all jobs** resolves the ref again.

### Access workflow artifacts and logs
- **UI:** Actions tab → workflow → run → **Artifacts** section (download) or the job's log menu → **Download log archive**. People with read access can download; deleting logs requires write access.
- **CLI:** `gh run download RUN_ID` downloads everything into one folder per artifact, and `-n NAME` downloads a single artifact.
- **REST:**
  - `GET /repos/{owner}/{repo}/actions/artifacts` lists artifacts.
  - `GET /repos/{owner}/{repo}/actions/artifacts/{id}/zip` returns a short-lived download URL.
  - `DELETE /repos/{owner}/{repo}/actions/runs/{run_id}/logs` deletes a run's logs.
- **In a workflow:** `actions/download-artifact` takes `name:` for one artifact or nothing for all. Reading another run's artifacts requires `run-id` and `github-token`. Downloads are checked against the `digest` that the upload step produced.
- Artifacts and logs expire after the retention period (90 days by default). Deleting a workflow run also deletes its artifacts.
- A partially re-run workflow's log archive contains only the jobs that were re-run; download earlier attempts for the rest.

### Use and manage workflow templates
**Workflow templates** (shown on the **New workflow** page) are copied into your repository, after which the copy is independent. Organizations publish their own templates:
```text
<org>/.github/                       ← repository named .github
└── workflow-templates/
    ├── octo-ci.yml                  ← may use $default-branch
    ├── octo-ci.properties.json      ← name, description (required); iconName, categories, filePatterns
    └── octo-ci.svg                  ← optional icon
```
- Visibility: templates in a **public** `.github` repository are available to all repositories; in an **internal** one, to internal and private repositories; in a **private** one, to private repositories only. Users need read access to a non-public `.github` repository.

| | Workflow template | Reusable workflow | Composite action |
|---|---|---|---|
| What it is | Starting-point YAML copied into the repository | Whole workflow called with `jobs.<id>.uses` | Bundle of steps called with `steps[*].uses` |
| Updates | None after copying | Central, versioned by `@ref` | Central, versioned by `@ref` |
| Contains | Anything | Jobs (each picks its own runner), secrets, environments | Steps only, no jobs; can't use the `secrets` context |
| Logging | Normal | Each job and step logged separately | Shown as a single step |
| Nesting | n/a | Up to 10 levels; 50 unique reusable workflows per run | Up to 10 composite actions per workflow |

**Consuming org-level reusable workflows**
- Reference: `uses: OWNER/REPO/.github/workflows/FILE.yml@REF` (SHA, tag or branch), or `./.github/workflows/FILE.yml` in the same repository. Subdirectories of `workflows/` aren't supported.
- Access: a private repository that hosts the workflow must allow access under **Settings → Actions → General → Access**, and org or enterprise policy must allow the workflow.
- A job that calls a reusable workflow can only use `name`, `uses`, `with`, `secrets`, `strategy`, `needs`, `if`, `concurrency`, `permissions` and `cache-mode`. There are no `steps` or `runs-on`.
- The `github` context in the called workflow belongs to the caller. The caller's `GITHUB_TOKEN` permissions can only be reduced further down the chain, never increased.

**Disable vs delete**

| Disable | Delete |
|---|---|
| Toggle in the UI, `gh workflow disable`, or the REST API; the YAML stays | Remove the file from `.github/workflows` with a commit |
| Stops new triggers; existing runs aren't canceled, but they can't be re-run until you enable the workflow | The workflow is gone for the commits that no longer contain it; restoring it takes another commit |
| Good for a noisy or broken workflow, or unneeded schedules in a fork | Good when the automation is permanently retired |

## Exam traps
- **Re-run failed jobs** also re-runs the dependents of those jobs, not only the failed ones.
- A re-run doesn't pick up a newer commit; it keeps the original SHA and ref.
- Seeing *cancelled* on every other matrix leg usually means fail-fast stopped them, not that they broke.
- Copying a workflow template is a one-time copy. Later template changes don't reach existing repositories (use reusable workflows for that).
- The log search only covers **expanded** steps.
- Debug logging is controlled by the secret or variable names `ACTIONS_STEP_DEBUG` and `ACTIONS_RUNNER_DEBUG`, not by a YAML key.
- A disabled workflow keeps its file in the repository; a deleted workflow needs a commit to come back.

## Try it
**Mini project – "Break it, read it, fix it" (about 15 minutes)**
1. Copy an org or GitHub workflow template from **Actions → New workflow** into a test repository.
2. Add a 2×2 matrix and make one leg fail (`if: matrix.os == 'windows-latest'` then `run: exit 1`). Run it and note which legs show *failed* and which show *cancelled*.
3. Set `fail-fast: false`, then use **Re-run failed jobs** with **Enable debug logging** and compare the logs.
4. Upload an artifact and download it with `gh run download RUN_ID -n NAME`. List artifacts with `gh api repos/OWNER/REPO/actions/artifacts`.
5. Disable the workflow with `gh workflow disable`, try to re-run a job (it's blocked), then enable it again.

**Docs:** [Using workflow run logs](https://docs.github.com/en/actions/how-tos/monitor-workflows/use-workflow-run-logs) · [Re-running workflows and jobs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs) · [Enabling debug logging](https://docs.github.com/en/actions/how-tos/monitor-workflows/enable-debug-logging) · [Downloading workflow artifacts](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts) · [Disabling and enabling a workflow](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)

## Self-check
- For a `pull_request` run, which commit does `actions/checkout` check out by default, and why?
- List four reasons a workflow might not start after a push.
- You re-run only one failed matrix leg. Which other jobs run again?
- Where do you find the software list for the exact runner image a job used?
- Which three files make up an organization workflow template, and where must they live?
- When should you choose a reusable workflow over a composite action, and the other way around?
- What is the practical difference between disabling and deleting a workflow?
