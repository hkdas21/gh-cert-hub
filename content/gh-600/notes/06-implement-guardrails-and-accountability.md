## What this domain tests
Right-sizing autonomy. You classify agent actions by risk, let the safe ones run fast, and send the irreversible or compliance-sensitive ones down controlled paths. You enforce this with GitHub controls rather than prompts, and you can prove afterwards who, or which agent, did what.

## Key concepts

### Define autonomy levels
Classify each action by **operational**, **security** and **compliance** risk, then assign a level:

| Risk class | Example agent actions | Autonomy | Control |
|---|---|---|---|
| Low | Read, search, summarize, draft a plan | Fully autonomous | Read-only tools (`read`, `search`) |
| Moderate | Edit code on a branch, run tests, open a draft PR | Autonomous until merge | Required checks and review before merge |
| High | Change `.github/workflows/`, add dependencies, call MCP write tools, touch auth code | Supervised | Path rules, code owners, dependency review, a narrow MCP `tools` list, hooks |
| Critical / irreversible | Production deploy, data deletion, force-push, changes to rulesets or secrets | Human only, or an explicitly authorized path | Environment required reviewers, rulesets, deny rules |

**Guardrails built into cloud agent:**
- **Who can trigger it:**
  - Only users with **write access** can start or steer it.
  - Comments from anyone else are never shown to the agent.
  - Hidden HTML comments are filtered out of issues and comments.
- **What it can push:**
  - Exactly **one branch**: its own `copilot/…` branch, or the PR branch it was asked to update.
  - It cannot run `git push` directly.
- **How its work merges:**
  - Copilot opens **draft** PRs and cannot mark them ready, approve them or merge them.
  - The requester's approval doesn't count toward required approvals.
  - For PRs Copilot opens under its own app identity, rulesets add **one extra required approval** by default. Admins can turn this off in rulesets; for branch protection rules it always applies.
- **Workflows** wait for **Approve and run workflows** (the default).
- **Network:** the **firewall** limits egress from the agent's Bash tool.
- **Traceability:** commits are signed and co-authored by the requester.

### Implement guardrails and human-in-the-loop workflows
Guidance, capability and enforcement are different layers. High-risk work needs several of them at once:

| Layer | Mechanism | What it guarantees |
|---|---|---|
| Guidance | Instructions, agent prompt | Nothing. It only shapes behaviour |
| Capability | `tools:` list, MCP `tools`, `--available-tools`, `--deny-tool` | What the agent *can* do |
| Interception | Hooks (`preToolUse` allow / deny / ask) | Per-call policy at run time |
| Repository policy | Rulesets, branch protection, push rules (*Restrict file paths*) | What can merge or be pushed |
| Deployment gates | Environments: required reviewers, wait timer, deployment branches | Who approves irreversible steps |
| Accountability | Session logs, signed commits, audit log | Proof after the fact |

**Hooks** live in `.github/hooks/*.json` and work in both Copilot CLI and cloud agent. The CLI also reads personal hooks from `~/.copilot/hooks/`.

```json
{
  "version": 1,
  "hooks": {
    "preToolUse": [
      { "type": "command", "matcher": "bash", "bash": ".github/hooks/guard.sh", "timeoutSec": 10 }
    ],
    "postToolUse": [
      { "type": "command", "bash": ".github/hooks/audit-log.sh" }
    ]
  }
}
```

```bash
#!/usr/bin/env bash
# guard.sh: input JSON arrives on stdin; toolArgs is a JSON string
cmd=$(jq -r '.toolArgs' | jq -r '.command // empty')
if echo "$cmd" | grep -Eq 'terraform apply|kubectl delete|rm -rf /'; then
  echo '{"permissionDecision":"deny","permissionDecisionReason":"Irreversible command: open a PR for a human-run deploy."}'
fi
```

| Hook rule | Detail |
|---|---|
| Decisions | `preToolUse` returns `allow`, `deny` or `ask` (plus an optional `modifiedArgs`). A `deny` needs `permissionDecisionReason`. **Any** deny blocks the call. Empty output means default behaviour |
| `matcher` | A regex anchored to the **whole** value (`^(?:PATTERN)$`), matched against `toolName` for tool hooks. `bash\|powershell` means exactly one of those two names |
| Failure semantics | Most hooks **fail open** (they are logged and skipped). `preToolUse` **command** hooks **fail closed** on a crash or non-zero exit. **Timeouts always fail open**, and so do HTTP `preToolUse` hooks |
| Cloud agent | Runs on Linux; only `bash` (or the fallback `command`) is honoured; working directory `/workspace`. `ask` is treated as **deny**. Only the repository's hook files from the **default branch** are loaded |
| CLI only | `permissionRequest` and `notification`. Admin **policy hooks** in `/etc/github-copilot/policy.d/` can't be switched off with `disableAllHooks` |
| Default timeout | 30 seconds. Keep hooks fast, because they block the agent while they run |

**Least privilege:**
- Give each agent a short `tools:` list, and keep the built-in GitHub MCP server read-only.
- Use `COPILOT_MCP_`-scoped Agents secrets.
- Set workflow `permissions:`. Listing one scope sets every unlisted scope to `none`.
- In the CLI, launch from a trusted project directory, use `--deny-tool='shell(git push)'`, and add `--sandbox` for OS-level shell sandboxing.
- Admins can set `permissions.disableBypassPermissionsMode: "disable"` to block `--allow-all` and `--yolo`.

**Controlled paths for irreversible changes:**

```yaml
jobs:
  deploy:
    environment: production        # required reviewers (up to 6; one approval), prevent self-review
    runs-on: ubuntu-latest
    steps: [ ... ]
```

- Pair this with rulesets on `main`:
  - require a pull request and approvals
  - require status checks
  - block force pushes (on by default)
  - restrict deletions (on by default)
- Add a push ruleset that uses **Restrict file paths** to protect `.github/workflows/**`.
- Environment secrets stay unavailable until a reviewer approves the job.

**Preserve velocity.** Remove approvals that don't reduce risk:
- Pre-approve safe commands, for example `--allow-tool='shell(npm test)'`, or approve a tool for the rest of the session.
- Gate only the production environment, not every branch.
- Trial a ruleset in **Evaluate** mode (Enterprise Cloud) before enforcing it.
- Roll out hooks **logging-first**, then switch to deny.

### Accountability evidence
| Question | Where to look |
|---|---|
| What did the agent do, and why? | Session logs (**View session**), PR timeline |
| Which commits came from the agent? | Signed commits authored by Copilot, co-authored by the requester |
| Which agent actions happened across the enterprise? | Audit log filter `actor:Copilot` (last 180 days). Fields `actor_is_agent: true`, `agent_session_id`, `user` (the person who started it) |
| Who changed cloud agent MCP or firewall settings? | `copilot.swe_agent_mcp_config_updated`, `copilot.swe_agent_firewall_allowlist_updated` |
| Who changed the MCP registry policy? | `mcp_registry.settings_update` (enterprise) |
| Who deleted a workflow artifact? | `artifact.destroy` (*a workflow run artifact was manually deleted*). Check `actor` and `@timestamp` |

## Exam traps
- Instructions guide the agent. Only tools, hooks, rulesets and environments **enforce** anything.
- In cloud agent, `permissionRequest` has no effect. Use **`preToolUse`** for permission decisions.
- A hook that only has a `powershell` entry never runs in cloud agent.
- Hooks don't replace branch protection. A timed-out hook lets the call through.
- `hook.create` and `hook.config_changed` are **webhook** audit events, not agent-hook events.
- Too many approvals is a failure too. Keep human gates where they materially reduce risk.

## Try it
Put guardrails around an agent (about 20 minutes).
1. Add `.github/hooks/policy.json` with a `preToolUse` command hook (`matcher: "bash"`) running the `guard.sh` above. Merge it to the default branch.
2. Locally, pipe a sample payload into the script: `echo '{"toolName":"bash","toolArgs":"{\"command\":\"terraform apply\"}"}' | .github/hooks/guard.sh` and confirm it prints a deny.
3. Create a `production` environment with yourself as required reviewer and *Prevent self-review* turned on. Add a deploy job that uses it.
4. Add a push ruleset that restricts `.github/workflows/**`, and add Copilot to the bypass list only if you have a reason to.
5. Assign Copilot a task, then find the session and its commits through `actor:Copilot` in the audit log, if you have Enterprise access.

**Docs:** [Hooks reference](https://docs.github.com/en/copilot/reference/hooks-reference#pretooluse-decision-control) · [Use hooks with cloud agent](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/use-hooks) · [Deployments and environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments#required-reviewers) · [Audit log events for agents](https://docs.github.com/en/copilot/reference/enterprise-administrators/agentic-audit-log-events)

## Self-check
- Classify "rotate a production database password" and "rename a private helper function". What autonomy level fits each?
- Which `preToolUse` output blocks a call, and what happens when the hook times out?
- Name three built-in cloud agent protections that stop it merging its own work.
- Which audit log fields identify agent-driven events and link them to a session?
- Give one approval you would remove to speed delivery without adding meaningful risk.
