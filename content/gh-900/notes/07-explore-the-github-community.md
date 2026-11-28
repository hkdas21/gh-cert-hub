## What this domain tests
The community side of GitHub (5–10%): why open source matters and how GitHub Sponsors funds it, how GitHub helps open source projects grow, how to follow people and organizations, what GitHub Marketplace offers, how InnerSource brings open source practices inside a company, and when to use forks, templates and discoverable repositories.

## Key concepts
### Open source and GitHub Sponsors
- **Open source**: anyone can use, view, modify and distribute the project for any purpose, as defined by its license. A public repository is not open source until it has an open source license.
- Benefits: more people find and fix bugs, teams reuse instead of rebuilding, decisions are transparent and documented, and contributors grow skills, portfolios and networks.
- Ways to contribute: fix or reproduce bugs from the issue tracker (look for `good first issue` and `help wanted`), test pull requests, improve documentation, add tests, or report usability problems. Open an issue before starting a big change. Non-code contributions count.

**GitHub Sponsors**
| Fact | Detail |
|---|---|
| Purpose | Fund the people and organizations who build and maintain open source, directly on GitHub |
| Who can sponsor | A personal account or an organization; one-time or monthly tiers set by the sponsored account |
| Fees | **No fees** for sponsorships from personal accounts (100% goes to the maintainer); up to 6% for organization sponsorships (3% card processing + 3% service; invoice billing avoids the card fee) |
| Who can be sponsored | Contributors and organizations in a supported region — code, docs, triage, design, mentoring and more all count |
| Sponsor button | Add a `FUNDING.yml` file to show a Sponsor button on a repository |

### How GitHub supports open source
- Unlimited public repositories with the **full feature set** on GitHub Free.
- **GitHub Actions** is free for standard GitHub-hosted runners in public repositories.
- Free security basics for public repositories: Dependabot alerts, secret scanning, push protection and code scanning.
- Maintainers of popular open source projects may get **Copilot Pro** at no cost.
- Community health tooling: README, LICENSE, CONTRIBUTING, code of conduct, issue and PR templates, Discussions, and a *contribute* page fed by `good first issue` labels.
- Discovery: **topics** (`github.com/topics/<topic>`), **Explore**, **Trending**, stars and personalized recommendations; Copilot Chat can help find projects and check whether one is actively maintained (also see *Insights → Pulse*).

### Following people and organizations
| Action | What it does | Where you see it |
|---|---|---|
| **Follow a user** | See their public activity; repositories they star may be recommended to you | Personal dashboard |
| **Follow an organization** (public preview) | See its public activity: new discussions, sponsorships and repositories | Personal dashboard |
| **Star** a repository or topic | Bookmark and show appreciation; tunes recommendations | Your stars page and dashboard |
| **Watch** a repository | Subscribe to notifications for its activity | Notification inbox / email |

### GitHub Marketplace
- The place to discover, share and buy tools that extend GitHub. It lists two kinds of tools: **GitHub Actions** and **apps** (GitHub Apps and OAuth apps).
- Anyone can publish an action; partner organizations verified by GitHub show as **verified creators**.
- Anyone can list a free app, but only **organization-owned apps that pass publisher verification** can sell paid plans.
- GitHub Apps are the recommended integration type because they offer more granular permissions than OAuth apps.

### InnerSource
- **InnerSource** applies open source practices — open collaboration, transparency, reuse, documented decisions — to software that stays **inside** your organization.
- It does not mean publishing code: proprietary code stays private to people with permission.
- Typical roles mirror open source: **maintainers** (vision and day-to-day decisions), **contributors** (anyone across the company who contributes), **community members** (users).
- GitHub building blocks: **internal repositories** (visible to every enterprise member on GitHub Enterprise Cloud), clear READMEs and CONTRIBUTING files, issue and PR templates, CODEOWNERS, Discussions, topics for discoverability.
- Start with a pilot, define success criteria, reward contributions, and measure activity such as contributions and pull requests.

| | Open source | InnerSource |
|---|---|---|
| Who can view and contribute | Anyone, under the project's license | People inside the organization or enterprise who have access |
| Where the code lives | Public repositories | Internal or private repositories |
| Main payoff | Shared public software and community | Code reuse, fewer silos, faster delivery across internal teams |
| Shared practices | Issues, pull requests, code review, documentation, maintainers and contributors | Same |

### Forks, templates and discoverable repositories
| Need | Choose | Why |
|---|---|---|
| Contribute to a project you cannot push to | **Fork** + pull request | A fork is your own copy connected to the upstream; propose changes back with a PR |
| Regular teammates working together | **Branches** in one repository | GitHub recommends branching over forking for regular collaborators |
| Start a new project with a standard layout | **Template repository** | New repository, same files, fresh history |
| Help others find and reuse your work | **Discoverable repository** | Description, README, license, topics, `good first issue` labels, internal visibility for InnerSource |

- Fork facts: forks of public repositories are public and forks of private repositories are private; you cannot change a fork's visibility on its own. Removing someone's access to a private repository deletes their forks of it. Repositories in a fork network share Git data.
- Topic rules: lowercase letters, numbers and hyphens; 50 characters or fewer; up to 20 topics per repository. Topic names are always public.

## Exam traps
- **Follow** (people/organizations) ≠ **Star** (bookmark) ≠ **Watch** (notifications).
- Sponsorships from personal accounts carry no GitHub fees; organization sponsorships can.
- Marketplace offers both **Actions** and **apps** — not only apps.
- InnerSource is about practices inside the company, not open sourcing code publicly.
- Fork to contribute without write access; use a template to start something new; use branches for day-to-day team work.
- Following organizations is a public preview feature.
- A repository without a license is visible, but not legally reusable.

## Try it
**Mini project: become a good open source citizen (15 min)**
1. Visit `github.com/topics/<a topic you like>` and pick an active project. Check **Insights → Pulse** for recent activity.
2. In its issues, filter with `is:open label:"good first issue"` and read the CONTRIBUTING file.
3. **Star** the repository, **follow** a maintainer and the organization, and set **Watch → Custom → Releases**.
4. **Fork** it, create a branch in your fork, and make a small docs change. Only open a pull request upstream if the change is genuinely useful.
5. Browse GitHub Marketplace, open an action listing and note whether the creator is verified.
6. Add three topics to your own practice repository and check whether it has a description, README, license and CONTRIBUTING file.

**Docs:** [Finding ways to contribute to open source on GitHub](https://docs.github.com/en/get-started/exploring-projects-on-github/finding-ways-to-contribute-to-open-source-on-github) · [Following people](https://docs.github.com/en/get-started/exploring-projects-on-github/following-people) · [Following organizations](https://docs.github.com/en/get-started/exploring-projects-on-github/following-organizations) · [Forks](https://docs.github.com/en/pull-requests/reference/forks) · [Classifying your repository with topics](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics) · [About GitHub Marketplace for apps](https://docs.github.com/en/apps/github-marketplace/github-marketplace-overview/about-github-marketplace-for-apps) · [About GitHub Sponsors](https://docs.github.com/en/sponsors/getting-started-with-github-sponsors/about-github-sponsors)

## Self-check
- What turns a public repository into an open source project?
- Name four ways to contribute that are not writing code.
- How do GitHub Sponsors fees differ between personal and organization sponsors?
- What do you see after following a person? After following an organization?
- What two kinds of tools does GitHub Marketplace list, and who can sell paid apps?
- Explain InnerSource in one sentence, and name the repository visibility that supports it.
- When should you fork, when should you branch, and when should you use a template?
- What makes a repository discoverable?
