/* Fin Gate Balance: hang counterweights so the lever balances and the motor only has to fight friction. */
PG.register("balance", function (api) {
  "use strict";
  var W = 900, H = 560, PX = 450, PY = 200, GROUND = 450, U = 58, HOOKS = 6, STACK = 3, KINDS = [1, 2, 5];
  var c = api.canvas(W, H), ctx = c.ctx;
  var LEVELS = [
    { name: "One fin", loads: [{ x: 2, m: 6, t: "fin" }] },
    { name: "Short arm", loads: [{ x: 3, m: 9, t: "fin" }], hooks: 4, note: "The pillar is narrow here: only four hooks." },
    { name: "Fin and lock", loads: [{ x: 4, m: 8, t: "fin" }, { x: 6, m: 2, t: "lock" }], inv: { 1: 4, 2: 4, 5: 1 }, note: "The store has one 5 kg weight left." },
    { name: "Two fins", loads: [{ x: 3, m: 5, t: "fin" }, { x: 5, m: 5, t: "fin" }], stack: 1, note: "Thin hooks: one weight each." },
    { name: "Fin, bracket, lock", loads: [{ x: 2, m: 7, t: "fin" }, { x: 4, m: 3, t: "bracket" }, { x: 6, m: 2, t: "lock" }], hooks: 5, inv: { 1: 3, 2: 2, 5: 2 }, note: "Five hooks and a short supply of weights." },
    { name: "Full wing", loads: [{ x: 2, m: 4, t: "fin" }, { x: 3, m: 4, t: "fin" }, { x: 4, m: 4, t: "fin" }, { x: 5, m: 4, t: "fin" }, { x: 6, m: 1, t: "lock" }], stack: 2, inv: { 1: 3, 2: 3, 5: 3 }, note: "Four fins and a lock. Two weights per hook, limited stock." }
  ];
  var li = 0, lv, hooks, pick = 2, cur = 3, kbd = false, theta = 0, omega = 0, phase = "play", open = 0, drag = null, col = {}, best = 0;

  function colors() { col = { bg: api.color("surface"), ink: api.color("ink"), muted: api.color("muted"), line: api.color("line"), acc: api.color("accent"), s2: api.color("surface-2") }; }
  function target() { return lv.loads.reduce(function (s, l) { return s + l.m * l.x; }, 0); }
  function counter() { var s = 0; hooks.forEach(function (h, i) { h.forEach(function (m) { s += m * (i + 1); }); }); return s; }
  function mass() { var s = 0; hooks.forEach(function (h) { h.forEach(function (m) { s += m; }); }); return s; }
  function net() { return target() - counter(); } /* positive: fin side heavier */
  function NH() { return lv.hooks || HOOKS; }
  function SK() { return lv.stack || STACK; }
  function used(m) { var n = 0; hooks.forEach(function (h) { h.forEach(function (x) { if (x === m) n++; }); }); return n; }
  function stock(m) { return lv.inv ? lv.inv[m] - used(m) : Infinity; }
  function nm(t) { return Math.abs(t) * 0.1 * 9.81; }
  /* lightest set of weights that balances exactly, within this level's limits (for the star rating) */
  function optimal(T) {
    var S = SK(), inv = lv.inv || { 1: 99, 2: 99, 5: 99 }, stacks = [[]];
    (function grow(cur, from) { if (cur.length === S) return; for (var k = from; k < 3; k++) { var n = cur.concat([KINDS[k]]); stacks.push(n); grow(n, k); } })([], 0);
    var dp = { "0|0|0|0": 0 };
    for (var h = 1; h <= NH(); h++) {
      var nd = {};
      Object.keys(dp).forEach(function (key) {
        var p = key.split("|").map(Number);
        stacks.forEach(function (st) {
          var t = p[0], a = p[1], b = p[2], d = p[3], m = 0;
          st.forEach(function (w) { t += w * h; m += w; if (w === 1) a++; else if (w === 2) b++; else d++; });
          if (t > T || a > inv[1] || b > inv[2] || d > inv[5]) return;
          var k = t + "|" + a + "|" + b + "|" + d, v = dp[key] + m;
          if (nd[k] == null || v < nd[k]) nd[k] = v;
        });
      });
      dp = nd;
    }
    var best = null;
    Object.keys(dp).forEach(function (k) { if (+k.split("|")[0] === T && (best == null || dp[k] < best)) best = dp[k]; });
    return best;
  }
  function load(i, intro) {
    li = i; lv = LEVELS[i]; hooks = []; for (var h = 0; h < NH(); h++) hooks.push([]); cur = Math.min(cur, NH() - 1);
    phase = "play"; open = 0; theta = 0.3; omega = 0; best = optimal(target());
    api.clearOverlay();
    if (intro) api.overlay("<h3>Level " + (i + 1) + ": " + lv.name + "</h3><p>The fin side pulls the lever down. Hang counterweights on the left until the motor torque reads <b>0</b>. Then the arm turns freely and the motor only has to fight friction, as in the real gate.</p>" + (lv.note ? "<p><b>" + lv.note + "</b></p>" : ""),
      [{ label: "Start", primary: true, onClick: function () { c.cv.focus({ preventScroll: true }); } }]);
  }
  function hang(h, m) {
    if (phase !== "play") return false;
    if (h >= NH()) return false;
    if (hooks[h].length >= SK()) { api.say(SK() === 1 ? "One weight per hook on this level." : "That hook is full."); return false; }
    if (stock(m) <= 0) { api.say("No " + m + " kg weights left."); return false; }
    hooks[h].push(m); check(); return true;
  }
  function unhang(h) { if (phase !== "play" || !hooks[h].length) return; hooks[h].pop(); }
  function check() { if (net() === 0) { phase = "opening"; open = 0; } }
  function done() {
    phase = "done";
    var m = mass(), stars = m <= best ? 3 : m <= best + 2 ? 2 : 1;
    var prev = api.save("m" + li); if (prev == null || m < prev) api.save("m" + li, m);
    var un = api.save("unlocked") || 0; if (li + 1 > un) api.save("unlocked", li + 1);
    api.best.set(li + 1, "Level " + (li + 1) + "/" + LEVELS.length, "max");
    var last = li === LEVELS.length - 1;
    api.overlay("<h3>Balanced</h3><p class='big'>" + "\u2605\u2605\u2605".slice(0, stars) + "<span style='opacity:.25'>" + "\u2605\u2605\u2605".slice(stars) + "</span></p>" +
      "<p>You used <b>" + m + " kg</b> of counterweight. The lightest solution uses <b>" + best + " kg</b>" + (stars < 3 ? ": weights further from the hinge do more work." : ".") + "</p>" +
      (last ? "<p>The real fin gate mirrors its wings so the weights cancel. The motor only overcomes friction.</p>" : ""),
      last ? [{ label: "Play again", primary: true, onClick: function () { load(0, true); } }, { label: "See the fin gate", href: "projects/fin-gate.html" }]
           : [{ label: "Next level", primary: true, onClick: function () { load(li + 1, true); } }, { label: "Try lighter", onClick: function () { load(li, false); } }]);
  }

  /* ---------- geometry ---------- */
  function armPt(d, th) { return { x: PX + d * U * Math.cos(th), y: PY + d * U * Math.sin(th) }; }
  function hookPt(h) { return armPt(-(h + 1), angle()); }
  /* once balanced the arm swings freely: it turns with almost no effort */
  function angle() { return theta + Math.sin(open * Math.PI) * 0.35; }
  var TRAY = KINDS.map(function (m, i) { return { m: m, x: 120 + i * 92, y: 490 }; });

  /* ---------- drawing ---------- */
  function weight(x, y, m, hi, ghost) {
    var w = 32 + m * 5, h = 22 + m * 3;
    ctx.globalAlpha = ghost ? 0.5 : 1;
    ctx.fillStyle = hi ? col.acc : col.ink; ctx.beginPath();
    ctx.moveTo(x - w / 2 + 5, y); ctx.lineTo(x + w / 2 - 5, y); ctx.lineTo(x + w / 2, y + h); ctx.lineTo(x - w / 2, y + h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col.bg; ctx.font = "700 12px 'Space Grotesk', sans-serif"; ctx.textAlign = "center"; ctx.fillText(m + " kg", x, y + h / 2 + 5);
    ctx.globalAlpha = 1;
    return h;
  }
  function loadShape(l, p, th) {
    /* fins are bolted to the arm, so they turn with it */
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(th);
    ctx.fillStyle = col.s2; ctx.strokeStyle = col.ink; ctx.lineWidth = 2;
    var lab;
    if (l.t === "fin") {
      var fh = 30 + l.m * 7; ctx.fillRect(-17, 4, 34, fh); ctx.strokeRect(-17, 4, 34, fh);
      ctx.strokeStyle = col.line; ctx.lineWidth = 1;
      for (var y = 14; y < fh; y += 10) { ctx.beginPath(); ctx.moveTo(-13, y); ctx.lineTo(13, y); ctx.stroke(); }
      lab = [[l.m + " kg", 22 + fh]];
    } else {
      var bw = l.t === "lock" ? 26 : 34; ctx.fillRect(-bw / 2, 4, bw, 22); ctx.strokeRect(-bw / 2, 4, bw, 22);
      lab = [[l.t, 42], [l.m + " kg", 56]];
    }
    ctx.restore();
    if (phase === "play") { ctx.fillStyle = col.ink; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "center"; lab.forEach(function (t) { ctx.fillText(t[0], p.x, p.y + t[1]); }); }
  }
  function draw() {
    c.begin(col.bg);
    var th = angle(), t = net();
    /* pillar and ground */
    ctx.fillStyle = col.s2; ctx.strokeStyle = col.ink; ctx.lineWidth = 2;
    ctx.fillRect(PX - 22, PY, 44, GROUND - PY); ctx.strokeRect(PX - 22, PY, 44, GROUND - PY);
    ctx.beginPath(); ctx.moveTo(40, GROUND); ctx.lineTo(W - 40, GROUND); ctx.stroke();
    /* arm */
    var a = armPt(-NH() - 0.4, th), b = armPt(HOOKS + 0.4, th);
    ctx.strokeStyle = col.ink; ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = col.bg; ctx.lineWidth = 2;
    for (var k = -NH(); k <= HOOKS; k++) { if (!k) continue; var q = armPt(k, th); ctx.beginPath(); ctx.arc(q.x, q.y, 2.2, 0, 7); ctx.stroke(); }
    /* fin side loads */
    lv.loads.forEach(function (l) { loadShape(l, armPt(l.x, th), th); });
    /* hooks + weights */
    for (var h = 0; h < NH(); h++) {
      var hp = hookPt(h), y = hp.y + 8;
      ctx.strokeStyle = col.muted; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(hp.x, hp.y); ctx.lineTo(hp.x, y + 6); ctx.stroke();
      ctx.beginPath(); ctx.arc(hp.x, y + 9, 4, 0, Math.PI); ctx.stroke();
      y += 14;
      hooks[h].forEach(function (m) { var hh = weight(hp.x, y, m, false); y += hh + 3; });
      if (kbd && cur === h && phase === "play") { ctx.strokeStyle = col.acc; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.strokeRect(hp.x - 26, hp.y - 14, 52, Math.max(60, y - hp.y + 8)); ctx.setLineDash([]); }
      ctx.fillStyle = col.muted; ctx.font = "500 10px ui-monospace, monospace"; ctx.textAlign = "center";
      if (phase === "play") ctx.fillText((h + 1) * 10 + " cm", hp.x, hp.y - 12);
    }
    /* hinge */
    ctx.fillStyle = col.bg; ctx.strokeStyle = col.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(PX, PY, 12, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col.ink; ctx.beginPath(); ctx.arc(PX, PY, 4, 0, 7); ctx.fill();
    /* tray */
    ctx.fillStyle = col.muted; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("Counterweights: pick one, then a hook", 60, 478);
    TRAY.forEach(function (tw) {
      var left = stock(tw.m); weight(tw.x, tw.y, tw.m, pick === tw.m && left > 0, left <= 0);
      if (lv.inv) { ctx.fillStyle = col.muted; ctx.font = "500 11px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.fillText(left + " left", tw.x, tw.y + 58); }
    });
    if (drag && drag.moved) weight(drag.x, drag.y - 12, drag.m, true, true);
    /* readout */
    var rx = 640, ry = 24;
    ctx.fillStyle = col.s2; ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.fillRect(rx, ry, 220, 104); ctx.strokeRect(rx, ry, 220, 104);
    ctx.fillStyle = col.muted; ctx.font = "500 11px ui-monospace, monospace"; ctx.textAlign = "left"; ctx.fillText("MOTOR TORQUE NEEDED", rx + 14, ry + 22);
    var ok = t === 0;
    ctx.fillStyle = ok ? "#1f9d55" : t > 0 ? col.ink : "#d64545"; ctx.font = "700 30px 'Space Grotesk', sans-serif"; ctx.fillText(nm(t).toFixed(1) + " N\u00b7m", rx + 14, ry + 58);
    ctx.fillStyle = col.muted; ctx.font = "500 12px Inter, sans-serif";
    ctx.fillText(ok ? "Balanced: only friction is left." : t > 0 ? "Fin side heavier: add weight." : "Counterweight too heavy.", rx + 14, ry + 82);
    ctx.fillText("Counterweight: " + mass() + " kg", rx + 14, ry + 98);
    if (phase !== "play") {
      ctx.save(); ctx.translate(PX, PY); ctx.rotate(-open * Math.PI * 4); ctx.strokeStyle = "#1f9d55"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, 4.5); ctx.stroke(); ctx.restore();
    }
  }
  function hud() {
    api.hud("<span>Level <b>" + (li + 1) + "/" + LEVELS.length + "</b></span><span>" + lv.name + "</span><span>Fin torque <b>" + nm(target()).toFixed(1) + " N\u00b7m</b></span>");
  }
  function update(dt) {
    var t = net(), goal = phase === "play" ? Math.max(-0.22, Math.min(0.22, t * 0.015)) : 0;
    omega += ((goal - theta) * 40 - omega * 7) * dt; theta += omega * dt;
    if (api.reduceMotion) { theta = goal; omega = 0; }
    if (phase === "opening") { open = Math.min(1, open + dt / 1.8); if (open >= 1) { open = 0; done(); } }
  }

  /* ---------- input ---------- */
  function nearestHook(p) {
    var bi = -1, bd = 46;
    for (var h = 0; h < NH(); h++) { var hp = hookPt(h), d = Math.hypot(p.x - hp.x, (p.y - hp.y) * 0.6); if (d < bd) { bd = d; bi = h; } }
    return bi;
  }
  function trayAt(p) { for (var i = 0; i < TRAY.length; i++) if (Math.abs(p.x - TRAY[i].x) < 40 && p.y > TRAY[i].y - 8 && p.y < TRAY[i].y + 48) return TRAY[i].m; return 0; }
  function stackAt(p) { /* click on a hung weight removes the bottom one of that hook */
    for (var h = 0; h < NH(); h++) { var hp = hookPt(h); if (hooks[h].length && Math.abs(p.x - hp.x) < 30 && p.y > hp.y + 16 && p.y < hp.y + 22 + hooks[h].length * 46) return h; }
    return -1;
  }
  api.on(c.cv, "pointerdown", function (e) {
    if (phase !== "play") return; e.preventDefault(); kbd = false;
    var p = c.pt(e), m = trayAt(p);
    if (m) { pick = m; drag = { m: m, x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false }; c.cv.setPointerCapture(e.pointerId); return; }
    var s = stackAt(p); if (s >= 0) { unhang(s); return; }
    var h = nearestHook(p); if (h >= 0) hang(h, pick);
  });
  api.on(c.cv, "pointermove", function (e) { if (!drag) return; var p = c.pt(e); drag.x = p.x; drag.y = p.y; if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 8) drag.moved = true; });
  api.on(c.cv, "pointerup", function (e) {
    if (!drag) return; var p = c.pt(e);
    if (drag.moved) { var h = nearestHook(p); if (h >= 0) hang(h, drag.m); }
    drag = null;
  });
  api.on(c.cv, "keydown", function (e) {
    var k = e.key, used = true;
    if (phase !== "play") return;
    if (k === "1" || k === "2" || k === "5") pick = +k;
    else if (k === "ArrowLeft") { kbd = true; cur = Math.min(NH() - 1, cur + 1); }
    else if (k === "ArrowRight") { kbd = true; cur = Math.max(0, cur - 1); }
    else if (k === "Enter" || k === " " || k === "ArrowDown") { kbd = true; hang(cur, pick); }
    else if (k === "Backspace" || k === "Delete" || k === "ArrowUp") { kbd = true; unhang(cur); }
    else used = false;
    if (used) e.preventDefault();
  });

  api.info("<p>Pick a counterweight (1, 2 or 5 kg) and tap a hook to hang it. Drag works too. Tap a hanging weight to take it off. Each hook holds three unless the level says otherwise.</p>" +
    "<p>Torque is weight times distance from the hinge. When the counterweight torque matches the fin side, the motor torque reads zero and the arm swings freely. Use as little weight as you can for three stars.</p>" +
    "<p>Keyboard: <kbd>1</kbd> <kbd>2</kbd> <kbd>5</kbd> pick a weight, <kbd>\u2190</kbd> <kbd>\u2192</kbd> choose a hook, <kbd>Enter</kbd> hang, <kbd>Backspace</kbd> remove.</p>");
  api.controls([
    { label: "Clear hooks", onClick: function () { if (phase === "play") hooks.forEach(function (h) { h.length = 0; }); } },
    { label: "Levels", onClick: function () {
      var un = api.save("unlocked") || 0, b = [];
      LEVELS.forEach(function (L, i) { if (i <= un) b.push({ label: (i + 1) + ". " + L.name, primary: i === li, onClick: function () { load(i, false); } }); });
      api.overlay("<h3>Levels</h3><p>Finish a level to unlock the next.</p>", b);
    } }
  ]);
  return {
    start: function () { colors(); var un = api.save("unlocked") || 0; load(Math.min(un, LEVELS.length - 1), true); api.loop(function (dt) { update(dt); draw(); hud(); }); },
    theme: colors,
    debug: { levels: LEVELS, load: function (i) { load(i, false); }, hang: hang, hookPt: hookPt, optimal: optimal, state: function () { return { li: li, phase: phase, net: net(), mass: mass(), best: best, hooks: hooks }; } }
  };
});
