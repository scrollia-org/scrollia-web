/* Scrollia · public comments of a work. Anyone reads and reports them; writing
   needs an account. Text always goes through textContent, never as HTML. */

import { t, uiLang, element } from "./api.js";
import { signedIn, accountApi } from "./session.js";

const section = document.querySelector(".comments");
const signIn = section.querySelector(".comments__sign-in");
const form = section.querySelector(".comments__form");
const nameField = section.querySelector(".comments__name");
const status = section.querySelector(".form__status");
const list = section.querySelector(".comments__list");
const more = section.querySelector(".comments__more");
const { name: nameInput, text: textInput } = form.elements;

let workId = null;
let comments = null; // null until loaded
let next = null;
let account = null; // { name } once known
let message = null; // [key, Spanish fallback]

const ERRORS = {
  session: ["account.expired", "La sesión ha caducado. Vuelve a entrar."],
  name: ["account.errorName", "El nombre debe tener entre 2 y 40 caracteres y no puede ser un correo."],
  "name-taken": ["account.errorNameTaken", "Ese nombre no está disponible. Prueba con otro."],
  "too-many-comments": ["comments.tooMany", "Has comentado mucho en poco tiempo. Prueba dentro de una hora."],
};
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

function commentItem(comment) {
  const item = element("li");
  const by = element("p", "comments__by");
  const date = element("time", null, new Intl.DateTimeFormat(uiLang(), { dateStyle: "medium" })
    .format(new Date(comment.created_at)));
  date.dateTime = comment.created_at;
  const name = element("strong", null, comment.name);
  name.dir = "auto";
  by.append(name, " · ", date);
  const text = element("p", "comments__text", comment.text);
  text.dir = "auto";
  if (comment.reported) {
    item.append(by, text, element("p", "form__status", t("comments.reported", "Gracias. Lo revisaremos.")));
    return item;
  }
  item.append(by, text, comment.mine
    ? twoStepButton(t("comments.delete", "Eliminar"), t("comments.deleteAsk", "¿Eliminar este comentario?"), async () => {
      await accountApi(`/comments/${comment.id}`, { method: "DELETE" });
      comments = comments.filter((other) => other !== comment);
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
  form.hidden = !account;
  nameField.hidden = Boolean(account?.name);
  nameInput.required = !nameField.hidden;
  list.replaceChildren(...(comments ?? []).map(commentItem));
  more.hidden = !next;
  status.textContent = message
    ? t(...message)
    : comments?.length === 0 ? t("comments.none", "Aún no hay comentarios.") : "";
}

async function load(before) {
  message = null;
  try {
    const page = await accountApi(`/works/${workId}/comments${before ? `?before=${before}` : ""}`);
    comments = before ? [...comments, ...page.comments] : page.comments;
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
    ({ comments, next } = page);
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
