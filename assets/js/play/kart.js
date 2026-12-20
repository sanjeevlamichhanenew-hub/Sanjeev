/* Kart Time Trial: drive FireBall 2.0 for three laps. Engine goes from 100 cc to 150 cc after lap 1, as in the real race. */
PG.register("kart", function (api) {
  "use strict";
  var vw = api.view.clientWidth || 900, vh = api.view.clientHeight || 560, portrait = vh > vw * 1.1;
  var W = portrait ? 560 : 900, H = portrait ? 1000 : 560, LAPS = 3, TW = 62;
  var c = api.canvas(W, H), ctx = c.ctx;
  var KMH = 85 / 300;                       /* px/s to km/h so the 150 cc top speed reads 85 km/h */

  /* ---------- track: closed Catmull-Rom spline ---------- */
  var CP = [[160, 110], [430, 82], [700, 100], [820, 190], [790, 300], [640, 320], [540, 260], [430, 300], [420, 420], [300, 480], [140, 440], [90, 300], [95, 180]];
  var N = 700, pts = [], cum = [0], len = 0;
  (function build() {
    var n = CP.length, raw = [];
    for (var i = 0; i < n; i++) {
      var p0 = CP[(i - 1 + n) % n], p1 = CP[i], p2 = CP[(i + 1) % n], p3 = CP[(i + 2) % n];
      for (var k = 0; k < 60; k++) {
        var t = k / 60, t2 = t * t, t3 = t2 * t;
        raw.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
                  0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
      }
    }
    var rc = [0], L = 0;
    for (var j = 1; j <= raw.length; j++) { var a = raw[j - 1], b = raw[j % raw.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); rc.push(L); }
    len = L; var q = 0;
    for (var s = 0; s < N; s++) {
      var d = s / N * L; while (rc[q + 1] < d) q++;
      var f = (d - rc[q]) / (rc[q + 1] - rc[q]), A = raw[q], B = raw[(q + 1) % raw.length];
      pts.push([A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]);
    }
  })();
  var trackPath = new Path2D(); pts.forEach(function (p, i) { if (i) trackPath.lineTo(p[0], p[1]); else trackPath.moveTo(p[0], p[1]); }); trackPath.closePath();
  function nearest(x, y, hint) {
    var best = hint, bd = Infinity, i, from = hint - 60, to = hint + 60;
    if (hint < 0) { from = 0; to = N - 1; }
    for (i = from; i <= to; i++) { var k = (i + N) % N, d = (pts[k][0] - x) * (pts[k][0] - x) + (pts[k][1] - y) * (pts[k][1] - y); if (d < bd) { bd = d; best = k; } }
    return { i: best, d: Math.sqrt(bd) };
  }

  /* ---------- state ---------- */
  var kart, keys = { up: 0, down: 0, left: 0, right: 0 }, phase, t0, count, lap, lapStart, laps, ghost, rec, recT, bestLap, cps, prevIdx;
  var saved = api.save("ghost");
  bestLap = saved ? saved.t : null; ghost = saved ? saved.g : null;
  function reset() {
    var p = pts[N - 8], q = pts[N - 4];
    kart = { x: p[0], y: p[1], h: Math.atan2(q[1] - p[1], q[0] - p[0]), f: 0, l: 0, idx: N - 8, off: false };
    phase = "count"; count = 3; t0 = 0; lap = 1; laps = []; rec = []; recT = 0; cps = 0; prevIdx = kart.idx;
    api.clearOverlay();
  }
  function cc() { return lap >= 2 ? 150 : 100; }

  /* ---------- update ---------- */
  function update(dt) {
    var k = kart, top = cc() === 150 ? 300 : 245, acc = cc() === 150 ? 330 : 260;
    var n = nearest(k.x, k.y, k.idx); k.idx = n.i; k.off = n.d > TW / 2;
    if (k.off) top *= 0.45;
    var steer = (keys.right - keys.left), thr = keys.up, brk = keys.down;
    if (phase !== "race") { thr = 0; brk = 1; }
    k.f += thr * acc * dt;
    if (brk) k.f -= (k.f > 0 ? 520 : 160) * dt;
    if (!thr && !brk) k.f -= k.f * 0.9 * dt;
    k.f -= k.f * (k.off ? 2.2 : 0.25) * dt * (thr ? 1 : 0.6);
    k.f = Math.max(-70, Math.min(top, k.f));
    if (phase !== "race" && k.f < 0) k.f = 0;
    var turn = 2.9 * Math.max(-1, Math.min(1, k.f / 110));
    k.h += steer * turn * dt;
    /* slide: a share of the lateral velocity survives each frame */
    k.l += -steer * Math.abs(k.f) * 0.12 * dt * (Math.abs(k.f) > 200 ? 1 : 0.3);
    k.l *= Math.exp(-(k.off ? 5 : 8) * dt);
    var cs = Math.cos(k.h), sn = Math.sin(k.h);
    k.x += (cs * k.f - sn * k.l) * dt; k.y += (sn * k.f + cs * k.l) * dt;
    if (k.x < 10 || k.x > W - 10 || k.y < 10 || k.y > H - 10) { k.x = Math.max(10, Math.min(W - 10, k.x)); k.y = Math.max(10, Math.min(H - 10, k.y)); k.f *= -0.3; }
    if (phase !== "race") return;
    /* lap logic: checkpoints at 25/50/75 % then cross the line at index 0 */
    var frac = k.idx / N, pf = prevIdx / N;
    if (cps < 3 && frac > (cps + 1) * 0.25 && frac < (cps + 1) * 0.25 + 0.1) cps++;
    if (cps === 3 && pf > 0.9 && frac < 0.1) lapDone();
    prevIdx = k.idx;
    recT += dt; if (recT >= 0.05) { recT = 0; rec.push([Math.round(k.x), Math.round(k.y), +k.h.toFixed(2)]); }
  }
  function now() { return performance.now() / 1000; }
  function lapDone() {
    var t = now() - lapStart; laps.push(t); cps = 0;
    var rec2 = rec; rec = []; lapStart = now();
    if (bestLap === null || t < bestLap) { bestLap = t; ghost = rec2; api.save("ghost", { t: t, g: rec2 }); api.best.set(t, "Lap " + t.toFixed(2) + " s", "min"); api.say("New best lap: " + t.toFixed(2) + " s"); }
    if (lap === 1) api.say("Lap 1 done. Engine swapped to 150 cc, like on day two of the real race.");
    if (lap >= LAPS) return finish();
    lap++;
  }
  function finish() {
    phase = "done";
    var total = laps.reduce(function (a, b) { return a + b; }, 0), bl = Math.min.apply(null, laps);
    api.overlay("<h3>Race complete</h3><p class='big'>" + total.toFixed(2) + " s</p><p>Laps: " + laps.map(function (x) { return x.toFixed(2); }).join(" \u00b7 ") + "</p><p>Best lap ever: <b>" + bestLap.toFixed(2) + " s</b></p>" +
      "<p>The real FireBall 2.0 reached 85 km/h and won the Mechtrix 2080 race.</p>",
      [{ label: "Race again", primary: true, onClick: begin }, { label: "Read about the go-kart", href: "projects/go-kart.html" }]);
  }

  /* ---------- draw ---------- */
  var dark = false;
  function drawKart(x, y, h, alpha, body) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(h); ctx.globalAlpha = alpha;
    ctx.fillStyle = "#1b1f23";
    [[-9, -8], [5, -8], [-9, 6], [5, 6]].forEach(function (w) { ctx.fillRect(w[0], w[1], 6, 3); });
    ctx.fillStyle = body; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-11, -6, 22, 12, 4) : ctx.rect(-11, -6, 22, 12); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillRect(6, -5, 3, 10);
    ctx.fillStyle = "#0b2545"; ctx.beginPath(); ctx.arc(-1, 0, 4, 0, 7); ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function draw() {
    dark = document.documentElement.getAttribute("data-theme") === "dark";
    c.begin(dark ? "#1a2620" : "#dce8d3");
    ctx.save(); if (portrait) { ctx.translate(W, 0); ctx.rotate(Math.PI / 2); }
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.strokeStyle = dark ? "#2a3a30" : "#c8d9bd"; ctx.lineWidth = TW + 26; ctx.stroke(trackPath);
    ctx.strokeStyle = "#e8e8e8"; ctx.lineWidth = TW + 6; ctx.stroke(trackPath);
    ctx.strokeStyle = dark ? "#2e343b" : "#4a5058"; ctx.lineWidth = TW; ctx.stroke(trackPath);
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2; ctx.setLineDash([12, 14]); ctx.stroke(trackPath); ctx.setLineDash([]);
    /* finish line */
    var a = pts[0], b = pts[3], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(ang + Math.PI / 2);
    for (var r = 0; r < 2; r++) for (var q = -4; q < 4; q++) { ctx.fillStyle = (q + r) % 2 ? "#111" : "#fff"; ctx.fillRect(q * TW / 8, r * 6 - 6, TW / 8, 6); }
    ctx.restore();
    /* ghost */
    if (ghost && phase === "race") { var gi = Math.min(ghost.length - 1, Math.floor((now() - lapStart) / 0.05)); var g = ghost[gi]; if (g) drawKart(g[0], g[1], g[2], 0.35, "#8a93a0"); }
    drawKart(kart.x, kart.y, kart.h, 1, "#0a66c2");
    ctx.restore();
    var kx = portrait ? W - kart.y : kart.x, ky = portrait ? kart.x : kart.y, U = ui();
    /* countdown */
    if (phase === "count" && t0 !== Infinity) {
      var left = Math.ceil(3 - (now() - t0));
      if (left <= 0) { phase = "race"; lapStart = now(); prevIdx = kart.idx; }
      ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath(); ctx.arc(W / 2, H / 2, 56 * U, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "700 " + Math.round(54 * U) + "px 'Space Grotesk', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(left > 0 ? left : "GO", W / 2, H / 2 + 2); ctx.textBaseline = "alphabetic";
    }
    if (kart.off && phase === "race") { ctx.fillStyle = "#d64545"; ctx.font = "600 " + Math.round(14 * U) + "px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("Off track: slow!", kx, ky - 18 * U); }
  }
  function ui() { var r = c.cv.getBoundingClientRect(); return 1 / Math.min(1, (r.width || W) / W);
  }
  function hud() {
    var t = phase === "race" ? now() - lapStart : 0;
    api.hud("<span>Lap <b>" + Math.min(lap, LAPS) + "/" + LAPS + "</b></span><span>Time <b>" + t.toFixed(2) + "</b></span><span>Best <b>" + (bestLap ? bestLap.toFixed(2) : "--") + "</b></span><span><b>" + Math.max(0, Math.round(kart.f * KMH)) + "</b> km/h</span><span>Engine <b>" + cc() + " cc</b></span>");
  }

  /* ---------- input ---------- */
  var map = { ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down", ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right", " ": "down" };
  api.on(window, "keydown", function (e) { var k = map[e.key]; if (k) { keys[k] = 1; e.preventDefault(); } });
  api.on(window, "keyup", function (e) { var k = map[e.key]; if (k) { keys[k] = 0; e.preventDefault(); } });
  if (api.isTouch) {
    var pads = document.createElement("div"); pads.className = "pads";
    pads.innerHTML = '<div><button class="pad" data-k="left" aria-label="Steer left">\u2190</button><button class="pad" data-k="right" aria-label="Steer right">\u2192</button></div>' +
      '<div><button class="pad" data-k="down" aria-label="Brake">B</button><button class="pad" data-k="up" aria-label="Accelerate">\u2191</button></div>';
    api.view.appendChild(pads);
    Array.prototype.forEach.call(pads.querySelectorAll(".pad"), function (b) {
      var k = b.getAttribute("data-k");
      var on = function (e) { e.preventDefault(); keys[k] = 1; b.classList.add("on"); }, off = function (e) { e.preventDefault(); keys[k] = 0; b.classList.remove("on"); };
      api.on(b, "pointerdown", on); api.on(b, "pointerup", off); api.on(b, "pointercancel", off); api.on(b, "pointerleave", off);
    });
  }
  function begin() { reset(); t0 = now(); c.cv.focus({ preventScroll: true }); }

  api.info("<p>Drive with <kbd>\u2191</kbd><kbd>\u2193</kbd><kbd>\u2190</kbd><kbd>\u2192</kbd> or <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>. On a phone, use the buttons on screen.</p><p>Three laps. Lap 1 runs the 100 cc engine, then you get the 150 cc upgrade. Stay on the asphalt: grass slows you down. The grey kart is your best lap.</p>");
  api.controls([{ label: "Restart race", primary: true, onClick: begin }]);
  return {
    start: function () {
      reset();
      api.overlay("<h3>Kart Time Trial</h3><p>Three laps around the circuit. Beat your best lap and race your own ghost.</p>" + (bestLap ? "<p>Best lap: <b>" + bestLap.toFixed(2) + " s</b></p>" : ""),
        [{ label: "Start race", primary: true, onClick: begin }]);
      t0 = Infinity;
      api.loop(function (dt) { if (t0 !== Infinity) update(dt); draw(); hud(); });
    },
    debug: { keys: keys, state: function () { return { kart: kart, phase: phase, lap: lap, cps: cps }; }, pts: pts, nearest: nearest }
  };
});
