# Contributing room icons

Thank you for helping. Every change is a pull request; a maintainer reviews it and, once merged,
it ships with the next Do+connect release on iOS and Android.

## Rules for every change

- **Add only at the end.** Ids never change. Do not remove, reorder or edit an existing entry:
  rooms already using it would lose their icon. (Maintainers may withdraw a drawn symbol; see
  below.)
- **Ids run in order**: the next id of each list is the last one + 1.
- `node tools/check.mjs` must print `=== OK` (Node 22, as the check on GitHub; nothing to install).
- No logos, brands, flags, religious or political symbols, weapons, drugs, or anything offensive.
  Maintainers may decline any proposal without giving a reason.

## Emoji

```json
{ "id": 37, "char": "🎈", "unicode": "0.6" }
```

- One emoji, Emoji version **11.0 or older** (look it up on unicode.org or emojipedia.org and
  write it in `unicode`), no ZWJ sequence (like 👩‍💻), no skin tone.

## Symbols (system)

```json
{ "id": 36, "name": "flower", "ios": "camera.macro", "android": "LocalFlorist" }
```

- `ios`: an SF Symbol available on iOS 18. `android`: an icon of `material-icons-extended`
  (`Icons.Filled.<name>`; write `AutoMirrored.<name>` for one Compose lists under
  `Icons.AutoMirrored.Filled`). Pick a pair that looks alike. Each `ios` and `android` name is
  used once in the list.

## Drawn symbols

`icons.json`:

```json
{ "id": 1, "name": "lantern", "file": "drawn/1.svg", "author": "your-github-login", "sha256": "<what check.mjs prints>" }
```

`drawn/1.svg`, a complete file:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M9 2h6v2h-6z M7 5h10l1 13H6z M9 19h6v3H9z" fill="#000000"/></svg>
```

- `viewBox="0 0 24 24"`, only self-closing `<path .../>` elements with `d` and at most `fill`
  (`none` or one `#RRGGBB` colour for the whole drawing) and `fill-rule`; nothing else in the
  file (no comments, images, text, styles, transforms, strokes or gradients: convert strokes to
  outlines before exporting). At most 4 KB.
- Leave `sha256` empty at first: `node tools/check.mjs` prints the value to put there. A merged
  drawing never changes; to improve one, add a new symbol.
- It is drawn white on a coloured circle about 22 pt wide, so keep it simple and bold.
- **Your own drawing only.** It must not copy or trace anyone else's work, logo or trademark. A
  generative-AI tool may help, but check that the result does not look like an existing work.
  Your GitHub login stays in `author`; the app itself does not show names.
- A drawing found to copy someone else's work is taken down: its entry stays as
  `"withdrawn": true` and rooms using it show the default icon from the next app release.

## Licence

Everything here is under [CC0 1.0](LICENSE). By opening a pull request you release your
contribution under CC0 1.0 too: anyone, including DO PLUS, may use it in any way, and you give up
your rights in it as far as the law allows. Tick the first box of the pull request template, and
the second one too if you add a drawn symbol; a pull request without them is not merged (except a
maintainer's withdrawal, see the README).
