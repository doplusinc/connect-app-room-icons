# Do+connect room icons

The emoji, symbols and colours a host can pick for a room in
[Do+connect](https://doplus.jp/download/connect-app). Everything here is built into the app with
each release; the app downloads nothing at run time.

- `icons.json` — the catalogue: 8 colours, emoji, system symbols (an SF Symbol for iOS and a
  Material icon for Android that look alike), and drawn symbols.
- `drawn/<id>.svg` — symbols drawn by contributors.
- `tools/check.mjs` — the checks every pull request must pass (`node tools/check.mjs`).
- `tools/sync.mjs` — copies the catalogue into the apps before a release (maintainers only).

Want to add something? Read [CONTRIBUTING.md](CONTRIBUTING.md).

## Rights

Everything in this repository (`drawn/`, `icons.json`, `tools/`) is released under
[CC0 1.0](LICENSE): nobody owns it, and anyone may use it in any way. Contributors release their
contributions under CC0 by opening a pull request (see [CONTRIBUTING.md](CONTRIBUTING.md)).
`icons.json` also lists Unicode emoji, the names of Apple's SF Symbols and the names of Google's
Material icons; those belong to their owners and are only referred to here.

## Maintainers: before the repository opens

1. Put your GitHub login in `.github/CODEOWNERS`.
2. Push the first commit (all these files) straight to `main`. The check of a pull request runs the
   checker from `main`, so `main` must have `tools/` first; this push also runs `check` once, so
   it can be picked as a required status.
3. Branch ruleset on `main`: done 2026-11-30. Rules: no deletion or force push, a pull request,
   the `check` status and one code owner's approval. Bypass: `@doplusinc/maintainers`, always
   (since 2026-12-01: GitHub does not let an author approve their own pull request, and its merge
   button never fast-forwards, so a maintainer may push a reviewed branch straight to `main`).
   The workflow file runs from the pull request itself, so the code-owner approval is what keeps
   a pull request from changing its own checks (`.github/`, `tools/`, `LICENSE`): never use the
   bypass for a contributor's pull request that touches those.

## Maintainers: reviewing a drawn symbol

Merge a contribution only when the first box of the pull request template is ticked, and, for a
drawn symbol, the second one too; and only when the drawing does not look like a known logo,
character or someone else's icon.

## Maintainers: taking a drawn symbol down

When a drawing turns out to copy someone else's work (a claim, or found later), a maintainer
withdraws it in a pull request (the template's boxes do not apply). `tools/check.mjs` accepts a
withdrawal from anyone, so a reviewer merges one only from a maintainer, and checks that it does
nothing else:

1. Delete `drawn/<id>.svg`.
2. Replace its entry in `icons.json` with exactly
   `{ "id": <id>, "name": "<name>", "withdrawn": true }` — the id and name stay, so neither is
   ever reused. `tools/check.mjs` allows this change and no other to a merged entry.
3. Release the apps (release steps below). `tools/sync.mjs` leaves the drawing out and deletes the
   files an earlier sync wrote for it; a room that uses it then shows the default glyph on its
   colour. Phones keep the drawing until they install that release.

## Maintainers: release steps

1. `node tools/check.mjs` → `=== OK`.
2. Check every SF Symbol name on the Mac: the workspace's `sf-check` host key with the `ios`
   values of `icons.json`. A name it reports `MISSING` is fixed before the sync.
3. `node tools/sync.mjs --ios <connect-app/ios> --android <connect-app/android>`.
4. Build both apps; a wrong Material name fails the Android build.
