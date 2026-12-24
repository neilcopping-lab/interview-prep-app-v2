/* The Com'mon People menu: dropdowns and the phone burger (1 Dec 2026). */
(function () {
  "use strict";
  function wire(h) {
    if (h.dataset.wired) return; h.dataset.wired = "1";
    var burger = h.querySelector(".cqh-burger");
    var dds = Array.prototype.slice.call(h.querySelectorAll(".cqh-dd"));
    function closeAll(except) { dds.forEach(function (d) { if (d !== except) { d.classList.remove("open"); d.querySelector("button").setAttribute("aria-expanded", "false"); } }); }
    dds.forEach(function (d) {
      var b = d.querySelector("button");
      b.addEventListener("click", function (e) { e.stopPropagation(); var open = !d.classList.contains("open"); closeAll(d); d.classList.toggle("open", open); b.setAttribute("aria-expanded", String(open)); });
    });
    if (burger) burger.addEventListener("click", function (e) { e.stopPropagation(); var open = !h.classList.contains("open"); h.classList.toggle("open", open); burger.setAttribute("aria-expanded", String(open)); });
    document.addEventListener("click", function (e) { if (!h.contains(e.target)) { closeAll(); h.classList.remove("open"); if (burger) burger.setAttribute("aria-expanded", "false"); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeAll(); if (h.classList.contains("open")) { h.classList.remove("open"); if (burger) { burger.setAttribute("aria-expanded", "false"); burger.focus(); } } } });
    h.querySelectorAll(".cqh-panel a").forEach(function (a) { a.addEventListener("click", function () { closeAll(); h.classList.remove("open"); }); });
  }
  function all() { Array.prototype.forEach.call(document.querySelectorAll(".cqh"), wire); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", all); else all();
  window.CQMENU = { wire: all };
})();
