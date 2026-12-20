/* Playground shell: opens a game in a dialog and gives it a small API. Games live in assets/js/play/<id>.js
   Shared parts: best scores, stars and tiers (Easy, Hard, Very hard, Expert), engineer rank, sound, particles,
   the end-of-level card with an optional name and a "Say hi" form. */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var SL = window.SL || { say: function () {}, store: function () { return null; } };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isTouch = window.matchMedia("(pointer: coarse)").matches;
  var GAMES = JSON.parse($("#games-data").textContent), byId = {};
  GAMES.forEach(function (g) { byId[g.id] = g; });
  var stage = $("#stage"), view = $("#stage-view"), hud = $("#stage-hud"), ctrl = $("#stage-ctrl"), info = $("#stage-info");
  var ver = (($("script[src*='play/core.js']") || {}).src || "").split("?")[1] || "";
  var base = (($("script[src*='play/core.js']") || {}).src || "assets/js/play/core.js").replace(/core\.js.*$/, "");
  var factories = {}, waiting = null, cur = null, curId = null, opener = null;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); };
  var jget = function (k) { var v = SL.store(k); if (v == null) return null; try { return JSON.parse(v); } catch (e) { return null; } };
  var jset = function (k, v) { SL.store(k, JSON.stringify(v)); };

  /* ---------- best scores ---------- */
  function bestGet(id) { return jget("best:" + id); }
  function bestText(id) { var b = bestGet(id); return b ? "Best: " + b.label : ""; }

  /* ---------- stars, tiers and rank ---------- */
  var TIERS = ["Easy", "Hard", "Very hard", "Expert"];
  var RANKS = [[0, "Intern"], [8, "Junior engineer"], [24, "Engineer"], [48, "Senior engineer"], [80, "Principal engineer"], [120, "Chief engineer"]];
  function starMap(id) { return jget("pg:" + id + ":stars") || {}; }
  function gameStars(id) { var m = starMap(id), s = 0; Object.keys(m).forEach(function (k) { s += m[k] || 0; }); return s; }
  function totalStars() { return GAMES.reduce(function (s, g) { return s + gameStars(g.id); }, 0); }
  function maxStars() { return GAMES.reduce(function (s, g) { return s + (g.max || 0); }, 0); }
  function rankOf(n) { var r = RANKS[0], i; for (i = 0; i < RANKS.length; i++) if (n >= RANKS[i][0]) r = RANKS[i]; return r[1]; }
  function nextRank(n) { for (var i = 0; i < RANKS.length; i++) if (n < RANKS[i][0]) return RANKS[i]; return null; }
  function starStr(n, of) { of = of || 3; var s = ""; for (var i = 0; i < of; i++) s += i < n ? "\u2605" : "\u2606"; return s; }
  function playerName() { return SL.store("pg:name") || ""; }

  function paint() {
    /* personal bests only; star games show their stars, never the maximum possible */
    $$("[data-best]").forEach(function (n) { var id = n.getAttribute("data-best"), t = bestText(id); if (byId[id] && byId[id].max && /\u2605/.test(t)) t = ""; n.textContent = t; n.hidden = !t; });
    $$("[data-stars]").forEach(function (n) {
      var g = byId[n.getAttribute("data-stars")]; if (!g || !g.max) { n.hidden = true; return; }
      var s = gameStars(g.id); n.textContent = "\u2605 " + s; n.hidden = !s;
    });
    var tot = totalStars(), nr = nextRank(tot), nm = playerName();
    $$("[data-rank]").forEach(function (n) { n.textContent = rankOf(tot); });
    $$("[data-total]").forEach(function (n) { n.textContent = tot; });
    $$("[data-next-rank]").forEach(function (n) { n.textContent = nr ? (nr[0] - tot) + " more to " + nr[1] : "Top rank reached"; });
    $$("[data-player]").forEach(function (n) { n.textContent = nm ? nm + ", " : ""; });
    $$("[data-rank-bar]").forEach(function (n) {
      var lo = 0, hi = 1, i;
      for (i = 0; i < RANKS.length; i++) if (tot >= RANKS[i][0]) { lo = RANKS[i][0]; hi = RANKS[i + 1] ? RANKS[i + 1][0] : lo; }
      n.style.transform = "scaleX(" + (hi > lo ? Math.min(1, (tot - lo) / (hi - lo)) : 1) + ")";
    });
  }
  paint();

  /* ---------- sound (synthesised, no files) and vibration ---------- */
  var snd = { on: SL.store("pg:sound") === "1", ac: null, master: null };
  function audio() {
    if (!snd.ac) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      try { snd.ac = new AC(); snd.master = snd.ac.createGain(); snd.master.gain.value = 0.22; snd.master.connect(snd.ac.destination); } catch (e) { return null; }
    }
    if (snd.ac.state === "suspended" && snd.ac.resume) snd.ac.resume();
    return snd.ac;
  }
  function tone(f, t0, dur, type, vol, f2) {
    var ac = snd.ac, o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0;
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.5, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(snd.master); o.start(t); o.stop(t + dur + 0.02);
  }
  var SFX = {
    tap: function () { tone(880, 0, 0.05, "triangle", 0.25); },
    place: function () { tone(520, 0, 0.07, "triangle", 0.4, 780); },
    remove: function () { tone(600, 0, 0.07, "triangle", 0.3, 380); },
    good: function () { tone(660, 0, 0.1, "triangle", 0.45); tone(990, 0.08, 0.14, "triangle", 0.45); },
    bad: function () { tone(240, 0, 0.18, "sawtooth", 0.18, 150); },
    fail: function () { tone(330, 0, 0.2, "sawtooth", 0.2, 220); tone(220, 0.16, 0.32, "sawtooth", 0.2, 110); },
    star: function (i) { tone(880 * Math.pow(1.26, i || 0), 0, 0.22, "sine", 0.5); tone(1760 * Math.pow(1.26, i || 0), 0, 0.12, "sine", 0.18); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.09, 0.22, "triangle", 0.45); }); },
    unlock: function () { [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, i * 0.07, 0.3, "sine", 0.4); }); tone(2093, 0.3, 0.5, "sine", 0.2); },
    tick: function () { tone(1400, 0, 0.025, "square", 0.08); },
    /* a bright chime that climbs with each step of a combo */
    combo: function (n) { var f = 523 * Math.pow(1.122, Math.min(n || 0, 14)); tone(f, 0, 0.12, "triangle", 0.4); tone(f * 1.5, 0.05, 0.16, "sine", 0.3); },
    pop: function () { tone(300, 0, 0.08, "sine", 0.5, 900); }
  };
  function sfx(name, arg) { if (!snd.on || !SFX[name]) return; if (!audio()) return; try { SFX[name](arg); } catch (e) {} }
  function buzz(p) { if (isTouch && !reduceMotion && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} }
  var sndBtn = $("#stage-sound");
  function paintSound() { if (!sndBtn) return; sndBtn.setAttribute("aria-pressed", String(snd.on)); sndBtn.setAttribute("aria-label", snd.on ? "Sound on. Turn sound off" : "Sound off. Turn sound on"); sndBtn.classList.toggle("on", snd.on); }
  if (sndBtn) sndBtn.addEventListener("click", function () { snd.on = !snd.on; SL.store("pg:sound", snd.on ? "1" : "0"); paintSound(); if (snd.on) { audio(); sfx("good"); } });
  paintSound();

  /* ---------- particles and shake (one small canvas over the stage, runs only while something is flying) ---------- */
  var fx = { cv: null, ctx: null, P: [], raf: 0, dpr: 1, w: 0, h: 0 };
  var FXCOL = ["#ff7a1a", "#ffc53d", "#46d68c", "#4cc3ff", "#0a66c2", "#ff5c8a"];
  function fxCanvas() {
    if (!fx.cv || !fx.cv.isConnected) {
      fx.cv = document.createElement("canvas"); fx.cv.className = "stage-fx"; fx.cv.setAttribute("aria-hidden", "true");
      view.appendChild(fx.cv); fx.ctx = fx.cv.getContext("2d");
    }
    var w = view.clientWidth || 600, h = view.clientHeight || 400, d = Math.min(window.devicePixelRatio || 1, 2);
    if (w !== fx.w || h !== fx.h || d !== fx.dpr) { fx.w = w; fx.h = h; fx.dpr = d; fx.cv.width = Math.round(w * d); fx.cv.height = Math.round(h * d); fx.cv.style.width = w + "px"; fx.cv.style.height = h + "px"; }
    return fx.ctx;
  }
  function fxRun() {
    if (fx.raf) return;
    var last = 0;
    var step = function (t) {
      var dt = last ? Math.min((t - last) / 1000, 0.05) : 1 / 60; last = t;
      var c = fx.ctx; if (!c) { fx.raf = 0; return; }
      c.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0); c.clearRect(0, 0, fx.w, fx.h);
      for (var i = fx.P.length - 1; i >= 0; i--) {
        var p = fx.P[i]; p.life -= dt;
        if (p.life <= 0) { fx.P[i] = fx.P[fx.P.length - 1]; fx.P.pop(); continue; }
        p.vy += p.g * dt; p.vx *= 1 - 1.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        c.globalAlpha = Math.min(1, p.life / p.fade); c.fillStyle = p.c;
        if (p.kind === 1) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.s, -p.s * 0.45, p.s * 2, p.s * 0.9); c.restore(); }
        else { c.beginPath(); c.arc(p.x, p.y, p.s, 0, 6.283); c.fill(); }
      }
      c.globalAlpha = 1;
      if (fx.P.length) fx.raf = requestAnimationFrame(step); else { fx.raf = 0; c.clearRect(0, 0, fx.w, fx.h); }
    };
    fx.raf = requestAnimationFrame(step);
  }
  var MAXP = reduceMotion ? 40 : 180;
  function burst(x, y, o) {
    o = o || {}; if (!fxCanvas()) return;
    var n = Math.min(o.n || 24, MAXP - fx.P.length), cols = o.colors || FXCOL, sp = o.speed || 260;
    for (var i = 0; i < n; i++) {
      var a = o.up ? -Math.PI / 2 + (Math.random() - 0.5) * 1.6 : Math.random() * 6.283, v = sp * (0.35 + Math.random() * 0.65);
      fx.P.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g == null ? 520 : o.g, life: 0.6 + Math.random() * 0.6, fade: 0.35,
        s: (o.size || 4) * (0.6 + Math.random() * 0.8), c: cols[(Math.random() * cols.length) | 0], kind: o.dots ? 0 : (Math.random() < 0.6 ? 1 : 0), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14 });
    }
    fxRun();
  }
  function confetti(n) {
    if (!fxCanvas()) return; n = Math.min(n || 90, MAXP - fx.P.length);
    for (var i = 0; i < n; i++) fx.P.push({ x: Math.random() * fx.w, y: -10 - Math.random() * 60, vx: (Math.random() - 0.5) * 120, vy: 80 + Math.random() * 160, g: 160,
      life: 1.6 + Math.random() * 1.2, fade: 0.5, s: 3 + Math.random() * 4, c: FXCOL[(Math.random() * FXCOL.length) | 0], kind: 1, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10 });
    fxRun();
  }
  function shake() { if (reduceMotion) return; view.classList.remove("shake"); void view.offsetWidth; view.classList.add("shake"); setTimeout(function () { view.classList.remove("shake"); }, 420); }

  /* ---------- callouts: big words that pop over the game for a moment ("Great!", "Perfect!") ---------- */
  var callEl = null, callT = 0;
  function callout(text, kind) {
    if (callEl && callEl.parentNode) callEl.remove();
    clearTimeout(callT);
    var n = document.createElement("div"); n.className = "pg-call " + (kind || "good"); n.setAttribute("aria-hidden", "true");
    n.textContent = text; view.appendChild(n); callEl = n;
    callT = setTimeout(function () { if (n.parentNode) n.remove(); }, 1100);
  }
  /* a quick bump of the game board, for a satisfying hit */
  function pop() {
    if (reduceMotion) return;
    var cv = view.querySelector(".stage-canvas, .qz, .pg-board"); if (!cv) return;
    cv.classList.remove("pg-pop"); void cv.offsetWidth; cv.classList.add("pg-pop");
  }

  /* ---------- colours for games: brighter "toy blueprint" set, follows light, dark, blueprint and gold modes ---------- */
  function cssv(n) { return getComputedStyle(document.documentElement).getPropertyValue("--" + n).trim(); }
  function palette() {
    var d = document.documentElement, dark = d.getAttribute("data-theme") === "dark";
    if (d.hasAttribute("data-blueprint")) {
      return { bg: "#0e3a66", panel: "#134876", grid: "rgba(255,255,255,.12)", ink: "#ffffff", muted: "rgba(255,255,255,.7)", line: "rgba(255,255,255,.35)",
        acc: "#9fd8ff", accSoft: "rgba(159,216,255,.18)", part: "#ffd166", partSoft: "rgba(255,209,102,.2)", good: "#7cf2b0", goodSoft: "rgba(124,242,176,.18)",
        bad: "#ff8a8a", badSoft: "rgba(255,138,138,.2)", hi: "#ffd166", steel: "#cfe6ff", water: "rgba(159,216,255,.25)" };
    }
    var p = dark ? {
      bg: "#0d1b2d", panel: "#13263d", grid: "#1b3250", ink: "#eaf2ff", muted: "#8ea6c4", line: "#2a4668",
      acc: "#4cc3ff", accSoft: "#123552", part: "#ff9a4d", partSoft: "#3b2614", good: "#46d68c", goodSoft: "#103a29",
      bad: "#ff6b6b", badSoft: "#3d1c22", hi: "#ffd166", steel: "#b7c7db", water: "rgba(76,195,255,.18)"
    } : {
      bg: "#f5f9ff", panel: "#ffffff", grid: "#dfe9f7", ink: "#0f2338", muted: "#5b6d84", line: "#c4d4ea",
      acc: "#0a66c2", accSoft: "#dbeafb", part: "#f26b1d", partSoft: "#ffe6d3", good: "#14935a", goodSoft: "#d7f4e4",
      bad: "#e0444b", badSoft: "#fde1e2", hi: "#f5b700", steel: "#41566f", water: "rgba(10,102,194,.12)"
    };
    if (d.hasAttribute("data-gold")) { p.acc = "#c8962c"; p.accSoft = dark ? "#3a2d12" : "#f7ecd2"; }
    return p;
  }
  /* blue to orange scale for stress and strain: readable with red-green colour blindness */
  function heat(r) {
    r = Math.max(0, Math.min(1, r));
    var stops = [[0, 41, 128, 214], [0.5, 150, 160, 175], [0.8, 255, 150, 40], [1, 220, 50, 40]], i = 1;
    while (i < stops.length - 1 && r > stops[i][0]) i++;
    var a = stops[i - 1], b = stops[i], t = (r - a[0]) / (b[0] - a[0] || 1);
    return "rgb(" + Math.round(a[1] + (b[1] - a[1]) * t) + "," + Math.round(a[2] + (b[2] - a[2]) * t) + "," + Math.round(a[3] + (b[3] - a[3]) * t) + ")";
  }

  /* ---------- overlay helper ---------- */
  function overlay(html, buttons, cls) {
    $$(".stage-msg", view).forEach(function (n) { n.remove(); });
    var o = document.createElement("div"); o.className = "stage-msg" + (cls ? " " + cls : "");
    o.innerHTML = '<div class="stage-msg-in" role="dialog" aria-modal="false">' + html + '<div class="stage-msg-btns"></div></div>';
    var bb = o.firstChild.lastElementChild; /* the overlay's own button row, not one inside html */
    (buttons || []).forEach(function (b, i) {
      var n = document.createElement(b.href ? "a" : "button");
      n.className = "btn btn-sm " + (b.primary ? "btn-primary" : "btn-ghost"); n.textContent = b.label;
      if (b.id) n.id = b.id;
      if (b.href) n.href = b.href; else { n.type = "button"; n.addEventListener("click", function () { sfx("tap"); if (!b.keep) o.remove(); if (b.onClick) b.onClick(o, n); }); }
      bb.appendChild(n);
      if (i === 0) setTimeout(function () { n.focus({ preventScroll: true }); }, 30);
    });
    if (!(buttons || []).length) bb.remove();
    /* start and retry cards: a tap anywhere on the card does what the main button does, so nobody has to aim */
    var b0 = (buttons || [])[0];
    if (b0 && b0.primary && !/\b(end|wide)\b/.test(cls || "") && html.indexOf("<form") < 0) {
      o.classList.add("tap");
      o.addEventListener("click", function (e) {
        if (e.target.closest("button, a, input, textarea, select, label, summary, details")) return;
        var f = bb.firstElementChild; if (f && o.isConnected) f.click();
      });
    }
    view.appendChild(o);
    return o;
  }

  /* ---------- "Say hi" form: goes to Sanjeev's inbox through the site's contact form service ---------- */
  function sayHi(ctx) {
    var g = byId[curId] || {}, key = stage.getAttribute("data-form-key");
    var o = overlay('<h3>Say hi to Sanjeev</h3><p>Optional. It goes only to his inbox, with your score attached. Nothing is shown publicly.</p>' +
      '<form class="pg-form" novalidate><input type="checkbox" name="botcheck" class="hp" tabindex="-1" aria-hidden="true">' +
      '<label>Name<input name="name" autocomplete="name" maxlength="60" value="' + esc(playerName()) + '"></label>' +
      '<label>Email, if you would like a reply<input name="email" type="email" autocomplete="email" maxlength="120"></label>' +
      '<label>Message<textarea name="message" rows="3" maxlength="1500" required></textarea></label>' +
      '<p class="pg-form-status" role="status" aria-live="polite"></p>' +
      '<div class="stage-msg-btns"><button class="btn btn-sm btn-primary" type="submit">Send</button><button class="btn btn-sm btn-ghost" type="button" data-back>Back</button></div></form>', [], "wide");
    var f = $("form", o), fn = $("[name=name]", f), fe = $("[name=email]", f), fm = $("[name=message]", f), fb = $("[name=botcheck]", f), st = $(".pg-form-status", o), back = ctx && ctx.back;
    setTimeout(function () { (fn.value ? fm : fn).focus({ preventScroll: true }); }, 30);
    $("[data-back]", o).addEventListener("click", function () { o.remove(); if (back) back(); });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (fb.checked) return;
      var msg = fm.value.trim(), em = fe.value.trim();
      if (!msg) { st.className = "pg-form-status err"; st.textContent = "Please write a short message."; fm.focus(); return; }
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { st.className = "pg-form-status err"; st.textContent = "That email address doesn't look right."; fe.focus(); return; }
      if (fn.value.trim()) SL.store("pg:name", fn.value.trim().slice(0, 40));
      var fd = new FormData();
      fd.append("access_key", key || ""); fd.append("subject", "Playground: " + (g.title || "game") + " message");
      fd.append("from_name", "Portfolio playground"); fd.append("name", fn.value.trim() || "Anonymous player");
      if (em) fd.append("email", em);
      fd.append("message", msg); fd.append("game", g.title || curId || "");
      if (ctx && ctx.level) fd.append("level", ctx.level);
      if (ctx && ctx.score) fd.append("score", ctx.score);
      fd.append("rank", rankOf(totalStars()) + " (" + totalStars() + " stars)");
      var btn = $("button[type=submit]", f); btn.disabled = true; st.className = "pg-form-status"; st.textContent = "Sending\u2026";
      fetch("https://api.web3forms.com/submit", { method: "POST", body: fd, headers: { Accept: "application/json" } })
        .then(function (r) { return r.json().then(function (j) { return r.ok && j.success !== false; }); })
        .then(function (ok) {
          if (!ok) throw new Error("x");
          paint(); sfx("good");
          overlay("<h3>Sent. Thank you!</h3><p>Sanjeev reads every message" + (em ? " and will reply by email." : ".") + "</p>", [{ label: back ? "Back to the game" : "Close", primary: true, onClick: function () { if (back) back(); } }]);
        })
        .catch(function () { btn.disabled = false; st.className = "pg-form-status err"; st.innerHTML = 'That didn\u2019t go through. You can email <a class="link" href="mailto:sanjeevlamichhanenew@gmail.com">sanjeevlamichhanenew@gmail.com</a> instead.'; });
    });
    return o;
  }

  /* ---------- API given to each game ---------- */
  function makeApi(id) {
    var offs = [], rafId = 0, paused = false, loopFn = null, last = 0, alive = true, ro = null, presenter = null;
    function regionCanvas(W, H, opt) {
      var cv = document.createElement("canvas"), vctx = cv.getContext("2d"), off = document.createElement("canvas"), ctx = off.getContext("2d");
      cv.className = "stage-canvas"; cv.tabIndex = 0; cv.setAttribute("role", "application");
      view.appendChild(cv);
      var lay = null, vs = 1, dpr = 1, os = 1, o;
      /* lay = { w, h, regions: [{ src: [x, y, w, h], dst: [x, y, w, h] }] }, dst in layout units */
      function fit() {
        lay = opt.regions(W, H) || lay;
        var cw = view.clientWidth - 8, ch = (view.clientHeight || cw * lay.h / lay.w) - 8;
        vs = Math.min(cw / lay.w, ch / lay.h); if (!isFinite(vs) || vs <= 0) vs = 1;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        cv.style.width = Math.round(lay.w * vs) + "px"; cv.style.height = Math.round(lay.h * vs) + "px";
        cv.width = Math.round(lay.w * vs * dpr); cv.height = Math.round(lay.h * vs * dpr);
        var k = 1; lay.regions.forEach(function (r) { k = Math.max(k, r.dst[2] / r.src[2]); });
        os = Math.min(3, vs * dpr * k);
        off.width = Math.round(W * os); off.height = Math.round(H * os);
        if (o && o.onfit) o.onfit();
      }
      function toWorld(px, py) {
        for (var i = 0; i < lay.regions.length; i++) {
          var r = lay.regions[i], d = r.dst;
          if (px >= d[0] && px <= d[0] + d[2] && py >= d[1] && py <= d[1] + d[3]) return { x: r.src[0] + (px - d[0]) / d[2] * r.src[2], y: r.src[1] + (py - d[1]) / d[3] * r.src[3] };
        }
        return { x: -9999, y: -9999 };
      }
      function toLay(x, y) {
        for (var i = 0; i < lay.regions.length; i++) {
          var r = lay.regions[i], s0 = r.src;
          if (x >= s0[0] && x <= s0[0] + s0[2] && y >= s0[1] && y <= s0[1] + s0[3]) return { x: r.dst[0] + (x - s0[0]) / s0[2] * r.dst[2], y: r.dst[1] + (y - s0[1]) / s0[3] * r.dst[3] };
        }
        return null;
      }
      presenter = function () {
        vctx.setTransform(1, 0, 0, 1, 0, 0); vctx.fillStyle = opt.fill ? opt.fill() : cssv("bg") || "#fff"; vctx.fillRect(0, 0, cv.width, cv.height);
        var k = vs * dpr;
        lay.regions.forEach(function (r) {
          var s0 = r.src, d = r.dst;
          vctx.drawImage(off, s0[0] * os, s0[1] * os, s0[2] * os, s0[3] * os, d[0] * k, d[1] * k, d[2] * k, d[3] * k);
        });
      };
      o = {
        cv: cv, ctx: ctx, W: W, H: H, portrait: true,
        scale: function () { return os; },
        relayout: function () { fit(); },
        begin: function (bg) { ctx.setTransform(os, 0, 0, os, 0, 0); if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); } else ctx.clearRect(0, 0, W, H); },
        pt: function (ev) { var r = cv.getBoundingClientRect(); return toWorld((ev.clientX - r.left) / r.width * lay.w, (ev.clientY - r.top) / r.height * lay.h); },
        burst: function (x, y, opt2) { var q = toLay(x, y); if (!q) return; var r = cv.getBoundingClientRect(), v = view.getBoundingClientRect(); burst(r.left - v.left + q.x / lay.w * r.width, r.top - v.top + q.y / lay.h * r.height, opt2); },
        layer: function () {
          var l = document.createElement("canvas"); l.width = off.width; l.height = off.height;
          var lc = l.getContext("2d"); lc.setTransform(os, 0, 0, os, 0, 0);
          return { cv: l, ctx: lc, w: l.width };
        },
        blit: function (l) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(l.cv, 0, 0); ctx.restore(); }
      };
      fit();
      if ("ResizeObserver" in window) { ro = new ResizeObserver(fit); ro.observe(view); }
      return o;
    }
    var hudLast = "", hudPend = null, hudT = 0, hudTimer = 0;
    function hudApply() { hudTimer = 0; if (hudPend !== null && hudPend !== hudLast) { hud.innerHTML = hudPend; hudLast = hudPend; } hudT = performance.now(); hudPend = null; }
    var api = {
      id: id, view: view, reduceMotion: reduceMotion, isTouch: isTouch,
      on: function (t, ev, fn, o) { t.addEventListener(ev, fn, o); offs.push(function () { t.removeEventListener(ev, fn, o); }); },
      /* score bar: only touches the page when the text changes, at most about 10 times a second */
      hud: function (html) {
        if (html === hudLast && hudPend === null) return;
        hudPend = html;
        var now = performance.now();
        if (now - hudT > 100) hudApply(); else if (!hudTimer) hudTimer = setTimeout(hudApply, 100 - (now - hudT));
      },
      info: function (html) { info.innerHTML = html; },
      controls: function (list) {
        ctrl.innerHTML = "";
        list.forEach(function (b) {
          var n = document.createElement("button");
          n.type = "button"; n.className = "btn btn-sm " + (b.primary ? "btn-primary" : "btn-ghost");
          n.textContent = b.label; if (b.id) n.id = b.id;
          n.addEventListener("click", function () { sfx("tap"); b.onClick(n); });
          ctrl.appendChild(n);
        });
      },
      color: function (name) { return cssv(name); },
      pal: palette, heat: heat,
      best: {
        get: function () { return bestGet(id); },
        /* mode "max" or "min"; label is what the card shows */
        set: function (value, label, mode) {
          var b = bestGet(id);
          var better = !b || (mode === "min" ? value < b.value : value > b.value);
          if (better) { jset("best:" + id, { value: value, label: label }); paint(); }
          return better;
        }
      },
      save: function (k, v) { if (v === undefined) return jget("pg:" + id + ":" + k); jset("pg:" + id + ":" + k, v); },
      say: function (m) { SL.say(m); },
      sfx: sfx, buzz: buzz, shake: shake, confetti: confetti, callout: callout, pop: pop,
      burst: function (x, y, o) { burst(x, y, o); },
      /* canvas with a fixed logical size that scales to fit the stage */
      canvas: function (W, H, opt) {
        /* a wide game on a tall phone: the game still draws its usual W x H scene, offscreen,
           and pieces of it ("regions") are shown larger and stacked on the visible canvas */
        if (opt && opt.regions && view.clientHeight > view.clientWidth * 1.1) return regionCanvas(W, H, opt);
        var cv = document.createElement("canvas"), ctx = cv.getContext("2d"), s = 1, dpr = 1;
        cv.className = "stage-canvas"; cv.tabIndex = 0; cv.setAttribute("role", "application");
        view.appendChild(cv);
        function fit() {
          var cw = view.clientWidth - 20, ch = (view.clientHeight || cw * H / W) - 20;
          s = Math.min(cw / W, ch / H); if (!isFinite(s) || s <= 0) s = 1;
          dpr = Math.min(window.devicePixelRatio || 1, 2);
          cv.style.width = Math.round(W * s) + "px"; cv.style.height = Math.round(H * s) + "px";
          cv.width = Math.round(W * s * dpr); cv.height = Math.round(H * s * dpr);
          if (o.onfit) o.onfit();
        }
        var o = {
          cv: cv, ctx: ctx, W: W, H: H,
          scale: function () { return s * dpr; },
          begin: function (bg) { ctx.setTransform(s * dpr, 0, 0, s * dpr, 0, 0); if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); } else ctx.clearRect(0, 0, W, H); },
          pt: function (ev) { var r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H }; },
          /* particles at a point given in game units */
          burst: function (x, y, opt) { var r = cv.getBoundingClientRect(), v = view.getBoundingClientRect(); burst(r.left - v.left + x / W * r.width, r.top - v.top + y / H * r.height, opt); },
          /* an offscreen layer in game units, for things that do not change every frame */
          layer: function () {
            var l = document.createElement("canvas"); l.width = cv.width; l.height = cv.height;
            var lc = l.getContext("2d"); lc.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
            return { cv: l, ctx: lc, w: l.width };
          },
          blit: function (l) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(l.cv, 0, 0); ctx.restore(); }
        };
        fit();
        if ("ResizeObserver" in window) { ro = new ResizeObserver(fit); ro.observe(view); }
        return o;
      },
      loop: function (fn) {
        loopFn = fn; last = 0;
        if (presenter) { var inner = fn; fn = loopFn = function (dt, t) { inner(dt, t); presenter(); }; }
        cancelAnimationFrame(rafId);
        var step = function (t) {
          if (!alive) return;
          var dt = last ? Math.min((t - last) / 1000, 1 / 20) : 1 / 60; last = t;
          if (!paused && !document.hidden) loopFn(dt, t / 1000);
          rafId = requestAnimationFrame(step);
        };
        rafId = requestAnimationFrame(step);
      },
      paused: function () { return paused; },
      clearOverlay: function () { $$(".stage-msg", view).forEach(function (n) { n.remove(); }); },
      setPaused: function (p) { paused = p; last = 0; },
      /* centred message over the game; returns a close function */
      overlay: function (html, buttons, cls) { var o = overlay(html, buttons, cls); return function () { o.remove(); }; },
      overlayEl: function (html, buttons, cls) { return overlay(html, buttons, cls); },
      sayHi: sayHi,

      /* Levels grouped into tiers. def = { tiers: [{ name, note, need, levels: [{ key, name }] }], seq } */
      track: function (def) {
        var L = [], sKey = "pg:" + id + ":stars", allKey = "pg:" + id + ":all";
        def.tiers.forEach(function (t, ti) { t.levels.forEach(function (lv, k) { L.push({ key: lv.key, name: lv.name, tier: ti, k: k, i: L.length }); }); });
        var T = {
          levels: L, tiers: def.tiers,
          stars: function (i) { var m = starMap(id); return m[L[i].key] || 0; },
          passed: function (i) { return T.stars(i) > 0; },
          /* nothing is locked: a visitor can jump to any level */
          tierOpen: function () { return true; },
          open: function (i) { return !!L[i]; },
          /* first level that is open and not yet passed, else the last open one */
          resume: function () {
            var lastOpen = 0;
            for (var i = 0; i < L.length; i++) if (T.open(i)) { lastOpen = i; if (!T.passed(i)) return i; }
            return lastOpen;
          },
          next: function (i) { for (var j = i + 1; j < L.length; j++) if (T.open(j)) return j; return -1; },
          label: function (i) { var l = L[i]; return TIERS[l.tier] + " " + (l.k + 1) + "/" + def.tiers[l.tier].levels.length; },
          /* record a result: returns what changed, for the end card */
          record: function (i, stars) {
            var m = starMap(id), k = L[i].key, prev = m[k] || 0, totBefore = totalStars();
            var openBefore = def.tiers.map(function (t, ti) { return T.tierOpen(ti); });
            if (stars > prev) { m[k] = stars; jset(sKey, m); }
            var newTier = null;
            def.tiers.forEach(function (t, ti) { if (!openBefore[ti] && T.tierOpen(ti)) newTier = t.name || TIERS[ti]; });
            var totAfter = totalStars(), rk0 = rankOf(totBefore), rk1 = rankOf(totAfter);
            paint();
            return { prev: prev, stars: stars, better: stars > prev, newTier: newTier, rankUp: rk1 !== rk0 ? rk1 : null, total: totAfter };
          },
          unlockAll: function () { SL.store(allKey, "1"); paint(); },
          /* the level map: tiers, stars and locks */
          map: function (cur, pick) {
            var h = '<h3>Levels</h3><div class="lvmap">';
            def.tiers.forEach(function (t, ti) {
              var open = T.tierOpen(ti), got = 0, max = t.levels.length * 3;
              L.forEach(function (l) { if (l.tier === ti) got += T.stars(l.i); });
              h += '<section class="lv-tier' + (open ? "" : " locked") + (ti === 3 ? " expert" : "") + '"><div class="lv-tier-head"><b>' + esc(t.name || TIERS[ti]) + '</b>' +
                (ti === 3 ? '<span class="lv-badge">For engineers</span>' : "") + '<span class="lv-tier-stars">\u2605 ' + got + "</span></div>" +
                (t.note ? '<p class="lv-note">' + esc(t.note) + "</p>" : "") +
                (open ? "" : '<p class="lv-lock">Finish ' + esc(def.tiers[ti - 1].name || TIERS[ti - 1]) + (def.tiers[ti - 1].need && def.tiers[ti - 1].need < def.tiers[ti - 1].levels.length ? " (" + def.tiers[ti - 1].need + " level" + (def.tiers[ti - 1].need > 1 ? "s" : "") + ")" : "") + " to unlock</p>") + '<div class="lv-grid">';
              L.forEach(function (l) {
                if (l.tier !== ti) return;
                var ok = T.open(l.i), s = T.stars(l.i);
                h += '<button type="button" class="lv' + (l.i === cur ? " cur" : "") + (s ? " done" : "") + '" data-lv="' + l.i + '"' + (ok ? "" : " disabled") + '>' +
                  '<span class="lv-n">' + (l.k + 1) + '</span><span class="lv-name">' + esc(l.name) + '</span><span class="lv-s" aria-label="' + s + ' of 3 stars">' + (ok ? starStr(s) : "Locked") + "</span></button>";
              });
              h += "</div></section>";
            });
            h += '</div>';
            var o = overlay(h, [{ label: "Close" }], "wide");
            $$("[data-lv]", o).forEach(function (b) { b.addEventListener("click", function () { sfx("tap"); o.remove(); pick(+b.getAttribute("data-lv")); }); });
            var c0 = $(".lv.cur", o); if (c0) setTimeout(function () { c0.focus({ preventScroll: true }); if (c0.scrollIntoView) c0.scrollIntoView({ block: "nearest" }); }, 40);
            return o;
          }
        };
        return T;
      },

      /* End-of-level card. o = { title, stars (0-3, or null when failed), html, near, rec (from track.record),
         next, retry, levels, extra: [{label, href|onClick}], level, score } */
      finish: function (o) {
        var won = o.stars != null && o.stars > 0, rec = o.rec || {}, nm = playerName(), h = "";
        h += '<h3>' + esc(o.title || (won ? "Level complete" : "Not quite")) + (nm && (won || o.count) ? '<span class="pg-nm">' + (won ? "Nice work, " : "Good run, ") + esc(nm) + "</span>" : "") + "</h3>";
        if (o.stars != null) {
          h += '<p class="pg-stars" aria-label="' + o.stars + ' of 3 stars">';
          for (var i = 0; i < 3; i++) h += '<span class="' + (i < o.stars ? "on" : "") + '" style="--d:' + (0.15 + i * 0.22) + 's">\u2605</span>';
          h += "</p>";
          if (rec.better && rec.prev) h += '<p class="pg-tag">New best for this level</p>';
        }
        if (o.count != null) h += '<p class="pg-count"><b data-to="' + (+o.count || 0) + '">0</b> ' + esc(o.countLabel || "") + "</p>";
        if (o.newBest) h += '<p class="pg-tag best">New personal best!</p>';
        if (o.near) h += '<p class="pg-near">' + o.near + "</p>";
        if (o.html) h += o.html;
        if (rec.newTier) h += '<p class="pg-unlock">Unlocked: <b>' + esc(rec.newTier) + "</b> levels</p>";
        if (rec.rankUp) h += '<p class="pg-unlock rank">New rank: <b>' + esc(rec.rankUp) + "</b></p>";
        var btns = [];
        if (o.next) btns.push({ label: won ? "Next level" : "Skip to next", primary: won, onClick: o.next });
        if (o.retry) btns.push({ label: won ? (o.stars < 3 ? "Go for 3 stars" : "Play again") : "Try again", primary: !btns.length, onClick: o.retry });
        if (o.levels) btns.push({ label: "Levels", onClick: o.levels });
        (o.extra || []).forEach(function (b) { btns.push(b); });
        var el = overlay(h, btns, "end" + (won ? " won" : " lost"));
        var foot = document.createElement("div"); foot.className = "pg-end-foot";
        foot.innerHTML = (nm ? "" : '<form class="pg-name"><label for="pg-name-in">Put your name on your scores?</label><span><input id="pg-name-in" maxlength="40" autocomplete="nickname" placeholder="Optional"><button class="btn btn-sm btn-ghost" type="submit">Save</button></span><small>Saved only on this device.</small></form>') +
          '<button type="button" class="linkish" data-hi>Say hi to Sanjeev</button>';
        $(".stage-msg-in", el).appendChild(foot);
        var nf = $(".pg-name", el);
        if (nf) nf.addEventListener("submit", function (e) {
          e.preventDefault(); var v = $("input", nf).value.trim().slice(0, 40); if (!v) return;
          SL.store("pg:name", v); paint(); sfx("good");
          nf.outerHTML = '<p class="pg-saved">Saved. Hi, ' + esc(v) + "!</p>";
        });
        $("[data-hi]", el).addEventListener("click", function () {
          var kept = el; el.remove();
          sayHi({ level: o.level, score: o.score, back: function () { view.appendChild(kept); } });
        });
        /* the score counts up, which feels better than it just appearing */
        var cn = $(".pg-count b", el);
        if (cn) {
          var to = +cn.getAttribute("data-to"), t0 = 0, dur = Math.min(1.2, 0.4 + to / 400);
          if (reduceMotion || !to) cn.textContent = to;
          else requestAnimationFrame(function step(t) {
            if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 1000 / dur), e2 = 1 - Math.pow(1 - k, 3);
            cn.textContent = Math.round(to * e2); if (k < 1) requestAnimationFrame(step); else if (o.newBest) { sfx("unlock"); confetti(60); }
          });
        }
        /* juice */
        if (won) {
          sfx("win"); buzz([18, 40, 18]);
          for (var s2 = 0; s2 < o.stars; s2++) (function (k) { setTimeout(function () { sfx("star", k); }, 250 + k * 220); })(s2);
          if (o.stars === 3 || rec.newTier || rec.rankUp) setTimeout(function () { confetti(rec.newTier || rec.rankUp ? 140 : 90); }, 300);
          if (rec.newTier || rec.rankUp) setTimeout(function () { sfx("unlock"); }, 950);
        } else if (o.count) { sfx("good"); } /* a run that scored something ends on a warm note, not a buzzer */
        else { sfx("fail"); buzz(40); }
        return el;
      },
      dispose: function () {
        alive = false; cancelAnimationFrame(rafId); clearTimeout(hudTimer);
        offs.forEach(function (f) { f(); }); offs = [];
        if (ro) ro.disconnect();
      }
    };
    return api;
  }

  /* ---------- open / close ---------- */
  function load(id) {
    if (factories[id]) return start(id);
    waiting = id;
    view.innerHTML = '<p class="stage-loading">Loading\u2026</p>';
    var sc = document.createElement("script");
    sc.src = base + id + ".js" + (ver ? "?" + ver : "");
    sc.onerror = function () { view.innerHTML = '<p class="stage-loading">This game could not load. Check your connection and try again.</p>'; };
    document.head.appendChild(sc);
  }
  function start(id) {
    waiting = null;
    if (cur) { cur.api.dispose(); if (cur.game.stop) cur.game.stop(); }
    view.innerHTML = ""; hud.innerHTML = ""; ctrl.innerHTML = ""; info.innerHTML = ""; fx.cv = null; fx.P.length = 0;
    var api = makeApi(id), game = factories[id](api) || {};
    cur = { api: api, game: game };
    if (game.start) game.start();
  }
  function open(id, btn) {
    var g = byId[id]; if (!g) return;
    curId = id; opener = btn || null;
    $("#stage-title").textContent = g.title;
    $("#stage-kind").textContent = g.kind;
    var pj = $("#stage-proj"); pj.hidden = !g.proj;
    if (g.proj) { pj.href = g.proj; pj.firstChild.nodeValue = "See the real project: " + g.label + " "; }
    /* people skip rules screens, so help stays folded away; each game teaches with short hints while you play */
    $("#stage-help").open = false;
    if (stage.showModal) { if (!stage.open) stage.showModal(); } else stage.setAttribute("open", "");
    document.documentElement.classList.add("stage-open");
    if (history.replaceState) history.replaceState(null, "", "#" + id);
    load(id);
  }
  function close() {
    if (cur) { cur.api.dispose(); if (cur.game.stop) cur.game.stop(); cur = null; }
    view.innerHTML = ""; fx.cv = null; fx.P.length = 0; cancelAnimationFrame(fx.raf); fx.raf = 0;
    document.documentElement.classList.remove("stage-open");
    if (stage.open && stage.close) stage.close(); else stage.removeAttribute("open");
    if (history.replaceState) history.replaceState(null, "", location.pathname);
    paint();
    if (opener) opener.focus({ preventScroll: true });
  }
  /* games redraw with new colours when the theme, blueprint or gold mode changes */
  if ("MutationObserver" in window) new MutationObserver(function () { if (cur && cur.game.theme) cur.game.theme(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-blueprint", "data-gold"] });
  stage.addEventListener("close", function () { if (cur) close(); });
  stage.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
  $("[data-close]", stage).addEventListener("click", close);
  $$("[data-game]").forEach(function (b) { b.addEventListener("click", function () { open(b.getAttribute("data-game"), b); }); });
  var hiBtn = $("#stage-hi");
  if (hiBtn) hiBtn.addEventListener("click", function () { var keep = $$(".stage-msg", view); keep.forEach(function (n) { n.remove(); }); sayHi({ back: function () { keep.forEach(function (n) { view.appendChild(n); }); } }); });

  window.PG = {
    register: function (id, factory) { factories[id] = factory; if (waiting === id && curId === id) start(id); },
    open: open, close: close,
    current: function () { return cur && cur.game; },
    stars: totalStars, rank: function () { return rankOf(totalStars()); }
  };

  /* deep link: playground.html#kart */
  var h = location.hash.slice(1);
  if (h && byId[h]) setTimeout(function () { open(h, $("[data-game='" + h + "']")); }, 60);
})();
