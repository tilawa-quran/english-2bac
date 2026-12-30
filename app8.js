(function () {
  // head bootstrap: this build's page shell is a single <script> tag
  try {
    document.documentElement.setAttribute('lang', 'ar');
    document.documentElement.setAttribute('dir', 'rtl');
    document.title = 'English 2 Bac \u2014 \u062a\u0627\u0646\u064a\u0629 \u0628\u0643\u0627\u0644\u0648\u0631\u064a\u0627';
    if (!document.querySelector('meta[name=viewport]')) {
      var m = document.createElement('meta');
      m.name = 'viewport';
      m.content = 'width=device-width, initial-scale=1, viewport-fit=cover';
      document.head.appendChild(m);
    }
    if (!document.querySelector('link[href="app2.css"]')) {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = 'app2.css';
      document.head.appendChild(l);
    }
  } catch (e) {}
})();
(function () {
  // the page shell is a single <script> tag: make sure #app exists before app.js runs
  if (!document.getElementById('app')) {
    var d = document.createElement('div');
    d.id = 'app';
    (document.body || document.documentElement).appendChild(d);
  }
})();
(function () {
  var app = document.getElementById('app');
  var D = { meta: {}, units: [] };
  // split grammar topics: one clip per part, played in order (works with either data.js scheme)
  var GSPLIT = {"g-1-2-9.mp3":["g-1-2-9-1.mp3","g-1-2-9-2.mp3"],"g-2-2-0.mp3":["g-2-2-0-1.mp3","g-2-2-0-2.mp3"],"g-2-3-2.mp3":["g-2-3-2-1.mp3","g-2-3-2-2.mp3"],"g-3-4-0.mp3":["g-3-4-0-1.mp3","g-3-4-0-2.mp3"],"g-4-2-0.mp3":["g-4-2-0-1.mp3","g-4-2-0-2.mp3"],"g-5-1-1.mp3":["g-5-1-1-1.mp3","g-5-1-1-2.mp3"],"g-5-4-0.mp3":["g-5-4-0-1.mp3","g-5-4-0-2.mp3"]};
  var state = { tab: 'words', q: '' };
  // playback state: {kind:'word'|'lesson'|'gram', u, li, wi, gi, idx}
  var P = { kind: null, u: null, li: null, wi: null, gi: null, idx: 0, audio: null, timer: null };
  var IS_WEB = !window.GemTts;

  // ---------- theme ----------
  function getTheme() { try { return localStorage.getItem('theme') || 'light'; } catch (e) { return 'light'; } }
  function applyTheme(t) {
    try { localStorage.setItem('theme', t); } catch (e) {}
    document.documentElement.setAttribute('data-theme', t);
  }
  applyTheme(getTheme());
  window.__toggleTheme = function () {
    applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
    route();
  };
  function themeBtn() {
    var dark = getTheme() === 'dark';
    return '<div class="iconbtn" onclick="__toggleTheme()" title="' + (dark ? 'الوضع الفاتح' : 'الوضع الداكن') + '">' +
      (dark ? '&#9728;' : '&#9790;') + '</div>';
  }

  function TTS() {
    if (window.GemTts) return window.GemTts;
    if (!window.speechSynthesis) return null;
    if (!window.__ttsShim) {
      window.__ttsShim = {
        speak: function (text, lang, rate) {
          try {
            window.speechSynthesis.cancel();
            var u = new SpeechSynthesisUtterance(text);
            u.lang = (lang === 'ar') ? 'ar-EG' : 'en-US';
            u.rate = parseFloat(rate) || 0.9;
            window.speechSynthesis.speak(u);
          } catch (e) {}
        },
        speakAll: function (joined) {
          try {
            window.speechSynthesis.cancel();
            String(joined).split('\u0001').forEach(function (seg) {
              var p = seg.split('\u0002');
              if (p.length < 2 || !p[1].trim()) return;
              var u = new SpeechSynthesisUtterance(p[1]);
              u.lang = (p[0] === 'ar') ? 'ar-EG' : 'en-US';
              u.rate = parseFloat(p[2]) || 0.95;
              window.speechSynthesis.speak(u);
            });
          } catch (e) {}
        },
        stop: function () { try { window.speechSynthesis.cancel(); } catch (e) {} }
      };
    }
    return window.__ttsShim;
  }
  function ttsSpeak(text, lang, rate) {
    var t = TTS();
    if (!t) return;
    t.speak(text, lang || 'en', rate || '0.9');
  }
  function ttsSeq(segments) {
    var t = TTS();
    if (!t || !segments.length) return;
    var joined = segments.map(function (s) {
      return s.lang + '\u0002' + s.text.replace(/[\u0001\u0002]/g, ' ') + '\u0002' + (s.rate || '0.95');
    }).join('\u0001');
    t.speakAll(joined);
  }

  var SHARED = null;
  function sharedAudio() {
    if (!SHARED) { SHARED = new Audio(); SHARED.preload = 'auto'; }
    return SHARED;
  }
  function clearAudio() {
    if (P.audio) {
      try { P.audio.onended = null; P.audio.onerror = null; P.audio.pause(); } catch (e) {}
      P.audio = null;
    }
    if (P.timer) { clearTimeout(P.timer); P.timer = null; }
    var t = TTS();
    if (t) t.stop();
  }

  function stopPlayback() {
    clearAudio();
    P.kind = null; P.u = null; P.li = null; P.wi = null; P.gi = null; P.idx = 0;
    syncUI();
  }

  function audioPath(kind, a, b, c) {
    if (kind === 'word') return 'w-' + a + '-' + b + '-' + c + '.mp3';
    if (kind === 'gram') return 'g-' + a + '-' + b + '.mp3';
    return null;
  }

  // Plays a recorded asset; if it is missing, falls back to on-device TTS.
  function playOne(path, ttsText, ttsLang, onEnd) {
    clearAudio();
    var finished = false;
    function end() { if (!finished) { finished = true; onEnd && onEnd(); } }
    var spoke = false;
    function speakOnce() {
      if (spoke || finished) return;
      spoke = true;
      ttsSpeak(ttsText, ttsLang || 'en', '0.9');
      P.timer = setTimeout(end, 2200);
    }
    if (path) {
      var a = sharedAudio();
      a.src = path;
      a.onended = end;
      a.onerror = function () { speakOnce(); };
      P.audio = a;
      var pr = a.play();
      if (pr && pr.catch) {
        pr.catch(function (err) {
          if (finished) return;
          // a policy block (no user gesture) is not a missing file: retry once, never speak TTS over it
          if (err && (err.name === 'NotAllowedError' || err.name === 'AbortError')) {
            setTimeout(function () { try { a.play(); } catch (e) {} }, 120);
            return;
          }
          speakOnce();
        });
      }
    } else {
      speakOnce();
    }
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[أإآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .toLowerCase().trim();
  }
  function wordCount(u) {
    var n = 0;
    (u.lessons || []).forEach(function (l) { n += (l.words || []).length; });
    return n;
  }
  function unitById(id) {
    return D.units.filter(function (x) { return String(x.id) === String(id); })[0];
  }
  function isLatin(s) { return !/[\u0600-\u06FF]/.test(String(s || '')); }
  function bar(title, sub, backHash) {
    var b = backHash === null ? '' :
      '<div class="back" onclick="location.hash=\'' + (backHash || '#/') + '\'">&#8592;</div>';
    var cls = isLatin(title) ? 't1 ltr' : 't1';
    return '<div class="bar">' + b + '<div class="titles"><div class="' + cls + '">' + esc(title) +
      '</div><div class="t2">' + esc(sub || '') + '</div></div></div>';
  }

  // ---------- sync play/stop icons with state ----------
  function syncUI() {
    var rows = document.querySelectorAll('.word');
    for (var i = 0; i < rows.length; i++) {
      var el = rows[i];
      var u = +el.getAttribute('data-u'), li = +el.getAttribute('data-li'), wi = +el.getAttribute('data-wi');
      var on = (P.kind === 'word' && P.u === u && P.li === li && P.wi === wi) ||
               (P.kind === 'lesson' && P.u === u && P.li === li && P.idx === wi);
      el.className = on ? 'word playing' : 'word';
      var spk = el.querySelector('.spk');
      if (spk) spk.innerHTML = on ? '&#9632;' : '&#128266;';
    }
    var less = document.querySelectorAll('.playless');
    for (var j = 0; j < less.length; j++) {
      var b = less[j];
      var on2 = P.kind === 'lesson' && P.u === +b.getAttribute('data-u') && P.li === +b.getAttribute('data-li');
      b.className = on2 ? 'playless on' : 'playless';
      b.innerHTML = on2 ? '&#9632; وقف' : '&#9654; اسمع كلمات الدرس';
    }
    var gb = document.getElementById('gramBtn');
    if (gb) {
      var on3 = P.kind === 'gram';
      gb.innerHTML = on3 ? '&#9632; وقف' : '&#9654; اسمع الشرح';
      gb.className = on3 ? 'btn on' : 'btn';
    }
  }

  // ---------- home ----------
  function renderHome() {
    var html = '<div class="hero"><img class="logo" src="logo.jpg" alt=""><div class="hero-row"><div class="grow">' +
      '<div class="kicker">English · 2<sup>nd</sup> Bac</div>' +
      '<h1>English 2 Bac</h1>' +
      '<p>كلمات وقواعد اللغة الإنجليزية للصف الثاني الثانوي — الفصل الدراسي الأول</p>' +
      '<div class="rule"></div></div>' +
      themeBtn() +
      '<div class="iconbtn" onclick="location.hash=\'#/about\'" title="عن التطبيق">&#9432;</div>' +
      '</div></div>' +
      '<div class="search"><input id="q" type="search" autocomplete="off" placeholder="ابحث عن كلمة أو معنى…" value="' + esc(state.q) + '"></div>' +
      '<div id="results"></div>' +
      (IS_WEB ? '<div class="dlcard"><div class="dct"><div class="dt">حمّل التطبيق</div>' +
        '<div class="ds">نفس التطبيق على الهاتف — 22.1 م.ب · يعمل دون إنترنت</div></div>' +
        '<a class="dlbtn" href="English2Bac-1.6.apk" download>&#8681; تنزيل</a></div>' : '') +
      '<div class="units" id="units">';
    D.units.forEach(function (u) {
      html += '<div class="unit" onclick="location.hash=\'#/unit/' + u.id + '\'">' +
        '<div class="cover"><img src="unit-' + u.id + '.jpg" alt=""><div class="num">' + u.id + '</div></div>' +
        '<div class="body">' +
        '<div class="en">' + esc(u.en) + '</div>' +
        '<div class="ar">' + esc(u.ar) + '</div>' +
        '<div class="meta"><span><i class="dot"></i>' + wordCount(u) + ' كلمة</span>' +
        '<span><i class="dot"></i>' + (u.grammar || []).length + ' قاعدة</span>' +
        '<span><i class="dot"></i>' + esc(u.conceptAr || u.concept || '') + '</span></div>' +
        '</div></div>';
    });
    html += '</div><div class="note">جميع الكلمات والقواعد تعمل دون إنترنت، والنطق بصوت مسجّل.</div>';
    app.innerHTML = html;
    var input = document.getElementById('q');
    input.addEventListener('input', function () { state.q = input.value; runSearch(); });
    if (state.q) runSearch();
    window.scrollTo(0, 0);
  }

  function index() {
    var out = [];
    D.units.forEach(function (u) {
      (u.lessons || []).forEach(function (l, li) {
        (l.words || []).forEach(function (w, wi) { out.push({ u: u, li: li, wi: wi, w: w, l: l }); });
      });
    });
    return out;
  }

  function runSearch() {
    var box = document.getElementById('results');
    var units = document.getElementById('units');
    var q = norm(state.q);
    if (!box || !units) return;
    if (q.length < 2) { box.innerHTML = ''; units.style.display = ''; return; }
    units.style.display = 'none';
    var hits = index().filter(function (r) {
      return norm(r.w.w).indexOf(q) >= 0 || norm(r.w.m).indexOf(q) >= 0;
    });
    if (!hits.length) { box.innerHTML = '<div class="empty">لا توجد كلمة مطابقة لهذا البحث.</div>'; return; }
    var html = '<div class="searchcount">' + hits.length + ' نتيجة</div><div class="words">';
    hits.slice(0, 80).forEach(function (r) {
      html += '<div class="word" data-u="' + r.u.id + '" data-li="' + r.li + '" data-wi="' + r.wi + '" ' +
        'onclick="__toggleWord(' + r.u.id + ',' + r.li + ',' + r.wi + ')">' +
        '<div class="spk">&#128266;</div>' +
        '<div class="txt"><div class="w">' + esc(r.w.w) +
        (r.w.pos ? '<span class="pos">' + esc(r.w.pos) + '</span>' : '') + '</div>' +
        '<div class="m">' + esc(r.w.m) + '</div>' +
        '<div class="where" onclick="event.stopPropagation();location.hash=\'#/unit/' + r.u.id + '\'">' +
        'وحدة ' + r.u.id + ' · ' + esc(r.l.no) + '</div></div></div>';
    });
    html += '</div>';
    box.innerHTML = html;
    syncUI();
  }

  // ---------- unit ----------
  function renderUnit(id) {
    var u = unitById(id);
    if (!u) { location.hash = '#/'; return; }
    var html = bar(u.en, u.ar || '', '#/');
    (u.lessons || []).forEach(function (l, i) {
      html += '<div class="gram"><div class="row" onclick="location.hash=\'#/lesson/' + u.id + '/' + i + '\'">' +
        '<div class="ttl"><div class="en">' + esc(l.no + '  ·  ' + l.en) + '</div>' +
        '<div class="ar">' + (l.words || []).length + ' كلمة · ' + (l.grammar || []).length + ' قاعدة</div></div>' +
        '<div class="chev">&#8250;</div></div></div>';
    });
    app.innerHTML = html;
    syncUI();
    window.scrollTo(0, 0);
  }

  function renderLesson(uid, li) {
    var u = unitById(uid);
    if (!u) { location.hash = '#/'; return; }
    var l = (u.lessons || [])[li];
    if (!l) { location.hash = '#/unit/' + uid; return; }
    var html = bar(l.en, l.no, '#/unit/' + uid);
    html += '<div class="playless" data-u="' + u.id + '" data-li="' + li + '" onclick="__toggleLesson(' + u.id + ',' + li + ')">' +
      '&#9654; اسمع كلمات الدرس</div>' +
      '<div class="words">';
    (l.words || []).forEach(function (w, j) {
      html += '<div class="word" data-u="' + u.id + '" data-li="' + li + '" data-wi="' + j + '" ' +
        'onclick="__toggleWord(' + u.id + ',' + li + ',' + j + ')">' +
        '<div class="spk">&#128266;</div>' +
        '<div class="txt"><div class="w">' + esc(w.w) +
        (w.pos ? '<span class="pos">' + esc(w.pos) + '</span>' : '') + '</div>' +
        '<div class="m">' + esc(w.m) + '</div></div></div>';
    });
    html += '</div>';
    if ((l.grammar || []).length) {
      html += '<div class="secttl">القواعد</div>';
      (l.grammar || []).forEach(function (g, ti) {
        html += '<div class="gram"><div class="row" onclick="location.hash=\'#/gram/' + u.id + '/' + li + '/' + ti + '\'">' +
          '<div class="ttl"><div class="en">' + esc(g.en) + '</div>' +
          (g.ar ? '<div class="ar">' + esc(g.ar) + '</div>' : '') + '</div>' +
          '<div class="chev">&#8250;</div></div></div>';
      });
    }
    app.innerHTML = html;
    syncUI();
    window.scrollTo(0, 0);
  }

  function renderGrammar(uid, li, ti) {
    var u = unitById(uid);
    if (!u) { location.hash = '#/'; return; }
    var l = (u.lessons || [])[li];
    var g = l && (l.grammar || [])[ti];
    if (!g) { location.hash = '#/unit/' + uid; return; }
    var html = bar(g.en, g.ar, '#/lesson/' + uid + '/' + li);
    html += '<div class="sheet"><h2>' + esc(g.en) + '</h2>' +
      (g.ar ? '<p class="ar-title">' + esc(g.ar) + '</p>' : '') +
      '<div class="btnrow"><div class="btn" id="gramBtn" onclick="__toggleGram(' + uid + ',' + li + ',' + ti + ')">&#9654; اسمع الشرح</div></div>';
    (g.rows || []).forEach(function (r) {
      html += '<div class="pair">' + (r.sp ? '<div class="sp">' + esc(r.sp) + '</div>' : '') +
        '<div class="a">' + esc(r.ar) + '</div>';
      (r.ex || []).forEach(function (e) { html += '<div class="e">' + esc(e) + '</div>'; });
      html += '</div>';
    });
    html += '</div>';
    app.innerHTML = html;
    syncUI();
    window.scrollTo(0, 0);
  }

  // ---------- intro ----------
  function renderIntro() {
    var html = '<div class="intro">' +
      '<img class="photo" src="photo.jpg" alt="">' +
      '<h1>English 2 Bac</h1>' +
      '<div class="by">من حازم الزوز</div>' +
      '<div class="ded">إهداء: <b>لأخويا محمد خالد المتسيط الباشصيدلي</b></div>' +
      '<ul class="feats">' +
      '<li><span class="b">&#10003;</span><span>كلمات مختارة من دروس كتاب الوزارة، مقسّمة على الوحدات والدروس</span></li>' +
      '<li><span class="b">&#9835;</span><span>اضغط على أي كلمة لتسمع معناها بالعربية ونطقها بالإنجليزية بصوت مسجّل</span></li>' +
      '<li><span class="b">&#9998;</span><span>شرح القواعد بالعربية والإنجليزية، ومسموع أيضًا</span></li>' +
      '<li><span class="b">&#128269;</span><span>بحث فوري في الكلمات والمعاني</span></li>' +
      '<li><span class="b">&#9681;</span><span>يعمل دون إنترنت بالكامل، مع وضع فاتح وداكن</span></li>' +
      '</ul>' +
      '<div class="btnrow go"><div class="btn" onclick="__startApp()">ابدأ</div></div>' +
      '</div>';
    app.innerHTML = html;
    window.scrollTo(0, 0);
  }

  window.__startApp = function () {
    try { localStorage.setItem('intro_seen', '1'); } catch (e) {}
    state.q = '';
    location.hash = '#/';
  };

  // ---------- about ----------
  function renderAbout() {
    var html = bar('عن التطبيق', 'English 2 Bac', '#/');
    html += '<div class="about">' +
      '<div class="row"><div class="k">ما هو التطبيق</div><div class="v">تطبيق لكلمات وقواعد اللغة الإنجليزية للصف الثاني الثانوي (تانية بكالوريا) — الترم الأول. الكلمات مختارة من دروس كتاب الوزارة (ومعاها كلمات إضافية من نفس الدرس)، مقسّمة على الوحدات والدروس، والضغط على أي كلمة يشغّل معناها العربي ونطقها الإنجليزي بصوت مسجّل.</div></div>' +
      '<div class="row"><div class="k">من عمله</div><div class="v">حازم الزوز</div></div>' +
      '<div class="row"><div class="k">المحتوى مبني على</div><div class="v ltr">English — Egyptian Baccalaureate, 2nd Year, Part 1 (Ministry of Education, 2026)</div></div>' +
      '<div class="row"><div class="k">الكلمات من الكتاب / إضافية</div><div class="v ltr">87 / 118</div></div><div class="row"><div class="k">الإهداء</div><div class="v">لأخويا محمد خالد المتسيط الباشصيدلي</div></div>' +
      '<div class="row"><div class="k">إصدار التطبيق</div><div class="v ltr">1.6</div></div>' +
      '<div class="row"><div class="k">الصوت</div><div class="v">صوت مسجّل داخل التطبيق، ويعمل دون إنترنت.</div></div>' +
      (IS_WEB ? '<div class="row"><div class="k">تحميل التطبيق</div><div class="v"><a href="English2Bac-1.6.apk" download style="color:var(--gold);font-weight:700">نزِّل نسخة الأندرويد (22.1 م.ب)</a></div></div>' : '') +
      '<div class="btnrow"><div class="btn ghost" onclick="location.hash=\'#/intro\'">اعرض شاشة البداية</div>' +
      '<div class="btn" onclick="__toggleTheme()">' + (getTheme() === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن') + '</div></div>' +
      '</div>';
    app.innerHTML = html;
    window.scrollTo(0, 0);
  }

  // ---------- controls ----------
  window.__tab = function (t) { state.tab = t; route(); };

  window.__toggleWord = function (uid, li, wi) {
    var u = unitById(uid);
    var w = u && u.lessons[li] && u.lessons[li].words[wi];
    if (!w) return;
    if (P.kind === 'word' && P.u === +uid && P.li === li && P.wi === wi) { stopPlayback(); return; }
    P.kind = 'word'; P.u = +uid; P.li = li; P.wi = wi; P.gi = null; P.idx = wi;
    syncUI();
    playOne(w.audio, w.w, 'en', function () { stopPlayback(); });
  };

  window.__toggleLesson = function (uid, li) {
    var u = unitById(uid);
    var l = u && u.lessons[li];
    if (!l) return;
    if (P.kind === 'lesson' && P.u === +uid && P.li === li) { stopPlayback(); return; }
    P.kind = 'lesson'; P.u = +uid; P.li = li; P.wi = null; P.gi = null; P.idx = 0;
    syncUI();
    stepLesson(uid, li, 0);
  };

  function stepLesson(uid, li, idx) {
    var u = unitById(uid);
    var l = u && u.lessons[li];
    var words = (l && l.words) || [];
    if (P.kind !== 'lesson' || P.u !== +uid || P.li !== li) return;
    if (idx >= words.length) { stopPlayback(); return; }
    P.idx = idx;
    syncUI();
    var w = words[idx];
    playOne(w.audio, w.w, 'en', function () { stepLesson(uid, li, idx + 1); });
  }

  window.__toggleGram = function (uid, li, ti) {
    var u = unitById(uid);
    var l = u && (u.lessons || [])[li];
    var g = l && (l.grammar || [])[ti];
    if (!g) return;
    if (P.kind === 'gram' && P.u === +uid && P.li === li && P.gi === ti) { stopPlayback(); return; }
    P.kind = 'gram'; P.u = +uid; P.gi = ti; P.li = li; P.wi = null;
    syncUI();
    var segs = [];
    (g.rows || []).forEach(function (r) {
      if (r.ar) segs.push({ lang: 'ar', text: r.ar, rate: '1.0' });
      (r.ex || []).forEach(function (e) { segs.push({ lang: 'en', text: e, rate: '0.95' }); });
    });
    var clips = [];
    if (GSPLIT[g.audio]) { clips = GSPLIT[g.audio].slice(); }
    else { if (g.audio) clips.push(g.audio); if (g.audio2) clips.push(g.audio2); }
    var fellBack = false;
    function fallback() {
      if (fellBack) return; fellBack = true;
      ttsSeq(segs);
      P.timer = setTimeout(function () { stopPlayback(); }, Math.max(6000, segs.length * 3500));
    }
    function playClip(i) {
      if (i >= clips.length) { stopPlayback(); return; }
      var a = new Audio(clips[i]);
      var advanced = false;
      a.onended = function () { if (advanced) return; advanced = true; playClip(i + 1); };
      a.onerror = function () { fallback(); };
      clearAudio();
      P.audio = a;
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function (err) {
        if (err && (err.name === 'NotAllowedError' || err.name === 'AbortError')) {
          setTimeout(function () { try { a.play(); } catch (e) {} }, 120);
          return;
        }
        fallback();
      });
    }
    if (!clips.length) { fallback(); return; }
    playClip(0);
  };

  window.__stop = function () { stopPlayback(); };

  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    if (parts[0] === 'unit' && parts[1]) { renderUnit(parts[1]); return; }
    if (parts[0] === 'lesson' && parts[1]) { renderLesson(parts[1], parseInt(parts[2], 10)); return; }
    if (parts[0] === 'gram' && parts[1]) { renderGrammar(parts[1], parseInt(parts[2], 10), parseInt(parts[3], 10)); return; }
    if (parts[0] === 'search') { state.q = decodeURIComponent(parts.slice(1).join('/')); renderHome(); return; }
    if (parts[0] === 'intro') { renderIntro(); return; }
    if (parts[0] === 'about') { renderAbout(); return; }
    renderHome();
  }

  window.addEventListener('hashchange', route);
  window.onTtsStatus = function () {};
  function boot() {
    var seen = false;
    try { seen = !!localStorage.getItem('intro_seen'); } catch (e) {}
    if (!seen && !location.hash) { location.hash = '#/intro'; }
    route();
  }
  (function loadUnits() {
    var left = 5;
    function done() {
      if (--left > 0) return;
      var us = window.DATA_UNITS || {};
      D.units = [1, 2, 3, 4, 5].map(function (i) { return us[i]; }).filter(Boolean);
      if (window.DATA_META) D.meta = window.DATA_META;
      boot();
    }
    for (var i = 1; i <= 5; i++) {
      var sc = document.createElement('script');
      sc.src = 'data-u' + i + '.js?v=2';
      sc.onload = done;
      sc.onerror = done;
      document.head.appendChild(sc);
    }
  })();
})();
