/* The Com’mon People: the AI choice and Ask the assistant (Neil, 20 Dec 2026).

   On every job seeker page:
     * Ask the assistant, bottom right: help using the tools. On Full help and
       Essentials only the AI answers; with Off it shows the written answers.
   On every tool that uses AI (the script tag has data-tool="Tool name"):
     * a card at the start asking how much AI they'd like (Full help,
       Essentials only, Off), their current setting ticked, one press to carry
       on, and a "Don't ask me again" tick;
     * a small AI button, bottom right, to change it any time.
   Signed in: the setting is saved on their account, so it applies everywhere.
   Not signed in: it's kept in a cookie on this device only.
   The card shows once per visit to each tool (not again on a reload). */
(function () {
  "use strict";
  if (window.__cqAi) return;
  window.__cqAi = true;
  var d = document, me = d.currentScript;
  var TOOL = (me && me.getAttribute("data-tool")) || "";
  var PAGE = TOOL || (me && me.getAttribute("data-page")) || d.title.split("|")[0].trim();
  var PROMISE = "https://the-common-people.com/tools/ai-promise";
  var HELP = "customer.service@the-common-people.com";
  var NAMES = { full: "Full help", essentials: "Essentials only", off: "Off" };
  // The two circles. The paid apps show the same mark (comquat-recruiter: public/js/crm.js).
  var MARK = '<span class="cqai-mark"><svg viewBox="0 0 132 92" aria-hidden="true" focusable="false"><circle cx="46" cy="46" r="46" fill="#7C3AED"/><circle cx="86" cy="46" r="46" fill="#FF6A00"/><path d="M66 4.6a46 46 0 0 1 0 82.8a46 46 0 0 1 0-82.8z" fill="#17191C"/></svg></span>';
  var LEVELS = [
    ["full", "Full help", "AI does the main job of each tool, plus the extras: suggested job roles, help with your pitch video, reading an old CV you upload, and extra company research in Interview Prep."],
    ["essentials", "Essentials only", "AI does the main job of each tool and nothing more. This is where everyone starts."],
    ["off", "Off", "No AI at all. The tools pause and point you to our free guides instead. Your profile, saved documents and downloads all keep working."]
  ];
  var st = { signedIn: false, level: "essentials", cardOff: false, ready: false };
  var dock, chip, panel, guide = null, history = [];

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { return null; } }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (_) { return null; } }
  function cookieLevel() { var m = d.cookie.match(/(?:^|;\s*)cq_ai=(full|essentials|off)/); return m ? m[1] : null; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function post(url, body) {
    return fetch(url, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.__status = r.status; return j; }); });
  }

  function css() {
    if (d.getElementById("cqai-css")) return;
    var s = d.createElement("style"); s.id = "cqai-css";
    s.textContent =
      ".cqai-dock{position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:9980;display:flex;flex-direction:column;align-items:flex-end;gap:8px;font:16px/1.3 'DM Sans',system-ui,sans-serif}" +
      "body.cq-standalone .cqai-dock{bottom:calc(88px + env(safe-area-inset-bottom))}" +
      ".cqai-dock button{font:inherit;cursor:pointer;border-radius:999px;box-shadow:0 4px 14px rgba(23,25,28,.22)}" +
      ".cqai-ask{display:flex;align-items:center;gap:8px;background:#17191C;color:#fff;border:0;padding:12px 18px 12px 12px;font-weight:700!important}" +
      ".cqai-mark{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:#fff;flex:none}.cqai-mark svg{width:21px;height:auto;display:block}" +
      ".cqai-chip{background:#fff;color:#17191C;border:2px solid #DDCCFA;padding:7px 13px;font-size:14px!important}" +
      ".cqai-chip b{font-weight:800}" +
      ".cqai-dock button:focus-visible,.cqai-box :focus-visible,.cqai-panel :focus-visible{outline:3px solid #5B21B6;outline-offset:2px}" +
      ".cqai-back{position:fixed;inset:0;z-index:99990;background:rgba(23,25,28,.6);display:flex;align-items:center;justify-content:center;padding:16px}" +
      ".cqai-box{background:#fff;color:#17191C;border-radius:22px;padding:22px 22px 18px;max-width:480px;width:100%;max-height:92vh;overflow:auto;font:16px/1.5 'DM Sans',system-ui,sans-serif}" +
      ".cqai-box h2{font:800 26px/1.1 'Bricolage Grotesque','DM Sans',sans-serif;letter-spacing:-.02em;margin:0 0 8px;color:#17191C}" +
      ".cqai-box p{margin:0 0 14px}.cqai-box .small{font-size:14px;color:#5F5670}" +
      ".cqai-opt{display:flex;gap:12px;align-items:flex-start;border:2px solid #E8E0F5;border-radius:14px;padding:10px 14px;margin:0 0 8px;cursor:pointer;font-weight:400}" +
      ".cqai-opt:has(input:checked){border-color:#5B21B6;background:#F8F4FF}" +
      ".cqai-opt input{margin-top:4px;width:20px;height:20px;accent-color:#5B21B6;flex:none}" +
      ".cqai-opt b{display:block;font-size:17px}.cqai-opt span{font-size:14.5px;color:#463F55}" +
      ".cqai-now{display:inline-block;font-size:12px;font-weight:700;background:#17191C;color:#fff;border-radius:999px;padding:2px 8px;margin-left:6px;vertical-align:2px}" +
      ".cqai-skip{display:flex;gap:10px;align-items:flex-start;margin:14px 0 16px;font-size:15px}.cqai-skip input{width:20px;height:20px;accent-color:#5B21B6;flex:none;margin-top:1px}" +
      ".cqai-go{display:block;width:100%;background:#17191C;color:#fff;border:0;border-radius:999px;padding:15px 20px;font:700 17px/1.2 'DM Sans',system-ui,sans-serif;cursor:pointer}" +
      ".cqai-box a,.cqai-panel a{color:#5B21B6;font-weight:700}" +
      ".cqai-go{position:sticky;bottom:0;box-shadow:0 -10px 12px 4px #fff}" +
      ".cqai-panel{position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:99980;width:min(420px,calc(100vw - 28px));height:min(620px,calc(100vh - 28px));background:#fff;color:#17191C;border-radius:20px;box-shadow:0 12px 40px rgba(23,25,28,.35);display:flex;flex-direction:column;overflow:hidden;font:16px/1.5 'DM Sans',system-ui,sans-serif}" +
      "body.cq-standalone .cqai-panel{bottom:calc(84px + env(safe-area-inset-bottom));height:min(620px,calc(100vh - 110px))}" +
      ".cqai-top{display:flex;align-items:center;gap:10px;background:#17191C;color:#fff;padding:12px 14px}" +
      ".cqai-top h2{font:800 20px/1 'Bricolage Grotesque','DM Sans',sans-serif;margin:0;flex:1;color:#fff}" +
      ".cqai-top button{background:none;border:0;color:#fff;font-size:26px;line-height:1;cursor:pointer;padding:2px 6px}" +
      ".cqai-log{flex:1;overflow:auto;padding:14px}" +
      ".cqai-msg{margin:0 0 10px;padding:10px 13px;border-radius:14px;white-space:pre-wrap;max-width:88%}" +
      ".cqai-msg.them{background:#F6F1FF}.cqai-msg.you{background:#17191C;color:#fff;margin-left:auto}" +
      ".cqai-msg.err{background:#FFF4E5;border:1px solid #F5C27A}" +
      ".cqai-sugs{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}.cqai-sugs button{background:#fff;border:1.5px solid #DDCCFA;border-radius:999px;padding:6px 11px;font:14px/1.3 'DM Sans',system-ui,sans-serif;color:#17191C;cursor:pointer;text-align:left}" +
      ".cqai-form{border-top:1px solid #E8E0F5;padding:10px 12px}.cqai-form .row{display:flex;gap:8px;align-items:flex-end}" +
      ".cqai-form textarea{flex:1;min-height:46px;max-height:120px;resize:vertical;border:1.5px solid #DCD0EE;border-radius:12px;padding:10px;font:16px/1.4 'DM Sans',system-ui,sans-serif;color:#17191C;background:#fff}" +
      ".cqai-form .send{background:#5B21B6;color:#fff;border:0;border-radius:999px;padding:13px 20px;font:700 16px/1 'DM Sans',system-ui,sans-serif;cursor:pointer}" +
      ".cqai-note{font-size:12.5px;color:#5F5670;margin:8px 2px 0}" +
      ".cqai-guide details{border-bottom:1px solid #E8E0F5;padding:8px 0}.cqai-guide summary{cursor:pointer;font-weight:700}.cqai-guide h3{font:800 15px/1.2 'DM Sans',sans-serif;text-transform:uppercase;letter-spacing:.04em;color:#5B21B6;margin:16px 0 4px}" +
      ".cqai-guide p{margin:6px 0 4px}" +
      ".cqai-off{background:#F6F1FF;border-radius:14px;padding:12px 14px;margin:0 0 6px}" +
      ".cqai-link{background:none;border:0;padding:0;color:#5B21B6;font:700 15px/1.4 'DM Sans',system-ui,sans-serif;text-decoration:underline;cursor:pointer}" +
      "@media (max-width:560px){.cqai-panel{right:0;left:0;bottom:0;width:100%;height:85vh;border-radius:20px 20px 0 0}body.cq-standalone .cqai-panel{bottom:0;height:85vh}}" +
      // The tool pages style labels, headings and sections heavily; keep ours as designed.
      ".cqai-box *,.cqai-panel *,.cqai-dock *{text-transform:none!important;letter-spacing:normal!important;box-sizing:border-box}" +
      ".cqai-box,.cqai-box p,.cqai-box label,.cqai-box label span,.cqai-box label b,.cqai-box legend,.cqai-panel p,.cqai-panel summary{color:#17191C!important}" +
      ".cqai-opt span,.cqai-box .small{color:#5F5670!important}" +
      ".cqai-box h2{color:#17191C!important}.cqai-now{color:#fff!important;letter-spacing:.02em!important}" +
      ".cqai-panel{padding:0!important;margin:0!important;border:0!important;background:#fff!important}" +
      "body .cqai-panel .cqai-top h2#cqai-ph{color:#fff!important;background:none!important}.cqai-log,body .cqai-panel form.cqai-form{background:#fff!important}" +
      "body .cqai-box label .cqai-now{color:#fff!important}" +
      "body .cqai-box label.cqai-opt,body .cqai-box label.cqai-skip{display:flex!important;flex-direction:row!important;align-items:flex-start!important;gap:12px!important;margin-top:0!important}body .cqai-box label.cqai-opt>div{display:block!important}" +
      "body .cqai-box input[type=radio],body .cqai-box input[type=checkbox]{width:20px!important;height:20px!important;min-height:0!important;margin:3px 0 0!important;padding:0!important;flex:none!important;display:inline-block!important}" +
      ".cqai-panel .cqai-msg.you{color:#fff!important}.cqai-guide h3{color:#5B21B6!important}" +
      ".cqai-form .row{flex-wrap:wrap}.cqai-form textarea{flex:1 1 100%!important;width:100%!important}" +
      ".cqai-form .row>:not(textarea){flex:0 0 auto}.cqai-form .send{margin-left:auto}" +
      // One look in every app, whatever colours the page itself uses (Neil, 25 Dec 2026).
      "body .cqai-panel form.cqai-form textarea{border:1.5px solid #DCD0EE!important;box-shadow:none!important}" +
      "body .cqai-panel form.cqai-form textarea:focus{outline:3px solid #5B21B6!important;outline-offset:1px!important;border-color:#5B21B6!important}" +
      "body .cqai-panel .cqai-form .send{background:#5B21B6!important;color:#fff!important}body .cqai-panel a,body .cqai-panel .cqai-link{color:#5B21B6!important;text-decoration:underline!important}" +
      "@media print{.cqai-dock,.cqai-panel,.cqai-back{display:none!important}}";
    d.head.appendChild(s);
  }

  // ---- the dock: Ask the assistant, and the AI button on tools that use AI --------
  function buildDock() {
    css();
    dock = d.createElement("div"); dock.className = "cqai-dock";
    if (TOOL) {
      chip = d.createElement("button"); chip.type = "button"; chip.className = "cqai-chip";
      chip.addEventListener("click", function () { card(true); });
      dock.appendChild(chip);
    }
    var ask = d.createElement("button"); ask.type = "button"; ask.className = "cqai-ask";
    ask.setAttribute("aria-haspopup", "dialog");
    ask.innerHTML = '' + MARK + 'Ask the assistant';
    ask.addEventListener("click", openPanel);
    dock.appendChild(ask);
    d.body.appendChild(dock);
    paintChip();
  }
  function paintChip() { if (chip) { chip.innerHTML = "AI: <b>" + esc(NAMES[st.level]) + "</b>"; chip.setAttribute("aria-label", "Your AI setting is " + NAMES[st.level] + ". Change it"); } }

  // ---- saving the choice -----------------------------------------------------
  function saveLevel(level) {
    if (level === st.level) return Promise.resolve(true);
    if (st.signedIn) {
      return post("/api/account/ai-level", { level: level }).then(function (j) { if (!j.ok) throw new Error(j.error || "We couldn't save that just now."); st.level = level; return true; });
    }
    // Shared by cv. and prep.the-common-people.com, so one choice covers every tool.
    var dom = /(^|\.)the-common-people\.com$/.test(location.hostname) ? "; domain=.the-common-people.com" : "";
    d.cookie = "cq_ai=" + level + "; path=/; max-age=31536000; SameSite=Lax" + dom + (location.protocol === "https:" ? "; Secure" : "");
    st.level = level; return Promise.resolve(true);
  }
  function saveSkip(off) {
    if (off === st.cardOff) return Promise.resolve();
    st.cardOff = off; ls("cqAiCardOff", off ? "1" : null);
    return st.signedIn ? post("/api/account/ai-card", { off: off }).catch(function () {}) : Promise.resolve();
  }

  // ---- the card --------------------------------------------------------------
  function card(fromChip) {
    css();
    var was = d.activeElement, chosen = st.level;
    var back = d.createElement("div"); back.className = "cqai-back";
    back.setAttribute("role", "dialog"); back.setAttribute("aria-modal", "true"); back.setAttribute("aria-labelledby", "cqai-h");
    var opts = LEVELS.map(function (l) {
      return '<label class="cqai-opt"><input type="radio" name="cqai-level" value="' + l[0] + '"' + (l[0] === st.level ? " checked" : "") + '><div><b>' + l[1] +
        (l[0] === st.level ? '<span class="cqai-now">Your setting now</span>' : "") + "</b><span>" + l[2] + "</span></div></label>";
    }).join("");
    back.innerHTML = '<div class="cqai-box">' +
      '<h2 id="cqai-h">How much AI would you like?</h2>' +
      "<p>We use AI, but only as much as you want" + (TOOL && !fromChip ? ". Pick before you start " + esc(TOOL) : "") + ". Your choice applies to every free tool.</p>" +
      '<fieldset style="border:0;padding:0;margin:0"><legend class="small" style="padding:0;margin:0 0 8px">Choose one</legend>' + opts + "</fieldset>" +
      '<p class="small">Whichever you choose, nothing AI writes leaves here until you\'ve checked it. <a href="' + PROMISE + '" target="_blank" rel="noopener">Read our AI promise</a></p>' +
      (st.signedIn ? "" : '<p class="small">You\'re not signed in, so we\'ll remember this on this device only.</p>') +
      '<label class="cqai-skip"><input type="checkbox" id="cqai-skip"' + (st.cardOff ? " checked" : "") + "><span>Don't ask me again when I open a tool. You can still change it with the AI button.</span></label>" +
      '<p class="small cqai-err" role="alert" hidden></p>' +
      '<button type="button" class="cqai-go"></button></div>';
    var go = back.querySelector(".cqai-go"), err = back.querySelector(".cqai-err");
    function label() { go.textContent = (chosen === st.level ? "Carry on with " : "Switch to ") + NAMES[chosen]; }
    label();
    Array.prototype.forEach.call(back.querySelectorAll('input[name="cqai-level"]'), function (r) { r.addEventListener("change", function () { chosen = r.value; label(); }); });
    function shut() { back.remove(); d.removeEventListener("keydown", key, true); if (was && was.focus) was.focus(); }
    function key(e) {
      if (e.key === "Escape") { e.preventDefault(); shut(); return; }
      if (e.key !== "Tab") return;
      var f = back.querySelectorAll("input,button,a"), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    go.addEventListener("click", function () {
      var changed = chosen !== st.level;
      go.disabled = true; err.hidden = true;
      Promise.all([saveLevel(chosen), saveSkip(back.querySelector("#cqai-skip").checked)]).then(function () {
        paintChip(); shut();
        // The tool may already have read the old setting, so start it afresh.
        if (changed && TOOL) location.reload();
        else if (changed && panel) { panel.remove(); panel = null; openPanel(); }
      }).catch(function (e) { go.disabled = false; err.textContent = e.message; err.hidden = false; });
    });
    d.addEventListener("keydown", key, true);
    d.body.appendChild(back);
    (back.querySelector('input[name="cqai-level"]:checked') || go).focus();
  }

  // The welcome card (account/welcome.js) goes first, then this one.
  function whenClear(fn) {
    var tries = 0;
    (function wait() { if (d.querySelector(".cqw-wrap, .cqa-back") && tries++ < 600) return setTimeout(wait, 500); fn(); })();
  }
  function maybeCard() {
    if (!TOOL || st.cardOff) return;
    var key = "cqAiAsked:" + location.pathname;
    if (ss(key)) return;
    whenClear(function () { ss(key, "1"); card(false); });
  }

  // ---- Ask the assistant -------------------------------------------------------------
  function loadGuide() {
    if (guide) return Promise.resolve(guide);
    return fetch("/api/ask-comquat/guide").then(function (r) { return r.json(); }).then(function (j) { guide = j.guide || []; return guide; });
  }
  function guideHtml(list) {
    var html = "", topic = "";
    list.forEach(function (g) {
      if (g.topic !== topic) { topic = g.topic; html += "<h3>" + esc(topic) + "</h3>"; }
      html += "<details><summary>" + esc(g.q) + "</summary><p>" + esc(g.a) + "</p></details>";
    });
    return '<div class="cqai-guide">' + html + "</div>";
  }
  function openPanel() {
    css();
    if (panel) { panel.hidden = false; var t = panel.querySelector("textarea"); (t || panel.querySelector(".cqai-top button")).focus(); return; }
    panel = d.createElement("section"); panel.className = "cqai-panel";
    panel.setAttribute("role", "dialog"); panel.setAttribute("aria-labelledby", "cqai-ph");
    var off = st.level === "off";
    panel.innerHTML = '<div class="cqai-top">' + MARK + '<h2 id="cqai-ph">Ask the assistant</h2><button type="button" aria-label="Close Ask the assistant">×</button></div>' +
      '<div class="cqai-log" aria-live="polite"></div>' +
      (off ? "" : '<form class="cqai-form"><div class="row"><label for="cqai-q" class="sr-only" style="position:absolute;left:-9999px">Your question</label>' +
        '<textarea id="cqai-q" rows="2" maxlength="500" placeholder="Ask how to use any free tool"></textarea><button class="send" type="submit">Ask</button></div>' +
        '<p class="cqai-note">Answers are written by AI, using our help guide. AI can make mistakes, so please check. A real person is always at <a href="mailto:' + HELP + '">' + HELP + "</a></p></form>");
    var log = panel.querySelector(".cqai-log");
    panel.querySelector(".cqai-top button").addEventListener("click", function () { panel.hidden = true; });
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape") panel.hidden = true; });
    d.body.appendChild(panel);

    function say(cls, text) { var p = d.createElement("p"); p.className = "cqai-msg " + cls; p.textContent = text; log.appendChild(p); log.scrollTop = log.scrollHeight; return p; }
    function showGuide(intro) {
      var box = d.createElement("div");
      box.innerHTML = (intro || "") + "<p>Loading the answers…</p>";
      log.appendChild(box);
      loadGuide().then(function (g) { box.innerHTML = (intro || "") + guideHtml(g) + '<p class="cqai-note">Still stuck? Email <a href="mailto:' + HELP + '">' + HELP + "</a> and a real person will reply.</p>"; wire(box); })
        .catch(function () { box.innerHTML = (intro || "") + '<p>Email <a href="mailto:' + HELP + '">' + HELP + "</a> and a real person will reply.</p>"; wire(box); });
    }
    function wire(box) { var b = box.querySelector("[data-cqai-card]"); if (b) b.addEventListener("click", function () { card(true); }); }

    if (off) {
      showGuide('<div class="cqai-off"><p style="margin:0 0 6px"><b>Your AI setting is Off</b>, so the assistant isn\'t using AI. Here are our written answers instead.</p>' +
        '<button type="button" class="cqai-link" data-cqai-card>Change my AI setting</button></div>');
      panel.querySelector(".cqai-top button").focus();
      return;
    }
    say("them", "Hi! I can help you find your way around the tools: what each one does, where things are and what to press. What do you need?");
    var sugs = d.createElement("div"); sugs.className = "cqai-sugs";
    ["How do I rewrite my CV for a job?", "How do I change my AI setting?", "Where are my downloads?", "Can I stop and come back?"].forEach(function (s) {
      var b = d.createElement("button"); b.type = "button"; b.textContent = s; b.addEventListener("click", function () { ask(s); }); sugs.appendChild(b);
    });
    log.appendChild(sugs);
    var all = d.createElement("p"); all.innerHTML = '<button type="button" class="cqai-link">Or read all the written answers</button>';
    all.querySelector("button").addEventListener("click", function () { all.remove(); showGuide(""); });
    log.appendChild(all);

    var form = panel.querySelector("form"), ta = panel.querySelector("textarea"), btn = form.querySelector(".send"), busy = false;
    function ask(q) {
      q = String(q || "").trim(); if (!q || busy) return;
      busy = true; btn.disabled = true; if (sugs.parentNode) sugs.remove();
      say("you", q); ta.value = "";
      var wait = say("them", "Thinking…");
      post("/api/ask-comquat", { question: q, history: history.slice(-6), page: PAGE }).then(function (j) {
        wait.remove();
        if (j.ok) { say("them", j.reply); history.push({ who: "you", text: q }, { who: "comquat", text: j.reply }); return; }
        say("them err", j.error || "Sorry, I couldn't answer just now.");
        if (j.__status === 403 || j.__status === 503 || j.__status === 429) showGuide("");
      }).catch(function () { wait.remove(); say("them err", "Sorry, I couldn't reach the server just now. Check your connection and try again."); })
        .then(function () { busy = false; btn.disabled = false; ta.focus(); });
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); ask(ta.value); });
    ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(ta.value); } });
    ta.focus();
  }
  window.comquatAsk = openPanel;
  window.comquatAiCard = function () { card(true); };

  // ---- start -------------------------------------------------------------------
  function start() {
    st.level = cookieLevel() || "essentials";
    st.cardOff = ls("cqAiCardOff") === "1";
    fetch("/api/account/me", { credentials: "same-origin", cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && j.signedIn) { st.signedIn = true; st.level = NAMES[j.aiLevel] ? j.aiLevel : "essentials"; st.cardOff = !!j.aiCardOff; }
      })
      .catch(function () {})
      .then(function () { st.ready = true; buildDock(); maybeCard(); });
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", start); else start();
})();
