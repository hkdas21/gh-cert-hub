## What this domain tests
How a healthy repository is put together and kept healthy (10–15%). Expect questions on the purpose and location of key files (README, LICENSE, CONTRIBUTING, CODEOWNERS, SECURITY), template repositories versus forks, adding files on the web or command line, and the visibility tools: Insights, stars, feature preview, dashboards and dependency data.

## Key concepts
### Key repository files
| File | Purpose | Where GitHub looks |
|---|---|---|
| `README.md` | What the project does, why it is useful, how to start, where to get help, who maintains it. Often the first thing a visitor reads | `.github/`, then root, then `docs/` (first match is shown) |
| `LICENSE` | Tells others what they may do with the code. **No license = default copyright**: nobody may reproduce, distribute or create derivative works | Root of the repository, for example `LICENSE`, `LICENSE.md` or `LICENSE.txt` |
| `CONTRIBUTING.md` | How to contribute. Linked when someone opens an issue or pull request, and shown as a *Contributing* tab and sidebar link | `.github/`, root or `docs/` |
| `CODEOWNERS` | People or teams responsible for paths; automatically requested for review | `.github/`, root or `docs/` (first one found is used) |
| `SECURITY.md` | Supported versions and how to report a vulnerability privately | Root, `docs/` or `.github/`; created from the **Security and quality** tab → *Security policy* |
| `CODE_OF_CONDUCT.md`, `SUPPORT.md`, `FUNDING.yml` | Community standards, where to get help, Sponsor button | Community health files |

- A README larger than 500 KiB is truncated. A public repository named exactly like your username shows its README on your **profile**.
- **Default community health files:** put them in a public repository named `.github` owned by your organization or personal account. They apply to every repository that has no file of its own. A LICENSE **cannot** be a default — it must live in each repository.

```text
# CODEOWNERS — the last matching pattern wins
*            @octo-org/maintainers
*.js         @js-owner
/docs/       @octo-org/docs-team
/scripts/    @alice @bob
```

- Code owners must have **write** access; a team must be visible and have explicit write access.
- The CODEOWNERS file on the pull request's **base branch** is the one that counts. Owners are not auto-requested on draft pull requests.
- With *Require review from Code Owners*, approval from **any one** listed owner is enough. Keep the file under 3 MB.

### Create and organize: templates and branches
- An admin turns on **Template repository** in Settings. Anyone with read access can then click **Use this template**.
- By default only the default branch is copied; tick **Include all branches** for the rest. Template branches have unrelated histories.

| | Repository from a template | Fork |
|---|---|---|
| History | Starts with a single commit | Full history of the parent |
| Link to the source | None — a new project | Stays connected to the upstream; open pull requests back |
| Contribution graph | Commits count | Commits to a fork do not count |
| Typical use | Kick off a new project quickly | Contribute to an existing project |

- Use **branches** for features and fixes, keep the default branch deployable, and protect it with branch protection or rulesets (see chapter 6).

### Add and manage files
| Method | Limits and notes |
|---|---|
| Web: **Add file → Create new file / Upload files** | Up to 25 MiB per file and 100 files at a time; every save is a commit |
| Command line (`git add`, `git commit`, `git push`) | Up to 100 MiB per file |
| Git Large File Storage (Git LFS) | Required for files larger than 100 MiB |

- When you edit on the default branch in the browser, choose **Create a new branch** and open a pull request.
- Protected branches block direct web edits and uploads; push rulesets and push protection (secrets) can also block an upload.
- The web uploader ignores `.gitattributes`. Never commit passwords or API keys.

### Visibility: insights, stars, feature preview, dashboards, dependencies
| Feature | What you get |
|---|---|
| **Insights → Pulse** | Open/merged pull requests, open/closed issues and commit activity for the top 15 committers; last 7 days by default |
| **Insights graphs** | Contributors, traffic, commits, code frequency, network, forks, dependency graph. On GitHub Free some graphs exist only for public repos; Pro, Team and Enterprise Cloud have them all |
| **Repository insights** (organization-owned repos) | Pull request activity and Copilot code review outcomes (separate from the graphs; needs read access) |
| **Repository dashboard** (`github.com/repos`) | Find and filter every repository you can access; built-in views *My contributions, My repositories, My forks, Admin access*; up to 25 saved views |
| **Stars** | Bookmark a repo or topic, thank the maintainer, improve recommendations; star counts drive rankings and Explore. Lists of stars are in public preview |
| **Feature preview** | Profile picture → *Feature preview*: enable or disable **public preview** features for your account |
| **Dependency graph** | Dependencies and dependents from manifest and lock files, with versions, licenses and known vulnerabilities; feeds dependency review and SBOM export |
| **Organization dependency insights** | Vulnerabilities and licenses across an organization's dependencies (GitHub Enterprise Cloud, now in maintenance mode) |

Release phases: **private preview** → **public preview** (documented, no SLA) → **general availability** (production-ready, SLA and support).

### Maintenance and collaboration best practices
- Give every repository a README, a license, contribution guidelines, a code of conduct and a security policy.
- Turn on the free security basics for public repos: Dependabot alerts, secret scanning, push protection, code scanning; consider private vulnerability reporting.
- **Favor branching over forking** for regular collaborators; forks suit unaffiliated contributors.
- Protect important branches with required reviews and status checks.
- Track big binaries with Git LFS. Delete merged branches.
- **Archive** a repository that is no longer maintained: it becomes read-only (issues, PRs, code, wiki, releases…). Close open issues and PRs and update the README first. You can unarchive later.

## Exam traps
- README and CONTRIBUTING precedence is `.github/` → root → `docs/`.
- CODEOWNERS: the **last** matching line wins, and multiple owners for one pattern go on the **same** line.
- The `.github` defaults repository must be **public**, and it cannot supply a LICENSE.
- No LICENSE does not mean "free to use" — the author keeps all rights (GitHub's Terms of Service still let others view and fork a public repository).
- Template ≠ fork: a template starts fresh with no shared history.
- **Starring** bookmarks; **watching** controls notifications.
- Archive ≠ delete. Archived repositories are read-only but can still be forked and starred.
- Browser uploads cap at 25 MiB per file; the command line allows 100 MiB.

## Try it
**Mini project: make a repository "community-ready" (15 min)**
1. In your `hello-world` repository, use **Add file → Create new file** to add a `LICENSE` file (for example the MIT License text) on a new branch, and merge the pull request.
2. Add `.github/CONTRIBUTING.md` with three rules. Start a new issue and spot the link to the guidelines.
3. Add `.github/CODEOWNERS` containing `* @YOUR-USERNAME`. Open the file on GitHub and check that no errors are highlighted.
4. Open the **Security and quality** tab → **Security policy** → **Start setup** and commit a short `SECURITY.md`.
5. In **Settings**, tick **Template repository**, then click **Use this template** to create a new repository. Compare the commit history of the two repositories.
6. Visit **Insights → Pulse**, star the repository, and open **Feature preview** from your profile menu.

**Docs:** [Licensing a repository](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) · [Setting guidelines for repository contributors](https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/setting-guidelines-for-repository-contributors) · [About code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners) · [Adding a security policy to your repository](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/add-security-policy) · [Creating a template repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-template-repository) · [Using Pulse](https://docs.github.com/en/repositories/viewing-activity-and-data-for-your-repository/using-pulse-to-view-a-summary-of-repository-activity) · [Saving repositories with stars](https://docs.github.com/en/get-started/exploring-projects-on-github/saving-repositories-with-stars) · [Feature preview](https://docs.github.com/en/get-started/using-github/exploring-early-access-releases-with-feature-preview)

## Self-check
- What five things should a good README tell a visitor?
- What happens legally if a public repository has no LICENSE file?
- Where can CODEOWNERS live, and which line wins when two patterns match?
- How do you give every repository in an organization the same CONTRIBUTING file?
- Name two differences between a repository created from a template and a fork.
- What are the per-file limits for browser uploads, command-line pushes and Git LFS?
- Which Insights page summarizes the last week of pull requests, issues and commits?
- What does the dependency graph show, and where does its data come from?
- What happens to issues and pull requests when you archive a repository?
