/* Workshop Slide Puzzle: slide the tiles to rebuild a photo from one of the projects. */
PG.register("slide", function (api) {
  "use strict";
  var PHOTOS = [
    { src: "puzzle-kart", label: "FireBall 2.0 go-kart, CAD model", proj: "projects/go-kart.html" },
    { src: "puzzle-injection", label: "Injection molding machine, finished", proj: "projects/injection-molding-machine.html" },
    { src: "puzzle-bamboo-cad", label: "Bamboo panel machine, CAD model", proj: "projects/bamboo-panel-machine.html" },
    { src: "puzzle-bamboo", label: "Bamboo panel machine, fabricated", proj: "projects/bamboo-panel-machine.html" },
    { src: "puzzle-gate", label: "Fin gate, front view closed", proj: "projects/fin-gate.html" }
  ];
  var n = api.save("n") || 3, pi = api.save("photo") || 0, nums = !!api.save("nums");
  var pos, blank, moves = 0, elapsed = 0, running = false, solved = false;
  var started = false;
  var root = document.createElement("div"); root.className = "dom-game sp";
  api.view.appendChild(root);
  var board, tiles = [], caption;

  function img(p) { return "assets/img/" + PHOTOS[p].src + ".webp"; }
  /* pos[k] = cell where tile k sits; tile n*n-1 is the gap */
  function neighbours(cell) {
    var r = Math.floor(cell / n), c = cell % n, out = [];
    if (r > 0) out.push(cell - n); if (r < n - 1) out.push(cell + n); if (c > 0) out.push(cell - 1); if (c < n - 1) out.push(cell + 1);
    return out;
  }
  function tileAt(cell) { for (var k = 0; k < pos.length; k++) if (pos[k] === cell) return k; return -1; }
  function isSolved() { for (var k = 0; k < pos.length; k++) if (pos[k] !== k) return false; return true; }
  function shuffle() {
    pos = []; for (var k = 0; k < n * n; k++) pos.push(k);
    blank = n * n - 1;
    var prev = -1, steps = n === 3 ? 160 : 420;
    do {
      for (var i = 0; i < steps; i++) {
        var opts = neighbours(pos[blank]).filter(function (c) { return c !== prev; });
        var cell = opts[Math.floor(Math.random() * opts.length)], k = tileAt(cell);
        prev = pos[blank]; pos[k] = pos[blank]; pos[blank] = cell;
      }
    } while (isSolved());
  }
  function build() {
    root.innerHTML = "";
    var wrap = document.createElement("div"); wrap.className = "sp-wrap";
    board = document.createElement("div"); board.className = "sp-board" + (nums ? " nums" : "");
    board.setAttribute("role", "group");
    board.setAttribute("aria-label", "Slide puzzle, " + n + " by " + n + ". Use the arrow keys to slide a tile into the gap.");
    board.tabIndex = 0;
    tiles = [];
    for (var k = 0; k < n * n; k++) {
      var t = document.createElement(k === blank ? "div" : "button");
      t.className = "sp-tile" + (k === blank ? " sp-gap" : "");
      t.style.backgroundImage = "url(" + img(pi) + ")";
      t.style.backgroundSize = n * 100 + "% " + n * 100 + "%";
      t.style.backgroundPosition = (k % n) / (n - 1) * 100 + "% " + Math.floor(k / n) / (n - 1) * 100 + "%";
      if (k === blank) t.setAttribute("aria-hidden", "true");
      else {
        t.type = "button"; t.tabIndex = -1;
        t.innerHTML = "<span>" + (k + 1) + "</span>";
        (function (k) { t.addEventListener("click", function () { press(k); }); })(k);
      }
      board.appendChild(t); tiles.push(t);
    }
    caption = document.createElement("p"); caption.className = "sp-cap"; caption.textContent = PHOTOS[pi].label;
    wrap.appendChild(board); wrap.appendChild(caption); root.appendChild(wrap);
    fit(); place();
  }
  function fit() {
    if (!board) return;
    var s = Math.floor(Math.min(api.view.clientWidth - 24, api.view.clientHeight - 56, 540));
    board.style.setProperty("--s", Math.max(220, s) + "px");
    board.style.setProperty("--n", n);
  }
  function place() {
    tiles.forEach(function (t, k) {
      var cell = pos[k];
      t.style.transform = "translate(" + (cell % n) * 100 + "%," + Math.floor(cell / n) * 100 + "%)";
      if (k !== blank) t.setAttribute("aria-label", "Tile " + (k + 1) + ", row " + (Math.floor(cell / n) + 1) + ", column " + (cell % n + 1));
    });
  }
  /* clicking a tile in the same row or column as the gap slides the whole run */
  function press(k) {
    if (!running) return;
    var g = pos[blank], c = pos[k], gr = Math.floor(g / n), gc = g % n, cr = Math.floor(c / n), cc = c % n;
    if (gr !== cr && gc !== cc) return;
    var step = gr === cr ? (cc > gc ? 1 : -1) : (cr > gr ? n : -n);
    if (c === g) return;
    while (pos[blank] !== c) { var next = pos[blank] + step; var t = tileAt(next); pos[t] = pos[blank]; pos[blank] = next; moves++; }
    started = true; place(); check();
  }
  function slide(dir) { /* dir: the direction a tile moves into the gap */
    var g = pos[blank], r = Math.floor(g / n), c = g % n, from = -1;
    if (dir === "left" && c < n - 1) from = g + 1; else if (dir === "right" && c > 0) from = g - 1;
    else if (dir === "up" && r < n - 1) from = g + n; else if (dir === "down" && r > 0) from = g - n;
    if (from >= 0) press(tileAt(from));
  }
  function check() {
    if (!isSolved()) return;
    running = false; solved = true; board.classList.add("done"); hud();
    var secs = elapsed;
    api.say("Solved in " + moves + " moves.");
    var key = "m" + n + "-" + pi, prev = api.save(key), rec = prev == null || moves < prev;
    if (rec) api.save(key, moves);
    api.best.set(n * 10000 - moves, n + "\u00d7" + n + " in " + moves + " moves", "max");
    setTimeout(function () {
      api.overlay("<h3>Solved</h3><p class='big'>" + moves + " moves</p><p>" + secs.toFixed(0) + " seconds" + (prev != null ? (rec ? ". New best for this photo." : ". Best: " + prev + " moves.") : ".") + "</p><p>" + PHOTOS[pi].label + ".</p>",
        [{ label: "Next photo", primary: true, onClick: function () { pi = (pi + 1) % PHOTOS.length; api.save("photo", pi); start(); } },
         n === 3 ? { label: "Try 4 \u00d7 4", onClick: function () { setN(4); } } : { label: "Shuffle again", onClick: start },
         { label: "See the project", href: PHOTOS[pi].proj }]);
    }, 700);
  }
  function start() {
    api.clearOverlay(); solved = false; started = false; moves = 0; elapsed = 0; shuffle(); build(); running = true;
    board.focus({ preventScroll: true });
  }
  function setN(v) { n = v; api.save("n", n); start(); setButtons(); }
  function setButtons() {
    [3, 4].forEach(function (v) { var b = document.getElementById("sp-" + v); if (b) { b.className = "btn btn-sm " + (n === v ? "btn-primary" : "btn-ghost"); b.setAttribute("aria-pressed", String(n === v)); } });
    var nb = document.getElementById("sp-num"); if (nb) nb.setAttribute("aria-pressed", String(nums));
  }
  function hud() {
    api.hud("<span><b>" + n + "\u00d7" + n + "</b></span><span>Moves <b>" + moves + "</b></span><span>Time <b>" + elapsed.toFixed(0) + " s</b></span>");
  }

  api.on(root, "keydown", function (e) {
    var map = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
    if (!map[e.key]) return; e.preventDefault(); slide(map[e.key]);
  });
  if ("ResizeObserver" in window) { var ro = new ResizeObserver(fit); ro.observe(api.view); }

  api.info("<p>Tap a tile next to the gap to slide it. Tapping a tile further along the same row or column slides the whole run. With a keyboard, focus the board and use the arrow keys: the tile moves in the direction of the arrow.</p><p>The photos come from my projects. Turn on numbers if you get stuck.</p>");
  api.controls([
    { id: "sp-3", label: "3 \u00d7 3", onClick: function () { setN(3); } },
    { id: "sp-4", label: "4 \u00d7 4", onClick: function () { setN(4); } },
    { label: "Photo", onClick: function () {
      api.overlay("<h3>Pick a photo</h3><p>Each one is from a project on this site.</p>", PHOTOS.map(function (p, i) {
        return { label: p.label, primary: i === pi, onClick: function () { pi = i; api.save("photo", pi); start(); } };
      }));
    } },
    { id: "sp-num", label: "Numbers", onClick: function () { nums = !nums; api.save("nums", nums ? 1 : 0); if (board) board.classList.toggle("nums", nums); setButtons(); } },
    { label: "Shuffle", onClick: start }
  ]);
  return {
    start: function () {
      setButtons(); start();
      /* the clock starts with the first move and stops while a message covers the board */
      api.loop(function (dt) { if (running && started && !api.view.querySelector(".stage-msg")) elapsed += dt; if (running) hud(); });
    },
    stop: function () { if (ro) ro.disconnect(); },
    debug: {
      state: function () { return { n: n, moves: moves, solved: solved, pos: pos.slice(), blank: blank }; },
      /* put every tile home (tests only) */
      solveTo: function () { pos = []; for (var k = 0; k < n * n; k++) pos.push(k); place(); check(); },
      press: press, slide: slide
    }
  };
});
