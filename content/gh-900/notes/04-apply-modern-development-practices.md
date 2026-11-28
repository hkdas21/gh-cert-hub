## What this domain tests
Automation and AI tooling at a "what is it and when do I use it" level (10–15%): what GitHub Actions can do, how GitHub Copilot helps (suggestions, chat, agent mode, the cloud agent, multiple models), how Copilot plans for individuals differ from Business and Enterprise, how Codespaces and dev containers work, and when the lightweight github.dev editor is enough.

## Key concepts
### GitHub Actions
- A **CI/CD and automation platform** built into GitHub: build and test every pull request, deploy merged code, or automate repository chores such as labeling new issues.
- Workflows are triggered by **events** (push, pull request opened, issue created), on a **schedule**, **manually**, or through the REST API.

| Component | What it is |
|---|---|
| Workflow | Automated process defined in a YAML file under `.github/workflows/`; a repository can have many |
| Event | Activity that triggers a workflow run |
| Job | Set of steps that run on the **same runner**; jobs run in **parallel** by default unless one depends on another |
| Step | A shell command/script or an action, run in order |
| Action | Reusable unit of automation; find them in GitHub Marketplace or write your own |
| Runner | Machine that runs a job: GitHub-hosted Ubuntu, Windows or macOS (fresh VM each run), larger runners, or **self-hosted** |

```yaml
name: Welcome
on:
  issues:
    types: [opened]
jobs:
  greet:
    runs-on: ubuntu-latest
    steps:
      - run: echo "Thanks for opening an issue!"
```

- Billing: free for standard GitHub-hosted runners in **public** repositories and for self-hosted runners; private repositories draw on the plan's monthly included usage.

### GitHub Copilot: what it does
- An AI assistant that **suggests code as you type**, answers questions about a codebase, **reviews changes** and **works on tasks you assign it**.
- Capability groups: **Assistive** (inline suggestions, next edit suggestions, chat, explanations — you accept each suggestion), **Agentic** (you give a goal; Copilot plans, edits files, runs tools and prepares work for review), **Customizations** (custom instructions, prompt files, agent skills, custom agents, MCP servers) and **external agents, models and tools**.

| Copilot experience | Where | What happens |
|---|---|---|
| Inline suggestions | IDE | Real-time completions and next edit suggestions |
| Copilot Chat | IDE, GitHub.com, GitHub Mobile, Windows Terminal | Ask, explain, refactor, fix |
| **Agent mode** | IDE (for example VS Code) | Copilot works through multi-step tasks in your workspace: plans, edits several files, runs tools, iterates |
| **Copilot cloud agent** (formerly *coding agent*) | GitHub.com | Assign an issue to Copilot or start a task from the **Agents** tab; it works in a GitHub-hosted sandbox, pushes to a branch and opens a **pull request** for your review; steer it with `@copilot` comments |
| Copilot code review | Pull requests | Request Copilot as a reviewer to get comments and suggested fixes |
| Copilot CLI and the Copilot app | Terminal and the standalone Copilot app | Included in all Copilot plans |

- **Multi-model support:** Copilot offers models from several providers (OpenAI, Anthropic, Google, Microsoft, xAI and others). You can pick a model or use **Auto** model selection. Available models depend on your plan and client; Copilot Free and Copilot Student use auto selection only; organization and enterprise owners can enable or restrict models.
- The cloud agent needs a paid plan; for Business and Enterprise an administrator must enable it first. It is not available in repositories owned by managed user accounts. Third-party coding agents can also be enabled.
- You remain responsible for reviewing everything Copilot produces.

### Copilot plans
| Plan | Who it is for | Price (USD) | Key differences |
|---|---|---|---|
| Copilot Free | Individuals without Copilot from an organization | $0 | Limited features; up to 2,000 inline completions a month; auto model selection only |
| Copilot Student | Verified students | $0 | Auto model selection; excludes third-party agents |
| Copilot Pro | Individuals | $10/month (free for eligible teachers and popular open source maintainers) | A selection of models, monthly allowance of AI credits, cloud agent |
| Copilot Pro+ | AI power users | $39/month | Everything in Pro, access to premium models, larger AI-credit allowance |
| Copilot Max | High-volume individuals | $100/month | Largest individual allowance, priority access to premium models |
| Copilot Business | Organizations and enterprises | $19 per granted seat/month | Central seat management and **policy control**, shared pool of AI credits |
| Copilot Enterprise | Enterprises on GitHub Enterprise Cloud | $39 per granted seat/month | Everything in Business, larger credit pool, priority access to new models and features |

- Organization plans add admin controls: who gets a seat, which features and models are allowed, files Copilot must not see (content exclusion), usage data and audit logs.
- Members get Copilot through an organization only after an admin **assigns a seat**. Copilot is not available for GitHub Enterprise Server.

> **Note:** Plan names, prices and allowances change often. Check the plans page before your exam and focus on the pattern: *individual plans* vs *Business* (organization policy) vs *Enterprise* (Business + more, requires Enterprise Cloud).

### GitHub Codespaces and dev containers
- A **codespace** is a cloud-hosted development environment: a Docker container on a virtual machine (from 2 cores/8 GB RAM/32 GB storage up to 32 cores/128 GB/128 GB). It always runs **Linux**.
- Open it in the browser, in VS Code, or with GitHub CLI. Create one from a template or from any branch or commit.
- Personal accounts get a free monthly quota (for example 120 core hours and 15 GB storage on GitHub Free). Organizations on Team or Enterprise can pay for members' codespaces.

| Configure with | Purpose |
|---|---|
| `.devcontainer/devcontainer.json` (or `.devcontainer.json` at the root) | Shared **customization** for everyone: tools, runtimes, extensions, ports, features |
| `Dockerfile` or `image` in devcontainer.json | Base image for the container |
| `.devcontainer/<name>/devcontainer.json` | Offer several configurations (only one folder level deep) |
| Dotfiles repository + Settings Sync | Personal **personalization**: shell aliases, themes, editor settings |

```json
{
  "name": "My project",
  "build": { "dockerfile": "Dockerfile" },
  "features": {}
}
```

- No configuration? GitHub uses the **default dev container image** with many languages and tools (Python, Node, Java, Go, .NET and more).
- After changing the configuration, **rebuild the container** (`Codespaces: Rebuild Container` or `gh codespace rebuild`). Files outside `/workspaces` are cleared by a rebuild.

### github.dev (VS Code for the Web) vs Codespaces
Open github.dev by pressing `.` on any repository or pull request (`>` opens a new tab) or by changing `github.com` to `github.dev` in the URL.

| | github.dev | GitHub Codespaces |
|---|---|---|
| Cost | Free | Free monthly quota, then billed |
| Start-up | Instant | Minutes to assign a VM and build the container |
| Compute and terminal | **None** — cannot build, run or debug | Dedicated VM with a full terminal |
| Extensions | Only web extensions | Most VS Code Marketplace extensions |
| Best for | Quick edits, reviewing and committing small changes | Real development work and running the app |

- github.dev runs in the browser sandbox, does not clone the repository, keeps unsaved work in browser storage until you commit, and requires you to be signed in.

## Exam traps
- Workflows must be in `.github/workflows/`; jobs are parallel unless dependencies are declared.
- Need a terminal or to run tests? **Codespaces**, not github.dev.
- Codespaces run Linux containers even if your laptop runs Windows or macOS.
- `devcontainer.json` is for team-wide settings; personal preferences belong in dotfiles or Settings Sync.
- Copilot Enterprise requires GitHub Enterprise Cloud; Copilot Free is only for individuals without organization-provided Copilot.
- The cloud agent always delivers a **pull request** — it never merges on its own — and it only sees issue comments made before assignment.
- Agent mode runs in your IDE; the cloud agent runs on GitHub in a cloud sandbox.

## Try it
**Mini project: automate, edit and code in the cloud (20 min)**
1. Add the `Welcome` workflow above as `.github/workflows/welcome.yml`, open an issue, and watch the run on the **Actions** tab.
2. Press `.` on the repository to open github.dev. Edit the README and use **Source Control → Commit & Push**. Notice there is no terminal.
3. From **Code → Codespaces**, create a codespace. In the Command Palette run **Codespaces: Add Dev Container Configuration Files**, pick a definition, then **Rebuild Container**.
4. If you have Copilot, ask Copilot Chat to explain `welcome.yml`. On a paid plan, assign a small issue to Copilot and review the pull request it opens.
5. Stop or delete the codespace so it does not use your quota.

**Docs:** [Understanding GitHub Actions](https://docs.github.com/en/actions/get-started/understand-github-actions) · [Using VS Code for the Web from GitHub](https://docs.github.com/en/codespaces/the-githubdev-web-based-editor) · [Introduction to dev containers](https://docs.github.com/en/codespaces/setting-up-your-project-for-codespaces/adding-a-dev-container-configuration/introduction-to-dev-containers) · [Get started with Copilot agents on GitHub](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/overview) · [Plans for GitHub Copilot](https://docs.github.com/copilot/get-started/plans)

## Self-check
- Name the six building blocks of GitHub Actions and how they relate.
- When is GitHub Actions usage free?
- How does agent mode differ from the Copilot cloud agent?
- What does "multi-model support" mean for a Copilot user, and who can restrict models?
- Which Copilot plan gives an organization policy control, and which one requires GitHub Enterprise Cloud?
- What file defines a dev container, and where can it live?
- Customization vs personalization: which tool handles each in Codespaces?
- Give three reasons to choose Codespaces over github.dev.
