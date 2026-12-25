/* Scrollia · account page: sign in with an e-mailed code, books on every
   device, public name, and the reader's own data. */

import { api, t, uiBase, element, fill, readingList, readingCard, FINISHED } from "./api.js";
import { signedIn, saveSession, forgetSession, accountApi, syncBooks, signOut } from "./session.js";

const main = document.querySelector(".account");
const signInSection = main.querySelector(".account__sign-in");
const accountSection = main.querySelector(".account__signed-in");
const { email: emailForm, code: codeForm, name: nameForm } = document.forms;
const sent = main.querySelector(".account__sent");
const who = main.querySelector(".account__who");
const [readingShelf, finishedShelf] = main.querySelectorAll(".account__books");
const status = main.querySelector(".form__status");

/* Comments link here with their work, to return to it after signing in. */
const returnTo = Number(new URLSearchParams(location.search).get("work"));

let account = null; // { email, name }
let challenge = null; // Given by the API with each code; only this page has it
let message = null; // [key, Spanish fallback] shown in the status line

const ERRORS = {
  email: ["account.errorEmail", "Revisa el correo: no parece válido."],
  code: ["account.errorCode", "El código no es correcto o ha caducado."],
  "too-many-codes": ["account.errorTooMany", "Has pedido demasiados códigos. Prueba dentro de una hora."],
  "accounts-off": ["account.errorOff", "Las cuentas no están disponibles por ahora."],
  name: ["account.errorName", "El nombre debe tener entre 2 y 40 caracteres y no puede ser un correo."],
  "name-taken": ["account.errorNameTaken", "Ese nombre no está disponible. Prueba con otro."],
};

function say(next) {
  message = next;
  status.textContent = next ? t(...next) : "";
}

function render() {
  const inside = signedIn();
  signInSection.hidden = inside;
  accountSection.hidden = !inside;
  emailForm.hidden = Boolean(challenge);
  codeForm.hidden = !challenge;
  sent.replaceChildren(fill(t("account.sent", "Te enviamos un código a {email}. Caduca en 10 minutos."),
    { email: element("strong", null, emailForm.elements.email.value.trim()) }));
  say(message);
  if (!inside) return;

  who.replaceChildren(...(account ? [fill(t("account.who", "Has entrado como {email}."),
    { email: element("strong", null, account.email) })] : []));
  const books = readingList();
  const reading = books.filter((book) => book.fraction < FINISHED);
  const finished = books.filter((book) => book.fraction >= FINISHED);
  readingShelf.replaceChildren(...reading.map(readingCard));
  finishedShelf.replaceChildren(...finished.map(readingCard));
  main.querySelector(".account__empty").hidden = reading.length > 0;
  main.querySelector(".account__finished").hidden = !finished.length;
}

/* Run an action with its button disabled, and explain what failed. */
async function run(button, action) {
  button.disabled = true;
  button.after(status); // The answer appears beside what was pressed
  say(["account.working", "Un momento…"]);
  try {
    say((await action()) ?? null);
  } catch (error) {
    say(ERRORS[error.reason] ?? ["account.error", "No pudimos conectar. Inténtalo de nuevo."]);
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
  nameForm.elements.name.value = account.name ?? "";
  render();
  await syncBooks();
}

const postJson = (path, body) => api(path, {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});

onSubmit(emailForm, async () => {
  const email = emailForm.elements.email.value.trim();
  ({ challenge } = await postJson("/account/code", { email, lang: uiBase() }));
  render();
  codeForm.elements.code.focus();
});

onSubmit(codeForm, async () => {
  const { token } = await postJson("/account/session", { challenge, code: codeForm.elements.code.value });
  saveSession(token);
  challenge = null;
  codeForm.reset();
  if (returnTo > 0) {
    await syncBooks().catch(() => {});
    location.replace(`book.html?id=${returnTo}#comentarios`);
    return;
  }
  await loadAccount();
});

main.querySelector(".account__restart").addEventListener("click", () => {
  challenge = null;
  codeForm.reset();
  message = null;
  render();
  emailForm.elements.email.focus();
});

onSubmit(nameForm, async () => {
  account = await accountApi("/account", { method: "PUT", body: { name: nameForm.elements.name.value } });
  nameForm.elements.name.value = account.name;
  return ["account.saved", "Guardado."];
});

function onClick(selector, action) {
  const button = main.querySelector(selector);
  button.addEventListener("click", () => run(button, action));
}

onClick(".account__sign-out", async () => {
  await signOut();
  account = null;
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
  forgetSession();
  account = null;
  main.querySelector(".account__delete").open = false;
  return ["account.deleted", "Tu cuenta se ha eliminado."];
});

document.addEventListener("scrollia:lang", render);

render();
if (signedIn()) {
  loadAccount().then(render, () => {
    say(signedIn()
      ? ["account.errorSync", "No pudimos conectar con tu cuenta. Estos son los libros de este navegador."]
      : ["account.expired", "La sesión ha caducado. Vuelve a entrar."]);
    render();
  });
}
