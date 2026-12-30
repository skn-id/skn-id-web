// Static pages have no account context. Only the theme preference is shared.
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
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    label();
    try {
      localStorage.setItem("skn-theme", root.dataset.theme);
    } catch {
      /* This page only. */
    }
  });
}
