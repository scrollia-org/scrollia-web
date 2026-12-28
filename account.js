/* Scrollia · account page: create an account or enter its key, books on every
   device, icon, and the reader's own data. */

import { api, t, uiBase, element, mediumDate, scoreText, inLang, readingList, readingCard, FINISHED } from "./api.js";
import { accountKey, signedIn, saveKey, forgetKey, accountApi, signature, syncBooks, signOut } from "./session.js";

const main = document.querySelector(".account");
const signInSection = main.querySelector(".account__sign-in");
const accountSection = main.querySelector(".account__signed-in");
const { create: createForm, key: keyForm, profile: profileForm } = document.forms;
const keyBox = main.querySelector(".account__key");
const [readingShelf, finishedShelf] = main.querySelectorAll(".account__books");
const status = main.querySelector(".form__status");

/* Comments link here with their work, to return to it after signing in. */
const returnTo = Number(new URLSearchParams(location.search).get("work"));
const bookUrl = `book.html?id=${returnTo}#comentarios`;

let account = null; // { name, avatar, speaks_from }
let comments = null; // The reader's own; null until loaded
let blocked = []; // Readers whose comments are not shown: { name, avatar }
let message = null; // [key, Spanish fallback] shown in the status line

const ERRORS = {
  key: ["account.errorKey", "Esa clave no existe. Revísala."],
};

const TOO_MANY = ["account.errorTooMany", "Se han creado muchas cuentas en poco tiempo. Prueba más tarde."];

function say(next) {
  message = next;
  status.textContent = next ? t(...next) : "";
}

function render() {
  const inside = signedIn();
  signInSection.hidden = inside;
  accountSection.hidden = !inside;
  say(message);
  if (!inside) return;

  main.querySelector(".account__signature").replaceChildren(...(account ? [signature(account)] : []));
  // The name can change until the account may comment; from then on it is fixed.
  main.querySelector(".account__roll").hidden = !account?.speaks_from;
  const key = accountKey().match(/.{1,4}/g).join("-");
  main.querySelector(".account__key-text").textContent = key;
  // After "#" the key never reaches a server, and the page still asks before using it.
  main.querySelector(".account__qr").replaceChildren(
    window.drawQr(`${location.origin}${location.pathname}#${key}`));
  const back = main.querySelector(".account__back");
  back.hidden = !(returnTo > 0);
  back.firstElementChild.href = bookUrl;
  const books = readingList();
  const reading = books.filter((book) => book.fraction < FINISHED);
  const finished = books.filter((book) => book.fraction >= FINISHED);
  readingShelf.replaceChildren(...reading.map(readingCard));
  finishedShelf.replaceChildren(...finished.map(readingCard));
  main.querySelector(".account__empty").hidden = reading.length > 0;
  main.querySelector(".account__finished").hidden = !finished.length;
  main.querySelector(".comments__list").replaceChildren(...(comments ?? []).map(ownComment));
  main.querySelector(".account__no-comments").hidden = comments?.length !== 0;
  const blockedBox = main.querySelector(".account__blocked");
  blockedBox.hidden = !blocked.length;
  blockedBox.querySelector("ul").replaceChildren(...blocked.map(blockedReader));
}

/* One of the reader's comments; its title leads to the conversation. */
function ownComment(comment) {
  const item = element("li");
  const local = comment.titles[uiBase()];
  const link = element("a", null, local ?? comment.title);
  link.href = `book.html?id=${comment.work}#comentarios`;
  const title = element("h3", "account__comment-title");
  title.append(local ? inLang(link, uiBase()) : link);
  const text = element("p", "comments__text", comment.text);
  text.dir = "auto";
  const about = element("p", "comments__by");
  about.append(mediumDate(comment.created_at), " · ", scoreText(comment.score));
  if (comment.hidden) about.append(" · ", t("account.commentHidden", "Oculto"));
  item.append(title, text, about);
  return item;
}

function blockedReader(reader) {
  const item = element("li");
  const button = element("button", "link-button", t("account.unblock", "Desbloquear"));
  button.type = "button";
  button.addEventListener("click", () => run(button, async () => {
    ({ blocked } = await accountApi(`/account/blocked/${encodeURIComponent(reader.name)}`, { method: "DELETE" }));
  }));
  item.append(signature(reader), button);
  return item;
}

/* Run an action with its button disabled, and explain what failed. */
async function run(button, action) {
  button.disabled = true;
  button.after(status); // The answer appears beside what was pressed
  say(["account.working", "Un momento…"]);
  try {
    say((await action()) ?? null);
  } catch (error) {
    say(ERRORS[error.reason] ?? (error.status === 429 ? TOO_MANY : null) ?? ["account.error", "No pudimos conectar. Inténtalo de nuevo."]);
  } finally {
    button.disabled = false;
    render();
    if (status.closest("[hidden]")) main.append(status);
  }
}

function onSubmit(form, action) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    run(form.querySelector(".btn"), action);
  });
}

async function loadAccount() {
  account = await accountApi("/account");
  profileForm.elements.avatar.value = account.avatar;
  render();
  [{ comments }, { blocked }] = await Promise.all([
    accountApi("/account/comments"), accountApi("/account/blocked"), syncBooks()]);
}

onSubmit(createForm, async () => {
  const { key } = await api("/account", { method: "POST" });
  saveKey(key);
  keyBox.open = true;
  keyBox.before(status); // Saving the key is what matters now
  await loadAccount();
  return ["account.created", "Cuenta creada. Guarda tu clave antes de seguir."];
});

/* What a reader types or pastes: any case, with or without dashes, and the
   letters that no key has read as the digits they look like. */
const cleanKey = (text) => text.toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1").replace(/[^0-9A-Z]/g, "");

onSubmit(keyForm, async () => {
  const key = cleanKey(keyForm.elements.key.value);
  await accountApi("/account", { key });
  saveKey(key);
  keyForm.reset();
  keyBox.open = false;
  if (returnTo > 0) {
    await syncBooks().catch(() => {});
    location.replace(bookUrl);
    return;
  }
  await loadAccount();
});

onSubmit(profileForm, async () => {
  account = await accountApi("/account", { method: "PUT", body: { avatar: profileForm.elements.avatar.value } });
  return ["account.saved", "Guardado."];
});

function onClick(selector, action) {
  const button = main.querySelector(selector);
  button.addEventListener("click", () => run(button, action));
}

onClick(".account__roll", async () => {
  account = await accountApi("/account/name", { method: "POST" });
  return ["account.rolled", "Puedes cambiarlo durante el primer día."];
});

onClick(".account__copy", async () => {
  try {
    await navigator.clipboard.writeText(main.querySelector(".account__key-text").textContent);
    return ["account.copied", "Clave copiada."];
  } catch (_) {
    return ["account.copyFailed", "No se pudo copiar. Selecciona la clave y cópiala."];
  }
});

onClick(".account__sign-out .btn", async () => {
  await signOut();
  account = comments = null;
  blocked = [];
  main.querySelector(".account__sign-out").open = false;
  return ["account.signedOut", "Has cerrado la sesión."];
});

onClick(".account__export", async () => {
  const data = await accountApi("/account/export");
  const link = element("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  link.download = "scrollia.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

onClick(".account__delete .btn", async () => {
  await accountApi("/account", { method: "DELETE" });
  forgetKey();
  account = comments = null;
  blocked = [];
  main.querySelector(".account__delete").open = false;
  return ["account.deleted", "Tu cuenta se ha eliminado."];
});

document.addEventListener("scrollia:lang", render);

/* A scanned code brings the key after "#": it goes to the form, and out of the
   address and the history. The reader still has to press the button. */
const scanned = location.hash.match(/^#([0-9A-Z]{4}(?:-[0-9A-Z]{4}){3})$/)?.[1];
if (scanned) {
  if (!signedIn()) keyForm.elements.key.value = scanned;
  history.replaceState(null, "", location.pathname + location.search);
}

render();
if (signedIn()) {
  loadAccount().then(render, () => {
    say(signedIn()
      ? ["account.errorSync", "No pudimos conectar con tu cuenta. Estos son los libros de este navegador."]
      : ["account.gone", "Esta cuenta ya no existe."]);
    render();
  });
}
