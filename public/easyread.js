// Easy read mode for every Comquat tool: bigger, plainer text and a button that
// reads the page (or whatever you've selected) out loud. One switch, remembered
// on this device. Nothing is sent anywhere: reading aloud uses the browser.
(function () {
  "use strict";
  var KEY = "cqEasyRead";
  var css = "html.cq-easy body{font-size:19px !important;line-height:1.75 !important;letter-spacing:.015em;word-spacing:.08em}" +
    "html.cq-easy body,html.cq-easy input,html.cq-easy textarea,html.cq-easy select,html.cq-easy button{font-family:Verdana,Arial,sans-serif !important}" +
    "html.cq-easy p,html.cq-easy li,html.cq-easy label{max-width:68ch}" +
    "html.cq-easy .small,html.cq-easy small{font-size:17px !important}" +
    ".cq-er{position:fixed;left:14px;bottom:14px;z-index:9999;display:flex;gap:8px;flex-wrap:wrap}" +
    // In the menu bar, next to the logo, so it never covers the words (17 Dec 2026).
    ".cq-er.in-bar{color:var(--on,#17191C);position:static;z-index:auto;flex-wrap:nowrap;gap:6px;flex:none}.cq-er.in-bar button{font:700 14px/1.1 'DM Sans',Arial,sans-serif;border:2px solid currentColor;background:none;color:inherit;box-shadow:none;padding:8px 12px;white-space:nowrap}" +
    ".cq-er.in-bar button[aria-pressed=true],.cq-er.in-bar .stop{background:#fff;color:#17191C;border-color:#fff}body:not(.lk) .cq-er.in-bar button[aria-pressed=true]{background:#17191C}" +
    ".cq-er.in-bar .stop{position:fixed;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:9999;border-color:#17191C;padding:13px 20px;font-size:16px}body.cq-standalone .cq-er.in-bar .stop{bottom:calc(88px + env(safe-area-inset-bottom))}" +
    "@media (min-width:1201px){.has-er .cqh-menu{gap:2px}.has-er .cqh-menu>a:not(.cqh-signin){padding-left:6px;padding-right:6px}.cq-er.in-bar button{padding:8px 10px}}" +
    "html.cq-easy .cqh{letter-spacing:0;word-spacing:0}@media (min-width:1201px){html.cq-easy .cq-er.in-bar .w{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}}" +
    "@media (max-width:560px){.cq-er.in-bar .w{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.cq-er.in-bar button{padding:8px 11px}}" +
    ".cq-er button{font:700 15px Arial,sans-serif;border:2px solid #17191C;background:#fff;color:#17191C;border-radius:999px;padding:9px 14px;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.15)}" +
    ".cq-er button[aria-pressed=true]{background:#17191C;color:#fff}" +
    "@media print{.cq-er{display:none}}";
  function store(v) { try { if (v) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch (e) {} }
  function stored() { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } }

  function start() {
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var box = document.createElement("div"); box.className = "cq-er";
    var toggle = document.createElement("button"); toggle.type = "button"; toggle.innerHTML = 'Aa<span class="w"> Easy read</span>';
    var speak = document.createElement("button"); speak.type = "button";
    function say(on) { speak.textContent = on ? "Stop reading" : "Read aloud"; speak.classList.toggle("stop", on); }
    say(false);
    var canSpeak = "speechSynthesis" in window;
    box.appendChild(toggle); if (canSpeak) box.appendChild(speak);
    // The first bar that's showing: the menu in a browser, the app's own bar when it's opened from its icon.
    var bars = [].slice.call(document.querySelectorAll(".cqh-in,.js-bar")).filter(function (b) { return b.getClientRects().length; });
    if (bars[0]) { box.className = "cq-er in-bar"; var logo = bars[0].querySelector("a"); logo.parentNode.insertBefore(box, logo.nextSibling); bars[0].classList.add("has-er"); }
    else document.body.appendChild(box);

    function set(on) {
      document.documentElement.classList.toggle("cq-easy", on);
      toggle.setAttribute("aria-pressed", on ? "true" : "false");
      speak.style.display = on ? "" : "none";
      store(on);
      if (!on && canSpeak) { window.speechSynthesis.cancel(); say(false); }
    }
    toggle.onclick = function () { set(!document.documentElement.classList.contains("cq-easy")); };

    speak.onclick = function () {
      var s = window.speechSynthesis;
      if (s.speaking) { s.cancel(); say(false); return; }
      var sel = String(window.getSelection ? window.getSelection() : "").trim();
      var root = document.querySelector(".panel.active, .step.on, main") || document.body;
      var text = sel || (root.innerText || "").replace(/\s+/g, " ").trim();
      if (!text) return;
      var u = new SpeechSynthesisUtterance(text.slice(0, 6000));
      u.lang = "en-GB"; u.rate = 0.95;
      var gb = s.getVoices().filter(function (v) { return /en-GB/i.test(v.lang); })[0]; if (gb) u.voice = gb;
      u.onend = function () { say(false); };
      s.speak(u); say(true);
    };
    toggle.title = "Easy read: bigger, plainer text";
    speak.title = "Reads the page, or just the words you've selected";
    set(stored());
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
