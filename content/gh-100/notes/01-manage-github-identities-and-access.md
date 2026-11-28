## What this domain tests
How people get into a GitHub Enterprise and what they can do once inside. Expect scenario questions that make you pick an enterprise type (Enterprise Managed Users or personal accounts), an authentication protocol (SAML or OIDC), a way to provision users (SCIM or team sync), and the narrowest role that meets a requirement at enterprise, organization or repository level.

## Key concepts

### Managed users vs personal accounts
- With **Enterprise Managed Users (EMU)** your IdP owns the account lifecycle. It creates the accounts, sets usernames and profile data, controls org membership, and disables accounts when people leave.
- With **personal accounts**, each developer brings their own GitHub.com account. SAML SSO is an extra gate on top of their normal GitHub sign-in.
- You choose the enterprise type **before** you create the enterprise. Moving from personal accounts to EMU means migrating to a new enterprise account.
- **GHE.com (data residency) always uses EMU.**

| | Enterprise Managed Users | Personal accounts (+ optional SAML) |
|---|---|---|
| Who creates accounts | IdP via SCIM | Each user signs up |
| Username/email | Normalized from IdP + `_shortcode`, not editable by user | Chosen by user |
| Public repos, gists, public Pages | Not allowed | Allowed |
| Contribute outside the enterprise | No (needs a separate personal account) | Yes |
| Enterprise-level SCIM | Yes | No, only org-level SCIM with org-level SAML |
| Enterprise 2FA policy | Not available; MFA is the IdP's job | Available |

### Authentication: SAML, OIDC and 2FA
- **SAML SSO for personal accounts** can be set at org level or for the whole enterprise.
  - Once it is enabled at enterprise level, it applies to every org and every member.
  - Enterprise owners also have to authenticate through SAML.
  - If the IdP breaks, keep enterprise **recovery codes** so you can still get in.
- **Officially tested SAML IdPs (personal accounts):** AD FS, Entra ID, Okta, OneLogin, PingOne, Shibboleth. Any other SAML 2.0 IdP gets limited support.
- **EMU partner IdPs:** Entra ID, Okta and PingFederate. Use **one** partner for both authentication and provisioning; mixing Okta and Entra ID is explicitly unsupported.
- **OIDC for EMU is Entra ID only.** It unlocks the IdP's **Conditional Access Policy (CAP)**.
  - GitHub enforces the CAP's **IP conditions** on web sessions, PATs and SSH keys.
  - GitHub does **not** enforce **device-compliance** conditions.
  - MFA in the CAP only applies when the user signs in to the IdP.

| | SAML | OIDC |
|---|---|---|
| Enterprise types | Personal accounts and EMU | EMU only |
| IdPs | Many (SAML 2.0) | Entra ID only |
| IdP Conditional Access (IP) | No | Yes, can replace GitHub's IP allow list |
| SCIM via REST API (non-partner) | Supported | Not supported |

- **2FA requirement (personal-account enterprises only):**
  - Set it in Enterprise **Settings → Authentication security**. You must turn on 2FA for your own account first.
  - Outside collaborators without 2FA, including bot accounts, are **removed**. They can be reinstated if they enable 2FA within three months.
  - Members without 2FA lose access until they turn it back on.
  - **"Only allow secure two-factor methods"** accepts passkeys, security keys, authenticator apps and GitHub Mobile. SMS doesn't count.
- **Authentication model:**
  - Browser: password plus 2FA, or a passkey. EMU users sign in through the IdP instead.
  - Git over HTTPS: PAT or GitHub CLI.
  - Git over SSH: SSH key.
  - API: PAT, GitHub App or OAuth app.
  - Actions workflows: `GITHUB_TOKEN`.
  - Under SAML SSO, PATs (classic) and SSH keys must also be **authorized** for the org.
  - Token prefixes: `ghp_` (classic PAT), `github_pat_` (fine-grained), `gho_` (OAuth), `ghu_`/`ghs_`/`ghr_` (GitHub App user/installation/refresh).

### SCIM vs team synchronization
| | SCIM (org, personal accounts) | SCIM (EMU) | Team sync |
|---|---|---|---|
| Purpose | Add/remove org membership | Create, update, suspend managed accounts | Mirror IdP group membership into existing teams |
| Prerequisite | Org-level SAML; OAuth app authorized by an org owner | EMU enterprise | SAML SSO, linked identities |
| IdPs | Entra ID, Okta, OneLogin | Partner IdP app or SCIM REST API | Entra ID (commercial), Okta |
| Deprovisioning | Yes | Yes (account suspended, username hashed) | No (not a provisioning service) |

- **SAML without SCIM doesn't deprovision anyone.** Removed users keep their org membership, and authorized tokens keep working, until an owner removes them by hand.
- **Team sync** only adds users who are **already org members**.
  - Turning it off leaves current team members (and their access) in place.
  - If SAML is configured at enterprise level, team sync has to be enabled for the **whole enterprise**.
  - Limits: 5,000 members per team, 10,000 org members, 1,500 teams.
- **EMU doesn't need team sync.** Link IdP groups to teams through SCIM instead.

### Roles: enterprise, organization, repository
- **Enterprise roles:**
  - Owner, billing manager, app manager, security manager (preview), open-source license manager.
  - **User**: either an org member or an *unaffiliated* user.
  - **Guest collaborator** (EMU only): sees no internal repos except in orgs where they are a member.
  - Custom enterprise roles.
- **Organization roles:**
  - Owner (keep at least 2), member, moderator, billing manager.
  - **Security manager**: manages security features and alerts across the org, with read access to every repo.
  - **GitHub App manager**: manages app registrations but can't install apps.
  - Outside collaborator, called **repository collaborator** under EMU.
- **Custom organization roles** grant selected org permissions across all current and future repos, for example "View organization audit log".
- **Repository roles**, from least to most access: Read → Triage → **Moderate** → Write → Maintain → Admin.
- **Custom repository roles:**
  - GitHub Enterprise Cloud only, up to **20** per org.
  - Each one inherits Read, Triage, Write or Maintain and adds permissions on top.
  - Any repo admin can assign one.
- **Permissions are additive.** A person gets the *sum* of base permission, team grants and direct grants. The UI flags conflicts as "Mixed roles".

### Enterprise teams
- Created at enterprise level and can include users from any org.
- They can:
  - receive Copilot licenses,
  - hold enterprise roles,
  - be added to orgs, where org admins grant more access,
  - get ruleset bypass,
  - be @-mentioned with an `ent:` slug (for example `@octo-org/ent:platform-sre`).
- They can't:
  - be **CODEOWNERS**,
  - be nested,
  - be secret,
  - have team maintainers,
  - use team sync with personal accounts.
- Limits: 2,500 teams per enterprise, 5,000 users per team, 1,000 orgs per team.
- Under EMU, link enterprise teams or org teams to IdP groups.

### Auditing access, settings and policies
- **Enterprise → People** lists administrators, members, outside collaborators, pending invitations, suspended users (EMU) and dormant users. Filter by 2FA status (secure, insecure, disabled) and export a CSV.
- Use the **audit log** to see who changed access. Events are named `category.operation` (for example `repo.create`); filter with qualifiers such as `actor:`, `action:` and `created:`.
- Org owners set **base permissions**. Enterprise policies can enforce base permissions and other repository-management settings (Domain 3).
- **Rulesets** protect branches, tags and pushes. They can be set at repo, org or enterprise level and can bypass-list roles, teams or apps (Domain 3).

## Exam traps
- **SAML SSO does not replace GitHub sign-in for personal accounts.** Users still sign in to GitHub.com first. Only EMU makes the IdP the sole way in.
- **Enterprise-level SCIM requires EMU.** With personal accounts, SCIM works only per organization, on top of org-level SAML.
- **CAP support requires OIDC with Entra ID.** It isn't available with SAML, and it doesn't check device compliance.
- **The enterprise 2FA requirement doesn't exist for EMU.** You can't enforce 2FA for repository collaborators either.
- **Repository collaborators (EMU)** ignore the *organization* IP allow list. They are still subject to the enterprise allow list and the IdP CAP.
- **The GitHub App manager role can't install apps.** It only manages registrations.
- **Custom repository roles can't inherit Admin.** The inherited role must be Read, Triage, Write or Maintain.
- **Enterprise teams can't be code owners.** Use an organization team.
- **Disabling team sync doesn't revoke anything.** Team members keep their access until you clean up manually.

## Try it
Practice in a GitHub Enterprise Cloud trial org (about 20 minutes):
1. In org **Settings → Member privileges**, set the base permission to *Read*.
2. Create a custom repository role "Release manager" that inherits *Write* and adds "Create protected tags". Assign it to a team on one repo.
3. Assign the **security manager** role to a small team and confirm its members can see alerts on the org's Security and quality tab.
4. Open **Enterprise → People** and filter members by 2FA status. Export the CSV.
5. In the org audit log, filter with `actor:YOUR-USERNAME` and `created:>=YYYY-MM-DD` to find the changes you just made.

**Docs:** [Roles in an organization](https://docs.github.com/en/enterprise-cloud@latest/organizations/managing-peoples-access-to-your-organization-with-roles/roles-in-an-organization) · [About custom repository roles](https://docs.github.com/en/enterprise-cloud@latest/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/about-custom-repository-roles) · [Viewing people in your enterprise](https://docs.github.com/en/enterprise-cloud@latest/admin/managing-accounts-and-repositories/managing-users-in-your-enterprise/viewing-people-in-your-enterprise)

## Self-check
- A company wants accounts that can't create public repos and are disabled automatically when HR offboards someone. Which enterprise type and which protocol handles deprovisioning?
- Why would you pick OIDC over SAML for an EMU enterprise that uses Entra ID?
- An enterprise with personal accounts wants SCIM. At which level must SAML be configured?
- Team sync is enabled, but a new IdP group member isn't added to the GitHub team. What is the most likely reason?
- Which org role lets a security team manage alerts across all repos without making them owners?
- Name three things an organization team can do that an enterprise team cannot.
- A member has Read through base permission, Write through a team, and a custom role inheriting Triage. What access do they get?
