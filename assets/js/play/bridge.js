/* Bridge Builder: place beams within budget, then send a truck across. Members are coloured by strain, like an FEA plot.
   Very hard levels add Euler buckling and steel struts. Expert levels are hand statics: method of joints and sections. */
PG.register("bridge", function (api) {
  "use strict";
  var W = 900, H = 560, G = 60, DECK = 300, ROWS = [-3, 3];
  var c = api.canvas(W, H), ctx = c.ctx, P = api.pal();
  var MAT = { road: { cost: 150, label: "Road" }, beam: { cost: 100, label: "Beam" }, strut: { cost: 220, label: "Strut" } };
  /* stiffness, strain limits (tension, compression), density, gravity, longest beam */
  var EA = 2.4e6, TEN = 0.010, COMP = 0.007, RHO = 0.006, GR = 500, MAXLEN = 136, SPEED = 110;
  var BUILD = [
    { key: "b1", name: "Short span", L: 5, R: 10, a: [[5, 0], [10, 0], [5, 1], [10, 1]], budget: 2800, truck: 1,
      hint: "A road on its own sags and snaps. Add beams under it to make triangles: a triangle cannot change shape." },
    { key: "b2", name: "Wider gap", L: 4, R: 11, a: [[4, 0], [11, 0], [4, 1], [11, 1], [4, 2], [11, 2]], budget: 3900, truck: 1,
      hint: "Seven spaces wide. Deeper trusses are stiffer: the lower anchors are there to use." },
    { key: "b3", name: "Tight budget", L: 4, R: 11, a: [[4, 0], [11, 0], [4, 1], [11, 1]], budget: 3300, truck: 1,
      hint: "Same gap, less money. Every beam has to earn its place." },
    { key: "b4", name: "River pier", L: 2, R: 12, a: [[2, 0], [12, 0], [2, 1], [12, 1], [7, 2]], pier: [7, 2], budget: 5600, truck: 1,
      hint: "Ten spaces is too far for one truss. Rest the middle on the pier." },
    { key: "b5", name: "Cement truck", L: 4, R: 11, a: [[4, 0], [11, 0], [4, 1], [11, 1], [4, 2], [11, 2]], budget: 5400, truck: 2.2,
      hint: "A loaded mixer, more than twice the weight. The members near the cliffs work hardest: the lowest anchors can help there." },
    { key: "b6", name: "Through truss", L: 3, R: 12, a: [[3, 0], [12, 0], [3, -1], [12, -1], [3, -2], [12, -2]], towers: true, budget: 5400, truck: 1,
      hint: "No anchors below the road this time. Build the truss above the deck, off the towers." },
    { key: "v1", name: "Euler's rule", L: 4, R: 11, a: [[4, 0], [11, 0], [4, 1], [11, 1], [4, 2], [11, 2]], budget: 4450, truck: 2, buckle: true,
      hint: "From here on, members in compression buckle like real columns: the load they can carry falls with length squared. Keep compression members short, or use a steel Strut." },
    { key: "v2", name: "Heavy haul", L: 4, R: 11, a: [[4, 0], [11, 0], [4, 1], [11, 1], [4, 2], [11, 2]], budget: 6550, truck: 2.8, buckle: true,
      hint: "A heavy hauler on a buckling bridge. Struts cost about twice as much as beams, carry three times the compression and twice the tension. Put them only where the squeeze is." },
    { key: "v3", name: "Long span", L: 2, R: 12, a: [[2, 0], [12, 0], [2, 1], [12, 1], [2, 2], [12, 2]], budget: 6750, truck: 1.6, buckle: true,
      hint: "Ten spaces, no pier, and buckling is on. The middle of a long span sees the biggest bending, so the chords there work hardest." }
  ];
  BUILD.forEach(function (l) { l.type = "build"; });

  /* Expert: statics. Coordinates in metres with y up, loads in kN. */
  var WARREN = { A: [0, 0], B: [4, 0], C: [8, 0], D: [12, 0], E: [2, 3], F: [6, 3], G: [10, 3] };
  var WARREN_M = [["A", "B"], ["B", "C"], ["C", "D"], ["E", "F"], ["F", "G"], ["A", "E"], ["E", "B"], ["B", "F"], ["F", "C"], ["C", "G"], ["G", "D"]];
  var PRATT = { A: [0, 0], B: [3, 0], C: [6, 0], D: [9, 0], E: [12, 0], F: [3, 3], G: [6, 3], H: [9, 3] };
  var PRATT_M = [["A", "B"], ["B", "C"], ["C", "D"], ["D", "E"], ["F", "G"], ["G", "H"], ["A", "F"], ["F", "B"], ["G", "C"], ["H", "D"], ["H", "E"], ["F", "C"], ["H", "C"]];
  var STATICS = [
    { type: "stat", key: "x1", name: "Method of sections", nodes: WARREN, mem: WARREN_M, sup: [["A", "xy"], ["D", "y"]], loads: { B: [0, -40], F: [0, -20] }, ask: ["E", "F"],
      hint: "A Warren roof truss, pinned at A and on a roller at D. Find the force in member EF. Cut through EF, BF and BC and take moments about B." },
    { type: "stat", key: "x2", name: "Zero-force members", nodes: PRATT, mem: PRATT_M, sup: [["A", "xy"], ["E", "y"]], loads: { C: [0, -60] }, zero: true,
      hint: "A Pratt truss with one load at C. Tap every member that carries no force at all, then press Check. Look for joints with two members in line and a third on its own." },
    { type: "stat", key: "x3", name: "Pratt diagonal", nodes: PRATT, mem: PRATT_M, sup: [["A", "xy"], ["E", "y"]], loads: { B: [0, -30], G: [0, -20] }, ask: ["F", "C"],
      hint: "Two loads, not symmetric. Find the force in the diagonal FC. Reactions first, then a section through FG, FC and BC." },
    { type: "stat", key: "x4", name: "Crane jib", nodes: { A: [0, 3], B: [0, 0], C: [4, 3], D: [4, 1.5], E: [8, 3] }, mem: [["A", "C"], ["C", "E"], ["B", "D"], ["D", "E"], ["C", "D"], ["A", "D"]],
      sup: [["A", "xy"], ["B", "xy"]], loads: { C: [0, -10], E: [0, -10] }, ask: ["B", "D"], wall: true,
      hint: "A jib bolted to a wall at A and B. Find the force in the lower member BD. B has only one member, so the wall pushes along it: take moments about A." }
  ];
  var LEVELS = BUILD.concat(STATICS);
  var T = api.track({ tiers: [
    { name: "Easy", note: "Build a truss and get the truck across.", levels: BUILD.slice(0, 2) },
    { name: "Hard", note: "Tight budgets, a pier, a heavy truck and a through truss.", need: 3, levels: BUILD.slice(2, 6) },
    { name: "Very hard", note: "Euler buckling is on, and steel struts join the kit.", need: 2, levels: BUILD.slice(6) },
    { name: "Expert", note: "No truck: solve the truss by hand, like an exam or a design check.", levels: STATICS }
  ] });
  (function () {
    var old = api.save("unlocked");
    if (old && !api.save("migrated")) {
      for (var i = 0; i < Math.min(old, 6); i++) if (!T.passed(i)) { var cs = api.save("cost" + i), b = BUILD[i].budget; T.record(i, cs == null ? 1 : cs <= b * 0.75 ? 3 : cs <= b * 0.9 ? 2 : 1); }
      api.save("migrated", 1);
    }
  })();

  var li = 0, lv, beams = [], undo = [], mat = "road", phase = "edit", sel = null, drag = null, ptr = null;
  var kc = null, kbd = false, msg = null, sim = null, stat = null;

  function key(p) { return p[0] + "," + p[1]; }
  function px(p) { return { x: p[0] * G, y: DECK + p[1] * G }; }
  function isAnchor(p) { return lv.a.some(function (a) { return a[0] === p[0] && a[1] === p[1]; }); }
  function valid(p) {
    if (p[1] < ROWS[0] || p[1] > ROWS[1]) return false;
    if (isAnchor(p)) return true;
    if (p[0] <= lv.L || p[0] >= lv.R) return false;
    if (lv.pier && p[0] === lv.pier[0] && p[1] > lv.pier[1]) return false;
    return true;
  }
  function used(p) { return beams.some(function (b) { return (b.a[0] === p[0] && b.a[1] === p[1]) || (b.b[0] === p[0] && b.b[1] === p[1]); }); }
  function len(b) { return Math.hypot(b.a[0] - b.b[0], b.a[1] - b.b[1]) * G; }
  function cost(b) { return Math.round(len(b) / G * MAT[b.m].cost); }
  function total() { return beams.reduce(function (s, b) { return s + cost(b); }, 0); }
  function same(b, p, q) { return (key(b.a) === key(p) && key(b.b) === key(q)) || (key(b.a) === key(q) && key(b.b) === key(p)); }
  function crossesPier(p, q) {
    if (!lv.pier) return false;
    var x0 = lv.pier[0] * G - 29, x1 = lv.pier[0] * G + 29, y0 = DECK + lv.pier[1] * G + 1;
    for (var i = 1; i < 20; i++) { var t = i / 20, x = (p[0] + (q[0] - p[0]) * t) * G, y = DECK + (p[1] + (q[1] - p[1]) * t) * G; if (x > x0 && x < x1 && y > y0) return true; }
    return false;
  }
  function note(t) { msg = { t: t, until: performance.now() + 2600 }; api.say(t); }
  function connect(p, q, m) {
    if (!valid(p) || !valid(q) || key(p) === key(q)) return false;
    var b = { a: p.slice(), b: q.slice(), m: m || mat };
    if (len(b) > MAXLEN + 0.5) { note("Too long. Beams can span at most two spaces."); api.sfx("bad"); return false; }
    if (beams.some(function (o) { return same(o, p, q); })) return false;
    if (crossesPier(p, q)) { note("That beam would pass through the pier."); api.sfx("bad"); return false; }
    if (total() + cost(b) > lv.budget) { note("Over budget. Remove something or use a cheaper beam."); api.sfx("bad"); return false; }
    beams.push(b); undo.push({ add: b }); persist(); api.sfx("place");
    var mid = px([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]); c.burst(mid.x, mid.y, { n: 6, colors: [b.m === "road" ? P.ink : b.m === "strut" ? P.part : P.acc], speed: 70 });
    return true;
  }
  function remove(b) { var i = beams.indexOf(b); if (i < 0) return; beams.splice(i, 1); undo.push({ del: b }); persist(); api.sfx("remove"); }
  function undoLast() {
    var u = undo.pop(); if (!u) return;
    if (u.add) { var i = beams.indexOf(u.add); if (i >= 0) beams.splice(i, 1); } else beams.push(u.del);
    persist(); api.sfx("remove");
  }
  var MCODE = { beam: 0, road: 1, strut: 2 }, MNAME = ["beam", "road", "strut"];
  function persist() { api.save("d" + li, beams.map(function (b) { return [b.a[0], b.a[1], b.b[0], b.b[1], MCODE[b.m]]; })); }

  function load(i, intro) {
    li = i; lv = LEVELS[i]; phase = "edit"; sim = null; sel = null; drag = null; undo = []; stat = null;
    api.clearOverlay(); hideAsk();
    if (lv.type === "stat") { startStat(); }
    else {
      kc = [lv.L, 0];
      var d = api.save("d" + i) || [];
      beams = d.map(function (r) { return { a: [r[0], r[1]], b: [r[2], r[3]], m: MNAME[r[4]] || "beam" }; });
      if (!lv.buckle) beams.forEach(function (b) { if (b.m === "strut") b.m = "beam"; });
      if (mat === "strut" && !lv.buckle) mat = "beam";
    }
    setButtons(); buildBg();
    if (intro) api.overlay("<h3>" + T.label(i) + ": " + lv.name + "</h3><p>" + lv.hint + "</p>" +
      (lv.type === "stat" ? "<p>Supports, loads and sizes are on the drawing. Members are pin jointed, so each one is in pure tension or compression.</p>" :
        "<p>Budget <b>$" + lv.budget.toLocaleString("en-US") + "</b>" + (lv.truck > 1 ? ", truck \u00d7" + lv.truck : "") + ". The truck needs a continuous <b>road</b> from cliff to cliff.</p>"),
      [{ label: lv.type === "stat" ? "Solve" : "Build", primary: true, onClick: function () { c.cv.focus({ preventScroll: true }); } }, { label: "Levels", onClick: showMap }]);
  }
  function showMap() { T.map(li, function (i) { load(i, true); }); }

  /* ---------- simulation ---------- */
  function startTest() {
    if (lv.type === "stat") return;
    var idx = {}, N = [];
    function node(p) {
      var k = key(p); if (idx[k] != null) return idx[k];
      var q = px(p); idx[k] = N.length; N.push({ x: q.x, y: q.y, vx: 0, vy: 0, m: 0.2, fx: 0, fy: 0, fixed: isAnchor(p) }); return idx[k];
    }
    var B = beams.map(function (b) {
      var i = node(b.a), j = node(b.b), L0 = len(b), rho = b.m === "strut" ? RHO * 1.6 : RHO;
      N[i].m += rho * L0 / 2; N[j].m += rho * L0 / 2;
      /* compression limit: a gentle length effect normally, Euler (1 / L squared) on buckling levels */
      var cl = lv.buckle ? COMP * Math.pow(G / L0, 2) * (b.m === "strut" ? 3 : 1) : COMP * Math.pow(G / L0, 0.6);
      return { i: i, j: j, L0: L0, k: EA / L0, cl: cl, tl: TEN * (b.m === "strut" ? 2 : 1), m: b.m, broken: false, r: 0, src: b };
    });
    B.forEach(function (b) {
      var mi = N[b.i].fixed ? N[b.j].m : N[b.j].fixed ? N[b.i].m : Math.min(N[b.i].m, N[b.j].m);
      b.c = 2 * 0.5 * Math.sqrt(b.k * mi);
    });
    var w = 4000 * lv.truck;
    sim = { N: N, B: B, idx: idx, t: 0, peak: 0, broke: 0, axles: [{ x: 40, on: "L", w: w }, { x: 95, on: "L", w: w }], fall: null, end: 0, why: "" };
    phase = "test"; sel = null; drag = null; api.clearOverlay(); setButtons(); api.sfx("tap");
  }
  function stopTest() { if (lv.type === "stat") return; phase = "edit"; sim = null; api.clearOverlay(); setButtons(); }

  function nextRoad(n, from) {
    var best = null, ba = 9;
    sim.B.forEach(function (b, k) {
      if (b.broken || b.m !== "road" || k === from) return;
      var o = b.i === n ? b.j : b.j === n ? b.i : -1; if (o < 0) return;
      var dx = sim.N[o].x - sim.N[n].x; if (dx < 5) return;
      var a = Math.abs(Math.atan2(sim.N[o].y - sim.N[n].y, dx));
      if (a < ba) { ba = a; best = { beam: k, to: o }; }
    });
    return best;
  }
  function anchorIdx(p) { return sim.idx[key(p)]; }
  function fail(why) { if (sim.fall || phase !== "test") return; sim.fall = { vy: 0, rot: 0 }; sim.why = why; sim.end = sim.t + 1.4; }
  function enter(ax, from, nb) {
    var N = sim.N, A = N[from], Bn = N[nb.to];
    if (Math.abs(Bn.y - A.y) / Math.max(1, Bn.x - A.x) > 0.75) return fail(sim.broke ? "A member gave way and the deck dropped under the truck." : "The road is too steep for the truck.");
    ax.on = nb.beam; ax.from = from; ax.to = nb.to;
  }
  function advance(ax, dx) {
    ax.x += dx;
    for (var guard = 0; guard < 6; guard++) {
      if (sim.fall) return;
      if (ax.on === "L") {
        ax.y = DECK; if (ax.x < lv.L * G) return;
        var s = anchorIdx([lv.L, 0]), nb = s == null ? null : nextRoad(s, -1);
        if (!nb) return fail("There is no road leaving the left cliff.");
        enter(ax, s, nb); continue;
      }
      if (ax.on === "R") { ax.y = DECK; return; }
      var b = sim.B[ax.on]; if (b.broken) return fail("A road member broke under the truck.");
      var A = sim.N[ax.from], Bn = sim.N[ax.to];
      if (ax.x <= Bn.x) { ax.t = Math.max(0, Math.min(1, (ax.x - A.x) / (Bn.x - A.x))); ax.y = A.y + (Bn.y - A.y) * ax.t; if (ax.y > DECK + 100) fail("The deck sagged too far."); return; }
      if (ax.to === anchorIdx([lv.R, 0])) { ax.on = "R"; continue; }
      var n2 = nextRoad(ax.to, ax.on);
      if (!n2) return fail("The road ends before the far cliff.");
      enter(ax, ax.to, n2);
    }
  }
  function step(h) {
    var N = sim.N, B = sim.B, ramp = Math.min(1, sim.t / 0.6), i, n;
    sim.t += h;
    for (i = 0; i < N.length; i++) { n = N[i]; n.fx = 0; n.fy = n.m * GR * ramp; }
    if (!sim.fall && sim.t > 0.8) {
      sim.axles.forEach(function (ax) { advance(ax, SPEED * h); });
      sim.axles.forEach(function (ax) {
        if (typeof ax.on !== "number" || sim.fall) return;
        N[ax.from].fy += ax.w * (1 - ax.t); N[ax.to].fy += ax.w * ax.t;
      });
    }
    for (i = 0; i < B.length; i++) {
      var b = B[i]; if (b.broken) continue;
      var a = N[b.i], d = N[b.j], dx = d.x - a.x, dy = d.y - a.y, L = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      var ux = dx / L, uy = dy / L, strain = (L - b.L0) / b.L0;
      var rv = (d.vx - a.vx) * ux + (d.vy - a.vy) * uy, f = b.k * (L - b.L0) + b.c * rv;
      a.fx += f * ux; a.fy += f * uy; d.fx -= f * ux; d.fy -= f * uy;
      var r = strain > 0 ? strain / b.tl : -strain / b.cl;
      b.r += (r - b.r) * Math.min(1, h * 30);
      if (sim.t > 0.7 && r > 1) { b.broken = true; sim.broke++; sim.snap = (sim.snap || 0) + 1; if (!sim.first) sim.first = { a: b.src.a, b: b.src.b, m: b.m, comp: strain < 0, t: +sim.t.toFixed(2), s: +strain.toFixed(4), ax: sim.axles.map(function (x) { return Math.round(x.x); }) }; }
      else if (sim.t > 0.7 && b.r > sim.peak) sim.peak = b.r;
    }
    for (i = 0; i < N.length; i++) {
      n = N[i]; if (n.fixed) continue;
      n.vx += n.fx / n.m * h; n.vy += n.fy / n.m * h;
      n.vx *= 1 - 0.4 * h; n.vy *= 1 - 0.4 * h;
      n.x += n.vx * h; n.y += n.vy * h;
    }
    if (sim.fall) { sim.fall.vy += GR * h; sim.axles.forEach(function (ax) { ax.y += sim.fall.vy * h; ax.x += 30 * h; }); sim.fall.rot += 1.2 * h; }
    var rear = sim.axles[0];
    if (!sim.fall && rear.on === "R" && rear.x > lv.R * G + 70) return "won";
    if (sim.fall && sim.t > sim.end) return "lost";
    return "";
  }
  function totalStars() { return T.levels.reduce(function (a, l) { return a + T.stars(l.i); }, 0); }
  function finish(res) {
    phase = res; setButtons();
    var nx = T.next(li);
    if (res === "won") {
      var spent = total(), stars = spent <= lv.budget * 0.75 ? 3 : spent <= lv.budget * 0.9 ? 2 : 1;
      var prev = api.save("cost" + li); if (prev == null || spent < prev) api.save("cost" + li, spent);
      var rec = T.record(li, stars); api.best.set(totalStars(), "\u2605 " + totalStars(), "max");
      api.finish({ title: "The bridge held", stars: stars, rec: rec, level: lv.name, score: "$" + spent,
        html: "<p>Cost <b>$" + spent.toLocaleString("en-US") + "</b> of $" + lv.budget.toLocaleString("en-US") + ". The most loaded member reached <b>" + Math.round(Math.min(1, sim.peak) * 100) + "%</b> of its limit" +
          (sim.broke ? ", and " + sim.broke + " member" + (sim.broke > 1 ? "s" : "") + " broke on the way." : ".") +
          (prev != null && spent >= prev ? " Your best here: $" + prev.toLocaleString("en-US") + "." : "") + "</p>", newBest: prev != null && spent < prev,
        near: stars < 3 ? "Build it for $" + Math.floor(lv.budget * 0.75).toLocaleString("en-US") + " or less for 3 stars." : "",
        next: nx >= 0 ? function () { load(nx, true); } : null,
        retry: stopTest, levels: showMap,
        extra: nx < 0 ? [{ label: "See the chassis FEA", href: "projects/go-kart.html" }] : null });
      var e = px([lv.R, 0]); c.burst(e.x + 60, e.y - 30, { n: 30, colors: [P.good, P.hi, P.acc] });
    } else {
      var f = sim.first;
      api.finish({ title: "Bridge failed", stars: null, level: lv.name,
        html: "<p>" + sim.why + "</p><p>" + (f ? "The first member to go was a " + MAT[f.m].label.toLowerCase() + " in " + (f.comp ? "compression" + (lv.buckle ? ": it buckled." : ".") : "tension.") + " " : "") + "Red members were closest to their limit.</p>",
        retry: stopTest, levels: showMap });
    }
  }

  /* ---------- statics: solve the truss exactly by the method of joints ---------- */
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
    /* Gaussian elimination with partial pivoting */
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
    var s = Math.min(62, 640 / Math.max(1, x1 - x0), 250 / Math.max(1, y1 - y0));
    var ox = W / 2 - (x0 + x1) / 2 * s, oy = 300 + (y0 + y1) / 2 * s - 40;
    stat = { F: F, s: s, ox: ox, oy: oy, picked: {}, tries: 0, done: false, askIdx: -1 };
    if (lv.ask) lv.mem.forEach(function (mm, q) { if ((mm[0] === lv.ask[0] && mm[1] === lv.ask[1]) || (mm[1] === lv.ask[0] && mm[0] === lv.ask[1])) stat.askIdx = q; });
    showAsk();
  }
  function spt(nm) { var p = lv.nodes[nm]; return { x: stat.ox + p[0] * stat.s, y: stat.oy - p[1] * stat.s }; }
  function memAt(p) {
    var best = -1, bd = 14;
    lv.mem.forEach(function (mm, q) {
      var a = spt(mm[0]), b = spt(mm[1]), dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
      var d = Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y); if (d < bd && t > 0.12 && t < 0.88) { bd = d; best = q; }
    });
    return best;
  }
  /* the answer panel is a small form over the bottom of the board */
  function showAsk() {
    hideAsk();
    var view = c.cv.parentNode, f = document.createElement("form");
    f.className = "br-ask"; f.setAttribute("novalidate", "");
    if (lv.zero) f.innerHTML = '<span class="br-ask-q">Tap the members with zero force.</span><span class="br-ask-n" aria-live="polite">0 picked</span><button class="btn btn-sm btn-primary" type="submit">Check</button>';
    else f.innerHTML = '<label class="br-ask-q" for="br-f">Force in <b>' + lv.ask.join("") + '</b></label>' +
      '<span class="br-ask-in"><input id="br-f" type="number" step="any" inputmode="decimal" placeholder="0.0" required><span>kN</span></span>' +
      '<span class="br-seg" role="radiogroup" aria-label="Tension or compression"><label><input type="radio" name="tc" value="t" checked><span>Tension</span></label><label><input type="radio" name="tc" value="c"><span>Compression</span></label></span>' +
      '<button class="btn btn-sm btn-primary" type="submit">Check</button>';
    f.addEventListener("submit", function (e) { e.preventDefault(); checkStat(f); });
    view.appendChild(f); ask = f;
  }
  function hideAsk() { if (ask) { ask.remove(); ask = null; } }
  function checkStat(f) {
    if (!stat || stat.done) return;
    stat.tries++;
    var ok = false, why = "";
    if (lv.zero) {
      var want = [], got = Object.keys(stat.picked).filter(function (k) { return stat.picked[k]; }).map(Number);
      stat.F.forEach(function (v, q) { if (v === 0) want.push(q); });
      var wrong = got.filter(function (q) { return stat.F[q] !== 0; }).length, missed = want.filter(function (q) { return !stat.picked[q]; }).length;
      ok = !wrong && !missed;
      why = wrong ? wrong + " of your picks " + (wrong > 1 ? "carry" : "carries") + " force." : missed ? "You have missed " + (missed > 1 ? "some" : "one") + "." : "";
    } else {
      var val = parseFloat(f.querySelector("#br-f").value), tc = f.querySelector("input[name=tc]:checked").value, truth = stat.F[stat.askIdx];
      if (!isFinite(val)) { stat.tries--; api.say("Type the size of the force in kN."); f.querySelector("#br-f").focus(); return; }
      var sign = truth > 0 ? "t" : "c", err = Math.abs(Math.abs(val) - Math.abs(truth)) / Math.abs(truth);
      if (val < 0) { tc = tc === "t" ? "c" : "t"; val = -val; }
      ok = sign === tc && err <= 0.02;
      why = sign !== tc && err <= 0.02 ? "The size is right, but check tension or compression." : err > 0.02 ? "The size is off. Check your reactions and lever arms." : "";
    }
    if (!ok) { api.sfx("bad"); api.buzz(50); api.shake(); note("Not yet. " + why); return; }
    stat.done = true; hideAsk(); api.sfx("good");
    var stars = stat.tries === 1 ? 3 : stat.tries === 2 ? 2 : 1, rec = T.record(li, stars), nx = T.next(li);
    api.best.set(totalStars(), "\u2605 " + totalStars(), "max");
    c.burst(W / 2, 220, { n: 36, colors: [P.good, P.hi, P.acc] });
    var ans = lv.zero ? "<p>Right: " + stat.F.filter(function (v) { return v === 0; }).length + " members carry nothing under this load, though they still brace the truss against buckling and other load cases.</p>" :
      "<p>" + lv.ask.join("") + " = <b>" + Math.abs(stat.F[stat.askIdx]).toFixed(2) + " kN " + (stat.F[stat.askIdx] > 0 ? "tension" : "compression") + "</b>. Every member force is now on the drawing.</p>";
    setTimeout(function () {
      api.finish({ title: "Checked and correct", stars: stars, rec: rec, level: lv.name, score: stars + " stars", html: ans,
        near: stars < 3 ? "Get it on the first try for 3 stars." : "",
        next: nx >= 0 ? function () { load(nx, true); } : null, retry: function () { load(li, true); }, levels: showMap });
    }, 900);
  }

  /* ---------- drawing ---------- */
  var bg = null;
  function buildBg() {
    if (!lv) return;
    bg = c.layer(); var b = bg.ctx;
    b.fillStyle = P.bg; b.fillRect(0, 0, W, H);
    if (lv.type === "stat") {
      b.strokeStyle = P.grid; b.lineWidth = 1; b.beginPath();
      for (var gx = 0; gx <= W; gx += 30) { b.moveTo(gx + 0.5, 0); b.lineTo(gx + 0.5, H); }
      for (var gy = 0; gy <= H; gy += 30) { b.moveTo(0, gy + 0.5); b.lineTo(W, gy + 0.5); }
      b.stroke(); return;
    }
    var Lx = lv.L * G, Rx = lv.R * G, wx;
    b.fillStyle = P.panel; b.strokeStyle = P.ink; b.lineWidth = 2;
    [[0, Lx], [Rx, W]].forEach(function (s) {
      b.fillRect(s[0], DECK, s[1] - s[0], H - DECK);
      b.beginPath(); b.moveTo(s[0], DECK); b.lineTo(s[1], DECK); b.stroke();
      b.beginPath(); var fx = s[0] === 0 ? Lx : Rx; b.moveTo(fx, DECK); b.lineTo(fx, H); b.stroke();
    });
    b.save(); b.strokeStyle = P.line; b.lineWidth = 1; b.beginPath();
    for (var hx = -H; hx < W; hx += 18) { b.moveTo(hx, H); b.lineTo(hx + (H - DECK), DECK); }
    b.stroke(); b.restore();
    b.fillStyle = P.bg; b.fillRect(Lx + 1, DECK - 1, Rx - Lx - 2, H - DECK + 2);
    b.fillStyle = P.water; b.fillRect(Lx + 1, 500, Rx - Lx - 2, H - 500);
    b.strokeStyle = P.acc; b.globalAlpha = 0.45; b.lineWidth = 1.5; b.beginPath();
    for (wx = Lx + 12; wx < Rx - 20; wx += 46) { b.moveTo(wx, 514); b.quadraticCurveTo(wx + 8, 507, wx + 16, 514); }
    b.stroke(); b.globalAlpha = 1;
    if (lv.pier) {
      var pxl = lv.pier[0] * G, py = DECK + lv.pier[1] * G;
      b.fillStyle = P.panel; b.strokeStyle = P.ink; b.lineWidth = 2;
      b.fillRect(pxl - 28, py, 56, H - py); b.strokeRect(pxl - 28, py, 56, H - py + 4);
    }
    if (lv.towers) {
      b.fillStyle = P.panel; b.strokeStyle = P.ink; b.lineWidth = 2;
      [lv.L, lv.R].forEach(function (cx) { var x = cx * G + (cx === lv.L ? -18 : 0); b.fillRect(x, DECK - 2 * G - 8, 18, 2 * G + 8); b.strokeRect(x, DECK - 2 * G - 8, 18, 2 * G + 8); });
    }
    b.fillStyle = P.muted; b.font = "500 11px ui-monospace, monospace"; b.textAlign = "left";
    b.fillText("START", 14, DECK + 22); b.textAlign = "right"; b.fillText("FINISH", W - 14, DECK + 22);
    if (lv.buckle) { b.textAlign = "right"; b.fillStyle = P.part; b.font = "700 11px ui-monospace, monospace"; b.fillText("BUCKLING ON: COMPRESSION LIMIT \u221d 1 / L\u00b2", W - 14, 22); }
    /* build grid dots */
    b.fillStyle = P.muted; b.globalAlpha = 0.4;
    for (var cx = lv.L; cx <= lv.R; cx++) for (var r = ROWS[0]; r <= ROWS[1]; r++) {
      if (!valid([cx, r]) || isAnchor([cx, r])) continue;
      b.beginPath(); b.arc(cx * G, DECK + r * G, 2.2, 0, 7); b.fill();
    }
    b.globalAlpha = 1;
  }
  c.onfit = function () { buildBg(); };
  function matCol(m) { return m === "road" ? P.ink : m === "strut" ? P.part : P.acc; }
  function beamLine(x1, y1, x2, y2, m, color, broken) {
    ctx.lineCap = "round";
    if (m === "road") {
      ctx.strokeStyle = color; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      if (!broken) { ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); }
    } else if (m === "strut") {
      ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      if (!broken) { ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    } else { ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  }
  function drawJoint(x, y, anchor, hi) {
    if (anchor) {
      ctx.fillStyle = P.ink; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 13); ctx.lineTo(x + 9, y + 13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = P.bg; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.stroke();
    } else { ctx.fillStyle = P.bg; ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.stroke(); }
    if (hi) { ctx.strokeStyle = P.acc; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.stroke(); }
  }
  function drawTruck() {
    var a = sim.axles[0], b = sim.axles[1], ang = Math.atan2(b.y - a.y, b.x - a.x) + (sim.fall ? sim.fall.rot : 0);
    ctx.save(); ctx.translate(a.x, a.y - 5); ctx.rotate(ang);
    var heavy = lv.truck > 1.5;
    ctx.fillStyle = heavy ? P.part : P.acc; ctx.strokeStyle = P.ink; ctx.lineWidth = 2;
    if (heavy) { ctx.beginPath(); ctx.ellipse(18, -26, 26, 15, -0.15, 0, 7); ctx.fill(); ctx.stroke(); }
    else { ctx.fillRect(-14, -36, 52, 26); ctx.strokeRect(-14, -36, 52, 26); }
    ctx.fillStyle = P.ink; ctx.fillRect(40, -32, 24, 22);
    ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.fillRect(48, -28, 12, 9);
    ctx.fillStyle = P.ink; ctx.fillRect(-16, -12, 82, 6);
    [0, 55].forEach(function (wx) { ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(wx, -4, 9, 0, 7); ctx.fill(); ctx.fillStyle = P.panel; ctx.beginPath(); ctx.arc(wx, -4, 3.5, 0, 7); ctx.fill(); });
    ctx.restore();
  }
  function arrowTo(x1, y1, x2, y2, color, w) {
    var a = Math.atan2(y2 - y1, x2 - x1);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w || 2.5;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - 8 * Math.cos(a), y2 - 8 * Math.sin(a)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 12 * Math.cos(a - 0.4), y2 - 12 * Math.sin(a - 0.4)); ctx.lineTo(x2 - 12 * Math.cos(a + 0.4), y2 - 12 * Math.sin(a + 0.4)); ctx.closePath(); ctx.fill();
  }
  function drawStat(t) {
    var show = stat.done, mx = Math.max.apply(null, stat.F.map(Math.abs)) || 1;
    /* members */
    lv.mem.forEach(function (mm, q) {
      var a = spt(mm[0]), b = spt(mm[1]), F = stat.F[q], isAsk = q === stat.askIdx, pk = stat.picked[q];
      ctx.lineCap = "round";
      if (isAsk && !show) { ctx.strokeStyle = P.accSoft; ctx.lineWidth = 18; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.globalAlpha = 1; }
      var colr = show ? (F === 0 ? P.muted : F > 0 ? P.acc : P.part) : pk ? P.hi : isAsk ? P.acc : P.steel;
      ctx.strokeStyle = colr; ctx.lineWidth = show ? 3 + 6 * Math.abs(F) / mx : isAsk ? 7 : 6;
      if (show && F === 0) ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
      if (pk && !show) { ctx.fillStyle = P.hi; ctx.font = "700 12px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("0", (a.x + b.x) / 2 + 10, (a.y + b.y) / 2 - 8); }
      if (show) {
        var mxp = (a.x + b.x) / 2, myp = (a.y + b.y) / 2, lab = F === 0 ? "0" : Math.abs(F).toFixed(1) + (F > 0 ? " T" : " C");
        ctx.font = "700 11px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        var tw = ctx.measureText(lab).width + 8; ctx.fillStyle = P.panel; ctx.fillRect(mxp - tw / 2, myp - 8, tw, 16);
        ctx.fillStyle = colr; ctx.fillText(lab, mxp, myp); ctx.textBaseline = "alphabetic";
      }
    });
    /* supports */
    lv.sup.forEach(function (s) {
      var p = spt(s[0]);
      ctx.fillStyle = P.panel; ctx.strokeStyle = P.ink; ctx.lineWidth = 2;
      if (lv.wall) {
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 16, p.y - 10); ctx.lineTo(p.x - 16, p.y + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
        return;
      }
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 12, p.y + 18); ctx.lineTo(p.x + 12, p.y + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (s[1] === "y") { [-7, 7].forEach(function (dx) { ctx.beginPath(); ctx.arc(p.x + dx, p.y + 23, 4, 0, 7); ctx.stroke(); }); ctx.beginPath(); ctx.moveTo(p.x - 18, p.y + 28); ctx.lineTo(p.x + 18, p.y + 28); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(p.x - 18, p.y + 18); ctx.lineTo(p.x + 18, p.y + 18); ctx.stroke(); }
    });
    if (lv.wall) {
      var top = spt("A"), bot = spt("B"), wx = top.x - 16;
      ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wx, top.y - 40); ctx.lineTo(wx, bot.y + 40); ctx.stroke();
      ctx.lineWidth = 1.2; ctx.beginPath(); for (var hy = top.y - 40; hy < bot.y + 40; hy += 12) { ctx.moveTo(wx, hy); ctx.lineTo(wx - 10, hy + 10); } ctx.stroke();
    }
    /* joints and labels */
    Object.keys(lv.nodes).forEach(function (nm) {
      var p = spt(nm);
      ctx.fillStyle = P.bg; ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = P.ink; ctx.font = "700 14px Inter, sans-serif"; ctx.textAlign = "center";
      var up = lv.nodes[nm][1] > 0 && !(lv.wall && nm === "B");
      var sp = lv.sup.filter(function (q) { return q[0] === nm; })[0], dx = lv.wall && nm !== "E" ? 14 : 0, dy = up ? -14 : 30;
      if (up && lv.loads[nm]) { dx = -14; dy = -10; }
      if (!up && sp && !lv.wall) { dx = sp[0] === lv.sup[0][0] ? -26 : 26; dy = 22; }
      ctx.fillText(nm, p.x + dx, p.y + dy);
    });
    /* loads */
    Object.keys(lv.loads).forEach(function (nm) {
      var p = spt(nm), L = lv.loads[nm], mag = Math.hypot(L[0], L[1]), ux = L[0] / mag, uy = -L[1] / mag;
      arrowTo(p.x - ux * 64, p.y - uy * 64 - 8, p.x - ux * 8, p.y - uy * 8 - 2, P.bad, 3);
      ctx.fillStyle = P.bad; ctx.font = "700 13px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText(mag + " kN", p.x + 8, p.y - uy * 56);
    });
    /* dimensions */
    var xs = {}, ys = {}; Object.keys(lv.nodes).forEach(function (nm) { xs[lv.nodes[nm][0]] = 1; ys[lv.nodes[nm][1]] = 1; });
    xs = Object.keys(xs).map(Number).sort(function (a, b) { return a - b; }); ys = Object.keys(ys).map(Number).sort(function (a, b) { return a - b; });
    var by = stat.oy - ys[0] * stat.s + 54;
    ctx.strokeStyle = P.muted; ctx.fillStyle = P.muted; ctx.lineWidth = 1; ctx.font = "500 11px ui-monospace, monospace"; ctx.textAlign = "center";
    ctx.beginPath(); ctx.moveTo(stat.ox + xs[0] * stat.s, by); ctx.lineTo(stat.ox + xs[xs.length - 1] * stat.s, by); ctx.stroke();
    for (var i = 0; i < xs.length; i++) {
      var X = stat.ox + xs[i] * stat.s; ctx.beginPath(); ctx.moveTo(X, by - 5); ctx.lineTo(X, by + 5); ctx.stroke();
      if (i) ctx.fillText(fmtM(xs[i] - xs[i - 1]), (X + stat.ox + xs[i - 1] * stat.s) / 2, by + 16);
    }
    var bx = stat.ox + xs[xs.length - 1] * stat.s + 50;
    ctx.beginPath(); ctx.moveTo(bx, stat.oy - ys[0] * stat.s); ctx.lineTo(bx, stat.oy - ys[ys.length - 1] * stat.s); ctx.stroke();
    ctx.textAlign = "left";
    for (i = 0; i < ys.length; i++) {
      var Y = stat.oy - ys[i] * stat.s; ctx.beginPath(); ctx.moveTo(bx - 5, Y); ctx.lineTo(bx + 5, Y); ctx.stroke();
      if (i) ctx.fillText(fmtM(ys[i] - ys[i - 1]), bx + 8, (Y + stat.oy - ys[i - 1] * stat.s) / 2 + 4);
    }
    if (show) {
      ctx.textAlign = "left"; ctx.font = "600 12px Inter, sans-serif";
      ctx.fillStyle = P.acc; ctx.fillText("T = tension", 20, 28); ctx.fillStyle = P.part; ctx.fillText("C = compression", 110, 28); ctx.fillStyle = P.muted; ctx.fillText("dashed = zero force", 230, 28);
    }
  }
  function fmtM(v) { return (Math.round(v * 100) / 100) + " m"; }
  function draw(t) {
    c.begin(); if (bg) c.blit(bg);
    if (lv.type === "stat") { if (stat) drawStat(t); }
    else if (phase === "edit") {
      beams.forEach(function (b) { var p = px(b.a), q = px(b.b); beamLine(p.x, p.y, q.x, q.y, b.m, matCol(b.m)); });
      var from = drag ? drag.from : sel, to = drag && drag.moved ? ptr : (sel && ptr ? ptr : null);
      if (kbd && sel && kc) to = px(kc);
      if (from && to) {
        var p0 = px(from), tgt = nearest(to), ok = tgt && valid(tgt) && Math.hypot(tgt[0] - from[0], tgt[1] - from[1]) * G <= MAXLEN + 0.5;
        var q0 = tgt ? px(tgt) : to;
        ctx.globalAlpha = 0.55; beamLine(p0.x, p0.y, q0.x, q0.y, mat, ok ? matCol(mat) : P.bad); ctx.globalAlpha = 1;
        if (tgt && ok) { ctx.fillStyle = P.muted; ctx.font = "500 11px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.fillText("$" + Math.round(Math.hypot(tgt[0] - from[0], tgt[1] - from[1]) * MAT[mat].cost), (p0.x + q0.x) / 2, (p0.y + q0.y) / 2 - 12); }
      }
      var js = {};
      beams.forEach(function (b) { js[key(b.a)] = b.a; js[key(b.b)] = b.b; });
      lv.a.forEach(function (a) { js[key(a)] = a; });
      Object.keys(js).forEach(function (k) { var p = js[k], q = px(p); drawJoint(q.x, q.y, isAnchor(p), (sel && key(sel) === k) || (drag && key(drag.from) === k)); });
      if (kbd && kc) { var kq = px(kc); ctx.strokeStyle = P.acc; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.strokeRect(kq.x - 14, kq.y - 14, 28, 28); ctx.setLineDash([]); }
      /* budget bar */
      var sp = total(), fr = Math.min(1, sp / lv.budget), bw = 220, bx = 20, by = 20;
      ctx.fillStyle = P.grid; ctx.fillRect(bx, by, bw, 8);
      ctx.fillStyle = fr <= 0.75 ? P.good : fr <= 0.9 ? P.hi : P.part; ctx.fillRect(bx, by, bw * fr, 8);
      ctx.fillStyle = P.ink; ctx.fillRect(bx + bw * 0.75 - 1, by - 3, 2, 14); ctx.fillRect(bx + bw * 0.9 - 1, by - 3, 2, 14);
      ctx.fillStyle = P.muted; ctx.font = "500 11px ui-monospace, monospace"; ctx.textAlign = "left";
      ctx.fillText("$" + sp.toLocaleString("en-US") + " of $" + lv.budget.toLocaleString("en-US") + "   \u2605\u2605\u2605 under 75%", bx, by + 24);
    } else if (sim) {
      sim.B.forEach(function (b) {
        var a = sim.N[b.i], d = sim.N[b.j];
        if (b.broken) {
          ctx.globalAlpha = 0.5; beamLine(a.x, a.y, a.x + (d.x - a.x) * 0.3, a.y + (d.y - a.y) * 0.3 + 8, b.m, P.bad, true);
          beamLine(d.x, d.y, d.x + (a.x - d.x) * 0.3, d.y + (a.y - d.y) * 0.3 + 8, b.m, P.bad, true); ctx.globalAlpha = 1; return;
        }
        beamLine(a.x, a.y, d.x, d.y, b.m, api.heat(b.r));
      });
      sim.N.forEach(function (n) { drawJoint(n.x, n.y, n.fixed, false); });
      drawTruck();
      if (sim.snap) {
        var fb = sim.first ? px(sim.first.a) : null;
        if (fb) c.burst(fb.x, fb.y, { n: 14, colors: [P.bad, P.hi], speed: 160 });
        api.sfx("fail"); api.shake(); sim.snap = 0;
      }
      var lx = 24, ly = 40, gr = ctx.createLinearGradient(lx, 0, lx + 160, 0);
      [0, 0.5, 0.8, 1].forEach(function (s) { gr.addColorStop(s, api.heat(s)); });
      ctx.fillStyle = gr; ctx.fillRect(lx, ly, 160, 10);
      ctx.fillStyle = P.muted; ctx.font = "500 11px ui-monospace, monospace"; ctx.textAlign = "left"; ctx.fillText("STRAIN  0%", lx, ly + 26); ctx.textAlign = "right"; ctx.fillText("LIMIT", lx + 160, ly + 26);
    }
    if (msg && performance.now() < msg.until) {
      ctx.font = "600 14px Inter, sans-serif"; ctx.textAlign = "center"; var tw = ctx.measureText(msg.t).width + 28;
      ctx.fillStyle = P.ink; ctx.globalAlpha = 0.9; ctx.fillRect(W / 2 - tw / 2, 18, tw, 34); ctx.globalAlpha = 1;
      ctx.fillStyle = P.bg; ctx.fillText(msg.t, W / 2, 40);
    }
  }
  function hud() {
    if (lv.type === "stat") { api.hud("<span><b>" + T.label(li) + "</b></span><span>" + lv.name + "</span><span>Tries <b>" + (stat ? stat.tries : 0) + "</b></span>"); return; }
    var spent = total(), over = spent > lv.budget;
    api.hud("<span><b>" + T.label(li) + "</b></span><span>" + lv.name + "</span><span>Cost <b" + (over ? " style='color:" + P.bad + "'" : "") + ">$" + spent.toLocaleString("en-US") + "</b> / $" + lv.budget.toLocaleString("en-US") + "</span>");
  }
  function setButtons() {
    var isStat = lv && lv.type === "stat";
    var t = document.getElementById("br-test"); if (t) { t.textContent = phase === "edit" ? "Test (T)" : "Edit (T)"; t.hidden = isStat; }
    ["road", "beam", "strut"].forEach(function (m) {
      var b = document.getElementById("br-" + m); if (!b) return;
      b.setAttribute("aria-pressed", String(mat === m)); b.className = "btn btn-sm " + (mat === m ? "btn-primary" : "btn-ghost");
      b.disabled = phase !== "edit"; b.hidden = isStat || (m === "strut" && !(lv && lv.buckle));
    });
    ["br-undo", "br-clear"].forEach(function (id) { var b = document.getElementById(id); if (b) { b.disabled = phase !== "edit"; b.hidden = isStat; } });
  }

  /* ---------- input ---------- */
  function nearest(p) { var cx = Math.round(p.x / G), r = Math.round((p.y - DECK) / G); return Math.hypot(cx * G - p.x, DECK + r * G - p.y) < 24 ? [cx, r] : null; }
  function beamAt(p) {
    var best = null, bd = 9;
    beams.forEach(function (b) {
      var a = px(b.a), q = px(b.b), dx = q.x - a.x, dy = q.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
      var d = Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y); if (d < bd && t > 0.15 && t < 0.85) { bd = d; best = b; }
    });
    return best;
  }
  function tapAt(n, p) {
    if (n && valid(n)) {
      var exists = isAnchor(n) || used(n);
      if (sel && key(sel) !== key(n)) { if (connect(sel, n)) sel = n; return; }
      if (sel && key(sel) === key(n)) { sel = null; return; }
      if (exists) { sel = n; api.sfx("tap"); return; }
      note("Start from an anchor (triangle) or an existing joint.");
      return;
    }
    var b = p ? beamAt(p) : null; if (b) { remove(b); return; }
    sel = null;
  }
  function pickMember(q) {
    if (!stat || stat.done || !lv.zero || q < 0) return;
    stat.picked[q] = !stat.picked[q]; api.sfx(stat.picked[q] ? "place" : "remove");
    var n = ask && ask.querySelector(".br-ask-n"); if (n) n.textContent = Object.keys(stat.picked).filter(function (k) { return stat.picked[k]; }).length + " picked";
  }
  api.on(c.cv, "pointerdown", function (e) {
    if (lv.type === "stat") { pickMember(memAt(c.pt(e))); return; }
    if (phase !== "edit") return; e.preventDefault(); kbd = false;
    var p = c.pt(e), n = nearest(p); ptr = p;
    if (n && valid(n) && (isAnchor(n) || used(n)) && !sel) { drag = { from: n, moved: false, x: p.x, y: p.y }; try { c.cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } return; }
    tapAt(n, p);
  });
  api.on(c.cv, "pointermove", function (e) { var p = c.pt(e); ptr = p; if (drag && Math.hypot(p.x - drag.x, p.y - drag.y) > 10) drag.moved = true; });
  api.on(c.cv, "pointerup", function (e) {
    if (!drag) return; var p = c.pt(e), n = nearest(p);
    if (drag.moved) { if (n && key(n) !== key(drag.from)) connect(drag.from, n); }
    else sel = drag.from;
    drag = null;
  });
  api.on(c.cv, "pointerleave", function () { if (!drag) ptr = null; });
  var kMem = 0;
  api.on(c.cv, "keydown", function (e) {
    var k = e.key, used2 = true;
    if (lv.type === "stat") {
      if (!lv.zero) return;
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

  api.info("<p>Drag from a triangle anchor or a joint to a grid point to place a member, or tap one point and then another. Tap the middle of a member to remove it. <b>Road</b> carries the truck; <b>Beam</b> is cheaper and makes the triangles that hold the road up. On Very hard levels, a <b>Strut</b> is a steel member that resists buckling.</p>" +
    "<p>Press <b>Test</b> to send the truck. Members change colour from blue to red as they stretch or squash toward their limit, like an FEA stress plot. Compression fails sooner than tension.</p>" +
    "<p>Expert levels have no truck: work out the member force by hand, type it in and pick tension or compression.</p>" +
    "<p>Keyboard: arrows move the cursor, <kbd>Enter</kbd> picks points, <kbd>R</kbd> road, <kbd>B</kbd> beam, <kbd>S</kbd> strut, <kbd>U</kbd> undo, <kbd>T</kbd> test.</p>");
  api.controls([
    { id: "br-road", label: "Road", onClick: function () { mat = "road"; setButtons(); } },
    { id: "br-beam", label: "Beam", onClick: function () { mat = "beam"; setButtons(); } },
    { id: "br-strut", label: "Strut", onClick: function () { mat = "strut"; setButtons(); } },
    { id: "br-undo", label: "Undo", onClick: undoLast },
    { id: "br-clear", label: "Clear", onClick: function () { if (!beams.length) return; undo.push.apply(undo, beams.map(function (b) { return { del: b }; })); beams = []; persist(); sel = null; } },
    { id: "br-levels", label: "Levels", onClick: showMap },
    { id: "br-test", label: "Test (T)", primary: true, onClick: function () { phase === "edit" ? startTest() : stopTest(); } }
  ]);
  return {
    start: function () {
      P = api.pal(); load(T.resume(), true);
      api.loop(function (dt, t) {
        if (phase === "test" && sim) {
          var n = Math.ceil(dt / (1 / 600)), h = dt / n, r = "";
          for (var i = 0; i < n && !r; i++) r = step(h);
          if (r) finish(r);
        }
        draw(t || 0); hud();
      });
    },
    theme: function () { P = api.pal(); buildBg(); },
    stop: hideAsk,
    debug: {
      levels: LEVELS, track: T, solveTruss: solveTruss,
      load: function (i) { load(i, false); },
      design: function (list) { beams = []; list.forEach(function (r) { beams.push({ a: [r[0], r[1]], b: [r[2], r[3]], m: MNAME[r[4]] || "beam" }); }); return total(); },
      run: function (maxT) {
        startTest(); var r = "";
        for (var i = 0; i < (maxT || 30) * 600 && !r; i++) r = step(1 / 600);
        var out = { result: r || "timeout", why: sim.why, peak: +sim.peak.toFixed(3), broke: sim.broke, first: sim.first, cost: total(), budget: lv.budget, t: +sim.t.toFixed(2) };
        if (r) finish(r); else stopTest();
        return out;
      },
      stat: function () { return stat; }, pick: pickMember, answer: function (v, tc) { if (!ask) return; ask.querySelector("#br-f").value = v; ask.querySelector("input[value=" + tc + "]").checked = true; checkStat(ask); },
      checkZero: function () { if (ask) checkStat(ask); },
      state: function () { return { phase: phase, beams: beams.length, cost: total(), sel: sel, li: li }; }
    }
  };
});
