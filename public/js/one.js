/* Carousels (24 Dec 2026): arrows and a count for any row marked data-car. Nothing moves by itself,
   and the arrows disappear when everything already fits. */
(function () {
  "use strict";
  var A = '<svg width="18" height="16" viewBox="0 0 18 16" aria-hidden="true"><path d="M10 1l7 7-7 7M17 8H1" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function wire(c) {
    if (c.dataset.wired) return; c.dataset.wired = "1";
    var nav = document.createElement("div"); nav.className = "car-nav"; nav.hidden = true;
    var b = document.createElement("button"), f = document.createElement("button"), t = document.createElement("span");
    b.type = f.type = "button"; b.setAttribute("aria-label", "Back"); f.setAttribute("aria-label", "Next");
    b.innerHTML = A.replace("<svg", '<svg style="transform:scaleX(-1)"'); f.innerHTML = A; t.setAttribute("aria-live", "polite");
    nav.append(b, t, f); c.after(nav);
    if (!c.getAttribute("role")) c.setAttribute("role", "group");
    function items() { return Array.prototype.filter.call(c.children, function (x) { return x.offsetWidth && x.tagName !== "STYLE"; }); }
    function size() { var i = items(); return i.length > 1 ? i[1].offsetLeft - i[0].offsetLeft : c.clientWidth; }
    function fits(w) { var i = items(); return i.length ? Math.floor((c.clientWidth - 16 + w - i[0].offsetWidth) / w + .05) : 1; }
    function show() {
      var i = items(), w = size(), over = c.scrollWidth - c.clientWidth > 24;
      nav.hidden = !over; if (over) c.tabIndex = 0; else c.removeAttribute("tabindex");
      if (!over || !w) return;
      var per = Math.max(1, fits(w)), first = Math.min(i.length - per, Math.round(c.scrollLeft / w)) + 1, end = c.scrollLeft + c.clientWidth >= c.scrollWidth - 8;
      if (end) first = i.length - per + 1;
      var s = (per > 1 ? first + " to " + Math.min(i.length, first + per - 1) : first) + " of " + i.length; if (t.textContent !== s) t.textContent = s;
      b.disabled = c.scrollLeft < 8; f.disabled = end;
    }
    function go(d) { var w = size(), per = Math.max(1, fits(w)); c.scrollBy({ left: d * w * per, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }
    b.addEventListener("click", function () { go(-1); }); f.addEventListener("click", function () { go(1); });
    var q; c.addEventListener("scroll", function () { cancelAnimationFrame(q); q = requestAnimationFrame(show); }, { passive: true });
    addEventListener("resize", show); addEventListener("load", show);
    if (window.MutationObserver) new MutationObserver(show).observe(c, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "style", "class"] });
    show();
  }
  function all() { document.querySelectorAll("[data-car]").forEach(wire); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", all); else all();
})();
