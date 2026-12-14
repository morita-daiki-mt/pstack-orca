# Generator

`scripts/build-tree.mjs` builds `tree/` from a `cursor/plugins` checkout, a `mattpocock/skills` checkout, `adapter/orca.md` and `extensions/skills/`.

## Sub-features

- Copies the pstack skills, agents and guide, and the chosen Matt Pocock skills, unchanged apart from one adapter line under the title of each pstack skill that uses Cursor names.
- Fails when a pstack skill uses a Cursor name that `adapter/orca.md` has no row for.
- Fails when a skill name exists in both sources.
- Points links to files the tree leaves out at GitHub.
- `--check` writes nothing and fails when `tree/` differs from what it would build.

## How to get to it (user POV)

A maintainer updating from the sources: `node scripts/build-tree.mjs <cursor/plugins checkout> <mattpocock/skills checkout>`.

## Driving it with the CLI

```text
node scripts/build-tree.mjs <plugins> <skills> --check     # expect "tree/ is up to date."
```

To prove the adapter check, remove one row from a copy of the repository's `adapter/orca.md` in a scratch clone and build there: expect `FAIL Orca adapter has no row for ...` and exit 1. Never edit the real `adapter/orca.md` for a proof.

## Gotchas

- Both source checkouts must be cloned with `core.autocrlf=false`. With line-ending conversion on, `--check` reports every text file as changed.
- `tree/VERSION` records the commit of each source, so a source checkout at another commit makes `--check` fail on that file alone.
- The build needs the source checkouts on disk. Without them, only the installer features can be driven.

## Fork extensions

Run `node --test test` to compare the four bundled skills with their sources and test the helpers. A scratch install for Claude, Codex and Antigravity should have 70 markers per agent. Check that Codex disables implicit activation for all four additions. Run both bot previews without `--offer`. The previews must work offline. Do not submit live cards during verification.

Regenerate twice from the commits listed in `tree/VERSION`. A second build should leave the digest unchanged. A duplicate extension such as `grilling` in a scratch clone must fail before any generated files change.
