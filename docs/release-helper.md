# Release Helper — Quick Reference

`bin/release.sh` is a local helper that takes a feature branch from
"some local work" to "PR open on GitHub". This page is the cheat sheet.
For the **full pipeline reference** (CI details, every scenario, troubleshooting),
see [CI/CD Pipeline](./ci-cd.md).

---

## TL;DR

```bash
# one-time, on a fresh feature branch
git checkout -b feat/my-thing
# … develop, write tests, run pnpm test locally …
pnpm changeset              # records the change for the CHANGELOG
git add . && git commit -m "feat(thing): …"

# the one command that does it all
bin/release.sh ship        # squash + green-bar + push (you open the PR)

# … review the PR on GitHub, merge it …
# … the bot opens "release: version packages", you merge that too …
# … release.yml publishes to npm automatically …

# optional: tag + GitHub Release
git checkout main && git pull --ff-only
bin/release.sh tag --release
```

That's the whole flow. Two PRs to merge, no `npm publish` on your machine.

---

## `ship` — run on a feature branch

```bash
bin/release.sh ship [--dry-run] [--yes] [--no-changeset]
```

`ship` is the default: bare `bin/release.sh` does the same thing.

What it does, in order:

| Step | What it asks you | What it actually does |
|---|---|---|
| Pre-flight | — | Refuses if you're on `main`, if `origin` isn't configured, or if there's nothing to ship |
| Fetch | — | `git fetch --prune --tags origin main` |
| Squash | `Commit with this message? [y/N]` | Soft-resets onto `origin/main` and collapses every unpushed commit — and any staged change — into **one** commit; the message opens in your editor |
| Changeset | `Internal-only change?` / `Run 'pnpm changeset' now?` | Checks for a `.changeset/*.md`, or that this is an internal-only change (see below) |
| Predict version | — | Parses changesets → `→ Next release: v0.12.0` |
| Green bar | — | `pnpm verify` — typecheck · lint · test · build, exactly what CI runs |
| Push | `Push <branch> to origin? [y/N]` | `git push --force-with-lease origin <branch>` (history was rewritten) |
| Print the PR URL | — | You open the PR yourself on GitHub |

End output:

```
✓ Pushed 1 clean commit to origin/feat/thing.

On GitHub, open the PR yourself at:

  https://github.com/whereq/whereq-react/compare/main...feat/thing

  Title suggestion:
    feat(thing): …

Then on GitHub (after you create + merge the PR):
  1. The changesets bot opens "release: version packages" (bumps to v0.12.0)
  2. You review the CHANGELOG diff and merge that PR
  3. release.yml runs → publishes @whereq/react@0.12.0 to npm (creates a
     lightweight v0.12.0 tag automatically via changesets publish)

If you later want an annotated tag + GitHub Release page:
  bin/release.sh tag --release    # run on main, AFTER the version PR is merged
```

### Flags

| Flag | Effect |
|---|---|
| `--dry-run` | Print every step, change nothing. Run this first to see what'll happen. |
| `--yes` / `-y` | Skip all interactive confirms. |
| `--no-changeset` / `--internal` | This change is internal-only (tooling, CI, docs): no version bump, nothing published to npm. |

### The changeset — when you need one, when you don't

A changeset drives the version bump + CHANGELOG, so a **user-facing** change
needs one:

```bash
pnpm changeset      # pick patch / minor / major, write a one-line summary
git add .changeset/*.md && git commit -m "chore: add changeset"
```

An **internal-only** change — the release helper, CI, docs, a comment — needs
none. Merging it opens no version PR and publishes nothing to npm:

```bash
bin/release.sh ship --no-changeset
```

or answer `y` when the script asks *"Internal-only change (no version bump,
nothing published to npm)?"*.

The script never guesses:

- with `--yes` and no changeset it **stops** and tells you to add one or to
  re-run with `--no-changeset` — a user-facing change can't slip through
  unreleased;
- with `--no-changeset` but a changeset still on the branch it **warns** that
  the changeset will still bump the version and publish after the merge.

### The editor

The commit message opens in `$GIT_EDITOR`, then `$EDITOR`, then `$VISUAL`.
Only if you name none of those does the script fall back to `core.editor` and
then `vi`/`nano`. The editor is handed to git as `GIT_EDITOR`, so a global
`core.editor = vim` can never outrank the one you picked.

For an unattended run, `GIT_EDITOR=true` keeps the script's default message:

```bash
GIT_EDITOR=true bin/release.sh ship --yes
```

### Refuses to run when

- You're on `main` (it'll tell you to switch to a feature branch)
- There's nothing to ship — clean tree and no unpushed commits
- `origin` isn't configured
- `--yes` was passed with no changeset and no `--no-changeset` (it'll tell you which to pick)

---

## `tag` — run on `main`

```bash
bin/release.sh tag [--dry-run] [--yes] [--release]
```

Run this **after** the bot's "release: version packages" PR is merged. It creates
an annotated `vX.Y.Z` tag (matching `package.json`) and pushes it.

| Step | What it does |
|---|---|
| Pre-flight | Refuses if you're not on `main`, the tree isn't clean, or local main ≠ origin/main |
| Fetch | `git fetch --prune --tags origin main` |
| Derive version | Reads `package.json#version` → `v0.12.0` (single source of truth) |
| Validate | Refuses if the tag already exists locally **or** on `origin` |
| Create | `git tag -a v0.12.0 -m "Release v0.12.0 …"` (annotated) |
| Push | `git push origin refs/tags/v0.12.0` (NOT main) |
| `--release` | Also runs `gh release create v0.12.0 --generate-notes` for the GitHub Release page |

End output:

```
✓ Tagged v0.12.0 (0.12.0)
  - tag:    https://github.com/whereq/whereq-react/releases/tag/v0.12.0
  - commit: abc1234
```

### Why the script's tag is "optional"

`release.yml`'s `pnpm run release` → `changeset publish` already creates and
pushes a **lightweight** `v0.12.0` tag during npm publishing. So `bin/release.sh
tag` is purely for the human-readable git history + GitHub Release page. Skipping
it doesn't affect npm at all.

---

## Common flows

### Flow A — new feature (minor bump)

```bash
git checkout -b feat/cool-thing
# … develop …
pnpm changeset              # ← pick "minor", write a one-line user-facing summary
git add . && git commit -m "feat(cool): …"
bin/release.sh ship
```

→ merges to `0.4.0 → 0.5.0` → npm publish by CI.

### Flow B — bug fix (patch bump)

Same as A, but `pnpm changeset` → pick `"patch"`.

→ merges to `0.5.0 → 0.5.1` → npm publish by CI.

### Flow C — breaking change (major bump)

Same as A, but `pnpm changeset` → pick `"major"`. Lead the summary with `BREAKING:`:

```
---
'@whereq/react': major
---

BREAKING: rename `thumbColor` to `thumbFg`. Update via sed or codemod.
```

→ merges to `0.5.x → 1.0.0` → npm publish by CI.

### Flow D — doc-only change (no npm bump)

```bash
git checkout -b docs/fix-typo
# edit docs/ or README.md
git add . && git commit -m "docs: …"
bin/release.sh ship --no-changeset
```

→ merges to `main` → **no version PR**, **no npm publish**. docs.yml rebuilds the
site; that's it.

### Flow E — internal tooling change (no npm bump)

Same as D — change `bin/`, `scripts/`, `tsup.config.ts`, `eslint.config.js`,
`.github/workflows/*`, etc.

```bash
bin/release.sh ship --no-changeset
```

→ merges to `main` → **no version PR**, **no npm publish**.

---

## Daily driver

The most common 6 commands you'll type:

```bash
git checkout -b feat/x                # branch
pnpm changeset                        # record change
git add . && git commit -m "..."      # commit
bin/release.sh ship                   # squash + green-bar + push

# wait for CI green + review on GitHub

git checkout main && git pull          # after bot PR merges too
bin/release.sh tag --release           # annotated tag + GitHub Release page

npm view @whereq/react dist-tags      # confirm: { latest: '0.X.Y' }
```

---

## FAQ

**Q: `ship` refuses to run because I'm on `main`.**
A: That's by design. Switch to your feature branch: `git checkout feat/<name>`.

**Q: `ship` says "Nothing to ship".**
A: Clean tree and no unpushed commits — there's nothing for it to push. Make a
change or commit one first.

**Q: `ship` says "No .changeset/*.md found on this branch".**
A: Either it's a user-facing change → run `pnpm changeset` — or it's internal-only
(tooling, CI, docs) → answer `y` to the internal-only prompt, or re-run with
`--no-changeset`.

**Q: `ship` says "No .changeset/*.md found and --yes was passed".**
A: It won't guess whether your change is user-facing. Add a changeset, or re-run
with `--no-changeset` if it's internal-only.

**Q: `tag` says "Tag v0.12.0 already exists locally/on origin".**
A: The publish already tagged it (`changeset publish` creates a lightweight tag)
— or you're double-running. Either way the npm release is done; skip the tag.

**Q: Can I push without opening a PR?**
A: `ship` always pushes the branch; opening the PR is yours — the script prints
the compare URL.

**Q: Can `ship` open a draft PR?**
A: No — it never touches GitHub's API. Use `gh pr create --draft --fill`
yourself.

**Q: The bot opened a "release: version packages" PR — what do I do?**
A: Just review the CHANGELOG diff (it's the only meaningful change) and merge. CI publishes immediately.

**Q: How do I publish without the GitHub UI?**
A: You don't, and you shouldn't. The whole point of this flow is that no single human can publish alone. Two PRs to merge, two humans approve, CI does the rest.

---

## See also

- [CI/CD Pipeline](./ci-cd.md) — the comprehensive reference for the whole flow
- [RELEASING.md](https://github.com/whereq/whereq-react/blob/main/RELEASING.md) — high-level overview
- [CONTRIBUTING.md](https://github.com/whereq/whereq-react/blob/main/CONTRIBUTING.md) — first-time contributor guide
