## What this domain tests
Whether you can run GitHub Actions for many teams: share reusable components, set organization and enterprise policies, operate GitHub-hosted, larger and self-hosted runners (including runner groups, networking and preinstalled software), and manage secrets and variables at the right scope, including through the REST API. Weight: 20–25%, tied for the heaviest domain.

## Key concepts

### Distribute and govern actions and workflows
**Reusable building blocks for an organization**
- **Reusable workflows** live in a central repository and are called with `uses: org/repo/.github/workflows/x.yml@ref`. They are versioned and can be nested up to 10 levels.
- **Composite and JavaScript actions** live in internal or private repositories, shared through **Settings → Actions → General → Access**.
- **Workflow templates** go in the org's `.github` repository under `workflow-templates/` (plus a `.properties.json` file for each).
- **Configuration variables** (`vars`) hold settings that many workflows share.

**Policy layers:** enterprise → organization → repository. A level can only be as permissive as the level above it allows.

| Allowed actions policy | Effect |
|---|---|
| Allow all actions and reusable workflows | Anything public or private that the repository can reach |
| Allow enterprise/organization actions only | Only actions defined in your enterprise or org. This **also blocks `actions/checkout` and other actions authored by GitHub** |
| Allow enterprise/org **and select** non-enterprise/org actions | Plus any of: actions created by GitHub, Marketplace **verified creators**, or listed patterns |
| Require actions to be pinned to a full-length commit SHA | Every action must use `@<40-char SHA>`, including GitHub's own actions; reusable workflows can still use tags |

- Pattern syntax: `octo-org/*`, `actions/javascript-action@v1.0.1`, `org/repo/.github/workflows/ci.yml@v1`, `space-org*/*`. Separate patterns with commas. A leading `!` blocks, for example `*, !bad-org/action@*`. The list holds at most 1,000 entries.
- Local actions referenced with `./` are never restricted by these policies.
- Other Actions settings for an organization:
  - Which repositories may use Actions, and which may create **repository-level** self-hosted runners.
  - The fork pull request approval policy: first-time contributors new to GitHub, first-time contributors, or all external contributors.
  - Private-fork options: run workflows, send write tokens, send secrets, require approval.
  - The default `GITHUB_TOKEN` permissions: restricted (read for `contents` and `packages`) or permissive (read/write).
  - Whether Actions may create and approve pull requests (off by default).
  - Artifact and log retention, and cache retention and size limits.
- The same settings are available through REST, for example:
  - `PUT /orgs/{org}/actions/permissions` with `{"enabled_repositories":"all","allowed_actions":"selected","sha_pinning_required":true}`
  - `PUT /orgs/{org}/actions/permissions/selected-actions` with `github_owned_allowed`, `verified_allowed` and `patterns_allowed`

### Manage runners at scale

| | Standard GitHub-hosted | Larger runners | Self-hosted |
|---|---|---|---|
| Who maintains | GitHub (new VM per job) | GitHub | You (OS, tools, patching) |
| Plans | All | GitHub Team / Enterprise Cloud | All |
| Networking | Shared IP ranges | Static IPs, Azure private networking (Linux/Windows) | Your network |
| Groups | — | Runner groups | Runner groups |
| Job time limit | 6 h per job | 6 h per job | 5 days per job |
| Cost | Free on public repositories; minutes on private | Per-minute | Free to GitHub; you pay for hardware |

- **Labels:** `ubuntu-latest`, `ubuntu-24.04`, `windows-latest`, `windows-2025`, `macos-latest`, the `*-arm` variants, and `ubuntu-slim` (a single-CPU container with a 15-minute job timeout). `-latest` labels move over time; for example, `macos-latest` began moving from macOS 15 to macOS 26 in June 2026.
- **Routing to self-hosted runners:** `runs-on: [self-hosted, linux, x64, gpu]` matches a runner that has **all** of those labels. You can also use `runs-on: { group: build-runners, labels: [linux] }`.
- **Self-hosted runner facts:**
  - Registered at repository, organization or enterprise level.
  - Needs only **outbound HTTPS on port 443** (long polling) and at least 70 kbps.
  - Docker container actions and service containers need a Linux runner with Docker installed.
  - An assigned job that isn't picked up within 60 s is re-queued. A job with no matching runner waits up to 24 h, then fails.
  - The runner application updates itself. With `--disableupdate` you must update within **63 days** of a new version, or jobs stop being assigned.
  - A runner that hasn't connected for more than **14 days** is removed automatically (more than 1 day for ephemeral runners).
  - **Ephemeral** runners (`./config.sh --ephemeral`) and **just-in-time** runners (created through REST) run one job and are de-registered. Use them for autoscaling, for example with **Actions Runner Controller** (Kubernetes).
- **Monitoring and troubleshooting:**
  - Status is **Idle**, **Active** or **Offline** under Settings → Actions → Runners.
  - Logs are in `_diag/`: `Runner_*` for the application and `Worker_*` for each job.
  - `./config.sh --check --url … --pat …` tests network access.
  - On Linux services, use `journalctl -u actions.runner.*`.
  - If Docker fails with `permission denied` on `docker.sock`, give the runner's service account access to Docker.
- **Security:** don't use self-hosted runners for **public** repositories. Anyone can open a pull request, and the machine isn't wiped between jobs.
- **Runner groups:**
  - They form a security boundary: choose which organizations, repositories and workflows can use the runners in a group.
  - New runners join the **Default** group, and a runner belongs to only one group at a time.
  - Only larger and self-hosted runners can be group members.
  - Orgs and enterprises can disable standard hosted runners so that every job goes through a group.

**IP allow lists and networking**
- If the organization or enterprise uses an **IP allow list**, add the self-hosted runners' egress IPs to it.
- GitHub-hosted IP ranges are published under the `actions` key of `GET /meta`. GitHub advises **against** allow-listing them because they're shared, broad cloud ranges. Use **larger runners with static IPs** (up to 10 per org or enterprise) or **Azure private networking** instead.
- Firewalls must allow `github.com`, `api.github.com` and `*.actions.githubusercontent.com`, plus `codeload.github.com` (downloading actions), `results-receiver.actions.githubusercontent.com` and `*.blob.core.windows.net` (logs, artifacts, caches), and `ghcr.io`/`*.pkg.github.com` (packages).

**Preinstalled software and installing more**
- Images and tool lists are maintained in the `actions/runner-images` repository and updated **weekly**. The job's **Set up job → Runner Image → Included Software** link shows the exact list for that run. SBOMs are attached to image releases.
- To get the tools you need:
  - Prefer **`setup-*` actions** (`setup-node`, `setup-python`, `setup-java`…). They pin versions, use the tool cache (`RUNNER_TOOL_CACHE`) and can cache dependencies.
  - On Ubuntu, run `sudo apt-get update && sudo apt-get install …`. Linux and macOS have passwordless `sudo`, and Windows runs as administrator with UAC disabled.
  - On macOS, use `brew install …`; on Windows, `choco install …`.
  - Alternatively, run the job in a `container:` image, build **custom images** for larger runners, or bake tools into your own self-hosted images.

### Manage encrypted secrets and variables

| Scope | Secrets limit | Variables limit | Notes |
|---|---|---|---|
| Organization | 1,000 | 1,000 | Access policy: all, private, or selected repositories |
| Repository | 100 | 500 | — |
| Environment | 100 | 100 | Only for jobs that reference the environment, and only after its protection rules pass |

- **Precedence:** the **lowest** level wins, so environment beats repository, which beats organization.
- **Size limits:** 48 KB per secret or variable. Organization and repository variables together are capped at 256 KB per run.
- **Naming:** letters, digits and `_` only; can't start with a digit or with `GITHUB_`; names are case-insensitive.
- **Using them:**
  - `${{ secrets.NAME }}` and `${{ vars.NAME }}`. Pass secrets to steps through `env:` or `with:`.
  - Secrets can't be used directly in `if:`.
  - Workflows triggered from forks don't receive secrets (only `GITHUB_TOKEN`), and Dependabot runs receive only Dependabot secrets.
  - Composite actions can't read the `secrets` context, so pass secrets as inputs.
  - A reusable workflow needs secrets passed explicitly or with `secrets: inherit`.
  - Org and repository secrets are read when the run is queued; environment secrets when the job referencing the environment starts.
- **Programmatic management:**
  - **CLI:** `gh secret set NAME`, `gh secret set NAME --env prod`, `gh secret set NAME --org ORG --repos a,b` (or `--visibility all`).
  - **REST:** first `GET …/actions/secrets/public-key`, then encrypt the value with **LibSodium** and `PUT /repos/{owner}/{repo}/actions/secrets/{name}` with `encrypted_value` and `key_id`. The org endpoint also takes `visibility` and `selected_repository_ids`.
  - Environment secrets use `/repos/{owner}/{repo}/environments/{env}/secrets/{name}`. Variables are plain text: `POST /repos/{owner}/{repo}/actions/variables`.

## Exam traps
- Choosing "allow only enterprise/organization actions" also blocks `actions/checkout`, unless you then allow "actions created by GitHub".
- SHA-pinning enforcement applies to **actions**; reusable workflows can still be referenced by tag.
- A job targeting several labels needs a runner that has **all** of them, not any one of them.
- The GitHub-hosted job limit is 6 hours; self-hosted is 5 days. A `GITHUB_TOKEN` can only be refreshed for 24 hours, though.
- Repository secrets override organization secrets of the same name, and environment secrets override both.
- Environment variables (`vars`) are available only after the job that references the environment starts.
- To give GitHub-hosted runners a fixed egress IP, use larger runners with static IPs; don't allow-list `/meta` ranges.

## Try it
**Mini project – "Govern an org sandbox" (about 20 minutes)**
1. In a test organization, set **Allow organization and select non-organization actions**, tick *Allow actions created by GitHub*, and add `!some-org/*`. Push a workflow that uses a blocked action and read the error.
2. Turn on **Require actions to be pinned to a full-length commit SHA** and fix the workflow by pinning `actions/checkout` to a SHA (with a `# v6` comment).
3. Register a self-hosted runner on a VM or container with `--ephemeral --labels gpu`. Run one job with `runs-on: [self-hosted, gpu]` and check the `_diag` logs.
4. Create an org secret with `gh secret set API_KEY --org ORG --repos app`, plus a repository secret with the same name but a different value. To see which one a step receives, compare `echo -n "$API_KEY" | sha256sum` with hashes of the two values (the raw value is masked in logs).
5. Read the **Included Software** link in **Set up job**, then install `jq` with `sudo apt-get` and compare.

**Docs:** [Disabling or limiting GitHub Actions for your organization](https://docs.github.com/en/organizations/managing-organization-settings/disabling-or-limiting-github-actions-for-your-organization) · [Self-hosted runners reference](https://docs.github.com/en/actions/reference/runners/self-hosted-runners) · [Managing access to self-hosted runners using groups](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/manage-access) · [Customizing GitHub-hosted runners](https://docs.github.com/en/actions/how-tos/manage-runners/github-hosted-runners/customize-runners) · [Secrets reference](https://docs.github.com/en/actions/reference/security/secrets) · [REST API: Actions secrets](https://docs.github.com/en/rest/actions/secrets)

## Self-check
- Which policy option would break every workflow that uses `actions/checkout`, and how do you fix it without opening up everything?
- Write an allow-list pattern that allows all of `octo-org` except one action.
- What network access does a self-hosted runner need, and when is it removed automatically?
- Why use ephemeral or JIT runners for autoscaling?
- How do you find which tools were on the runner image for a specific job?
- An org, a repository and an environment each define `DB_URL`. Which value does a job in that environment get?
- Describe the REST steps to create a repository secret.
