## What this domain tests
The biggest slice of the exam (25–30%). You must explain why teams use version control, separate **Git** (the tool) from **GitHub** (the platform), use core Git vocabulary correctly, and know the account and plan options. You also need the GitHub flow, everyday Markdown, and when GitHub Desktop or GitHub Mobile is the right client.

## Key concepts
### Version control fundamentals
- A **version control system (VCS)** records every change to a project: *what* changed, *who* changed it, *when*, and *why*. Any earlier version can be recovered.
- Git is a **distributed** VCS: every clone holds the full project and its full history, so you do not need a constant connection to a central server.
- Benefits to remember: a transparent history, safe experiments on branches, parallel work across time zones, easier review, and a quick way back when something breaks.

| | Git | GitHub |
|---|---|---|
| What it is | Open source distributed version control system | Cloud platform that hosts Git repositories |
| Where it runs | Locally: command line or a GUI | GitHub.com (web), GitHub Desktop, GitHub Mobile, GitHub CLI, APIs |
| What it gives you | Commits, branches, merges, history | Issues, pull requests, code review, Actions, Projects, Marketplace, security features |
| Works offline? | Yes | No — it is a hosted service |

### Key Git concepts
| Term | Meaning |
|---|---|
| Repository | All files and folders of a project plus each file's revision history |
| Commit | A snapshot saved to history, with an author and a message |
| Branch | An independent line of development inside one repository |
| Default branch | The first branch; named `main` by default. Shown to visitors, checked out on clone, and the base for new pull requests |
| Merge | Apply the changes from one branch to another |
| Clone | Local copy of a repository including all history and branches |
| Remote | A repository stored on GitHub rather than on your computer |
| Fork | A new repository copied from an "upstream" repository under another account |

```bash
git clone https://github.com/OWNER/REPO.git   # copy a remote repository
git branch my-branch                          # create a branch
git checkout my-branch                        # switch to it
git status                                    # untracked / modified / staged
git add file1.md                              # stage (step 1)
git commit -m "Fix typo in setup guide"       # snapshot staged changes (step 2)
git push --set-upstream origin my-branch      # upload commits to GitHub
git pull                                      # bring remote changes down
git merge feature-a                           # combine lines of development
```

> **Tip:** Staging and committing are separate on purpose: `git add` chooses what goes into the next snapshot, `git commit` records it. Nothing reaches GitHub until you `git push`.

### GitHub accounts, organizations and enterprises
| Account type | Key facts |
|---|---|
| Personal account | Your identity on GitHub. Owns repositories, packages and projects; every action is attributed to it. Uses GitHub Free or GitHub Pro. |
| Managed user account | Created for you by an enterprise using Enterprise Managed Users. Cannot create public content or contribute outside the enterprise. |
| Organization | Shared account for many people. **You cannot sign in to an organization** — members sign in with their own user accounts. Uses roles and teams. |
| Enterprise account | Comes with GitHub Enterprise Cloud or Server. Centrally manages policy and billing for multiple organizations. |

A *machine user* is a user account created to automate activity (for example, CI).

| Plan | Who | Highlights |
|---|---|---|
| GitHub Free (personal) | Individuals | Unlimited public and private repos; private repos get a limited feature set; Codespaces and Actions monthly quotas |
| GitHub Pro | Individuals | Advanced tools in private repos: protected branches, code owners, required reviewers, wikis, Pages, insights graphs |
| GitHub Free (organization) | Teams | Team access controls; limited features on private repos |
| GitHub Team | Organizations | Advanced private-repo tools, option to buy GitHub Code Security and GitHub Secret Protection |
| GitHub Enterprise | Large organizations | Cloud (hosted by GitHub) or Server (self-hosted); SAML SSO, SCIM provisioning, internal repositories, enterprise account; Cloud adds Enterprise Managed Users, audit log streaming and a 99.9% uptime SLA |

### GitHub flow
A lightweight, branch-based workflow that works from the web UI, Git, GitHub CLI or GitHub Desktop.

1. **Create a branch** from the default branch with a short, descriptive name (for example `add-code-of-conduct`).
2. **Make changes**, then commit and push. Keep each commit an isolated, complete change with a clear message.
3. **Open a pull request** describing what and why. Use a *draft* pull request for early feedback, and link the issue it solves.
4. **Address review comments**; new pushes update the pull request automatically. Failed checks show up on the pull request.
5. **Merge** once approved. Branch protection can block the merge until required reviews or checks pass.
6. **Delete the branch.** The pull request and commit history stay, and the branch can be restored.

### Markdown for clear communication
| You want | Write |
|---|---|
| Heading | `# H1`, `## H2`, `### H3` |
| Bold / italic / strikethrough | `**bold**`, `_italic_`, `~~gone~~` |
| Inline code / code block | single backticks / triple backticks with a language |
| Link / image | `[text](url)` / `![alt text](path.png)` |
| Lists | `-` or `*` for bullets, `1.` for numbered |
| Task list | `- [ ] todo` and `- [x] done` |
| Quote | `> quoted text` |
| Mention / reference | `@user` or `@org/team`; `#123` links an issue or PR |
| Emoji | `:+1:` |
| Alert (callout) | `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]` |
| Hidden comment | `<!-- not rendered -->` |

```markdown
## Release checklist
- [x] Update the changelog
- [ ] Ask @octo-org/docs for review
> [!WARNING]
> Do not merge before #42 is closed.
```

- In issues, pull requests and discussions a single line break renders as a new line; in a `.md` file you need two trailing spaces, a backslash, or `<br/>`.
- A mention only notifies people who can read the repository (and, for organization repositories, organization members).
- Escape Markdown characters with `\`. Footnotes are not supported in wikis.

### GitHub Desktop and GitHub Mobile
| Client | Reach for it when… | Facts |
|---|---|---|
| GitHub Desktop | You want Git through a GUI: clone, branch, commit selected lines, add co-authors, push, check out a pull request | Free and open source; Windows and macOS; pair it with an editor such as VS Code |
| GitHub Mobile | You are away from your desk: triage notifications, read and review issues and pull requests, edit files in a pull request, approve sign-ins and 2FA, ask Copilot Chat | Android and iOS; push notifications for mentions, assignments, review requests and deployment approvals |
| Git command line | You need every Git feature or want to script it | Installed locally |

## Exam traps
- **Git ≠ GitHub.** Git tracks history locally; GitHub hosts repositories and adds collaboration. Git does not need GitHub.
- `git commit` is local; only `git push` updates GitHub. `git add` alone records nothing in history.
- You never "log in to" an organization or an enterprise — only to a user account.
- An *organization* groups people and repositories; an *enterprise account* groups organizations.
- `main` is only the default name — the default branch can be renamed or changed.
- In GitHub flow you merge **pull requests**, not branches pushed straight to `main`.
- GitHub Desktop is a Git client, not a code editor; GitHub Mobile is for triage and review on the go.
- A line break that looks right in an issue comment may collapse in a `.md` file.

## Try it
**Mini project: first pass through GitHub flow (15 min)**
1. Create a repository named `hello-world` and select **Add a README file**.
2. Create a branch `readme-edits` from `main` using the branch dropdown.
3. Edit `README.md` on the branch: add a heading, a task list, a table, a link and a `> [!TIP]` alert. Commit with a descriptive message.
4. Open a pull request from `readme-edits` into `main`. In the description, explain the change and use a task list. Check the **Files changed** tab.
5. Merge the pull request, then delete the branch. Notice the **Restore branch** button.
6. Optional: clone the repository with GitHub Desktop or `git clone`, commit a second change locally, and push it.

**Docs:** [Hello World](https://docs.github.com/en/get-started/using-github/hello-world) · [GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow) · [Basic writing and formatting syntax](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax) · [About GitHub Desktop](https://docs.github.com/en/desktop/overview/about-github-desktop)

## Self-check
- What makes Git a *distributed* version control system, and why does that help teams in different time zones?
- Name three things GitHub adds on top of Git.
- What is the difference between staging, committing and pushing?
- Which branch do visitors see first, and what is it called by default?
- Why can't you sign in to an organization account?
- Which plan do you need for internal repositories and Enterprise Managed Users?
- List the six steps of GitHub flow in order.
- How do you write a task list and an alert in Markdown?
- When would you pick GitHub Mobile over GitHub Desktop?
