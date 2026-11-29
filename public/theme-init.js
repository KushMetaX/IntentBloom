(function () {
  try {
    var raw = localStorage.getItem("intentbloom.settings.v1");
    var settings = raw ? JSON.parse(raw) : {};
    var theme = settings.theme || "system";
    if (theme === "system") {
      theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    if (theme !== "light" && theme !== "dark" && theme !== "contrast") theme = "light";
    document.documentElement.dataset.theme = theme;
    var text = settings.textSize || "standard";
    if (text !== "standard" && text !== "large" && text !== "extra") text = "standard";
    document.documentElement.dataset.text = text;
  } catch (error) {
    document.documentElement.dataset.theme = "light";
    document.documentElement.dataset.text = "standard";
  }
})();
