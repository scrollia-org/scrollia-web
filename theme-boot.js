/* The theme decision, in one place. Loaded synchronously in <head> so the page
   never flashes the wrong colors, and as a file rather than an inline script: the
   Content-Security-Policy allows scripts from this origin only ('self', no
   'unsafe-inline').
   data-theme-pref is what the reader chose (auto | light | dark | amoled, auto by
   default); data-theme is the resolved surface. The reader page marks its tag with
   data-reader to also get data-reader-theme: Night or AMOLED on dark surfaces,
   otherwise Paper or Sepia. Each change dispatches scrollia:theme on document. */
(() => {
  const root = document.documentElement;
  const isReader = document.currentScript.hasAttribute("data-reader");
  const systemDark = matchMedia("(prefers-color-scheme: dark)");

  function stored(key) {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }

  function store(key, value) {
    try { localStorage.setItem(key, value); } catch (_) {}
  }

  const saved = stored("scrollia-theme");
  let pref = ["light", "dark", "amoled"].includes(saved) ? saved : "auto";
  let paper = stored("scrollia-reader-theme") === "sepia" ? "sepia" : "paper";

  function apply() {
    const theme = pref !== "auto" ? pref : systemDark.matches ? "dark" : "light";
    root.dataset.themePref = pref;
    root.dataset.theme = theme;
    if (isReader) root.dataset.readerTheme = { dark: "night", amoled: "amoled" }[theme] ?? paper;
    document.dispatchEvent(new Event("scrollia:theme"));
  }

  window.scrolliaTheme = {
    choose(value) {
      pref = value;
      store("scrollia-theme", pref);
      apply();
    },
    chooseReader(value) {
      if (value === "paper" || value === "sepia") {
        paper = value;
        store("scrollia-reader-theme", paper);
      }
      this.choose({ night: "dark", amoled: "amoled" }[value] ?? "light");
    },
  };

  systemDark.addEventListener("change", () => {
    if (pref === "auto") apply();
  });
  apply();
})();
