## What this domain tests
This is the heaviest domain. It covers giving an agent exactly the tools it needs, connecting MCP servers safely, running the agent in the right context (local CLI, CI runner, or cloud agent), and making its actions fail safely and stay traceable. Expect artifact-reading questions: agent YAML, MCP JSON, CLI flags and setup workflows.

## Key concepts

### Select and configure agent tools
Where custom agent profiles live:

| Level | Location |
|---|---|
| Repository | `.github/agents/NAME.agent.md` (or `.md`) |
| Organization | `agents/` folder in the org's `.github` or `.github-private` repository |
| Enterprise | `agents/` in the `.github-private` repository of the org chosen in enterprise settings |
| Personal (CLI) | `~/.copilot/agents/` |

Frontmatter you must recognize:

| Key | Notes |
|---|---|
| `description` | **Required** |
| `name` | Optional display name |
| `tools` | List or comma-separated string. Omitted or `["*"]` = all tools; `[]` = none |
| `mcp-servers` | MCP servers in **YAML**, inside the agent file. Not used by IDE agents |
| `target` | `vscode` or `github-copilot`. Unset = both |
| `model` | Unset = default model |
| `disable-model-invocation` | `true` = the agent must be picked manually (replaces the retired `infer: false`) |
| `user-invocable` | `false` = only callable programmatically, not from the picker |
| `metadata` | Name/value strings. Not used by IDE agents |

- The prompt body (the Markdown below the frontmatter) is limited to **30,000 characters**.
- On GitHub.com, `handoffs` and `argument-hint` are **ignored**.
- Unknown tool names are silently ignored.

Tool aliases (case-insensitive):

| Alias | Also accepted | Purpose |
|---|---|---|
| `read` | `Read`, `NotebookRead` | Read file contents |
| `edit` | `Edit`, `MultiEdit`, `Write`, `NotebookEdit` | Change files |
| `search` | `Grep`, `Glob` | Search the **repository** (not the web) |
| `execute` | `shell`, `Bash`, `powershell` | Run shell commands |
| `agent` | `custom-agent`, `Task` | Invoke another custom agent |
| `web` | `WebSearch`, `WebFetch` | Not applicable to Copilot in the cloud today |
| `todo` | `TodoWrite` | Not applicable in the cloud (VS Code supports it) |

```markdown
---
name: test-fixer
description: Fixes failing unit tests without touching production config.
tools: ["read", "search", "edit", "execute", "tickets/get_ticket"]
---
Only edit files under src/ and tests/. Run `npm test` before finishing.
```

**Tool permissions in Copilot CLI:**
- `--allow-tool` / `--deny-tool` take patterns such as `shell(git:*)`, `shell(npm test)`, `write`, `read(.env)`, `url(github.com)`, `MyMCP(create_issue)` or `MyMCP`.
- **Deny always wins**, even over `--allow-all`.
- `--available-tools` and `--excluded-tools` control which tools the model can **see** at all.
- In `-p` (prompt) mode, anything not pre-approved is denied automatically.

### Configure MCP servers
| Where | Format |
|---|---|
| Repo **Settings → Copilot → MCP servers** (used by cloud agent *and* code review) | JSON with a top-level `mcpServers` |
| Custom agent file | YAML `mcp-servers:` in the frontmatter |
| Copilot CLI | `~/.copilot/mcp-config.json` (user), `.mcp.json` or `.github/mcp.json` (workspace, trusted folder only), `--additional-mcp-config` (one session). The CLI does **not** read `.vscode/mcp.json` |

```json
{
  "mcpServers": {
    "tickets": {
      "type": "local",
      "command": "npx",
      "args": ["-y", "@contoso/tickets-mcp"],
      "env": { "TICKETS_TOKEN": "$COPILOT_MCP_TICKETS_TOKEN" },
      "tools": ["get_ticket"]
    },
    "docs": { "type": "http", "url": "https://mcp.example.com/mcp", "tools": ["*"] }
  }
}
```

Reusing `.vscode/mcp.json` on GitHub: add a `tools` key to each server and replace `inputs` or `envFile` with `env`.

Cloud agent rules:
- `tools` is **required**.
- `type` is `local`/`stdio` (needs `command` and `args`) or `http`/`sse` (needs `url`, with optional `headers`).
- Secrets come from **Agents** secrets/variables whose names start with `COPILOT_MCP_`.
- Allowed reference forms: `$VAR`, `${VAR}`, `${VAR:-default}`. Only the agent YAML also accepts `${{ secrets.X }}` and `${{ vars.X }}`.
- **Tools only.** MCP resources and prompts aren't supported, and neither are remote servers that need **OAuth**.
- Copilot uses MCP tools **without asking for approval**, so keep the `tools` list tight.
- Configs load in order (built-in servers → agent `mcp-servers` → repository settings); each layer can override the one before.

**GitHub MCP server:**
- In cloud agent it is on by default, **read-only**, and uses a token scoped to the current repository.
- Remote endpoint: `https://api.githubcopilot.com/mcp/`, with OAuth by default or a PAT.
- Default toolsets are `repos`, `issues` and `pull_requests`. Others, such as `actions` or `code_security`, are enabled with the `X-MCP-Toolsets` header.
- The `/readonly` path keeps the server read-only.
- To widen cloud agent access, store a PAT as `COPILOT_MCP_GITHUB_PERSONAL_ACCESS_TOKEN`.

```json
{ "mcpServers": { "github-mcp-server": {
  "type": "http", "url": "https://api.githubcopilot.com/mcp/readonly",
  "tools": ["*"], "headers": { "X-MCP-Toolsets": "repos,issues,pull_requests,actions" } } } }
```

**MCP registries and allowlists (governance):**
- The **MCP servers in Copilot** policy is **disabled by default** for Copilot Business and Enterprise.
- **Registry URL:**
  - The enterprise (AI controls → MCP) or the organization (Copilot → Policies) sets an MCP Registry URL plus **Allow all** or **Registry only**.
  - Enforcement matches servers by name/ID. Enterprise policy overrides organization policy, and *Registry only* beats *Allow all*. The feature is in public preview.
  - The registry must implement the v0.1 API, for example a self-hosted open-source registry or Azure API Center.
- **Enterprise allowlist (recommended):**
  - `managed-settings.json` defines `allowedMcpServers` and `deniedMcpServers`, matched by name, `serverUrl` or `serverCommand`.
  - Evaluation order: built-in servers are always allowed → any deny match blocks → if an allowlist exists, the server must match it.
  - These lists don't cover MCP servers defined in custom agent profiles. Use the firewall to block those.
- The **firewall allowlist** controls network egress, which is a different job from the MCP allowlist.

### Integrate agents within development environments
| Execution context | Key traits |
|---|---|
| Copilot CLI (local) | Your machine and credentials. Approval prompts. **Trusted directory** prompt at start (don't launch from `$HOME`) |
| CLI in a workflow | Non-interactive `-p` with `--no-ask-user`. Token supplied by the workflow. Ephemeral runner |
| Cloud agent on GitHub Actions | Ephemeral runner, **firewall**, `copilot-setup-steps.yml`, one repository, 59-minute session limit |
| Cloud sandbox (Copilot in the cloud) | Can span repositories in one org. No Actions setup steps or self-hosted runners. Secrets only, no variables |

**Repository and branch scope:**
- Actions-based sessions work in a single repository.
- The built-in GitHub MCP token is read-only and limited to that repository.
- Copilot cannot run `git push` itself. It pushes only to its own `copilot/…` branch, or to the PR branch it was asked to update.
- A ruleset can block Copilot's PRs. Admins can add Copilot to a ruleset **bypass** list.

**Invoke from CI:**

```yaml
permissions: { contents: read }
jobs:
  summarize:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: npm install -g @github/copilot
      - env: { COPILOT_GITHUB_TOKEN: "${{ secrets.COPILOT_PAT }}" }  # fine-grained PAT with "Copilot Requests"
        run: |
          copilot --agent=reviewer -p "Summarize risky changes into summary.md" \
            --allow-tool='shell(git:*)' --allow-tool=write --no-ask-user
          cat summary.md >> "$GITHUB_STEP_SUMMARY"
```

- **Tokens** are checked in this order: `COPILOT_GITHUB_TOKEN` → `GH_TOKEN` → `GITHUB_TOKEN`. Classic `ghp_` PATs are not supported.
- **Org-owned repositories** can use `GITHUB_TOKEN` instead, with `permissions: copilot-requests: write`, if the org's billing policy allows the CLI.
- The docs also point to **GitHub Agentic Workflows** as the higher-level option.

**Autonomous branches and PRs:**
- Assign an issue to Copilot. You'll see 👀, then a draft PR.
- In the CLI, run `/delegate` or prefix a prompt with `&`.
  - Copilot offers to commit unstaged changes to a new branch, then the cloud agent opens a draft PR.
  - The PR targets the current branch unless you pass `--base`.

**Environment-specific constraints:** `.github/workflows/copilot-setup-steps.yml`

```yaml
name: "Copilot Setup Steps"
on: workflow_dispatch          # ordinary workflow, so you can test it from the Actions tab
jobs:
  copilot-setup-steps:         # job name MUST be exactly this
    runs-on: ubuntu-latest     # or a larger-runner label / ARC scale set
    permissions: { contents: read }
    timeout-minutes: 30        # max 59
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with: { node-version: "22", cache: npm }
      - run: npm ci
```

- The file takes effect only from the **default branch**.
- Only these keys are honored: `steps`, `permissions`, `runs-on`, `services`, `snapshot`, `timeout-minutes`.
- A failing step (non-zero exit) skips the remaining steps, and Copilot starts with the environment as it is.
- Checkout `fetch-depth` is overridden.
- **Runners:**
  - Ubuntu x64 and Windows 64-bit only (no macOS).
  - Self-hosted runners should be ephemeral (ARC) and need the firewall **disabled**.
- **Firewall:**
  - The recommended allowlist is on by default, and you can add custom domains or URLs.
  - It applies to processes the agent starts through its Bash tool. It does **not** apply to MCP servers or to setup steps.
  - Blocked requests appear as a warning in the PR.

### Operate agents with safe execution paths and robust error handling
| Need | Mechanism |
|---|---|
| Error handling | `postToolUseFailure` hook adds recovery guidance; `errorOccurred` hook for diagnostics; workflow `continue-on-error`, `if: ${{ !cancelled() }}`; `steps.<id>.outcome` vs `conclusion` |
| Retries | Re-run failed jobs (`github.run_attempt` increments). For a stuck cloud agent session, unassign and reassign the issue, or post the same comment again. A stuck Actions session times out after an hour |
| Rollbacks | Nothing merges without a human. Revert the PR. **Stop session** keeps the commits already pushed, so close the PR or delete the branch if you don't want them |
| Escalation | Copilot can't approve or merge, so a human must. A hook `ask` decision is treated as **deny** in cloud agent. Firewall blocks surface in the PR |
| Traceability | Commits authored by Copilot and co-authored by the requester, signed, linked to session logs. Audit log `actor:Copilot` with `agent_session_id` |

## Exam traps
- `description` is the required frontmatter key, not `name`.
- `search` means repository search. `web` doesn't apply to cloud agent.
- `mcp-servers` is YAML in the agent profile. `mcpServers` is the JSON key.
- `server/tool` exposes one tool. `server/*` exposes all of that server's tools.
- Cloud agent MCP secrets must start with `COPILOT_MCP_` and live in **Agents** secrets.
- `copilot-setup-steps.yml` *prepares* the cloud agent environment. A workflow that runs `copilot -p` is separate CI automation.
- `--no-ask-user` prevents CI hangs on questions. It does not grant permissions.

## Try it
Build a least-privilege agent with one MCP tool (about 20 minutes).
1. Create `.github/agents/triage.agent.md` with `tools: ["read", "search", "tickets/get_ticket"]`. Merge it to the default branch.
2. In **Settings → Copilot → MCP servers**, add the `tickets` server (or any MCP server you can reach) with an explicit `tools` list and a `COPILOT_MCP_` secret.
3. Add `copilot-setup-steps.yml` that installs your dependencies. Run it once from the Actions tab.
4. Assign an issue to Copilot using the `triage` agent. In **View session**, open **Start MCP Servers** to confirm the server loaded.
5. Locally, run `copilot -p "list TODOs" --deny-tool='shell(rm:*)' --no-ask-user` and note what is denied.

**Docs:** [Custom agents configuration](https://docs.github.com/en/copilot/reference/custom-agents-configuration#tool-aliases) · [Configure MCP servers for your repository](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/configure-mcp-servers#validating-your-mcp-configuration) · [Configure the agent environment](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/customize-the-agent-environment) · [Automate with Copilot CLI and Actions](https://docs.github.com/en/copilot/how-tos/copilot-cli/automate-copilot-cli/automate-with-actions)

## Self-check
- What happens to an agent whose profile omits `tools`? What about `tools: []`?
- Which three things must a cloud agent MCP entry have to load a local server?
- How do you give cloud agent write access through the GitHub MCP server, and why is it read-only by default?
- What's the difference between *Registry only*, an enterprise `allowedMcpServers` list, and the firewall allowlist?
- Which six keys are honored in the `copilot-setup-steps` job, and what happens when a setup step fails?
