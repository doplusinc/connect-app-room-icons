#!/usr/bin/env node
// Checks icons.json and drawn/*.svg (connect-app DESIGN-rooms §3.6). No dependencies.
// Usage: node tools/check.mjs [--root <dir>] [base-icons.json]
//   --root: the folder holding icons.json and drawn/ (default: this script's repository).
//   base-icons.json: the catalogue on the base branch; ids are then append-only.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
const rootFlag = argv.indexOf("--root");
const root = rootFlag >= 0 ? argv.splice(rootFlag, 2)[1] : join(dirname(fileURLToPath(import.meta.url)), "..");
const basePath = argv[0];

const errors = [];
const fail = (message) => errors.push(message);

const catalogue = JSON.parse(readFileSync(join(root, "icons.json"), "utf8"));
if (typeof catalogue !== "object" || catalogue === null || Array.isArray(catalogue)) {
  console.error("✗ icons.json: not an object\n=== FAILED 1 problem(s)");
  process.exit(1);
}
if (basePath && !existsSync(basePath)) {
  console.error(`✗ base catalogue ${basePath} does not exist\n=== FAILED 1 problem(s)`);
  process.exit(1);
}
const base = basePath ? JSON.parse(readFileSync(basePath, "utf8")) : null;

const ZWJ = "‍";
const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
const SKIN_TONES = /[\u{1F3FB}-\u{1F3FF}]/u;
const NAME = /^[a-z][a-z0-9-]{0,31}$/;
const SF_NAME = /^[a-z0-9]+(\.[a-z0-9]+)*$/;
// "AutoMirrored.X" names Icons.AutoMirrored.Filled.X (icons that flip in right-to-left layouts).
const MATERIAL_NAME = /^(AutoMirrored\.)?[A-Z][A-Za-z0-9]*$/;
const HEX = /^#[0-9A-F]{6}$/;
const LOGIN = /^[A-Za-z0-9-]{1,39}$/;

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

function checkList(kind, firstId, { named = true } = {}) {
  const list = catalogue[kind];
  if (!Array.isArray(list)) {
    fail(`${kind}: not an array`);
    catalogue[kind] = [];
    return;
  }
  const names = new Set();
  list.forEach((entry, index) => {
    if (!isObject(entry)) return fail(`${kind}[${index}]: not an object`);
    if (entry.id !== firstId + index) fail(`${kind}[${index}]: id ${entry.id}, expected ${firstId + index} (ids run in order, no gaps)`);
    if (!named) return;
    if (!NAME.test(entry.name ?? "")) fail(`${kind} ${entry.id}: name "${entry.name}" must be lower-case a-z, 0-9, "-"`);
    if (names.has(entry.name)) fail(`${kind} ${entry.id}: name "${entry.name}" is already used`);
    names.add(entry.name);
  });
  catalogue[kind] = list.filter(isObject);
}

function unique(kind, field, entries, key = (entry) => entry[field]) {
  const seen = new Map();
  for (const entry of entries) {
    const value = key(entry);
    if (seen.has(value)) fail(`${kind} ${entry.id}: ${field} "${entry[field]}" is already used by ${kind} ${seen.get(value)}`);
    else seen.set(value, entry.id);
  }
}

if (!isObject(catalogue) || catalogue.version !== 1) fail(`version: ${catalogue?.version}, expected 1`);

// Colours
checkList("colors", 0);
if (catalogue.colors.length !== 8) fail(`colors: ${catalogue.colors.length}, the wire and the picker expect exactly 8`);
for (const color of catalogue.colors) if (!HEX.test(color.hex ?? "")) fail(`color ${color.id}: hex "${color.hex}" must be #RRGGBB, upper case`);

// Emoji
checkList("emoji", 1, { named: false });
for (const entry of catalogue.emoji) {
  const char = typeof entry.char === "string" ? entry.char : "";
  const graphemes = [...segmenter.segment(char)];
  if (graphemes.length !== 1) fail(`emoji ${entry.id}: "${char}" is ${graphemes.length} graphemes, expected 1`);
  if (!/^\p{Extended_Pictographic}/u.test(char)) fail(`emoji ${entry.id}: "${char}" does not start with an emoji`);
  if (char.includes(ZWJ)) fail(`emoji ${entry.id}: ZWJ sequences are not allowed`);
  if (SKIN_TONES.test(char)) fail(`emoji ${entry.id}: skin-tone modifiers are not allowed`);
  if (Buffer.byteLength(char, "utf8") > 16) fail(`emoji ${entry.id}: more than 16 bytes of UTF-8`);
  // Declared by the contributor; the reviewer checks it against unicode.org.
  const version = Number.parseFloat(entry.unicode);
  if (!(version >= 0.6 && version <= 11.0)) fail(`emoji ${entry.id}: Emoji version "${entry.unicode}" must be 11.0 or older`);
}
// U+FE0F (emoji presentation) does not make a different emoji.
unique("emoji", "char", catalogue.emoji, (entry) => String(entry.char).replaceAll("️", ""));

// System symbols
checkList("symbols", 0);
for (const entry of catalogue.symbols) {
  if (!SF_NAME.test(entry.ios ?? "")) fail(`symbol ${entry.id}: ios "${entry.ios}" is not an SF Symbol name`);
  if (!MATERIAL_NAME.test(entry.android ?? "")) fail(`symbol ${entry.id}: android "${entry.android}" is not a Material icon name`);
}
unique("symbol", "ios", catalogue.symbols);
// Compared without "AutoMirrored.": the generated Kotlin imports both kinds by their simple name.
unique("symbol", "android", catalogue.symbols, (entry) => String(entry.android).replace(/^AutoMirrored\./, ""));

// Drawn symbols
checkList("drawn", 1);
const drawnFolder = join(root, "drawn");
const strayFiles = new Set(existsSync(drawnFolder) ? readdirSync(drawnFolder).filter((f) => !f.startsWith(".")) : []);
// A withdrawn drawing (taken down, e.g. on a rights claim) keeps its id and name, so neither is
// reused, and loses its file: exactly { "id", "name", "withdrawn": true }.
const isWithdrawn = (entry) => entry.withdrawn !== undefined;
const withdrawnForm = (entry) => ({ id: entry.id, name: entry.name, withdrawn: true });
for (const entry of catalogue.drawn) {
  if (isWithdrawn(entry)) {
    if (JSON.stringify(entry) !== JSON.stringify(withdrawnForm(entry))) {
      fail(`drawn ${entry.id}: a withdrawn entry is exactly { "id": ${entry.id}, "name": "${entry.name}", "withdrawn": true }`);
    }
    continue;
  }
  const file = `drawn/${entry.id}.svg`;
  if (entry.file !== file) fail(`drawn ${entry.id}: file must be "${file}"`);
  if (!LOGIN.test(entry.author ?? "")) fail(`drawn ${entry.id}: author must be the contributor's GitHub login`);
  strayFiles.delete(`${entry.id}.svg`);
  if (!existsSync(join(root, file))) {
    fail(`drawn ${entry.id}: ${file} does not exist`);
    continue;
  }
  const bytes = readFileSync(join(root, file));
  // The hash is part of the entry, so the append-only rule keeps a merged drawing from being replaced.
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  if (entry.sha256 !== sha256) fail(`drawn ${entry.id}: sha256 must be "${sha256}"`);
  checkSvg(entry.id, bytes.toString("utf8"), bytes.length);
}
for (const stray of strayFiles) fail(`drawn/${stray}: not a listed drawn symbol`);

// DESIGN-rooms §3.6.3: viewBox 0 0 24 24, only <path> elements, one colour, at most 4 KB.
// Attributes are parsed by consuming the whole attribute string, so "/" or other separators
// cannot hide an attribute (an `onload` after "/" fails the full match).
function attributes(id, element, text, allowed) {
  if (!/^(\s+[A-Za-z][\w:-]*="[^"<>]*")*\s*\/?$/.test(text)) {
    fail(`drawn ${id}: <${element}> attributes must be name="value" pairs separated by spaces`);
    return {};
  }
  const found = {};
  for (const [, name, value] of text.matchAll(/\s([A-Za-z][\w:-]*)="([^"]*)"/g)) {
    if (!allowed.includes(name)) fail(`drawn ${id}: <${element}> attribute "${name}" is not allowed`);
    if (name in found) fail(`drawn ${id}: <${element}> attribute "${name}" appears twice`);
    found[name] = value;
  }
  return found;
}

function checkFill(id, value, fills) {
  if (value === undefined || value === "none") return;
  if (!/^#[0-9a-fA-F]{6}$/.test(value)) return fail(`drawn ${id}: fill "${value}" must be none or a #RRGGBB colour`);
  fills.add(value.toUpperCase());
}

function checkSvg(id, text, size) {
  if (size > 4096) fail(`drawn ${id}: larger than 4 KB`);
  const body = text.replace(/^﻿?(<\?xml[^>]*\?>)?\s*/, "").trimEnd();
  const svg = body.match(/^<svg([^>]*)>([\s\S]*)<\/svg>$/);
  if (!svg) return fail(`drawn ${id}: must be one <svg> element (no comments, doctype or anything around it)`);
  const [, svgAttributes, inner] = svg;
  const svgFound = attributes(id, "svg", svgAttributes, ["xmlns", "viewBox", "width", "height", "fill"]);
  if (svgFound.viewBox !== "0 0 24 24") fail(`drawn ${id}: viewBox must be "0 0 24 24"`);
  if (svgFound.xmlns !== undefined && svgFound.xmlns !== "http://www.w3.org/2000/svg") fail(`drawn ${id}: xmlns must be the SVG namespace`);
  for (const side of ["width", "height"]) if (svgFound[side] !== undefined && svgFound[side] !== "24") fail(`drawn ${id}: ${side} must be 24 or absent`);
  const fills = new Set();
  // A root fill of "none" would hide paths without their own fill on iOS but not on Android (sync draws every path).
  if (svgFound.fill === "none") fail(`drawn ${id}: <svg fill="none"> is not allowed; put fill on the paths instead`);
  checkFill(id, svgFound.fill, fills);
  // Only self-closing paths, separated by white space.
  if (!/^\s*(<path[^<>]*\/>\s*)+$/.test(inner)) return fail(`drawn ${id}: only self-closing <path .../> elements are allowed inside <svg>`);
  for (const [, pathAttributes] of inner.matchAll(/<path([^<>]*?)\/>/g)) {
    const found = attributes(id, "path", pathAttributes, ["d", "fill", "fill-rule"]);
    if (!/^[MmLlHhVvCcSsQqTtAaZz0-9.,\s+eE-]+$/.test(found.d ?? "")) fail(`drawn ${id}: a <path> needs a plain "d"`);
    if (found["fill-rule"] !== undefined && !["nonzero", "evenodd"].includes(found["fill-rule"])) fail(`drawn ${id}: fill-rule must be nonzero or evenodd`);
    checkFill(id, found.fill, fills);
  }
  if (fills.size > 1) fail(`drawn ${id}: more than one colour (${[...fills].join(", ")})`);
}

// Append-only against the base branch: nothing removed, nothing changed, additions at the end.
// The one change allowed: a drawn entry turned into its withdrawn form (and its file deleted).
if (base) {
  if (base.version !== catalogue.version) fail(`version: changed from ${base.version} to ${catalogue.version}`);
  for (const kind of ["colors", "emoji", "symbols", "drawn"]) {
    const before = Array.isArray(base[kind]) ? base[kind] : [];
    const after = catalogue[kind];
    if (after.length < before.length) fail(`${kind}: entries were removed (ids are never removed)`);
    before.forEach((old, index) => {
      const now = JSON.stringify(after[index]);
      if (now === JSON.stringify(old)) return;
      if (kind === "drawn" && isObject(old) && !isWithdrawn(old) && now === JSON.stringify(withdrawnForm(old))) return;
      fail(`${kind} ${old?.id}: an existing entry changed (only additions at the end, or a drawn symbol withdrawn)`);
    });
    // A new entry cannot arrive withdrawn: that would only use up an id and a name.
    if (kind === "drawn") {
      for (const entry of after.slice(before.length)) if (isWithdrawn(entry)) fail(`drawn ${entry.id}: a new entry cannot be withdrawn`);
    }
  }
}

if (errors.length) {
  for (const message of errors) console.error(`✗ ${message}`);
  console.error(`=== FAILED ${errors.length} problem(s)`);
  process.exit(1);
}
const withdrawnCount = catalogue.drawn.filter(isWithdrawn).length;
console.log(`=== OK ${catalogue.emoji.length} emoji, ${catalogue.symbols.length} symbols, ${catalogue.drawn.length - withdrawnCount} drawn (${withdrawnCount} withdrawn), ${catalogue.colors.length} colours`);
