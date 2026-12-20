/* Bridge Builder: place members within budget, then send a truck across.
   Each frame the truss is solved exactly (direct stiffness method), so the deck bends smoothly under the truck,
   members are coloured by how close they are to their limit, and the first member to fail is shown and named.
   Expert levels need no calculator: spot zero-force members, tension or compression, and the busiest member. */
PG.register("bridge", function (api) {
  "use strict";
  var vw = api.view.clientWidth || 900, vh = api.view.clientHeight || 560, portrait = vh > vw * 1.1;
  var W = portrait ? 600 : 900, H = portrait ? Math.round(Math.min(1000, Math.max(620, 600 * (vh - 8) / Math.max(200, vw - 8)))) : 560;
  var G = 60, DECK = 300, ROWS = [-3, 3], SPAN_M = 2;   /* one grid space is 2 m on the real bridge */
  var c = api.canvas(W, H), ctx = c.ctx, P = api.pal();
  var MAT = { road: { cost: 150, label: "Road" }, beam: { cost: 100, label: "Beam" }, strut: { cost: 220, label: "Strut" } };
  /* axial stiffness, strain limits (tension, compression), self weight per px, truck axle load, longest member */
  var EA = 2.4e6, TEN = 0.010, COMP = 0.007, SELF = 3, AXLE = 5200, MAXLEN = 136, SPEED = 120, MAG = 30;
  function pratt(L, R, row, heavy) {
    var m = [], x, mid = (L + R) / 2;
    for (x = L; x < R; x++) m.push([x, 0, x + 1, 0, 1]);
    for (x = L; x < R; x++) m.push([x, row, x + 1, row, heavy && (x === L || x === R - 1) ? 2 : 0]);
    for (x = L + 1; x < R; x++) m.push([x, 0, x, row, 0]);
    for (x = L; x < R; x++) m.push(x < mid ? [x, 0, x + 1, row, 0] : [x, row, x + 1, 0, 0]);
    return m;
  }
  var BUILD = [
    { key: "b1", name: "First bridge", L: 5, R: 9, a: [[5, 0], [9, 0], [5, 1], [9, 1]], budget: 2600, truck: 1, guide: "show", road: true,
      hint: "The road is already there, but on its own it will sag and snap. Tap the dotted lines to add beams under it, then press Test." },
    { key: "b2", name: "Wider gap", L: 4, R: 10, a: [[4, 0], [10, 0], [4, 1], [10, 1], [4, 2], [10, 2]], budget: 3600, truck: 1, guide: "hint",
      hint: "Build a road from cliff to cliff, then hold it up with triangles. Stuck? Press Show me for a design you can tap into place." },
    { key: "b3", name: "Tight budget", L: 4, R: 10, a: [[4, 0], [10, 0], [4, 1], [10, 1]], budget: 2900, truck: 1, guide: "hint",
      hint: "Same gap, less money. Every member has to earn its place." },
    { key: "b4", name: "River pier", L: 2, R: 12, a: [[2, 0], [12, 0], [2, 1], [12, 1], [7, 2]], pier: [7, 2], budget: 5200, truck: 1, guide: "hint",
      hint: "Ten spaces is too far for one truss. Rest the middle on the pier." },
    { key: "b5", name: "Cement truck", L: 4, R: 10, a: [[4, 0], [10, 0], [4, 1], [10, 1], [4, 2], [10, 2]], budget: 5600, truck: 2.2, guide: "hint",
      hint: "A loaded mixer, more than twice the weight. A deeper truss is stiffer: the lowest anchors are there to use." },
    { key: "b6", name: "Through truss", L: 3, R: 11, a: [[3, 0], [11, 0], [3, -1], [11, -1]], towers: true, budget: 4600, truck: 1, guide: "hint",
      hint: "No anchors below the road this time. Build the truss above the deck, off the towers." },
    { key: "v1", name: "Euler's rule", L: 4, R: 10, a: [[4, 0], [10, 0], [4, 1], [10, 1], [4, 2], [10, 2]], budget: 4800, truck: 2, buckle: true, guide: "hint",
      hint: "Members in compression now buckle like real columns: twice as long carries a quarter of the load. Keep squeezed members short, or use a steel Strut." },
    { key: "v2", name: "Heavy haul", L: 4, R: 10, a: [[4, 0], [10, 0], [4, 1], [10, 1], [4, 2], [10, 2]], budget: 6000, truck: 2.8, buckle: true, guide: "hint",
      hint: "A heavy hauler. Struts cost about twice as much as beams and resist three times the squeeze. Use them only where the squeeze is." },
    { key: "v3", name: "Long span", L: 2, R: 12, a: [[2, 0], [12, 0], [2, 1], [12, 1], [2, 2], [12, 2]], budget: 7400, truck: 1.6, buckle: true, guide: "hint",
      hint: "Ten spaces, no pier, and buckling is on. The middle of a long span bends most, so the members there work hardest." }
  ];
  BUILD.forEach(function (l) { l.type = "build"; });
  /* the design behind "Show me" for each level */
  function guideFor(lv) {
    if (lv.pier) {
      var m = [], x;
      for (x = lv.L; x < lv.R; x++) m.push([x, 0, x + 1, 0, 1]);
      [[lv.L, lv.pier[0]], [lv.pier[0], lv.R]].forEach(function (s) {
        for (x = s[0]; x < s[1]; x++) m.push([x, 1, x + 1, 1, 0]);
        var mid = (s[0] + s[1]) / 2;
        for (x = s[0] + 1; x < s[1]; x++) m.push([x, 0, x, 1, 0]);
        for (x = s[0]; x < s[1]; x++) m.push(x < mid ? [x, 0, x + 1, 1, 0] : [x, 1, x + 1, 0, 0]);
      });
      m.push([lv.pier[0], 0, lv.pier[0], 1, 0]); m.push([lv.pier[0], 1, lv.pier[0], 2, 0]);
      return dedupe(m);
    }
    if (lv.towers) {
      var t = [], mid2 = (lv.L + lv.R) / 2;
      for (x = lv.L; x < lv.R; x++) t.push([x, 0, x + 1, 0, 1]);
      for (x = lv.L; x < lv.R; x++) t.push([x, -1, x + 1, -1, 0]);
      for (x = lv.L + 1; x < lv.R; x++) t.push([x, 0, x, -1, 0]);
      for (x = lv.L; x < lv.R; x++) t.push(x < mid2 ? [x, -1, x + 1, 0, 0] : [x, 0, x + 1, -1, 0]);
      return t;
    }
    if (lv.key === "b5") {
      var d2 = pratt(lv.L, lv.R, 1), mid3 = (lv.L + lv.R) / 2;
      for (x = lv.L; x < lv.R; x++) d2.push([x, 2, x + 1, 2, 0]);
      for (x = lv.L + 1; x < lv.R; x++) d2.push([x, 1, x, 2, 0]);
      for (x = lv.L; x < lv.R; x++) d2.push(x < mid3 ? [x, 1, x + 1, 2, 0] : [x, 2, x + 1, 1, 0]);
      return d2;
    }
    var base = pratt(lv.L, lv.R, 1), st = STRUTS[lv.key] || [];
    return base.map(function (r) { return st.some(function (q) { return (q[0] === r[0] && q[1] === r[1] && q[2] === r[2] && q[3] === r[3]); }) ? [r[0], r[1], r[2], r[3], 2] : r; });
  }
  /* where the steel struts go in the suggested designs (found by testing each design in the solver) */
  var STRUTS = {
    v1: [[5, 0, 5, 1], [9, 0, 9, 1], [4, 0, 5, 1], [9, 1, 10, 0]],
    v2: [[4, 1, 5, 1], [9, 1, 10, 1], [5, 0, 5, 1], [6, 0, 6, 1], [8, 0, 8, 1], [9, 0, 9, 1], [4, 0, 5, 1], [5, 0, 6, 1], [8, 1, 9, 0], [9, 1, 10, 0]],
    v3: [[2, 1, 3, 1], [11, 1, 12, 1], [3, 0, 3, 1], [11, 0, 11, 1], [2, 0, 3, 1], [11, 1, 12, 0]]
  };
  function dedupe(m) { var seen = {}; return m.filter(function (r) { var k = Math.min(r[0] * 100 + r[1], r[2] * 100 + r[3]) + ":" + Math.max(r[0] * 100 + r[1], r[2] * 100 + r[3]); if (seen[k]) return false; seen[k] = 1; return true; }); }

  /* Expert: no-calculator statics. Coordinates in metres with y up, loads in kN. */
  var WARREN = { A: [0, 0], B: [4, 0], C: [8, 0], D: [12, 0], E: [2, 3], F: [6, 3], G: [10, 3] };
  var WARREN_M = [["A", "B"], ["B", "C"], ["C", "D"], ["E", "F"], ["F", "G"], ["A", "E"], ["E", "B"], ["B", "F"], ["F", "C"], ["C", "G"], ["G", "D"]];
  var PRATT = { A: [0, 0], B: [3, 0], C: [6, 0], D: [9, 0], E: [12, 0], F: [3, 3], G: [6, 3], H: [9, 3] };
  var PRATT_M = [["A", "B"], ["B", "C"], ["C", "D"], ["D", "E"], ["F", "G"], ["G", "H"], ["A", "F"], ["F", "B"], ["G", "C"], ["H", "D"], ["H", "E"], ["F", "C"], ["H", "C"]];
  var STATICS = [
    { type: "stat", key: "z1", name: "Zero-force members", mode: "zero", nodes: PRATT, mem: PRATT_M, sup: [["A", "xy"], ["E", "y"]], loads: { C: [0, -60] },
      hint: "A Pratt truss with one load in the middle. Some members carry no force at all. Tap every one of them, then press Check. Look for a joint where two members are in line and a third sticks out on its own." },
    { type: "stat", key: "z2", name: "Squeezed or stretched?", mode: "tc", nodes: WARREN, mem: WARREN_M, sup: [["A", "xy"], ["D", "y"]], loads: { B: [0, -40], F: [0, -20] },
      hint: "Tap each member to mark it stretched (tension) or squeezed (compression), then press Check. Think about how the truss sags: the top gets shorter and the bottom gets longer." },
    { type: "stat", key: "z3", name: "The busiest member", mode: "max", nodes: { A: [0, 3], B: [0, 0], C: [4, 3], D: [4, 1.5], E: [8, 3] }, mem: [["A", "C"], ["C", "E"], ["B", "D"], ["D", "E"], ["C", "D"], ["A", "D"]],
      sup: [["A", "xy"], ["B", "xy"]], loads: { C: [0, -10], E: [0, -10] }, wall: true,
      hint: "A crane jib bolted to a wall, carrying two loads. Tap the one member that carries the most force. No numbers needed: follow the load back to the wall." }
  ];
  var LEVELS = BUILD.concat(STATICS);
  var T = api.track({ tiers: [
    { name: "Easy", note: "Get the truck across. The first bridge is mostly done for you.", levels: BUILD.slice(0, 2) },
    { name: "Hard", note: "Tight budgets, a pier, a heavy truck and a truss above the deck.", levels: BUILD.slice(2, 6) },
    { name: "Very hard", note: "Buckling is on, and steel struts join the kit.", levels: BUILD.slice(6) },
    { name: "Expert", note: "No truck and no calculator: read the truss like an engineer.", levels: STATICS }
  ] });

  var li = 0, lv, beams = [], undo = [], mat = "beam", phase = "edit", sel = null, drag = null, ptr = null, showGuide = false, lastFail = null;
  var kc = null, kbd = false, msg = null, sim = null, stat = null, cam = { s: 1, ox: 0, oy: 0 };

  function key(p) { return p[0] + "," + p[1]; }
  function wp(p) { return { x: p[0] * G, y: DECK + p[1] * G }; }
  function isAnchor(p) { return lv.a.some(function (a) { return a[0] === p[0] && a[1] === p[1]; }); }
  function valid(p) {
    if (p[1] < ROWS[0] || p[1] > ROWS[1]) return false;
    if (isAnchor(p)) return true;
    if (p[0] <= lv.L || p[0] >= lv.R) return false;
    if (lv.pier && p[0] === lv.pier[0] && p[1] > lv.pier[1]) return false;
    return true;
  }
  function used(p) { return beams.some(function (b) { return key(b.a) === key(p) || key(b.b) === key(p); }); }
  function glen(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]) * G; }
  function cost(b) { return Math.round(glen(b.a, b.b) / G * MAT[b.m].cost); }
  function total() { return beams.reduce(function (s, b) { return s + cost(b); }, 0); }
  function same(b, p, q) { return (key(b.a) === key(p) && key(b.b) === key(q)) || (key(b.a) === key(q) && key(b.b) === key(p)); }
  function crossesPier(p, q) {
    if (!lv.pier) return false;
    var x0 = lv.pier[0] * G - 29, x1 = lv.pier[0] * G + 29, y0 = DECK + lv.pier[1] * G + 1;
    for (var i = 1; i < 20; i++) { var t = i / 20, x = (p[0] + (q[0] - p[0]) * t) * G, y = DECK + (p[1] + (q[1] - p[1]) * t) * G; if (x > x0 && x < x1 && y > y0) return true; }
    return false;
  }
  function note(t, ms) { msg = { t: t, until: performance.now() + (ms || 2800) }; api.say(t); }
  function connect(p, q, m, quiet) {
    if (!valid(p) || !valid(q) || key(p) === key(q)) return false;
    var b = { a: p.slice(), b: q.slice(), m: m || mat };
    if (b.m === "strut" && !lv.buckle) b.m = "beam";
    if (glen(p, q) > MAXLEN + 0.5) { if (!quiet) { note("Too long. Members can span at most two spaces."); api.sfx("bad"); } return false; }
    if (beams.some(function (o) { return same(o, p, q); })) return false;
    if (crossesPier(p, q)) { if (!quiet) { note("That member would pass through the pier."); api.sfx("bad"); } return false; }
    if (total() + cost(b) > lv.budget) { if (!quiet) { note("Over budget. Remove something or use a cheaper member."); api.sfx("bad"); } return false; }
    beams.push(b); undo.push({ add: b }); persist(); lastFail = null;
    if (!quiet) { api.sfx("place"); var mid = wp([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]), sp = toScreen(mid.x, mid.y); c.burst(sp.x, sp.y, { n: 6, colors: [matCol(b.m)], speed: 70 }); }
    return true;
  }
  function remove(b) { var i = beams.indexOf(b); if (i < 0) return; beams.splice(i, 1); undo.push({ del: b }); persist(); api.sfx("remove"); lastFail = null; }
  function undoLast() {
    var u = undo.pop(); if (!u) return;
    if (u.add) { var i = beams.indexOf(u.add); if (i >= 0) beams.splice(i, 1); } else if (u.del) beams.push(u.del); else if (u.set) beams = u.set;
    persist(); api.sfx("remove");
  }
  var MCODE = { beam: 0, road: 1, strut: 2 }, MNAME = ["beam", "road", "strut"];
  function persist() { api.save("d2-" + lv.key, beams.map(function (b) { return [b.a[0], b.a[1], b.b[0], b.b[1], MCODE[b.m]]; })); }
  function fromRows(rows) { return rows.map(function (r) { return { a: [r[0], r[1]], b: [r[2], r[3]], m: MNAME[r[4]] || "beam" }; }); }

  /* ---------- camera: fit the level to whatever screen shape we have ---------- */
  function fitCam() {
    var x0, x1, y0, y1, top = 46;
    if (lv.type === "stat") { cam = { s: 1, ox: 0, oy: 0 }; return; }
    var side = portrait ? 1.15 : 1.7;
    x0 = (lv.L - side) * G; x1 = (lv.R + side) * G;
    y0 = DECK - 3.5 * G; y1 = DECK + 3.8 * G;
    var s = Math.min(W / (x1 - x0), (H - top) / (y1 - y0));
    cam = { s: s, ox: (W - (x1 - x0) * s) / 2 - x0 * s, oy: top + (H - top - (y1 - y0) * s) / 2 - y0 * s, x0: x0, x1: x1, y0: y0, y1: y1 };
  }
  function toScreen(x, y) { return { x: cam.ox + x * cam.s, y: cam.oy + y * cam.s }; }
  function toWorld(p) { return { x: (p.x - cam.ox) / cam.s, y: (p.y - cam.oy) / cam.s }; }
  function cssScale() { var r = c.cv.getBoundingClientRect(); return (r.width || W) / W; }

  function load(i, intro) {
    li = i; lv = LEVELS[i]; phase = "edit"; sim = null; sel = null; drag = null; undo = []; stat = null; lastFail = null; showGuide = lv.guide === "show";
    api.clearOverlay(); hideAsk();
    if (lv.type === "stat") startStat();
    else {
      kc = [lv.L, 0];
      var d = api.save("d2-" + lv.key);
      beams = fromRows(d || []);
      if (!d && lv.road) for (var x = lv.L; x < lv.R; x++) beams.push({ a: [x, 0], b: [x + 1, 0], m: "road" });
      if (!lv.buckle) beams.forEach(function (b) { if (b.m === "strut") b.m = "beam"; });
      if (mat === "strut" && !lv.buckle) mat = "beam";
      if (!beams.some(function (b) { return b.m === "road"; }) && !lv.road) mat = "road"; else if (mat === "road") mat = "beam";
    }
    fitCam(); setButtons();
    if (intro) api.overlay("<h3>" + lv.name + "</h3><p>" + lv.hint + "</p>" +
      (lv.type === "stat" ? "" : "<p>Budget <b>$" + lv.budget.toLocaleString("en-US") + "</b>" + (lv.truck > 1 ? ", truck \u00d7" + lv.truck : "") + ".</p>"),
      [{ label: lv.type === "stat" ? "Start" : "Build", primary: true, onClick: function () { c.cv.focus({ preventScroll: true }); } }, { label: "Levels", onClick: showMap }]);
  }
  function showMap() { if (phase !== "edit") stopTest(); T.map(li, function (i) { load(i, true); }); }

  /* ---------- the structural model: nodes, members, and an exact linear solve ---------- */
  function model() {
    var idx = {}, N = [];
    function node(p) {
      var k = key(p); if (idx[k] != null) return idx[k];
      var q = wp(p); idx[k] = N.length; N.push({ x: q.x, y: q.y, fixed: isAnchor(p), p: p }); return idx[k];
    }
    var B = beams.map(function (b) {
      var i = node(b.a), j = node(b.b), L0 = glen(b.a, b.b);
      var cl = lv.buckle ? COMP * Math.pow(G / L0, 2) * (b.m === "strut" ? 3 : 1) : COMP * Math.pow(G / L0, 0.6);
      return { i: i, j: j, L0: L0, k: (b.m === "strut" ? 1.5 : 1) * EA / L0, cl: cl, tl: TEN * (b.m === "strut" ? 2 : 1), m: b.m, src: b, w: SELF * L0 * (b.m === "strut" ? 1.6 : 1) };
    });
    return { N: N, B: B, idx: idx };
  }
  /* K u = F with pins fixed. Returns displacements, member forces and ratios, or the node that is free to wobble. */
  function solve(M, F, skip) {
    var n = M.N.length, d = 2 * n, K = [], i, j, k, r;
    for (i = 0; i < d; i++) { K.push(new Float64Array(d + 1)); }
    M.B.forEach(function (b, q) {
      if (skip && skip[q]) return;
      var a = M.N[b.i], e = M.N[b.j], dx = e.x - a.x, dy = e.y - a.y, L = Math.hypot(dx, dy), cx = dx / L, cy = dy / L;
      var kk = [cx * cx, cx * cy, cy * cy], dof = [2 * b.i, 2 * b.i + 1, 2 * b.j, 2 * b.j + 1], sg = [1, 1, -1, -1];
      var mm = function (p, q2) { var a1 = p % 2, b1 = q2 % 2; return a1 === 0 && b1 === 0 ? kk[0] : a1 === 1 && b1 === 1 ? kk[2] : kk[1]; };
      for (var p = 0; p < 4; p++) for (var q2 = 0; q2 < 4; q2++) K[dof[p]][dof[q2]] += b.k * mm(p, q2) * sg[p] * sg[q2];
    });
    for (i = 0; i < d; i++) K[i][d] = F[i] || 0;
    M.N.forEach(function (nd, q) { if (!nd.fixed) return; [2 * q, 2 * q + 1].forEach(function (rr) { for (j = 0; j <= d; j++) K[rr][j] = 0; for (j = 0; j < d; j++) K[j][rr] = j === rr ? 1 : 0; K[rr][rr] = 1; K[rr][d] = 0; }); });
    var maxd = 1; for (i = 0; i < d; i++) maxd = Math.max(maxd, Math.abs(K[i][i]));
    for (i = 0; i < d; i++) {
      var piv = i; for (r = i + 1; r < d; r++) if (Math.abs(K[r][i]) > Math.abs(K[piv][i])) piv = r;
      if (Math.abs(K[piv][i]) < maxd * 1e-7) return { bad: Math.floor(i / 2) };
      if (piv !== i) { var t = K[i]; K[i] = K[piv]; K[piv] = t; }
      for (r = i + 1; r < d; r++) { var f = K[r][i] / K[i][i]; if (!f) continue; for (k = i; k <= d; k++) K[r][k] -= f * K[i][k]; }
    }
    var u = new Float64Array(d);
    for (i = d - 1; i >= 0; i--) { var s = K[i][d]; for (k = i + 1; k < d; k++) s -= K[i][k] * u[k]; u[i] = s / K[i][i]; }
    var worst = -1, wr = 0, ratios = M.B.map(function (b, q) {
      if (skip && skip[q]) return { r: 0, s: 0 };
      var a = M.N[b.i], e = M.N[b.j], dx = e.x - a.x, dy = e.y - a.y, L = Math.hypot(dx, dy);
      var ext = ((u[2 * b.j] - u[2 * b.i]) * dx + (u[2 * b.j + 1] - u[2 * b.i + 1]) * dy) / L, strain = ext / b.L0;
      var rr2 = strain > 0 ? strain / b.tl : -strain / b.cl;
      if (rr2 > wr) { wr = rr2; worst = q; }
      return { r: rr2, s: strain };
    });
    return { u: u, R: ratios, worst: worst, wr: wr, bad: -1 };
  }
  function selfLoads(M, ramp) {
    var F = new Float64Array(2 * M.N.length);
    M.B.forEach(function (b) { F[2 * b.i + 1] += b.w / 2 * ramp; F[2 * b.j + 1] += b.w / 2 * ramp; });
    return F;
  }
  /* the chain of road members from the left cliff to the right one */
  function roadChain(M) {
    var start = M.idx[key([lv.L, 0])], end = M.idx[key([lv.R, 0])], chain = [], cur = start, guard = 0;
    if (start == null) return { ok: false, gapX: lv.L * G, chain: chain };
    while (cur !== end && guard++ < 60) {
      var best = -1, ba = 9;
      M.B.forEach(function (b, q) {
        if (b.m !== "road") return;
        var o = b.i === cur ? b.j : b.j === cur ? b.i : -1; if (o < 0) return;
        var dx = M.N[o].x - M.N[cur].x; if (dx < 5) return;
        var a = Math.abs(Math.atan2(M.N[o].y - M.N[cur].y, dx)); if (a < ba) { ba = a; best = q; }
      });
      if (best < 0) return { ok: false, gapX: M.N[cur].x, gapY: M.N[cur].y, chain: chain };
      var bb = M.B[best], nxt = bb.i === cur ? bb.j : bb.i;
      if (Math.abs(M.N[nxt].y - M.N[cur].y) / (M.N[nxt].x - M.N[cur].x) > 0.75) return { ok: false, steep: true, gapX: M.N[cur].x, gapY: M.N[cur].y, chain: chain };
      chain.push({ q: best, from: cur, to: nxt }); cur = nxt;
    }
    return { ok: cur === end, chain: chain, gapX: M.N[cur].x };
  }
  function truckLoads(M, F, axles) {
    axles.forEach(function (ax) {
      if (ax.x < lv.L * G || ax.x > lv.R * G) return;
      for (var k = 0; k < sim.road.length; k++) {
        var seg = sim.road[k], A = M.N[seg.from], B = M.N[seg.to];
        if (ax.x >= A.x && ax.x <= B.x) { var t = (ax.x - A.x) / (B.x - A.x); F[2 * seg.from + 1] += ax.w * (1 - t); F[2 * seg.to + 1] += ax.w * t; ax.seg = k; ax.t = t; return; }
      }
    });
  }

  /* ---------- the test ---------- */
  function startTest() {
    if (lv.type === "stat" || phase !== "edit") return;
    if (!beams.length) { note("Add some members first."); return; }
    var M = model(), road = roadChain(M);
    if (!road.ok) {
      lastFail = { gap: { x: road.gapX, y: road.gapY != null ? road.gapY : DECK } };
      note(road.steep ? "The road is too steep there for the truck." : "The road has a gap here. The truck needs road all the way across.", 3400); api.sfx("bad"); return;
    }
    var w = AXLE * lv.truck;
    sim = { M: M, road: road.chain, t: 0, peak: 0, axles: [{ x: lv.L * G - 120, w: w }, { x: lv.L * G - 65, w: w }], disp: new Float64Array(2 * M.N.length),
      broken: {}, lost: [], fail: null, first: null, collapse: null, maxSag: 0 };
    var s0 = solve(M, selfLoads(M, 1));
    /* pick how much to exaggerate the bending: enough to see it, never so much it leaves the screen */
    if (s0.bad < 0) {
      var Fm = selfLoads(M, 1), mid = (lv.L + lv.R) / 2 * G;
      sim.axles.forEach(function (ax, k) { ax.x0 = ax.x; ax.x = mid + (k ? 27 : -27); });
      truckLoads(M, Fm, sim.axles);
      sim.axles.forEach(function (ax) { ax.x = ax.x0; ax.seg = null; });
      var Sm = solve(M, Fm), um = 0;
      if (Sm.bad < 0) for (var i = 0; i < M.N.length; i++) um = Math.max(um, Math.hypot(Sm.u[2 * i], Sm.u[2 * i + 1]));
      var want = 0.75 * G / Math.max(1e-6, um);
      MAG = [5, 10, 15, 20, 30, 40].filter(function (v) { return v <= want; }).pop() || 3;
    }
    if (s0.bad >= 0) { sim.fail = { kind: "wobble", node: s0.bad, t: 0 }; lastFail = { joint: M.N[s0.bad].p }; api.sfx("bad"); }
    phase = "test"; sel = null; drag = null; api.clearOverlay(); setButtons(); api.sfx("tap");
  }
  function stopTest() { if (lv.type === "stat") return; phase = "edit"; sim = null; api.clearOverlay(); setButtons(); }
  function axleY(ax) {
    var M = sim.M;
    if (ax.x <= lv.L * G || ax.x >= lv.R * G || ax.seg == null) return DECK;
    var seg = sim.road[ax.seg]; if (!seg) return DECK;
    var A = M.N[seg.from], B = M.N[seg.to], P1 = nodePos(seg.from), P2 = nodePos(seg.to), t = Math.max(0, Math.min(1, (ax.x - A.x) / (B.x - A.x)));
    return P1.y + (P2.y - P1.y) * t;
  }
  function nodePos(i) {
    var n = sim.M.N[i];
    if (sim.collapse) return sim.collapse.p[i];
    return { x: n.x + sim.disp[2 * i] * MAG, y: n.y + sim.disp[2 * i + 1] * MAG };
  }
  function step(dt) {
    var M = sim.M;
    if (sim.collapse) return stepCollapse(dt);
    if (sim.fail) {
      sim.fail.t += dt;
      if (sim.fail.kind === "wobble") { if (sim.fail.t > 0.9) beginCollapse(); return ""; }
      if (sim.fail.t < (sim.lost.length ? 0.7 : 1.4)) return "";
      /* the member is gone: does the rest of the truss carry the load without it? */
      sim.broken[sim.fail.q] = true; sim.lost.push(sim.fail);
      var S2 = solve(M, sim.F, sim.broken);
      if (S2.bad >= 0) { sim.fail.final = true; beginCollapse(); return ""; }
      if (S2.wr > 1) { failMember(S2); return ""; }
      sim.fail = null; sim.S = S2; note("It held on without that member. Engineers call that redundancy.", 2600); api.sfx("good");
      return "";
    }
    sim.t += dt;
    var ramp = Math.min(1, sim.t / 0.5), F = selfLoads(M, ramp);
    if (sim.t > 0.7) sim.axles.forEach(function (ax) { ax.x += SPEED * dt; });
    sim.axles.forEach(function (ax) { ax.seg = null; });
    truckLoads(M, F, sim.axles);
    sim.F = F;
    var S = solve(M, F, sim.broken);
    if (S.bad >= 0) { sim.fail = { kind: "wobble", node: S.bad, t: 0 }; lastFail = { joint: M.N[S.bad].p }; api.sfx("bad"); return ""; }
    sim.S = S;
    for (var i = 0; i < sim.disp.length; i++) sim.disp[i] += (S.u[i] - sim.disp[i]) * Math.min(1, dt * 14);
    for (i = 0; i < M.N.length; i++) sim.maxSag = Math.max(sim.maxSag, S.u[2 * i + 1]);
    if (sim.t > 0.5 && S.wr > sim.peak) sim.peak = Math.min(1, S.wr);
    if (sim.t > 0.5 && S.wr > 1) { failMember(S); return ""; }
    if (sim.axles[0].x > lv.R * G + 70) return "won";
    return "";
  }
  function failMember(S) {
    var M = sim.M, b = M.B[S.worst], st = S.R[S.worst].s;
    sim.fail = { kind: st < 0 ? (lv.buckle ? "buckle" : "crush") : "snap", q: S.worst, m: b.m, t: 0 };
    if (!sim.first) { sim.first = sim.fail; lastFail = { q: S.worst, a: b.src.a, b: b.src.b, kind: sim.fail.kind, m: b.m }; }
    var mp = midOf(S.worst), sp = toScreen(mp.x, mp.y);
    c.burst(sp.x, sp.y, { n: 22, colors: [P.bad, P.hi, "#ffffff"], speed: 220 });
    api.sfx("fail"); api.buzz([40, 30, 80]); api.shake();
  }
  function midOf(q) { var b = sim.M.B[q], a = nodePos(b.i), e = nodePos(b.j); return { x: (a.x + e.x) / 2, y: (a.y + e.y) / 2 }; }
  /* after a failure the structure is let go: a simple particle model so it sags and falls believably */
  function beginCollapse() {
    var M = sim.M, p = M.N.map(function (n, i) { return nodePos(i); });
    var cons = [];
    M.B.forEach(function (b, q) {
      if ((sim.fail && sim.fail.q === q) || sim.broken[q]) return;
      cons.push({ i: b.i, j: b.j, L: Math.hypot(p[b.j].x - p[b.i].x, p[b.j].y - p[b.i].y), q: q });
    });
    if (sim.fail && sim.fail.q != null) {
      /* the failed member becomes two loose halves */
      var b0 = M.B[sim.fail.q], A = p[b0.i], E = p[b0.j], mid = { x: (A.x + E.x) / 2, y: (A.y + E.y) / 2 };
      sim.halves = [{ x: mid.x, y: mid.y, px: mid.x, py: mid.y, end: b0.i }, { x: mid.x, y: mid.y, px: mid.x, py: mid.y, end: b0.j }];
    }
    sim.collapse = { p: p.map(function (q) { return { x: q.x, y: q.y, px: q.x, py: q.y }; }), cons: cons, t: 0 };
    sim.truck = { x: (sim.axles[0].x + sim.axles[1].x) / 2, y: (axleY(sim.axles[0]) + axleY(sim.axles[1])) / 2, vy: 0, rot: 0, vr: 0 };
  }
  function stepCollapse(dt) {
    var C = sim.collapse, M = sim.M, g = 900 * dt * dt, k;
    C.t += dt;
    C.p.forEach(function (q, i2) {
      if (M.N[i2].fixed) return;
      var vx = (q.x - q.px) * 0.99, vy = (q.y - q.py) * 0.99; q.px = q.x; q.py = q.y; q.x += vx; q.y += vy + g;
      if (q.y > H / cam.s + 400) q.y = H / cam.s + 400;
    });
    for (k = 0; k < 6; k++) C.cons.forEach(function (cn) {
      var a = C.p[cn.i], b = C.p[cn.j], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, df = (L - cn.L) / L;
      var fa = M.N[cn.i].fixed ? 0 : M.N[cn.j].fixed ? 1 : 0.5, fb = M.N[cn.j].fixed ? 0 : M.N[cn.i].fixed ? 1 : 0.5;
      a.x += dx * df * fa; a.y += dy * df * fa; b.x -= dx * df * fb; b.y -= dy * df * fb;
    });
    (sim.halves || []).forEach(function (h) {
      var vx = (h.x - h.px) * 0.98, vy = (h.y - h.py) * 0.98; h.px = h.x; h.py = h.y; h.x += vx; h.y += vy + g;
      var e = C.p[h.end], dx = h.x - e.x, dy = h.y - e.y, L = Math.hypot(dx, dy) || 1, want = Math.hypot(M.B[sim.fail.q].L0 / 2, 0);
      h.x = e.x + dx / L * want; h.y = e.y + dy / L * want;
    });
    /* the truck rides the road if it still holds, otherwise it drops */
    var tr = sim.truck;
    tr.vy += 900 * dt; tr.y += tr.vy * dt; tr.rot += tr.vr * dt;
    var under = tr.x < lv.L * G || tr.x > lv.R * G ? DECK : roadUnder(tr.x);
    if (under != null && tr.y >= under - 2) { tr.vy = Math.max(0, (under - tr.y) / dt * 0.2); tr.y = under; tr.vr *= 0.9; }
    else if (under == null) tr.vr += (tr.x > (lv.L + lv.R) / 2 * G ? 1 : -1) * dt * 1.2;
    if (C.t > 2.2) return "lost";
    return "";
  }
  function roadUnder(x) {
    var C = sim.collapse, best = null;
    sim.road.forEach(function (seg) {
      if ((sim.fail && seg.q === sim.fail.q) || sim.broken[seg.q]) return;
      var A = C.p[seg.from], B = C.p[seg.to]; if (x < Math.min(A.x, B.x) || x > Math.max(A.x, B.x)) return;
      var t = (x - A.x) / (B.x - A.x); best = A.y + (B.y - A.y) * t;
    });
    return best;
  }

  function totalStars() { return T.levels.reduce(function (a, l) { return a + T.stars(l.i); }, 0); }
  var KIND = { buckle: "buckled", crush: "was crushed", snap: "snapped", wobble: "folded" };
  function finish(res) {
    phase = res; setButtons();
    var nx = T.next(li);
    if (res === "won") {
      var spent = total(), stars = spent <= lv.budget * 0.75 ? 3 : spent <= lv.budget * 0.9 ? 2 : 1;
      var prev = api.save("cost2-" + lv.key); if (prev == null || spent < prev) api.save("cost2-" + lv.key, spent);
      var rec = T.record(li, stars); api.best.set(totalStars(), "\u2605 " + totalStars(), "max");
      var sagMM = Math.round(sim.maxSag / G * SPAN_M * 1000);
      if (sim.lost.length) stars = Math.min(stars, 1);
      api.finish({ title: sim.lost.length ? "It held, just!" : "The bridge held!", stars: stars, rec: rec, level: lv.name, score: "$" + spent,
        html: "<p>Cost <b>$" + spent.toLocaleString("en-US") + "</b> of $" + lv.budget.toLocaleString("en-US") + ". The busiest member reached <b>" + Math.round(sim.peak * 100) + "%</b> of its limit, and the deck dipped <b>" + sagMM + " mm</b> under the truck." + (sim.lost.length ? " One member failed on the way, but the rest of the truss carried the load." : "") +
          (prev != null && spent >= prev ? " Your best here: $" + prev.toLocaleString("en-US") + "." : "") + "</p>", newBest: prev != null && spent < prev,
        near: stars < 3 ? "Build it for $" + Math.floor(lv.budget * 0.75).toLocaleString("en-US") + " or less for 3 stars." : "",
        next: nx >= 0 ? function () { load(nx, true); } : null,
        retry: stopTest, levels: showMap,
        extra: [{ label: "See the chassis FEA", href: "projects/go-kart.html" }] });
      var sp = toScreen(lv.R * G + 60, DECK - 30); c.burst(sp.x, sp.y, { n: 30, colors: [P.good, P.hi, P.acc] });
    } else {
      var f = sim.first || sim.fail || {}, what = f.m === "road" ? "road member" : f.m === "strut" ? "strut" : "beam", fix;
      if (f.kind === "wobble") fix = "A joint had nothing to hold its shape, so the frame folded like a hinge. Every joint needs to be part of a triangle.";
      else if (f.kind === "buckle") fix = "Long members in compression bow out sideways. Shorten it by adding a joint in the middle, or use a steel Strut.";
      else if (f.kind === "crush") fix = "It was being squeezed too hard. Add a beam beside it, or a triangle below, to share the load.";
      else fix = "It was being stretched too hard. A deeper truss, or another triangle around it, spreads the pull.";
      api.finish({ title: "The bridge failed", stars: null, level: lv.name,
        html: "<p>" + (f.kind === "wobble" ? "The marked <b>joint</b> was free to move." : "The marked <b>" + what + "</b> " + KIND[f.kind] + (f.kind === "snap" ? " under tension." : " under compression.")) + "</p><p>" + fix + "</p>",
        retry: stopTest, levels: showMap, extra: lv.guide ? [{ label: "Show me a design", onClick: function () { stopTest(); showGuide = true; setButtons(); } }] : null });
    }
  }

  /* ---------- Expert: reading a truss without a calculator ---------- */
  function solveTruss(L) {
    var names = Object.keys(L.nodes), id = {}, n = names.length, m = L.mem.length, cols = m, i, j, k;
    names.forEach(function (nm, q) { id[nm] = q; });
    L.sup.forEach(function (s) { cols += s[1].length; });
    var A = [], b = [];
    for (i = 0; i < 2 * n; i++) { A.push(new Array(cols).fill(0)); b.push(0); }
    L.mem.forEach(function (mm, q) {
      var p1 = L.nodes[mm[0]], p2 = L.nodes[mm[1]], len2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), ux = (p2[0] - p1[0]) / len2, uy = (p2[1] - p1[1]) / len2;
      var a = id[mm[0]], d = id[mm[1]];
      A[2 * a][q] += ux; A[2 * a + 1][q] += uy; A[2 * d][q] -= ux; A[2 * d + 1][q] -= uy;
    });
    k = m; L.sup.forEach(function (s) { s[1].split("").forEach(function (dd) { A[2 * id[s[0]] + (dd === "x" ? 0 : 1)][k++] = 1; }); });
    Object.keys(L.loads).forEach(function (nm) { b[2 * id[nm]] -= L.loads[nm][0]; b[2 * id[nm] + 1] -= L.loads[nm][1]; });
    var N2 = 2 * n;
    for (i = 0; i < N2; i++) {
      var piv = i; for (j = i + 1; j < N2; j++) if (Math.abs(A[j][i]) > Math.abs(A[piv][i])) piv = j;
      var t = A[i]; A[i] = A[piv]; A[piv] = t; t = b[i]; b[i] = b[piv]; b[piv] = t;
      for (j = i + 1; j < N2; j++) { var f = A[j][i] / A[i][i]; if (!f) continue; for (k = i; k < cols; k++) A[j][k] -= f * A[i][k]; b[j] -= f * b[i]; }
    }
    var x = new Array(cols).fill(0);
    for (i = N2 - 1; i >= 0; i--) { var s2 = b[i]; for (k = i + 1; k < cols; k++) s2 -= A[i][k] * x[k]; x[i] = s2 / A[i][i]; }
    return x.slice(0, m).map(function (v) { return Math.abs(v) < 1e-9 ? 0 : v; });
  }
  var ask = null;
  function startStat() {
    var F = solveTruss(lv), xs = [], ys = [];
    Object.keys(lv.nodes).forEach(function (k) { xs.push(lv.nodes[k][0]); ys.push(lv.nodes[k][1]); });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var s = Math.min(70, (W - 140) / Math.max(1, x1 - x0), (H - 300) / Math.max(1, y1 - y0));
    var ox = W / 2 - (x0 + x1) / 2 * s, oy = (H - 90) / 2 + (y0 + y1) / 2 * s;
    stat = { F: F, s: s, ox: ox, oy: oy, picked: {}, tries: 0, done: false };
    showAsk();
  }
  function spt(nm) { var p = lv.nodes[nm]; return { x: stat.ox + p[0] * stat.s, y: stat.oy - p[1] * stat.s }; }
  function memAt(p) {
    var best = -1, bd = 22 / cssScale();
    lv.mem.forEach(function (mm, q) {
      var a = spt(mm[0]), b = spt(mm[1]), dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
      var d = Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y); if (d < bd && t > 0.1 && t < 0.9) { bd = d; best = q; }
    });
    return best;
  }
  function showAsk() {
    hideAsk();
    var view = c.cv.parentNode, f = document.createElement("form");
    f.className = "br-ask"; f.setAttribute("novalidate", "");
    var q = lv.mode === "zero" ? "Tap the members with zero force." : lv.mode === "tc" ? "Tap each member: stretched or squeezed." : "Tap the member with the most force.";
    f.innerHTML = '<span class="br-ask-q">' + q + '</span><span class="br-ask-n" aria-live="polite"></span><button class="btn btn-sm btn-primary" type="submit">Check</button>';
    f.addEventListener("submit", function (e) { e.preventDefault(); checkStat(); });
    view.appendChild(f); ask = f; askCount();
  }
  function askCount() {
    var n = ask && ask.querySelector(".br-ask-n"); if (!n) return;
    var k = Object.keys(stat.picked).filter(function (q) { return stat.picked[q]; }).length;
    n.textContent = lv.mode === "tc" ? k + " of " + lv.mem.length + " marked" : lv.mode === "max" ? (k ? "1 picked" : "") : k + " picked";
  }
  function hideAsk() { if (ask) { ask.remove(); ask = null; } }
  function checkStat() {
    if (!stat || stat.done) return;
    var ok = false, why = "";
    if (lv.mode === "zero") {
      var want = [], got = Object.keys(stat.picked).filter(function (k) { return stat.picked[k]; }).map(Number);
      stat.F.forEach(function (v, q) { if (v === 0) want.push(q); });
      var wrong = got.filter(function (q) { return stat.F[q] !== 0; }).length, missed = want.filter(function (q) { return !stat.picked[q]; }).length;
      ok = !wrong && !missed;
      why = wrong ? wrong + " of your picks " + (wrong > 1 ? "carry" : "carries") + " force." : missed ? "You have missed " + (missed > 1 ? "some" : "one") + "." : "";
    } else if (lv.mode === "tc") {
      var unmarked = lv.mem.filter(function (mm, q) { return !stat.picked[q]; }).length;
      if (unmarked) { note("Mark every member first: " + unmarked + " to go."); return; }
      var bad = stat.F.filter(function (v, q) { return (v > 0 ? "t" : "c") !== stat.picked[q]; }).length;
      ok = !bad; why = bad + " member" + (bad > 1 ? "s are" : " is") + " the wrong way round.";
    } else {
      var pk = Object.keys(stat.picked).filter(function (k) { return stat.picked[k]; }).map(Number)[0];
      if (pk == null) { note("Tap a member first."); return; }
      var mx = 0, mi = -1; stat.F.forEach(function (v, q) { if (Math.abs(v) > mx) { mx = Math.abs(v); mi = q; } });
      ok = pk === mi; why = "That one carries " + Math.round(Math.abs(stat.F[pk]) / mx * 100) + "% of the busiest.";
    }
    stat.tries++;
    if (!ok) { api.sfx("bad"); api.buzz(50); note("Not yet. " + why, 3400); return; }
    stat.done = true; hideAsk(); api.sfx("good");
    var stars = stat.tries === 1 ? 3 : stat.tries === 2 ? 2 : 1, rec = T.record(li, stars), nx = T.next(li);
    api.best.set(totalStars(), "\u2605 " + totalStars(), "max");
    c.burst(W / 2, H / 3, { n: 36, colors: [P.good, P.hi, P.acc] });
    var ans = lv.mode === "zero" ? "<p>Right: " + stat.F.filter(function (v) { return v === 0; }).length + " members carry nothing under this load. They still matter: they brace the truss against buckling and carry other loads.</p>" :
      lv.mode === "tc" ? "<p>Right. In a sagging truss the top chord is squeezed and the bottom chord is stretched, just like the top and bottom of a bent ruler. The diagonals alternate.</p>" :
      "<p>Right. The lower member at the wall carries the whole moment of both loads back into the wall, so it works hardest. Every member force is now on the drawing.</p>";
    setTimeout(function () {
      api.finish({ title: "Spot on", stars: stars, rec: rec, level: lv.name, score: stars + " stars", html: ans,
        near: stars < 3 ? "Get it on the first try for 3 stars." : "",
        next: nx >= 0 ? function () { load(nx, true); } : null, retry: function () { load(li, true); }, levels: showMap });
    }, 900);
  }
  function pickMember(q) {
    if (!stat || stat.done || q < 0) return;
    if (lv.mode === "tc") stat.picked[q] = !stat.picked[q] ? "t" : stat.picked[q] === "t" ? "c" : "";
    else if (lv.mode === "max") { var was = stat.picked[q]; stat.picked = {}; stat.picked[q] = !was; }
    else stat.picked[q] = !stat.picked[q];
    api.sfx(stat.picked[q] ? "place" : "remove"); askCount();
  }

  /* ---------- drawing ---------- */
  function matCol(m) { return m === "road" ? P.ink : m === "strut" ? P.part : P.acc; }
  function beamLine(x1, y1, x2, y2, m, color, a) {
    ctx.lineCap = "round"; ctx.globalAlpha = a == null ? 1 : a;
    if (m === "road") {
      ctx.strokeStyle = color; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
    } else if (m === "strut") {
      ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    } else { ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  /* a buckled member is drawn bowed out sideways */
  function bowLine(a, e, amt, color, wdt) {
    var mx = (a.x + e.x) / 2, my = (a.y + e.y) / 2, dx = e.x - a.x, dy = e.y - a.y, L = Math.hypot(dx, dy) || 1;
    ctx.strokeStyle = color; ctx.lineWidth = wdt; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx - dy / L * amt, my + dx / L * amt, e.x, e.y); ctx.stroke();
  }
  function drawJoint(x, y, anchor, hi) {
    if (anchor) {
      ctx.fillStyle = P.ink; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 10, y + 14); ctx.lineTo(x + 10, y + 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = P.bg; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.stroke();
    } else { ctx.fillStyle = P.bg; ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.stroke(); }
    if (hi) { ctx.strokeStyle = P.acc; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.stroke(); }
  }
  function drawScene() {
    var Lx = lv.L * G, Rx = lv.R * G, X0 = cam.x0 - 400, X1 = cam.x1 + 400, YB = cam.y1 + 400, wx;
    ctx.fillStyle = P.bg; ctx.fillRect(X0, cam.y0 - 400, X1 - X0, YB - cam.y0 + 400);
    var wl = DECK + 3.3 * G;
    ctx.fillStyle = P.water; ctx.fillRect(Lx, wl, Rx - Lx, YB - wl);
    ctx.strokeStyle = P.acc; ctx.globalAlpha = 0.45; ctx.lineWidth = 1.5; ctx.beginPath();
    for (wx = Lx + 12; wx < Rx - 20; wx += 46) { ctx.moveTo(wx, wl + 12); ctx.quadraticCurveTo(wx + 8, wl + 5, wx + 16, wl + 12); }
    ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = P.panel; ctx.strokeStyle = P.ink; ctx.lineWidth = 2;
    ctx.fillRect(X0, DECK, Lx - X0, YB - DECK); ctx.fillRect(Rx, DECK, X1 - Rx, YB - DECK);
    ctx.beginPath(); ctx.moveTo(X0, DECK); ctx.lineTo(Lx, DECK); ctx.lineTo(Lx, YB); ctx.moveTo(X1, DECK); ctx.lineTo(Rx, DECK); ctx.lineTo(Rx, YB); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.rect(X0, DECK, Lx - X0, YB - DECK); ctx.rect(Rx, DECK, X1 - Rx, YB - DECK); ctx.clip();
    ctx.strokeStyle = P.line; ctx.lineWidth = 1; ctx.beginPath();
    for (var hx = X0; hx < X1; hx += 18) { ctx.moveTo(hx, YB); ctx.lineTo(hx + (YB - DECK), DECK); }
    ctx.stroke(); ctx.restore();
    if (lv.pier) {
      var pxl = lv.pier[0] * G, py = DECK + lv.pier[1] * G;
      ctx.fillStyle = P.panel; ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.fillRect(pxl - 28, py, 56, YB - py); ctx.strokeRect(pxl - 28, py, 56, YB - py);
    }
    if (lv.towers) {
      ctx.fillStyle = P.panel; ctx.strokeStyle = P.ink; ctx.lineWidth = 2;
      [lv.L, lv.R].forEach(function (cx) { var x = cx * G + (cx === lv.L ? -20 : 2); ctx.fillRect(x, DECK - G - 14, 18, G + 14); ctx.strokeRect(x, DECK - G - 14, 18, G + 14); });
    }
    ctx.fillStyle = P.muted; ctx.font = wfont(13, 600); ctx.textAlign = "left"; ctx.fillText("START", Lx - (portrait ? 1.05 : 1.5) * G, DECK + 24);
    ctx.textAlign = "right"; ctx.fillText("FINISH", Rx + (portrait ? 1.05 : 1.5) * G, DECK + 24);
  }
  function drawTruck(x0, y0, x1, y1, rot) {
    var ang = Math.atan2(y1 - y0, x1 - x0) + (rot || 0), heavy = lv.truck > 1.5;
    ctx.save(); ctx.translate(x0, y0 - 6); ctx.rotate(ang);
    ctx.fillStyle = heavy ? P.part : P.acc; ctx.strokeStyle = P.ink; ctx.lineWidth = 2;
    if (heavy) { ctx.beginPath(); ctx.ellipse(18, -26, 26, 15, -0.15, 0, 7); ctx.fill(); ctx.stroke(); }
    else { ctx.fillRect(-14, -36, 52, 26); ctx.strokeRect(-14, -36, 52, 26); }
    ctx.fillStyle = P.ink; ctx.fillRect(40, -32, 24, 22);
    ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.fillRect(48, -28, 12, 9);
    ctx.fillStyle = P.ink; ctx.fillRect(-16, -12, 82, 6);
    [0, 55].forEach(function (wx) { ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(wx, -4, 9, 0, 7); ctx.fill(); ctx.fillStyle = P.panel; ctx.beginPath(); ctx.arc(wx, -4, 3.5, 0, 7); ctx.fill(); });
    ctx.restore();
  }
  function ui() { return 1 / Math.min(1, cssScale()); }
  function wfont(px, wt) { return (wt || 700) + " " + (px * ui() / cam.s).toFixed(1) + "px Inter, sans-serif"; }
  function label(x, y, text, col) {
    ctx.font = wfont(14); ctx.textAlign = "center"; var tw = ctx.measureText(text).width + 18;
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - tw / 2, y - 15, tw, 26, 13) : ctx.rect(x - tw / 2, y - 15, tw, 26); ctx.fill();
    var hgt = 26 * ui() / cam.s; ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - tw / 2, y - hgt * 0.58, tw, hgt, hgt / 2) : ctx.rect(x - tw / 2, y - hgt * 0.58, tw, hgt); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillText(text, x, y + hgt * 0.12);
  }
  function drawEdit(t) {
    /* guide design: dotted, tap to place */
    if (showGuide) {
      guideFor(lv).forEach(function (r) {
        if (beams.some(function (b) { return same(b, [r[0], r[1]], [r[2], r[3]]); })) return;
        var a = wp([r[0], r[1]]), e = wp([r[2], r[3]]);
        ctx.strokeStyle = matCol(MNAME[r[4]]); ctx.globalAlpha = 0.45 + 0.25 * Math.sin(t * 3); ctx.lineWidth = 5; ctx.setLineDash([8, 8]); ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(e.x, e.y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      });
    }
    /* grid dots */
    ctx.fillStyle = P.muted;
    for (var cx = lv.L; cx <= lv.R; cx++) for (var r = ROWS[0]; r <= ROWS[1]; r++) {
      if (!valid([cx, r]) || isAnchor([cx, r])) continue;
      ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(cx * G, DECK + r * G, 3, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    beams.forEach(function (b) {
      var p = wp(b.a), q = wp(b.b), failed = lastFail && lastFail.a && same(b, lastFail.a, lastFail.b);
      if (failed) { ctx.strokeStyle = P.bad; ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 6); ctx.lineWidth = 20; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.globalAlpha = 1; }
      beamLine(p.x, p.y, q.x, q.y, b.m, matCol(b.m));
    });
    var from = drag ? drag.from : sel, to = drag && drag.moved ? ptr : (sel && ptr ? ptr : null);
    if (kbd && sel && kc) to = wp(kc);
    if (from && to) {
      var p0 = wp(from), tgt = nearest(to), ok = tgt && valid(tgt) && glen(tgt, from) <= MAXLEN + 0.5, q0 = tgt ? wp(tgt) : to;
      beamLine(p0.x, p0.y, q0.x, q0.y, mat, ok ? matCol(mat) : P.bad, 0.55);
      if (tgt && ok) { ctx.fillStyle = P.ink; ctx.font = wfont(13, 600); ctx.textAlign = "center"; ctx.fillText("$" + Math.round(glen(tgt, from) / G * MAT[mat].cost), (p0.x + q0.x) / 2, (p0.y + q0.y) / 2 - 14); }
    }
    var js = {};
    beams.forEach(function (b) { js[key(b.a)] = b.a; js[key(b.b)] = b.b; });
    lv.a.forEach(function (a) { js[key(a)] = a; });
    Object.keys(js).forEach(function (k) { var p = js[k], q = wp(p); drawJoint(q.x, q.y, isAnchor(p), (sel && key(sel) === k) || (drag && key(drag.from) === k)); });
    if (kbd && kc) { var kq = wp(kc); ctx.strokeStyle = P.acc; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.strokeRect(kq.x - 15, kq.y - 15, 30, 30); ctx.setLineDash([]); }
    if (lastFail && lastFail.joint) { var jp = wp(lastFail.joint); ctx.strokeStyle = P.bad; ctx.lineWidth = 3; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 6); ctx.beginPath(); ctx.arc(jp.x, jp.y, 20, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    if (lastFail && lastFail.gap) { var gp = lastFail.gap; ctx.strokeStyle = P.bad; ctx.lineWidth = 3; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 6); ctx.beginPath(); ctx.arc(gp.x, gp.y, 22, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  function drawTest(t) {
    var M = sim.M, S = sim.S;
    M.B.forEach(function (b, q) {
      var a = nodePos(b.i), e = nodePos(b.j);
      if (sim.fail && sim.fail.q === q) {
        var ft = sim.fail.t;
        if (!sim.collapse) {
          ctx.strokeStyle = P.bad; ctx.globalAlpha = 0.3 + 0.3 * Math.sin(t * 10); ctx.lineWidth = 26; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(e.x, e.y); ctx.stroke(); ctx.globalAlpha = 1;
          if (sim.fail.kind === "buckle" || sim.fail.kind === "crush") bowLine(a, e, Math.min(18, ft * 30), P.bad, b.m === "road" ? 11 : 8);
          else { var mx = (a.x + e.x) / 2, my = (a.y + e.y) / 2, gap = Math.min(10, ft * 20), dx = e.x - a.x, dy = e.y - a.y, L = Math.hypot(dx, dy);
            beamLine(a.x, a.y, mx - dx / L * gap, my - dy / L * gap, b.m, P.bad); beamLine(mx + dx / L * gap, my + dy / L * gap, e.x, e.y, b.m, P.bad); }
        } else (sim.halves || []).forEach(function (h) { var en = nodePos(h.end); beamLine(en.x, en.y, h.x, h.y, b.m, P.bad); });
        return;
      }
      if (sim.broken[q] && !sim.collapse) { var ab = { x: a.x + (e.x - a.x) * 0.3, y: a.y + (e.y - a.y) * 0.3 + 10 }, eb = { x: e.x + (a.x - e.x) * 0.3, y: e.y + (a.y - e.y) * 0.3 + 10 };
        beamLine(a.x, a.y, ab.x, ab.y, b.m, P.bad, 0.6); beamLine(e.x, e.y, eb.x, eb.y, b.m, P.bad, 0.6); return; }
      if (sim.broken[q]) return;
      var r = S ? S.R[q].r : 0;
      if (sim.collapse) beamLine(a.x, a.y, e.x, e.y, b.m, api.heat(Math.min(1, r)));
      else beamLine(a.x, a.y, e.x, e.y, b.m, api.heat(r));
    });
    M.N.forEach(function (n, i) { var p = nodePos(i); drawJoint(p.x, p.y, n.fixed, false); });
    if (sim.fail && sim.fail.kind === "wobble" && !sim.collapse) { var wpn = nodePos(sim.fail.node); ctx.strokeStyle = P.bad; ctx.lineWidth = 4; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 10); ctx.beginPath(); ctx.arc(wpn.x, wpn.y, 24, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    if (sim.collapse) { var tr = sim.truck; drawTruck(tr.x - 27, tr.y, tr.x + 28, tr.y, tr.rot); }
    else { var a0 = sim.axles[0], a1 = sim.axles[1]; drawTruck(a0.x, axleY(a0), a1.x, axleY(a1), 0); }
    /* the label that names the failure, kept on screen while it happens */
    if (sim.fail) {
      var lp = sim.fail.q != null ? midOf(sim.fail.q) : nodePos(sim.fail.node), txt = sim.fail.kind === "wobble" ? "This joint can move: no triangle" : (sim.fail.m === "road" ? "Road " : sim.fail.m === "strut" ? "Strut " : "Beam ") + KIND[sim.fail.kind] + "!";
      label(lp.x, Math.max(cam.y0 + 30, lp.y - 46), txt, P.bad);
    }
  }
  function draw(t) {
    c.begin();
    if (lv.type === "stat") { ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H); drawGrid(); if (stat) drawStat(); drawMsg(); return; }
    ctx.save(); ctx.translate(cam.ox, cam.oy); ctx.scale(cam.s, cam.s);
    drawScene();
    if (phase === "edit" || !sim) drawEdit(t); else drawTest(t);
    ctx.restore();
    /* screen-space overlays */
    if (phase === "edit") {
      var sp = total(), fr = Math.min(1, sp / lv.budget), bw = Math.min(260, W - 40), bx = 20, by = 14, U = ui();
      ctx.fillStyle = P.grid; ctx.fillRect(bx, by, bw, 9 * U);
      ctx.fillStyle = fr <= 0.75 ? P.good : fr <= 0.9 ? P.hi : P.part; ctx.fillRect(bx, by, bw * fr, 9 * U);
      ctx.fillStyle = P.muted; ctx.font = "600 " + Math.round(13 * U) + "px Inter, sans-serif"; ctx.textAlign = "left";
      ctx.fillText("$" + sp.toLocaleString("en-US") + " of $" + lv.budget.toLocaleString("en-US"), bx, by + 26 * U);
      if (showGuide) { ctx.textAlign = "right"; ctx.fillStyle = P.acc; ctx.fillText("Tap the dotted lines", W - 18, by + 26 * U); }
    } else if (sim) {
      var lx = 20, ly = 14, U2 = ui(), gr = ctx.createLinearGradient(lx, 0, lx + 150, 0);
      [0, 0.5, 0.8, 1].forEach(function (s) { gr.addColorStop(s, api.heat(s)); });
      ctx.fillStyle = gr; ctx.fillRect(lx, ly, 150, 9 * U2);
      ctx.fillStyle = P.muted; ctx.font = "600 " + Math.round(12 * U2) + "px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("Stress: low to limit", lx, ly + 26 * U2);
      ctx.fillText("Bending drawn " + MAG + "\u00d7 larger", lx, ly + 44 * U2);
    }
    drawMsg();
  }
  function drawMsg() {
    if (!msg || performance.now() > msg.until) return;
    var U3 = ui(), lh = 21 * U3;
    ctx.font = "600 " + Math.round(15 * U3) + "px Inter, sans-serif"; ctx.textAlign = "center";
    var words = msg.t.split(" "), lines = [], line = "", maxw = W - 60;
    words.forEach(function (w2) { var tl = line ? line + " " + w2 : w2; if (ctx.measureText(tl).width > maxw && line) { lines.push(line); line = w2; } else line = tl; });
    lines.push(line);
    var bh = 16 * U3 + lines.length * lh, tw = Math.min(W - 30, Math.max.apply(null, lines.map(function (l) { return ctx.measureText(l).width; })) + 32), y0 = lv.type === "stat" ? 44 : H - bh - 18;
    ctx.fillStyle = P.ink; ctx.globalAlpha = 0.92; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(W / 2 - tw / 2, y0, tw, bh, 12) : ctx.rect(W / 2 - tw / 2, y0, tw, bh); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = P.bg; lines.forEach(function (l, i) { ctx.fillText(l, W / 2, y0 + 8 * U3 + lh * 0.8 + i * lh); });
  }
  function drawGrid() {
    ctx.strokeStyle = P.grid; ctx.lineWidth = 1; ctx.beginPath();
    for (var gx = 0; gx <= W; gx += 30) { ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, H); }
    for (var gy = 0; gy <= H; gy += 30) { ctx.moveTo(0, gy + 0.5); ctx.lineTo(W, gy + 0.5); }
    ctx.stroke();
  }
  function arrowTo(x1, y1, x2, y2, color, w) {
    var a = Math.atan2(y2 - y1, x2 - x1);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w || 2.5;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - 8 * Math.cos(a), y2 - 8 * Math.sin(a)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 12 * Math.cos(a - 0.4), y2 - 12 * Math.sin(a - 0.4)); ctx.lineTo(x2 - 12 * Math.cos(a + 0.4), y2 - 12 * Math.sin(a + 0.4)); ctx.closePath(); ctx.fill();
  }
  function drawStat() {
    var show = stat.done, mx = Math.max.apply(null, stat.F.map(Math.abs)) || 1;
    lv.mem.forEach(function (mm, q) {
      var a = spt(mm[0]), b = spt(mm[1]), F = stat.F[q], pk = stat.picked[q];
      ctx.lineCap = "round";
      var colr = show ? (F === 0 ? P.muted : F > 0 ? P.acc : P.part) : pk === "t" ? P.acc : pk === "c" ? P.part : pk ? P.hi : P.steel;
      ctx.strokeStyle = colr; ctx.lineWidth = show ? 3 + 7 * Math.abs(F) / mx : pk ? 9 : 7;
      if (show && F === 0) ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
      var mxp = (a.x + b.x) / 2, myp = (a.y + b.y) / 2, lab = show ? (F === 0 ? "0" : Math.abs(F).toFixed(1) + (F > 0 ? " T" : " C")) : pk === "t" ? "Stretched" : pk === "c" ? "Squeezed" : pk === true ? (lv.mode === "max" ? "Busiest?" : "0") : "";
      if (lab) {
        ctx.font = "700 " + Math.round(12 * ui()) + "px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        var tw = ctx.measureText(lab).width + 10; ctx.fillStyle = P.panel; ctx.fillRect(mxp - tw / 2, myp - 9, tw, 18);
        ctx.fillStyle = colr; ctx.fillText(lab, mxp, myp); ctx.textBaseline = "alphabetic";
      }
    });
    lv.sup.forEach(function (s) {
      var p = spt(s[0]);
      ctx.fillStyle = P.panel; ctx.strokeStyle = P.ink; ctx.lineWidth = 2;
      if (lv.wall) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 16, p.y - 10); ctx.lineTo(p.x - 16, p.y + 10); ctx.closePath(); ctx.fill(); ctx.stroke(); return; }
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 12, p.y + 18); ctx.lineTo(p.x + 12, p.y + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (s[1] === "y") { [-7, 7].forEach(function (dx) { ctx.beginPath(); ctx.arc(p.x + dx, p.y + 23, 4, 0, 7); ctx.stroke(); }); ctx.beginPath(); ctx.moveTo(p.x - 18, p.y + 28); ctx.lineTo(p.x + 18, p.y + 28); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(p.x - 18, p.y + 18); ctx.lineTo(p.x + 18, p.y + 18); ctx.stroke(); }
    });
    if (lv.wall) {
      var top = spt("A"), bot = spt("B"), wx = top.x - 16;
      ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wx, top.y - 40); ctx.lineTo(wx, bot.y + 40); ctx.stroke();
      ctx.lineWidth = 1.2; ctx.beginPath(); for (var hy = top.y - 40; hy < bot.y + 40; hy += 12) { ctx.moveTo(wx, hy); ctx.lineTo(wx - 10, hy + 10); } ctx.stroke();
    }
    Object.keys(lv.nodes).forEach(function (nm) {
      var p = spt(nm);
      ctx.fillStyle = P.bg; ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, 7); ctx.fill(); ctx.stroke();
    });
    Object.keys(lv.loads).forEach(function (nm) {
      var p = spt(nm), L = lv.loads[nm], mag = Math.hypot(L[0], L[1]), ux = L[0] / mag, uy = -L[1] / mag;
      arrowTo(p.x - ux * 60, p.y - uy * 60 - 8, p.x - ux * 8, p.y - uy * 8 - 2, P.bad, 3);
      ctx.fillStyle = P.bad; ctx.font = "700 " + Math.round(13 * ui()) + "px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText(mag + " kN", p.x + 8, p.y - uy * 52);
    });
    if (show) {
      ctx.textAlign = "left"; ctx.font = "600 13px Inter, sans-serif";
      ctx.fillStyle = P.acc; ctx.fillText("T = stretched", 16, 26); ctx.fillStyle = P.part; ctx.fillText("C = squeezed", 120, 26); ctx.fillStyle = P.muted; ctx.fillText("dashed = no force", 224, 26);
    } else if (lv.mode === "tc") {
      ctx.textAlign = "left"; ctx.font = "600 13px Inter, sans-serif"; ctx.fillStyle = P.muted; ctx.fillText("Tap once: stretched. Twice: squeezed.", 16, 26);
    }
  }
  function hud() {
    if (lv.type === "stat") { api.hud("<span><b>" + T.label(li) + "</b></span><span>" + lv.name + "</span>"); return; }
    var spent = total(), over = spent > lv.budget;
    api.hud("<span><b>" + T.label(li) + "</b></span><span>" + lv.name + "</span><span>Cost <b" + (over ? " style='color:" + P.bad + "'" : "") + ">$" + spent.toLocaleString("en-US") + "</b> / $" + lv.budget.toLocaleString("en-US") + "</span>");
  }
  function setButtons() {
    var isStat = lv && lv.type === "stat";
    var t = document.getElementById("br-test"); if (t) { t.textContent = phase === "edit" ? "Test" : "Edit"; t.hidden = isStat; }
    ["road", "beam", "strut"].forEach(function (m) {
      var b = document.getElementById("br-" + m); if (!b) return;
      b.setAttribute("aria-pressed", String(mat === m)); b.className = "btn btn-sm " + (mat === m ? "btn-primary" : "btn-ghost");
      b.disabled = phase !== "edit"; b.hidden = isStat || (m === "strut" && !(lv && lv.buckle));
    });
    ["br-undo", "br-clear"].forEach(function (id) { var b = document.getElementById(id); if (b) { b.disabled = phase !== "edit"; b.hidden = isStat; } });
    var g = document.getElementById("br-guide"); if (g) { g.hidden = isStat || !lv.guide || lv.guide === "show"; g.disabled = phase !== "edit"; g.textContent = showGuide ? "Build it for me" : "Show me"; }
  }
  function buildGuide() {
    var before = beams.slice(), added = 0;
    guideFor(lv).forEach(function (r) { if (connect([r[0], r[1]], [r[2], r[3]], MNAME[r[4]], true)) added++; });
    if (added) { undo.push({ set: before }); api.sfx("good"); note("Built. Press Test to send the truck."); }
  }

  /* ---------- input ---------- */
  function nearest(p) {
    var cx = Math.round(p.x / G), r = Math.round((p.y - DECK) / G), rad = Math.max(24, 26 / (cssScale() * cam.s));
    return Math.hypot(cx * G - p.x, DECK + r * G - p.y) < rad ? [cx, r] : null;
  }
  function segDist(p, a, q) {
    var dx = q.x - a.x, dy = q.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    return { d: Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y), t: t };
  }
  function beamAt(p) {
    var best = null, bd = Math.max(12, 16 / (cssScale() * cam.s));
    beams.forEach(function (b) { var r = segDist(p, wp(b.a), wp(b.b)); if (r.d < bd && r.t > 0.15 && r.t < 0.85) { bd = r.d; best = b; } });
    return best;
  }
  function guideAt(p) {
    if (!showGuide) return null;
    var best = null, bd = Math.max(16, 20 / (cssScale() * cam.s));
    guideFor(lv).forEach(function (r) {
      if (beams.some(function (b) { return same(b, [r[0], r[1]], [r[2], r[3]]); })) return;
      var s = segDist(p, wp([r[0], r[1]]), wp([r[2], r[3]])); if (s.d < bd && s.t > 0.12 && s.t < 0.88) { bd = s.d; best = r; }
    });
    return best;
  }
  function tapAt(n, p) {
    var gd = p && !sel ? guideAt(p) : null;
    if (gd && !(n && (isAnchor(n) || used(n)) && segDist(p, wp(n), wp(n)).d < 14)) { connect([gd[0], gd[1]], [gd[2], gd[3]], MNAME[gd[4]]); return; }
    if (n && valid(n)) {
      var exists = isAnchor(n) || used(n);
      if (sel && key(sel) !== key(n)) { if (connect(sel, n)) sel = n; return; }
      if (sel && key(sel) === key(n)) { sel = null; return; }
      if (exists) { sel = n; api.sfx("tap"); return; }
      note("Start from an anchor (the triangles) or a joint you have built.");
      return;
    }
    var b = p ? beamAt(p) : null; if (b) { remove(b); return; }
    sel = null;
  }
  api.on(c.cv, "pointerdown", function (e) {
    var cp = c.pt(e);
    if (lv.type === "stat") { pickMember(memAt(cp)); return; }
    if (phase !== "edit") return; e.preventDefault(); kbd = false;
    var p = toWorld(cp), n = nearest(p); ptr = p;
    if (n && valid(n) && (isAnchor(n) || used(n)) && !sel) { drag = { from: n, moved: false, x: p.x, y: p.y, p: p }; try { c.cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } return; }
    tapAt(n, p);
  });
  api.on(c.cv, "pointermove", function (e) { if (lv.type === "stat") return; var p = toWorld(c.pt(e)); ptr = p; if (drag && Math.hypot(p.x - drag.x, p.y - drag.y) > 12) drag.moved = true; });
  api.on(c.cv, "pointerup", function (e) {
    if (!drag || lv.type === "stat") return; var p = toWorld(c.pt(e)), n = nearest(p);
    if (drag.moved) { if (n && key(n) !== key(drag.from)) connect(drag.from, n); }
    else { var gd = guideAt(drag.p); if (gd && segDist(drag.p, wp(drag.from), wp(drag.from)).d > 14) connect([gd[0], gd[1]], [gd[2], gd[3]], MNAME[gd[4]]); else sel = drag.from; }
    drag = null;
  });
  api.on(c.cv, "pointerleave", function () { if (!drag) ptr = null; });
  var kMem = 0;
  api.on(c.cv, "keydown", function (e) {
    var k = e.key, used2 = true;
    if (lv.type === "stat") {
      if (k === "ArrowRight" || k === "ArrowLeft") { kMem = (kMem + (k === "ArrowRight" ? 1 : lv.mem.length - 1)) % lv.mem.length; note("Member " + lv.mem[kMem].join("")); }
      else if (k === "Enter" || k === " ") pickMember(kMem);
      else used2 = false;
      if (used2) e.preventDefault();
      return;
    }
    if (k === "t" || k === "T") { phase === "edit" ? startTest() : stopTest(); }
    else if (phase !== "edit") used2 = false;
    else if (k === "ArrowLeft" || k === "ArrowRight" || k === "ArrowUp" || k === "ArrowDown") {
      kbd = true; kc = kc || [lv.L, 0];
      var nx = kc[0] + (k === "ArrowRight") - (k === "ArrowLeft"), ny = kc[1] + (k === "ArrowDown") - (k === "ArrowUp");
      if (nx >= lv.L && nx <= lv.R && ny >= ROWS[0] && ny <= ROWS[1]) kc = [nx, ny];
    }
    else if (k === "Enter" || k === " ") { kbd = true; tapAt(kc, null); }
    else if (k === "Escape" && sel) { sel = null; }
    else if (k === "r" || k === "R") { mat = "road"; setButtons(); }
    else if (k === "b" || k === "B") { mat = "beam"; setButtons(); }
    else if ((k === "s" || k === "S") && lv.buckle) { mat = "strut"; setButtons(); }
    else if (k === "Backspace" || k === "Delete" || k === "u" || k === "U" || (k === "z" && (e.ctrlKey || e.metaKey))) undoLast();
    else used2 = false;
    if (used2) e.preventDefault();
  });

  api.info("<p>Drag from a triangle anchor or a joint to a grid point to place a member, or tap one point and then another. Tap the middle of a member to remove it. Dotted lines are a suggested design: tap one to place it. <b>Road</b> carries the truck; <b>Beam</b> is cheaper and makes the triangles that hold the road up. On Very hard levels, a <b>Strut</b> is a steel member that resists buckling.</p>" +
    "<p>Press <b>Test</b> to send the truck. The whole truss is solved exactly every frame. Members shade from blue to red as they approach their limit, like an FEA stress plot, and the bending is drawn many times larger so you can see it. If a member fails, it is marked and named.</p>" +
    "<p>Keyboard: arrows move the cursor, <kbd>Enter</kbd> picks points, <kbd>R</kbd> road, <kbd>B</kbd> beam, <kbd>S</kbd> strut, <kbd>U</kbd> undo, <kbd>T</kbd> test.</p>");
  api.controls([
    { id: "br-test", label: "Test", primary: true, onClick: function () { phase === "edit" ? startTest() : stopTest(); } },
    { id: "br-guide", label: "Show me", onClick: function () { if (!showGuide) { showGuide = true; note("Tap the dotted lines to place them, or press Build it for me."); } else buildGuide(); setButtons(); } },
    { id: "br-road", label: "Road", onClick: function () { mat = "road"; setButtons(); } },
    { id: "br-beam", label: "Beam", onClick: function () { mat = "beam"; setButtons(); } },
    { id: "br-strut", label: "Strut", onClick: function () { mat = "strut"; setButtons(); } },
    { id: "br-undo", label: "Undo", onClick: undoLast },
    { id: "br-clear", label: "Clear", onClick: function () { if (!beams.length) return; undo.push({ set: beams.slice() }); beams = []; persist(); sel = null; lastFail = null; } },
    { id: "br-levels", label: "Levels", onClick: showMap }
  ]);
  c.onfit = function () { if (lv && lv.type === "stat" && stat) startStat(); };
  return {
    start: function () {
      P = api.pal(); load(T.resume(), true);
      api.loop(function (dt, t) {
        if (phase === "test" && sim) {
          var n = Math.max(1, Math.ceil(Math.min(dt, 0.05) / (1 / 120))), h = Math.min(dt, 0.05) / n, r = "";
          for (var i = 0; i < n && !r; i++) r = step(h);
          if (r) finish(r);
        }
        draw(t || 0); hud();
      });
    },
    theme: function () { P = api.pal(); },
    stop: hideAsk,
    debug: {
      levels: LEVELS, track: T, solveTruss: solveTruss, guideFor: guideFor, W: W, H: H,
      load: function (i) { load(i, false); },
      design: function (list) { beams = fromRows(list); return total(); },
      guide: function () { beams = []; guideFor(lv).forEach(function (r) { connect([r[0], r[1]], [r[2], r[3]], MNAME[r[4]], true); }); return { cost: total(), n: beams.length, want: guideFor(lv).length }; },
      run: function (maxT) {
        startTest(); if (phase !== "test") return { result: "blocked", gap: lastFail && lastFail.gap, msg: msg && msg.t };
        var r = "", k;
        for (k = 0; k < (maxT || 40) * 120 && !r; k++) r = step(1 / 120);
        var out = { result: r || "timeout", peak: +sim.peak.toFixed(3), fail: sim.fail ? { kind: sim.fail.kind, m: sim.fail.m, q: sim.fail.q } : null, cost: total(), budget: lv.budget, sagMM: Math.round(sim.maxSag / G * SPAN_M * 1000) };
        if (r) finish(r); else stopTest();
        return out;
      },
      step: function (h) { return sim ? step(h) : ""; }, draw: function () { draw(1); }, startTest: startTest, sim: function () { return sim; },
      stat: function () { return stat; }, pick: function (q) { pickMember(q); }, check: checkStat,
      tap: function (wx, wy) { tapAt(nearest({ x: wx, y: wy }), { x: wx, y: wy }); },
      state: function () { return { phase: phase, beams: beams.length, cost: total(), sel: sel, li: li, showGuide: showGuide, cam: cam }; }
    }
  };
});
