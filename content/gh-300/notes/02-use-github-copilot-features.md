## What this domain tests
The largest domain (25–30%). You must know every Copilot surface — inline suggestions, Chat, plan/agent mode, Copilot Edits, MCP, subagents, Copilot CLI, the cloud agent, code review, Spaces, PR summaries — which plan includes what, and how admins govern features with policies, audit logs and the REST API.

## Key concepts

### Plans at a glance (late 2026)
Usage is metered in **GitHub AI Credits** (older training material talks about *premium requests*). All plans include Copilot CLI and the Copilot app.

| Plan | Price | Highlights |
|---|---|---|
| Copilot Free | $0 | 2,000 inline completions/month, Auto model only, limited agents; Chat on GitHub.com/Mobile; code review only "Review selection" in VS Code |
| Copilot Student | $0 (verified students) | AI-credit allowance, Auto model only, no third-party agents |
| Copilot Pro | $10/month | 1,000 base credits; selection of models; cloud agent; code review |
| Copilot Pro+ | $39/month | 3,900 base credits; premium models |
| Copilot Max | $100/month | 10,000 base credits; priority access to premium models |
| Copilot Business | $19/seat/month | 1,900 credits per user (pooled); org policies, content exclusion, audit logs |
| Copilot Enterprise | $39/seat/month | 3,900 credits per user (pooled); everything in Business plus enterprise-grade capabilities; designed for GitHub Enterprise Cloud |

- Free plans are only for individuals who don't get Copilot through an organization.
- An admin must **assign a seat** before an org member can use Copilot at the org's expense.
- PR summaries and the cloud agent are not available on Copilot Free.

### Use GitHub Copilot in the IDE

**Enable Copilot**

| IDE | How |
|---|---|
| VS Code | Sign in with GitHub during setup; required extensions install automatically |
| Visual Studio | Built in from 2022 17.10 (17.8/17.9 need the extension); add your GitHub account |
| JetBrains IDEs | Install the GitHub Copilot plugin from the Marketplace, restart, log in with a device code |
| Vim/Neovim | Install `github/copilot.vim` (Vim 9.0.0185+/Neovim 0.6+, Node.js 18+) |
| Eclipse / Xcode / Azure Data Studio | Marketplace plugin / GitHub Copilot for Xcode app / ADS extension |

**Trigger Copilot**

| Surface | How you use it |
|---|---|
| Inline suggestions | Ghost text as you type or from a comment; `Tab` accept, `Esc` dismiss, `Alt+]`/`Alt+[` cycle, `Ctrl+→` accept next word, `Ctrl+Enter` (VS Code) open more suggestions |
| Next edit suggestions | Predicts *where* and *what* the next edit is; `Tab` to jump and accept |
| Chat — ask mode | Questions about code and concepts; inline chat `Ctrl+I`/`Cmd+I`; quick chat |
| Plan mode | Copilot drafts an implementation plan before any code changes |
| Agent mode | Autonomous multi-step edits + terminal commands, iterating until done |
| Edit mode (Copilot Edits) | You pick a working set of files and accept/discard each proposed edit (VS Code, JetBrains) |
| Copilot CLI | Agent in the terminal (`copilot`) |
| Cloud agent | Assign an issue or prompt from the Agents tab; works in the cloud and opens a PR |

**Content exclusions (app knowledge)** — Repository *Settings → Copilot → Content exclusion*, one path per line:
```yaml
- "/src/some-dir/kernel.rs"
- "secrets.json"
- "*.cfg"
- "/scripts/**"
```
Business/Enterprise only. Full details in domain 6.

### Use GitHub Copilot CLI
- **What**: an agentic assistant in your terminal that answers questions, edits and runs code, and works with GitHub.com (issues, PRs, Actions) — without leaving the shell. Available on all plans; org members need the *Copilot CLI* policy enabled.
- **OS**: Linux, macOS, Windows (PowerShell and WSL).

| Install method | Command |
|---|---|
| npm (Node.js 22+) | `npm install -g @github/copilot` |
| WinGet | `winget install GitHub.Copilot` |
| Homebrew | `brew install --cask copilot-cli` |
| Install script (macOS/Linux) | `curl -fsSL https://gh.io/copilot-install` piped to `bash` |

- **Authenticate**: `/login` (or `copilot login`); headless: fine-grained PAT with the *Copilot Requests* permission in `COPILOT_GITHUB_TOKEN` → `GH_TOKEN` → `GITHUB_TOKEN` (precedence order). Classic PATs are not supported.
- **Modes**: interactive `copilot`; programmatic `copilot -p "…"` (runs then exits). `Shift+Tab` cycles standard → plan → autopilot.
- **Sessions**: `/resume` or `--resume`, `copilot --continue` (last session), `/clear`/`/new`, `/compact`, `/context`, `/usage`; `copilot --cloud` runs the session in a cloud sandbox.

| In-session shortcut | Purpose |
|---|---|
| `@path/file` | Add file contents as context |
| `#123` | Add an issue or PR |
| `!cmd` | Run a shell command directly, no model call |
| `/model`, `/agent`, `/mcp` | Switch model, pick a custom agent, manage MCP servers |
| `/plan`, `/delegate`, `/review`, `/fleet` | Plan first; delegate the change as an AI-generated PR; run the code review agent; run subagents in parallel |
| `/add-dir`, `/cwd` | Trust another directory; change working directory |
| `/init`, `/instructions` | Create or toggle custom instructions |
| `/permissions`, `/yolo` | Change approval mode (`/yolo` = allow all) |

```bash
copilot -p "Summarize this week's commits" --allow-tool='shell(git)'
copilot --allow-all-tools --deny-tool='shell(rm)' --deny-tool='shell(git push)'
```
- `--deny-tool` always beats `--allow-tool` / `--allow-all-tools`.
- **Scripts and files**: ask in natural language ("create a bash script that…", "commit the changes", "revert the last commit") and approve each tool use; Copilot reads `.github/copilot-instructions.md`, `*.instructions.md` and `AGENTS.md`.
- Built-in agents: Explore, Task, General purpose, Code review, Research, Rubber duck.

> **Warning:** The old *GitHub Copilot in the CLI* extension for GitHub CLI (`gh-copilot`) stopped working on Oct 25, 2025 and was replaced by the agentic Copilot CLI. Today `gh copilot` offers to install and then launches the new Copilot CLI.

### Agent mode, Copilot Edits, MCP, sessions and subagents
- **Agent mode**: available in VS Code, Visual Studio, JetBrains, Xcode, Eclipse; picks files, edits, runs commands, self-corrects. Each prompt consumes AI credits. Admins can disable it for IDEs (the Agent option then disappears).
- **Copilot Edits**: multi-file changes from one chat prompt, via edit mode (you control the working set and accept per file) or agent mode.
- **MCP** (Model Context Protocol): open standard to connect tools and data. Business/Enterprise policy *MCP servers in Copilot* is **disabled by default**. Cloud agent starts with the GitHub MCP server (read-only, current repo) and Playwright (localhost only); cloud agent and code review use MCP *tools* only.
- **Copilot cloud agent** (formerly *coding agent*; now part of the *Copilot in the cloud* experience) runs in a cloud sandbox or a GitHub Actions–based environment and works across GitHub.com, Mobile, the IDE and the CLI.
- **Agent sessions**: start from an issue (assign to Copilot → always a PR), the Agents tab or github.com/copilot; watch logs, steer with prompts, mention `@copilot` in PR comments to request changes. Copilot only sees issue comments that exist at assignment time. GitHub Actions–based sessions: single repo, one branch/one PR per task, max 59 minutes.
- **Subagents**: delegate a self-contained task to an agent with its **own context window**; the result returns to the main chat, keeping its context clean. In VS Code enable the `runSubagent` tool; Copilot can auto-delegate based on custom agents' `description`.

### Code review and coding assistance
- Request Copilot as a reviewer on a PR (all paid plans); also in VS Code, Visual Studio, JetBrains, Xcode, GitHub CLI and Mobile.
- Automatic reviews: personal setting, or a repository/organization **ruleset** rule *Automatically request Copilot code review* (options: *Review new pushes*, *Review draft pull requests*). Otherwise it reviews once — re-request manually.
- Review effort: Lite, Balanced (default), Max, or Adaptive. Model switching is not supported.
- Not reviewed: dependency manifests/lockfiles (e.g. `package.json`), log files, SVG files.
- Copilot's review leaves comments, not a counted approval (unless Copilot approvals are enabled).

### Spaces, Spark, PR summaries and review standards
- **Copilot Spaces**: curate context (repos, files, PRs, issues, notes, images, uploads) and chat grounded in it; GitHub sources stay in sync. Any Copilot license (incl. Free). Org spaces: admin/editor/viewer roles; personal spaces: private, specific users or public. Usable in the IDE through the GitHub MCP server.
- **GitHub Spark** (idea → app in natural language) is being retired: no new apps from Aug 4, 2026; export by Aug 31, 2026; deployed apps keep working.
- **PR summaries**: in the description or a comment, Copilot icon → *Summary*. Ignores existing description text (start blank); not in Free; always review it.
- **Review standards via files**: `.github/copilot-instructions.md` (repo-wide), `.github/instructions/*.instructions.md` with `applyTo` (and optional `excludeAgent: "code-review"` or `"cloud-agent"`), `AGENTS.md`. Code review reads them from the PR's **head** branch.

### Copilot Chat: commands, options, feedback, prompt files

| Type | Examples |
|---|---|
| Slash commands (VS Code) | `/explain`, `/fix`, `/tests`, `/fixTestFailure`, `/new`, `/clear`, `/help` |
| Slash commands (Visual Studio) | `/doc`, `/optimize`, `/explain`, `/fix`, `/tests` |
| Chat participants | `@workspace` (`@project` in JetBrains), `@terminal`, `@vscode`, `@github` |
| Chat variables | `#file`, `#selection`, `#function`, `#web` (with `@github`) |

- Options: change the model, attach images/PDFs, ask/plan/agent modes. Responses are non-deterministic.
- Limits: plan allowances and rate limits; latest Chat requires the latest VS Code; context windows are finite.
- Feedback: thumbs up/down on a response; the *References* list shows which files (including instructions) were used.
- **Prompt files** (`.github/prompts/*.prompt.md`, public preview): reusable prompts you *invoke on demand* (e.g. `/name` in JetBrains, attach in VS Code) — unlike custom instructions, which are added automatically.

### Manage organization-wide settings and policies
- Org: *Settings → Copilot → Policies / Models*; enterprise: *AI controls*. An enterprise setting overrides the org; "Let organizations decide" delegates.
- Multiple orgs, conflicting policies: usually **least restrictive** wins (e.g. Copilot CLI, cloud, code review, MCP) — but *suggestions matching public code* and the metrics API use the **most restrictive**.
- Code review policy must be enabled for org members; letting members **without** a license use it needs *AI credits paid usage* + the unlicensed-member sub-policy.
- Opt-in options: *user feedback collection*, *preview features*.
- **Audit log**: search `action:copilot` (settings, policies, seat events such as `copilot.cfb_seat_assignment_created`) and `actor:Copilot` (agent activity). 180-day retention — stream to a SIEM for longer. No local prompts.
- **REST API (Copilot user management)**:

| Endpoint | Use |
|---|---|
| `GET /orgs/{org}/copilot/billing` | Seat breakdown and policy settings |
| `GET /orgs/{org}/copilot/billing/seats` | List seats with `last_activity_at` |
| `POST/DELETE /orgs/{org}/copilot/billing/selected_users` | Add / cancel seats for users |
| `POST/DELETE /orgs/{org}/copilot/billing/selected_teams` | Add / cancel seats for teams |
| `GET /orgs/{org}/members/{username}/copilot` | One user's seat details |

Removed seats become *pending cancellation* until the end of the billing cycle. Tokens need `manage_billing:copilot` (or `read:org`/`admin:org`).

## Exam traps
- Prompt files = **on demand**; custom instructions = **automatic**.
- Agent mode (local IDE, interactive) vs cloud agent (GitHub-hosted, asynchronous, ends in a PR).
- A ruleset turning on *Review new pushes* can't be turned off by a user's personal setting.
- `--deny-tool` wins over any allow flag; `/yolo` = allow everything.
- Seat removal via API isn't instant — pending cancellation until cycle end.
- Copilot Free has no cloud agent, PR summaries or full code review.

## Try it
**Feature tour (20 min)**
1. In VS Code, accept an inline suggestion, cycle alternatives with `Alt+]`, accept one word with `Ctrl+→`.
2. Switch the chat to Plan, then Agent mode and ask for a small feature with tests; approve one terminal command.
3. Add `.github/copilot-instructions.md` with two rules; confirm it appears under *References*.
4. Install the CLI (`npm install -g @github/copilot`), run `copilot`, trust the folder, then try `/model`, `@README.md` and `/context`.
5. Open a PR and request Copilot as a reviewer; generate a PR summary.

**Docs:** [Install the Copilot extension](https://docs.github.com/en/copilot/how-tos/copilot-in-your-ide/set-up-copilot/install-copilot-extension) · [Using agent mode](https://docs.github.com/en/copilot/how-tos/copilot-in-your-ide/use-copilot-agents/use-agent-mode) · [Installing Copilot CLI](https://docs.github.com/en/copilot/how-tos/copilot-cli/set-up-copilot-cli/install-copilot-cli) · [CLI command reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference) · [Configure code review](https://docs.github.com/en/copilot/how-tos/copilot-on-github/set-up-copilot/configure-code-review) · [Create a PR summary](https://docs.github.com/en/copilot/how-tos/copilot-on-github/copilot-for-github-tasks/create-a-pr-summary)

## Self-check
- Which plans include the cloud agent, PR summaries and content exclusion?
- List four ways to install Copilot CLI and the token variables it reads, in order.
- How do you make Copilot review every push to PRs across an organization?
- What does a subagent buy you compared with doing the work in the main chat?
- Which audit log search shows agent activity, and how long are events kept?
- When two orgs disagree on the public-code policy, which setting applies to a user?
