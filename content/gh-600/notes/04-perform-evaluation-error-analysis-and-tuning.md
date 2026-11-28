## What this domain tests
Judging agent work on evidence rather than impressions. You need to know which success criteria and signals prove that an agent did the right thing, where to find evidence when it didn't (session logs, workflow logs, artifacts, scans), how to classify the root cause, and which lever to tune: instructions, tools, environment, memory or workflow.

## Key concepts

### Define success criteria and evaluation signals for agent tasks
Turn development intent into checks that a machine can verify:

| Intent in the issue | Evaluation signal | Enforced by |
|---|---|---|
| "Behaviour X works" | Unit and integration tests pass | Required status check |
| "No public API change" | Contract or API-diff test | Required status check |
| "No new vulnerabilities" | Code scanning (CodeQL) results | Ruleset rule *Require code scanning results* |
| "No leaked secrets" | Secret scanning and push protection | Push is blocked before it reaches the repository |
| "No risky dependencies" | Dependency review action | Required workflow or check |
| "Follows our conventions" | Linter, plus a reviewer's judgement | Required review |
| "Within budget and time" | Session duration (Actions sessions stop at 59 minutes), AI credits (`/usage` in the CLI) | Autopilot limits, `timeout-minutes` |

- **Quantitative signals:**
  - Check pass rate.
  - Alerts introduced.
  - Number of follow-up `@copilot` iterations before merge.
  - Time to merge.
  - Tokens or credits per task.
- **Qualitative signals:**
  - Reviewer comments.
  - Whether the agent stayed in scope.
  - Clarity of the PR description.
  - Fit with the codebase's patterns.

**Scanning tools as signal generators:**
- Copilot cloud agent validates its own changes with:
  - **CodeQL**
  - a **GitHub Advisory Database** check of new dependencies
  - **secret scanning**
  - **Copilot code review**

  No GitHub Advanced Security license is needed for this.
- **Code scanning** runs on GitHub Actions. It accepts CodeQL or third-party results in SARIF format.
- **Push protection** blocks pushes that contain secrets. Anyone who bypasses it must give a reason, and the bypass creates an alert and an audit log event.
- **Dependency review** fails the check on vulnerable packages by default. It blocks the merge when the check is required.

### Analyze agent failures and identify root causes
Where the evidence lives:

| Source | What it tells you |
|---|---|
| **Session logs** (**View session** or the agents panel) | The agent's reasoning and every tool call, in order |
| The **Start MCP Servers** step in the session log | Whether MCP servers started and which tools they exposed |
| Firewall warning in the PR body or a PR comment | A blocked network request from the agent's Bash tool |
| `copilot-setup-steps` run | A failed setup step skips the remaining steps, so the agent starts with an incomplete environment |
| Actions job logs, job summary, artifacts | Test, build and scan output |
| CLI `~/.copilot/logs/process-*.log` (`--log-level debug`, `--log-dir`) and `events.jsonl` | A local or CI run, step by step |
| `--output-format=json` (JSONL) | Machine-readable output for automated checks |
| `postToolUse` / `postToolUseFailure` hooks | Your own structured log of tool calls and failures |
| Audit log (`actor:Copilot`, `agent_session_id`) | Which agent action happened, when, and who started it |

Classify the root cause:

| Class | Typical evidence | Example |
|---|---|---|
| **Reasoning error** | The plan or reasoning misreads the requirement; tests target the wrong behaviour | Retry logic added to the wrong client |
| **Tool misuse** | Wrong tool or arguments; edits outside scope; a destructive command | Agent rewrites `.github/workflows/` while fixing a unit test |
| **Context issue** | Missing, stale or conflicting instructions or memory; wrong branch | Agent follows a naming rule the team dropped last month |
| **Environment issue** | Dependency install fails, firewall block, auth error, wrong runner OS, timeout | `npm ci` returns `E401` because a registry token is missing from setup |

```text
# Session log excerpt (illustrative)
tool=bash  cmd="npm ci"  exit=1  stderr="npm ERR! code E401"
tool=bash  cmd="curl https://registry.contoso.internal" -> blocked by firewall
```

Read this as an **environment** problem: add authentication in `copilot-setup-steps.yml` and add the registry to the firewall allowlist. The answer is not to give the agent broader tools.

### Tune agent behavior based on evaluation results
| Symptom | Tune this | How |
|---|---|---|
| Wrong style or ignored conventions | **Instructions** | `.github/copilot-instructions.md`, path-specific `applyTo` files, `AGENTS.md` |
| Agent doesn't know how to do a recurring task | **Skills** | `.github/skills/<name>/SKILL.md` with a clear `description` |
| Agent lacks a capability | **Tools** | Add one tool, such as `tickets/get_ticket`, rather than `*` |
| Agent has too much reach | **Tools / permissions** | Remove `edit`/`execute`, narrow the MCP `tools` list, `--deny-tool`, `--available-tools` |
| Dependencies, toolchain or network fail | **Environment** | Setup steps, larger runner, firewall allowlist, Agents secrets |
| Agent repeats work or uses outdated facts | **Memory / state** | Delete stale memories, shorten expiry, resume the right session, write plans to the PR |
| Validation happens too late or not at all | **Workflow** | Required checks, rulesets, environment gates earlier in the flow |
| Quality is still poor after all of the above | **Model** | `model:` in the agent profile, or `--model` in the CLI |

A sensible order for working through the evidence:
1. Re-read the task contract. Was the success criterion even testable?
2. Check instructions and memory for missing or stale rules.
3. Check the tool scope: too little capability, or too much?
4. Check the environment: setup steps, secrets, firewall, runner.
5. Check the workflow: was validation required, and did it run early enough?
6. Only then try a different model.

> **Tip:** Change one lever at a time and re-run the same task. Then you'll know which change made the difference.

## Exam traps
- A green plan is not evidence. Look for passing **checks**, clean **scans** and an approving **review**.
- Firewall problems affect commands from the agent's Bash tool. Processes started by MCP servers or setup steps are **not** covered by the firewall, so look elsewhere when they fail.
- "Give the agent `--allow-all`" is almost never the right fix for an environment error.
- Don't dismiss a CodeQL alert to get the PR merged. Fix the code, or document a validated false positive.
- If a setup step fails, Copilot **keeps going** with a partial environment. The failure shows up later as odd build errors.
- `hook.*` audit events are about **webhooks**, not agent hooks.

## Try it
Run an evaluate → diagnose → tune loop (about 20 minutes).
1. Add a ruleset on `main` that requires a pull request, your test workflow as a status check, and code scanning results.
2. Assign Copilot an issue that needs a private package, without configuring authentication first.
3. Open **View session** and find the failing command. Classify the root cause using the table above.
4. Fix it in `copilot-setup-steps.yml` with an Agents secret, then ask `@copilot` to retry on the PR.
5. Compare the two runs: checks, scan results and the number of iterations. Write a one-line tuning note in the PR.

**Docs:** [Risks and mitigations for Copilot cloud agent](https://docs.github.com/en/copilot/concepts/security-governance-and-network-settings/risks-and-mitigations) · [Customizing the firewall](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-the-firewall) · [Available rules for rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets) · [Troubleshooting Copilot cloud agent](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/cloud-agent/troubleshoot-cloud-agent)

## Self-check
- Map "no new vulnerabilities" and "no API changes" to enforceable signals.
- Which log step shows whether MCP servers loaded for a cloud agent session?
- An agent edits files outside the task's scope. Is that a reasoning error or tool misuse, and what do you tune?
- Which four security validations does cloud agent run on its own changes?
- Why should model choice usually be the last lever you tune?
