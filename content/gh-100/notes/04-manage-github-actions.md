## What this domain tests
Running GitHub Actions safely across a whole enterprise:
- sharing actions and reusable workflows internally
- restricting which actions can run
- choosing between GitHub-hosted, larger and self-hosted runners and organizing them into runner groups
- putting runners on private networks
- troubleshooting runners
- scoping secrets or replacing them with OIDC and external vaults

## Key concepts

### Reuse actions and workflows across the enterprise
- **Share from an internal or private repo** in its **Settings → Actions → General → Access**, choosing *Not accessible*, *Accessible from repositories in the ORG organization*, or *…in the ENTERPRISE enterprise*.
  - Actions in internal repos can only be used by private and internal repos.
  - Actions in private repos can only be used by private repos.
- **Reusable workflows** live in `.github/workflows/` (no subfolders), declare `on: workflow_call`, and are called at **job** level:

```yaml
jobs:
  build:
    uses: contoso/ci-templates/.github/workflows/build.yml@<full-commit-SHA>
    with:
      node-version: '20'
    secrets: inherit   # only within the same org or enterprise
```
- **Nesting and refs:**
  - Up to **10 levels** of nesting, and at most **50 unique reusable workflows** in one call tree.
  - Pin `@ref` to a SHA (safest), a tag or a branch. Expressions aren't allowed in `uses:`.
  - Workflow-level `env` isn't passed to the called workflow, and the called workflow can only *reduce* `GITHUB_TOKEN` permissions.
- **Workflow templates:** put them in the org's `.github` repo under `workflow-templates/`. Each `NAME.yml` needs a `NAME.properties.json` with `name` and `description`.
- **Mandatory CI:** in an org or enterprise ruleset, add **"Require workflows to pass before merging"**. It supports `pull_request`, `pull_request_target` and `merge_group` workflows and can start in Evaluate mode.

### Organization and enterprise Actions policies
- **Where:** Enterprise **Policies → Actions** and org **Settings → Actions → General**. A setting the enterprise disables can't be re-enabled by an org, and the same goes for org → repo.
- **Which orgs and repos can use Actions:** all, selected, or none.
- **Allowed actions and reusable workflows:** *all*, *enterprise only*, or *enterprise + selected non-enterprise*.
  - The last option can allow GitHub-created actions, verified Marketplace creators, and an allow/block pattern list such as `octo-org/*, !octo-org/risky@*`.
  - The pattern list is capped at 1,000 entries.
- **"Require actions to be pinned to a full-length commit SHA"** is a separate checkbox.
- **Retention:**
  - Artifacts and logs default to 90 days. Public repos allow 1–90 days, private and internal repos 1–400.
  - Cache defaults are 7 days and 10 GB per repo.
- **Fork pull requests:**
  - Public repos can require approval for first-time contributors.
  - Private/internal repos can separately allow running workflows from forks, sending write tokens, sending secrets, and requiring approval.
- **`GITHUB_TOKEN` default permissions:** **read-only** for enterprises and orgs created on or after 2 February 2023. "Allow GitHub Actions to create and approve pull requests" is **off** by default.
- **Runners:** the enterprise can disable repo-level self-hosted runners for all orgs (or in all EMU repositories). At org level, repo-level runners can be allowed for all repos, selected repos, or none.

### Runner options
| | Standard GitHub-hosted | Larger runners | Self-hosted (incl. ARC) |
|---|---|---|---|
| Maintained by | GitHub (fresh VM per job, images updated weekly) | GitHub | You (OS, tools, patching) |
| Plans | All | GitHub Team / Enterprise Cloud | All |
| Cost | Free in public repos; private draws on included compute | Per-minute, also in public repos | No GitHub compute charge |
| Static IP / Azure private networking | No | Yes (Linux/Windows) | Your own network |
| Grouping and autoscaling | No | Runner groups, autoscaling, GPU, custom images | Runner groups; autoscale with ARC or ephemeral/JIT runners |

- **Who can add self-hosted runners:**
  - repo level: repo admins
  - org level: org owners, or the custom permission "Manage organization runners and runner groups"
  - enterprise level: enterprise owners
  - Registration tokens expire after 1 hour.
- **Self-hosted runners in public repos** are risky because forks can run code on them. Groups block public repos by default.
- **Ephemeral or JIT runners** take one job and then deregister. GitHub recommends them for autoscaling. **Actions Runner Controller (ARC)** is the reference Kubernetes autoscaler (runner scale sets, installed with Helm).
- **Labels and routing:**
  - Default labels are `self-hosted`, the OS (`linux`, `windows`, `macOS`) and the architecture (`x64`, `ARM`, `ARM64`).
  - A job needs a runner that has **all** of its `runs-on` labels.
  - `runs-on: { group: prod-runners, labels: [linux] }` requires both the group and the labels to match.
- **Updates and network:**
  - Runners auto-update. One that isn't updated within 63 days (30 on GHES) stops receiving jobs.
  - Runners need **outbound HTTPS on port 443** to reach GitHub.
  - Configure a proxy with `https_proxy`, `http_proxy` and `no_proxy`, or in a `.env` file, then restart the runner.

### Runner groups
- **Default group:** every org has one, and new runners land there unless you pass `--runnergroup`.
- **Enterprise groups** are shared with selected orgs. **Org groups** restrict access to selected repos and to selected **workflows**: pin a normal workflow to a branch, or a reusable workflow to a branch, tag or SHA.
- **Public repos** can't use a group unless you allow it.
- **Duplicate names:** if an org group and an enterprise group share a name, workflows fail. Prefix the name with `org/` or `ent/`.
- **Larger runners** are managed in runner groups too. Azure private networking is attached to a group.

### Networking: IP allow lists and Azure private networking
- **IP allow lists:** an enterprise or org allow list also applies to `GITHUB_TOKEN` calls, so standard GitHub-hosted runners get blocked. Use self-hosted runners, **larger runners with static IPs**, or **Azure private networking** (where your subnet's IPs are what count).
- **Azure private networking**:
  - **Applies to:** GitHub-hosted *larger* runners (Ubuntu/Windows) only.
  - **How it works:** each runner's NIC is placed in your Azure VNet subnet, so it can reach private resources. Static IPs and private networking can't be combined.
  - **Setup:**
    1. In Azure, register the `GitHub.Network` resource provider.
    2. Delegate a subnet to `GitHub.Network/networkSettings`.
    3. Create a `GitHub.Network/networkSettings` resource using the enterprise `databaseId` as `businessId`.
    4. Copy the returned GitHub ID.
    5. In GitHub, go to **Enterprise Settings → Hosted compute networking → New network configuration**.
    6. Attach the configuration to a runner group.
  - **Sizing:** size the subnet for peak concurrency plus about 30%. GitHub needs no inbound access.
  - **Org-level network configurations** require the enterprise policy **Hosted compute networking** to be enabled.

### Monitor and troubleshoot runners
- **Status:** *Idle* (ready), *Active* (running a job), *Offline* (not connected).
  - A self-hosted runner offline for **more than 14 days** is removed automatically; ephemeral runners after 1 day.
- **Connectivity check:** `./config.sh --check --url URL --pat TOKEN` reports PASS or FAIL per GitHub service.
- **Logs:** `_diag/Runner_*.log` for the runner application and `_diag/Worker_*.log` for each job.
- **"Waiting for a runner…":**
  - No online runner matches **all** the labels or the group, or the group doesn't allow this repo or workflow.
  - A job that stays queued for 24 hours fails.
- **Actions metrics** (org **Insights**) show usage (minutes) and performance (queue and run times, failure rates). Access needs the "View organization Actions metrics" permission or org owner.

### Encrypted secrets
| Level | Who manages | Scope |
|---|---|---|
| Organization | Org owners or "Manage organization Actions secrets" | All repos, private repos, or **selected repos** |
| Repository | Users with write access | That repo |
| Environment | Repo admins | Jobs that reference the environment; read when the job starts, after protection rules pass |

- **Precedence** for the same name: **environment > repository > organization**.
- **Limits:**
  - 1,000 org secrets, 100 per repo, 100 per environment, 48 KB each.
  - A workflow sees only the first 100 org secrets, sorted alphabetically.
- **Naming:** letters, digits and `_` only. No `GITHUB_` prefix, can't start with a digit, and names are case-insensitive.
- **Forks and Dependabot:**
  - Workflows triggered from **forks** get no secrets (except a read-only `GITHUB_TOKEN`).
  - Dependabot-triggered runs only get **Dependabot secrets**.

### Third-party vaults and OIDC
- **Prefer OIDC over stored cloud keys.** The job asks GitHub for a short-lived OIDC token and exchanges it with the cloud or vault.
  - The workflow needs `permissions: id-token: write`.
  - The issuer is `https://token.actions.githubusercontent.com`.
- **Trust conditions** use claims such as `sub`:
  - `repo:ORG/REPO:environment:prod`
  - `repo:ORG/REPO:ref:refs/heads/main`
  - Customize the claims with the REST API, for example to include `job_workflow_ref`.
- **HashiCorp Vault:**
  - Enable the `jwt` auth method with GitHub's issuer and discovery URL.
  - Create a role with `bound_claims`.
  - In the workflow, call `hashicorp/vault-action` with `method: jwt`.
- **Azure:**
  - Create an Entra ID app with a **federated credential** (audience `api://AzureADTokenExchange`).
  - Use `azure/login` with `client-id`, `tenant-id` and `subscription-id`. There's no client secret.

```yaml
permissions:
  id-token: write
  contents: read
steps:
  - uses: azure/login@<version-or-SHA>
    with:
      client-id: ${{ vars.AZURE_CLIENT_ID }}
      tenant-id: ${{ vars.AZURE_TENANT_ID }}
      subscription-id: ${{ vars.AZURE_SUBSCRIPTION_ID }}
```

### GHES notes
- Actions is **off by default**. It needs external blob storage (Azure Blob, Amazon S3, Google Cloud Storage or S3-compatible MinIO) and runs on **self-hosted runners only**.
- To use public actions, enable **GitHub Connect** ("Users can utilize actions from GitHub.com in workflow runs") or sync them with the `actions-sync` tool for air-gapped instances.

## Exam traps
- **"Enterprise only" also blocks `actions/checkout`.** Choose *enterprise + selected* and allow GitHub-created actions.
- **A reusable workflow is called with `jobs.<id>.uses`** at job level. It can't be called as a step.
- **Standard GitHub-hosted runners have no static IP and no VNet injection.** Both need **larger runners**.
- **The runner connectivity check** is `config.sh --check`, not `run.sh`.
- **Environment secrets override** repository and organization secrets with the same name.
- **An org secret limited to private repos** isn't available to public repos.
- **New enterprises default to a read-only `GITHUB_TOKEN`.** Grant extra scopes per workflow with `permissions:`.
- **Self-hosted runners connect *out* to GitHub over HTTPS 443.** Plan outbound firewall/proxy rules, and add the runners' IPs to any IP allow list.

## Try it
In a trial org (about 20 minutes):
1. Create an **internal** repo `ci-templates` with `.github/workflows/build.yml` (`on: workflow_call`). Set its Actions **Access** to the enterprise or organization.
2. Call it from another repo at job level, pinned to a commit SHA, with `secrets: inherit`.
3. In org **Settings → Actions → General**, choose the option that allows your organization's actions **plus selected non-organization** actions and reusable workflows. Allow only GitHub-created actions, and tick **Require actions to be pinned to a full-length commit SHA**. Re-run and observe any blocked steps.
4. Register a self-hosted runner in a new runner group restricted to one repo. Run `./config.sh --check`, then target it with `runs-on: { group: GROUP, labels: [self-hosted] }`.
5. Create an org secret scoped to **selected repos** and an environment secret with the same name. Print which one wins (masked) in a job that uses the environment.

**Docs:** [Share actions and workflows with your enterprise](https://docs.github.com/en/enterprise-cloud@latest/actions/how-tos/reuse-automations/share-with-your-enterprise) · [Reuse workflows](https://docs.github.com/en/enterprise-cloud@latest/actions/how-tos/reuse-automations/reuse-workflows) · [Managing access to self-hosted runners using groups](https://docs.github.com/en/enterprise-cloud@latest/actions/how-tos/manage-runners/self-hosted-runners/manage-access) · [Monitoring and troubleshooting self-hosted runners](https://docs.github.com/en/enterprise-cloud@latest/actions/how-tos/manage-runners/self-hosted-runners/monitor-and-troubleshoot)

## Self-check
- Which Access setting lets every repo in the enterprise use an action stored in an internal repo?
- What is the maximum nesting depth for reusable workflows?
- An enterprise IP allow list breaks your CI on GitHub-hosted runners. Name two fixes.
- Which Azure resource provider and subnet delegation does private networking require?
- A job sits at "Waiting for a runner" with a matching label online. What group setting could block it?
- The same secret name exists at org, repo and environment level. Which value does a job with `environment: prod` get?
- Which workflow permission is mandatory for OIDC, and what does it allow?
