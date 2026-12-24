(() => {
  const system = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    let theme;
    try { theme = localStorage.getItem("balance:tema"); } catch {}
    document.documentElement.dataset.theme = theme === "light" || theme === "dark" ? theme : system.matches ? "dark" : "light";
  };
  apply();
  system.addEventListener("change", apply);
  addEventListener("balance:tema", apply);
})();
