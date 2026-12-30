(function () {
  var KEY = "mtd_theme";
  var MODES = ["system", "light", "dark"];
  var LABELS = { system: "💻 Tizim", light: "☀️ Yorug‘", dark: "🌙 Tungi" };
  var TITLES = {
    system: "Mavzu: Tizim (almashtirish uchun bosing)",
    light: "Mavzu: Yorug‘ (almashtirish uchun bosing)",
    dark: "Mavzu: Tungi (almashtirish uchun bosing)"
  };

  function getMode() {
    var v = "";
    try { v = localStorage.getItem(KEY) || ""; } catch (e) {}
    return MODES.indexOf(v) >= 0 ? v : "system";
  }

  function applyTheme(mode) {
    var sysDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var effective = mode === "system" ? (sysDark ? "dark" : "light") : mode;
    document.documentElement.setAttribute("data-theme", effective);
    document.documentElement.setAttribute("data-theme-mode", mode);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", effective === "dark" ? "#0B1220" : "#0B3B66");
    var btn = document.getElementById("mtdThemeBtn");
    if (btn) {
      btn.textContent = LABELS[mode];
      btn.title = TITLES[mode];
    }
  }

  // Apply immediately in <head> to prevent white flash
  applyTheme(getMode());

  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onChange = function () {
      if (getMode() === "system") applyTheme("system");
    };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var topbar = document.querySelector(".topbar-inner");
    if (!topbar || document.getElementById("mtdThemeBtn")) return;

    var btn = document.createElement("button");
    btn.id = "mtdThemeBtn";
    btn.type = "button";
    btn.className = "btn btn-outline btn-sm theme-btn";
    btn.addEventListener("click", function () {
      var cur = getMode();
      var next = MODES[(MODES.indexOf(cur) + 1) % MODES.length];
      try { localStorage.setItem(KEY, next); } catch (e) {}
      applyTheme(next);
    });

    // Place cleanly inside topbar right-side action group if present
    var rightGroup = topbar.querySelector('div[style*="align-items:center"]');
    if (rightGroup) rightGroup.insertBefore(btn, rightGroup.firstChild);
    else topbar.appendChild(btn);

    applyTheme(getMode());
  });
})();

