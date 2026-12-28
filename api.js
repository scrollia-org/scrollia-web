/* Scrollia · utilities shared by pages that read the API. */

export const API = ["localhost", "127.0.0.1"].includes(location.hostname)
  ? "http://127.0.0.1:8000"
  : document.querySelector('meta[name="scrollia-api"]').content;

/* Request JSON from the API. Rejects when offline and on an HTTP error, whose
   code is in `error.status` and the API's explanation in `error.reason`. */
export async function api(path, options) {
  const res = await fetch(`${API}${path}`, options);
  if (!res.ok) {
    const reason = (await res.json().catch(() => null))?.detail;
    throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status, reason });
  }
  return res.json();
}

/* Every page imports this module, so offline reading (sw.js) is registered here. */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

export function t(key, fallback) {
  return window.scrolliaI18n?.t(key) ?? fallback;
}

export function uiLang() {
  return window.scrolliaI18n?.lang() ?? document.documentElement.lang;
}

/* The interface language without script or region: "zh-Hans" → "zh". It is how
   the API labels editions and titles. */
export function uiBase() {
  return uiLang().split("-")[0];
}

/* Plural key (`works.one`, `works.other`…) with {n} already formatted. */
export function plural(key, n) {
  const lang = uiLang();
  const form = new Intl.PluralRules(lang).select(n);
  const template = t(`${key}.${form}`, null) ?? t(`${key}.other`, "{n}");
  return template.replace("{n}", new Intl.NumberFormat(lang).format(n));
}

/* "34 %" in Spanish and French, "34%" in English: each language's convention. */
export function percent(fraction) {
  return new Intl.NumberFormat(uiLang(), { style: "percent", maximumFractionDigits: 0 }).format(fraction);
}

/* Above this threshold a book is finished: it leaves "Continue reading" and
   starts over when opened again. */
export const FINISHED = 0.99;

/* Reading position for an edition: { work, block, fraction, at }, plus
   { title, author, language, cover } to render it offline. */
export function readingProgress(edition) {
  try {
    return JSON.parse(localStorage.getItem(`scrollia-progress:${edition}`));
  } catch (_) {
    return null;
  }
}

export function saveReadingProgress(edition, progress) {
  try {
    localStorage.setItem(`scrollia-progress:${edition}`, JSON.stringify(progress));
  } catch (_) {}
}

/* Books in progress, most recent first. */
export function readingList() {
  const prefix = "scrollia-progress:";
  const out = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(prefix)) continue;
      const progress = JSON.parse(localStorage.getItem(key));
      if (progress?.title) out.push({ edition: Number(key.slice(prefix.length)), ...progress });
    }
  } catch (_) {}
  return out.sort((a, b) => b.at - a.at);
}

/* Remove every saved position from this browser. */
export function forgetReadingProgress() {
  for (const { edition } of readingList()) localStorage.removeItem(`scrollia-progress:${edition}`);
}

export function readerUrl(work, edition) {
  return `read.html?work=${work}&edition=${edition}`;
}

/* A language's name in that language: "Español", "English". */
export function endonym(code) {
  try {
    const name = new Intl.DisplayNames([code], { type: "language" }).of(code);
    return name.charAt(0).toLocaleUpperCase(code) + name.slice(1);
  } catch (_) {
    return code;
  }
}

/* A language's name in the interface language: "inglés", "English". */
export function languageName(code) {
  try {
    return new Intl.DisplayNames([uiLang()], { type: "language" }).of(code);
  } catch (_) {
    return code;
  }
}

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/* Fill a translated template ("Texto de {source}…") with DOM nodes without
   passing API data through innerHTML. */
export function fill(template, values) {
  const out = document.createDocumentFragment();
  template.split(/(\{\w+\})/).forEach((part) => {
    const key = part.match(/^\{(\w+)\}$/)?.[1];
    const value = key ? values[key] : null;
    if (value == null) out.append(part);
    else out.append(value);
  });
  return out;
}

/* Names arrive as "Surname, Given name[, title]" (catalog order):
   "Pardo Bazán, Emilia, condesa de" is displayed as "Emilia Pardo Bazán". */
export function displayName(name) {
  if (isAnonymous(name)) return authorLabel(name);
  const parts = name.split(", ");
  return parts.length >= 2 ? `${parts[1]} ${parts[0]}` : name;
}

/* Works without an author arrive as "Anonymous" (the `anonymous` person in
   the content store, or Gutenberg's author): display it in the interface language. */
export const isAnonymous = (name) => /^anonymous$/i.test(name?.trim() ?? "");

export function authorLabel(name) {
  return isAnonymous(name) ? t("work.anonymous", "Anónimo") : name;
}

function textCover({ title, author, language }) {
  const fallback = element("span", "cover-frame__placeholder cover--text");
  fallback.setAttribute("aria-hidden", "true");
  fallback.append(element("span", "cover__title", title || "Scrollia"));
  if (author) fallback.append(element("span", "cover__author", authorLabel(author)));
  return language ? inLang(fallback, language) : fallback;
}

/* The typographic cover holds the space while the image loads and remains as
   a fallback if both the publisher cover and the original artwork fail. */
export function bookCover(work, className, lazy) {
  const frame = element("span", `cover-frame ${className}`.trim());
  frame.append(textCover(work));

  const img = element("img", "cover-frame__image");
  img.crossOrigin = "anonymous";
  img.alt = "";
  img.width = 1200;
  img.height = 1800;
  img.decoding = "async";
  if (lazy) img.loading = "lazy";
  img.addEventListener("load", () => frame.classList.add("is-loaded"));
  img.addEventListener("error", () => {
    if (work.originalCover && !img.dataset.fallbackUsed) {
      img.dataset.fallbackUsed = "true";
      img.src = work.originalCover;
    } else {
      img.remove();
    }
  });
  frame.append(img);
  if (work.cover || work.originalCover) {
    if (!work.cover) img.dataset.fallbackUsed = "true";
    img.src = work.cover || work.originalCover;
  } else {
    img.remove();
  }
  return frame;
}

/* Book card: the whole card links to the work page, providing one large target.
   `work` = { id, title, author, language, cover, originalCover?, titleLang? }.
   titleLang is the UI label language when it differs from the book language. */
export function bookCard(work) {
  const titleLang = work.titleLang || work.language;
  const link = element("a", "book");
  link.href = `book.html?id=${work.id}`;
  link.append(bookCover({ ...work, language: titleLang }, "book__cover", true));
  link.append(inLang(element("p", "book__lang", endonym(work.language)), work.language));
  link.append(inLang(element("h3", "book__title", work.title), titleLang));
  if (work.author) {
    const author = element("p", "book__author", authorLabel(work.author));
    link.append(isAnonymous(work.author) ? author : inLang(author, work.language));
  }
  /* Only Scrollia opens/downloads (API `reads`); hide zeros and never show Gutenberg counts. */
  if (work.reads > 0) {
    link.append(element("p", "book__reads", plural("work.reads", work.reads)));
  }
  return link;
}

/* If a cover is unavailable offline, title and author fill its space. */
function readingCover(entry) {
  return bookCover({
    cover: entry.cover || `${API}/covers/${entry.edition}.jpg`,
    title: entry.title,
    author: entry.author,
    language: entry.language,
  }, "continue__cover", false);
}

/* A book in progress as a list item: cover, line and percentage; opens the reader. */
export function readingCard(entry) {
  const link = element("a", "continue__book");
  link.href = readerUrl(entry.work, entry.edition);
  link.append(readingCover(entry));

  const line = element("span", "continue__progress");
  const fill = element("span");
  fill.style.inlineSize = `${entry.fraction * 100}%`;
  line.append(fill);
  link.append(line);

  link.append(element("span", "continue__percent", percent(entry.fraction)));
  link.append(inLang(element("span", "continue__title", entry.title), entry.language));
  if (entry.author) link.append(inLang(element("span", "continue__author", entry.author), entry.language));

  const item = element("li");
  item.append(link);
  return item;
}

/* <time> with a date as this language writes it. */
export function mediumDate(iso) {
  const time = element("time", null, new Intl.DateTimeFormat(uiLang(), { dateStyle: "medium" }).format(new Date(iso)));
  time.dateTime = iso;
  return time;
}

export function scoreText(score) {
  return t("comments.score", "Puntuación: {n}")
    .replace("{n}", new Intl.NumberFormat(uiLang(), { signDisplay: "negative" }).format(score));
}

/* Gutenberg uses titles such as "Moby Dick; Or, The Whale" or "The Odyssey:
   Rendered into English Prose…"; cards and covers use the short title, while
   the work page shows the full one. */
export const shortTitle = (title) => title.split(/[;:]\s/)[0];

/* Empty cards that hold a shelf's space while its books load. */
export function shelfPlaceholders(count) {
  return Array.from({ length: count }, () => {
    const placeholder = element("div", "book book--placeholder");
    placeholder.append(element("span", "cover-placeholder"));
    return placeholder;
  });
}

/* Mark a node with the book's language so typography and direction match the text. */
export function inLang(node, lang) {
  node.lang = lang;
  node.dir = "auto";
  return node;
}
