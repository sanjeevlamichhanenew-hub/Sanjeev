/* Playground shell: opens a game in a dialog and gives it a small API. Games live in assets/js/play/<id>.js */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var SL = window.SL || { say: function () {}, store: function () { return null; } };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var GAMES = JSON.parse($("#games-data").textContent), byId = {};
  GAMES.forEach(function (g) { byId[g.id] = g; });
  var stage = $("#stage"), view = $("#stage-view"), hud = $("#stage-hud"), ctrl = $("#stage-ctrl"), info = $("#stage-info");
  var ver = (($("script[src*='play/core.js']") || {}).src || "").split("?")[1] || "";
  var base = (($("script[src*='play/core.js']") || {}).src || "assets/js/play/core.js").replace(/core\.js.*$/, "");
  var factories = {}, waiting = null, cur = null, curId = null, opener = null;

  /* ---------- best scores ---------- */
  function bestGet(id) { var v = SL.store("best:" + id); return v == null ? null : JSON.parse(v); }
  function bestText(id) {
    var b = bestGet(id); if (!b) return "";
    return "Best: " + b.label;
  }
  function paintBest() { $$("[data-best]").forEach(function (n) { var t = bestText(n.getAttribute("data-best")); n.textContent = t; n.hidden = !t; }); }
  paintBest();

  /* ---------- API given to each game ---------- */
  function makeApi(id) {
    var offs = [], rafId = 0, paused = false, loopFn = null, last = 0, alive = true, ro = null;
    var api = {
      id: id, view: view, reduceMotion: reduceMotion, isTouch: window.matchMedia("(pointer: coarse)").matches,
      on: function (t, ev, fn, o) { t.addEventListener(ev, fn, o); offs.push(function () { t.removeEventListener(ev, fn, o); }); },
      hud: function (html) { hud.innerHTML = html; },
      info: function (html) { info.innerHTML = html; },
      controls: function (list) {
        ctrl.innerHTML = "";
        list.forEach(function (b) {
          var n = document.createElement("button");
          n.type = "button"; n.className = "btn btn-sm " + (b.primary ? "btn-primary" : "btn-ghost");
          n.textContent = b.label; if (b.id) n.id = b.id;
          n.addEventListener("click", function () { b.onClick(n); });
          ctrl.appendChild(n);
        });
      },
      color: function (name) { return getComputedStyle(document.documentElement).getPropertyValue("--" + name).trim(); },
      best: {
        get: function () { return bestGet(id); },
        /* mode "max" or "min"; label is what the card shows */
        set: function (value, label, mode) {
          var b = bestGet(id);
          var better = !b || (mode === "min" ? value < b.value : value > b.value);
          if (better) { SL.store("best:" + id, JSON.stringify({ value: value, label: label })); paintBest(); }
          return better;
        }
      },
      save: function (k, v) { if (v === undefined) { var r = SL.store("pg:" + id + ":" + k); return r == null ? null : JSON.parse(r); } SL.store("pg:" + id + ":" + k, JSON.stringify(v)); },
      say: function (m) { SL.say(m); },
      /* canvas with a fixed logical size that scales to fit the stage */
      canvas: function (W, H) {
        var cv = document.createElement("canvas"), ctx = cv.getContext("2d"), s = 1, dpr = 1;
        cv.className = "stage-canvas"; cv.tabIndex = 0; cv.setAttribute("role", "application");
        view.appendChild(cv);
        function fit() {
          var cw = view.clientWidth - 20, ch = (view.clientHeight || cw * H / W) - 20;
          s = Math.min(cw / W, ch / H); if (!isFinite(s) || s <= 0) s = 1;
          dpr = Math.min(window.devicePixelRatio || 1, 2);
          cv.style.width = Math.round(W * s) + "px"; cv.style.height = Math.round(H * s) + "px";
          cv.width = Math.round(W * s * dpr); cv.height = Math.round(H * s * dpr);
        }
        fit();
        if ("ResizeObserver" in window) { ro = new ResizeObserver(fit); ro.observe(view); }
        return {
          cv: cv, ctx: ctx, W: W, H: H,
          begin: function (bg) { ctx.setTransform(s * dpr, 0, 0, s * dpr, 0, 0); if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); } else ctx.clearRect(0, 0, W, H); },
          pt: function (ev) { var r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H }; }
        };
      },
      loop: function (fn) {
        loopFn = fn; last = 0;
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
      overlay: function (html, buttons) {
        $$(".stage-msg", view).forEach(function (n) { n.remove(); });
        var o = document.createElement("div"); o.className = "stage-msg";
        o.innerHTML = '<div class="stage-msg-in">' + html + '<div class="stage-msg-btns"></div></div>';
        var bb = $(".stage-msg-btns", o);
        (buttons || []).forEach(function (b, i) {
          var n = document.createElement(b.href ? "a" : "button");
          n.className = "btn btn-sm " + (b.primary ? "btn-primary" : "btn-ghost"); n.textContent = b.label;
          if (b.href) n.href = b.href; else { n.type = "button"; n.addEventListener("click", function () { o.remove(); if (b.onClick) b.onClick(); }); }
          bb.appendChild(n);
          if (i === 0) setTimeout(function () { n.focus({ preventScroll: true }); }, 30);
        });
        view.appendChild(o);
        return function () { o.remove(); };
      },
      dispose: function () {
        alive = false; cancelAnimationFrame(rafId);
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
    view.innerHTML = ""; hud.innerHTML = ""; ctrl.innerHTML = ""; info.innerHTML = "";
    var api = makeApi(id), game = factories[id](api) || {};
    cur = { api: api, game: game };
    if (game.start) game.start();
  }
  function open(id, btn) {
    var g = byId[id]; if (!g) return;
    curId = id; opener = btn || null;
    $("#stage-title").textContent = g.title;
    $("#stage-kind").textContent = g.kind;
    var pj = $("#stage-proj"); pj.href = g.proj; pj.firstChild.nodeValue = "See the real project: " + g.label + " ";
    $("#stage-help").open = !SL.store("seen:" + id);
    SL.store("seen:" + id, "1");
    if (stage.showModal) { if (!stage.open) stage.showModal(); } else stage.setAttribute("open", "");
    document.documentElement.classList.add("stage-open");
    if (history.replaceState) history.replaceState(null, "", "#" + id);
    load(id);
  }
  function close() {
    if (cur) { cur.api.dispose(); if (cur.game.stop) cur.game.stop(); cur = null; }
    view.innerHTML = "";
    document.documentElement.classList.remove("stage-open");
    if (stage.open && stage.close) stage.close(); else stage.removeAttribute("open");
    if (history.replaceState) history.replaceState(null, "", location.pathname);
    paintBest();
    if (opener) opener.focus({ preventScroll: true });
  }
  /* games redraw with new colours when the theme, blueprint or gold mode changes */
  if ("MutationObserver" in window) new MutationObserver(function () { if (cur && cur.game.theme) cur.game.theme(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-blueprint", "data-gold"] });
  stage.addEventListener("close", function () { if (cur) close(); });
  stage.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
  $("[data-close]", stage).addEventListener("click", close);
  $$("[data-game]").forEach(function (b) { b.addEventListener("click", function () { open(b.getAttribute("data-game"), b); }); });

  window.PG = {
    register: function (id, factory) { factories[id] = factory; if (waiting === id && curId === id) start(id); },
    open: open, close: close,
    current: function () { return cur && cur.game; }
  };

  /* deep link: playground.html#kart */
  var h = location.hash.slice(1);
  if (h && byId[h]) setTimeout(function () { open(h, $("[data-game='" + h + "']")); }, 60);
})();
