## What this domain tests
Whether you can place an agent at the right point in the software delivery loop, give it a task it can actually finish, and keep a human in control without turning every step into a meeting. Strong answers keep GitHub as the system of record: **issue → branch → pull request → checks → review → merge**.

## Key concepts

### Integrate agents into the software development lifecycle (SDLC)
How Copilot cloud agent fits the GitHub flow:

| Step | What happens | Evidence you can inspect |
|---|---|---|
| Task defined | Issue assigned to Copilot, `@copilot` comment on a PR, agents panel, Copilot Chat, a failing Actions run, IDE, Copilot CLI, REST API, or tools such as Jira, Slack, Teams, Azure Boards and Linear | Issue body, 👀 reaction, timeline event |
| Work | Copilot pushes to **one** branch: a new `copilot/…` branch, or the existing PR branch when you mention `@copilot` on that PR | Commits authored by Copilot, co-authored by the requester |
| Output | One **draft** pull request per task | PR description, **View session** logs |
| Validation | Actions workflows wait until someone with write access clicks **Approve and run workflows** (default) | Check runs, workflow logs |
| Decision | A human reviews and merges. Copilot cannot mark the PR ready for review, approve it or merge it | Review history, audit log |

**Good agent tasks:** the scope is bounded, the inputs are clear, the result is a reviewable diff, and tests or scans can prove it works.
**Poor agent tasks:** success criteria are vague, the change is irreversible or production-facing, the agent would need broad secrets, or the decision needs human judgment (legal, product, security policy).

Common anti-patterns and their fixes:

| Anti-pattern | Why it fails | Fix |
|---|---|---|
| "Improve the payments service" | No stopping point and nothing to test | Write acceptance criteria and name the files or areas in scope |
| "Be careful with prod" written in the prompt | The prompt is guidance, so nothing enforces it | Enforce with the `tools` list, hooks, rulesets and environments |
| One agent with every tool (`tools: ["*"]`) | Too much power for the job | Separate planner and implementer agents, each with a short tool list |
| The requester approves the agent's PR | Nobody independent checks the work | Your approval of a Copilot PR doesn't count toward the required approvals |
| Decisions kept only in chat | Lost when the session ends or another agent takes over | Put plans and decisions in the issue, PR or an artifact |
| Unbounded autonomous loops | Costs grow and the work drifts | `--max-autopilot-continues`, timeouts, small tasks |

Define the **contract** before you give the agent any tools:

```markdown
## Task: add retry to PaymentClient.charge()
Inputs: src/payments/client.ts, failing test tests/payments/retry.test.ts
Output: draft PR with code + tests; summary of changes in the PR body
Success criteria:
- transient 5xx errors retry 3x with exponential backoff
- existing public API unchanged; `npm test` and required checks pass
Out of scope: database schema, .github/workflows/
```

### Define boundaries between planning, reasoning, and action
- **Planning** produces reviewable intent. **Action** changes state: files, branches, PRs and deployments. Keep the two in separate steps.
- **Copilot CLI plan mode:** start it with `/plan [PROMPT]`, `--plan` (same as `--mode plan`), or **Shift+Tab** (which cycles through standard, plan and autopilot).
  - In plan mode the CLI *blocks* edits to project files. The docs call it a safety net, not a guarantee.
  - Approving the plan exits plan mode.
- `--plan` cannot be combined with `--autopilot`. `copilot --plan --mode autopilot` goes from plan straight to autopilot **without waiting for your approval**. Use it only when you have decided to skip the review gate.
- Get a **structured plan** from a read-only planner custom agent:

```markdown
---
name: planner
description: Produces a step-by-step implementation plan; never edits files.
tools: ["read", "search"]
---
Return Markdown with: Goal, Files to change, Steps (numbered), Risks,
Validation (tests/checks to run), Open questions. Do not write code.
```

- **Validate a plan** against its contract. Check that it stays in scope, names its tests, avoids protected paths and lists its risks. A plan is intent, not proof; the PR checks provide the proof.
- **No action before approval:**
  - Assign the implementer only after a human approves the plan.
  - In Actions, put the implementing job behind an **environment with required reviewers**. All protection rules must pass before the job is sent to a runner.

```yaml
jobs:
  plan:
    runs-on: ubuntu-latest
    permissions: { contents: read }
    steps:
      - uses: actions/checkout@v5
      - run: npm install -g @github/copilot
      - run: copilot --agent=planner -p "Plan: ${{ github.event.issue.title }}" --no-ask-user > plan.md
        env: { COPILOT_GITHUB_TOKEN: "${{ secrets.COPILOT_PAT }}" }
      - uses: actions/upload-artifact@v4
        with: { name: plan, path: plan.md }
  implement:
    needs: plan
    environment: agent-approval   # required reviewers read plan.md, then approve
    runs-on: ubuntu-latest
    steps: [ ... ]
```

### Configure observability and control for autonomous agents
Choose the degree of autonomy deliberately:

| Level | Typical configuration | Controls that keep it safe |
|---|---|---|
| Advisory | Custom agent with `tools: ["read", "search"]`; CLI in plan mode | Nothing can change state |
| Supervised implementer | Cloud agent, or `tools: [read, search, edit, execute]` | Draft PR, workflow approval, required reviews, rulesets |
| Autonomous (local) | `copilot --autopilot` with `--allow-tool` patterns and `--max-autopilot-continues` | `--deny-tool` (deny always wins), hooks, trusted directory |
| Unrestricted | `--allow-all` / `--yolo` | Only in disposable sandboxes. Deny rules and enterprise restrictions still apply |

**Inspectable artifacts** in standard tooling:
- **Session logs** (the **View session** button and the agents panel) show the agent's reasoning and tool calls.
- Commits are **signed** (shown as *Verified*) and linked to the session logs. The PR description names the custom agent that was used.
- In the CLI:
  - `--share=PATH` writes a programmatic session to a Markdown file; `/share` shares the current session.
  - `--output-format=json` emits JSONL for machines.
- In Actions: job summaries (`$GITHUB_STEP_SUMMARY`) and workflow artifacts.

**Human intervention that doesn't slow delivery:**
- **Steer** a running session. Copilot applies your input after its current tool call.
- **Stop session** ends the Actions run but keeps the commits already pushed.
- Iterate with one batched `@copilot` review comment rather than many small ones.
- Gate only the risky step, for example the production environment, not every commit.

## Exam traps
- A plan, or an instruction like "be careful", is **not** a control. Enforcement comes from tool lists, hooks, rulesets, required checks and environments.
- Workflows not running on Copilot's PR is the default **approval gate**, not a CI failure. Look for **Approve and run workflows**.
- Copilot opens **draft** PRs and cannot approve or merge. The person who asked Copilot for the PR cannot be the approving reviewer.
- `--plan --mode autopilot` deliberately **skips** human approval of the plan.
- Autopilot controls *continuation*. `--allow-all` controls *approvals*. `--no-ask-user` only removes the agent's ability to ask questions.

## Try it
Set up a plan → approve → implement loop in a sandbox repository (about 15 minutes).
1. Create an issue that uses the task contract above: inputs, output, success criteria and out-of-scope items.
2. Add `.github/agents/planner.agent.md` with `tools: ["read", "search"]` and merge it into the default branch.
3. In Copilot CLI, run `/plan implement the issue`. Review the plan and edit anything out of scope before you approve it.
4. Assign the issue to Copilot, or run `/delegate`. Watch the session from the agents panel using **View session**.
5. On the draft PR, click **Approve and run workflows**, review the diff, and ask for one change with an `@copilot` comment.

**Docs:** [Risks and mitigations for Copilot cloud agent](https://docs.github.com/en/copilot/concepts/security-governance-and-network-settings/risks-and-mitigations) · [Copilot CLI command reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference#command-line-options) · [Managing agent sessions](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/manage-and-track-agents) · [Review output from Copilot](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/review-copilot-output#manage-github-actions-workflow-runs)

## Self-check
- What three elements make an agent task well-defined, and what goes in "out of scope"?
- Which CLI options put Copilot into plan mode, and which combination skips plan approval?
- Name two ways to block an implementing agent until a human approves the plan.
- Which artifacts let a reviewer see *how* the cloud agent reached its diff?
- Why is "Approve and run workflows" an accountability feature rather than a bug?
