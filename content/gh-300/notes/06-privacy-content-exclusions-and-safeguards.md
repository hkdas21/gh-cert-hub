## What this domain tests
How to keep sensitive files out of Copilot's context, what content exclusion can and cannot do, who owns Copilot output, how the public-code filter and code referencing work, and how to troubleshoot missing suggestions or exclusions that seem to be ignored.

## Key concepts

### Configure content exclusions and editor settings

**What exclusion does** (Copilot Business and Copilot Enterprise only):
- No inline suggestions in the excluded file.
- The file's content does not inform suggestions in other files or Chat/agent responses.
- Excluded files are not reviewed by Copilot code review.

**Who can configure it**

| Level | Who | Applies to |
|---|---|---|
| Repository | Repository admins (Maintain role can only view) | Any Copilot user in the enterprise working in that repository |
| Organization | Organization owners | Users who get their Copilot seat from that organization |
| Enterprise | Enterprise owners (*AI controls → Copilot → Content exclusion*) | All Copilot users in the enterprise |

**Syntax** — fnmatch patterns, case-insensitive, one per line, `#` for comments.

Repository settings (*Settings → Copilot → Content exclusion*):
```yaml
- "/src/some-dir/kernel.rs"   # one file at the repo root path
- "secrets.json"              # that name anywhere in the repo
- "secret*"                   # names starting with secret
- "*.cfg"                     # extension anywhere
- "/scripts/**"               # everything under /scripts
```

Organization/enterprise settings (repository reference, then paths):
```yaml
"*":
  - "**/.env"                 # every .env, in Git repos and elsewhere
octo-repo:
  - "/src/some-dir/kernel.rs"
https://github.com/primer/react.git:
  - "secrets.json"
git@gitlab.com:gitlab-org/gitlab-runner.git:
  - "/main_test.go"
```
- Repository references work with HTTPS, git, SSH and `user@host:path` forms — and with non-GitHub hosts (GitLab, Azure DevOps).
- Inherited org/enterprise rules appear as read-only grey boxes in repository settings.
- Admins can also manage exclusions with the REST API.

**Propagation and testing**
- Changes can take **up to 30 minutes** to reach an IDE that already loaded settings.
- Force a refresh: VS Code *Developer: Reload Window*; JetBrains and Visual Studio — restart; Vim/Neovim fetches rules each time a file opens.
- Test: confirm suggestions appear in a normal file, then not in an excluded file; in Chat, attach only the excluded file and ask "explain this file" — it should not be listed as a reference.

**Limitations (frequently examined)**
- Not a filesystem security boundary; a guardrail for GitHub-controlled tools only — third-party MCP servers or clients may ignore it.
- The IDE may still pass *semantic* information (types, hover definitions, build configuration) from an excluded file.
- Agents (IDE agent mode, Copilot CLI, Copilot app) block excluded files through Copilot tools and check file paths in commands, but may miss indirect access.
- Does not apply to symbolic links or repositories on remote filesystems.
- Not a substitute for OS permissions or secret management — never rely on it to hide credentials.

**Editor settings**: you can enable/disable Copilot in your editor and set your own keyboard shortcuts (e.g. bind *accept next line*); in VS Code, *Use Instruction Files* toggles custom instructions for your own Chat.

### Describe ownership and limitations of outputs
- GitHub Terms of Service §J: GitHub **does not claim ownership** of your Input or Output.
- Output may resemble training data or third-party code under copyright or open source licenses — **you** must decide whether a license is needed and comply with it.
- Output is "as-is": it may be inaccurate, incomplete or non-functional, with no guarantee it is free of errors, vulnerabilities or IP claims; you must review, test and validate it, and you are responsible for how you use it.
- Which terms apply: Copilot Business/Enterprise bought directly from GitHub → *GitHub Generative AI Services Terms*; bought through Microsoft → *Microsoft Product Terms*; everyone else → *Section J of the GitHub Terms of Service*.

### Enable filtering of suggestions matching public code
- Setting: **Suggestions matching public code → Block / Allow**.
- Individuals (Free, Pro, Pro+, Max): *profile picture → Copilot settings*.
- Org seat holders: the value is inherited from the organization/enterprise policy — you cannot change it personally.
- **Block**: Copilot compares the suggestion plus ~150 characters of surrounding code with public code on GitHub; a match or near match is not shown.
- **Allow** (or a product without Block mode): matches are shown with **code references** — repository URL and license (or `NOASSERTION`/unknown).

| Where | How references appear |
|---|---|
| VS Code inline | *Output → GitHub Copilot Log (Code References)* |
| JetBrains inline | IDE log, search `[Public Code References]` |
| Chat (IDE) | "Similar code found with n license types — View matches" |
| GitHub.com Chat | "Public code references from n repositories" |
| Cloud agent | Link in the session log |

- Matches are rare (typically under 1% of inline suggestions). The index excludes private and non-GitHub code.
- If two orgs give you different public-code policies, the **most restrictive** applies.

### Resolve issues with suggestions and content exclusions

| Symptom | Likely cause / fix |
|---|---|
| No suggestions in one file | File is excluded — status-bar icon shows a diagonal line; hover for the rule source |
| Few or no suggestions anywhere | Public-code *Block* filtering out matches; extension outdated; signed in with the wrong account |
| Exclusion not applied | Wait up to 30 min or reload; check the rule's level (org rules only cover that org's seat holders); check path pattern |
| "Could not connect to server. Extension activation failed" | No Copilot plan, or token request failed — sign out and in |
| Chat missing / latest Chat broken in VS Code | Org disabled Chat; update to the latest VS Code release |
| "You've hit a rate limit" | Wait for the reset (or upgrade if prompted); contact GitHub Support if it keeps happening |
| Irrelevant/garbled output | Stop the agent, undo changes, retry or switch models |

## Exam traps
- Content exclusion is **Business/Enterprise only** — not available on Free, Pro, Pro+ or Max.
- An **org-level** exclusion covers users who get a seat from that org; a **repo-level** exclusion covers anyone using Copilot in that repo; **enterprise-level** covers everyone in the enterprise.
- Exclusion ≠ access control: semantic info, symlinks, remote filesystems and third-party tools are gaps.
- Public-code *Block* filters output; it does not grant license clearance, and *Allow* shows references rather than silently hiding matches.
- Ownership: GitHub claims none; responsibility for licensing and validation stays with you.

## Try it
**Exclude and verify (15 min, needs Business/Enterprise org)**
1. In a test repository, add `- "/config/**"` and `- "*.env"` under *Settings → Copilot → Content exclusion*.
2. In VS Code run *Developer: Reload Window*.
3. Open `config/app.yml` — confirm no inline suggestions and the crossed-out Copilot icon.
4. In Chat, attach only that file and ask "explain this file"; confirm it isn't used as a reference.
5. Review recent exclusion changes (see *Reviewing changes to content exclusions*) and search the audit log with `action:copilot`.

**Docs:** [Excluding content from Copilot](https://docs.github.com/en/copilot/how-tos/configure-content-exclusion/exclude-content-from-copilot) · [Content exclusion limitations](https://docs.github.com/en/copilot/concepts/security-governance-and-network-settings/content-exclusion#limitations-of-content-exclusion) · [Troubleshooting common issues](https://docs.github.com/en/copilot/how-tos/troubleshoot-copilot/troubleshoot-common-issues)

## Self-check
- What three effects does excluding a file have?
- Who can set exclusions at each level, and whom do they affect?
- Name four limitations of content exclusion.
- How does *Block* mode decide that a suggestion matches public code?
- Under GitHub's terms, who owns Copilot output and who must validate it?
- A user sees no suggestions in one file only — what do you check first?
