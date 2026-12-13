/*
 * Comquat welcome card
 * ---------------------
 * Shows a greeting and one of 100 items (76 sourced quotes, 24 song picks) each time someone signs in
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

  // Each item: k "q" = a quote (t = the words, by = who said or wrote it, src = where),
  // k "s" = a song pick (t = song title, by = band, src = our own short note; never lyrics).
  var ITEMS = [ { "k": "q", "t": "We know what we are, but know not what we may be.", "by": "William Shakespeare", "src": "Hamlet, Act 4 Scene 5" }, { "k": "q", "t": "Our doubts are traitors, and make us lose the good we oft might win by fearing to attempt.", "by": "William Shakespeare", "src": "Measure for Measure, Act 1 Scene 4" }, { "k": "q", "t": "Some are born great, some achieve greatness, and some have greatness thrust upon 'em.", "by": "William Shakespeare", "src": "Twelfth Night, Act 2 Scene 5" }, { "k": "q", "t": "Though she be but little, she is fierce.", "by": "William Shakespeare", "src": "A Midsummer Night's Dream, Act 3 Scene 2" }, { "k": "q", "t": "This above all: to thine own self be true.", "by": "William Shakespeare", "src": "Hamlet, Act 1 Scene 3" }, { "k": "q", "t": "No man is an island, entire of itself.", "by": "John Donne", "src": "Devotions upon Emergent Occasions, Meditation 17 (1624)" }, { "k": "q", "t": "Hope is the thing with feathers that perches in the soul.", "by": "Emily Dickinson", "src": "Hope is the thing with feathers (written about 1861)" }, { "k": "q", "t": "I am not afraid of storms, for I am learning how to sail my ship.", "by": "Louisa May Alcott", "src": "Little Women (1868)" }, { "k": "q", "t": "Well done is better than well said.", "by": "Benjamin Franklin", "src": "Poor Richard's Almanack (1737)" }, { "k": "q", "t": "Lost time is never found again.", "by": "Benjamin Franklin", "src": "Poor Richard's Almanack (1748)" }, { "k": "q", "t": "If there is no struggle there is no progress.", "by": "Frederick Douglass", "src": "West India Emancipation speech, Canandaigua, New York (1857)" }, { "k": "q", "t": "I would unite with anybody to do right and with nobody to do wrong.", "by": "Frederick Douglass", "src": "The Anti-Slavery Movement, lecture in Rochester, New York (1855)" }, { "k": "q", "t": "Far and away the best prize that life offers is the chance to work hard at work worth doing.", "by": "Theodore Roosevelt", "src": "Labor Day speech, Syracuse, New York (1903)" }, { "k": "q", "t": "Fellowship is life, and lack of fellowship is death.", "by": "William Morris", "src": "A Dream of John Ball (1888)" }, { "k": "q", "t": "Have nothing in your houses that you do not know to be useful, or believe to be beautiful.", "by": "William Morris", "src": "The Beauty of Life, a lecture (1880)" }, { "k": "q", "t": "The best way out is always through.", "by": "Robert Frost", "src": "A Servant to Servants (1914)" }, { "k": "q", "t": "I am the master of my fate, I am the captain of my soul.", "by": "W. E. Henley", "src": "Invictus (1875)" }, { "k": "q", "t": "Ye are many, they are few.", "by": "Percy Bysshe Shelley", "src": "The Mask of Anarchy (1819)" }, { "k": "q", "t": "Things do not change; we change.", "by": "Henry David Thoreau", "src": "Walden (1854)" }, { "k": "q", "t": "Our life is frittered away by detail. Simplify, simplify.", "by": "Henry David Thoreau", "src": "Walden (1854)" }, { "k": "q", "t": "Nothing great was ever achieved without enthusiasm.", "by": "Ralph Waldo Emerson", "src": "Circles, an essay (1841)" }, { "k": "q", "t": "Trust thyself: every heart vibrates to that iron string.", "by": "Ralph Waldo Emerson", "src": "Self-Reliance, an essay (1841)" }, { "k": "q", "t": "The only way to have a friend is to be one.", "by": "Ralph Waldo Emerson", "src": "Friendship, an essay (1841)" }, { "k": "q", "t": "We are all in the gutter, but some of us are looking at the stars.", "by": "Oscar Wilde", "src": "Lady Windermere's Fan (1892)" }, { "k": "q", "t": "To live is the rarest thing in the world. Most people exist, that is all.", "by": "Oscar Wilde", "src": "The Soul of Man under Socialism (1891)" }, { "k": "q", "t": "Experience is the name every one gives to their mistakes.", "by": "Oscar Wilde", "src": "Lady Windermere's Fan (1892)" }, { "k": "q", "t": "No one is useless in this world who lightens the burden of it for any one else.", "by": "Charles Dickens", "src": "Our Mutual Friend (1865)" }, { "k": "q", "t": "My courage always rises at every attempt to intimidate me.", "by": "Jane Austen", "src": "Pride and Prejudice (1813)" }, { "k": "q", "t": "I am no bird; and no net ensnares me: I am a free human being with an independent will.", "by": "Charlotte Brontë", "src": "Jane Eyre (1847)" }, { "k": "q", "t": "What do we live for, if it is not to make life less difficult to each other?", "by": "George Eliot", "src": "Middlemarch (1872)" }, { "k": "q", "t": "I do not wish them to have power over men; but over themselves.", "by": "Mary Wollstonecraft", "src": "A Vindication of the Rights of Woman (1792)" }, { "k": "q", "t": "While we are postponing, life speeds by.", "by": "Seneca", "src": "Letters to Lucilius, Letter 1 (translated by Richard Gummere)" }, { "k": "q", "t": "As long as you live, keep learning how to live.", "by": "Seneca, quoting an old proverb", "src": "Letters to Lucilius, Letter 76 (translated by Richard Gummere)" }, { "k": "q", "t": "It is not because things are difficult that we do not dare; it is because we do not dare that they are difficult.", "by": "Seneca", "src": "Letters to Lucilius, Letter 104" }, { "k": "q", "t": "Very little is needed to make a happy life.", "by": "Marcus Aurelius", "src": "Meditations, Book 7" }, { "k": "q", "t": "First say to yourself what you would be; and then do what you have to do.", "by": "Epictetus", "src": "Discourses, Book 3" }, { "k": "q", "t": "No thing great is created suddenly, any more than a bunch of grapes or a fig.", "by": "Epictetus", "src": "Discourses, Book 1" }, { "k": "q", "t": "The journey of a thousand li commenced with a single step.", "by": "Lao Tzu", "src": "Tao Te Ching, chapter 64 (translated by James Legge)" }, { "k": "q", "t": "The best laid schemes o' mice an' men gang aft agley.", "by": "Robert Burns", "src": "To a Mouse (1785)" }, { "k": "q", "t": "A man's a man for a' that.", "by": "Robert Burns", "src": "A Man's a Man for A' That (1795)" }, { "k": "q", "t": "What is now proved was once only imagin'd.", "by": "William Blake", "src": "The Marriage of Heaven and Hell (about 1790)" }, { "k": "q", "t": "Nothing ever becomes real till it is experienced.", "by": "John Keats", "src": "letter to George and Georgiana Keats (1819)" }, { "k": "q", "t": "I am large, I contain multitudes.", "by": "Walt Whitman", "src": "Song of Myself" }, { "k": "q", "t": "Great works are performed not by strength but by perseverance.", "by": "Samuel Johnson", "src": "Rasselas (1759)" }, { "k": "q", "t": "The harder the conflict, the more glorious the triumph.", "by": "Thomas Paine", "src": "The American Crisis (1776)" }, { "k": "q", "t": "To strive, to seek, to find, and not to yield.", "by": "Alfred, Lord Tennyson", "src": "Ulysses (1842)" }, { "k": "q", "t": "To travel hopefully is a better thing than to arrive.", "by": "Robert Louis Stevenson", "src": "El Dorado, in Virginibus Puerisque (1881)" }, { "k": "q", "t": "If you can meet with Triumph and Disaster and treat those two impostors just the same.", "by": "Rudyard Kipling", "src": "If (1910)" }, { "k": "q", "t": "Success is to be measured not so much by the position that one has reached in life as by the obstacles which he has overcome.", "by": "Booker T. Washington", "src": "Up from Slavery (1901)" }, { "k": "q", "t": "Deeds, not words.", "by": "Emmeline Pankhurst's Women's Social and Political Union", "src": "the suffragettes' motto (from 1903)" }, { "k": "q", "t": "I attribute my success to this: I never gave or took an excuse.", "by": "Florence Nightingale", "src": "letter to Hilary Bonham Carter (1861)" }, { "k": "q", "t": "Courage is resistance to fear, mastery of fear, not absence of fear.", "by": "Mark Twain", "src": "Pudd'nhead Wilson (1894)" }, { "k": "q", "t": "Always do right. This will gratify some people and astonish the rest.", "by": "Mark Twain", "src": "note to the Young People's Society, Brooklyn (1901)" }, { "k": "q", "t": "Always bear in mind that your own resolution to succeed is more important than any other one thing.", "by": "Abraham Lincoln", "src": "letter to Isham Reavis (1855)" }, { "k": "q", "t": "Never give in, never give in, never, never, never.", "by": "Winston Churchill", "src": "speech at Harrow School (1941)" }, { "k": "q", "t": "Slow but steady wins the race.", "by": "Aesop", "src": "The Hare and the Tortoise (translated by George Townsend)" }, { "k": "q", "t": "The beginning is the most important part of any work.", "by": "Plato", "src": "The Republic, Book 2 (translated by Benjamin Jowett)" }, { "k": "q", "t": "The unexamined life is not worth living.", "by": "Socrates", "src": "in Plato's Apology (translated by Benjamin Jowett)" }, { "k": "q", "t": "They can because they think they can.", "by": "Virgil", "src": "The Aeneid, Book 5" }, { "k": "q", "t": "Dripping water hollows a stone.", "by": "Ovid", "src": "Letters from the Black Sea, Book 4" }, { "k": "q", "t": "The mind is its own place, and in itself can make a Heaven of Hell, a Hell of Heaven.", "by": "John Milton", "src": "Paradise Lost, Book 1 (1667)" }, { "k": "q", "t": "To err is human, to forgive divine.", "by": "Alexander Pope", "src": "An Essay on Criticism (1711)" }, { "k": "q", "t": "The Child is father of the Man.", "by": "William Wordsworth", "src": "My Heart Leaps Up (1802)" }, { "k": "q", "t": "Blessed is he who has found his work; let him ask no other blessedness.", "by": "Thomas Carlyle", "src": "Past and Present (1843)" }, { "k": "q", "t": "If I have seen further it is by standing on the shoulders of Giants.", "by": "Isaac Newton", "src": "letter to Robert Hooke (1675)" }, { "k": "q", "t": "Learning is not attained by chance, it must be sought for with ardor and attended to with diligence.", "by": "Abigail Adams", "src": "letter to her son John Quincy Adams (1780)" }, { "k": "q", "t": "Failure is impossible.", "by": "Susan B. Anthony", "src": "her last public speech (1906)" }, { "k": "q", "t": "Why, sometimes I've believed as many as six impossible things before breakfast.", "by": "Lewis Carroll", "src": "Through the Looking-Glass (1871)" }, { "k": "q", "t": "An adventure is only an inconvenience rightly considered.", "by": "G. K. Chesterton", "src": "On Running After One's Hat (1908)" }, { "k": "q", "t": "I like work: it fascinates me. I can sit and look at it for hours.", "by": "Jerome K. Jerome", "src": "Three Men in a Boat (1889)" }, { "k": "q", "t": "Work is love made visible.", "by": "Kahlil Gibran", "src": "The Prophet (1923)" }, { "k": "q", "t": "Tiny grass, your steps are small, but you possess the earth under your tread.", "by": "Rabindranath Tagore", "src": "Stray Birds (1916)" }, { "k": "q", "t": "No need to hurry. No need to sparkle. No need to be anybody but oneself.", "by": "Virginia Woolf", "src": "her diary, 2 January 1931" }, { "k": "q", "t": "If liberty means anything at all, it means the right to tell people what they do not want to hear.", "by": "George Orwell", "src": "The Freedom of the Press, written as a preface to Animal Farm (1945)" }, { "k": "q", "t": "You must do the thing you think you cannot do.", "by": "Eleanor Roosevelt", "src": "You Learn by Living (1960)" }, { "k": "q", "t": "The time is always right to do what's right.", "by": "Martin Luther King Jr.", "src": "speech at Oberlin College, Ohio (1964)" }, { "k": "s", "t": "Start!", "by": "The Jam", "src": "Press play before the first email of the day." }, { "k": "s", "t": "Town Called Malice", "by": "The Jam", "src": "Monday morning needs a bassline like this." }, { "k": "s", "t": "That's Entertainment", "by": "The Jam", "src": "Ordinary life, sung like it matters. Because it does." }, { "k": "s", "t": "Going Underground", "by": "The Jam", "src": "Turn it up on the way in." }, { "k": "s", "t": "Heaven Knows I'm Miserable Now", "by": "The Smiths", "src": "The job hunter's anthem. You're not on your own." }, { "k": "s", "t": "There Is a Light That Never Goes Out", "by": "The Smiths", "src": "One for the darker days." }, { "k": "s", "t": "Ask", "by": "The Smiths", "src": "Today's job: ask the question you've been sitting on." }, { "k": "s", "t": "Please, Please, Please, Let Me Get What I Want", "by": "The Smiths", "src": "Interview day? Put this on quietly, then go and get it." }, { "k": "s", "t": "Everything in Its Right Place", "by": "Radiohead", "src": "Clear desk, clear head." }, { "k": "s", "t": "No Surprises", "by": "Radiohead", "src": "Here's to a calm one." }, { "k": "s", "t": "Lucky", "by": "Radiohead", "src": "Some days you make your own luck." }, { "k": "s", "t": "High and Dry", "by": "Radiohead", "src": "Nobody gets left high and dry on our watch." }, { "k": "s", "t": "Friday I'm in Love", "by": "The Cure", "src": "Nearly there. Hold on." }, { "k": "s", "t": "Just Like Heaven", "by": "The Cure", "src": "For when a good day turns up out of nowhere." }, { "k": "s", "t": "In Between Days", "by": "The Cure", "src": "The in-between bits of a career count too." }, { "k": "s", "t": "Pictures of You", "by": "The Cure", "src": "Look back at how far you've come." }, { "k": "s", "t": "Danny Nedelko", "by": "IDLES", "src": "A love letter to the people who come here and make this country work." }, { "k": "s", "t": "Mr. Motivator", "by": "IDLES", "src": "Your pep talk for the day. Volume up." }, { "k": "s", "t": "Grounds", "by": "IDLES", "src": "Find your feet. Stand on them." }, { "k": "s", "t": "Never Fight a Man with a Perm", "by": "IDLES", "src": "Sound advice for any office." }, { "k": "s", "t": "Anarchy in the U.K.", "by": "Sex Pistols", "src": "The system's broken? Build a better one." }, { "k": "s", "t": "Pretty Vacant", "by": "Sex Pistols", "src": "For the first stare at the inbox. Then wake up and crack on." }, { "k": "s", "t": "Holidays in the Sun", "by": "Sex Pistols", "src": "Booked your leave yet? Go on." }, { "k": "s", "t": "Problems", "by": "Sex Pistols", "src": "Every problem is just a job nobody has started yet." } ];
  var LINES = ITEMS.map(function (x) { return x.t; });
  var LABELS = { q: 'Words to live by', s: 'Today\u2019s soundtrack' };
  var BAG_VERSION = 2;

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
          text: ITEMS[idx].t,
          by: ITEMS[idx].by,
          src: ITEMS[idx].src,
          kind: ITEMS[idx].k,
          label: LABELS[ITEMS[idx].k],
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
    '.cqw-song .cqw-line{font-size:26px;font-weight:700;line-height:1.2}' +
    '.cqw-by{margin:12px 0 0;font-size:15px;font-weight:700}' +
    '.cqw-src{margin:2px 0 0;font-size:14px;opacity:.75}' +
    '.cqw-song .cqw-src{opacity:1;font-size:15px}' +
    '.cqw-foot{display:flex;justify-content:flex-end;align-items:center;gap:12px;margin-top:22px}' +
    '.cqw-btn{min-height:44px;padding:0 22px;border:0;border-radius:999px;cursor:pointer;font:inherit;' +
      'font-size:16px;font-weight:600;background:var(--cqw-accent,#4b1d6b);color:#fff}' +
    '.cqw-btn:focus-visible{outline:3px solid #16161d;outline-offset:3px}' +
    '@media (prefers-color-scheme:dark){.cqw-card{background:#1c1c24;color:#f2f2f5}' +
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
        '<div class="cqw-body"><p class="cqw-label"></p><p class="cqw-line" id="cqw-line"></p><p class="cqw-by"></p><p class="cqw-src"></p>' +
          '<div class="cqw-foot">' +
          '<button type="button" class="cqw-btn">Let’s go</button></div></div></div>';
    if (opts.accent) wrap.style.setProperty('--cqw-accent', opts.accent);
    wrap.querySelector('.cqw-hello').textContent = g.hello;
    wrap.querySelector('.cqw-sub').textContent = g.sub;
    wrap.querySelector('.cqw-label').textContent = item.label;
    var song = item.kind === 's';
    if (song) wrap.querySelector('.cqw-card').className += ' cqw-song';
    wrap.querySelector('.cqw-line').textContent = song ? item.text : '\u201C' + item.text + '\u201D';
    wrap.querySelector('.cqw-by').textContent = item.by || '';
    wrap.querySelector('.cqw-src').textContent = item.src || '';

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

  global.ComquatWelcome = { show: show, next: nextLine, reset: reset, greeting: greeting, items: ITEMS.slice(), lines: LINES.slice(), labels: LABELS };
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
