(() => {
  const root = document.documentElement;
  const KEY = "ltc-theme";

  // Storage can be blocked by the browser, so never let it break the page
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch {}

  const system = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  root.dataset.theme = saved || system;

  document.addEventListener("DOMContentLoaded", () => {
    const button = document.querySelector("[data-theme-toggle]");
    if (!button) return;

    const sync = () => button.setAttribute("aria-pressed", root.dataset.theme === "light");
    sync();

    button.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
      try { localStorage.setItem(KEY, root.dataset.theme); } catch {}
      sync();
      document.dispatchEvent(new Event("themechange"));
    });
  });
})();
