/* Scrollia · live catalog. Counts, languages, shelves and hero covers come from
   the API (GET /site): curating the catalog requires no web changes. */

import { api, t, uiLang, uiBase, plural, languageName, shortTitle, shelfPlaceholders, bookCard, bookCover } from "./api.js";

const SHELF_SIZE = 12;
const HERO_SIZE = 3;

const hero = document.querySelector(".hero");
const heroCovers = document.querySelector(".hero__covers");
const shelf = document.querySelector(".shelf--featured");
const recentSection = document.querySelector(".catalog__recent");
const recentShelf = document.querySelector(".shelf--recent");
const shelfError = document.querySelector(".shelf__error");
const countLine = document.querySelector(".catalog__count");

let site = null;

/* Mission ex libris: "{works} works · {languages} languages · no ads", live from /site;
   the line stays hidden until the API answers, never a hand-written count. */
function renderSupportFacts(languageCount) {
  const line = document.querySelector("[data-support-facts]");
  const template = t("support.facts", null);
  if (!line || !template) return;
  const number = new Intl.NumberFormat(uiLang());
  line.textContent = template
    .replace("{works}", number.format(site.works))
    .replace("{languages}", number.format(languageCount));
  line.hidden = false;
}

/* Alternate languages by popularity so the selection reflects catalog variety
   even when one language dominates the most-read list. */
function interleave(works, languages) {
  const queues = new Map(languages.map((lang) => [lang, []]));
  works.forEach((w) => {
    if (!queues.has(w.language)) queues.set(w.language, []);
    queues.get(w.language).push(w);
  });
  const out = [];
  while (out.length < works.length) {
    for (const queue of queues.values()) {
      if (queue.length) out.push(queue.shift());
    }
  }
  return out;
}

function renderCount() {
  const template = t("catalog.count", null);
  if (!site || !template) return;
  const lang = uiLang();
  const codes = Object.keys(site.languages);
  let languages;
  if (codes.length <= 4) {
    languages = new Intl.ListFormat(lang, { type: "conjunction" }).format(codes.map(languageName));
  } else {
    languages = t("catalog.languagesMany", "{n}").replace("{n}", new Intl.NumberFormat(lang).format(codes.length));
  }
  countLine.textContent = template
    .replace("{works}", plural("catalog.works", site.works))
    .replace("{languages}", languages);
  countLine.hidden = false;
  renderSupportFacts(codes.length);
}

function showLoading() {
  shelfError.hidden = true;
  shelf.hidden = false;
  recentSection.hidden = true;
  countLine.textContent = t("catalog.loading", "Cargando catálogo…");
  countLine.hidden = false;
  shelf.setAttribute("aria-busy", "true");
  shelf.replaceChildren(...shelfPlaceholders(SHELF_SIZE));
}

function showError() {
  shelf.hidden = true;
  recentSection.hidden = true;
  shelf.setAttribute("aria-busy", "false");
  shelfError.hidden = false;
  countLine.hidden = true;
  hero.classList.add("hero--plain");
}

/* Prefer the edition in the UI language (title, badge, cover). If there is
   only a localized work.titles label, keep the book language on the badge. */
function inUiLanguage(work) {
  const lang = uiBase();
  const title = work.titles?.[lang];
  if (!title) return work;
  const localized = { ...work, title: shortTitle(title), titleLang: lang };
  const cover = work.covers?.[lang];
  return cover ? { ...localized, language: lang, original_cover: cover } : localized;
}

function forShelf(work) {
  const localized = inUiLanguage(work);
  return {
    ...localized,
    originalCover: localized.cover,
    cover: localized.original_cover ?? localized.cover,
  };
}

function render() {
  const books = interleave(site.featured, Object.keys(site.languages)).map(forShelf);
  shelf.replaceChildren(...books.slice(0, SHELF_SIZE).map(bookCard));
  shelf.setAttribute("aria-busy", "false");
  // The taller center cover belongs to the first book.
  const fan = books.slice(0, HERO_SIZE);
  if (fan.length === 3) fan.unshift(fan.splice(1, 1)[0]);
  heroCovers.replaceChildren(...fan.map((w) => bookCover(w, "", false)));
  hero.classList.remove("hero--plain");

  const recent = (site.recent || []).map(forShelf);
  if (recent.length) {
    recentShelf.replaceChildren(...recent.slice(0, SHELF_SIZE).map(bookCard));
    recentSection.hidden = false;
  } else {
    recentSection.hidden = true;
  }
  renderCount();
}

async function load() {
  showLoading();
  try {
    site = await api("/site?limit=100");
    if (!site.featured?.length) throw new Error("empty catalog");
    render();
  } catch (_) {
    showError();
  }
}

shelfError.querySelector("button").addEventListener("click", load);
document.addEventListener("scrollia:lang", () => {
  if (site) render();
});

load();
