## What this domain tests
Running several agents at once without them stepping on each other. That means choosing an orchestration pattern, isolating parallel work, spotting conflicts and stalls, leaving an audit trail of hand-offs, and adding, updating or retiring agents without breaking workflows that are already in flight.

## Key concepts

### Operate and manage multi-agent workflows
| Pattern | GitHub / Copilot implementation | Fits when |
|---|---|---|
| **Coordinator → workers** | A custom agent with the `agent` tool calls specialist custom agents | One agent should plan and combine results; specialists do bounded work |
| **Fan-out in the CLI** | `/fleet <task>` or `copilot --fleet -p "..."`. The main agent decides whether to split the work, then runs subagents in parallel, each with **its own context window** | Independent subtasks such as frontend, backend and docs |
| **Pipeline** | Actions jobs chained with `needs:` and passing artifacts (plan → implement → review → consolidate) | Each stage depends on the one before |
| **Matrix** | `strategy.matrix.agent: [reviewer, auditor]` runs the same job once per agent | The same procedure applied from different angles |
| **Implementer + verifier** | Cloud agent writes the code; the `code-review`, `security-review` or `rubber-duck` agent, or a human, checks it | A second opinion is needed before merge |

```markdown
---
name: release-coordinator
description: Splits release prep across specialists and consolidates their findings.
tools: ["read", "search", "agent"]
---
Use the changelog-writer agent for release notes and the security-auditor agent
for dependency risk. Merge both outputs into one checklist; do not edit code.
```

**`/fleet` facts:**
- Watch and stop subtasks with `/tasks`.
- More parallel LLM calls means more **AI credits**. Work that is inherently sequential gains little.
- You can name custom agents in the prompt, or let Copilot pick them by their `description`.
- From plan mode, choose *Accept plan and continue in Autopilot execution mode + /fleet* to go straight into parallel execution.
- Subagents **inherit the parent's permissions and cannot escalate them**.

**Isolation for parallel execution:**
- **Cloud agent:** each task gets one branch and one PR.
- **CLI:** `--worktree[=NAME]` starts the session in its own Git worktree, under `<repo>.worktrees/` by default.
- **Actions:**
  - `strategy.fail-fast: false` stops one failing agent from cancelling the others. The default is `true`.
  - `max-parallel` limits how many matrix jobs run at once.
  - A matrix can create at most **256** jobs per workflow run.
- **Concurrency** prevents overlapping runs:

```yaml
concurrency:                       # PR validation: only the newest commit matters
  group: ${{ github.workflow }}-${{ github.head_ref || github.run_id }}
  cancel-in-progress: true
---
concurrency:                       # every run must happen, one at a time
  group: agent-deploy
  queue: max                       # up to 100 pending runs; cannot combine with cancel-in-progress
```

- By default a group allows one running and one **pending** run, and a new pending run replaces the older one (`queue: single`).
- `github.head_ref` exists only on PR events. The `run_id` fallback keeps other events from colliding.

**Detect and resolve conflicts:**

| Conflict | Detect | Resolve |
|---|---|---|
| Overlapping changes | Merge conflicts; required status checks in strict mode (the branch must be up to date) | Assign disjoint files or areas; merge in sequence; rebase and re-run |
| Duplicated effort | Two PRs for one issue; similar branches | One issue per agent; a coordinator assigns the work |
| Contradictory outputs | Reviewer and auditor disagree in their artifacts | A consolidation job flags the disagreement and a human decides |

### Configure observability for multi-agent behavior
```yaml
jobs:
  review:
    runs-on: ubuntu-latest
    outputs: { verdict: "${{ steps.r.outputs.verdict }}" }
    steps:                             # checkout + `npm install -g @github/copilot` omitted
      - id: r
        run: |
          copilot --agent=reviewer -p "Review the PR diff" --no-ask-user > review.md
          echo "verdict=$(head -1 review.md)" >> "$GITHUB_OUTPUT"
      - uses: actions/upload-artifact@v4
        with: { name: review, path: review.md, retention-days: 30, if-no-files-found: error }
  # audit: same shape as review, using --agent=auditor
  consolidate:
    needs: [review, audit]
    if: ${{ !cancelled() }}            # still summarize when one agent failed
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@v4
      - run: |
          echo "review=${{ needs.review.result }} audit=${{ needs.audit.result }}" >> "$GITHUB_STEP_SUMMARY"
```

- **Hand-off records:**
  - Artifacts are immutable in v4. Downloads are checked against a SHA-256 digest.
  - Job outputs reach downstream jobs through `needs`, up to 1 MB per job and 50 MB per run.
  - Job summaries render Markdown, up to 1 MiB per step.
  - Session logs and PR comments complete the trail.
- **Post-hoc analysis:**
  - Line up workflow runs, artifacts and session logs on a timeline.
  - In the enterprise audit log, filter on `actor:Copilot` (covers 180 days) and group events by `agent_session_id`.

### Detect and respond to multi-agent failures and degraded behavior
| State | How to spot it | Response |
|---|---|---|
| **Failed** | `needs.<job>.result == 'failure'`; `steps.<id>.outcome` (before `continue-on-error`) compared with `conclusion` (after) | Re-run failed jobs (`github.run_attempt` increments); fix the cause first |
| **Partial** | Some matrix legs pass and others fail; an artifact is missing (`if-no-files-found: error` makes this fail loudly) | Consolidate what passed; re-dispatch only the failed legs |
| **Stalled** | No new commits; the session shows no progress. A stuck Actions-based session times out after **1 hour**. Jobs default to `timeout-minutes: 360` | **Stop session**, or unassign and reassign Copilot; kill a stuck subagent from `/tasks` |
| **Degraded** | Retries keep rising; agents undo each other's changes | Serialize with `concurrency`, narrow scopes, and bring in a human |

- **Recovery patterns:**
  - Revert the PR; nothing merges without human approval anyway.
  - Gate the next stage behind an **environment with required reviewers** (human in the loop).
  - Keep the consolidation job running with `!cancelled()` so the failure report is never lost.

### Manage the lifecycle of agents within multi-agent workflows
| Lifecycle step | How |
|---|---|
| **Add** | Commit a new `.github/agents/NAME.agent.md` and merge it to the default branch so it appears in the agent picker. Reference it from the coordinator's prompt or the matrix list |
| **Update without disruption** | Versions follow the profile file's **commit SHA**. A task uses the latest version on its repository and branch, and follow-ups on an existing PR keep the **same version** |
| **Override or replace** | Agents are matched by filename, and the lowest level wins. A repository file with the same name overrides the organization's or enterprise's agent |
| **Retire** | First set `disable-model-invocation: true` or `user-invocable: false` so nothing new starts the agent. Then remove it from coordinators and matrices, and finally delete the file. Git history keeps every version, sessions can be archived (not deleted), and audit events remain |

## Exam traps
- `cancel-in-progress: true` together with `queue: max` causes a **workflow validation error**.
- `fail-fast` defaults to **true**. Set it to `false` if one agent's failure shouldn't cancel the others.
- `needs` skips downstream jobs when an upstream job fails. Use `if: ${{ !cancelled() }}` (or `always()`) for summary jobs.
- `/fleet` splits work into **local subagents**. `/delegate` hands the work to **cloud agent**. `--autopilot` simply **keeps going** locally.
- Chat alone is not a hand-off. Use artifacts, outputs, PR comments or issues.
- Concurrency group names are case-insensitive. Pending runs are processed roughly in order, but ordering isn't guaranteed.

## Try it
Build a two-agent review pipeline (about 20 minutes).
1. Create `reviewer.agent.md` and `auditor.agent.md`, both with `tools: ["read", "search"]`.
2. Add a workflow with a matrix over `[reviewer, auditor]` and `fail-fast: false`, where each job uploads `<agent>.md`.
3. Add a `consolidate` job with `needs:` and `if: ${{ !cancelled() }}` that writes both results to `$GITHUB_STEP_SUMMARY`.
4. Add workflow-level `concurrency` keyed on the PR branch with `cancel-in-progress: true`. Push twice and watch the older run get cancelled.
5. Break the auditor's prompt on purpose and confirm the summary still reports `audit=failure`.

**Docs:** [Workflow syntax: concurrency](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#concurrency) · [Control workflow concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency#example-queueing-multiple-pending-runs) · [Speed up tasks with /fleet](https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/speed-up-task-completion) · [Store and share data with artifacts](https://docs.github.com/en/actions/tutorials/store-and-share-data)

## Self-check
- Which tool alias lets a custom agent call another custom agent?
- How do `queue: single` and `queue: max` differ, and which option can't be combined with `queue: max`?
- How would you keep two parallel CLI sessions from editing the same working tree?
- Which context and expression keep a consolidation job running after one agent fails?
- How can you update an agent profile without changing the behaviour of a PR that is already in progress?
