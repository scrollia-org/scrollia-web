/* Scrollia · public comments of a work. Anyone reads and reports them; writing
   needs an account. Text always goes through textContent, never as HTML. */

import { t, uiLang, element } from "./api.js";
import { signedIn, accountApi } from "./session.js";

const section = document.querySelector(".comments");
const signIn = section.querySelector(".comments__sign-in");
const waiting = section.querySelector(".comments__wait");
const form = section.querySelector(".comments__form");
const nameField = section.querySelector(".comments__name");
const status = section.querySelector(".form__status");
const list = section.querySelector(".comments__list");
const more = section.querySelector(".comments__more");
const { name: nameInput, text: textInput } = form.elements;

let workId = null;
let top = []; // The best voted, shown first
let comments = null; // The others, newest first; null until loaded
let next = null;
let account = null; // { name, speaks_from } once known
let message = null; // [key, Spanish fallback]

const ERRORS = {
  key: ["account.gone", "Esta cuenta ya no existe."],
  name: ["account.errorName", "El nombre debe tener entre 2 y 40 caracteres y no puede ser un correo."],
  "name-taken": ["account.errorNameTaken", "Ese nombre no está disponible. Prueba con otro."],
  "too-many-comments": ["comments.tooMany", "Has comentado mucho en poco tiempo. Prueba dentro de una hora."],
};
/* A new account waits a day before commenting and voting. */
function waitText() {
  const date = new Intl.DateTimeFormat(uiLang(), { dateStyle: "medium", timeStyle: "short" });
  return t("comments.wait", "Las cuentas nuevas esperan un día para comentar y votar. Podrás desde el {date}.")
    .replace("{date}", date.format(new Date(account.speaks_from)));
}

const FAILED = ["account.error", "No pudimos conectar. Inténtalo de nuevo."];

/* A quiet action that asks once more before doing it. */
function twoStepButton(label, question, action) {
  const button = element("button", "link-button", label);
  button.type = "button";
  let asked = false;
  button.addEventListener("click", async () => {
    if (!asked) {
      asked = true;
      button.textContent = question;
      return;
    }
    button.disabled = true;
    try {
      await action();
      message = null;
    } catch (_) {
      message = FAILED;
    }
    render();
  });
  button.addEventListener("blur", () => {
    asked = false;
    button.textContent = label;
  });
  return button;
}

/* Votes: one per reader, withdrawn by pressing again. The list keeps its order
   until the next visit, so nothing jumps under the finger. */
function voteControl(comment) {
  const box = element("span", "comments__votes");
  const button = (value, label, path) => {
    const node = element("button", "comments__vote");
    node.type = "button";
    node.setAttribute("aria-label", label);
    node.setAttribute("aria-pressed", String(comment.my_vote === value));
    node.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
    node.disabled = comment.mine || Boolean(account?.speaks_from);
    node.addEventListener("click", () => vote(comment, value));
    return node;
  };
  const score = element("span", "comments__score", new Intl.NumberFormat(uiLang(), { signDisplay: "negative" }).format(comment.score));
  score.setAttribute("aria-label", t("comments.score", "Puntuación: {n}").replace("{n}", score.textContent));
  score.setAttribute("role", "img");
  box.append(
    button(1, t("comments.voteUp", "Votar a favor"), "m6 14.5 6-6 6 6"),
    score,
    button(-1, t("comments.voteDown", "Votar en contra"), "m6 9.5 6 6 6-6"),
  );
  return box;
}

async function vote(comment, value) {
  if (!signedIn()) {
    location.href = signIn.querySelector("a").href;
    return;
  }
  message = null;
  try {
    const result = await accountApi(`/comments/${comment.id}/vote`, {
      method: "PUT", body: { value: comment.my_vote === value ? 0 : value },
    });
    Object.assign(comment, result);
    if (result.hidden) message = ["comments.hidden", "El comentario se ha ocultado por los votos en contra."];
  } catch (error) {
    message = ERRORS[error.reason] ?? FAILED;
  }
  render();
  list.querySelector(`[data-comment="${comment.id}"] [aria-label="${value > 0
    ? t("comments.voteUp", "Votar a favor") : t("comments.voteDown", "Votar en contra")}"]`)?.focus();
}

function commentItem(comment) {
  const item = element("li", top.includes(comment) ? "is-top" : "");
  item.dataset.comment = comment.id;
  const by = element("p", "comments__by");
  const date = element("time", null, new Intl.DateTimeFormat(uiLang(), { dateStyle: "medium" })
    .format(new Date(comment.created_at)));
  date.dateTime = comment.created_at;
  const name = element("strong", null, comment.name);
  name.dir = "auto";
  by.append(name, " · ", date);
  if (top.includes(comment)) by.append(" · ", element("span", "comments__top", t("comments.top", "Destacado")));
  const text = element("p", "comments__text", comment.text);
  text.dir = "auto";
  const actions = element("div", "comments__actions");
  item.append(by, text, actions);
  actions.append(voteControl(comment));
  if (comment.reported) {
    actions.append(element("span", "form__status", t("comments.reported", "Gracias. Lo revisaremos.")));
    return item;
  }
  actions.append(comment.mine
    ? twoStepButton(t("comments.delete", "Eliminar"), t("comments.deleteAsk", "¿Eliminar este comentario?"), async () => {
      await accountApi(`/comments/${comment.id}`, { method: "DELETE" });
      comment.hidden = true;
    })
    : twoStepButton(t("comments.report", "Denunciar"), t("comments.reportAsk", "¿Denunciar este comentario?"), async () => {
      await accountApi(`/comments/${comment.id}/report`, { method: "POST" });
      comment.reported = true;
    }));
  return item;
}

function render() {
  if (!workId) return;
  section.hidden = false;
  signIn.hidden = signedIn();
  signIn.querySelector("a").href = `account.html?work=${workId}`;
  waiting.hidden = !account?.speaks_from;
  if (!waiting.hidden) waiting.textContent = waitText();
  form.hidden = !account || !waiting.hidden;
  nameField.hidden = Boolean(account?.name);
  nameInput.required = !nameField.hidden;
  const visible = [...top, ...(comments ?? [])].filter((comment) => !comment.hidden);
  list.replaceChildren(...visible.map(commentItem));
  more.hidden = !next;
  status.textContent = message
    ? t(...message)
    : comments && !visible.length ? t("comments.none", "Aún no hay comentarios.") : "";
}

async function load(before) {
  message = null;
  try {
    const page = await accountApi(`/works/${workId}/comments${before ? `?before=${before}` : ""}`);
    if (before) {
      // A vote between two pages can move a comment from one group to the other.
      const shown = new Set([...top, ...comments].map((comment) => comment.id));
      comments = [...comments, ...page.comments.filter((comment) => !shown.has(comment.id))];
    } else {
      ({ top, comments } = page);
    }
    next = page.next;
  } catch (_) {
    message = ["comments.loadError", "No pudimos cargar los comentarios."];
  }
  render();
}

export async function showComments(id) {
  workId = id;
  const loaded = load();
  if (signedIn()) account = await accountApi("/account").catch(() => null);
  await loaded;
  render();
  if (location.hash === "#comentarios") section.scrollIntoView();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector(".btn");
  button.disabled = true;
  message = null;
  try {
    if (!account.name) account = await accountApi("/account", { method: "PUT", body: { name: nameInput.value } });
    const page = await accountApi(`/works/${workId}/comments`, { method: "POST", body: { text: textInput.value } });
    ({ top, comments, next } = page);
    textInput.value = "";
  } catch (error) {
    message = ERRORS[error.reason] ?? FAILED;
    if (!signedIn()) account = null;
  } finally {
    button.disabled = false;
  }
  render();
});

more.addEventListener("click", () => load(next));
document.addEventListener("scrollia:lang", render);
