## What this domain tests
Whether you can harden workflows and keep them fast and affordable. That means gating deployments with environments, choosing trustworthy actions, closing script-injection holes, least-privilege `GITHUB_TOKEN` scopes, OIDC instead of stored cloud keys, SHA pinning, allow/deny policies, and artifact attestations, plus caching, retention and scaling choices. Weight: 10–15%, but security ideas appear in every other domain too.

## Key concepts

### Implement security best practices
**Environment protections and approval gates**

| Rule | Detail |
|---|---|
| Required reviewers | Up to 6 users or teams; **one** approval is enough. *Prevent self-review* stops the person who triggered the deployment from approving it |
| Wait timer | 1–43,200 minutes (30 days); waiting time isn't billed |
| Deployment branches and tags | No restriction, protected branches only, or selected name patterns (matched against `GITHUB_REF`) |
| Admin bypass | Allowed by default; you can disable it |
| Custom rules | GitHub App–based gates (for example ServiceNow or Datadog), in public preview; at most 6 rules enabled per environment |

- Environment secrets are released **only after** the rules pass. A job can wait up to 30 days for approval.
- Referencing an environment that doesn't exist creates it, without any protection rules.
- Plan availability: required reviewers and wait timers in **private** repositories need GitHub Enterprise; on Free, Pro and Team plans they work only in public repositories.

**Trustworthy actions**
- Prefer actions created by GitHub (`actions/*`, `github/*`) and Marketplace **verified creators**, and still read the source code.
- Pin actions to a full SHA. Turn on Dependabot (`package-ecosystem: "github-actions"`) to update the pins. Note that Dependabot *alerts* only cover actions referenced by semantic version, not by SHA.
- The dependency graph lists the actions your workflows use. Code scanning (CodeQL) and OpenSSF Scorecards flag risky workflow patterns.
- Add `.github/workflows/` to **CODEOWNERS** so workflow changes need review.

**Script injection**
- Untrusted input includes anything an outsider controls, such as `github.event.issue.title`, `…pull_request.body`, `github.head_ref`, commit messages, labels and email addresses.
- `${{ }}` is expanded **before** the shell script runs, so attacker text becomes code:
```yaml
# VULNERABLE
- run: echo "Checking ${{ github.event.pull_request.title }}"
# SAFE: intermediate env var, quoted
- env:
    TITLE: ${{ github.event.pull_request.title }}
  run: echo "Checking $TITLE"
```
- Other mitigations: pass the value as an **input to an action** instead of using it in inline script, use least-privilege `permissions`, and validate input.
- `pull_request_target` and `workflow_run` run with secrets and write tokens. **Never check out and run untrusted pull request code** in them. Treat artifacts from other workflows as untrusted.

**`GITHUB_TOKEN` lifecycle**
- A new GitHub App installation token is created for **each job**. It's scoped to the workflow's repository and expires when the job ends (at most 6 hours on GitHub-hosted runners; it can only be refreshed for 24 hours on self-hosted runners).
- Its default permissions come from the enterprise, organization or repository setting: *restricted* (read for `contents` and `packages`) or *permissive*. `permissions:` in the workflow then adjusts them. Fork pull requests get read-only access.
- Actions it performs don't create new workflow runs, except `workflow_dispatch` and `repository_dispatch`.
- Compared with a **PAT**: a PAT is long-lived, tied to a person, and usually broader in scope. For cross-repository automation, prefer a GitHub App installation token.
```yaml
permissions:
  contents: read          # workflow default
jobs:
  release:
    permissions:
      contents: write     # only this job can push tags
      id-token: write     # needed for OIDC
```

**OpenID Connect (OIDC)**
- Grant `id-token: write`. In the cloud provider, configure a trust policy that checks claims such as `sub` (for example `repo:octo-org/octo-repo:environment:prod` or `…:ref:refs/heads/main`), `aud` and `job_workflow_ref`. The workflow then exchanges its job-scoped JWT for a **short-lived** cloud token, so no cloud secret is stored in GitHub.
- Repositories created after 15 July 2026 use an immutable default subject format that includes owner and repository IDs.
- Organization admins can add repository custom properties as `repo_property_*` claims.

**SHA pinning and usage policies**
- Use `uses: actions/checkout@<40-char-sha> # v6`. Check that the SHA comes from the action's own repository, not a fork.
- Tags can be moved or deleted; immutable releases lock tags for new releases.
- Org and enterprise policies can **require full-length SHA pinning** and **allow or block** actions by pattern, for example `octo-org/*, !octo-org/legacy@*`. (Newer repositories can also lock all direct and transitive dependencies with a **workflow dependency lockfile**.)

**Artifact attestations (build provenance)**
```yaml
permissions:
  id-token: write
  contents: read
  attestations: write
  # packages: write   ← when attesting a container image
steps:
  - run: make dist/app
  - uses: actions/attest@v4
    with:
      subject-path: dist/app      # images: subject-name + subject-digest + push-to-registry: true
```
- Verify with `gh attestation verify dist/app -R octo-org/app`, or `gh attestation verify oci://ghcr.io/octo-org/app:1.0 -R octo-org/app`. Add `--predicate-type` for SBOM attestations.
- Attestations alone meet **SLSA v1.0 Build Level 2**. Building inside a shared **reusable workflow** can reach **Build Level 3**.
- Public repositories sign with the Sigstore public-good instance, which writes to a public transparency log; private repositories use GitHub's own Sigstore instance.
- Private and internal repositories need **GitHub Enterprise Cloud** for attestations.
- Attestations only help if consumers **verify** them before deploying. Sign releases, not every test build.
- Immutable releases also produce a release attestation, which you can check with `gh release verify`.

### Optimize workflow performance and cost
- **Caching:**
  - Use the `cache:` option of `setup-*` actions or `actions/cache`, with keys such as `${{ runner.os }}-npm-${{ hashFiles('**/package-lock.json') }}` and broader `restore-keys`.
  - Caches unused for 7 days are evicted, and the default limit is 10 GB per repository. Admins with a payment method on file can raise the size and retention limits, and extra storage is billed.
  - `cache-mode: read | write | write-only | none` limits what a job may restore or save. Low-trust triggers such as `pull_request_target`, `issue_comment` and `workflow_run` get **read-only** access to the default branch cache by default, which helps prevent cache poisoning.
  - Never cache secrets.
- **Artifacts:** set a short `retention-days` for temporary hand-offs, and set org or repository retention defaults in the UI or with `PUT …/actions/permissions/artifact-and-log-retention`.
- **Avoid wasted runs:**
  - Use `paths`/`branches` filters, and `concurrency` with `cancel-in-progress: true` for superseded commits.
  - Set `timeout-minutes` so a hung job doesn't burn up to 360 minutes.
  - Keep `fail-fast` on, and trim matrices with `exclude` and `max-parallel`.
- **Right-size runners:** `ubuntu-slim` for light automation, larger runners (more CPU, GPU, static IP) for heavy builds, and ephemeral self-hosted runners with Actions Runner Controller for elastic capacity on your own infrastructure.
- **Know the concurrency limits:** GitHub-hosted job concurrency depends on the plan (for example 20 on Free and 500 on Enterprise for standard runners). One matrix can create at most 256 jobs.
- **Reuse:** centralize logic in reusable workflows and composite actions, and keep workflow files under 500 KB.

## Exam traps
- An approval gate goes on an **environment**, not in the workflow YAML (the YAML only says `environment: prod`).
- Quoting `"${{ … }}"` inside `run:` does **not** stop injection. Use an intermediate `env` variable.
- `id-token: write` lets the job request an OIDC token. It doesn't grant write access to the repository.
- `pull_request_target` runs the **base** branch's workflow with secrets, so checking out the PR head there is the classic "pwn request".
- Attestations need `attestations: write` **and** `id-token: write`, plus `packages: write` for images pushed to GHCR.
- A cache is for dependencies (best-effort and evictable); an artifact is for outputs you must keep or hand off.
- Dependabot can update SHA pins, but SHA-pinned actions don't get Dependabot *alerts*.

## Try it
**Mini project – "Harden a deploy pipeline" (about 20 minutes)**
1. Create a `production` environment with one required reviewer, *Prevent self-review*, and a `main`-only deployment branch rule. Add a `DEPLOY_KEY` environment secret.
2. Set top-level `permissions: contents: read`, and give only the deploy job `id-token: write` with `environment: production`.
3. Replace any inline `${{ github.event.* }}` in `run:` with `env:` variables. Pin every third-party action to a full SHA and add a `.github/dependabot.yml` for `github-actions`.
4. Build a binary, attest it with `actions/attest`, download it, and run `gh attestation verify`.
5. Add `concurrency` with `cancel-in-progress`, `timeout-minutes: 15`, `setup-node` caching and `retention-days: 3`, then compare run times.

**Docs:** [Deployments and environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments) · [Script injections](https://docs.github.com/en/actions/concepts/security/script-injections) · [OpenID Connect reference](https://docs.github.com/en/actions/reference/security/oidc) · [Using artifact attestations](https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations) · [Dependency caching reference](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching) · [Keeping your actions up to date with Dependabot](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/auto-update-actions)

## Self-check
- Which environment rule stops the person who triggered a deployment from approving it?
- Rewrite a vulnerable `run: echo "${{ github.event.issue.title }}"` safely, and explain why it works.
- When does a `GITHUB_TOKEN` expire, and how do you restrict its scopes for one job only?
- What does a cloud trust policy check in the OIDC token, and which permission requests the token?
- Which permissions and action generate a build provenance attestation, and how do consumers verify it?
- Which SLSA build level do attestations give on their own, and how do you reach Level 3?
- Name four changes that cut run time or minutes without lowering quality.
