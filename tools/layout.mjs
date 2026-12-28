#!/usr/bin/env node
// One head, one header and one footer for every page, and one version of each shared
// stylesheet/script (docs/DESIGN.md §27).
// The pages stay static HTML (no JS needed to see the navigation, nothing for
// crawlers to miss); this script copies tools/partials/*.html into them.
//
//   node tools/layout.mjs          rewrite the pages
//   node tools/layout.mjs --check  exit 1 if any page is out of date
//
// Edit tools/partials/, never the block between the "shared head" comments, the
// <header class="nav"> or the <footer class="footer"> of a page. {root} is the path to the site root from that page;
// {current:KEY} marks the link of the section the page belongs to.
// 404.html (no app.js) takes only the head, and read.html (reader bar, its own
// theme colours) only the shared asset versions.
//
// VERSIONS: bump the number when the file changes, so a browser that kept the
// old copy fetches the new one; every page then asks for the same version.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = join(dirname(fileURLToPath(import.meta.url)), "..");
const partial = (name) => readFileSync(join(site, "tools/partials", name), "utf8").trimEnd();

const PAGES = [
  { file: "index.html", root: "./" },
  { file: "catalog.html", root: "./", current: "catalog" },
  { file: "book.html", root: "./", current: "catalog" },
  { file: "account.html", root: "./", current: "account" },
  { file: "support/index.html", root: "../", current: "support" },
  { file: "faq/index.html", root: "../" },
  { file: "privacy/index.html", root: "../" },
  { file: "rules/index.html", root: "../" },
  { file: "404.html", root: "/", only: "head" }, // served for any path: absolute links
  { file: "read.html", only: "versions" },
];

const VERSIONS = { "styles.css": 28, "tokens.css": 2, "i18n.js": 3, "theme-boot.js": 1 };
const ASSET = new RegExp(
  `((?:href|src)="(?:\\.{0,2}/)?)(${Object.keys(VERSIONS).map((f) => f.replace(".", "\\.")).join("|")})(?:\\?v=\\d+)?"`,
  "g",
);

const BLOCKS = [
  { name: "head", pattern: /^([ \t]*)<!-- shared head -->[\s\S]*?<!-- \/shared head -->/m, source: partial("head.html") },
  { name: "header", pattern: /^([ \t]*)<header class="nav">[\s\S]*?<\/header>/m, source: partial("header.html") },
  { name: "footer", pattern: /^([ \t]*)<footer class="footer">[\s\S]*?<\/footer>/m, source: partial("footer.html") },
];

function fill(source, page, indent) {
  return source
    .replaceAll("{root}", page.root)
    .replace(/\{current:(\w+)\}/g, (_, key) => (key === page.current ? ' aria-current="page"' : ""))
    .split("\n")
    .map((line) => (line ? indent + line : line))
    .join("\n");
}

const check = process.argv.includes("--check");
let stale = 0;
for (const page of PAGES) {
  const path = join(site, page.file);
  const before = readFileSync(path, "utf8");
  let after = before;
  for (const block of BLOCKS.filter(({ name }) => !page.only || page.only === name)) {
    if (!block.pattern.test(after)) throw new Error(`${page.file}: block not found (${block.pattern})`);
    after = after.replace(block.pattern, (_, indent) => fill(block.source, page, indent));
  }
  after = after.replace(ASSET, (_, prefix, name) => `${prefix}${name}?v=${VERSIONS[name]}"`);
  if (after === before) continue;
  stale += 1;
  if (check) console.error(`${page.file}: head, header, footer or asset versions out of date`);
  else writeFileSync(path, after);
  if (!check) console.log(`updated ${page.file}`);
}
if (check && stale) {
  console.error("run: node tools/layout.mjs");
  process.exit(1);
}
