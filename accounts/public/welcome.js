/*
 * Comquat welcome card
 * ---------------------
 * Shows a greeting and one of 100 original lines each time someone signs in
 * or reopens a Comquat app. Lines play in a shuffled order and none repeats
 * until all 100 have been seen. Then a fresh shuffle starts (and the first
 * line of the new round is never the last line of the old one).
 *
 * Use:
 *   <script src="comquat-welcome.js"></script>
 *   ComquatWelcome.show({ name: 'Neil', userId: user.id, accent: '#4b1d6b' });
 *   // straight after sign-in, force it so it always shows:
 *   ComquatWelcome.show({ name, userId, accent, force: true });
 *
 * By default it shows once per browser session, so reopening the app gives
 * the next line, but moving between pages does not.
 *
 * Storage: by default the "bag" (the shuffled order and how far through it the
 * person is) lives in localStorage, keyed to the user. To share one run of 100
 * across every Comquat app and device, pass an account-level store, e.g. Supabase:
 *
 *   storage: {
 *     get: async (k) => (await sb.from('profiles').select('welcome_bag').eq('id', uid).single()).data?.welcome_bag,
 *     set: async (k, v) => sb.from('profiles').update({ welcome_bag: v }).eq('id', uid)
 *   }
 */
(function (global) {
  'use strict';

  var LINES = [
    "Nobody remembers the perfect CV. They remember the person who turned up and meant it.",
    "The kettle's on somewhere for you. Go and find the people who'd put it on.",
    "A small step taken today is worth more than a big plan that stays in the drawer.",
    "Every expert you've ever met once stood where you're standing, quietly hoping they'd find the way.",
    "Kindness costs nothing at the start of a call and pays back for years.",
    "The door you knock on today might be the one that opens next spring.",
    "Talent turns up in all sorts of coats. Look past the coat.",
    "You don't need to have it all worked out. You need to work out the next bit.",
    "A good question asked well beats a clever answer nobody needed.",
    "Rest is part of the work. Even fields lie fallow for a season.",
    "The best teams are built one honest conversation at a time.",
    "If it scares you a little and excites you a lot, it's probably worth a go.",
    "Your story isn't a gap. It's the bit that made you who you are.",
    "Say thank you like you mean it. People carry it home with them.",
    "Slow down enough to hear what someone isn't saying.",
    "A reply, even a no, is a small act of respect.",
    "Grow your own. The best people are often already in the building, waiting to be asked.",
    "Every busy kitchen runs on the same secret: everyone looks out for everyone.",
    "Doubt is loud. Keep working quietly anyway.",
    "The world needs your sort of different.",
    "Nobody's too old to start, and nobody's too young to be taken seriously.",
    "Fifty applications is noise. Two good ones is a conversation.",
    "Tell the truth on the page. It's far easier to live up to.",
    "Today you'll be someone's reason to keep going. Probably without knowing it.",
    "A plan on paper is a promise to yourself. Keep it where you can see it.",
    "Weather passes. So does a bad week.",
    "Somewhere a sixteen-year-old is waiting for someone to believe in them. It could be you.",
    "Skills can be taught. Care has to be chosen.",
    "When in doubt, pick up the phone.",
    "Courage is often just doing the dull thing again tomorrow.",
    "A job advert is an invitation. Write it like you'd want to be invited.",
    "The quiet ones are often taking notes on how to run the place one day.",
    "Every mistake comes with a lesson attached. Don't leave without it.",
    "Light travels a long way from a small window.",
    "Your worth was never up for interview.",
    "You're allowed to outgrow an old version of yourself.",
    "Real confidence sounds a lot like \"I don't know yet, but I'll find out.\"",
    "Somebody took a chance on you once. Pass it on.",
    "Good work is just care with a deadline.",
    "The rope you throw today may pull someone further than you'll ever see.",
    "Ask for help early. It's cheaper than pride.",
    "A morning spent listening is never a morning wasted.",
    "Busy isn't the same as useful. Pick the one thing that matters.",
    "Each no is a door you don't have to wonder about any more.",
    "The skills gap closes one young person at a time.",
    "Second chances are where most good stories really begin.",
    "Be clear, be kind, be on time. Most of the rest follows.",
    "The tallest oak in the wood was once a stubborn little acorn.",
    "People forget the slides. They remember how you made the room feel.",
    "Look up from the screen once today and really see someone.",
    "You can't rush roots. Give things time to take.",
    "Your best reference is how you treated people when nobody was keeping score.",
    "Ordinary days, done well, add up to an extraordinary year.",
    "Don't shrink to fit a job description. Find the job that fits you.",
    "Hope gets you out of bed. A plan gets you out of the door. You'll want both.",
    "A handwritten note still beats a hundred emails.",
    "Your accent, your age, your route here: all of it counts.",
    "Honest and a bit rough beats polished and pretend.",
    "Some days the win is simply showing up. Today counts.",
    "Make the call you've been putting off. It's never as bad as the waiting.",
    "A good leader clears the road and lets people drive.",
    "Curiosity keeps you young in every job you'll ever have.",
    "When you're stuck, change the question, not the person.",
    "Treat every candidate like they might be your neighbour. They might be.",
    "A thank-you email takes a minute and stays with someone all week.",
    "The tide comes back in. It always does.",
    "Your first job doesn't define you. It introduces you.",
    "Let people see the real work before you ask them to say yes to it.",
    "Be patient with yourself. You're learning something nobody taught you.",
    "Pride in small tasks is how big careers get built.",
    "Leave every room a little warmer than you found it.",
    "Most of the job is in the listening. The rest is follow-through.",
    "You're not behind. You're on your own clock.",
    "A clear no is kinder than a long silence.",
    "Bring your whole self. The bits you hide are often the bits that help.",
    "The answer to the skills gap might be sitting in a sixth form classroom right now.",
    "Small promises kept build more trust than big promises made.",
    "If you've been knocked back, you've been in the game. Get back in.",
    "Seeds don't argue with the weather. They wait for their moment.",
    "Ask someone how they got here. Everyone has a story worth hearing.",
    "A clear head often starts with a clear desk and a cup of tea.",
    "There's no such thing as unskilled. Only untrained, and that's fixable.",
    "Tomorrow's leaders are washing up somewhere tonight. Notice them.",
    "Make it easy for good people to say yes.",
    "You don't have to be loud to be heard. You have to be clear.",
    "Talk to people like people, not like profiles.",
    "A setback is just a long run-up.",
    "Nobody's finished learning. Not the boss, not the apprentice, not you.",
    "The right fit feels less like a match and more like coming home.",
    "Every great team started with one person saying \"come on, let's have a go.\"",
    "Remember why you started. It's good company on the heavy days.",
    "Honesty on a Monday saves a mess on a Friday.",
    "You're more than the job title on your badge.",
    "Be generous with credit and careful with blame.",
    "Open a window. Fresh air fixes more than you'd think.",
    "Somebody out there needs exactly what you know. Go and find them.",
    "Help someone today without being asked. It's catching.",
    "Look how far you've come since this time last year. Give yourself that.",
    "A good day's work, a good night's sleep, and go again.",
    "Come on. You've got this. That's what we're here for."
  ];

  var LABELS = ['Thought for the moment', 'A bit of wisdom', 'Pocket truth'];
  var BAG_VERSION = 1;

  function shuffled(n, avoidFirst) {
    var a = [], i, j, t;
    for (i = 0; i < n; i++) a.push(i);
    for (i = n - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    if (avoidFirst != null && n > 1 && a[0] === avoidFirst) {
      j = 1 + Math.floor(Math.random() * (n - 1));
      t = a[0]; a[0] = a[j]; a[j] = t;
    }
    return a;
  }

  var localStore = {
    get: function (k) {
      try { return JSON.parse(global.localStorage.getItem(k)); } catch (e) { return null; }
    },
    set: function (k, v) {
      try { global.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode etc. */ }
    }
  };

  function freshBag(round, avoidFirst) {
    return { v: BAG_VERSION, order: shuffled(LINES.length, avoidFirst), pos: 0, round: round };
  }

  function nextLine(opts) {
    opts = opts || {};
    var store = opts.storage || localStore;
    var key = 'cq_welcome_bag_' + (opts.userId || 'guest');
    return Promise.resolve(store.get(key)).then(function (bag) {
      var ok = bag && bag.v === BAG_VERSION && Array.isArray(bag.order) &&
               bag.order.length === LINES.length && typeof bag.pos === 'number';
      if (!ok) bag = freshBag(1, null);
      if (bag.pos >= bag.order.length) {
        bag = freshBag((bag.round || 1) + 1, bag.order[bag.order.length - 1]);
      }
      var idx = bag.order[bag.pos];
      bag.pos += 1;
      return Promise.resolve(store.set(key, bag)).then(function () {
        return {
          index: idx,
          text: LINES[idx],
          label: LABELS[idx % LABELS.length],
          played: bag.pos,
          total: LINES.length,
          round: bag.round
        };
      });
    });
  }

  function greeting(name, now) {
    var h = (now || new Date()).getHours();
    var n = name ? ', ' + name : '';
    var hello =
      h < 5  ? 'Burning the midnight oil' + n + '?' :
      h < 12 ? 'Good morning' + n :
      h < 17 ? 'Good afternoon' + n :
      h < 22 ? 'Good evening' + n :
               'Working late' + n + '?';
    var subs = ['Welcome back.', 'Good to see you.', 'Nice to have you here.', 'Glad you dropped in.'];
    return { hello: hello, sub: subs[Math.floor(Math.random() * subs.length)] };
  }

  var CSS =
    '.cqw-wrap{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:20px;' +
      'background:rgba(10,10,14,.55);animation:cqw-fade .35s ease both}' +
    '.cqw-card{width:min(520px,100%);background:#fff;color:#16161d;border-radius:18px;overflow:hidden;' +
      'box-shadow:0 24px 60px rgba(0,0,0,.35);animation:cqw-rise .45s cubic-bezier(.2,.8,.2,1) both;' +
      'font-family:inherit}' +
    '.cqw-top{background:var(--cqw-accent,#4b1d6b);color:#fff;padding:22px 26px 18px}' +
    '.cqw-hello{margin:0;font-size:24px;line-height:1.2;font-weight:700}' +
    '.cqw-sub{margin:4px 0 0;font-size:15px;opacity:.85}' +
    '.cqw-body{padding:24px 26px 22px}' +
    '.cqw-label{margin:0 0 10px;font-size:13px;font-weight:600;color:var(--cqw-accent,#4b1d6b)}' +
    '.cqw-line{margin:0;font-family:Georgia,"Times New Roman",serif;font-size:21px;line-height:1.45}' +
    '.cqw-foot{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:22px}' +
    '.cqw-count{font-size:13px;color:#6b6b78}' +
    '.cqw-btn{min-height:44px;padding:0 22px;border:0;border-radius:999px;cursor:pointer;font:inherit;' +
      'font-size:16px;font-weight:600;background:var(--cqw-accent,#4b1d6b);color:#fff}' +
    '.cqw-btn:focus-visible{outline:3px solid #16161d;outline-offset:3px}' +
    '@media (prefers-color-scheme:dark){.cqw-card{background:#1c1c24;color:#f2f2f5}.cqw-count{color:#a3a3b0}' +
      '.cqw-label{color:#fff;opacity:.8}.cqw-btn:focus-visible{outline-color:#fff}}' +
    '@keyframes cqw-fade{from{opacity:0}}@keyframes cqw-rise{from{opacity:0;transform:translateY(16px)}}' +
    '@media (prefers-reduced-motion:reduce){.cqw-wrap,.cqw-card{animation:none}}';

  function injectCss() {
    if (document.getElementById('cqw-css')) return;
    var s = document.createElement('style');
    s.id = 'cqw-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function render(item, opts) {
    injectCss();
    var old = document.querySelector('.cqw-wrap');
    if (old) old.remove();
    var g = greeting(opts.name, opts.now);
    var prevFocus = document.activeElement;

    var wrap = document.createElement('div');
    wrap.className = 'cqw-wrap';
    wrap.innerHTML =
      '<div class="cqw-card" role="dialog" aria-modal="true" aria-labelledby="cqw-hello" aria-describedby="cqw-line">' +
        '<div class="cqw-top"><h2 class="cqw-hello" id="cqw-hello"></h2><p class="cqw-sub"></p></div>' +
        '<div class="cqw-body"><p class="cqw-label"></p><p class="cqw-line" id="cqw-line"></p>' +
          '<div class="cqw-foot"><span class="cqw-count"></span>' +
          '<button type="button" class="cqw-btn">Let’s go</button></div></div></div>';
    if (opts.accent) wrap.style.setProperty('--cqw-accent', opts.accent);
    wrap.querySelector('.cqw-hello').textContent = g.hello;
    wrap.querySelector('.cqw-sub').textContent = g.sub;
    wrap.querySelector('.cqw-label').textContent = item.label;
    wrap.querySelector('.cqw-line').textContent = item.text;
    wrap.querySelector('.cqw-count').textContent = opts.showCount === false ? '' : item.played + ' of ' + item.total;

    function close() {
      wrap.remove();
      document.removeEventListener('keydown', onKey);
      if (prevFocus && prevFocus.focus) prevFocus.focus();
      if (typeof opts.onClose === 'function') opts.onClose(item);
    }
    function onKey(e) { if (e.key === 'Escape' || e.key === 'Enter') close(); }

    wrap.querySelector('.cqw-btn').addEventListener('click', close);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    wrap.querySelector('.cqw-btn').focus();
  }

  function show(opts) {
    opts = opts || {};
    var seenKey = 'cq_welcome_seen_' + (opts.userId || 'guest');
    if (!opts.force) {
      try { if (global.sessionStorage.getItem(seenKey)) return Promise.resolve(null); } catch (e) {}
    }
    return nextLine(opts).then(function (item) {
      try { global.sessionStorage.setItem(seenKey, '1'); } catch (e) {}
      render(item, opts);
      return item;
    });
  }

  function reset(opts) {
    opts = opts || {};
    var store = opts.storage || localStore;
    return Promise.resolve(store.set('cq_welcome_bag_' + (opts.userId || 'guest'), null));
  }

  global.ComquatWelcome = { show: show, next: nextLine, reset: reset, greeting: greeting, lines: LINES.slice(), labels: LABELS.slice() };
})(window);

// ---------------------------------------------------------------------------
// Start-up for the job seeker apps (CV Rewrite, Interview Prep, CV Builder,
// Beyond the Obvious, My account). Each page sets its own colour with
// data-accent on the script tag. Signed-out visitors see nothing, and signing
// out clears the "already seen" mark so the next sign-in gets a fresh card.
(function () {
  "use strict";
  var W = window.ComquatWelcome;
  var tag = document.currentScript;
  if (!W || !window.fetch) return;
  var accent = (tag && tag.getAttribute("data-accent")) || "#B44E00";
  function clearSeen() {
    try {
      for (var i = sessionStorage.length - 1; i >= 0; i--) {
        var k = sessionStorage.key(i);
        if (k && k.indexOf("cq_welcome_seen_") === 0) sessionStorage.removeItem(k);
      }
    } catch (e) {}
  }
  var store = {
    get: function () {
      return fetch("/api/account/welcome", { credentials: "same-origin", cache: "no-store" })
        .then(function (r) { if (!r.ok) throw new Error("welcome"); return r.json(); })
        .then(function (d) { return d.bag; });
    },
    set: function (k, bag) {
      return fetch("/api/account/welcome", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bag: bag })
      });
    }
  };
  fetch("/api/account/me", { credentials: "same-origin", cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!j || !j.signedIn) { clearSeen(); return; }
      return W.show({ name: String(j.name || "").split(" ")[0], userId: "me", accent: accent, storage: store });
    })
    .catch(function () { /* never stand in the way of the page */ });
})();
