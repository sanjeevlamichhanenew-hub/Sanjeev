/* Gear Train: place gears on pegs so the motor drives the output at the target speed and direction. */
PG.register("gear-train", function (api) {
  "use strict";
  var W = 900, H = 560, BOARD = 440, M = 2;          // module: pitch radius = M * teeth
  var SIZES = [10, 15, 20, 30, 40], MOTOR_RPM = 60, TOL = 3;
  var c = api.canvas(W, H), ctx = c.ctx;
  var R = function (n) { return n * M; };
  var at = function (p, r1, r2, deg) { var a = deg * Math.PI / 180, d = r1 + r2; return { x: p.x + d * Math.cos(a), y: p.y + d * Math.sin(a) }; };
  /* point that is r1+r3 from p1 and r2+r3 from p2 (side picks the solution) */
  var bridge = function (p1, r1, p2, r2, r3, side) {
    var a = r1 + r3, b = r2 + r3, dx = p2.x - p1.x, dy = p2.y - p1.y, d = Math.hypot(dx, dy);
    var x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(a * a - x * x, 0));
    return { x: p1.x + (x * dx - side * h * dy) / d, y: p1.y + (x * dy + side * h * dx) / d };
  };

  /* ---------- levels ---------- */
  function levels() {
    var L = [], m, a, b, o, c1, c2;
    m = { x: 300, y: 220 }; o = at(m, R(20), R(40), 0);
    L.push({ name: "First mesh", out: 1, note: "The motor gear is fixed. Pick the output gear that fits.", pegs: [m, o], fixed: { 0: 20 }, target: { rpm: 30, dir: -1 } });
    m = { x: 240, y: 220 }; a = at(m, R(20), R(30), 0); o = at(a, R(30), R(20), 0);
    L.push({ name: "The idler", out: 2, note: "A gear in the middle flips the direction back. It does not change the speed.", pegs: [m, a, o], fixed: { 0: 20 }, target: { rpm: 60, dir: 1 } });
    m = { x: 330, y: 260 }; o = at(m, R(40), R(20), -20);
    L.push({ name: "Speed it up", out: 1, note: "A big driver on a small output gear makes it spin faster.", pegs: [m, o], fixed: { 1: 20 }, target: { rpm: 120, dir: -1 } });
    m = { x: 200, y: 330 }; a = at(m, R(15), R(40), -50); o = at(a, R(40), R(10), 15);
    L.push({ name: "Around the corner", out: 2, note: "Gears do not have to sit in a straight line.", pegs: [m, a, o], fixed: { 0: 15 }, target: { rpm: 90, dir: 1 } });
    m = { x: 330, y: 220 }; o = at(m, R(10), R(40), 0);
    L.push({ name: "Pick a pair", out: 1, note: "Both gears are yours to choose. Several pairs fit, only one gives the right speed.", pegs: [m, o], fixed: {}, target: { rpm: 15, dir: -1 } });
    m = { x: 220, y: 230 }; a = at(m, R(20), R(30), 50); b = at(a, R(30), R(30), -15); o = at(b, R(30), R(20), -60);
    c1 = bridge(m, R(20), o, R(20), R(40), 1);
    L.push({ name: "Two routes", out: 3, note: "There are two ways to reach the output. If both are filled and they disagree, the train jams.", pegs: [m, a, b, o, c1], fixed: { 0: 20, 3: 20 }, target: { rpm: 60, dir: -1 } });
    m = { x: 150, y: 300 }; a = at(m, R(10), R(40), -35); b = at(a, R(40), R(15), 10); c1 = at(b, R(15), R(20), 40); o = at(c1, R(20), R(30), -25);
    L.push({ name: "Slow and steady", out: 4, note: "A long chain. Only the first and last gear decide the speed.", pegs: [m, a, b, c1, o], fixed: { 0: 10 }, target: { rpm: 20, dir: 1 } });
    m = { x: 180, y: 300 }; a = at(m, R(15), R(30), -40); b = at(a, R(30), R(30), 20); o = at(b, R(30), R(20), -30);
    c1 = { x: a.x + 30, y: a.y + 150 }; c2 = { x: b.x + 90, y: b.y - 120 };
    L.push({ name: "Decoys", out: 3, note: "Some pegs are traps. Gears that crash into each other turn red.", pegs: [m, a, b, o, c1, c2], fixed: { 0: 15 }, target: { rpm: 45, dir: -1 } });
    m = { x: 200, y: 220 }; a = at(m, R(20), R(20), 60); b = at(a, R(20), R(30), 0); o = at(b, R(30), R(15), -55);
    c1 = bridge(m, R(20), o, R(15), R(40), 1);
    L.push({ name: "Reverse it", out: 3, note: "Same pegs, two routes, and the output gear is yours to choose.", pegs: [m, a, b, o, c1], fixed: { 0: 20 }, target: { rpm: 80, dir: 1 } });
    m = { x: 140, y: 240 }; a = at(m, R(15), R(30), 35); b = at(a, R(30), R(15), -30); c1 = at(b, R(15), R(30), 25); o = at(c1, R(30), R(20), -35);
    c2 = bridge(b, R(15), o, R(20), R(40), 1);
    L.push({ name: "Final drive", out: 4, note: "The FireBall's chain drive in gear form: hit 45 rpm in the right direction.", pegs: [m, a, b, c1, o, c2], fixed: { 0: 15 }, target: { rpm: 45, dir: 1 } });
    if (window.SL && SL.store("gearSecret") === "1") {
      var ring = [], cx = 450, cy = 220, n = 7, rr = R(20), Rr = (2 * rr) / (2 * Math.sin(Math.PI / n));
      for (var k = 0; k < n; k++) ring.push({ x: cx + Rr * Math.cos(2 * Math.PI * k / n - Math.PI / 2), y: cy + Rr * Math.sin(2 * Math.PI * k / n - Math.PI / 2) });
      L.push({ name: "Golden ring (secret)", note: "Seven pegs in a closed loop. An odd loop of gears can never turn. Leave a gap.", pegs: ring, fixed: { 0: 20 }, out: 3, target: { rpm: 60, dir: -1 }, gold: true });
    }
    return L;
  }
  var LV = levels(), li = 0, st = null, won = false, wonAt = 0;
  var saved = api.save("unlocked"); var unlocked = Math.min(saved || 0, LV.length - 1);
  li = unlocked;

  function load(i, intro) {
    li = i; var lv = LV[i]; api.clearOverlay();
    st = { gears: lv.pegs.map(function () { return null; }), locked: {}, outIdx: lv.out };
    Object.keys(lv.fixed).forEach(function (k) { st.gears[k] = lv.fixed[k]; st.locked[k] = true; });
    won = false; sel = 0; drag = null; theta = 0;
    solve(); hudUpd();
    if (intro) api.overlay("<h3>Level " + (i + 1) + ": " + lv.name + "</h3><p>" + lv.note + "</p><p><b>Target: " + lv.target.rpm + " rpm, " + (lv.target.dir > 0 ? "clockwise" : "counter-clockwise") + "</b></p>",
      [{ label: "Start", primary: true, onClick: function () { c.cv.focus({ preventScroll: true }); } }]);
  }

  /* ---------- simulation ---------- */
  var res = null;
  function solve() {
    var lv = LV[li], g = st.gears, n = g.length, i, j;
    var r = { w: [], ph: [], col: [], jam: false, coll: false, mesh: [] };
    for (i = 0; i < n; i++) { r.w.push(null); r.col.push(false); }
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      if (!g[i] || !g[j]) continue;
      var d = Math.hypot(lv.pegs[i].x - lv.pegs[j].x, lv.pegs[i].y - lv.pegs[j].y), s = R(g[i]) + R(g[j]);
      if (Math.abs(d - s) <= TOL) r.mesh.push([i, j]);
      else if (d < s + 2 * M + 4) { r.col[i] = r.col[j] = true; r.coll = true; }
    }
    if (g[0]) {
      r.w[0] = MOTOR_RPM; r.ph[0] = { c: 0, s: 1 };
      var q = [0];
      while (q.length) {
        var a = q.shift();
        r.mesh.forEach(function (m) {
          var b = m[0] === a ? m[1] : m[1] === a ? m[0] : -1; if (b < 0) return;
          var wb = -r.w[a] * g[a] / g[b];
          if (r.w[b] === null) {
            r.w[b] = wb;
            var pa = lv.pegs[a], pb = lv.pegs[b], phi = Math.atan2(pb.y - pa.y, pb.x - pa.x), k = g[a] / g[b], pB = 2 * Math.PI / g[b];
            r.ph[b] = { c: phi + Math.PI + pB / 2 - (r.ph[a].c - phi) * k, s: -r.ph[a].s * k };
            q.push(b);
          } else if (Math.abs(r.w[b] - wb) > 1e-6) { r.jam = true; r.col[a] = r.col[b] = true; }
        });
      }
    }
    res = r;
    var o = st.outIdx, wo = r.w[o];
    var ok = !r.jam && !r.coll && wo !== null && Math.abs(wo - lv.target.rpm * lv.target.dir) < 0.01;
    if (ok && !won) { won = true; wonAt = performance.now(); setTimeout(win, 700); }
    return r;
  }
  function win() {
    if (!won) return;
    var last = li === LV.length - 1;
    unlocked = Math.max(unlocked, Math.min(li + 1, LV.length - 1)); api.save("unlocked", unlocked);
    var done = li + 1, total = Math.min(LV.length, 10);
    api.best.set(Math.min(done, 10), "Level " + Math.min(done, 10) + "/10", "max");
    var lv = LV[li], g = st.gears;
    api.overlay("<h3>" + (lv.gold ? "Golden ring solved" : "Level " + (li + 1) + " complete") + "</h3><p>" + MOTOR_RPM + " rpm \u00d7 " + g[0] + "T / " + g[st.outIdx] + "T = <b>" + lv.target.rpm + " rpm</b>, " + (lv.target.dir > 0 ? "clockwise" : "counter-clockwise") + ".</p>" +
      (last ? "<p>That was the last level. The idler gears only flipped direction; the first and last gear set the speed.</p>" : ""),
      last ? [{ label: "Play again from level 1", primary: true, onClick: function () { load(0, true); } }, { label: "See the go-kart project", href: "projects/go-kart.html" }]
           : [{ label: "Next level", primary: true, onClick: function () { load(li + 1, true); } }, { label: "Stay here" }]);
  }

  /* ---------- drawing ---------- */
  var col = {};
  function colors() {
    col = { bg: api.color("surface"), ink: api.color("ink"), muted: api.color("muted"), line: api.color("line"), acc: api.color("accent"),
            soft: api.color("accent-soft"), s2: api.color("surface-2"), bad: "#d64545", good: "#1f9d55" };
  }
  function gearPath(n, r) {
    var p = new Path2D(), step = 2 * Math.PI / n, ro = r + M * 1.1, ri = r - M * 1.35, first = true;
    for (var k = 0; k < n; k++) {
      [[-0.27, ri], [-0.14, ro], [0.14, ro], [0.27, ri]].forEach(function (f) {
        var a = k * step + f[0] * step, x = f[1] * Math.cos(a), y = f[1] * Math.sin(a);
        if (first) { p.moveTo(x, y); first = false; } else p.lineTo(x, y);
      });
    }
    p.closePath(); return p;
  }
  var paths = {};
  function gp(n) { return paths[n] || (paths[n] = gearPath(n, R(n))); }
  function drawGear(x, y, n, ang, fill, stroke, label, sub) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 2;
    ctx.fill(gp(n)); ctx.stroke(gp(n));
    var r = R(n);
    ctx.beginPath(); ctx.arc(0, 0, Math.max(r * 0.28, 6), 0, 7); ctx.stroke();
    if (r >= 55) for (var k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(r * 0.58 * Math.cos(k * Math.PI / 2), r * 0.58 * Math.sin(k * Math.PI / 2), r * 0.13, 0, 7); ctx.stroke(); }
    ctx.restore();
    if (label) {
      ctx.fillStyle = col.ink; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(label, x, y - (sub ? 6 : 0));
      if (sub && R(n) >= 30) { ctx.font = "500 10px ui-monospace, monospace"; ctx.fillStyle = col.muted; ctx.fillText(sub, x, y + 8); }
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
  var tray = [];
  SIZES.forEach(function (n, i) { tray.push({ n: n, x: 110 + i * 170, y: 500 }); });
  var theta = 0, sel = 0, drag = null, pick = 0, focusRing = false;

  function draw(dt) {
    var lv = LV[li], g = st.gears, r = res;
    theta += dt * MOTOR_RPM / 60 * 2 * Math.PI * (api.reduceMotion ? 0.15 : 0.35);
    c.begin(col.bg);
    ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.globalAlpha = 0.5;
    for (var gx = 0; gx <= W; gx += 30) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, BOARD); ctx.stroke(); }
    for (var gy = 0; gy <= BOARD; gy += 30) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
    ctx.globalAlpha = 1;
    /* motor + output markers */
    var mp = lv.pegs[0], op = lv.pegs[st.outIdx];
    ctx.fillStyle = col.s2; ctx.strokeStyle = col.muted; ctx.lineWidth = 1.5;
    ctx.font = "600 11px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = col.ink; ctx.fillText("MOTOR " + MOTOR_RPM + " rpm", mp.x, mp.y + (g[0] ? R(g[0]) : 30) + 22);
    arrow(mp.x, mp.y, 14, 1, col.acc);
    ctx.fillStyle = col.ink;
    ctx.fillText("OUTPUT", op.x, op.y + (g[st.outIdx] ? R(g[st.outIdx]) : 30) + 22);
    /* gears */
    lv.pegs.forEach(function (p, i) {
      var n = g[i];
      if (n) {
        var driven = r.w[i] !== null, ang = driven ? r.ph[i].c + r.ph[i].s * theta : 0;
        var isOut = i === st.outIdx, okOut = isOut && won;
        var fill = r.col[i] ? "rgba(214,69,69,.18)" : okOut ? "rgba(31,157,85,.2)" : driven ? col.soft : col.s2;
        var stroke = r.col[i] ? col.bad : okOut ? col.good : st.locked[i] ? col.ink : driven ? col.acc : col.muted;
        drawGear(p.x, p.y, n, ang, fill, stroke, n + "T", driven ? Math.round(Math.abs(r.w[i])) + " rpm" : "");
      } else {
        ctx.strokeStyle = col.muted; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = col.muted; ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, 7); ctx.fill();
      }
      if (focusRing && i === sel) { ctx.strokeStyle = col.acc; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, (n ? R(n) : 16) + 10, 0, 7); ctx.stroke(); }
    });
    if (lv.gold) { ctx.fillStyle = "#c8962c"; ctx.font = "700 13px ui-monospace, monospace"; ctx.textAlign = "left"; ctx.fillText("SECRET LEVEL", 16, 24); }
    /* target badge */
    ctx.textAlign = "left"; ctx.fillStyle = col.ink; ctx.font = "600 14px Inter, sans-serif";
    ctx.fillText("Target: " + lv.target.rpm + " rpm " + (lv.target.dir > 0 ? "clockwise" : "counter-clockwise"), 16, BOARD - 16);
    arrow(op.x + (g[st.outIdx] ? R(g[st.outIdx]) : 20) + 24, op.y - 6, 11, lv.target.dir, col.good);
    if (r.jam) { ctx.fillStyle = col.bad; ctx.textAlign = "right"; ctx.fillText("Jammed: two paths drive the same gear in different directions", W - 16, BOARD - 16); }
    else if (r.coll) { ctx.fillStyle = col.bad; ctx.textAlign = "right"; ctx.fillText("Collision: red gears overlap", W - 16, BOARD - 16); }
    /* tray */
    ctx.fillStyle = col.s2; ctx.fillRect(0, BOARD, W, H - BOARD);
    ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(0, BOARD); ctx.lineTo(W, BOARD); ctx.stroke();
    tray.forEach(function (t, i) {
      var sc = Math.min(1, 36 / R(t.n));
      ctx.save(); ctx.translate(t.x, t.y); ctx.scale(sc, sc);
      ctx.fillStyle = i === pick ? col.soft : col.bg; ctx.strokeStyle = i === pick ? col.acc : col.muted; ctx.lineWidth = 2 / sc;
      ctx.fill(gp(t.n)); ctx.stroke(gp(t.n)); ctx.restore();
      ctx.fillStyle = col.ink; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(t.n + "T", t.x, t.y);
      ctx.font = "500 10px ui-monospace, monospace"; ctx.fillStyle = col.muted; ctx.fillText("key " + (i + 1), t.x + 52, t.y + 34);
    });
    ctx.textBaseline = "alphabetic";
    if (drag) {
      ctx.globalAlpha = 0.75;
      var snap = nearPeg(drag.x, drag.y);
      var p2 = snap >= 0 ? lv.pegs[snap] : drag;
      drawGear(p2.x, p2.y, drag.n, 0, col.soft, col.acc, drag.n + "T");
      ctx.globalAlpha = 1;
    }
  }
  function nearPeg(x, y) {
    var best = -1, bd = 46;
    LV[li].pegs.forEach(function (p, i) { var d = Math.hypot(p.x - x, p.y - y); if (d < bd && !st.locked[i]) { bd = d; best = i; } });
    return best;
  }
  function gearAt(x, y) {
    var lv = LV[li], hit = -1;
    lv.pegs.forEach(function (p, i) { if (st.gears[i] && Math.hypot(p.x - x, p.y - y) < R(st.gears[i]) + 4) hit = i; });
    return hit;
  }
  function place(i, n) { if (st.locked[i] || won) return; st.gears[i] = n; solve(); hudUpd(); }
  function removeAt(i) { if (st.locked[i] || won) return; st.gears[i] = null; solve(); hudUpd(); }
  function hudUpd() {
    var lv = LV[li], o = res.w[st.outIdx];
    api.hud("<span>Level <b>" + (li + 1) + "/" + LV.length + "</b></span><span>" + lv.name + "</span><span>Output <b>" + (o === null ? "not driven" : Math.round(Math.abs(o)) + " rpm " + (o > 0 ? "\u21bb" : "\u21ba")) + "</b></span>");
  }

  /* ---------- input ---------- */
  var down = null;
  api.on(c.cv, "pointerdown", function (ev) {
    var p = c.pt(ev); c.cv.setPointerCapture(ev.pointerId); focusRing = false;
    down = { x: p.x, y: p.y, moved: false };
    if (p.y > BOARD) {
      tray.forEach(function (t, i) { if (Math.hypot(t.x - p.x, t.y - p.y) < 50) { pick = i; drag = { n: t.n, x: p.x, y: p.y, from: -1 }; } });
    } else {
      var gi = gearAt(p.x, p.y);
      if (gi >= 0 && !st.locked[gi] && !won) { drag = { n: st.gears[gi], x: p.x, y: p.y, from: gi }; st.gears[gi] = null; solve(); }
      else down.peg = nearPeg(p.x, p.y);
    }
  });
  api.on(c.cv, "pointermove", function (ev) {
    if (!down) return; var p = c.pt(ev);
    if (Math.hypot(p.x - down.x, p.y - down.y) > 6) down.moved = true;
    if (drag) { drag.x = p.x; drag.y = p.y; }
  });
  api.on(c.cv, "pointerup", function (ev) {
    var p = c.pt(ev);
    if (drag) {
      if (!down.moved && drag.from >= 0) { solve(); hudUpd(); }          /* tap on a gear: remove it */
      else if (!down.moved && drag.from < 0) { /* tap on tray: just select */ }
      else { var k = nearPeg(p.x, p.y); if (k >= 0) place(k, drag.n); else { solve(); hudUpd(); } }
    } else if (down && !down.moved && down.peg >= 0) place(down.peg, SIZES[pick]);
    drag = null; down = null;
  });
  api.on(c.cv, "keydown", function (ev) {
    var n = LV[li].pegs.length, k = ev.key; focusRing = true;
    if (k === "ArrowRight" || k === "ArrowDown") { sel = (sel + 1) % n; ev.preventDefault(); }
    else if (k === "ArrowLeft" || k === "ArrowUp") { sel = (sel - 1 + n) % n; ev.preventDefault(); }
    else if (k >= "1" && k <= "5") { pick = +k - 1; place(sel, SIZES[pick]); }
    else if (k === "Backspace" || k === "Delete" || k === "0") { removeAt(sel); ev.preventDefault(); }
    else if (k === "r" || k === "R") load(li);
  });

  api.info("<p>Drag a gear from the tray onto a peg, or pick a size and tap a peg. Tap a placed gear to remove it. Gears mesh when their teeth just touch.</p>" +
    "<p>Keyboard: click the board, then <kbd>\u2190</kbd><kbd>\u2192</kbd> to choose a peg, <kbd>1</kbd>-<kbd>5</kbd> to place a size, <kbd>Delete</kbd> to remove, <kbd>R</kbd> to reset.</p>" +
    "<p>Speed out = 60 rpm \u00d7 (motor gear teeth / output gear teeth). Each mesh reverses direction.</p>");
  api.controls([
    { label: "Reset level", onClick: function () { load(li); } },
    { label: "Previous", onClick: function () { if (li > 0) load(li - 1, true); } },
    { label: "Next", onClick: function () { if (li < unlocked) load(li + 1, true); else api.say("Solve this level to unlock the next one."); } }
  ]);
  return {
    start: function () {
      colors(); load(li, true);
      api.loop(function (dt) { draw(dt); });
    },
    theme: colors,
    debug: { levels: LV, load: load, place: place, state: function () { return { st: st, res: res, won: won, li: li }; } }
  };
});
