# CI/CD Pipeline

This is the **complete reference** for how changes flow from your laptop to npm.
It covers every scenario — bug fix, feature, breaking change, doc-only edit, urgent
hotfix, pre-release — and the exact commands and CI jobs each one triggers.

For a **quick-reference** of the local commands you'll type most days, see
[Release Helper](./release-helper.md). For the high-level overview, see
[RELEASING.md](https://github.com/whereq/whereq-react/blob/main/RELEASING.md).

---

## 1. Architecture at a glance

```
                   ┌───────────────────────────────────────────────┐
                   │                       GitHub                  │
                   │  ┌─────────┐  ┌─────────┐  ┌──────────────┐  │
                   │  │ ci.yml  │  │release  │  │   docs.yml    │  │
                   │  │         │  │  .yml   │  │ (VitePress +  │  │
                   │  │ verify  │  │changeset│  │  Storybook)   │  │
                   │  └─────────┘  └────────┬┘  └──────────────┘  │
                   │                        │                      │
                   └────────────────────────┼──────────────────────┘
                                            │
                  ┌─────────────────────────┴─────────────────────┐
                  │                                               │
                  ▼                                               ▼
           ┌────────────┐                                ┌──────────────┐
           │   npm      │                                │ GitHub Pages │
           │  registry  │                                │  (docs + sb) │
           └────────────┘                                └──────────────┘

  Developer (you)   ──▶ feat/*  ──PR──▶  main  ──▶ bot PR  ──merge──▶  npm publish
                     (local)            (1 PR)    (1 PR)
```

| Workflow | Trigger | What it does |
|---|---|---|
| `.github/workflows/ci.yml` | PR opened / updated / push to `main` | `pnpm typecheck · lint · test · build`. The "green bar". |
| `.github/workflows/release.yml` | push to `main` | Uses [`changesets/action@v1`](https://github.com/changesets/action). Either **opens/updates a "release: version packages" PR** (when changesets are pending) or **publishes to npm** (when no changesets remain). |
| `.github/workflows/docs.yml` | push to `main` | Builds VitePress + Storybook, deploys to GitHub Pages. |

---

## 2. The single-branch model

There is exactly **one long-lived branch: `main`**. Everything flows through it via PRs:

```
                  feat/* ──┐
                  feat/* ──┼──▶  main ──▶ npm
                  fix/*  ──┘
```

- **Every PR targets `main`.** The `dev` branch still exists on the remote, but it is dormant — nothing is merged into it and no PR targets it. The workflows only trigger on `main`, so it can be deleted whenever nobody needs it any more.
- **`main` is protected.** Direct pushes fail; only PRs land here.
- **The changesets bot opens a "release" PR.** This is a second PR you'll review and merge after your feature PR — it's what actually bumps the version and triggers publishing.

---

## 3. The two-PR release pattern

Every release follows the same two-PR rhythm:

```
                YOU                              BOT                       CI
                ──                              ────                     ─────

① Open PR #N: feat/* → main
   - includes .changeset/<name>.md
   - CI: typecheck · lint · test · build               ─────▶
                                                                       ✓ green
                                                                       ── merge ──▶
                ─────────── merge #N ─────────────────────────────────────────▶

② release.yml runs (on push to main):
   - changesets detected → version PR opened
   - commit:  release: version packages
   - bumps package.json, rewrites CHANGELOG.md
                                                                       ── merge ──▶
                ─────────── merge version PR ────────────────────────────────▶

③ release.yml runs again (on push to main):
   - no changesets left
   - pnpm run release → build → changeset publish
   - uploads to npm with provenance (OIDC)
   - creates the annotated vX.Y.Z tag + the GitHub Release
                                                                       ✓ done
```

You never `npm publish` from your machine. The publish runs in CI through npm trusted publishing (OIDC) — there is no npm token to keep.

An **internal-only** change (tooling, CI, docs) has no changeset and so no second PR: step ① merges straight into `main`, the bot opens no version PR, and nothing is published to npm. `docs.yml` still rebuilds the site. Say so explicitly with `bin/release.sh ship --no-changeset`.

---

## 4. Scenarios — what to do for each kind of change

Every scenario starts the same way: branch off `main`, develop, commit. They diverge at the **changeset step** and the **bump type**.

### 4.1 Bug fix (patch bump, e.g. 0.4.0 → 0.4.1)

```
patch   = 0.4.0  →  0.4.1   (bug fixes, internal refactors, perf improvements)
```

**When to use:** anything that fixes existing behavior without adding API surface or breaking it.

```bash
git checkout -b fix/scrollbar-autohide-flake
# edit src/scrollbar/Scrollbar.tsx
# add a regression test
pnpm changeset            # pick "patch", write: "Fix autohide flake on Firefox"
bin/release.sh ship       # squash + green-bar + push (you open the PR)
```

What hits npm: `0.4.1` once the bot's version PR merges. Patch bumps don't bump the minor, so consumers' `^0.4.0` ranges still resolve.

---

### 4.2 Feature (minor bump, e.g. 0.4.0 → 0.5.0)

```
minor   = 0.4.0  →  0.5.0   (new components, new optional props, new exports)
```

**When to use:** anything that adds API surface (new component, new prop, new helper export) without breaking existing usage.

```bash
git checkout -b feat/modal-component
# add src/modal/Modal.tsx, Modal.test.tsx, Modal.stories.tsx, index.ts
# add docs/components/modal.md
# export from src/index.ts
pnpm changeset            # pick "minor", write: "Add Modal component"
bin/release.sh ship
```

What hits npm: `0.5.0`. Existing `^0.4.0` consumers do NOT auto-upgrade (the `^` lock excludes the minor), which is the intended safe-default behavior.

---

### 4.3 Breaking change (major bump, e.g. 0.4.0 → 1.0.0)

```
major   = 0.4.0  →  1.0.0   (renamed props, removed APIs, behavior changes)
```

**When to use:** any change that would break a consumer's existing code. This should be **rare** while the library is `0.x.y` (pre-1.0); once we hit `1.0.0`, breaking changes are reserved for genuine reasons.

```bash
git checkout -b refactor/rename-thumbColor-to-thumbFg
# find/replace across the codebase
# update tests, stories, docs
# update README's API table
pnpm changeset            # pick "major", write:
                          #   "BREAKING: rename `thumbColor` to `thumbFg`.
                          #    Update consumers via codemod or `sed`."
bin/release.sh ship
```

What hits npm: `1.0.0`. Existing `^0.x` consumers do NOT auto-upgrade across the major.

**Pre-1.0 caveat:** for `0.x.y` libraries, semver treats minor as the breaking-change boundary. Our project uses strict semver regardless: only `major` is breaking. Document the breaking change loudly in the changeset summary either way.

---

### 4.4 Documentation-only change

```
no bump   (no changeset file at all)
```

**When to use:** typos in README, clarifying a doc sentence, fixing a Storybook arg default. **No code behavior changes.**

```bash
git checkout -b docs/fix-avatar-alt-text-example
# edit docs/components/avatar.md (or README.md)
git add . && git commit -m "docs(avatar): clarify alt-text example"
bin/release.sh ship --no-changeset   # internal-only: no version bump, nothing published
```

What hits npm: **nothing.** The bot doesn't open a version PR because there's no changeset. Merging your docs PR into `main` is the entire flow — `docs.yml` rebuilds the site, `release.yml` runs but finds no changesets and exits without publishing. The package's `0.4.0` version stays put.

> **Tip:** `bin/release.sh ship --no-changeset` declares "this change is internal-only" up front, so the script skips the changeset gate and tells you that no version PR will open. Without the flag it asks: *"Internal-only change (no version bump, nothing published to npm)?"* — answer `y` for docs-only work.

---

### 4.5 Internal tooling / build change

```
no bump   (no changeset file; never visible to consumers)
```

**When to use:** adding `bin/release.sh`, updating `tsup.config.ts`, swapping a dev dep, tweaking `eslint.config.js`. **No runtime API change.**

```bash
git checkout -b build/release-helper
# edit bin/release.sh, scripts/, .github/workflows/*
git add . && git commit -m "build(release): add ship/tag subcommands"
bin/release.sh ship --no-changeset   # internal-only: no version bump, nothing published
```

Same as 4.4 — no version PR, no npm publish. CI still runs `ci.yml` (green-bar) and `docs.yml` (rebuild site if anything in `docs/` changed), but `release.yml` finds no changesets and exits cleanly.

> **Why this is "no bump":** consumers can't tell whether the package changed. Only the package's *runtime* behavior matters for semver; build tooling is invisible to npm.

---

### 4.6 Urgent hotfix (e.g. shipped package is broken)

```
patch   (always; hotfixes are bug fixes)
```

The flow is identical to 4.1, but the urgency is higher:

```bash
git checkout -b hotfix/scrollbar-crashes-on-null-children
# minimal patch + regression test
pnpm changeset            # "patch", write the user-facing impact clearly
bin/release.sh ship --yes        # skip interactive confirms if you're racing
```

Then in the PR description:

> **Hotfix — please prioritize review.** Without this, every consumer using `<Scrollbar>` with `children={maybeNull}` crashes on render.

After CI green + merge, the bot's version PR is normally fast (within 30s). Merge that PR → release.yml publishes. **No special workflow for hotfixes;** the changesets flow handles urgency gracefully.

If you need to publish **right now** without waiting for review:
- Use a draft PR with title prefixed `[hotfix]` and request a maintainer
- OR push directly to a fix branch and ask a maintainer to merge
- OR (last resort) revert the broken release, fix, re-release as `X.Y.Z+1`

---

### 4.7 Pre-release / RC (e.g. `0.5.0-rc.1`, `1.0.0-beta.2`)

```
pre-release bump   (changeset CLI handles this with a config flag)
```

**When to use:** letting adventurous users try a breaking change before it's officially released; previewing a major; getting feedback on a `feat:` that's not yet stable.

This project doesn't pre-release by default, but the flow works the same:

```bash
pnpm changeset pre enter rc      # sets the next bump to pre-release mode
pnpm changeset                   # write the changeset as usual
bin/release.sh ship
# … merge PRs normally …
# After the bot's version PR merges, release.yml runs `changeset publish`
# with --tag=rc, putting 0.5.0-rc.1 on the `rc` npm dist-tag
pnpm changeset pre exit          # back to stable mode
```

Consumers opt in explicitly:
```bash
npm install @whereq/react@rc
```

Tag in git:
```bash
git checkout main && git pull --ff-only
bin/release.sh tag
```

---

## 5. The local helper: `bin/release.sh`

A single bash script with two subcommands. Lives at `bin/release.sh`; documented
inline via `bin/release.sh --help`. **Never merges into main, never touches npm** —
those are CI's jobs.

### 5.1 `bin/release.sh ship` — run on a feature branch

`ship` is the default subcommand: bare `bin/release.sh` does the same thing.

```bash
$ bin/release.sh ship
→ release.sh: ship  (this is the developer-side prep; the PR is opened manually on GitHub)
→   branch: feat/cool-thing
→ Fetching origin + tags
→   unpushed commits on feat/cool-thing: 2
→   working tree:               dirty
→ Staging all uncommitted changes
→ Collapsing 3 commit(s) (N unpushed + dirty changes) into one clean commit
→ Default commit message (opens in $GIT_EDITOR / $EDITOR for review):
→ ────────────────────────────────────────────────────────
→ feat(cool-thing): add the thing
→ ────────────────────────────────────────────────────────
→   ✓ one clean commit on feat/cool-thing:
→       bd23764  feat(cool-thing): add the thing
→ Changesets on this branch:
→   - cool-thing.md: minor
→ → Next release: v0.5.0  (derived from package.json + changesets)
→ Local green bar (matches CI exactly: typecheck · lint · test · build)
→   typecheck ✓  lint ✓  test ✓  build ✓
→ Pushing feat/cool-thing (--force-with-lease because we rewrote history)

✓ Pushed 1 clean commit to origin/feat/cool-thing.

On GitHub, open the PR yourself at:

  https://github.com/whereq/whereq-react/compare/main...feat/cool-thing
```

What it covers end-to-end:

| Step | What it does | Skippable with |
|---|---|---|
| Pre-flight | on a feature branch, `origin` reachable, something to ship | (refuses if violated) |
| Fetch | `git fetch --prune --tags origin main` | — |
| Stage + squash | soft-resets onto `origin/main` and collapses every unpushed commit — and any staged change — into **one** commit; the message opens in your editor | — (always squashes) |
| Changeset gate | needs a `.changeset/*.md`, or an explicit "internal-only" answer | `--no-changeset` |
| Version prediction | parses changesets, computes `vX.Y.Z` | — (skipped for internal-only) |
| Green bar | `pnpm verify` → typecheck · lint · test · build | — |
| Push | `git push --force-with-lease origin <branch>` | — |
| PR creation | **none** — the script prints the compare URL and you open the PR | n/a |

Flags: `--dry-run` (print every step, change nothing), `--yes` / `-y` (skip the
interactive confirms), `--no-changeset` / `--internal` (this change is
internal-only: no version bump, nothing published to npm).

The commit message opens in `$GIT_EDITOR`, then `$EDITOR`, then `$VISUAL`; only
if you name none of those does it fall back to `core.editor` and then
`vi`/`nano`. The editor is handed to git as `GIT_EDITOR`, so a global
`core.editor = vim` can never outrank the one you picked. For an unattended
run, `GIT_EDITOR=true` keeps the script's default message.

### 5.2 `bin/release.sh tag` — run on `main` after the bot's version PR merges

```bash
$ bin/release.sh tag
→ release.sh: tag
→   branch: main (clean)
→ origin/main is in sync @ abc1234
→ About to tag
→   HEAD:                abc1234
→   package.json version: 0.5.0
→   tag (will create):   v0.5.0 (annotated)
→   [y] create and push v0.5.0?

✓ Tagged v0.5.0
```

What it does:
1. Confirms you're on `main` and in sync with `origin/main`.
2. Derives the tag from `package.json#version` (single source of truth — never typed by hand).
3. Refuses if the tag already exists locally **or** on `origin`.
4. Creates an **annotated** tag with a real message (so `git describe` and `gh release create` work).
5. Pushes the tag (NOT main; main is already on `origin` via the version PR merge).
6. Optional: `--release` flag also runs `gh release create vX.Y.Z --generate-notes` for the GitHub Release page.

**In this repo, CI already does this.** `changeset publish` creates the
annotated `vX.Y.Z` tag and pushes it, and the changesets action creates the
matching GitHub Release. So after a release the tag is already on `origin` and
this subcommand refuses (*"Tag vX.Y.Z already exists on origin"*) — which is
fine: the tag and the Release page are both already there. Use the script only
when you need to create the tag yourself.

### 5.3 The two-subcommand invariant

```
bin/release.sh ship  →  runs on feat/*       →  ends with the branch pushed (you open the PR)
bin/release.sh tag   →  runs on main         →  ends with an annotated vX.Y.Z tag pushed
```

**Never run `ship` on main** (the script refuses). **Never run `tag` on a feature branch** (the script refuses). `ship` takes a dirty tree in stride — it stages everything and folds it into the single commit — while `tag` refuses a dirty tree. Both bail out cleanly on any error.

---

## 6. NPM publishing — what happens behind the scenes

```
                                                      CI's release.yml
                                                      ────────────────
                                                  ┌────────────────────┐
                                                  │  pnpm changeset    │
                                                  │  version           │
                                                  └─────────┬──────────┘
                                                            │ bumps package.json
                                                            │ rewrites CHANGELOG.md
                                                            │ commits
                                                            ▼
                                                  ┌────────────────────┐
                                                  │  bot opens PR      │
                                                  │  "release: version │
                                                  │   packages"        │
                                                  └─────────┬──────────┘
                                                            │ you merge it
                                                            ▼
                                                  ┌────────────────────┐
                                                  │  release.yml       │
                                                  │  detects no        │
                                                  │  changesets left    │
                                                  └─────────┬──────────┘
                                                            │
                                                            ▼
                                                  ┌────────────────────┐
                                                  │  pnpm run release  │
                                                  │  = build &&        │
                                                  │    changeset       │
                                                  │    publish         │
                                                  └─────────┬──────────┘
                                                            │
                                                            ▼
                                                  ┌────────────────────┐
                                                  │  npm publish       │
                                                  │  (with OIDC        │
                                                  │   provenance)      │
                                                  └────────────────────┘
```

The `publish` step is:
- `pnpm run release` (from `package.json`): `pnpm run build && changeset publish`
- `pnpm run build`: tsup bundles ESM + CJS + `.d.ts`, then `scripts/prepend-use-client.mjs` prepends `"use client"`
- `scripts/publish-with-npm.mjs`: points changesets at the npm CLI (changesets would otherwise publish with pnpm, which has no OIDC support), drops setup-node's auth placeholder, and runs `changeset publish`
- `changeset publish`: uploads `./dist/` to the npm registry with `npm publish`, authenticated by the runner's OIDC identity — npm mints a short-lived publish token and the provenance attestation (`NPM_CONFIG_PROVENANCE=true`)
- `changeset publish` also creates the **annotated** `vX.Y.Z` tag and pushes it, and the changesets action creates the matching GitHub Release — so by the time the publish lands, the tag and the Release page already exist

### Required GitHub secrets

| Secret | Purpose | Set once at |
|---|---|---|
| `CHANGESETS_TOKEN` | Fine-grained PAT, scoped to the repo with Contents R/W + Pull requests R/W. Needed so the bot's PR triggers CI (default `GITHUB_TOKEN` PRs don't) | repo → Settings → Secrets → Actions |

There is **no `NPM_TOKEN`** — publishing goes through npm trusted publishing (OIDC). The trusted publisher on npmjs.com (package → Settings → Trusted publishing) names the GitHub organization `whereq`, the repository `whereq-react` and the workflow filename `release.yml`; the git ref is not part of that match.

---

## 7. Tag strategy (best practice)

| Rule | Why |
|---|---|
| Tag **only `main`**, never feature branches | Tags are immutable; branches move. Tagging `feat/avatar` gives you a `v0.2.0` that doesn't match the published state. |
| Always **annotated** (`git tag -a …`) | Annotated tags carry tagger + message + timestamp; `git describe` and `gh release create` rely on this. Lightweight tags are wrong for releases. |
| Tag = **derived from `package.json#version`**, never typed | `bin/release.sh tag` reads package.json and computes `vX.Y.Z`. Mismatch fails immediately. |
| **One tag per release**, never reuse | Need to fix? Cut `v0.5.1`. |
| **No prefix noise** | `v0.5.0` IS the release tag. Don't use `release-v0.5.0` or `v0.5.0-final`. |
| Pre-release tags follow semver | `v0.5.0-rc.1`, `v1.0.0-beta.2`. Pair with `npm install @whereq/react@rc`. |

Annotated tags vs lightweight:

| Property | Lightweight (`git tag v0.5.0`) | Annotated (`git tag -a v0.5.0 -m "..."`) |
|---|---|---|
| Pointer to commit | ✓ | ✓ |
| Stores tagger name/email | ✗ | ✓ |
| Stores date | ✗ | ✓ |
| Stores message | ✗ | ✓ |
| Works with `git describe` | sometimes | ✓ |
| Used by `gh release create` | weak | ✓ |
| Used by Changesets | ✓ | ✓ — changesets creates an annotated tag |

Both `bin/release.sh tag` and `changeset publish` create an **annotated** tag — changesets' tag carries the version as its message and is pushed by the CI runner. The practical consequence: after a CI publish the tag is already on `origin`, so `bin/release.sh tag` refuses (*"Tag vX.Y.Z already exists on origin"*). That's expected — CI owns the tag and the Release page.

A lightweight tag is fine for a local bookmark, but never for a release: it stores no tagger, no date and no message, and `gh release create` treats it poorly.

---

## 8. The full sequence — reference table

A single change flows through these states. Use this table to debug where you're stuck.

| State | Where | Who | Action |
|---|---|---|---|
| 0 | local | you | `git checkout -b feat/<name>`, develop |
| 1 | local | you | `pnpm changeset` (records change in `.changeset/*.md`) |
| 2 | local | you | `git add && git commit` |
| 3 | local | you | `bin/release.sh ship` (squash + changeset gate + green-bar + push) |
| 4 | GitHub PR | reviewers | review, CI green, **merge** the feature PR |
| 5 | GitHub Actions | `release.yml` | detects changeset, opens bot PR "release: version packages" |
| 6 | GitHub PR | you | review the CHANGELOG diff in the bot's PR, **merge** it |
| 7 | GitHub Actions | `release.yml` | no changesets left → `pnpm run release` → `npm publish` |
| 8 | npm | npm | `@whereq/react@X.Y.Z` is live with provenance |
| 9 | local | you | `git checkout main && git pull --ff-only` |
| 10 | local | you | `bin/release.sh tag` (annotated `vX.Y.Z`) |
| 11 | GitHub | you (optional) | `bin/release.sh tag --release` also runs `gh release create --generate-notes` |

States 4, 6, 8, 11 each need a human action. The rest is automation.

---

## 9. Troubleshooting

### E404 on `npm publish` ("PUT https://registry.npmjs.org/@whereq/react - Not found")

The publish did not authenticate as the trusted publisher. Common causes:

| Cause | Fix |
|---|---|
| No trusted publisher is configured for `@whereq/react` | npmjs.com → package → Settings → Trusted publishing → add a GitHub Actions connection (org `whereq`, repo `whereq-react`, workflow `release.yml`) |
| The workflow filename in the npm record does not match the file in `.github/workflows/` | The match is on the filename only and is case-sensitive. Fix the npm record, or rename the workflow to match it |
| The job ran on a self-hosted runner | Trusted publishing supports GitHub-hosted runners only |
| The job is missing `id-token: write` | Add it to the job's `permissions` |
| setup-node's auth placeholder is still in place | Delete the `_authToken` entry before publishing, or npm sends the empty bearer token instead of doing the OIDC exchange |
| The npm CLI is older than 11.5.1 | Use Node 24 (or `npm install -g npm@11`) |

After fixing, **Re-run jobs** on the failed `release.yml` run in the Actions tab. Do NOT make a new commit just to retrigger.

### "Conflicts that must be resolved" on a PR

Your branch fell behind `origin/main`. `bin/release.sh ship` soft-resets onto `origin/main` and stops with a git conflict if the same files changed on both sides. Rebase first, then re-run it:

```bash
git fetch origin main
git rebase origin/main
# resolve any conflicts, then:
git rebase --continue
git push --force-with-lease
```

### Version PR was merged but `release.yml` didn't publish

Check the Actions tab — the workflow should have a run on the merge commit. If it shows "skipped", the bot didn't think there were any pending publishes (e.g., you double-merged or the version didn't actually change). Re-run the latest release.yml job; `changeset publish` is idempotent and will skip if the version is already on npm.

### `bin/release.sh ship` says "Nothing to ship"

Clean tree and no unpushed commits — there's nothing for it to push. Make a change or commit one first.

### `bin/release.sh ship` says "No .changeset/*.md found on this branch"

The changeset gate. Three ways out:

- it's a **user-facing** change → run `pnpm changeset`, then re-run `ship`;
- it's **internal-only** (tooling, CI, docs) → re-run with `--no-changeset`, or answer `y` to the prompt the script asks;
- you're running unattended with `--yes` → the script stops and names both options instead of guessing, so add a changeset or pass `--no-changeset`.

With `--no-changeset` the merge opens no version PR and nothing is published to npm.

### `bin/release.sh tag` says "Tag vX.Y.Z already exists locally/on origin"

Expected after a CI publish: `changeset publish` already created the annotated tag and pushed it, and the changesets action already created the GitHub Release. Nothing is missing — skip the tag. If you genuinely need to recreate it locally, `git tag -d vX.Y.Z`, but never delete a tag that's on `origin` — that breaks consumers' "install at exact version" behavior.

---

## 10. Best practices

1. **One changeset per logical change.** If your PR has two unrelated improvements, write two `.changeset/*.md` files (both will be consumed by the same bot PR, producing one combined entry in CHANGELOG.md under the same version).
2. **Be honest in changeset summaries.** They become the public CHANGELOG. Write for consumers, not for yourself.
3. **Commit messages ≠ changeset summaries.** Commit messages describe code history (`fix: clamp thumb radius to 0 for size=0`). Changeset summaries describe user-facing impact (`Fix Scrollbar throwing when size is 0`). Both matter; they're for different audiences.
4. **Always `bin/release.sh ship`** — even for one-commit branches. It catches forgotten changesets and runs the green-bar for you. For an internal-only change, add `--no-changeset` so the gate knows you meant it.
5. **Don't push directly to `main`.** The repo is branch-protected; it'll reject your push anyway, and if it didn't, the bot wouldn't get a chance to open its version PR.
6. **For breaking changes, lead with the breaking impact in the changeset summary.** Example: `BREAKING: <Prop> renamed to <NewProp>. Codemod: …`.
7. **Rotate `CHANGESETS_TOKEN` annually.** Tokens don't expire automatically; set calendar reminders. (There is no npm token to rotate — publishing uses OIDC.)
8. **Watch the Actions tab after every merge.** Two workflow runs (`release.yml`, `docs.yml`) should appear. If one fails, that's the signal to investigate.

---

## 11. Security

- **No npm token exists.** Publishing uses npm trusted publishing (OIDC): the runner's identity is exchanged for a short-lived registry token on every publish. There is no long-lived credential to leak, rotate or revoke — and npm's package settings are set to "Require two-factor authentication and disallow bypass 2fa tokens", so a token could not publish even if one were added back.
- **`CHANGESETS_TOKEN`** is a GitHub PAT with Contents R/W + PRs R/W. Same handling.
- **Provenance**: every release ships with an OIDC-signed provenance statement linking the npm tarball to the exact GitHub Actions run that built it. Consumers can verify the artifact's origin. `NPM_CONFIG_PROVENANCE=true` enables this — keep it on.
- **Two-person review**: a bot PR + a feature PR means *two* humans (you + reviewer) approved any change before npm saw it. Don't bypass the PR UI even under time pressure.
- **No credentials on developer machines.** If a developer laptop is compromised, the attacker can push code but **cannot publish to npm** without the GitHub-hosted secrets.

---

## 12. Reference — file index

| Path | What it is |
|---|---|
| `.github/workflows/ci.yml` | Green-bar: typecheck · lint · test · build |
| `.github/workflows/release.yml` | The `changesets/action@v1` runner: opens version PR or publishes to npm |
| `.github/workflows/docs.yml` | VitePress + Storybook deploy to GitHub Pages |
| `.changeset/` | Holds pending changesets; README + config.json always present |
| `.changeset/config.json` | Changesets config (`baseBranch: main`, `access: public`) |
| `bin/release.sh` | Local helper: `ship` and `tag` subcommands |
| `scripts/prepend-use-client.mjs` | Post-build: adds `"use client"` to bundle for RSC compatibility |
| `scripts/publish-with-npm.mjs` | Publish step: points changesets at the npm CLI so the publish can use OIDC trusted publishing |
| `tsup.config.ts` | Bundle config (ESM + CJS + .d.ts) |
| `RELEASING.md` | High-level release overview |
| `CONTRIBUTING.md` | Contributor workflow (fork, branch, changeset, PR) |
| `docs/release-helper.md` | Quick reference for `bin/release.sh` |

---

## 13. See also

- [Release Helper (quick reference)](./release-helper.md) — the TL;DR of `bin/release.sh`
- [RELEASING.md](https://github.com/whereq/whereq-react/blob/main/RELEASING.md) — high-level overview
- [CONTRIBUTING.md](https://github.com/whereq/whereq-react/blob/main/CONTRIBUTING.md) — for first-time contributors
- [Changesets docs](https://github.com/changesets/changesets) — the underlying versioning tool
