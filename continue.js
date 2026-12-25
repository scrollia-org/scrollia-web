/* Scrollia · "Continue reading". Books in progress come from this browser's
   saved positions, so the rail renders offline. The section is absent when empty. */

import { api, readingList, readingProgress, saveReadingProgress, readingCard, FINISHED } from "./api.js";
import { syncBooks } from "./session.js";

const MAX = 10;

const section = document.querySelector(".continue");
const rail = section.querySelector(".continue__rail");

const inProgress = () => readingList().filter((r) => r.fraction < FINISHED).slice(0, MAX);

function render() {
  const reading = inProgress();
  section.hidden = !reading.length;
  rail.replaceChildren(...reading.map(readingCard));
}

let refreshing = false;

async function refresh() {
  if (refreshing) return;
  const reading = inProgress();
  if (!reading.length) return;
  refreshing = true;
  try {
    const data = await api(`/books?ids=${reading.map((entry) => entry.edition).join(",")}`);
    const covers = new Map();
    for (const book of data.results) {
      covers.set(book.id, book.formats?.["image/jpeg"]);
      for (const edition of book.editions ?? []) {
        covers.set(edition.id, edition.formats?.["image/jpeg"]);
      }
    }
    for (const entry of reading) {
      const cover = covers.get(entry.edition);
      const latest = readingProgress(entry.edition);
      if (!cover || !latest || latest.cover === cover) continue;
      saveReadingProgress(entry.edition, { ...latest, cover });
    }
    render();
  } catch (_) {
    // Keep the last saved cover available offline.
  } finally {
    refreshing = false;
  }
}

document.addEventListener("scrollia:lang", render);
addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  update();
});

/* The saved list first; then, with an account, what was read on other devices. */
async function update() {
  render();
  await syncBooks().then(render, () => {});
  refresh();
}

update();
