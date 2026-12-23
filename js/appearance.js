// 라이트·다크 모드
(function (CC) {
  "use strict";
  const { $ } = CC.dom;

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;

    $("themeToggle").textContent =
      theme === "dark" ? "🌙" : "☀️";
    $("themeToggle").setAttribute("aria-pressed",String(theme==="dark"));

    try { localStorage.setItem("colorcheck-theme", theme); } catch { /* 저장소 제한 중에도 테마 변경 가능 */ }
  }
  function init() {
    $("themeToggle").addEventListener("click", () => {
      const currentTheme =
        document.documentElement.dataset.theme || "light";

      applyTheme(
        currentTheme === "light" ? "dark" : "light"
      );
    });
  }

  function getSavedTheme() {
    try { return localStorage.getItem("colorcheck-theme")==="dark"?"dark":"light"; }
    catch { return "light"; }
  }

  CC.appearance = Object.freeze({ init, applyTheme, getSavedTheme });
})(globalThis.ColorCheck);
