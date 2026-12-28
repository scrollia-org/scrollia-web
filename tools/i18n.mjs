#!/usr/bin/env node
// Checks lang/*.json against the pages and scripts; exits 1 on a problem:
//   unused      a text no page or script asks for
//   undefined   a key a page or script asks for that no language has
//   incomplete  a text some languages lack
//
//   node tools/i18n.mjs
//
// Keys are found as quoted strings ("nav.catalog"), a parent key for plurals
// ("catalog.works") or a template prefix (`genres.${id}`). Build keys in one of
// those ways, or this script will call them unused.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(join(site, file), "utf8");
const PLURAL = /\.(zero|one|two|few|many|other)$/; // each language has its own forms

const flatten = (node, prefix = "") => Object.entries(node).flatMap(([key, value]) =>
  typeof value === "object" ? flatten(value, `${prefix}${key}.`) : [prefix + key]);

const source = readdirSync(site, { recursive: true })
  .filter((file) => /\.(js|html)$/.test(file) && !/^(\.git|tools|node_modules)[\\/]/.test(file))
  .map(read).join("\n");
const matches = (pattern) => [...new Set([...source.matchAll(pattern)].map((m) => m[1]))];
const quoted = matches(/["'`]([a-z]\w*(?:\.\w+)+)["'`]/gi);
const prefixes = matches(/`((?:\w+\.)+)\$\{/g);
const asked = matches(/(?:\bt\(\s*|data-i18n(?:-aria|-placeholder|-title|-description)?=)["']([\w.]+)["']/g);

const languages = readdirSync(join(site, "lang")).filter((file) => file.endsWith(".json"))
  .map((file) => ({ file, keys: new Set(flatten(JSON.parse(read(`lang/${file}`)))) }));
const all = new Set(languages.flatMap(({ keys }) => [...keys]));

const used = (key) => quoted.some((q) => key === q || key.startsWith(`${q}.`))
  || prefixes.some((p) => key.startsWith(p));
const problems = [
  ...[...all].filter((key) => !used(key)).map((key) => `unused: ${key}`),
  ...asked.filter((key) => !all.has(key)).map((key) => `undefined: ${key}`),
  ...languages.flatMap(({ file, keys }) => [...all]
    .filter((key) => !PLURAL.test(key) && !keys.has(key))
    .map((key) => `incomplete: lang/${file} lacks ${key}`)),
];
problems.forEach((problem) => console.error(problem));
if (problems.length) process.exit(1);
