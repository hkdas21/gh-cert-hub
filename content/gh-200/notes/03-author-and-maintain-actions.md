## What this domain tests
Whether you can build a custom action of the right type, write its `action.yml`, use workflow commands from inside the action, and ship it so others can use it safely. That covers repository layout, Marketplace rules, versioning, and how immutable releases affect consumers who pin versions. Weight: 15–20%.

## Key concepts

### Identify and implement action types

| | JavaScript | Docker container | Composite |
|---|---|---|---|
| `runs.using` | `node20` or `node24` + `main:` | `docker` + `image:` | `composite` + `steps:` |
| Runner OS | Linux, Windows, macOS | **Linux only** (self-hosted runners need Docker) | Any OS the steps support |
| Speed | Fast, runs directly on the runner | Slower, because the image is built or pulled | Same as the steps inside it |
| Dependencies | Bundle them (for example into `dist/index.js` with rollup or `@vercel/ncc`); don't commit `node_modules` | Packaged in the image | Whatever the steps install |
| Inputs | `INPUT_<NAME>` env vars / `core.getInput()` | Pass them with `args:` in `action.yml` | Through the `inputs` context, **not** `INPUT_*` |
| Good for | Logic that calls the GitHub API (via `@actions/core` and `@actions/github`) | A fixed OS or toolchain | Reusing a sequence of `run` and `uses` steps |

```yaml
# action.yml – JavaScript
name: 'Hello'
description: 'Greets someone'
inputs:
  who-to-greet: { description: 'Name', required: true, default: 'World' }
outputs:
  time: { description: 'Greeting time' }
runs:
  using: node24
  main: dist/index.js
  post: dist/cleanup.js        # optional; pre/post run by default (pre-if/post-if default to always())
```
```yaml
# action.yml – Docker
runs:
  using: docker
  image: Dockerfile            # or docker://ghcr.io/owner/image:tag
  args: [ '${{ inputs.who-to-greet }}' ]
  entrypoint: /entrypoint.sh   # optional override of ENTRYPOINT
```
```yaml
# action.yml – composite
runs:
  using: composite
  steps:
    - run: ${{ github.action_path }}/scripts/setup.sh
      shell: bash              # shell is REQUIRED on every run step
    - id: rnd
      run: echo "n=$RANDOM" >> "$GITHUB_OUTPUT"
      shell: bash
outputs:
  number:
    description: 'Random number'
    value: ${{ steps.rnd.outputs.n }}   # composite outputs need value:
```

**Immutable releases and pinning**
- When **immutable releases** are enabled for a repository or organization, a published release's tag can't be moved or deleted and its assets can't be changed. GitHub also generates a release attestation. The title and notes stay editable.
- Consumers who pin to an immutable release tag, or to a full commit SHA, always get the same code. A plain Git tag such as `v1` can still be moved.
- GitHub-hosted runners resolve actions from immutable action packages when they are available. Self-hosted runners must be able to reach `pkg.actions.githubusercontent.com`, which `*.actions.githubusercontent.com` already covers.

**Troubleshooting action execution**

| Symptom | Likely cause / fix |
|---|---|
| Docker action fails on `windows-latest` or `macos-latest` | Docker actions are Linux-only; use `ubuntu-*` |
| `Cannot find module '@actions/core'` | Dependencies weren't bundled or committed; commit the built `dist/` |
| Composite step error: shell required | Add `shell:` to each `run` step |
| Local `./.github/actions/x` not found | Add `actions/checkout` before using a `./` path |
| Can't use an action from another private repository | Its **Actions → General → Access** setting doesn't allow your repository |
| Docker action can't write to `GITHUB_WORKSPACE` | The Dockerfile sets `USER`; actions must run as the default (root) user |
| An input marked `required: true` is empty, but there's no error | `required` doesn't fail automatically; validate in your code and call `core.setFailed()` |
| Need more detail | Set `ACTIONS_STEP_DEBUG=true` to see `core.debug()` / `::debug::` output |

### Define action structure and metadata
- **Metadata file:** `action.yml` (preferred) or `action.yaml`. Required keys: `name`, `description` and `runs`. Optional: `author`, `inputs` (each needs `description`), `outputs`, `branding`.
- `inputs.<id>.deprecationMessage` logs a warning when someone still uses an input you plan to remove.
- `branding:` sets the `icon` (a Feather icon name) and `color` shown in Marketplace.
- Recommended layout:
```text
my-action/                  (its own public repository, for Marketplace)
├── action.yml              ← at the root
├── dist/index.js           ← bundled code (JavaScript)
├── Dockerfile, entrypoint.sh   (Docker)
├── README.md               ← inputs, outputs, secrets, env vars, example usage
└── LICENSE
app-repo/.github/actions/build/action.yml   ← private action stored with the app
```

**Workflow commands inside actions (toolkit ↔ command)**

| `@actions/core` | Equivalent |
|---|---|
| `setOutput()` | Write `name=value` to `$GITHUB_OUTPUT` |
| `exportVariable()` | Write to `$GITHUB_ENV` |
| `addPath()` | Write to `$GITHUB_PATH` |
| `setSecret()` | `::add-mask::` |
| `summary` | Write to `$GITHUB_STEP_SUMMARY` |
| `saveState()` / `getState()` | `$GITHUB_STATE` → `STATE_<name>` (shares values between pre, main and post) |
| `error()`/`warning()`/`notice()` | `::error::` / `::warning::` / `::notice::` annotations |
| `setFailed()` | `::error::` followed by a non-zero exit code |

- An action fails when it exits with a non-zero code; exit code `0` means success.
- `GITHUB_STATE` is only available inside actions, not in plain `run` steps.

### Distribute and maintain actions

| Model | Who can use it | How |
|---|---|---|
| Same repository | Workflows in that repository | `uses: ./.github/actions/name` (check out first) |
| Private repository | Repositories owned by the same user, or in the same org | Repository **Settings → Actions → General → Access** |
| Internal or private repository in an enterprise | Repositories in the enterprise's organizations | Access setting; internal actions can't be used by public repositories |
| Public repository | Everyone | `uses: owner/repo@ref` |
| GitHub Marketplace | Everyone, listed and searchable | Publish from a release |

**Publishing to GitHub Marketplace**
- The action must be in a **public** repository with a **single** `action.yml` at the root. Other metadata files in subfolders aren't listed.
- The `name` must be unique. It can't match an existing action, a user or organization (unless you own it), a Marketplace category, or a reserved GitHub feature name.
- The account must accept the Marketplace Developer Agreement, and the publisher must use two-factor authentication.
- To publish, draft a release, tick **Publish this Action to the GitHub Marketplace**, choose categories, enter a tag, then **Publish release**. Listings aren't reviewed by GitHub.
- The *verified creator* badge marks partner organizations that GitHub has verified.

**Versioning and release strategy**
- Use semantic version tags (`v1.4.2`) and keep a **major** tag (`v1`) that you move to the latest compatible release. Create a new major tag (`v2`) for breaking changes, such as renamed inputs.
- With immutable releases enabled: create an (immutable) GitHub release for exact versions such as `v1.4.2`, and use plain Git tags for `v1` and `v1.4`, which you move with `git tag -f v1 && git push -f --tags`.
- How consumers reference an action:
  - `@<full-40-char-SHA>` is the most stable and secure (short SHAs aren't allowed).
  - `@v1` is convenient and picks up fixes.
  - `@main` can break at any time.
- Develop on release branches, and don't point users at the default branch.
- Avoid hard-coding `https://api.github.com`. Use `GITHUB_API_URL` or `@actions/github` so the action also works on GHE.com and GitHub Enterprise Server.

## Exam traps
- In a **composite** action, `run` steps need `shell:` and inputs come from `${{ inputs.x }}`. The `secrets` context isn't available, so pass secrets in as inputs.
- **Docker** actions run only on Linux; **JavaScript** actions run on all three operating systems.
- `required: true` on an input doesn't make the action fail when the input is missing.
- `runs.pre` isn't supported for local actions.
- A Marketplace action needs a public repository with exactly one root `action.yml`.
- A moved `v1` tag changes what `@v1` runs. Only a full SHA or an immutable release pins the code.
- Composite action outputs need `value:`; JavaScript and Docker outputs only declare `description`.

## Try it
**Mini project – "One action, three flavours" (about 20 minutes)**
1. In `.github/actions/greet/action.yml`, write a **composite** action with a `who` input and a `greeting` output. Call it with `uses: ./.github/actions/greet` after `actions/checkout`.
2. Rewrite it as a **JavaScript** action (`node24`) that uses `core.getInput`, `core.setOutput` and `core.summary`. Bundle it to `dist/` and commit the bundle.
3. Try `runs-on: windows-latest` for a Docker version and watch it fail; switch to `ubuntu-latest`.
4. Tag `v1.0.0` and move the `v1` tag. Reference the action by SHA in a second repository, and let Dependabot update the pin.
5. Optional: move it to its own public repository, add `branding`, and draft a Marketplace release (don't publish).

**Docs:** [Metadata syntax reference](https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax) · [Creating a composite action](https://docs.github.com/en/actions/tutorials/create-actions/create-a-composite-action) · [Creating a JavaScript action](https://docs.github.com/en/actions/tutorials/create-actions/create-a-javascript-action) · [Creating a Docker container action](https://docs.github.com/en/actions/tutorials/use-containerized-services/create-a-docker-container-action) · [Publishing actions in GitHub Marketplace](https://docs.github.com/en/actions/how-tos/create-and-publish-actions/publish-in-github-marketplace)

## Self-check
- Which action type should you choose for a tool that needs a specific Linux distribution, and which runners can run it?
- What are the three required top-level keys in `action.yml`?
- How does a composite action read its inputs, and why can't it read `secrets` directly?
- Which toolkit function corresponds to `::add-mask::`, and which file backs `core.saveState`?
- List the Marketplace publishing requirements.
- How do immutable releases change the way you manage `v1.2.3` and `v1`?
- Why is `@<full SHA>` safer than `@v1`, and what do you give up by using it?
