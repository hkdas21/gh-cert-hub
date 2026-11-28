## What this domain tests
Keeping accounts, repositories and organizations safe (10–15%): securing sign-in with 2FA and passkeys, choosing the right repository and organization roles, understanding Enterprise Managed Users and organization-wide Copilot policies, picking repository visibility, protecting branches (branch protection rules and rulesets), and managing organization settings, teams and roles.

## Key concepts
### Securing accounts: 2FA and passkeys
**Two-factor authentication (2FA)** = password **plus** a second factor that only you have.

| 2FA method | Notes |
|---|---|
| TOTP authenticator app | Time-based one-time codes; a primary method |
| SMS text message | Primary method, but can be phished |
| Security key (WebAuthn: FIDO2 key, Touch ID, Windows Hello) | Added after a TOTP app or SMS is set up |
| GitHub Mobile | Approve sign-ins with public-key cryptography; added after TOTP or SMS |
| Recovery codes | Download and store safely; used if you lose your device |

- If you lose your 2FA credentials **and** every recovery method, GitHub Support cannot restore access.
- Since March 2023 GitHub has required everyone who contributes code on GitHub.com to enable 2FA (rolled out in groups).
- Organization owners can **require 2FA** for members, billing managers and outside collaborators.

**Passkeys**
- A public/private key pair kept by an authenticator you control (phone, Windows Hello, FIDO2 key, password manager). The authenticator proves your identity with public-key cryptography; the passkey itself is never sent to GitHub.
- Satisfy **both** the password and 2FA requirements in one step; also usable for sudo mode and password reset.
- **Phishing-resistant**: bound to the GitHub.com domain, so a lookalike site gets nothing. Synced passkeys follow you across devices; device-bound ones stay on one authenticator.
- Keep a fallback 2FA method (TOTP or SMS) to avoid lockout. Eligible security keys can be upgraded to passkeys.

### Access permissions and roles
**Personal account repositories** have just two levels: the **owner** (full control) and **collaborators** (read *and* write — no read-only option in private repos). Need finer control? Move the repository to an organization.

**Organization repository roles** (least → most access):

| Role | Intended for | Can do (highlights) |
|---|---|---|
| Read | Non-code contributors | View, clone, fork, open issues, comment, submit non-binding reviews |
| Triage | Issue and PR managers without write | Apply labels and milestones, assign, close/reopen, mark duplicates, request reviews |
| Moderate | Community moderators without write | Edit anyone's issue text, hide and lock issue conversations, create issue labels and milestones, transfer issues |
| Write | Active contributors | Push, merge pull requests, approve required reviews, run Actions workflows, manage Actions secrets, act as code owner |
| Maintain | Project managers | Write + edit description and topics, enable wikis and Discussions, configure merges and Pages, push to protected branches |
| Admin | Full control | Settings, visibility, access, branch protection and rulesets, archive, transfer or delete |

**Organization-level roles**

| Role | Key point |
|---|---|
| Owner | Complete admin access to the organization and admin on **every** repository; keep at least two |
| Member | Default role; can create repositories and projects by default |
| Moderator | Block/unblock non-members, set interaction limits, hide comments in public repos |
| Billing manager | Manages billing only |
| Security manager | Views security alerts and manages security settings org-wide; read access to all repos |
| GitHub App manager | Manages GitHub App registrations owned by the organization |
| Outside collaborator | **Not a member**; access to specific repositories only; cannot join teams |

- **Base permissions** (Settings → Member privileges) give every member a default level on all organization repositories. They do not apply to outside collaborators, and a higher repository grant overrides them.
- Custom repository roles and custom organization roles require GitHub Enterprise Cloud.

### Enterprise Managed Users and Copilot policies
**Enterprise Managed Users (EMU)** — an option for GitHub Enterprise Cloud:
- Your **identity provider (IdP)** provisions accounts (SCIM), users authenticate through the IdP (SAML or OIDC), and the IdP controls usernames, profile data, organization membership and repository access.
- Partner IdPs: Microsoft Entra ID, Okta, PingFederate.
- Managed users **cannot create public content or collaborate outside the enterprise**, and cannot change their profile name or email on GitHub.
- Contrast: without EMU, people sign in with their *own* personal accounts, which can be linked to the IdP through SAML single sign-on.

**Organization-wide Copilot policy management** (Copilot Business or Enterprise; organization owners):
- **Settings → Copilot → Policies** turns features on or off; **Models** controls which models beyond the base set are available.
- Owners also assign seats, enable the cloud agent and third-party coding agents, and opt in to previews or feedback.
- An **enterprise** policy that is set explicitly overrides the organization's choice.

### Repository visibility and branch protection
| Visibility | Who can see it | Notes |
|---|---|---|
| Public | Everyone on the internet | Pair with security features and a `SECURITY.md` |
| Private | You, people you grant access, and certain organization members | Organization owners always have access |
| Internal | All members of the **enterprise** | GitHub Enterprise Cloud with an enterprise account; default for new repos in enterprise-owned organizations; hidden from outside collaborators; ideal for InnerSource |

- Only people with **admin** permission can change visibility. Forks of public repositories are public, forks of private ones are private, and a fork cannot change visibility on its own.

**Branch protection rules** (one rule applies per branch; match names with fnmatch patterns such as `*release*`):
- By default they **block force pushes and deletion** of the matching branch.
- Optional settings: require pull request reviews (count, **code owner** review, dismiss stale approvals, approval of the latest push), require status checks (strict = branch must be up to date), require conversation resolution, signed commits, linear history, merge queue, successful deployments, lock branch, restrict who can push.
- Admins bypass the rule unless you enable **Do not allow bypassing the above settings**.

**Rulesets** work alongside branch protection:

| | Branch protection rule | Ruleset |
|---|---|---|
| How many apply to a branch | Only one | Many — rules are combined and the **most restrictive** wins |
| Turn off without deleting | No | Yes: enforcement status **Active** or **Disabled** |
| Who can view | Repository admins (settings page) | Anyone with read access |
| Extra powers | — | Tag rules, bypass lists, push rulesets (file path, extension, size), organization-wide rulesets on Enterprise |

### Organization settings, teams and roles
- **Teams** group organization members to grant repository access (read, write, admin…), get @mentioned, receive review requests, and own code in CODEOWNERS.
- **Visible** teams can be seen and mentioned by every member; **secret** teams are visible only to their members and owners and cannot be nested.
- **Nested teams:** a child team inherits the parent's repository access, and mentioning the parent also notifies child teams.
- A **team maintainer** gets administrative permissions over one team (for example its settings and description) without being an organization owner. On Enterprise Cloud, team synchronization can manage membership from an IdP.
- Common organization settings: base permissions, required 2FA, repository forking policy, default labels and branch name, rulesets, Copilot policies, verified-domain email for notifications.

## Exam traps
- **Triage** can label, assign and close but cannot push or merge; **Write** can merge.
- **Maintain** cannot change visibility or delete a repository — only **Admin** can.
- Organization owners automatically have admin rights on every organization repository.
- Outside collaborators are not members: no base permissions, no teams.
- A passkey replaces password + 2FA, but you should still keep a fallback 2FA method.
- SMS and TOTP codes can be phished; passkeys and security keys resist phishing.
- Internal visibility needs an enterprise account on GitHub Enterprise Cloud.
- Branch protection does not stop admins unless bypassing is disallowed. Several rulesets can apply at once; only one branch protection rule can.
- Managed user accounts cannot create public repositories or contribute outside the enterprise.

## Try it
**Mini project: lock things down (15 min)**
1. In your account settings, open the password and authentication page. Review your 2FA methods, add a passkey, and make sure your recovery codes are stored safely.
2. In your practice repository, create a **branch ruleset** that targets the default branch, requires a pull request before merging and blocks force pushes. Set it to **Active**.
3. Try to edit a file directly on `main` in the browser — committing straight to the branch is blocked, so commit to a new branch and open a pull request instead.
4. Switch the ruleset to **Disabled** and notice it is kept, not deleted.
5. Optional: create a free organization, add a team, give it **Triage** on a repository, and set base permissions to **Read**.

**Docs:** [About two-factor authentication](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/about-two-factor-authentication) · [About passkeys](https://docs.github.com/en/authentication/authenticating-with-a-passkey/about-passkeys) · [About rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets) · [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [About organization teams](https://docs.github.com/en/organizations/organizing-members-into-teams/about-teams) · [Setting base permissions for an organization](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/setting-base-permissions-for-an-organization) · [Permission levels for a personal account repository](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/permission-levels-for-a-personal-account-repository)

## Self-check
- Which 2FA methods can be your first method, and which can only be added afterwards?
- Why are passkeys considered phishing-resistant?
- What can a Triage user do that a Read user cannot? What can Maintain do that Write cannot?
- Who are outside collaborators, and which settings ignore them?
- What does an IdP control when an enterprise uses Enterprise Managed Users?
- Where does an organization owner turn Copilot features and models on or off?
- Who can see an internal repository?
- Name four settings you can enforce with a branch protection rule.
- Give three advantages of rulesets over branch protection rules.
- What happens to child teams when a parent team gets write access?
