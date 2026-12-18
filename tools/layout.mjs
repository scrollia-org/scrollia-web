#!/usr/bin/env node
// One header and one footer for every page (docs/DESIGN.md §27).
// The pages stay static HTML (no JS needed to see the navigation, nothing for
// crawlers to miss); this script copies tools/partials/*.html into them.
//
//   node tools/layout.mjs          rewrite the pages
//   node tools/layout.mjs --check  exit 1 if any page is out of date
//
// Edit tools/partials/, never the <header class="nav"> or <footer class="footer">
// of a page. {root} is the path to the site root from that page;
// {current:KEY} marks the link of the section the page belongs to.
// read.html (reader bar) and 404.html (no app.js) are left out on purpose.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = join(dirname(fileURLToPath(import.meta.url)), "..");
const partial = (name) => readFileSync(join(site, "tools/partials", name), "utf8").trimEnd();

const PAGES = [
  { file: "index.html", root: "./" },
  { file: "catalog.html", root: "./", current: "catalog" },
  { file: "book.html", root: "./", current: "catalog" },
  { file: "support/index.html", root: "../", current: "support" },
  { file: "faq/index.html", root: "../" },
  { file: "privacy/index.html", root: "../" },
];

const BLOCKS = [
  { pattern: /^([ \t]*)<header class="nav">[\s\S]*?<\/header>/m, source: partial("header.html") },
  { pattern: /^([ \t]*)<footer class="footer">[\s\S]*?<\/footer>/m, source: partial("footer.html") },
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
  for (const block of BLOCKS) {
    if (!block.pattern.test(after)) throw new Error(`${page.file}: block not found (${block.pattern})`);
    after = after.replace(block.pattern, (_, indent) => fill(block.source, page, indent));
  }
  if (after === before) continue;
  stale += 1;
  if (check) console.error(`${page.file}: header/footer out of date`);
  else writeFileSync(path, after);
  if (!check) console.log(`updated ${page.file}`);
}
if (check && stale) {
  console.error("run: node tools/layout.mjs");
  process.exit(1);
}
