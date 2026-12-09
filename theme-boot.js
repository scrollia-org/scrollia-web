/* Theme before first paint, so the page never flashes the wrong colors. A file
   rather than an inline script: the Content-Security-Policy allows scripts from
   this origin only ('self', no 'unsafe-inline'). Loaded synchronously in <head>.
   The reader page marks its tag with data-reader to also pick the paper tone. */
(function () {
  var pref, reader;
  try {
    pref = localStorage.getItem("scrollia-theme");
    reader = localStorage.getItem("scrollia-reader-theme");
  } catch (_) {}
  if (pref !== "light" && pref !== "dark" && pref !== "amoled" && pref !== "auto") {
    pref = "auto";
  }
  var theme = pref === "auto"
    ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : pref;
  var root = document.documentElement;
  root.dataset.themePref = pref;
  root.dataset.theme = theme;
  if (document.currentScript && document.currentScript.hasAttribute("data-reader")) {
    root.dataset.readerTheme = theme === "dark" ? "night" : theme === "amoled" ? "amoled"
      : reader === "sepia" ? "sepia" : "paper";
  }
})();
