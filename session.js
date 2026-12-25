/* Scrollia · optional account: the session and the books it carries between
   devices. Without a session nothing here sends any request. */

import { api, readingList, readingProgress, saveReadingProgress, forgetReadingProgress, shortTitle } from "./api.js";

const KEY = "scrollia-session";
const MAX_BOOKS = 1000; // Limit of PUT /account/books

function sessionToken() {
  try { return localStorage.getItem(KEY); } catch (_) { return null; }
}

export const signedIn = () => Boolean(sessionToken());

export function saveSession(token) {
  localStorage.setItem(KEY, token);
}

export function forgetSession() {
  try { localStorage.removeItem(KEY); } catch (_) {}
}

/* Request with the session, if there is one. A session that the API no longer
   knows is forgotten: the page then behaves as it does without an account. */
export async function accountApi(path, { method = "GET", body, keepalive } = {}) {
  const token = sessionToken();
  try {
    return await api(path, {
      method,
      keepalive,
      cache: "no-store",
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && { "Content-Type": "application/json" }),
      },
      body: body && JSON.stringify(body),
    });
  } catch (error) {
    if (error.reason === "session" && token === sessionToken()) forgetSession();
    throw error;
  }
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

/* Sign out. The books go to the account first and then leave this browser,
   which may not be the reader's own. Rejects, still signed in, if that fails. */
export async function signOut() {
  await syncBooks();
  if (signedIn()) await accountApi("/account/session", { method: "DELETE" });
  forgetSession();
  forgetReadingProgress();
}
