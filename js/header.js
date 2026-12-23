(() => {
  // Paths start from this script's location, so the header works at any folder depth
  const root = new URL("../", document.currentScript.src);

  const header = document.createElement("header");
  header.className = "site-header";
  header.innerHTML = `
    <a class="header-logo" href="${new URL("projects/LTCWebsites/hub.html", root)}">
      <img src="${new URL("images/LTCLogo.png", root)}" alt="Learn to Code, home">
    </a>
    <button class="theme-toggle" type="button" data-theme-toggle aria-label="Toggle light mode">
      <svg class="icon-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/></svg>
      <svg class="icon-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg>
    </button>`;
  document.body.prepend(header);
})();
