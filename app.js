/* Scrollia · theme menu and reader preview.
   theme-boot.js decides and applies the theme; here the nav button opens a menu
   (same four options as the Android dialog), not a blind cycle. */

const root = document.documentElement;
const themePicker = document.querySelector(".theme-picker");
const themeButton = themePicker?.querySelector(".nav__theme");
const themeMenu = themePicker?.querySelector(".theme-menu");
const themeOptions = themeMenu ? [...themeMenu.querySelectorAll("[data-theme-option]")] : [];

const THEME_ARIA = {
  auto: "nav.themeAuto",
  light: "nav.themeLight",
  dark: "nav.themeDark",
  amoled: "nav.themeAmoled",
};

function setThemeMenuOpen(open) {
  if (!themeButton || !themeMenu) return;
  themeMenu.hidden = !open;
  themeButton.setAttribute("aria-expanded", String(open));
}

function renderThemePreference() {
  const pref = root.dataset.themePref;
  themeOptions.forEach((option) => {
    const selected = option.dataset.themeOption === pref;
    option.setAttribute("aria-selected", String(selected));
  });
  if (themeButton) {
    themeButton.dataset.i18nAria = THEME_ARIA[pref];
    window.scrolliaI18n?.refresh();
  }
}

function chooseTheme(pref) {
  window.scrolliaTheme.choose(pref);
  setThemeMenuOpen(false);
  themeButton?.focus();
}

if (themeButton && themeMenu) {
  themeButton.addEventListener("click", () => {
    setThemeMenuOpen(themeMenu.hidden);
  });

  themeOptions.forEach((option) => {
    option.addEventListener("click", () => chooseTheme(option.dataset.themeOption));
  });

  document.addEventListener("click", (event) => {
    if (!themeMenu.hidden && !themePicker.contains(event.target)) {
      setThemeMenuOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !themeMenu.hidden) {
      setThemeMenuOpen(false);
      themeButton.focus();
    }
  });
}

document.addEventListener("scrollia:theme", renderThemePreference);
renderThemePreference();

/* Reading themes: the preview itself is the control. */
const readerDemo = document.querySelector(".reader-demo");
const options = readerDemo?.querySelectorAll("[data-reader-option]") ?? [];

options.forEach((option) => {
  option.addEventListener("click", () => {
    readerDemo.dataset.readerTheme = option.dataset.readerOption;
    options.forEach((o) => o.setAttribute("aria-checked", String(o === option)));
  });
});
