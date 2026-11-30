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

Drawn symbols (`drawn/`) are © DO PLUS Inc. (株式会社 DO PLUS), all rights reserved: their
contributors assigned their copyright to DO PLUS under the [CLA](CLA.md). The rest of
`icons.json` lists Unicode emoji, the names of Apple's SF Symbols and the names of Google's
Material icons; those belong to their owners and are only referred to here.

## Maintainers: before the repository opens

1. Put your GitHub login in `.github/CODEOWNERS`.
2. Push the first commit (all these files) straight to `main`. The check of a pull request runs the
   checker from `main`, so `main` must have `tools/` first; this push also runs `check` once, so
   it can be picked as a required status.
3. Install the CLA Assistant app with `CLA.md` (after the lawyer's review) as the agreement, and
   open one test pull request so its status reports once.
4. Add a branch ruleset on `main`: require a pull request, the `check` and CLA Assistant
   statuses, and a code owner's approval. Give yourself a bypass in the ruleset (or add a second
   code owner): GitHub does not let an author approve their own pull request. The workflow file
   runs from the pull request itself, so the code-owner approval is what keeps a pull request
   from changing its own checks (`.github/`, `tools/`, `CLA.md`).

## Maintainers: release steps

1. `node tools/check.mjs` → `=== OK`.
2. Check every SF Symbol name on the Mac: the workspace's `sf-check` host key with the `ios`
   values of `icons.json`. A name it reports `MISSING` is fixed before the sync.
3. `node tools/sync.mjs --ios <connect-app/ios> --android <connect-app/android>`.
4. Build both apps; a wrong Material name fails the Android build.
