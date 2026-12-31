// Static pages have no account context. Only the theme preference is shared.
export function applyTheme(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
  const colour = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (colour) colour.content = theme === "light" ? "#ffffff" : "#0a0a0a";
}

export function enableTheme() {
  const button = document.querySelector<HTMLButtonElement>(".siteTheme");
  if (!button) return;
  const root = document.documentElement;
  function label() {
    button?.setAttribute(
      "aria-label",
      root.dataset.theme === "light"
        ? "Switch to dark theme"
        : "Switch to light theme",
    );
  }
  label();
  button.hidden = false;
  button.addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    applyTheme(next);
    label();
    try {
      localStorage.setItem("skn-theme", next);
    } catch {
      /* This page only. */
    }
  });
}

// Native details stays usable without scripts. Escape returns keyboard focus.
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const menu = document.querySelector<HTMLDetailsElement>(".siteMenu[open]");
  if (!menu) return;
  menu.open = false;
  menu.querySelector("summary")?.focus({preventScroll:true});
});
document.addEventListener("click", (event) => {
  const menu = document.querySelector<HTMLDetailsElement>(".siteMenu[open]");
  if (menu && event.target instanceof Element && !event.target.closest(".siteMenu summary"))
    menu.open = false;
});
