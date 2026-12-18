/* Bridge Builder: place beams within budget, then send a truck across. Members are coloured by strain, like an FEA plot. */
PG.register("bridge", function (api) {
  "use strict";
  var W = 900, H = 560, G = 60, DECK = 300, ROWS = [-3, 3];
  var c = api.canvas(W, H), ctx = c.ctx;
  var MAT = { road: { cost: 150, label: "Road" }, beam: { cost: 100, label: "Beam" } };
  /* stiffness, strain limits (tension, compression), density, gravity, longest beam */
  var EA = 2.4e6, TEN = 0.010, COMP = 0.007, RHO = 0.006, GR = 500, MAXLEN = 136, SPEED = 110;
  var LEVELS = [
    { name: "Short span", L: 5, R: 10, a: [[5, 0], [10, 0], [5, 1], [10, 1]], budget: 2800, truck: 1,
      hint: "A road on its own sags and snaps. Add beams under it to make triangles: a triangle cannot change shape." },
    { name: "Wider gap", L: 4, R: 11, a: [[4, 0], [11, 0], [4, 1], [11, 1], [4, 2], [11, 2]], budget: 3900, truck: 1,
      hint: "Seven spaces wide. Deeper trusses are stiffer: the lower anchors are there to use." },
    { name: "Tight budget", L: 4, R: 11, a: [[4, 0], [11, 0], [4, 1], [11, 1]], budget: 3300, truck: 1,
      hint: "Same gap, less money. Every beam has to earn its place." },
    { name: "River pier", L: 2, R: 12, a: [[2, 0], [12, 0], [2, 1], [12, 1], [7, 2]], pier: [7, 2], budget: 5600, truck: 1,
      hint: "Ten spaces is too far for one truss. Rest the middle on the pier." },
    { name: "Cement truck", L: 4, R: 11, a: [[4, 0], [11, 0], [4, 1], [11, 1], [4, 2], [11, 2]], budget: 5400, truck: 2.2,
      hint: "A loaded mixer, more than twice the weight. The members near the cliffs work hardest: the lowest anchors can help there." },
    { name: "Through truss", L: 3, R: 12, a: [[3, 0], [12, 0], [3, -1], [12, -1], [3, -2], [12, -2]], towers: true, budget: 5400, truck: 1,
      hint: "No anchors below the road this time. Build the truss above the deck, off the towers." }
  ];
  var li = 0, lv, beams = [], undo = [], mat = "road", phase = "edit", sel = null, drag = null, ptr = null;
  var kc = null, kbd = false, msg = null, col = {};
  var sim = null;

  function colors() { col = { bg: api.color("surface"), ink: api.color("ink"), muted: api.color("muted"), line: api.color("line"), acc: api.color("accent"), s2: api.color("surface-2") }; }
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
    if (len(b) > MAXLEN + 0.5) { note("Too long. Beams can span at most two spaces."); return false; }
    if (beams.some(function (o) { return same(o, p, q); })) return false;
    if (crossesPier(p, q)) { note("That beam would pass through the pier."); return false; }
    if (total() + cost(b) > lv.budget) { note("Over budget. Remove something or use a cheaper beam."); return false; }
    beams.push(b); undo.push({ add: b }); persist(); return true;
  }
  function remove(b) { var i = beams.indexOf(b); if (i < 0) return; beams.splice(i, 1); undo.push({ del: b }); persist(); }
  function undoLast() {
    var u = undo.pop(); if (!u) return;
    if (u.add) { var i = beams.indexOf(u.add); if (i >= 0) beams.splice(i, 1); } else beams.push(u.del);
    persist();
  }
  function persist() { api.save("d" + li, beams.map(function (b) { return [b.a[0], b.a[1], b.b[0], b.b[1], b.m === "road" ? 1 : 0]; })); }

  function load(i, intro) {
    li = i; lv = LEVELS[i]; phase = "edit"; sim = null; sel = null; drag = null; undo = []; kc = [lv.L, 0];
    var d = api.save("d" + i) || [];
    beams = d.map(function (r) { return { a: [r[0], r[1]], b: [r[2], r[3]], m: r[4] ? "road" : "beam" }; });
    api.clearOverlay(); setButtons();
    if (intro) api.overlay("<h3>Level " + (i + 1) + ": " + lv.name + "</h3><p>" + lv.hint + "</p><p>Budget <b>$" + lv.budget.toLocaleString("en-US") + "</b>. The truck needs a continuous <b>road</b> from cliff to cliff.</p>",
      [{ label: "Build", primary: true, onClick: function () { c.cv.focus({ preventScroll: true }); } }]);
  }

  /* ---------- simulation ---------- */
  function startTest() {
    var idx = {}, N = [];
    function node(p) {
      var k = key(p); if (idx[k] != null) return idx[k];
      var q = px(p); idx[k] = N.length; N.push({ x: q.x, y: q.y, vx: 0, vy: 0, m: 0.2, fx: 0, fy: 0, fixed: isAnchor(p) }); return idx[k];
    }
    var B = beams.map(function (b) {
      var i = node(b.a), j = node(b.b), L0 = len(b);
      N[i].m += RHO * L0 / 2; N[j].m += RHO * L0 / 2;
      return { i: i, j: j, L0: L0, k: EA / L0, cl: COMP * Math.pow(G / L0, 0.6), m: b.m, broken: false, r: 0, src: b };
    });
    B.forEach(function (b) {
      var mi = N[b.i].fixed ? N[b.j].m : N[b.j].fixed ? N[b.i].m : Math.min(N[b.i].m, N[b.j].m);
      b.c = 2 * 0.5 * Math.sqrt(b.k * mi);
    });
    var w = 4000 * lv.truck;
    sim = { N: N, B: B, idx: idx, t: 0, peak: 0, broke: 0, axles: [{ x: 40, on: "L", w: w }, { x: 95, on: "L", w: w }], fall: null, end: 0, why: "" };
    phase = "test"; sel = null; drag = null; api.clearOverlay(); setButtons();
  }
  function stopTest() { phase = "edit"; sim = null; api.clearOverlay(); setButtons(); }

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
    if (Math.abs(Bn.y - A.y) / Math.max(1, Bn.x - A.x) > 0.75) return fail("The road is too steep for the truck.");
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
      var r = strain > 0 ? strain / TEN : -strain / b.cl;
      b.r += (r - b.r) * Math.min(1, h * 30);
      if (sim.t > 0.7 && r > 1) { b.broken = true; sim.broke++; if (!sim.first) sim.first = { a: b.src.a, b: b.src.b, m: b.m, t: +sim.t.toFixed(2), s: +strain.toFixed(4), ax: sim.axles.map(function (x) { return Math.round(x.x); }) }; }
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
  function finish(res) {
    phase = res;
    if (res === "won") {
      var spent = total(), stars = spent <= lv.budget * 0.75 ? 3 : spent <= lv.budget * 0.9 ? 2 : 1;
      var prev = api.save("cost" + li); if (prev == null || spent < prev) api.save("cost" + li, spent);
      var un = api.save("unlocked") || 0; if (li + 1 > un) api.save("unlocked", li + 1);
      api.best.set(li + 1, "Level " + (li + 1) + "/" + LEVELS.length, "max");
      var last = li === LEVELS.length - 1;
      api.overlay("<h3>The bridge held</h3><p class='big'>" + "\u2605\u2605\u2605".slice(0, stars) + "<span style='opacity:.25'>" + "\u2605\u2605\u2605".slice(stars) + "</span></p>" +
        "<p>Cost <b>$" + spent.toLocaleString("en-US") + "</b> of $" + lv.budget.toLocaleString("en-US") + ". The most loaded member reached <b>" + Math.round(Math.min(1, sim.peak) * 100) + "%</b> of its limit" +
        (sim.broke ? ", and " + sim.broke + " member" + (sim.broke > 1 ? "s" : "") + " broke on the way." : ".") + "</p>" +
        (stars < 3 ? "<p>Three stars at 75% of the budget or less.</p>" : "") +
        (last ? "<p>All six bridges done. FEA on the go-kart chassis checks the same thing: where the stress goes and how close it gets to the limit.</p>" : ""),
        last ? [{ label: "Edit this bridge", primary: true, onClick: stopTest }, { label: "See the chassis FEA", href: "projects/go-kart.html" }]
             : [{ label: "Next level", primary: true, onClick: function () { load(li + 1, true); } }, { label: "Improve this one", onClick: stopTest }]);
    } else {
      api.overlay("<h3>Bridge failed</h3><p>" + sim.why + "</p><p>Red members were closest to breaking. Look for long beams without a triangle around them.</p>",
        [{ label: "Back to the design", primary: true, onClick: stopTest }]);
    }
    setButtons();
  }

  /* ---------- drawing ---------- */
  function stressCol(r) { r = Math.max(0, Math.min(1, r)); return "hsl(" + Math.round(140 - 140 * r) + ",72%," + (44 - 4 * r) + "%)"; }
  function drawTerrain() {
    var Lx = lv.L * G, Rx = lv.R * G, wx;
    ctx.fillStyle = col.s2; ctx.strokeStyle = col.ink; ctx.lineWidth = 2;
    [[0, Lx], [Rx, W]].forEach(function (s) {
      ctx.fillRect(s[0], DECK, s[1] - s[0], H - DECK);
      ctx.beginPath(); ctx.moveTo(s[0], DECK); ctx.lineTo(s[1], DECK); ctx.stroke();
      ctx.beginPath(); var fx = s[0] === 0 ? Lx : Rx; ctx.moveTo(fx, DECK); ctx.lineTo(fx, H); ctx.stroke();
    });
    ctx.save(); ctx.strokeStyle = col.line; ctx.lineWidth = 1;
    for (var hx = -H; hx < W; hx += 18) { ctx.beginPath(); ctx.moveTo(hx, H); ctx.lineTo(hx + (H - DECK), DECK); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = col.bg; ctx.fillRect(Lx + 1, DECK - 1, Rx - Lx - 2, H - DECK + 2);
    ctx.fillStyle = "rgba(10,102,194,.10)"; ctx.fillRect(Lx + 1, 500, Rx - Lx - 2, H - 500);
    ctx.strokeStyle = "rgba(10,102,194,.35)"; ctx.lineWidth = 1.5;
    for (wx = Lx + 12; wx < Rx - 20; wx += 46) { ctx.beginPath(); ctx.moveTo(wx, 514); ctx.quadraticCurveTo(wx + 8, 507, wx + 16, 514); ctx.stroke(); }
    if (lv.pier) {
      var pxl = lv.pier[0] * G, py = DECK + lv.pier[1] * G;
      ctx.fillStyle = col.s2; ctx.strokeStyle = col.ink; ctx.lineWidth = 2;
      ctx.fillRect(pxl - 28, py, 56, H - py); ctx.strokeRect(pxl - 28, py, 56, H - py + 4);
    }
    if (lv.towers) {
      ctx.fillStyle = col.s2; ctx.strokeStyle = col.ink; ctx.lineWidth = 2;
      [lv.L, lv.R].forEach(function (cx) { var x = cx * G + (cx === lv.L ? -18 : 0); ctx.fillRect(x, DECK - 2 * G - 8, 18, 2 * G + 8); ctx.strokeRect(x, DECK - 2 * G - 8, 18, 2 * G + 8); });
    }
    ctx.fillStyle = col.muted; ctx.font = "500 11px ui-monospace, monospace"; ctx.textAlign = "left";
    ctx.fillText("START", 14, DECK + 22); ctx.textAlign = "right"; ctx.fillText("FINISH", W - 14, DECK + 22);
  }
  function drawGrid() {
    ctx.fillStyle = col.muted;
    for (var cx = lv.L; cx <= lv.R; cx++) for (var r = ROWS[0]; r <= ROWS[1]; r++) {
      if (!valid([cx, r]) || isAnchor([cx, r])) continue;
      ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(cx * G, DECK + r * G, 2.2, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function beamLine(x1, y1, x2, y2, m, color, broken) {
    ctx.lineCap = "round";
    if (m === "road") {
      ctx.strokeStyle = color; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      if (!broken) { ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); }
    } else { ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  }
  function drawJoint(x, y, anchor, hi) {
    if (anchor) {
      ctx.fillStyle = col.ink; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 13); ctx.lineTo(x + 9, y + 13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col.bg; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.strokeStyle = col.ink; ctx.lineWidth = 2; ctx.stroke();
    } else { ctx.fillStyle = col.bg; ctx.strokeStyle = col.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.stroke(); }
    if (hi) { ctx.strokeStyle = col.acc; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.stroke(); }
  }
  function drawTruck() {
    var a = sim.axles[0], b = sim.axles[1], ang = Math.atan2(b.y - a.y, b.x - a.x) + (sim.fall ? sim.fall.rot : 0);
    ctx.save(); ctx.translate(a.x, a.y - 5); ctx.rotate(ang);
    var heavy = lv.truck > 1;
    ctx.fillStyle = col.acc; ctx.strokeStyle = col.ink; ctx.lineWidth = 2;
    if (heavy) { ctx.beginPath(); ctx.ellipse(18, -26, 26, 15, -0.15, 0, 7); ctx.fill(); ctx.stroke(); }
    else { ctx.fillRect(-14, -36, 52, 26); ctx.strokeRect(-14, -36, 52, 26); }
    ctx.fillStyle = col.ink; ctx.fillRect(40, -32, 24, 22);
    ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.fillRect(48, -28, 12, 9);
    ctx.fillStyle = col.ink; ctx.fillRect(-16, -12, 82, 6);
    [0, 55].forEach(function (wx) { ctx.fillStyle = col.ink; ctx.beginPath(); ctx.arc(wx, -4, 9, 0, 7); ctx.fill(); ctx.fillStyle = col.s2; ctx.beginPath(); ctx.arc(wx, -4, 3.5, 0, 7); ctx.fill(); });
    ctx.restore();
  }
  function draw() {
    c.begin(col.bg); drawTerrain();
    if (phase === "edit") {
      drawGrid();
      beams.forEach(function (b) { var p = px(b.a), q = px(b.b); beamLine(p.x, p.y, q.x, q.y, b.m, b.m === "road" ? col.ink : col.acc); });
      var from = drag ? drag.from : sel, to = drag && drag.moved ? ptr : (sel && ptr ? ptr : null);
      if (kbd && sel && kc) to = px(kc);
      if (from && to) {
        var p0 = px(from), tgt = nearest(to), ok = tgt && valid(tgt) && Math.hypot(tgt[0] - from[0], tgt[1] - from[1]) * G <= MAXLEN + 0.5;
        var q0 = tgt ? px(tgt) : to;
        ctx.globalAlpha = 0.55; beamLine(p0.x, p0.y, q0.x, q0.y, mat, ok ? (mat === "road" ? col.ink : col.acc) : "#d64545"); ctx.globalAlpha = 1;
        if (tgt && ok) { ctx.fillStyle = col.muted; ctx.font = "500 11px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.fillText("$" + Math.round(Math.hypot(tgt[0] - from[0], tgt[1] - from[1]) * MAT[mat].cost), (p0.x + q0.x) / 2, (p0.y + q0.y) / 2 - 12); }
      }
      var js = {};
      beams.forEach(function (b) { js[key(b.a)] = b.a; js[key(b.b)] = b.b; });
      lv.a.forEach(function (a) { js[key(a)] = a; });
      Object.keys(js).forEach(function (k) { var p = js[k], q = px(p); drawJoint(q.x, q.y, isAnchor(p), (sel && key(sel) === k) || (drag && key(drag.from) === k)); });
      if (kbd && kc) { var kq = px(kc); ctx.strokeStyle = col.acc; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.strokeRect(kq.x - 14, kq.y - 14, 28, 28); ctx.setLineDash([]); }
    } else if (sim) {
      sim.B.forEach(function (b) {
        var a = sim.N[b.i], d = sim.N[b.j];
        if (b.broken) {
          ctx.globalAlpha = 0.5; beamLine(a.x, a.y, a.x + (d.x - a.x) * 0.3, a.y + (d.y - a.y) * 0.3 + 8, b.m, "#d64545", true);
          beamLine(d.x, d.y, d.x + (a.x - d.x) * 0.3, d.y + (a.y - d.y) * 0.3 + 8, b.m, "#d64545", true); ctx.globalAlpha = 1; return;
        }
        beamLine(a.x, a.y, d.x, d.y, b.m, stressCol(b.r));
      });
      sim.N.forEach(function (n) { drawJoint(n.x, n.y, n.fixed, false); });
      drawTruck();
      /* legend */
      var lx = 24, ly = 40;
      var gr = ctx.createLinearGradient(lx, 0, lx + 160, 0); gr.addColorStop(0, stressCol(0)); gr.addColorStop(0.5, stressCol(0.5)); gr.addColorStop(1, stressCol(1));
      ctx.fillStyle = gr; ctx.fillRect(lx, ly, 160, 10);
      ctx.fillStyle = col.muted; ctx.font = "500 11px ui-monospace, monospace"; ctx.textAlign = "left"; ctx.fillText("STRAIN  0%", lx, ly + 26); ctx.textAlign = "right"; ctx.fillText("LIMIT", lx + 160, ly + 26);
    }
    if (msg && performance.now() < msg.until) {
      ctx.font = "600 14px Inter, sans-serif"; ctx.textAlign = "center"; var tw = ctx.measureText(msg.t).width + 28;
      ctx.fillStyle = col.ink; ctx.globalAlpha = 0.9; ctx.fillRect(W / 2 - tw / 2, 18, tw, 34); ctx.globalAlpha = 1;
      ctx.fillStyle = col.bg; ctx.fillText(msg.t, W / 2, 40);
    }
  }
  function hud() {
    var spent = total(), over = spent > lv.budget;
    api.hud("<span>Level <b>" + (li + 1) + "/" + LEVELS.length + "</b></span><span>" + lv.name + "</span><span>Cost <b" + (over ? " style='color:#d64545'" : "") + ">$" + spent.toLocaleString("en-US") + "</b> / $" + lv.budget.toLocaleString("en-US") + "</span>");
  }
  function setButtons() {
    var t = document.getElementById("br-test"); if (t) t.textContent = phase === "edit" ? "Test (T)" : "Edit (T)";
    ["road", "beam"].forEach(function (m) { var b = document.getElementById("br-" + m); if (b) { b.setAttribute("aria-pressed", String(mat === m)); b.className = "btn btn-sm " + (mat === m ? "btn-primary" : "btn-ghost"); b.disabled = phase !== "edit"; } });
    ["br-undo", "br-clear"].forEach(function (id) { var b = document.getElementById(id); if (b) b.disabled = phase !== "edit"; });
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
      if (exists) { sel = n; return; }
      note("Start from an anchor (triangle) or an existing joint.");
      return;
    }
    var b = p ? beamAt(p) : null; if (b) { remove(b); return; }
    sel = null;
  }
  api.on(c.cv, "pointerdown", function (e) {
    if (phase !== "edit") return; e.preventDefault(); kbd = false;
    var p = c.pt(e), n = nearest(p); ptr = p;
    if (n && valid(n) && (isAnchor(n) || used(n)) && !sel) { drag = { from: n, moved: false, x: p.x, y: p.y }; c.cv.setPointerCapture(e.pointerId); return; }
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
  api.on(c.cv, "keydown", function (e) {
    var k = e.key, used2 = true;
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
    else if (k === "Backspace" || k === "Delete" || k === "u" || k === "U" || (k === "z" && (e.ctrlKey || e.metaKey))) undoLast();
    else used2 = false;
    if (used2) e.preventDefault();
  });

  api.info("<p>Drag from a triangle anchor or a joint to a grid point to place a member, or tap one point and then another. Tap the middle of a member to remove it. <b>Road</b> carries the truck; <b>Beam</b> is cheaper and makes the triangles that hold the road up.</p>" +
    "<p>Press <b>Test</b> to send the truck. Members change colour from green to red as they stretch or squash toward their limit, like an FEA stress plot. Compression fails sooner than tension.</p>" +
    "<p>Keyboard: arrows move the cursor, <kbd>Enter</kbd> picks points, <kbd>R</kbd> road, <kbd>B</kbd> beam, <kbd>U</kbd> undo, <kbd>T</kbd> test.</p>");
  api.controls([
    { id: "br-road", label: "Road", onClick: function () { mat = "road"; setButtons(); } },
    { id: "br-beam", label: "Beam", onClick: function () { mat = "beam"; setButtons(); } },
    { id: "br-undo", label: "Undo", onClick: undoLast },
    { id: "br-clear", label: "Clear", onClick: function () { if (!beams.length) return; undo.push.apply(undo, beams.map(function (b) { return { del: b }; })); beams = []; persist(); sel = null; } },
    { id: "br-levels", label: "Levels", onClick: function () {
      var un = api.save("unlocked") || 0, btns = [];
      LEVELS.forEach(function (L, i) { if (i <= un) btns.push({ label: (i + 1) + ". " + L.name, primary: i === li, onClick: function () { load(i, true); } }); });
      api.overlay("<h3>Levels</h3><p>Finish a level to unlock the next.</p>", btns);
    } },
    { id: "br-test", label: "Test (T)", primary: true, onClick: function () { phase === "edit" ? startTest() : stopTest(); } }
  ]);
  return {
    start: function () {
      colors();
      var un = api.save("unlocked") || 0; load(Math.min(un, LEVELS.length - 1), true);
      api.loop(function (dt) {
        if (phase === "test" && sim) {
          var n = Math.ceil(dt / (1 / 600)), h = dt / n, r = "";
          for (var i = 0; i < n && !r; i++) r = step(h);
          if (r) finish(r);
        }
        draw(); hud();
      });
    },
    theme: colors,
    debug: {
      levels: LEVELS,
      load: function (i) { load(i, false); },
      design: function (list) { beams = []; list.forEach(function (r) { beams.push({ a: [r[0], r[1]], b: [r[2], r[3]], m: r[4] ? "road" : "beam" }); }); return total(); },
      run: function (maxT) {
        startTest(); var r = "";
        for (var i = 0; i < (maxT || 30) * 600 && !r; i++) r = step(1 / 600);
        var out = { result: r || "timeout", why: sim.why, peak: +sim.peak.toFixed(3), broke: sim.broke, first: sim.first, cost: total(), budget: lv.budget, t: +sim.t.toFixed(2) };
        stopTest(); return out;
      },
      state: function () { return { phase: phase, beams: beams.length, cost: total(), sel: sel }; }
    }
  };
});
