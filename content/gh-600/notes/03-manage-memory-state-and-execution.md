## What this domain tests
Continuity. What does the agent know right now, what persists between sessions, how do you resume work without redoing or contradicting earlier decisions, and how do you keep context fresh when several tools and agents touch the same repository?

## Key concepts

### Implement agent memory strategies
| Memory type | GitHub implementation | Use it for | Watch out for |
|---|---|---|---|
| **Short-term** | The session's context window. In the CLI, `/context` shows token usage and `/compact [FOCUS]` summarizes history | Working through the current task | Fills up and drifts during long sessions |
| **Long-term** | **Copilot Memory**, custom instructions, agent skills | Conventions and preferences that stay true over time | Facts go stale as the code changes |
| **External** | Issues, PR descriptions and comments, commits, workflow artifacts, files, MCP data sources | Decisions that humans or other agents must see and audit | Must be written deliberately |

**Copilot Memory**
- **Two types of memory:**
  - *Repository-level facts* describe the codebase and are shared with collaborators. They are not pooled across repositories.
  - *User-level preferences* follow you from repository to repository.
- **Where it's used:** cloud agent, Copilot CLI, code review, Agentic Autofix, the Copilot app, Mobile, and Copilot in Slack and Teams.
- **Freshness check:** before a fact is used, its citations are checked against the **current branch**.
- **Expiry:**
  - The default is **90 days**. The clock starts when the memory is created and resets only when Copilot upvotes the memory; simply retrieving it doesn't reset anything.
  - Organization and enterprise owners can set repository-fact expiry anywhere from **7 to 180 days**. If both set a value, the lower one applies.
- **Defaults:**
  - User preferences are on for Pro, Pro+ and Max. They stay off for Business and Enterprise until an owner enables the policy.
  - Repository memory follows the organization setting, which defaults to all repositories. A repository admin can turn it off for a single repository.
- **Reset:**
  - Users with write access can delete repository facts.
  - On Business and Enterprise, administrators can also delete users' preferences.

**Scope memory to the task.** Give the agent only what is relevant:
- Path-specific instructions: `.github/instructions/NAME.instructions.md` with `applyTo: "src/payments/**"`.
  - Use `excludeAgent: "code-review"` or `"cloud-agent"` to keep a file away from one agent.
- `AGENTS.md`: the **nearest** file in the directory tree takes precedence.
- Agent skills: a skill's `SKILL.md` is injected **only when relevant**, based on its `description`.
- Custom subagents in the CLI don't receive repository instructions by default. Opt in with `include-custom-instructions: true`.

```markdown
---
applyTo: "src/payments/**"
excludeAgent: "code-review"
---
Payment changes need idempotency keys and tests for retries and refunds.
```

### Persist agent state and manage context drift
**Copilot CLI session state** (under `~/.copilot`, or `COPILOT_HOME` if set):

| Path | Holds |
|---|---|
| `session-state/<session-id>/events.jsonl` | The event log for one session, plus its plans, checkpoints and tracked files. This is what makes resume possible |
| `session-store.db` | SQLite database for cross-session data such as checkpoint indexing and search |
| `logs/process-{timestamp}-{pid}.log` | One log file per session |
| `settings.json` | User settings. `config.json` holds internal state such as trusted folders |
| `mcp-config.json`, `agents/`, `skills/`, `hooks/` | User-level MCP servers, agents, skills and hooks |

**Resuming without redoing work:**

```bash
copilot -n auth-refactor                   # name the session
copilot --continue                         # most recent session in this directory
copilot --resume=auth-refactor             # by ID, ID prefix or exact name
copilot -p "next step" --resume=<id>       # -p runs print a --resume=<id> hint at the end
```

- Inside a session, `/resume` switches between sessions and `/session` shows info, checkpoints, the plan and files.
- On resume, approvals you granted for the session are restored. Approvals granted for a directory are not.
- **Durable artifacts beat hidden memory:**
  - Write the approved plan into the issue or PR.
  - Record decisions in PR comments.
  - Hand results between jobs with artifacts and job outputs (`$GITHUB_OUTPUT`).
- **Cloud agent continuity:**
  - `@copilot` on an open PR continues on **that PR's branch**.
  - Follow-up interactions on the PR use the **same version** of the custom agent profile.

**Detecting and correcting drift:**

| Signal of drift | Correction |
|---|---|
| The agent cites files or APIs that have since changed | Make it re-read the files; Copilot Memory re-validates citations against the current branch |
| The context is bloated and old decisions are forgotten | `/compact [FOCUS]`, or start a fresh session seeded with the written plan |
| The session wanders off scope | **Steer** the running session, or **Stop session** and re-plan |
| The agent stops before the success criteria are met | An `agentStop` hook returns `"decision": "block"` with a reason, which forces another turn. The CLI overrides the hook after 8 blocks in a row |
| Each session starts from the wrong assumptions | A `sessionStart` hook adds `additionalContext`, for example the current release branch |

### Ensure continuity of agent memory and state across tools and environments
- **Share state through the repository.**
  - Cloud agent and Copilot CLI both read repository-wide instructions, path-specific instructions and `AGENTS.md`. Code review reads repository and path-specific instructions too.
  - The repository MCP configuration is **shared by cloud agent and code review**.
- **Prevent conflicting context.** Know which source wins:

| Conflict | Winner |
|---|---|
| Instructions | All relevant sets are sent to the model. On conflict: personal, then repository, then organization |
| Custom agents with the same name (GitHub.com) | Repository, then organization, then enterprise. The lowest level wins |
| Custom agent with the same ID (CLI) | The personal `~/.copilot/agents/` agent wins over the project agent |
| Skills with the same name (CLI) | The project skill wins over the personal skill |
| MCP servers with the same name (CLI) | Project `.mcp.json` / `.github/mcp.json` wins over `~/.copilot/mcp-config.json` |

- **Prevent stale context.** Know which version each component reads:
  - `copilot-setup-steps.yml` and cloud agent hooks take effect **from the default branch**.
  - Custom agent profiles use the latest version on the task's repository and branch.
  - Code review reads instructions and skills from the PR's **head** branch.
  - Memories expire and are re-validated before use.
  - In CI, give each job its own `COPILOT_HOME` so runs don't share or inherit state by accident.

## Exam traps
- Copilot Memory is **not** session persistence. `--resume` restores a session, and Memory stores durable facts.
- Memory is not a secret store. Never put credentials in memories, instructions or prompts.
- Reading a memory does not extend its life. Only Copilot upvoting it resets the clock.
- `--continue` picks the most recent session in the current directory. `--resume` targets a specific ID or name.
- The repository memory setting defaults to all repositories; a repository admin can switch it off locally.
- Cloud agent sessions can be **archived but not deleted**. Chat data for Actions-based sessions is kept for 28 days. That 28-day figure is not memory expiry.

## Try it
Practice resumable, drift-resistant CLI work (about 15 minutes).
1. Start a named session: `copilot -n docs-cleanup`. Ask for a plan with `/plan` and approve it.
2. Exit the CLI. List `~/.copilot/session-state/`, then open the newest `events.jsonl` to see the recorded events.
3. Resume with `copilot --resume=docs-cleanup` and confirm it continues from the plan instead of starting again.
4. Run `/context`, then `/compact focus on remaining steps`, and compare token usage before and after.
5. Post the plan as a PR comment so a second agent or reviewer can pick it up without the session.

**Docs:** [Copilot CLI configuration directory](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-config-dir-reference) · [About Copilot Memory](https://docs.github.com/en/copilot/concepts/prompting-and-context/copilot-memory#how-memories-are-reinforced-and-retired) · [Copilot CLI command reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference#command-line-options)

## Self-check
- Which memory type fits "our API uses snake_case JSON", and which fits "the reviewer rejected approach A on Tuesday"?
- What resets a Copilot Memory expiry timer, and what range can owners configure?
- Where does the CLI store the event log that enables `--resume`?
- Name two hooks that help counter drift, and what each returns.
- A repository custom agent and an organization custom agent share a filename. Which one runs?
