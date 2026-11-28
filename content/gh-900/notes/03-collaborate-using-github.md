## What this domain tests
Everyday collaboration features (10–15%): choosing between issues, pull requests and discussions; linking pull requests to issues; issue and pull request templates, filters and assignees; tuning notifications; and sharing knowledge with Gists, wikis and GitHub Pages.

## Key concepts
### Issues, pull requests and discussions
| Tool | Use it for | Facts worth knowing |
|---|---|---|
| **Issues** | Tracking bugs, feature ideas and tasks | Break work down with **sub-issues**; add issue types, labels, milestones and **dependencies** (blocked by / blocking); create from the web, Desktop, CLI, API or Mobile; convert to a discussion when it is really a conversation |
| **Pull requests** | Proposing changes from a *head* branch into a *base* branch and reviewing them | Tabs: Conversation, Commits, Checks, Files changed; **draft** pull requests cannot be merged and do not auto-request code owners |
| **Discussions** | Open-ended conversation: Q&A, announcements, ideas, polls | An admin must **enable** them; repository or organization level; categories; mark a comment as the answer; pin, lock, close |

- Review decisions: **Comment** (general feedback), **Approve** (ready to merge), **Request changes** (must be addressed). Reviewers can comment on lines and suggest exact changes.
- To request a review you need write access; anyone with read access can review.
- Collaboration models: **fork and pull** (open source; contributors need no push access) versus **shared repository** (collaborators push topic branches to one repository).

| Merge method | Result |
|---|---|
| Create a merge commit (default) | All commits kept plus a merge commit |
| Squash and merge | All commits combined into one commit |
| Rebase and merge | Commits replayed individually on the base branch, no merge commit (linear history) |

### Linking pull requests to issues
- Put a closing keyword in the **pull request description** (or a commit message): `close`, `closes`, `closed`, `fix`, `fixes`, `fixed`, `resolve`, `resolves`, `resolved`. Case and a trailing colon do not matter.

```markdown
Closes #10
Fixes octo-org/octo-repo#100
Resolves #10, resolves #123
```

- Keywords only work when the pull request targets the repository's **default branch**. Merging it closes the issue automatically.
- You can also link manually from the **Development** section of the issue or pull request sidebar (write access). Up to 10 issues per pull request.
- A keyword in a commit message closes the issue when the commit reaches the default branch, but the pull request is not listed as linked.
- To unlink a keyword link, edit the pull request description.

### Templates, filters and assignments
| Template | Location (on the **default branch**) | Notes |
|---|---|---|
| Issue template | `.github/ISSUE_TEMPLATE/*.md` | YAML front matter with `name:` and `about:` |
| Issue form | `.github/ISSUE_TEMPLATE/*.yml` | Web-form fields, required inputs; answers become Markdown |
| Template chooser | `.github/ISSUE_TEMPLATE/config.yml` | Customizes what people see on *New issue* |
| Pull request template | `pull_request_template.md` in root, `docs/` or `.github/` | Fills the PR body automatically; multiple templates go in a `PULL_REQUEST_TEMPLATE/` folder |

Useful search filters (they combine with spaces = AND; `OR` and parentheses also work):

```text
state:open is:issue assignee:octocat label:"bug"
state:open is:issue -author:octocat
is:issue no:assignee label:"help wanted"
is:issue is:closed reason:"not planned"
is:issue linked:pr
is:pr is:draft
is:pr review:required
is:pr user-review-requested:@me
```

- `label:"bug","wip"` means bug **OR** wip; `label:"bug" label:"wip"` means **both**.
- Filtered views live in the URL, so you can share them.
- **Assignees** show who owns the work: up to 10 per issue or pull request. You can assign yourself, anyone who commented, anyone with write access, and organization members with read access. Assigning **Copilot** makes its cloud agent open a pull request for you to review.

### Notifications
- Delivery: the web **inbox**, **GitHub Mobile** (synced with the inbox) and **email**.
- **Watching** a repository subscribes you to its activity. **Participating** means you commented or were @mentioned — you are subscribed automatically.
- Watch choices: only participating and @mentions, watch all activity, ignore the repository, or **Custom** — pick event types such as Issues, Pull requests, Releases, Security alerts or Discussions.
- Inbox triage: mark **Done** (`is:done`), **Save** for later (`is:saved`, kept indefinitely), unsubscribe, custom filters, group by repository or date. Unsaved inbox notifications are kept for 3 months.
- Mobile push notifications cover direct mentions, assignments, review requests and deployment approvals, with optional working hours.
- You can watch at most 10,000 repositories; organizations can route email to a verified domain address.

### Gists, wikis and GitHub Pages
| | Gists | Wikis | GitHub Pages |
|---|---|---|---|
| Purpose | Share snippets and small files | Long-form project docs beside the README | Static website (HTML, CSS, JS) from a repository, optional build such as Jekyll |
| Under the hood | Every gist is a Git repository: fork, clone, history | Part of the repository | Publishes from a repository |
| Visibility | **Public** (in Discover, searchable) or **secret** (unlisted — anyone with the URL can see it) | Follows the repository; public repos on Free, also private on Pro/Team/Enterprise | Public repos on Free; private repos too on Pro/Team/Enterprise |
| Watch out | Secret ≠ private; secret can become public, not the reverse | Write access edits by default; search engines index only wikis with 500+ stars and public editing disabled; soft limit 5,000 files | User/organization site `<owner>.github.io` (one per account); project site `<owner>.github.io/<repo>` (one per repo); custom domains supported |

## Exam traps
- Closing keywords are ignored when the pull request targets a non-default branch.
- A draft pull request cannot be merged until it is marked **Ready for review**.
- Issue and pull request templates only work from the **default branch**.
- Issue = actionable work; discussion = open-ended conversation. Discussions must be enabled first.
- **Watch** = notifications; **Star** = bookmark/appreciation.
- A secret gist is not private — use a private repository for confidential code.
- README is for getting started; a wiki holds longer documentation; Pages publishes a website.
- `label:"a","b"` is OR; two separate `label:` filters are AND.

## Try it
**Mini project: issue → pull request → closed (15–20 min)**
1. In your practice repository, add `.github/ISSUE_TEMPLATE/bug.md` with front matter `name: Bug report` and `about: Report a problem`, plus a few headings. Commit it to `main`.
2. Open a new issue from the template, assign yourself and apply the `bug` label.
3. Add `.github/pull_request_template.md` that asks for a summary and a linked issue.
4. Create a branch, change a file, and open a **draft** pull request whose description says `Closes #<issue-number>`. Mark it **Ready for review**, then merge it.
5. Confirm the issue closed itself, then try the filter `is:issue is:closed linked:pr`.
6. Set **Watch → Custom → Releases** on the repository and triage your notification inbox (mark one as Done, save another).
7. Create a **secret gist** and add one page to the repository **wiki**. Optional: the GitHub Skills Pages exercise publishes a site.

**Docs:** [Linking a pull request to an issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue) · [Creating a pull request template](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/creating-a-pull-request-template-for-your-repository) · [Filtering and searching issues and pull requests](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/filtering-and-searching-issues-and-pull-requests) · [Assigning issues and pull requests](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/assigning-issues-and-pull-requests-to-other-github-users) · [Configuring notifications](https://docs.github.com/en/subscriptions-and-notifications/get-started/configuring-notifications) · [About discussions](https://docs.github.com/en/discussions/collaborating-with-your-community-using-discussions/about-discussions) · [Pull request reviews](https://docs.github.com/en/pull-requests/reference/pull-request-reviews) · [About merge methods](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/about-merge-methods-on-github)

## Self-check
- When would you open a discussion instead of an issue?
- List four closing keywords and the condition under which they work.
- How do you link an issue in a different repository from a pull request description?
- Where do issue templates and issue forms live, and how do they differ?
- Write a filter for open pull requests that are waiting for your review.
- What is the difference between watching a repository and participating in a conversation?
- How long does GitHub keep inbox notifications, and how do you keep one longer?
- Why is a secret gist not suitable for confidential code?
- What URL does a project site on GitHub Pages use?
