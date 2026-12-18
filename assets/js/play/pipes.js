/* Hydraulic Pipes: rotate pipe sections to route oil from the pump to the press cylinder before time runs out. */
PG.register("pipes", function (api) {
  "use strict";
  var LEVELS = [{ n: 4, t: 60 }, { n: 5, t: 80 }, { n: 5, t: 60 }, { n: 6, t: 100 }, { n: 7, t: 150 }];
  var N_ = 1, E_ = 2, S_ = 4, W_ = 8, DIRS = [[N_, -1, 0, S_], [E_, 0, 1, W_], [S_, 1, 0, N_], [W_, 0, -1, E_]];
  var NAMES = { 5: "straight", 10: "straight", 3: "elbow", 6: "elbow", 12: "elbow", 9: "elbow", 7: "tee", 11: "tee", 13: "tee", 14: "tee", 15: "cross" };
  var li = 0, n, tiles, pathIdx = [], r0, r1, moves, left, running = false, won = false, focusI = 0;
  var root = document.createElement("div"); root.className = "dom-game pp";
  api.view.appendChild(root);
  var wrap, gridEl, btns = [], pumpEl, cylEl;

  function rot(m) { return ((m << 1) | (m >> 3)) & 15; }
  function mask(t) { var m = t.base; for (var i = 0; i < t.r % 4; i++) m = rot(m); return m; }
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* random self-avoiding path from the left edge to the right edge */
  function makePath() {
    for (var tries = 0; tries < 400; tries++) {
      var a = Math.floor(Math.random() * n), b = Math.floor(Math.random() * n), seen = {}, path = [], steps = 0;
      var minLen = Math.round(n * 1.7);
      var dfs = function (r, c) {
        if (++steps > 4000) return false;
        seen[r + "," + c] = 1; path.push([r, c]);
        if (r === b && c === n - 1) { if (path.length >= minLen) return true; }
        else {
          var ds = shuffle(DIRS.slice());
          for (var i = 0; i < 4; i++) {
            var nr = r + ds[i][1], nc = c + ds[i][2];
            if (nr < 0 || nc < 0 || nr >= n || nc >= n || seen[nr + "," + nc]) continue;
            if (dfs(nr, nc)) return true;
          }
        }
        path.pop(); delete seen[r + "," + c]; return false;
      };
      if (dfs(a, 0)) return { path: path, a: a, b: b };
    }
    return null;
  }
  function dirBit(from, to) { var dr = to[0] - from[0], dc = to[1] - from[1]; return dr === -1 ? N_ : dr === 1 ? S_ : dc === 1 ? E_ : W_; }
  function generate() {
    var g = makePath(); r0 = g.a; r1 = g.b; pathIdx = g.path.map(function (p) { return p[0] * n + p[1]; });
    tiles = [];
    for (var i = 0; i < n * n; i++) tiles.push({ base: rnd([5, 3, 3, 6, 7, 10, 12, 9, 5, 11]), r: 0, deg: 0 });
    g.path.forEach(function (p, k) {
      var m = 0;
      m |= k === 0 ? W_ : dirBit(p, g.path[k - 1]);
      m |= k === g.path.length - 1 ? E_ : dirBit(p, g.path[k + 1]);
      tiles[p[0] * n + p[1]].base = m;
    });
    do { tiles.forEach(function (t) { t.r = Math.floor(Math.random() * 4); t.deg = t.r * 90; }); } while (flow().done);
  }
  function flow() {
    var on = {}, q = [], done = false;
    var s = r0 * n; if (mask(tiles[s]) & W_) { on[s] = 1; q.push(s); }
    while (q.length) {
      var i = q.shift(), r = Math.floor(i / n), c = i % n, m = mask(tiles[i]);
      if (r === r1 && c === n - 1 && (m & E_)) done = true;
      DIRS.forEach(function (d) {
        if (!(m & d[0])) return;
        var nr = r + d[1], nc = c + d[2]; if (nr < 0 || nc < 0 || nr >= n || nc >= n) return;
        var j = nr * n + nc; if (on[j] || !(mask(tiles[j]) & d[3])) return;
        on[j] = 1; q.push(j);
      });
    }
    return { on: on, done: done };
  }

  /* ---------- DOM ---------- */
  function pipeSvg(base) {
    var seg = "", ends = { 1: [50, 0], 2: [100, 50], 4: [50, 100], 8: [0, 50] };
    [1, 2, 4, 8].forEach(function (b) { if (base & b) seg += "M50 50L" + ends[b][0] + " " + ends[b][1]; });
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><path class="pp-wall" d="' + seg + '"/><path class="pp-oil" d="' + seg + '"/><circle class="pp-hub" cx="50" cy="50" r="13"/></svg>';
  }
  function build() {
    root.innerHTML = "";
    wrap = document.createElement("div"); wrap.className = "pp-wrap";
    wrap.style.setProperty("--n", n);
    pumpEl = document.createElement("div"); pumpEl.className = "pp-pump"; pumpEl.style.gridRow = (r0 + 1) + ""; pumpEl.style.gridColumn = "1";
    pumpEl.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path class="pp-wall" d="M60 50H100"/><path class="pp-oil" d="M60 50H100"/><circle class="pp-body" cx="40" cy="50" r="30"/><g class="pp-imp"><path d="M40 26V74M16 50H64M23 33L57 67M57 33L23 67"/></g><circle class="pp-hub2" cx="40" cy="50" r="7"/></svg><span>Pump</span>';
    cylEl = document.createElement("div"); cylEl.className = "pp-cyl"; cylEl.style.gridRow = (r1 + 1) + ""; cylEl.style.gridColumn = (n + 2) + "";
    cylEl.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path class="pp-wall" d="M0 50H30"/><path class="pp-oil" d="M0 50H30"/><rect class="pp-body" x="28" y="22" width="40" height="56" rx="6"/><rect class="pp-rod" x="66" y="42" width="24" height="16" rx="3"/><rect class="pp-ram" x="86" y="26" width="10" height="48" rx="2"/></svg><span>Press</span>';
    gridEl = document.createElement("div"); gridEl.className = "pp-grid";
    gridEl.setAttribute("role", "group"); gridEl.setAttribute("aria-label", "Pipe grid, " + n + " by " + n + ". Arrow keys move, Enter rotates.");
    btns = [];
    tiles.forEach(function (t, i) {
      var b = document.createElement("button"); b.type = "button"; b.className = "pp-tile"; b.tabIndex = i === focusI ? 0 : -1;
      b.innerHTML = pipeSvg(t.base); b.firstChild.style.transform = "rotate(" + t.deg + "deg)";
      b.addEventListener("click", function () { turn(i); });
      b.addEventListener("focus", function () { focusI = i; btns.forEach(function (x, k) { x.tabIndex = k === i ? 0 : -1; }); });
      gridEl.appendChild(b); btns.push(b);
    });
    wrap.appendChild(pumpEl); wrap.appendChild(gridEl); wrap.appendChild(cylEl);
    root.appendChild(wrap); fit(); paint();
  }
  function fit() {
    if (!wrap) return;
    var w = api.view.clientWidth - 24, h = api.view.clientHeight - 24;
    var cell = Math.floor(Math.min(w / (n + 2.4), h / n, 92));
    wrap.style.setProperty("--cell", Math.max(34, cell) + "px");
  }
  function label(i) {
    var t = tiles[i], m = mask(t), r = Math.floor(i / n), c = i % n, d = [];
    if (m & N_) d.push("up"); if (m & E_) d.push("right"); if (m & S_) d.push("down"); if (m & W_) d.push("left");
    return "Row " + (r + 1) + ", column " + (c + 1) + ": " + NAMES[t.base] + " pipe, open " + d.join(" and ") + (lastFlow.on[i] ? ", oil flowing" : "");
  }
  var lastFlow = { on: {}, done: false };
  function paint() {
    lastFlow = flow();
    btns.forEach(function (b, i) { b.classList.toggle("on", !!lastFlow.on[i]); b.setAttribute("aria-label", label(i)); });
    pumpEl.classList.toggle("on", running || won);
    cylEl.classList.toggle("on", lastFlow.done);
  }
  function turn(i) {
    if (!running) return;
    var t = tiles[i]; t.r = (t.r + 1) % 4; t.deg += 90; moves++;
    btns[i].firstChild.style.transform = "rotate(" + t.deg + "deg)";
    paint();
    if (lastFlow.done) win();
  }
  function win() {
    running = false; won = true; paint();
    var used = LEVELS[li].t - left, last = li === LEVELS.length - 1;
    var prev = api.save("t" + li), rec = prev == null || used < prev; if (rec) api.save("t" + li, +used.toFixed(1));
    var un = api.save("unlocked") || 0; if (li + 1 > un) api.save("unlocked", li + 1);
    api.best.set(li + 1, "Level " + (li + 1) + "/" + LEVELS.length, "max");
    setTimeout(function () {
      api.overlay("<h3>Press cylinder extended</h3><p class='big'>" + used.toFixed(1) + " s</p><p>" + moves + " turns." + (rec && prev != null ? " New best for this level." : prev != null ? " Best: " + prev.toFixed(1) + " s." : "") + "</p>" +
        (last ? "<p>That is the whole circuit. The real bamboo press turns a bottle jack into a press with a curved cam follower, and a thermal analysis kept its hydraulic fluid below 65 \u00b0C.</p>" : ""),
        last ? [{ label: "Play again", primary: true, onClick: function () { start(0, true); } }, { label: "See the press", href: "projects/bamboo-panel-machine.html" }]
             : [{ label: "Next level", primary: true, onClick: function () { start(li + 1, false); } }, { label: "New layout", onClick: function () { start(li, false); } }]);
    }, 650);
  }
  function lose() {
    running = false;
    api.overlay("<h3>Out of time</h3><p>Pressure built up and the relief valve opened. Try a fresh layout.</p>",
      [{ label: "Try again", primary: true, onClick: function () { start(li, false); } }]);
  }
  function start(i, intro) {
    li = i; n = LEVELS[i].n; left = LEVELS[i].t; moves = 0; won = false; focusI = 0;
    api.clearOverlay(); generate(); build();
    var go = function () { running = true; paint(); if (btns[0]) btns[0].focus({ preventScroll: true }); };
    if (intro) { running = false; api.overlay("<h3>Hydraulic Pipes</h3><p>Turn the pipe sections so oil can flow from the <b>pump</b> on the left to the <b>press cylinder</b> on the right. Pipes that carry oil turn blue.</p><p>Level " + (i + 1) + " of " + LEVELS.length + ": " + n + " \u00d7 " + n + ", " + LEVELS[i].t + " seconds.</p>", [{ label: "Start", primary: true, onClick: go }]); }
    else go();
  }
  function hud() {
    api.hud("<span>Level <b>" + (li + 1) + "/" + LEVELS.length + "</b></span><span>Time <b" + (left < 10 && running ? " style='color:#d64545'" : "") + ">" + Math.max(0, left).toFixed(0) + " s</b></span><span>Turns <b>" + moves + "</b></span>");
  }

  api.on(root, "keydown", function (e) {
    var i = btns.indexOf(document.activeElement); if (i < 0) return;
    var r = Math.floor(i / n), c = i % n, k = e.key;
    if (k === "ArrowLeft") c = Math.max(0, c - 1); else if (k === "ArrowRight") c = Math.min(n - 1, c + 1);
    else if (k === "ArrowUp") r = Math.max(0, r - 1); else if (k === "ArrowDown") r = Math.min(n - 1, r + 1);
    else return;
    e.preventDefault(); btns[r * n + c].focus();
  });
  if ("ResizeObserver" in window) { var ro = new ResizeObserver(fit); ro.observe(api.view); }

  api.info("<p>Click or tap a pipe section to turn it a quarter turn. On a keyboard, move with the arrow keys and press <kbd>Enter</kbd> to turn.</p><p>Connect the pump to the press cylinder before the timer runs out. Some sections are spare and do not need to be used. Five levels, each a little bigger.</p>");
  api.controls([
    { label: "New layout", onClick: function () { start(li, false); } },
    { label: "Levels", onClick: function () {
      var un = api.save("unlocked") || 0, b = [];
      LEVELS.forEach(function (L, i) { if (i <= un) b.push({ label: "Level " + (i + 1) + " (" + L.n + "\u00d7" + L.n + ")", primary: i === li, onClick: function () { start(i, false); } }); });
      running = false; api.overlay("<h3>Levels</h3><p>Finish a level to unlock the next.</p>", b);
    } }
  ]);
  return {
    start: function () {
      var un = api.save("unlocked") || 0; start(Math.min(un, LEVELS.length - 1), true);
      api.loop(function (dt) { if (running) { left -= dt; if (left <= 0) { left = 0; lose(); } } hud(); });
    },
    stop: function () { if (ro) ro.disconnect(); },
    debug: {
      state: function () { return { li: li, n: n, running: running, won: won, left: left, moves: moves, done: lastFlow.done }; },
      /* turn every tile until it matches the generated solution: used by tests */
      solve: function () { pathIdx.forEach(function (i) { var g = 0; while (mask(tiles[i]) !== tiles[i].base && g++ < 4) turn(i); }); return pathIdx.length; },
      tiles: function () { return tiles; }, flow: flow, turn: turn, rot: rot, mask: mask
    }
  };
});
