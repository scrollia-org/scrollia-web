/* Scrollia · optional account: its key, kept in this browser, and the books it
   carries between devices. Without a key nothing here sends any request. */

import { api, element, readingList, readingProgress, saveReadingProgress, forgetReadingProgress, shortTitle } from "./api.js";

const STORED = "scrollia-key";
const MAX_BOOKS = 1000; // Limit of PUT /account/books

export function accountKey() {
  try { return localStorage.getItem(STORED); } catch (_) { return null; }
}

export const signedIn = () => Boolean(accountKey());

export function saveKey(key) {
  localStorage.setItem(STORED, key);
}

export function forgetKey() {
  try { localStorage.removeItem(STORED); } catch (_) {}
}

/* Request with the key of this browser, if there is one, or with another to try
   it. A key that the API no longer knows (the account was deleted) is forgotten:
   the page then behaves as it does without an account. */
export async function accountApi(path, { method = "GET", body, keepalive, key = accountKey() } = {}) {
  try {
    return await api(path, {
      method,
      keepalive,
      cache: "no-store",
      headers: {
        ...(key && { Authorization: `Bearer ${key}` }),
        ...(body && { "Content-Type": "application/json" }),
      },
      body: body && JSON.stringify(body),
    });
  } catch (error) {
    if (error.reason === "key" && key === accountKey()) forgetKey();
    throw error;
  }
}

/* A reader as others see it: icon and public name. */
export function signature({ name, avatar }) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `assets/icons/avatars.svg#${avatar}`);
  svg.append(use);
  const label = element("strong", null, name);
  label.dir = "auto";
  const node = element("span", "signature");
  node.append(svg, label);
  return node;
}

const position = ({ edition, block, fraction, at }) => ({
  edition,
  block: Math.max(0, Math.trunc(block) || 0),
  fraction: Math.min(1, Math.max(0, fraction || 0)),
  at: Math.trunc(at) || 0,
});

/* Exchange positions with the account; for each book the latest reading wins,
   here and in the API. Rejects without a connection. */
export async function syncBooks() {
  if (!signedIn()) return;
  const books = readingList().slice(0, MAX_BOOKS).map(position);
  const merged = await accountApi("/account/books", { method: "PUT", body: { books } });
  for (const { edition, work, title, author, language, ...remote } of merged.books) {
    const local = readingProgress(edition);
    if (local?.at >= remote.at) continue;
    saveReadingProgress(edition, { work, title: shortTitle(title), author, language, ...local, ...remote });
  }
}

/* Send one book when leaving the reader; `keepalive` outlives the page. Offline
   it is lost here but stays in this browser, and the next syncBooks sends it. */
export function sendBook(edition) {
  const progress = signedIn() && readingProgress(edition);
  if (!progress) return;
  accountApi("/account/books", {
    method: "PUT", keepalive: true, body: { books: [position({ edition, ...progress })] },
  }).catch(() => {});
}

/* Sign out. The books go to the account first and then leave this browser with
   the key: it may not be the reader's own. Rejects, still signed in, if that fails. */
export async function signOut() {
  await syncBooks();
  forgetKey();
  forgetReadingProgress();
}
