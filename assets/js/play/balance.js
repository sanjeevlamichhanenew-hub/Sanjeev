/* Fin Gate Balance: balance the gate arm so the motor only fights friction.
   Easy and Hard: hang counterweights on hooks. Very hard: design an offset counterweight arm.
   Expert: design a spring counterbalance, the way real gates and lamp arms are balanced. */
PG.register("balance", function (api) {
  "use strict";
  var W = 900, H = 560, PX = 450, PY = 200, GROUND = 450, U = 58, HOOKS = 6, STACK = 3, KINDS = [1, 2, 5], G = 9.81;
  /* on a tall phone: the gate, the readout and the controls are shown as separate, larger pieces */
  function regions() {
    var L = typeof lv !== "undefined" ? lv : null, out = [], y;
    if (!L || !L.type) {
      out.push({ src: [10, 30, 880, 425], dst: [0, 0, 600, 290] });
      out.push({ src: [592, 444, 236, 120], dst: [100, 296, 400, 203] });
      out.push({ src: [40, 462, 300, 96], dst: [0, 502, 600, 192] }); y = 694;
    } else {
      out.push({ src: [0, 0, 548, 455], dst: [0, 0, 600, 498] });
      out.push({ src: [552, 10, 348, 440], dst: [117, 502, 366, 463] });
      out.push({ src: [0, 452, 520, 100], dst: [0, 968, 600, 115] });
      out.push({ src: [690, 466, 204, 76], dst: [198, 1086, 204, 76] }); y = 1166;
    }
    return { w: 600, h: y, regions: out };
  }
  var c = api.canvas(W, H, { regions: regions }), ctx = c.ctx, P = api.pal();

  var HANG = [
    { key: "b1", name: "One fin", loads: [{ x: 2, m: 6, t: "fin" }] },
    { key: "b2", name: "Short arm", loads: [{ x: 3, m: 9, t: "fin" }], hooks: 4, note: "The pillar is narrow here: only four hooks." },
    { key: "b3", name: "Fin and lock", loads: [{ x: 4, m: 8, t: "fin" }, { x: 6, m: 2, t: "lock" }], inv: { 1: 4, 2: 4, 5: 1 }, note: "The store has one 5 kg weight left." },
    { key: "b4", name: "Two fins", loads: [{ x: 3, m: 5, t: "fin" }, { x: 5, m: 5, t: "fin" }], stack: 1, note: "Thin hooks: one weight each." },
    { key: "b5", name: "Fin, bracket, lock", loads: [{ x: 2, m: 7, t: "fin" }, { x: 4, m: 3, t: "bracket" }, { x: 6, m: 2, t: "lock" }], hooks: 5, inv: { 1: 3, 2: 2, 5: 2 }, note: "Five hooks and a short supply of weights." },
    { key: "b6", name: "Full wing", loads: [{ x: 2, m: 4, t: "fin" }, { x: 3, m: 4, t: "fin" }, { x: 4, m: 4, t: "fin" }, { x: 5, m: 4, t: "fin" }, { x: 6, m: 1, t: "lock" }], stack: 2, inv: { 1: 3, 2: 3, 5: 3 }, note: "Four fins and a lock. Two weights per hook, limited stock." }
  ];
  /* Very hard: one counterweight on an arm set at angle alpha. Loads sit at angle beta to the arm (negative: below it).
     Motor torque = g [ sum m r cos(theta + beta) - mc rc cos(theta + alpha) ] for theta from 0 (closed) to 90 deg (open). */
  var CW = [
    { key: "v1", type: "cw", name: "Low fin", target: 1.5, mmax: 40, loads: [{ m: 12, r: 0.6, b: -20, t: "fin" }],
      note: "The fin hangs 20\u00b0 below the arm, so a counterweight in line with the arm only balances it when closed. Set the mass, the radius and the angle of the counterweight arm." },
    { key: "v2", type: "cw", name: "Fin and lock", target: 1.0, mmax: 20, loads: [{ m: 8, r: 0.5, b: 0, t: "fin" }, { m: 3, r: 0.7, b: 30, t: "lock" }],
      note: "A lock sits on a bracket 30\u00b0 above the arm. Add the two moments as vectors to find where the counterweight has to point. The bearing takes 20 kg at most." },
    { key: "v3", type: "cw", name: "Tight fit", target: 1.2, mmax: 30, loads: [{ m: 15, r: 0.8, b: -15, t: "fin" }],
      note: "A long, heavy fin. The bearing takes 30 kg at most and the weight must clear the ground all the way through the swing." }
  ];
  /* Expert: an extension spring from a point A, a metres above the hinge, to a point B, b metres along the arm.
     L = sqrt(a^2 + b^2 - 2ab sin(theta)); spring torque = k (L - L0) a b cos(theta) / L.
     With L0 = 0 this is k a b cos(theta): it matches the fin's W r cos(theta) at every angle when k a b = W r. */
  var SPRINGS = [
    { n: "S1", k: 1500, L0: 0.05, Lm: 0.40 }, { n: "S2", k: 2200, L0: 0.06, Lm: 0.42 }, { n: "S3", k: 3000, L0: 0.08, Lm: 0.45 },
    { n: "S4", k: 4500, L0: 0.10, Lm: 0.48 }, { n: "S5", k: 6000, L0: 0.12, Lm: 0.50 }
  ];
  var SP = [
    { key: "x1", type: "sp", name: "Zero-length spring", target: 2.0, ideal: true, loads: [{ m: 12, r: 0.6, b: 0, t: "fin" }],
      note: "A spring run over a pulley acts like a spring with zero free length. Then its torque is k\u00b7a\u00b7b\u00b7cos\u03b8, the same shape as the fin's. Pick k, a and b so k\u00b7a\u00b7b matches W\u00b7r." },
    { key: "x2", type: "sp", name: "Catalogue spring", target: 4.0, loads: [{ m: 12, r: 0.6, b: 0, t: "fin" }],
      note: "Now a real spring from the catalogue, with a free length L\u2080. It cannot be shorter than L\u2080, and the free length bends the torque curve away from cos\u03b8. Find the spring and mounting that flattens it best." },
    { key: "x3", type: "sp", name: "Stretch limit", target: 6.5, lmax: true, loads: [{ m: 12, r: 0.6, b: 0, t: "fin" }],
      note: "Same gate, but each spring also has a maximum length before it yields. Keep it inside both limits through the full swing." }
  ];
  var LV = HANG.concat(CW, SP);
  var T = api.track({ tiers: [
    { name: "Easy", note: "Hang weights so the motor torque reads zero. Lightest wins.", need: 3, levels: HANG.slice(0, 3) },
    { name: "Hard", note: "Fewer hooks, short stock, more loads.", need: 2, levels: HANG.slice(3) },
    { name: "Very hard", note: "Design an offset counterweight that balances the whole swing.", need: 2, levels: CW },
    { name: "Expert", note: "Design a spring counterbalance, as on real gates and lamp arms.", levels: SP }
  ] });
  function totalStars() { return T.levels.reduce(function (a, l) { return a + T.stars(l.i); }, 0); }

  var li = 0, lv, hooks, pick = 2, cur = 3, kbd = false, theta = 0, omega = 0, phase = "play", open = 0, drag = null, best = 0;
  var st = null, ev = null, sel = 0, hold = null, flash = 0, sweep = 0;

  /* ================= hanging weights (Easy, Hard) ================= */
  function target() { return lv.loads.reduce(function (s, l) { return s + l.m * l.x; }, 0); }
  function counter() { var s = 0; hooks.forEach(function (h, i) { h.forEach(function (m) { s += m * (i + 1); }); }); return s; }
  function mass() { var s = 0; hooks.forEach(function (h) { h.forEach(function (m) { s += m; }); }); return s; }
  function net() { return target() - counter(); } /* positive: fin side heavier */
  function NH() { return lv.hooks || HOOKS; }
  function SK() { return lv.stack || STACK; }
  function used(m) { var n = 0; hooks.forEach(function (h) { h.forEach(function (x) { if (x === m) n++; }); }); return n; }
  function stock(m) { return lv.inv ? lv.inv[m] - used(m) : Infinity; }
  function nm(t) { return Math.abs(t) * 0.1 * G; }
  /* lightest set of weights that balances exactly, within this level's limits (for the star rating) */
  function optimal(L) {
    L = L || lv;
    var S = L.stack || STACK, NHk = L.hooks || HOOKS, inv = L.inv || { 1: 99, 2: 99, 5: 99 }, stacks = [[]];
    var Tq = L.loads.reduce(function (s, l) { return s + l.m * l.x; }, 0);
    (function grow(cu, from) { if (cu.length === S) return; for (var k = from; k < 3; k++) { var n = cu.concat([KINDS[k]]); stacks.push(n); grow(n, k); } })([], 0);
    var dp = { "0|0|0|0": 0 };
    for (var h = 1; h <= NHk; h++) {
      var nd = {};
      Object.keys(dp).forEach(function (key) {
        var p = key.split("|").map(Number);
        stacks.forEach(function (s2) {
          var t = p[0], a = p[1], b = p[2], d = p[3], m = 0;
          s2.forEach(function (w) { t += w * h; m += w; if (w === 1) a++; else if (w === 2) b++; else d++; });
          if (t > Tq || a > inv[1] || b > inv[2] || d > inv[5]) return;
          var k = t + "|" + a + "|" + b + "|" + d, v = dp[key] + m;
          if (nd[k] == null || v < nd[k]) nd[k] = v;
        });
      });
      dp = nd;
    }
    var bst = null;
    Object.keys(dp).forEach(function (k) { if (+k.split("|")[0] === Tq && (bst == null || dp[k] < bst)) bst = dp[k]; });
    return bst;
  }
  function hangStars(m, b) { return m <= b + 1 ? 3 : m <= b + 4 ? 2 : 1; }

  /* carry over progress from the old single-track version */
  (function () {
    var old = api.save("unlocked");
    if (old && !api.save("migrated")) {
      for (var i = 0; i < Math.min(old, HANG.length); i++) if (!T.passed(i)) { var m = api.save("m" + i); T.record(i, m != null ? hangStars(m, optimal(HANG[i])) : 1); }
      api.save("migrated", 1);
    }
  })();

  function load(i, intro) {
    li = i; lv = LV[i]; api.clearOverlay(); hold = null; flash = 0; drag = null; phase = "play"; open = 0; sel = 0;
    if (c.relayout) c.relayout();
    if (!lv.type) {
      hooks = []; for (var h = 0; h < NH(); h++) hooks.push([]); cur = Math.min(cur, NH() - 1);
      theta = 0.3; omega = 0; best = optimal();
    } else {
      st = lv.type === "cw" ? { f: [{ label: "Mass (kg)", min: 0.5, max: lv.mmax, step: 0.5 }, { label: "Radius (cm)", min: 5, max: 60, step: 1 }, { label: "Arm angle (\u00b0)", min: -60, max: 60, step: 1 }], v: [10, 30, 0] }
        : lv.ideal ? { f: [{ label: "k (N/m)", min: 500, max: 5000, step: 100 }, { label: "a, anchor (cm)", min: 10, max: 50, step: 1 }, { label: "b, on arm (cm)", min: 10, max: 45, step: 1 }], v: [1000, 30, 20] }
        : { f: [{ label: "Spring", min: 0, max: SPRINGS.length - 1, step: 1, spring: true }, { label: "a, anchor (cm)", min: 10, max: 50, step: 1 }, { label: "b, on arm (cm)", min: 10, max: 45, step: 1 }], v: [2, 30, 20] };
      evaluate();
    }
    hud();
    if (intro) {
      var body = !lv.type ? "<p>The fin side pulls the lever down. Hang counterweights on the left until the motor torque reads <b>0</b>. Then the arm turns freely and the motor only has to fight friction, as in the real gate.</p>" + (lv.note ? "<p><b>" + lv.note + "</b></p>" : "")
        : "<p>" + lv.note + "</p><p><b>Goal: motor torque within \u00b1" + lv.target + " N\u00b7m from closed (0\u00b0) to open (90\u00b0).</b></p>";
      api.overlay("<h3>" + T.label(i) + ": " + lv.name + "</h3>" + body,
        [{ label: "Start", primary: true, onClick: function () { c.cv.focus({ preventScroll: true }); } }, { label: "Levels", onClick: showMap }]);
    }
  }
  function showMap() { T.map(li, function (i) { load(i, true); }); }
  function hang(h, m) {
    if (phase !== "play" || lv.type) return false;
    if (h >= NH()) return false;
    if (hooks[h].length >= SK()) { api.say(SK() === 1 ? "One weight per hook on this level." : "That hook is full."); api.sfx("bad"); return false; }
    if (stock(m) <= 0) { api.say("No " + m + " kg weights left."); api.sfx("bad"); return false; }
    hooks[h].push(m); api.sfx("place"); var hp = hookPt(h); c.burst(hp.x, hp.y + 30, { n: 6, colors: [wcol(m)], speed: 70 });
    check(); hud(); return true;
  }
  function unhang(h) { if (phase !== "play" || lv.type || !hooks[h].length) return; hooks[h].pop(); api.sfx("remove"); hud(); }
  function check() { if (net() === 0) { phase = "opening"; open = 0; api.sfx("good"); c.burst(PX, PY, { n: 30, colors: [P.good, P.hi, P.acc] }); } }
  function done() {
    phase = "done";
    var m = mass(), stars = hangStars(m, best), rec = T.record(li, stars), nx = T.next(li);
    var pb = api.save("kg-" + lv.key), nb = pb != null && m < pb; if (pb == null || m < pb) api.save("kg-" + lv.key, m);
    api.best.set(totalStars(), "\u2605 " + totalStars(), "max");
    api.finish({
      title: "Balanced", stars: stars, rec: rec, level: lv.name, score: m + " kg",
      html: "<p>You used <b>" + m + " kg</b> of counterweight" + (pb != null && !nb ? ". Your best here: " + pb + " kg." : ".") + "</p>", newBest: nb,
      near: stars < 3 ? "Weights further from the hinge do more work. Try " + (best + 1) + " kg or less for 3 stars." : "",
      next: nx >= 0 ? function () { load(nx, true); } : null, retry: function () { load(li, true); }, levels: showMap,
      extra: li === HANG.length - 1 ? [{ label: "See the fin gate", href: "projects/fin-gate.html" }] : null
    });
  }

  /* ================= design levels (Very hard, Expert) ================= */
  var HH = 0.55, CLEAR = 0.12; /* hinge height above ground and the lowest a counterweight centre may go (m) */
  function val(f) { return st.v[f]; }
  function curve() {
    var out = [], v = st.v, lds = lv.loads, k, L0, a, b, sp;
    if (lv.type === "sp") { sp = lv.ideal ? { k: v[0], L0: 0, Lm: 9 } : SPRINGS[v[0]]; k = sp.k; L0 = sp.L0; a = v[1] / 100; b = v[2] / 100; }
    var Lmin = 9, Lmax = 0, ymin = 9;
    for (var d = 0; d <= 90; d++) {
      var t = d * Math.PI / 180, load = 0;
      lds.forEach(function (l) { load += l.m * G * l.r * Math.cos(t + l.b * Math.PI / 180); });
      var ctr;
      if (lv.type === "cw") {
        var al = v[2] * Math.PI / 180, rc = v[1] / 100; ctr = v[0] * G * rc * Math.cos(t + al);
        ymin = Math.min(ymin, HH - rc * Math.sin(t + al));
      } else {
        var L = Math.sqrt(Math.max(a * a + b * b - 2 * a * b * Math.sin(t), 1e-9));
        Lmin = Math.min(Lmin, L); Lmax = Math.max(Lmax, L);
        ctr = k * (L - L0) * a * b * Math.cos(t) / L; if (L < L0) ctr = 0;
      }
      out.push(load - ctr);
    }
    return { tau: out, Lmin: Lmin, Lmax: Lmax, ymin: ymin, sp: sp };
  }
  function evaluate() {
    var cv = curve(), peak = 0, at = 0;
    cv.tau.forEach(function (t, d) { if (Math.abs(t) > peak) { peak = Math.abs(t); at = d; } });
    var checks = [];
    if (lv.type === "cw") {
      checks.push({ t: "Clears the ground through the swing", ok: cv.ymin >= CLEAR - 1e-9, v: "lowest " + Math.round(cv.ymin * 100) + " cm, needs " + CLEAR * 100 + " cm" });
    } else if (!lv.ideal) {
      checks.push({ t: "Never shorter than free length", ok: cv.Lmin >= cv.sp.L0 - 1e-9, v: "shortest " + Math.round(cv.Lmin * 100) + " cm, L\u2080 " + Math.round(cv.sp.L0 * 100) + " cm" });
      if (lv.lmax) checks.push({ t: "Inside the stretch limit", ok: cv.Lmax <= cv.sp.Lm + 1e-9, v: "longest " + Math.round(cv.Lmax * 100) + " cm, limit " + Math.round(cv.sp.Lm * 100) + " cm" });
    }
    checks.push({ t: "Peak motor torque \u2264 " + lv.target + " N\u00b7m", ok: peak <= lv.target + 1e-9, v: fmt(peak, 2) + " N\u00b7m at " + at + "\u00b0" });
    ev = { tau: cv.tau, peak: peak, at: at, checks: checks, ok: checks.every(function (k) { return k.ok; }), cv: cv };
  }
  function fmt(x, n) { return (+x).toFixed(n); }
  function dStars() { var r = ev.peak / lv.target; return r <= 0.35 ? 3 : r <= 0.7 ? 2 : 1; }
  function setField(f, x) {
    if (phase !== "play") return;
    var F = st.f[f]; if (!F) return;
    x = Math.round(Math.max(F.min, Math.min(F.max, x)) / F.step) * F.step; x = +x.toFixed(2);
    if (x === st.v[f]) return; st.v[f] = x; api.sfx("tick"); evaluate(); hud();
  }
  function checkDesign() {
    if (phase !== "play") return;
    evaluate();
    if (!ev.ok) {
      api.sfx("bad"); api.buzz(50); api.shake(); flash = 1.2;
      api.say("Not yet: " + ev.checks.filter(function (k) { return !k.ok; }).map(function (k) { return k.t.toLowerCase(); }).join(", ")); return;
    }
    phase = "done"; var s = dStars(), rec = T.record(li, s), nx = T.next(li), v = st.v;
    api.best.set(totalStars(), "\u2605 " + totalStars(), "max"); api.sfx("good");
    c.burst(260, 200, { n: 40, colors: [P.good, P.hi, P.acc, P.part] });
    var desc = lv.type === "cw" ? v[0] + " kg at " + v[1] + " cm, arm at " + v[2] + "\u00b0"
      : (lv.ideal ? "k = " + v[0] + " N/m" : "Spring " + SPRINGS[v[0]].n) + ", a = " + v[1] + " cm, b = " + v[2] + " cm";
    var lesson = lv.type === "cw" ? "<p>The counterweight cancels the whole swing only when its moment m\u00b7r and its angle match the vector sum of the loads.</p>"
      : lv.ideal ? "<p>k\u00b7a\u00b7b = " + fmt(v[0] * v[1] * v[2] / 1e4, 1) + " N\u00b7m against W\u00b7r = " + fmt(12 * G * 0.6, 1) + " N\u00b7m. This is the trick inside an anglepoise lamp.</p>"
      : "<p>A real spring's free length leaves a small error, so the art is picking the spring and mounting that keep it flat.</p>";
    setTimeout(function () {
      api.finish({ title: "Design passes review", stars: s, rec: rec, level: lv.name, score: fmt(ev.peak, 2) + " N\u00b7m",
        html: "<p>" + desc + " holds the motor within <b>" + fmt(ev.peak, 2) + " N\u00b7m</b> across the swing.</p>" + lesson,
        near: s < 3 ? "Get the peak under " + fmt(lv.target * 0.35, 2) + " N\u00b7m for 3 stars." : "",
        next: nx >= 0 ? function () { load(nx, true); } : null, retry: function () { load(li, true); }, levels: showMap });
    }, 500);
  }

  /* ---------- geometry for hanging levels ---------- */
  function armPt(d, th) { return { x: PX + d * U * Math.cos(th), y: PY + d * U * Math.sin(th) }; }
  function hookPt(h) { return armPt(-(h + 1), angle()); }
  function angle() { return theta + Math.sin(open * Math.PI) * 0.35; }
  var TRAY = KINDS.map(function (m, i) { return { m: m, x: 120 + i * 92, y: 490 }; });

  /* ---------- drawing ---------- */
  function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function wcol(m) { return m === 1 ? P.steel : m === 2 ? P.acc : P.part; }
  function weight(x, y, m, hi, ghost) {
    var w = 32 + m * 5, h = 22 + m * 3;
    ctx.globalAlpha = ghost ? 0.4 : 1;
    ctx.fillStyle = wcol(m); ctx.beginPath();
    ctx.moveTo(x - w / 2 + 5, y); ctx.lineTo(x + w / 2 - 5, y); ctx.lineTo(x + w / 2, y + h); ctx.lineTo(x - w / 2, y + h); ctx.closePath(); ctx.fill();
    if (hi) { ctx.strokeStyle = P.ink; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.fillStyle = P.bg; ctx.font = "700 12px 'Space Grotesk', sans-serif"; ctx.textAlign = "center"; ctx.fillText(m + " kg", x, y + h / 2 + 5);
    ctx.globalAlpha = 1;
    return h;
  }
  function loadShape(l, p, th) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(th);
    ctx.fillStyle = l.t === "fin" ? P.partSoft : P.panel; ctx.strokeStyle = l.t === "fin" ? P.part : P.ink; ctx.lineWidth = 2;
    var lab;
    if (l.t === "fin") {
      var fh = 30 + l.m * 7; ctx.fillRect(-17, 4, 34, fh); ctx.strokeRect(-17, 4, 34, fh);
      ctx.strokeStyle = P.part; ctx.globalAlpha = 0.5; ctx.lineWidth = 1;
      for (var y = 14; y < fh; y += 10) { ctx.beginPath(); ctx.moveTo(-13, y); ctx.lineTo(13, y); ctx.stroke(); }
      ctx.globalAlpha = 1; lab = [[l.m + " kg", 22 + fh]];
    } else {
      var bw = l.t === "lock" ? 26 : 34; ctx.fillRect(-bw / 2, 4, bw, 22); ctx.strokeRect(-bw / 2, 4, bw, 22);
      lab = [[l.t, 42], [l.m + " kg", 56]];
    }
    ctx.restore();
    if (phase === "play") { ctx.fillStyle = P.ink; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "center"; lab.forEach(function (t) { ctx.fillText(t[0], p.x, p.y + t[1]); }); }
  }
  function readout(x, y, w, title, big, ok, bad, line1, line2) {
    ctx.fillStyle = P.panel; ctx.strokeStyle = P.line; ctx.lineWidth = 1; rrect(x, y, w, 104, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.muted; ctx.font = "600 11px ui-monospace, monospace"; ctx.textAlign = "left"; ctx.fillText(title, x + 14, y + 22);
    ctx.fillStyle = ok ? P.good : bad ? P.bad : P.ink; ctx.font = "700 30px 'Space Grotesk', sans-serif"; ctx.fillText(big, x + 14, y + 58);
    ctx.fillStyle = P.muted; ctx.font = "500 12px Inter, sans-serif"; ctx.fillText(line1, x + 14, y + 80); if (line2) ctx.fillText(line2, x + 14, y + 96);
  }
  function drawHang() {
    var th = angle(), t = net();
    ctx.fillStyle = P.panel; ctx.strokeStyle = P.ink; ctx.lineWidth = 2;
    ctx.fillRect(PX - 22, PY, 44, GROUND - PY); ctx.strokeRect(PX - 22, PY, 44, GROUND - PY);
    ctx.beginPath(); ctx.moveTo(40, GROUND); ctx.lineTo(W - 40, GROUND); ctx.stroke();
    var a = armPt(-NH() - 0.4, th), b = armPt(HOOKS + 0.4, th);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.lineCap = "butt";
    ctx.strokeStyle = P.bg; ctx.lineWidth = 2;
    for (var k = -NH(); k <= HOOKS; k++) { if (!k) continue; var q = armPt(k, th); ctx.beginPath(); ctx.arc(q.x, q.y, 2.2, 0, 7); ctx.stroke(); }
    lv.loads.forEach(function (l) { loadShape(l, armPt(l.x, th), th); });
    for (var h = 0; h < NH(); h++) {
      var hp = hookPt(h), y = hp.y + 8;
      ctx.strokeStyle = P.muted; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(hp.x, hp.y); ctx.lineTo(hp.x, y + 6); ctx.stroke();
      ctx.beginPath(); ctx.arc(hp.x, y + 9, 4, 0, Math.PI); ctx.stroke();
      y += 14;
      hooks[h].forEach(function (m) { var hh = weight(hp.x, y, m, false); y += hh + 3; });
      if (kbd && cur === h && phase === "play") { ctx.strokeStyle = P.acc; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.strokeRect(hp.x - 26, hp.y - 14, 52, Math.max(60, y - hp.y + 8)); ctx.setLineDash([]); }
      ctx.fillStyle = P.muted; ctx.font = "500 10px ui-monospace, monospace"; ctx.textAlign = "center";
      if (phase === "play") ctx.fillText((h + 1) * 10 + " cm", hp.x, hp.y - 12);
    }
    hinge(PX, PY);
    ctx.fillStyle = P.muted; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("Counterweights: pick one, then a hook", 60, 478);
    TRAY.forEach(function (tw) {
      var left = stock(tw.m); weight(tw.x, tw.y, tw.m, pick === tw.m && left > 0, left <= 0);
      if (lv.inv) { ctx.fillStyle = P.muted; ctx.font = "500 11px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.fillText(left + " left", tw.x, tw.y + 58); }
    });
    if (drag && drag.moved) weight(drag.x, drag.y - 12, drag.m, true, true);
    var ok = t === 0;
    readout(c.portrait ? 600 : 640, c.portrait ? 452 : 24, 220, "MOTOR TORQUE NEEDED", nm(t).toFixed(1) + " N\u00b7m", ok, t < 0,
      ok ? "Balanced: only friction is left." : t > 0 ? "Fin side heavier: add weight." : "Counterweight too heavy.", "Counterweight: " + mass() + " kg  \u00b7  3\u2605 at " + best + " kg");
    if (phase !== "play") {
      ctx.save(); ctx.translate(PX, PY); ctx.rotate(-open * Math.PI * 4); ctx.strokeStyle = P.good; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, 4.5); ctx.stroke(); ctx.restore();
    }
  }
  function hinge(x, y) {
    ctx.fillStyle = P.bg; ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
  }

  /* design view: mechanism on the left, torque curve on the right, steppers along the bottom */
  var MX = 250, MY = 260, S = 300; /* hinge position and pixels per metre */
  var GR = { x: 560, y: 140, w: 320, h: 170 };
  var STEP = { y: 462, h: 82, w: 150, x0: 16, gap: 12 }, CHECK = { x: 700, y: 474, w: 184, h: 58 };
  function stepBox(f) { return { x: STEP.x0 + f * (STEP.w + STEP.gap), y: STEP.y, w: STEP.w, h: STEP.h }; }
  function pol(r, ang) { return { x: MX + r * S * Math.cos(ang), y: MY - r * S * Math.sin(ang) }; }
  function spring(a, b, n, w, col) {
    var dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(a.x, a.y);
    var lead = Math.min(14, L * 0.15); ctx.lineTo(a.x + ux * lead, a.y + uy * lead);
    for (var i = 1; i < n; i++) { var s = lead + (L - 2 * lead) * i / n, o = (i % 2 ? 1 : -1) * w; ctx.lineTo(a.x + ux * s + nx * o, a.y + uy * s + ny * o); }
    ctx.lineTo(b.x - ux * lead, b.y - uy * lead); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  function drawDesign(t) {
    var th = sweep * Math.PI / 180, gy = MY + HH * S;
    /* ground and pillar */
    ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, gy); ctx.lineTo(520, gy); ctx.stroke();
    ctx.strokeStyle = P.line; ctx.lineWidth = 1; for (var hx = 24; hx < 520; hx += 14) { ctx.beginPath(); ctx.moveTo(hx, gy); ctx.lineTo(hx - 10, gy + 10); ctx.stroke(); }
    ctx.fillStyle = P.panel; ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.fillRect(MX - 14, MY, 28, gy - MY); ctx.strokeRect(MX - 14, MY, 28, gy - MY);
    if (lv.type === "sp") { var ay = MY - (st.v[1] / 100) * S; ctx.strokeStyle = P.steel; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(MX - 8, MY); ctx.lineTo(MX - 8, ay); ctx.lineTo(MX, ay); ctx.stroke(); }
    /* clearance line */
    if (lv.type === "cw") {
      var cy = gy - CLEAR * S; ctx.strokeStyle = P.bad; ctx.globalAlpha = 0.5; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(30, cy); ctx.lineTo(240, cy); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.fillStyle = P.muted; ctx.font = "500 10px ui-monospace, monospace"; ctx.textAlign = "left"; ctx.fillText("lowest allowed", 30, cy - 5);
    }
    /* sweep arc */
    ctx.strokeStyle = P.line; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(MX, MY, 0.5 * S, -Math.PI / 2, 0); ctx.stroke(); ctx.setLineDash([]);
    /* arm */
    var rmax = Math.max.apply(null, lv.loads.map(function (l) { return l.r; })) + 0.04, tip = pol(rmax, th);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(MX, MY); ctx.lineTo(tip.x, tip.y); ctx.stroke();
    /* loads: a bracket from the arm to the load at angle beta */
    lv.loads.forEach(function (l) {
      var bt = l.b * Math.PI / 180, onArm = pol(l.r * Math.cos(bt), th), p = pol(l.r, th + bt);
      ctx.strokeStyle = P.muted; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(onArm.x, onArm.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-th);
      if (l.t === "fin") { var fw = 20 + l.m, fh = 30 + l.m * 2.4; ctx.fillStyle = P.partSoft; ctx.strokeStyle = P.part; ctx.lineWidth = 2; ctx.fillRect(-fw / 2, -fh / 2, fw, fh); ctx.strokeRect(-fw / 2, -fh / 2, fw, fh); }
      else { ctx.fillStyle = P.panel; ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.fillRect(-12, -10, 24, 20); ctx.strokeRect(-12, -10, 24, 20); }
      ctx.restore();
      ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fill();
      ctx.font = "600 11px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText(l.m + " kg", p.x + 22, p.y + 4);
    });
    ctx.lineCap = "butt";
    if (lv.type === "cw") {
      var al = st.v[2] * Math.PI / 180, rc = st.v[1] / 100, q = pol(rc, th + Math.PI + al), rad = 8 + Math.sqrt(st.v[0]) * 3.2;
      ctx.strokeStyle = P.steel; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(MX, MY); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.lineCap = "butt";
      var low = q.y > gy - CLEAR * S + 0.5;
      ctx.fillStyle = low ? P.bad : P.acc; ctx.beginPath(); ctx.arc(q.x, q.y, rad, 0, 7); ctx.fill();
      ctx.fillStyle = P.bg; ctx.font = "700 11px 'Space Grotesk', sans-serif"; ctx.textAlign = "center"; ctx.fillText(st.v[0], q.x, q.y + 4);
    } else {
      var a = st.v[1] / 100, b = st.v[2] / 100, A = { x: MX, y: MY - a * S }, B = pol(b, th);
      var L = Math.hypot(A.x - B.x, A.y - B.y) / S, sp = ev.cv.sp, badL = L < sp.L0 - 1e-6 || (lv.lmax && L > sp.Lm + 1e-6);
      spring(A, B, 12, 6, badL ? P.bad : P.good);
      [A, B].forEach(function (p) { ctx.fillStyle = P.bg; ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 7); ctx.fill(); ctx.stroke(); });
      ctx.fillStyle = P.muted; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "right"; ctx.fillText("A", A.x - 10, A.y + 4);
      ctx.textAlign = "left"; ctx.fillText("L " + Math.round(L * 100) + " cm", (A.x + B.x) / 2 + 12, (A.y + B.y) / 2);
    }
    hinge(MX, MY);
    ctx.fillStyle = P.muted; ctx.font = "500 11px ui-monospace, monospace"; ctx.textAlign = "left"; ctx.fillText("\u03b8 = " + Math.round(sweep) + "\u00b0", MX + 20, MY + 26);
    drawGraph(); drawPanel();
  }
  function drawGraph() {
    var g = GR, tau = ev.tau, lim = Math.max(lv.target * 3, Math.min(ev.peak * 1.15, 80)), sy = g.h / 2 / lim, my = g.y + g.h / 2;
    ctx.fillStyle = P.panel; ctx.strokeStyle = P.line; ctx.lineWidth = 1; rrect(g.x - 8, g.y - 26, g.w + 16, g.h + 50, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.muted; ctx.font = "600 11px ui-monospace, monospace"; ctx.textAlign = "left"; ctx.fillText("MOTOR TORQUE vs ANGLE", g.x, g.y - 10);
    ctx.fillStyle = P.goodSoft; ctx.fillRect(g.x, my - lv.target * sy, g.w, 2 * lv.target * sy);
    ctx.strokeStyle = P.line; ctx.beginPath(); ctx.moveTo(g.x, my); ctx.lineTo(g.x + g.w, my); ctx.stroke();
    ctx.fillStyle = P.muted; ctx.font = "500 10px ui-monospace, monospace";
    ctx.textAlign = "left"; ctx.fillText("0\u00b0", g.x, g.y + g.h + 14); ctx.textAlign = "right"; ctx.fillText("90\u00b0", g.x + g.w, g.y + g.h + 14);
    ctx.textAlign = "center"; ctx.fillText("\u00b1" + lv.target + " N\u00b7m band", g.x + g.w / 2, g.y + g.h + 14);
    ctx.textAlign = "right"; ctx.fillText("+" + fmt(lim, 0), g.x - 12 + 0, g.y + 8); ctx.fillText("\u2212" + fmt(lim, 0), g.x - 12, g.y + g.h);
    ctx.save(); ctx.beginPath(); ctx.rect(g.x, g.y, g.w, g.h); ctx.clip();
    ctx.strokeStyle = ev.peak <= lv.target ? P.good : P.part; ctx.lineWidth = 3; ctx.beginPath();
    tau.forEach(function (t, d) { var x = g.x + g.w * d / 90, y = my - t * sy; if (d) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.stroke();
    var px = g.x + g.w * ev.at / 90, py = my - tau[ev.at] * sy; ctx.fillStyle = P.bad; ctx.beginPath(); ctx.arc(px, Math.max(g.y + 4, Math.min(g.y + g.h - 4, py)), 4, 0, 7); ctx.fill();
    ctx.restore();
    var sx = g.x + g.w * sweep / 90; ctx.strokeStyle = P.acc; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx, g.y); ctx.lineTo(sx, g.y + g.h); ctx.stroke();
  }
  function drawPanel() {
    var x = 560, y = 30;
    ctx.textAlign = "left";
    ctx.fillStyle = P.muted; ctx.font = "600 11px ui-monospace, monospace"; ctx.fillText("PEAK MOTOR TORQUE", x, y);
    ctx.fillStyle = ev.peak <= lv.target ? P.good : P.part; ctx.font = "700 28px 'Space Grotesk', sans-serif"; ctx.fillText(fmt(ev.peak, 2) + " N\u00b7m", x, y + 32);
    ctx.fillStyle = P.muted; ctx.font = "500 11px ui-monospace, monospace"; ctx.fillText("goal \u2264 " + lv.target + "  \u00b7  3\u2605 \u2264 " + fmt(lv.target * 0.35, 2), x, y + 52);
    if (lv.type === "sp" && !lv.ideal) { var sp = SPRINGS[st.v[0]]; ctx.fillText(sp.n + ": k " + sp.k + " N/m, L\u2080 " + sp.L0 * 100 + " cm" + (lv.lmax ? ", max " + sp.Lm * 100 + " cm" : ""), x, y + 70); }
    var yy = 362;
    ev.checks.forEach(function (k) {
      var fl = !k.ok && flash > 0 && Math.floor(flash * 6) % 2 === 0;
      ctx.fillStyle = k.ok ? P.good : P.bad; ctx.font = "700 14px Inter, sans-serif"; ctx.fillText(k.ok ? "\u2713" : "\u2717", x, yy);
      ctx.fillStyle = fl ? P.bad : P.ink; ctx.font = "600 12px Inter, sans-serif"; ctx.fillText(k.t, x + 20, yy);
      ctx.fillStyle = P.muted; ctx.font = "500 10.5px ui-monospace, monospace"; ctx.fillText(k.v, x + 20, yy + 14);
      yy += 32;
    });
    st.f.forEach(function (F, f) {
      var b = stepBox(f), on = kbd && sel === f;
      ctx.fillStyle = P.bg; ctx.strokeStyle = on ? P.acc : P.line; ctx.lineWidth = on ? 3 : 1.5; rrect(b.x, b.y, b.w, b.h, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = P.muted; ctx.font = "600 11px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText(F.label, b.x + b.w / 2, b.y + 17);
      ctx.fillStyle = P.ink; ctx.font = "700 22px Inter, sans-serif";
      ctx.fillText(F.spring ? SPRINGS[st.v[f]].n : st.v[f], b.x + b.w / 2, b.y + 56);
      [-1, 1].forEach(function (s) {
        var cx = s < 0 ? b.x + 24 : b.x + b.w - 24, cy = b.y + 48, limv = s < 0 ? st.v[f] <= F.min : st.v[f] >= F.max;
        ctx.fillStyle = limv ? P.grid : P.accSoft; ctx.beginPath(); ctx.arc(cx, cy, 17, 0, 7); ctx.fill();
        ctx.strokeStyle = limv ? P.muted : P.acc; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx - 7, cy); ctx.lineTo(cx + 7, cy);
        if (s > 0) { ctx.moveTo(cx, cy - 7); ctx.lineTo(cx, cy + 7); } ctx.stroke();
      });
    });
    var cb = CHECK;
    ctx.fillStyle = ev.ok ? P.acc : P.accSoft; rrect(cb.x, cb.y, cb.w, cb.h, 12); ctx.fill();
    ctx.fillStyle = ev.ok ? P.bg : P.acc; ctx.font = "700 16px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("Check design", cb.x + cb.w / 2, cb.y + cb.h / 2); ctx.textBaseline = "alphabetic";
  }

  function hud() {
    if (!lv.type) api.hud("<span><b>" + T.label(li) + "</b></span><span>" + lv.name + "</span><span>Fin torque <b>" + nm(target()).toFixed(1) + " N\u00b7m</b></span><span>Weight <b>" + mass() + " kg</b></span>");
    else api.hud("<span><b>" + T.label(li) + "</b></span><span>" + lv.name + "</span><span>Peak <b>" + fmt(ev.peak, 2) + " N\u00b7m</b></span>");
  }
  function update(dt, t) {
    if (!lv.type) {
      var nt = net(), goal = phase === "play" ? Math.max(-0.22, Math.min(0.22, nt * 0.015)) : 0;
      omega += ((goal - theta) * 40 - omega * 7) * dt; theta += omega * dt;
      if (api.reduceMotion) { theta = goal; omega = 0; }
      if (phase === "opening") { open = Math.min(1, open + dt / 1.8); if (open >= 1) { open = 0; done(); } }
    } else {
      sweep = api.reduceMotion ? 45 : 45 - 45 * Math.cos(t * 0.7);
      if (flash > 0) flash -= dt;
      if (hold) { hold.t += dt; if (hold.t > 0.38) { hold.acc += dt; while (hold.acc > 0.06) { hold.acc -= 0.06; setField(hold.f, st.v[hold.f] + hold.d * st.f[hold.f].step); } } }
    }
  }

  /* ---------- input ---------- */
  function nearestHook(p) {
    var bi = -1, bd = 46;
    for (var h = 0; h < NH(); h++) { var hp = hookPt(h), d = Math.hypot(p.x - hp.x, (p.y - hp.y) * 0.6); if (d < bd) { bd = d; bi = h; } }
    return bi;
  }
  function trayAt(p) { for (var i = 0; i < TRAY.length; i++) if (Math.abs(p.x - TRAY[i].x) < 40 && p.y > TRAY[i].y - 8 && p.y < TRAY[i].y + 48) return TRAY[i].m; return 0; }
  function stackAt(p) {
    for (var h = 0; h < NH(); h++) { var hp = hookPt(h); if (hooks[h].length && Math.abs(p.x - hp.x) < 30 && p.y > hp.y + 16 && p.y < hp.y + 22 + hooks[h].length * 46) return h; }
    return -1;
  }
  function stepHit(p) {
    for (var f = 0; f < st.f.length; f++) {
      var b = stepBox(f);
      if (Math.hypot(p.x - (b.x + 24), p.y - (b.y + 48)) < 24) return { f: f, d: -1 };
      if (Math.hypot(p.x - (b.x + b.w - 24), p.y - (b.y + 48)) < 24) return { f: f, d: 1 };
    }
    return null;
  }
  api.on(c.cv, "pointerdown", function (e) {
    if (phase !== "play") return; e.preventDefault(); kbd = false;
    var p = c.pt(e);
    if (lv.type) {
      try { c.cv.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      var hs = stepHit(p);
      if (hs) { sel = hs.f; setField(hs.f, st.v[hs.f] + hs.d * st.f[hs.f].step); hold = { f: hs.f, d: hs.d, t: 0, acc: 0 }; return; }
      var cb = CHECK; if (p.x > cb.x && p.x < cb.x + cb.w && p.y > cb.y && p.y < cb.y + cb.h) checkDesign();
      return;
    }
    var m = trayAt(p);
    if (m) { pick = m; api.sfx("tap"); drag = { m: m, x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false }; try { c.cv.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } return; }
    var s = stackAt(p); if (s >= 0) { unhang(s); return; }
    var h = nearestHook(p); if (h >= 0) hang(h, pick);
  });
  api.on(c.cv, "pointermove", function (e) { if (!drag) return; var p = c.pt(e); drag.x = p.x; drag.y = p.y; if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 8) drag.moved = true; });
  function endHold() { hold = null; }
  api.on(c.cv, "pointercancel", endHold);
  api.on(c.cv, "pointerup", function (e) {
    hold = null; if (!drag) return; var p = c.pt(e);
    if (drag.moved) { var h = nearestHook(p); if (h >= 0) hang(h, drag.m); }
    drag = null;
  });
  api.on(c.cv, "keydown", function (e) {
    var k = e.key, usedK = true;
    if (phase !== "play") return;
    if (lv.type) {
      if (k === "ArrowLeft") { kbd = true; sel = (sel + st.f.length - 1) % st.f.length; }
      else if (k === "ArrowRight") { kbd = true; sel = (sel + 1) % st.f.length; }
      else if (k === "ArrowUp") { kbd = true; setField(sel, st.v[sel] + st.f[sel].step); }
      else if (k === "ArrowDown") { kbd = true; setField(sel, st.v[sel] - st.f[sel].step); }
      else if (k === "Enter") checkDesign();
      else usedK = false;
    } else {
      if (k === "1" || k === "2" || k === "5") pick = +k;
      else if (k === "ArrowLeft") { kbd = true; cur = Math.min(NH() - 1, cur + 1); }
      else if (k === "ArrowRight") { kbd = true; cur = Math.max(0, cur - 1); }
      else if (k === "Enter" || k === " " || k === "ArrowDown") { kbd = true; hang(cur, pick); }
      else if (k === "Backspace" || k === "Delete" || k === "ArrowUp") { kbd = true; unhang(cur); }
      else usedK = false;
    }
    if (usedK) e.preventDefault();
  });

  api.info("<p><b>Easy and Hard:</b> pick a counterweight (1, 2 or 5 kg) and tap a hook to hang it. Drag works too. Tap a hanging weight to take it off. Torque is weight times distance from the hinge. When both sides match, the motor torque reads zero. Use as little weight as you can for three stars.</p>" +
    "<p><b>Very hard and Expert:</b> set the design with the + and \u2212 buttons (hold to run). The graph shows the motor torque the gate needs from closed (0\u00b0) to open (90\u00b0). Keep the whole curve inside the green band, then press Check design.</p>" +
    "<p>Keyboard: <kbd>1</kbd> <kbd>2</kbd> <kbd>5</kbd> pick a weight, <kbd>\u2190</kbd> <kbd>\u2192</kbd> choose a hook or field, <kbd>Enter</kbd> hang or check, <kbd>\u2191</kbd> <kbd>\u2193</kbd> change a value.</p>");
  api.controls([
    { label: "Levels", onClick: showMap },
    { label: "Reset level", onClick: function () { load(li, false); } }
  ]);
  li = T.resume(); lv = LV[li];
  return {
    start: function () {
      P = api.pal(); load(li, true);
      api.loop(function (dt, t) { update(dt, t); c.begin(P.bg); if (lv.type) drawDesign(t); else drawHang(); });
    },
    theme: function () { P = api.pal(); },
    debug: { levels: LV, track: T, load: function (i) { load(i, false); }, hang: hang, hookPt: hookPt, optimal: optimal, setField: setField, check: checkDesign,
      state: function () { return { li: li, phase: phase, net: lv.type ? null : net(), mass: lv.type ? null : mass(), best: best, hooks: hooks, ev: ev, v: st && st.v.slice() }; } }
  };
});
