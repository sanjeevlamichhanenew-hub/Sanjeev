/* Gear Train: place gears so the motor drives the output at the target speed and direction.
   Very hard and Expert levels: design a reverted compound gearbox and a planetary gearset by tooth count. */
PG.register("gear-train", function (api) {
  "use strict";
  var W = 900, H = 560, BOARD = 440, M = 2;          // module: pitch radius = M * teeth
  var SIZES = [10, 15, 20, 30, 40], MOTOR_RPM = 60, TOL = 3;
  var HUES = ["#2f80ed", "#f2994a", "#14b8a6", "#8b5cf6", "#ec4899"];
  var lv;
  /* on a tall phone the board, its two text lines and the tray are shown as separate, larger pieces */
  function regions() {
    if (!lv) return { w: 600, h: 900, regions: [{ src: [0, 0, W, H], dst: [0, 0, 600, 373] }] };
    var out = [], y = 0;
    if (lv.type === "puz") {
      var xs = lv.pegs.map(function (p) { return p.x; }), ys = lv.pegs.map(function (p) { return p.y; });
      var x0 = Math.max(0, Math.min.apply(null, xs) - 115), x1 = Math.min(W, Math.max.apply(null, xs) + 115);
      var y0 = Math.max(0, Math.min.apply(null, ys) - 105), y1 = Math.min(BOARD - 36, Math.max.apply(null, ys) + 105);
      var bw = 600, bh = bw * (y1 - y0) / (x1 - x0);
      if (bh > 600) { bh = 600; bw = bh * (x1 - x0) / (y1 - y0); }
      out.push({ src: [x0, y0, x1 - x0, y1 - y0], dst: [(600 - bw) / 2, 0, bw, bh] }); y = bh + 6;
      out.push({ src: [0, BOARD - 38, 450, 36], dst: [0, y, 600, 48] }); y += 48;
      out.push({ src: [450, BOARD - 38, 450, 36], dst: [0, y, 600, 48] }); y += 52;
      out.push({ src: [20, BOARD, 860, H - BOARD], dst: [0, y, 600, 84] }); y += 84;
    } else {
      out.push({ src: [0, 0, 606, BOARD], dst: [0, 0, 600, 436] }); y = 440;
      out.push({ src: [606, 0, 294, 330], dst: [109, y, 382, 429] }); y += 433;
      out.push({ src: [0, 452, 680, 100], dst: [0, y, 600, 88] }); y += 92;
      out.push({ src: [690, 466, 204, 76], dst: [198, y, 204, 76] }); y += 80;
    }
    return { w: 600, h: y, regions: out };
  }
  var c = api.canvas(W, H, { regions: regions }), ctx = c.ctx, P = api.pal();
  var R = function (n) { return n * M; };
  var at = function (p, r1, r2, deg) { var a = deg * Math.PI / 180, d = r1 + r2; return { x: p.x + d * Math.cos(a), y: p.y + d * Math.sin(a) }; };
  var bridge = function (p1, r1, p2, r2, r3, side) {
    var a = r1 + r3, b = r2 + r3, dx = p2.x - p1.x, dy = p2.y - p1.y, d = Math.hypot(dx, dy);
    var x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(a * a - x * x, 0));
    return { x: p1.x + (x * dx - side * h * dy) / d, y: p1.y + (x * dy + side * h * dx) / d };
  };
  var gcd = function (a, b) { while (b) { var t = b; b = a % b; a = t; } return a; };
  var fmt = function (v, d) { return (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d); };

  /* ---------- puzzle levels (Easy and Hard) ---------- */
  function puzzles() {
    var L = [], m, a, b, o, c1, c2;
    m = { x: 300, y: 220 }; o = at(m, R(20), R(40), 0);
    L.push({ key: "p1", name: "First mesh", out: 1, note: "The motor gear is fixed. Pick the output gear that fits.", pegs: [m, o], fixed: { 0: 20 }, target: { rpm: 30, dir: -1 } });
    m = { x: 240, y: 220 }; a = at(m, R(20), R(30), 0); o = at(a, R(30), R(20), 0);
    L.push({ key: "p2", name: "The idler", out: 2, note: "A gear in the middle flips the direction back. It does not change the speed.", pegs: [m, a, o], fixed: { 0: 20 }, target: { rpm: 60, dir: 1 } });
    m = { x: 330, y: 260 }; o = at(m, R(40), R(20), -20);
    L.push({ key: "p3", name: "Speed it up", out: 1, note: "A big driver on a small output gear makes it spin faster.", pegs: [m, o], fixed: { 1: 20 }, target: { rpm: 120, dir: -1 } });
    m = { x: 200, y: 330 }; a = at(m, R(15), R(40), -50); o = at(a, R(40), R(10), 15);
    L.push({ key: "p4", name: "Around the corner", out: 2, note: "Gears do not have to sit in a straight line.", pegs: [m, a, o], fixed: { 0: 15 }, target: { rpm: 90, dir: 1 } });
    m = { x: 330, y: 220 }; o = at(m, R(10), R(40), 0);
    L.push({ key: "p5", name: "Pick a pair", out: 1, note: "Both gears are yours to choose. Several pairs fit, only one gives the right speed.", pegs: [m, o], fixed: {}, target: { rpm: 15, dir: -1 } });
    m = { x: 220, y: 230 }; a = at(m, R(20), R(30), 50); b = at(a, R(30), R(30), -15); o = at(b, R(30), R(20), -60);
    c1 = bridge(m, R(20), o, R(20), R(40), 1);
    L.push({ key: "p6", name: "Two routes", out: 3, note: "There are two ways to reach the output. If both are filled and they disagree, the train jams.", pegs: [m, a, b, o, c1], fixed: { 0: 20, 3: 20 }, target: { rpm: 60, dir: -1 } });
    m = { x: 150, y: 300 }; a = at(m, R(10), R(40), -35); b = at(a, R(40), R(15), 10); c1 = at(b, R(15), R(20), 40); o = at(c1, R(20), R(30), -25);
    L.push({ key: "p7", name: "Slow and steady", out: 4, note: "A long chain. Only the first and last gear decide the speed.", pegs: [m, a, b, c1, o], fixed: { 0: 10 }, target: { rpm: 20, dir: 1 } });
    m = { x: 180, y: 300 }; a = at(m, R(15), R(30), -40); b = at(a, R(30), R(30), 20); o = at(b, R(30), R(20), -30);
    c1 = { x: a.x + 30, y: a.y + 150 }; c2 = { x: b.x + 90, y: b.y - 120 };
    L.push({ key: "p8", name: "Decoys", out: 3, note: "Some pegs are traps. Gears that crash into each other turn red.", pegs: [m, a, b, o, c1, c2], fixed: { 0: 15 }, target: { rpm: 45, dir: -1 } });
    m = { x: 200, y: 220 }; a = at(m, R(20), R(20), 60); b = at(a, R(20), R(30), 0); o = at(b, R(30), R(15), -55);
    c1 = bridge(m, R(20), o, R(15), R(40), 1);
    L.push({ key: "p9", name: "Reverse it", out: 3, note: "Same idea, two routes, and the output gear is yours to choose.", pegs: [m, a, b, o, c1], fixed: { 0: 20 }, target: { rpm: 80, dir: 1 } });
    m = { x: 140, y: 240 }; a = at(m, R(15), R(30), 35); b = at(a, R(30), R(15), -30); c1 = at(b, R(15), R(30), 25); o = at(c1, R(30), R(20), -35);
    c2 = bridge(b, R(15), o, R(20), R(40), 1);
    L.push({ key: "p10", name: "Final drive", out: 4, note: "The FireBall go-kart's chain drive in gear form: hit 45 rpm in the right direction.", pegs: [m, a, b, c1, o, c2], fixed: { 0: 15 }, target: { rpm: 45, dir: 1 } });
    L.forEach(function (l) { l.type = "puz"; });
    return L;
  }
  function goldLevel() {
    var ring = [], cx = 450, cy = 220, n = 7, rr = R(20), Rr = (2 * rr) / (2 * Math.sin(Math.PI / n));
    for (var k = 0; k < n; k++) ring.push({ x: cx + Rr * Math.cos(2 * Math.PI * k / n - Math.PI / 2), y: cy + Rr * Math.sin(2 * Math.PI * k / n - Math.PI / 2) });
    return { type: "puz", key: "gold", name: "Golden ring (secret)", note: "Seven pegs in a closed loop. An odd loop of gears can never turn. Leave a gap.", pegs: ring, fixed: { 0: 20 }, out: 3, target: { rpm: 60, dir: -1 }, gold: true };
  }

  /* ---------- designer levels (Very hard and Expert) ---------- */
  var MODS = [1, 1.25, 1.5, 2, 2.5, 3];
  var DESIGN = [
    { type: "comp", key: "c1", name: "Reverted gearbox", target: 9, min: 12, start: [20, 40, 20, 40],
      note: "Two gear pairs with the output shaft in line with the input, like a lathe headstock. Both pairs share one centre distance, so gear 1 + gear 2 must equal gear 3 + gear 4. Hit a 9 : 1 reduction." },
    { type: "comp", key: "c2", name: "No undercut", target: 7.25, min: 17, start: [20, 40, 20, 40],
      note: "Every gear now needs at least 17 teeth, so the 20\u00b0 teeth are not undercut. Hit 7.25 : 1." },
    { type: "comp", key: "c3", name: "Bored housing", target: 13.5, min: 17, C: 100, start: [30, 70, 30, 70],
      note: "The housing bores are already machined 100 mm apart and the gears are module 2, so gear 1 + gear 2 = 100 and gear 3 + gear 4 = 100. Hit 13.5 : 1." },
    { type: "plan", key: "e1", name: "Planetary set", target: 4.2, start: [24, 24, 3, 3],
      note: "Sun in, ring fixed, carrier out, so the ratio is 1 + ring / sun. The ring has sun + 2 \u00d7 planet teeth. The planets must space evenly around the sun and must not hit each other. Hit 4.2 : 1." },
    { type: "plan", key: "e2", name: "Hunting tooth", target: 4.6, nFix: 3, hunt: true, start: [24, 30, 3, 3],
      note: "Three planets. Pick a sun and planet with no common factor, so every tooth meets every other tooth and wear spreads evenly. Hit 4.6 : 1." },
    { type: "plan", key: "e3", name: "Fit the housing", target: 5.5, size: { T: 80, b: 20, allow: 200, D: 200 }, start: [24, 30, 3, 3],
      note: "80 N\u00b7m comes in on the sun and the face width is 20 mm. Keep the sun tooth bending stress at 200 MPa or less (Lewis equation) and the ring pitch diameter at 200 mm or less. The module is yours to pick. Hit 5.5 : 1." }
  ];
  /* Lewis form factor Y, 20\u00b0 full depth (Shigley table 14-2) */
  var YT = [[12, .245], [13, .261], [14, .277], [15, .290], [16, .296], [17, .303], [18, .309], [19, .314], [20, .322], [21, .328], [22, .331], [24, .337], [26, .346], [28, .353], [30, .359], [34, .371], [38, .384], [43, .397], [50, .409], [60, .422], [75, .435], [100, .447], [150, .460], [300, .472]];
  function lewisY(N) { for (var i = 1; i < YT.length; i++) if (N <= YT[i][0]) { var a = YT[i - 1], b = YT[i]; return a[1] + (b[1] - a[1]) * (N - a[0]) / (b[0] - a[0]); } return YT[YT.length - 1][1]; }

  var PZ = puzzles(), LV = PZ.concat(DESIGN);
  var T = api.track({ tiers: [
    { name: "Easy", note: "Mesh gears to hit a speed and direction. Fewest moves earns 3 stars.", need: 4, levels: PZ.slice(0, 5) },
    { name: "Hard", note: "Two routes, decoys and longer chains.", need: 4, levels: PZ.slice(5) },
    { name: "Very hard", note: "Design a two stage reverted gearbox by tooth count.", need: 2, levels: DESIGN.slice(0, 3) },
    { name: "Expert", note: "Design a planetary gearset that would pass a design review.", levels: DESIGN.slice(3) }
  ] });
  /* carry over progress from the old single-track version */
  (function () {
    var old = api.save("unlocked");
    if (old && !api.save("migrated")) { for (var i = 0; i < Math.min(old, PZ.length); i++) if (!T.passed(i)) T.record(i, 1); api.save("migrated", 1); }
  })();
  var GOLD = window.SL && SL.store("gearSecret") === "1" ? goldLevel() : null;

  var li = T.resume(), lv = LV[li], st = null, won = false, res = null;

  function load(i, intro) {
    li = i; lv = i === "gold" ? GOLD : LV[i]; api.clearOverlay(); won = false; sel = 0; drag = null; theta = 0; hold = null; flash = 0;
    if (lv.type === "puz") {
      st = { gears: lv.pegs.map(function () { return null; }), locked: {}, outIdx: lv.out, moves: 0, par: parOf(lv) };
      Object.keys(lv.fixed).forEach(function (k) { st.gears[k] = lv.fixed[k]; st.locked[k] = true; });
      solve();
    } else {
      st = { v: lv.start.slice(), fields: fieldsFor(lv) };
      if (lv.nFix) st.v[2] = lv.nFix;
      evaluate();
    }
    if (c.relayout) c.relayout();
    buildBg(); hudUpd();
    if (intro) {
      var tgt = lv.type === "puz" ? lv.target.rpm + " rpm, " + (lv.target.dir > 0 ? "clockwise" : "counter-clockwise") : lv.target + " : 1";
      api.overlay("<h3>" + (lv.gold ? "Secret level" : T.label(li)) + ": " + lv.name + "</h3><p>" + lv.note + "</p><p><b>Target: " + tgt + "</b></p>" +
        (lv.type === "puz" && api.save("mv-" + lv.key) ? "<p>Your best here: " + api.save("mv-" + lv.key) + " moves.</p>" : ""),
        [{ label: "Start", primary: true, onClick: function () { c.cv.focus({ preventScroll: true }); } }, { label: "Levels", onClick: showMap }]);
    }
  }
  function showMap() { T.map(typeof li === "number" ? li : -1, function (i) { load(i, true); }); }

  /* ---------- puzzle simulation ---------- */
  function analyse(L, g) {
    var n = g.length, i, j, r = { w: [], ph: [], col: [], jam: false, coll: false, mesh: [] };
    for (i = 0; i < n; i++) { r.w.push(null); r.col.push(false); }
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      if (!g[i] || !g[j]) continue;
      var d = Math.hypot(L.pegs[i].x - L.pegs[j].x, L.pegs[i].y - L.pegs[j].y), s = R(g[i]) + R(g[j]);
      if (Math.abs(d - s) <= TOL) r.mesh.push([i, j]);
      else if (d < s + 2 * M + 4) { r.col[i] = r.col[j] = true; r.coll = true; }
    }
    if (g[0]) {
      r.w[0] = MOTOR_RPM; r.ph[0] = { c: 0, s: 1 };
      var q = [0];
      while (q.length) {
        var a = q.shift();
        for (var k = 0; k < r.mesh.length; k++) {
          var m = r.mesh[k], b = m[0] === a ? m[1] : m[1] === a ? m[0] : -1; if (b < 0) continue;
          var wb = -r.w[a] * g[a] / g[b];
          if (r.w[b] === null) {
            r.w[b] = wb;
            var pa = L.pegs[a], pb = L.pegs[b], phi = Math.atan2(pb.y - pa.y, pb.x - pa.x), kk = g[a] / g[b], pB = 2 * Math.PI / g[b];
            r.ph[b] = { c: phi + Math.PI + pB / 2 - (r.ph[a].c - phi) * kk, s: -r.ph[a].s * kk };
            q.push(b);
          } else if (Math.abs(r.w[b] - wb) > 1e-6) { r.jam = true; r.col[a] = r.col[b] = true; }
        }
      }
    }
    var wo = r.w[L.out];
    r.ok = !r.jam && !r.coll && wo !== null && Math.abs(wo - L.target.rpm * L.target.dir) < 0.01;
    return r;
  }
  /* fewest gears the player has to place: brute force over the free pegs */
  var parCache = {};
  function parOf(L) {
    if (parCache[L.key] != null) return parCache[L.key];
    var free = [], g = L.pegs.map(function () { return null; }), best = 99;
    Object.keys(L.fixed).forEach(function (k) { g[k] = L.fixed[k]; });
    L.pegs.forEach(function (p, i) { if (L.fixed[i] == null) free.push(i); });
    (function rec(k, placed) {
      if (placed >= best) return;
      if (k === free.length) { if (analyse(L, g).ok) best = placed; return; }
      g[free[k]] = null; rec(k + 1, placed);
      for (var s = 0; s < SIZES.length; s++) { g[free[k]] = SIZES[s]; rec(k + 1, placed + 1); }
      g[free[k]] = null;
    })(0, 0);
    return (parCache[L.key] = best);
  }
  function solve() {
    var hadColl = res && (res.coll || res.jam);
    res = analyse(lv, st.gears);
    if ((res.coll || res.jam) && !hadColl) { api.sfx("bad"); api.buzz(30); }
    if (res.ok && !won) {
      won = true; api.sfx("good");
      var op = lv.pegs[st.outIdx]; c.burst(op.x, op.y, { n: 26, colors: [P.good, P.hi, P.acc] });
      setTimeout(win, 750);
    }
  }
  /* realistic targets: a spare move still earns 3 stars */
  function puzStars() { return st.moves <= st.par + 1 ? 3 : st.moves <= st.par + 3 ? 2 : 1; }
  function win() {
    if (!won) return;
    var g = st.gears, s = puzStars(), rec = lv.gold ? {} : T.record(li, s), nx = lv.gold ? -1 : T.next(li);
    var pb = api.save("mv-" + lv.key), nb = pb != null && st.moves < pb; if (pb == null || st.moves < pb) api.save("mv-" + lv.key, st.moves);
    api.best.set(T.levels.reduce(function (a, l) { return a + T.stars(l.i); }, 0), "\u2605 " + T.levels.reduce(function (a, l) { return a + T.stars(l.i); }, 0), "max");
    api.finish({
      title: lv.gold ? "Golden ring solved" : T.label(li) + " complete", stars: s, rec: rec, level: lv.name, score: s + " stars",
      html: "<p>" + MOTOR_RPM + " rpm \u00d7 " + g[0] + "T / " + g[st.outIdx] + "T = <b>" + lv.target.rpm + " rpm</b>, " + (lv.target.dir > 0 ? "clockwise" : "counter-clockwise") + ".</p><p>Moves: <b>" + st.moves + "</b>" + (pb != null && !nb ? ". Your best: " + pb + "." : ".") + "</p>", newBest: nb,
      near: s < 3 ? "Solve it in " + (st.par + 1) + " moves or fewer for 3 stars." : "",
      next: nx >= 0 ? function () { load(nx, true); } : null,
      retry: function () { load(li, true); }, levels: showMap
    });
  }

  /* ---------- designer maths ---------- */
  function fieldsFor(L) {
    if (L.type === "comp") return [
      { label: "Gear 1 (input)", min: L.min, max: 100 }, { label: "Gear 2", min: L.min, max: 100 },
      { label: "Gear 3", min: L.min, max: 100 }, { label: "Gear 4 (output)", min: L.min, max: 100 }];
    return [{ label: "Sun teeth", min: 12, max: 100 }, { label: "Planet teeth", min: 12, max: 100 },
      { label: "Planets", min: 2, max: 6, fixed: !!L.nFix }, { label: "Module (mm)", min: 0, max: MODS.length - 1, mods: true, hide: !L.size }];
  }
  var ev = null;
  function evaluate() {
    var v = st.v, ch = [], r, x;
    if (lv.type === "comp") {
      r = (v[1] / v[0]) * (v[3] / v[2]);
      var lo = Math.min.apply(null, v);
      ch.push({ t: "Every gear has " + lv.min + " teeth or more", ok: lo >= lv.min, v: "smallest " + lo });
      if (lv.C) ch.push({ t: "Both pairs fit the 100 mm bores", ok: v[0] + v[1] === 100 && v[2] + v[3] === 100, v: (v[0] + v[1]) + " and " + (v[2] + v[3]) + " of 100" });
      else ch.push({ t: "Output shaft lines up with input", ok: v[0] + v[1] === v[2] + v[3], v: (v[0] + v[1]) + " vs " + (v[2] + v[3]) });
    } else {
      var Ns = v[0], Np = v[1], n = v[2], m = lv.size ? MODS[v[3]] : 2, Nr = Ns + 2 * Np;
      r = 1 + Nr / Ns;
      ch.push({ t: "Sun and planets have 17 teeth or more", ok: Ns >= 17 && Np >= 17, v: "smallest " + Math.min(Ns, Np) });
      x = (Ns + Nr) / n;
      ch.push({ t: "Planets space evenly", ok: Math.abs(x - Math.round(x)) < 1e-9, v: "(sun + ring) / planets = " + fmt(x, Number.isInteger(x) ? 0 : 2) });
      x = (Ns + Np) * Math.sin(Math.PI / n) - (Np + 2);
      ch.push({ t: "Planet tips clear each other", ok: x > 0, v: (x > 0 ? "" : "overlap ") + fmt(Math.abs(x) * m, 1) + " mm" });
      if (lv.hunt) ch.push({ t: "Hunting tooth: no common factor", ok: gcd(Ns, Np) === 1, v: "common factor " + gcd(Ns, Np) });
      if (lv.size) {
        var Ft = 2 * lv.size.T * 1000 / (n * m * Ns), sig = Ft / (lv.size.b * m * lewisY(Ns));
        ch.push({ t: "Sun tooth stress, 200 MPa max", ok: sig <= lv.size.allow, v: Math.round(sig) + " MPa" });
        ch.push({ t: "Ring fits: 200 mm across max", ok: m * Nr <= lv.size.D, v: fmt(m * Nr, 0) + " mm" });
      }
    }
    var err = Math.abs(r - lv.target) / lv.target;
    ch.push({ t: "Ratio within 1% of " + lv.target + " : 1", ok: err < 0.01, v: fmt(r, 3) + " : 1" });
    ev = { r: r, err: err, checks: ch, ok: ch.every(function (k) { return k.ok; }) };
    return ev;
  }
  function designStars() { return ev.err < 0.002 ? 3 : ev.err < 0.005 ? 2 : 1; }
  function check() {
    if (won) return;
    evaluate();
    if (!ev.ok) { api.sfx("bad"); api.buzz(50); api.shake(); flash = 1.2; api.say("Not yet: " + ev.checks.filter(function (k) { return !k.ok; }).map(function (k) { return k.t; }).join(", ")); return; }
    won = true; var s = designStars(), rec = T.record(li, s), nx = T.next(li), v = st.v;
    api.best.set(T.levels.reduce(function (a, l) { return a + T.stars(l.i); }, 0), "\u2605 " + T.levels.reduce(function (a, l) { return a + T.stars(l.i); }, 0), "max");
    var desc = lv.type === "comp" ? v[0] + "T, " + v[1] + "T, " + v[2] + "T and " + v[3] + "T" :
      "Sun " + v[0] + "T, planets " + v[1] + "T \u00d7 " + v[2] + ", ring " + (v[0] + 2 * v[1]) + "T" + (lv.size ? ", module " + MODS[v[3]] : "");
    api.sfx("good"); c.burst(300, 220, { n: 40, colors: [P.good, P.hi, P.acc, P.part] });
    setTimeout(function () {
      api.finish({
        title: "Design passes review", stars: s, rec: rec, level: lv.name, score: fmt(ev.r, 3) + " : 1",
        html: "<p>" + desc + " gives <b>" + fmt(ev.r, 3) + " : 1</b>, " + fmt(ev.err * 100, 2) + "% from the target.</p>",
        near: s < 3 ? "Get within 0.2% for 3 stars." : "",
        next: nx >= 0 ? function () { load(nx, true); } : null, retry: function () { load(li, true); }, levels: showMap
      });
    }, 500);
  }
  function setField(f, val) {
    var F = st.fields[f]; if (!F || F.fixed || F.hide || won) return;
    var nv = Math.max(F.min, Math.min(F.max, val)); if (nv === st.v[f]) return;
    st.v[f] = nv; evaluate(); hudUpd(); api.sfx("tick");
  }

  /* ---------- drawing helpers ---------- */
  var paths = {}, nPaths = 0;
  function gearPath(n, r, h, internal) {
    var key = n + ":" + r.toFixed(1) + ":" + h.toFixed(1) + (internal ? "i" : "");
    if (paths[key]) return paths[key];
    if (nPaths > 80) { paths = {}; nPaths = 0; }
    var p = new Path2D(), step = 2 * Math.PI / n, tip = internal ? r - h : r + h * 1.1, root = internal ? r + h * 1.25 : r - h * 1.35, first = true;
    for (var k = 0; k < n; k++) {
      [[-0.27, root], [-0.14, tip], [0.14, tip], [0.27, root]].forEach(function (f) {
        var a = k * step + f[0] * step, x = f[1] * Math.cos(a), y = f[1] * Math.sin(a);
        if (first) { p.moveTo(x, y); first = false; } else p.lineTo(x, y);
      });
    }
    p.closePath();
    if (internal) { p.moveTo(r + h * 4, 0); p.arc(0, 0, r + h * 4, 0, Math.PI * 2, true); }
    nPaths++; return (paths[key] = p);
  }
  function tint(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }
  function gearHue(n) { var i = SIZES.indexOf(n); return HUES[i < 0 ? 0 : i]; }
  function drawGear(x, y, n, ang, fill, stroke, label, sub) {
    var p = gearPath(n, R(n), M);
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 2;
    ctx.fill(p); ctx.stroke(p);
    var r = R(n);
    ctx.beginPath(); ctx.arc(0, 0, Math.max(r * 0.28, 6), 0, 7); ctx.stroke();
    if (r >= 55) for (var k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(r * 0.58 * Math.cos(k * Math.PI / 2), r * 0.58 * Math.sin(k * Math.PI / 2), r * 0.13, 0, 7); ctx.stroke(); }
    ctx.restore();
    if (label) {
      ctx.fillStyle = P.ink; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(label, x, y - (sub ? 6 : 0));
      if (sub && R(n) >= 30) { ctx.font = "500 10px ui-monospace, monospace"; ctx.fillStyle = P.muted; ctx.fillText(sub, x, y + 8); }
    }
  }
  function arrow(x, y, r, dir, color) {
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2;
    var a0 = -Math.PI * 0.85, a1 = -Math.PI * 0.15;
    ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.stroke();
    var ea = dir > 0 ? a1 : a0, ex = x + r * Math.cos(ea), ey = y + r * Math.sin(ea), t = ea + (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(ex + 7 * Math.cos(t), ey + 7 * Math.sin(t));
    ctx.lineTo(ex + 5 * Math.cos(t + 2.2), ey + 5 * Math.sin(t + 2.2)); ctx.lineTo(ex + 5 * Math.cos(t - 2.2), ey + 5 * Math.sin(t - 2.2)); ctx.fill();
    ctx.restore();
  }
  function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  /* static background: grid and tray panel, redrawn only on resize or theme change */
  var bg = null;
  function buildBg() {
    if (!lv) return;
    bg = c.layer(); var b = bg.ctx;
    b.fillStyle = P.bg; b.fillRect(0, 0, W, H);
    b.strokeStyle = P.grid; b.lineWidth = 1; b.beginPath();
    for (var gx = 0; gx <= W; gx += 30) { b.moveTo(gx + 0.5, 0); b.lineTo(gx + 0.5, BOARD); }
    for (var gy = 0; gy <= BOARD; gy += 30) { b.moveTo(0, gy + 0.5); b.lineTo(W, gy + 0.5); }
    b.stroke();
    b.fillStyle = P.panel; b.fillRect(0, BOARD, W, H - BOARD);
    b.strokeStyle = P.line; b.beginPath(); b.moveTo(0, BOARD); b.lineTo(W, BOARD); b.stroke();
    if (lv.type !== "puz") { b.fillStyle = P.panel; b.fillRect(606, 0, W - 606, BOARD); b.beginPath(); b.moveTo(606, 0); b.lineTo(606, BOARD); b.stroke(); }
  }
  c.onfit = function () { buildBg(); };

  var tray = [];
  SIZES.forEach(function (n, i) { tray.push({ n: n, x: 110 + i * 170, y: 500 }); });
  var theta = 0, sel = 0, drag = null, pick = 0, focusRing = false, hold = null, flash = 0;

  function drawPuzzle() {
    var g = st.gears, r = res;
    var mp = lv.pegs[0], op = lv.pegs[st.outIdx];
    ctx.font = "600 11px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = P.ink; ctx.fillText("MOTOR " + MOTOR_RPM + " rpm", mp.x, mp.y + (g[0] ? R(g[0]) : 30) + 22);
    ctx.fillText("OUTPUT", op.x, op.y + (g[st.outIdx] ? R(g[st.outIdx]) : 30) + 22);
    lv.pegs.forEach(function (p, i) {
      var n = g[i];
      if (n) {
        var driven = r.w[i] !== null, ang = driven ? r.ph[i].c + r.ph[i].s * theta : 0, hue = gearHue(n);
        var okOut = i === st.outIdx && won;
        var fill = r.col[i] ? P.badSoft : okOut ? P.goodSoft : driven ? tint(hue, 0.28) : P.panel;
        var stroke = r.col[i] ? P.bad : okOut ? P.good : driven ? hue : P.muted;
        drawGear(p.x, p.y, n, ang, fill, stroke, n + "T", driven ? Math.round(Math.abs(r.w[i])) + " rpm" : "");
        if (st.locked[i]) { ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(p.x, p.y + R(n) * 0.28 + 2, 3, 0, 7); ctx.fill(); }
      } else {
        ctx.strokeStyle = P.muted; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = P.muted; ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, 7); ctx.fill();
      }
      if (focusRing && i === sel) { ctx.strokeStyle = P.acc; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, (n ? R(n) : 16) + 10, 0, 7); ctx.stroke(); }
    });
    arrow(mp.x, mp.y, 14, 1, P.acc);
    if (lv.gold) { ctx.fillStyle = "#c8962c"; ctx.font = "700 13px ui-monospace, monospace"; ctx.textAlign = "left"; ctx.fillText("SECRET LEVEL", 16, 24); }
    ctx.textAlign = "left"; ctx.fillStyle = P.ink; ctx.font = "600 14px Inter, sans-serif";
    ctx.fillText("Target: " + lv.target.rpm + " rpm " + (lv.target.dir > 0 ? "clockwise" : "counter-clockwise"), 16, BOARD - 16);
    arrow(op.x + (g[st.outIdx] ? R(g[st.outIdx]) : 20) + 24, op.y - 6, 11, lv.target.dir, P.good);
    ctx.textAlign = "right";
    if (r.jam) { ctx.fillStyle = P.bad; ctx.fillText("Jammed: two paths drive one gear in opposite directions", W - 16, BOARD - 16); }
    else if (r.coll) { ctx.fillStyle = P.bad; ctx.fillText("Collision: red gears overlap", W - 16, BOARD - 16); }
    else { ctx.fillStyle = P.muted; ctx.font = "500 12px ui-monospace, monospace"; ctx.fillText("Moves " + st.moves + (api.save("mv-" + lv.key) != null ? "  \u00b7  your best " + api.save("mv-" + lv.key) : ""), W - 16, BOARD - 16); }
    /* tray */
    tray.forEach(function (t, i) {
      var sc = Math.min(1, 36 / R(t.n)), p = gearPath(t.n, R(t.n), M), hue = HUES[i];
      ctx.save(); ctx.translate(t.x, t.y); ctx.scale(sc, sc);
      ctx.fillStyle = i === pick ? tint(hue, 0.35) : P.bg; ctx.strokeStyle = hue; ctx.lineWidth = (i === pick ? 3 : 2) / sc;
      ctx.fill(p); ctx.stroke(p); ctx.restore();
      ctx.fillStyle = P.ink; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(t.n + "T", t.x, t.y);
      ctx.font = "500 10px ui-monospace, monospace"; ctx.fillStyle = P.muted; ctx.fillText("key " + (i + 1), t.x + 52, t.y + 34);
    });
    ctx.textBaseline = "alphabetic";
    if (drag) {
      ctx.globalAlpha = 0.75;
      var snap = nearPeg(drag.x, drag.y), p2 = snap >= 0 ? lv.pegs[snap] : drag;
      drawGear(p2.x, p2.y, drag.n, 0, tint(gearHue(drag.n), 0.3), gearHue(drag.n), drag.n + "T");
      ctx.globalAlpha = 1;
    }
  }

  /* compound gearbox, side view: shafts across, gears as blocks whose height is the pitch diameter */
  function drawComp() {
    var v = st.v, m = 2, d = v.map(function (n) { return n * m; });
    var C1 = (v[0] + v[1]) * m / 2, C2 = (v[2] + v[3]) * m / 2;
    var top = Math.max(d[1], d[2]) / 2, span = C1 + Math.max(top, 0) + Math.max(d[0], d[3]) / 2 + Math.abs(C2 - C1);
    var k = Math.min(1.5, 380 / span), yc = 28 + top * k + Math.max(0, 380 - span * k) / 2, y0 = yc + C1 * k, yo = yc + C2 * k;
    var X1 = 200, X2 = 410, bw = 30, misaligned = Math.abs(C1 - C2) > 1e-9;
    var w1 = theta, w2 = -w1 * v[0] / v[1], w4 = -w2 * v[2] / v[3];
    function shaft(x0, x1, y, col) { ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.lineCap = "butt"; }
    function block(x, y, dia, ang, hue, label) {
      var hh = dia * k, top = y - hh / 2, pitch = Math.PI * m * k, off = ((ang * dia / 2 * k) % pitch + pitch) % pitch;
      ctx.fillStyle = tint(hue, 0.3); ctx.strokeStyle = hue; ctx.lineWidth = 2;
      rrect(x - bw / 2, top, bw, hh, 4); ctx.fill(); ctx.stroke();
      ctx.save(); rrect(x - bw / 2, top, bw, hh, 4); ctx.clip();
      ctx.strokeStyle = tint(hue, 0.75); ctx.lineWidth = 1.5; ctx.beginPath();
      for (var yy = top + off; yy < top + hh; yy += pitch) { ctx.moveTo(x - bw / 2, yy); ctx.lineTo(x + bw / 2, yy); }
      ctx.stroke(); ctx.restore();
      ctx.fillStyle = P.ink; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText(label, x + bw / 2 + 6, y + (y === yc ? -hh / 2 + 10 : hh / 2 - 10));
    }
    shaft(70, X1 + 40, y0, P.steel); shaft(X1 - 40, X2 + 40, yc, P.steel); shaft(X2 - 40, 560, yo, misaligned ? P.bad : P.steel);
    if (misaligned) { ctx.strokeStyle = P.good; ctx.setLineDash([6, 6]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X2 - 40, y0); ctx.lineTo(560, y0); ctx.stroke(); ctx.setLineDash([]); }
    ctx.fillStyle = P.panel; ctx.strokeStyle = P.muted; ctx.lineWidth = 2; rrect(22, y0 - 22, 52, 44, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.ink; ctx.font = "700 11px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("MOTOR", 48, y0);
    block(X1, y0, d[0], w1, HUES[0], "1: " + v[0] + "T");
    block(X1, yc, d[1], w2, HUES[1], "2: " + v[1] + "T");
    block(X2, yc, d[2], w2, HUES[2], "3: " + v[2] + "T");
    block(X2, yo, d[3], w4, HUES[3], "4: " + v[3] + "T");
    ctx.textAlign = "right"; ctx.fillStyle = misaligned ? P.bad : P.ink; ctx.font = "700 11px ui-monospace, monospace";
    ctx.fillText(misaligned ? "OUTPUT OFF LINE BY " + fmt(Math.abs(C1 - C2), 0) + " mm" : "OUTPUT", 590, yo - 14);
    ctx.textAlign = "left"; ctx.fillStyle = P.muted; ctx.font = "500 11px ui-monospace, monospace";
    ctx.fillText("Motor 1500 rpm  \u2192  output " + Math.round(1500 / ev.r) + " rpm", 16, BOARD - 14);
  }

  /* planetary set, face view: fixed ring, sun in, carrier out */
  function drawPlan() {
    var v = st.v, Ns = v[0], Np = v[1], n = v[2], Nr = Ns + 2 * Np, m = lv.size ? MODS[v[3]] : 2;
    var k = 190 / (Nr * m / 2 + 3 * m), cx = 300, cy = 220, h = m * k;
    var rs = Ns * m / 2 * k, rp = Np * m / 2 * k, rr = Nr * m / 2 * k, rc = rs + rp;
    var ws = theta * 0.6, wc = ws * Ns / (Ns + Nr), wp = wc - (ws - wc) * Ns / Np;
    var clash = !ev.checks[2].ok, uneven = !ev.checks[1].ok;
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = tint("#94a3b8", 0.25); ctx.strokeStyle = P.steel; ctx.lineWidth = 2;
    var ring = gearPath(Nr, rr, h, true); ctx.fill(ring, "evenodd"); ctx.stroke(ring);
    ctx.fillStyle = tint(HUES[3], 0.18); ctx.strokeStyle = HUES[3]; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, rc * 0.42, 0, 7); ctx.fill(); ctx.stroke();
    var j, a;
    ctx.lineWidth = 2;
    var sp = gearPath(Ns, rs, h), pp = gearPath(Np, rp, h);
    ctx.save(); ctx.rotate(ws); ctx.fillStyle = P.panel; ctx.fill(sp); ctx.fillStyle = tint(HUES[1], 0.35); ctx.strokeStyle = HUES[1]; ctx.fill(sp); ctx.stroke(sp); ctx.restore();
    for (j = 0; j < n; j++) {
      a = wc + j * 2 * Math.PI / n;
      ctx.save(); ctx.translate(rc * Math.cos(a), rc * Math.sin(a)); ctx.rotate(wp + Math.PI / Np);
      var bad = clash || (uneven && j === n - 1);
      ctx.fillStyle = P.panel; ctx.fill(pp);
      ctx.fillStyle = bad ? P.badSoft : tint(HUES[2], 0.32); ctx.strokeStyle = bad ? P.bad : HUES[2];
      ctx.fill(pp); ctx.stroke(pp);
      ctx.fillStyle = P.panel; ctx.beginPath(); ctx.arc(0, 0, Math.max(3, rp * 0.18), 0, 7); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    /* carrier arms on top, so the output is easy to follow */
    ctx.lineWidth = Math.max(5, rp * 0.22); ctx.lineCap = "round"; ctx.strokeStyle = tint(HUES[3], 0.8);
    for (j = 0; j < n; j++) { a = wc + j * 2 * Math.PI / n; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(rc * Math.cos(a), rc * Math.sin(a)); ctx.stroke(); }
    ctx.lineCap = "butt"; ctx.fillStyle = HUES[3]; ctx.beginPath(); ctx.arc(0, 0, Math.max(6, rs * 0.3), 0, 7); ctx.fill();
    ctx.restore();
    ctx.fillStyle = P.ink; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillText("Ring " + Nr + "T, fixed", 16, 24);
    ctx.fillStyle = HUES[1]; ctx.fillText("Sun " + Ns + "T, input", 16, 44);
    ctx.fillStyle = HUES[2]; ctx.fillText("Planets " + Np + "T \u00d7 " + n, 16, 64);
    ctx.fillStyle = HUES[3]; ctx.fillText("Carrier, output", 16, 84);
    ctx.fillStyle = P.muted; ctx.font = "500 11px ui-monospace, monospace";
    ctx.fillText("Ring pitch diameter " + fmt(Nr * m, 0) + " mm, module " + m, 16, BOARD - 14);
  }

  /* right panel and steppers shared by the designer levels */
  var STEP = { y: 462, h: 82, w: 150, x0: 16, gap: 12 };
  function stepBox(f) { return { x: STEP.x0 + f * (STEP.w + STEP.gap), y: STEP.y, w: STEP.w, h: STEP.h }; }
  var CHECK = { x: 700, y: 474, w: 184, h: 58 };
  function drawPanel() {
    var x = 622, y = 30;
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = P.muted; ctx.font = "600 11px ui-monospace, monospace"; ctx.fillText("TARGET", x, y);
    ctx.fillStyle = P.ink; ctx.font = "700 26px Inter, sans-serif"; ctx.fillText(lv.target + " : 1", x, y + 30);
    ctx.fillStyle = P.muted; ctx.font = "600 11px ui-monospace, monospace"; ctx.fillText("YOUR DESIGN", x + 140, y);
    ctx.fillStyle = ev.err < 0.01 ? P.good : P.part; ctx.font = "700 26px Inter, sans-serif"; ctx.fillText(fmt(ev.r, 2) + " : 1", x + 140, y + 30);
    /* error meter: full bar is 5% off */
    var bx = x, by = y + 48, bwid = 256, e = Math.min(ev.err / 0.05, 1);
    ctx.fillStyle = P.grid; rrect(bx, by, bwid, 10, 5); ctx.fill();
    ctx.fillStyle = ev.err < 0.002 ? P.good : ev.err < 0.01 ? P.hi : P.part; rrect(bx, by, Math.max(10, bwid * (1 - e)), 10, 5); ctx.fill();
    ctx.fillStyle = P.muted; ctx.font = "500 11px ui-monospace, monospace";
    ctx.fillText(fmt(ev.err * 100, 2) + "% off  \u00b7  3\u2605 under 0.2%", bx, by + 26);
    y = by + 56;
    ev.checks.forEach(function (k) {
      var bad = !k.ok, fl = bad && flash > 0 && Math.floor(flash * 6) % 2 === 0;
      ctx.fillStyle = k.ok ? P.good : P.bad; ctx.font = "700 15px Inter, sans-serif"; ctx.fillText(k.ok ? "\u2713" : "\u2717", x, y);
      ctx.fillStyle = fl ? P.bad : P.ink; ctx.font = "600 12.5px Inter, sans-serif"; ctx.fillText(k.t, x + 20, y);
      ctx.fillStyle = P.muted; ctx.font = "500 11px ui-monospace, monospace"; ctx.fillText(k.v, x + 20, y + 15);
      y += 38;
    });
    /* steppers */
    st.fields.forEach(function (F, f) {
      if (F.hide) return;
      var b = stepBox(f), on = focusRing && sel === f;
      ctx.fillStyle = P.bg; ctx.strokeStyle = on ? P.acc : P.line; ctx.lineWidth = on ? 3 : 1.5;
      rrect(b.x, b.y, b.w, b.h, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = P.muted; ctx.font = "600 11px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText(F.label, b.x + b.w / 2, b.y + 17);
      ctx.fillStyle = F.fixed ? P.muted : P.ink; ctx.font = "700 24px Inter, sans-serif";
      ctx.fillText(F.mods ? MODS[st.v[f]] : st.v[f], b.x + b.w / 2, b.y + 56);
      if (!F.fixed) {
        [-1, 1].forEach(function (s) {
          var cx = s < 0 ? b.x + 24 : b.x + b.w - 24, cy = b.y + 48, lim = s < 0 ? st.v[f] <= F.min : st.v[f] >= F.max;
          ctx.fillStyle = lim ? P.grid : P.accSoft; ctx.beginPath(); ctx.arc(cx, cy, 17, 0, 7); ctx.fill();
          ctx.strokeStyle = lim ? P.muted : P.acc; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx - 7, cy); ctx.lineTo(cx + 7, cy);
          if (s > 0) { ctx.moveTo(cx, cy - 7); ctx.lineTo(cx, cy + 7); } ctx.stroke();
        });
      } else { ctx.fillStyle = P.muted; ctx.font = "500 10px ui-monospace, monospace"; ctx.fillText("fixed", b.x + b.w / 2, b.y + 74); }
    });
    var cb = CHECK;
    ctx.fillStyle = ev.ok ? P.acc : P.accSoft; rrect(cb.x, cb.y, cb.w, cb.h, 12); ctx.fill();
    ctx.fillStyle = ev.ok ? "#fff" : P.acc; ctx.font = "700 16px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("Check design", cb.x + cb.w / 2, cb.y + cb.h / 2); ctx.textBaseline = "alphabetic";
  }

  function draw(dt) {
    theta += dt * MOTOR_RPM / 60 * 2 * Math.PI * (api.reduceMotion ? 0.15 : 0.35);
    if (flash > 0) flash -= dt;
    if (hold) { hold.t += dt; if (hold.t > 0.38) { hold.acc += dt; while (hold.acc > 0.055) { hold.acc -= 0.055; setField(hold.f, st.v[hold.f] + hold.d); } } }
    c.begin(); if (bg) c.blit(bg);
    if (lv.type === "puz") drawPuzzle();
    else { if (lv.type === "comp") drawComp(); else drawPlan(); drawPanel(); }
  }

  /* ---------- puzzle input ---------- */
  function nearPeg(x, y) {
    var best = -1, bd = 46;
    lv.pegs.forEach(function (p, i) { var d = Math.hypot(p.x - x, p.y - y); if (d < bd && !st.locked[i]) { bd = d; best = i; } });
    return best;
  }
  function gearAt(x, y) {
    var hit = -1;
    lv.pegs.forEach(function (p, i) { if (st.gears[i] && Math.hypot(p.x - x, p.y - y) < R(st.gears[i]) + 4) hit = i; });
    return hit;
  }
  function place(i, n) {
    if (st.locked[i] || won || st.gears[i] === n) return;
    st.gears[i] = n; st.moves++; api.sfx("place");
    var p = lv.pegs[i]; c.burst(p.x, p.y, { n: 8, colors: [gearHue(n)], speed: 90 });
    solve(); hudUpd();
  }
  function removeAt(i) { if (st.locked[i] || won || !st.gears[i]) return; st.gears[i] = null; st.moves++; api.sfx("remove"); solve(); hudUpd(); }
  function hudUpd() {
    if (lv.type === "puz") {
      var o = res.w[st.outIdx];
      api.hud("<span><b>" + (lv.gold ? "Secret" : T.label(li)) + "</b></span><span>" + lv.name + "</span><span>Output <b>" + (o === null ? "not driven" : Math.round(Math.abs(o)) + " rpm " + (o > 0 ? "\u21bb" : "\u21ba")) + "</b></span><span>Moves <b>" + st.moves + "</b></span>");
    } else api.hud("<span><b>" + T.label(li) + "</b></span><span>" + lv.name + "</span><span>Ratio <b>" + fmt(ev.r, 3) + " : 1</b></span>");
  }

  var down = null;
  function stepHit(p) {
    for (var f = 0; f < st.fields.length; f++) {
      var F = st.fields[f]; if (F.hide || F.fixed) continue; var b = stepBox(f);
      if (Math.hypot(p.x - (b.x + 24), p.y - (b.y + 48)) < 24) return { f: f, d: -1 };
      if (Math.hypot(p.x - (b.x + b.w - 24), p.y - (b.y + 48)) < 24) return { f: f, d: 1 };
    }
    return null;
  }
  api.on(c.cv, "pointerdown", function (ev2) {
    var p = c.pt(ev2); try { c.cv.setPointerCapture(ev2.pointerId); } catch (e) { /* ignore */ } focusRing = false;
    if (lv.type !== "puz") {
      var h = stepHit(p);
      if (h) { sel = h.f; setField(h.f, st.v[h.f] + h.d); hold = { f: h.f, d: h.d, t: 0, acc: 0 }; return; }
      var cb = CHECK; if (p.x > cb.x && p.x < cb.x + cb.w && p.y > cb.y && p.y < cb.y + cb.h) check();
      return;
    }
    down = { x: p.x, y: p.y, moved: false };
    if (p.y > BOARD) {
      tray.forEach(function (t, i) { if (Math.hypot(t.x - p.x, t.y - p.y) < 50) { pick = i; api.sfx("tap"); drag = { n: t.n, x: p.x, y: p.y, from: -1 }; } });
    } else {
      var gi = gearAt(p.x, p.y);
      if (gi >= 0 && !st.locked[gi] && !won) { drag = { n: st.gears[gi], x: p.x, y: p.y, from: gi }; }
      else down.peg = nearPeg(p.x, p.y);
    }
  });
  api.on(c.cv, "pointermove", function (ev2) {
    if (!down) return; var p = c.pt(ev2);
    if (Math.hypot(p.x - down.x, p.y - down.y) > 6) down.moved = true;
    if (drag) { drag.x = p.x; drag.y = p.y; }
  });
  function endHold() { hold = null; }
  api.on(c.cv, "pointercancel", endHold);
  api.on(c.cv, "pointerleave", endHold);
  api.on(c.cv, "pointerup", function (ev2) {
    hold = null; if (lv.type !== "puz") return;
    var p = c.pt(ev2);
    if (drag) {
      if (!down.moved && drag.from >= 0) removeAt(drag.from);                 /* tap on a gear: remove it */
      else if (down.moved) {
        var k = nearPeg(p.x, p.y);
        if (drag.from >= 0) {
          if (k >= 0 && k !== drag.from) { var n = drag.n; st.gears[drag.from] = null; st.moves--; place(k, n); if (st.gears[k] !== n) { st.gears[drag.from] = n; st.moves++; } }
          else if (k < 0) removeAt(drag.from);
        } else if (k >= 0) place(k, drag.n);
      }
    } else if (down && !down.moved && down.peg >= 0) place(down.peg, SIZES[pick]);
    drag = null; down = null;
  });
  api.on(c.cv, "keydown", function (e) {
    var k = e.key; focusRing = true;
    if (k === "r" || k === "R") { load(li); return; }
    if (lv.type !== "puz") {
      var nf = st.fields.length;
      if (k === "ArrowRight" || k === "ArrowLeft") { var d = k === "ArrowRight" ? 1 : -1; do { sel = (sel + d + nf) % nf; } while (st.fields[sel].hide || st.fields[sel].fixed); e.preventDefault(); }
      else if (k === "ArrowUp" || k === "ArrowDown") { setField(sel, st.v[sel] + (k === "ArrowUp" ? 1 : -1)); e.preventDefault(); }
      else if (k === "PageUp" || k === "PageDown") { setField(sel, st.v[sel] + (k === "PageUp" ? 10 : -10)); e.preventDefault(); }
      else if (k === "Enter") { check(); e.preventDefault(); }
      return;
    }
    var n = lv.pegs.length;
    if (k === "ArrowRight" || k === "ArrowDown") { sel = (sel + 1) % n; e.preventDefault(); }
    else if (k === "ArrowLeft" || k === "ArrowUp") { sel = (sel - 1 + n) % n; e.preventDefault(); }
    else if (k >= "1" && k <= "5") { pick = +k - 1; place(sel, SIZES[pick]); }
    else if (k === "Backspace" || k === "Delete" || k === "0") { removeAt(sel); e.preventDefault(); }
  });

  api.info("<p><b>Easy and Hard:</b> drag a gear from the tray onto a peg, or pick a size and tap a peg. Tap a placed gear to remove it. Speed out = 60 rpm \u00d7 (motor gear teeth / output gear teeth), and each mesh reverses direction. Fewest moves earns 3 stars.</p>" +
    "<p><b>Very hard and Expert:</b> set tooth counts with the + and \u2212 buttons (hold to run), then press Check design. Every check has to pass, and the closer the ratio, the more stars.</p>" +
    "<p>Keyboard: click the board, then <kbd>\u2190</kbd><kbd>\u2192</kbd> to choose a peg or field, <kbd>1</kbd>-<kbd>5</kbd> to place a gear, <kbd>\u2191</kbd><kbd>\u2193</kbd> to change a value, <kbd>Enter</kbd> to check, <kbd>R</kbd> to reset.</p>");
  var ctl = [
    { label: "Levels", onClick: showMap },
    { label: "Reset level", onClick: function () { load(li); } }
  ];
  if (GOLD) ctl.push({ label: "Golden ring", onClick: function () { load("gold", true); } });
  api.controls(ctl);
  return {
    start: function () {
      P = api.pal(); load(li, true);
      api.loop(function (dt) { draw(dt); });
    },
    theme: function () { P = api.pal(); buildBg(); },
    debug: { levels: LV, track: T, load: load, place: place, removeAt: removeAt, setField: setField, check: check, parOf: parOf, analyse: analyse,
      state: function () { return { st: st, res: res, ev: ev, won: won, li: li, lv: lv }; } }
  };
});
