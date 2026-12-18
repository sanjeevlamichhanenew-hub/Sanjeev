/* Crane Stack: a gantry crane swings a container on its cable. Tap to drop it onto the tower.
   Perfect drops snap into place and build a combo. If the weight of the tower drifts past an edge, it falls.
   Just for fun: no engineering needed. */
PG.register("crane", function (api) {
  "use strict";
  var vw = api.view.clientWidth || 600, vh = api.view.clientHeight || 640;
  var H = 660, W = Math.round(Math.max(420, Math.min(900, H * (vw - 20) / Math.max(240, vh - 20))));
  var c = api.canvas(W, H), ctx = c.ctx;
  var BW = 112, BH = 40, BASEW = BW + 44, GROUND = H - 56, RAIL = 62, CABLE = 128, G = 1700, PERF = 13, LIVES = 3;
  var COLS = ["#ff6b4a", "#ffb02e", "#2fb4ff", "#3ccf7a", "#a374ff", "#ff5fa8", "#18c7b8"];
  var MODES = [
    { key: "calm", name: "Calm", amp: 0.3, speed: 1.2, wind: 0, perf: 14, stars: [5, 15, 30], note: "Gentle swing. Learn the timing." },
    { key: "windy", name: "Windy", amp: 0.33, speed: 1.4, wind: 70, perf: 10, stars: [5, 12, 22], note: "Wind pushes the swing and the falling box." },
    { key: "storm", name: "Storm", amp: 0.36, speed: 1.65, wind: 125, perf: 7, stars: [4, 10, 18], note: "Faster crane, strong gusts and rain." }
  ];
  var T = api.track({ seq: true, tiers: MODES.map(function (m) { return { name: m.name, need: 1, note: m.note, levels: [{ key: m.key, name: m.name + " skies" }] }; }) });
  var li = T.resume(), M = MODES[li];

  /* ---------- sprites: one pre-drawn container per colour ---------- */
  var spr = [];
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var m = function (v) { return Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); };
    return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")";
  }
  function sprites() {
    var s = c.scale(); spr = [];
    COLS.forEach(function (col) {
      var cv = document.createElement("canvas"); cv.width = Math.ceil(BW * s); cv.height = Math.ceil(BH * s);
      var x = cv.getContext("2d"); x.setTransform(s, 0, 0, s, 0, 0);
      x.fillStyle = col; x.beginPath(); x.rect(0, 0, BW, BH); x.fill();
      x.fillStyle = shade(col, 0.28); x.fillRect(0, 0, BW, 5);
      x.fillStyle = shade(col, -0.28); x.fillRect(0, BH - 5, BW, 5);
      x.strokeStyle = shade(col, -0.22); x.lineWidth = 1.6;
      for (var i = 10; i < BW - 6; i += 8) { x.beginPath(); x.moveTo(i, 7); x.lineTo(i, BH - 7); x.stroke(); }
      x.fillStyle = shade(col, -0.4); x.fillRect(0, 0, 4, BH); x.fillRect(BW - 4, 0, 4, BH);
      x.fillStyle = "rgba(255,255,255,.85)"; x.fillRect(BW - 26, 12, 3, BH - 24); x.fillRect(BW - 18, 12, 3, BH - 24);
      spr.push(cv);
    });
  }
  c.onfit = function () { sprites(); };
  sprites();

  /* ---------- background: skyline and clouds, made once ---------- */
  var sky = [], clouds = [], rain = [], starsBg = [];
  (function bg() {
    var x = -20, r = 7;
    function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647; }
    while (x < W + 20) { var w = 30 + rnd() * 50, h = 40 + rnd() * 110; sky.push([x, w, h, rnd() < 0.5]); x += w + 4; }
    for (var i = 0; i < 14; i++) clouds.push([rnd() * W, 160 + i * 230 + rnd() * 120, 40 + rnd() * 50]);
    for (i = 0; i < 70; i++) rain.push([rnd() * W, rnd() * H]);
    for (i = 0; i < 60; i++) starsBg.push([rnd() * W, rnd() * H, rnd()]);
  })();
  var SKY = [[0, "#5ec8ff", "#d4f1ff"], [900, "#73a8ff", "#ffd9b0"], [1800, "#ff8a65", "#ffd36e"], [2800, "#5a3e9e", "#e07ad6"], [3800, "#0d1440", "#3a3f8f"]];
  function mix(a, b, t) {
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var ch = function (sh) { return Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t); };
    return "rgb(" + ch(16) + "," + ch(8) + "," + ch(0) + ")";
  }
  function skyAt(h) {
    var i = 1; while (i < SKY.length - 1 && h > SKY[i][0]) i++;
    var a = SKY[i - 1], b = SKY[i], t = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0])));
    return [mix(a[1], b[1], t), mix(a[2], b[2], t)];
  }

  /* ---------- state ---------- */
  var tPh2 = 0, st, stack, box, fall, debris, floats, lives, combo, bestCombo, perfects, camY, tPh, th, om, tx, txv, wind, windT, gustDir, flash, tip, tipT, wob, danger, shownTips, lastDrop, overAt, colI;
  shownTips = api.save("tips") || {};
  function newRound() {
    M = MODES[li]; PERF = M.perf || 7;
    stack = [{ x: W / 2, w: BASEW, col: -1 }];
    debris = []; floats = []; lives = LIVES; combo = 0; bestCombo = 0; perfects = 0; camY = 0; tPh = 0; th = 0; om = 0;
    tx = W / 2; txv = 0; wind = 0; windT = 0; gustDir = 1; flash = 0; tip = ""; tipT = 0; wob = 0; danger = 0; overAt = 0; colI = (Math.random() * COLS.length) | 0;
    fall = null; spawn(true); st = "hang";
    api.clearOverlay(); hud();
    if (!api.save("played")) say("Tap to drop", 99);
  }
  function spawn(first) { box = { col: colI++ % COLS.length, drop: first ? 0 : 1 }; th = 0; om = first ? 0 : (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.3); }
  function floors() { return stack.length - 1; }
  function topY() { return stack.length * BH; }
  function say(t, dur) { tip = t; tipT = dur || 2.6; }
  function tipOnce(k, t) { if (shownTips[k]) return; shownTips[k] = 1; api.save("tips", shownTips); say(t, 3); }

  /* ---------- statics: every part of the tower above a box must have its centre of mass over that box ---------- */
  function check() {
    var n = stack.length, worst = 0, fails = -1, sx = 0;
    for (var k = n - 1; k >= 1; k--) {
      sx += stack[k].x;
      var com = sx / (n - k), sup = stack[k - 1], r = Math.abs(com - sup.x) / (sup.w / 2);
      if (r > worst) worst = r;
      if (r > 1 && fails < 0) fails = k;
    }
    danger = worst;
    return fails;
  }

  /* ---------- the drop ---------- */
  function hookPos() { return { x: tx + CABLE * Math.sin(th), y: RAIL + CABLE * Math.cos(th) }; }
  function release() {
    var h = hookPos(), sy0 = h.y + 8 + BH / 2;
    return { x: h.x, wy: GROUND - sy0 + camY, vx: (txv + CABLE * om * Math.cos(th)) * 0.45, vy: 0 };
  }
  /* where the box would land if dropped now (same steps as the real fall) */
  function predict() {
    var f = release(), dt = 1 / 60, ty = topY();
    for (var i = 0; i < 120 && f.wy - BH / 2 > ty; i++) { f.vy -= G * dt; f.wy += f.vy * dt; f.x += (f.vx + wind * 0.5) * dt; f.vx *= 1 - 1.5 * dt; }
    return f.x;
  }
  function drop() {
    if (st !== "hang" || box.drop > 0) return;
    fall = release(); fall.col = box.col;
    st = "fall"; api.sfx("tap");
    if (!api.save("played")) { api.save("played", 1); tip = ""; }
  }
  function land(x) {
    var top = stack[stack.length - 1], d = x - top.x, half = top.w / 2;
    PERF = M.perf || 7;
    if (Math.abs(d) <= PERF) {
      x = top.x; combo++; perfects++; bestCombo = Math.max(bestCombo, combo);
      api.sfx("combo", combo); api.buzz(12);
      if (combo === 3) api.callout("Great!", "great"); else if (combo === 5) api.callout("Perfect streak!", "perfect"); else if (combo >= 8 && combo % 4 === 0) api.callout("Unstoppable!", "epic");
      if (combo % 5 === 0 && lives < LIVES) { lives++; floats.push({ x: W / 2, wy: topY() + 110, t: 0, txt: "+1 life", col: "#ff8fa3", big: true, scr: true }); api.sfx("unlock"); }
      floats.push({ x: x, wy: topY() + BH + 6, t: 0, txt: combo > 1 ? "Perfect \u00d7" + combo : "Perfect!", col: "#fff36b", big: combo >= 3 });
      burstAt(x, topY() + BH, { n: 18 + combo * 4, colors: ["#fff36b", "#ffffff", COLS[fall.col]], speed: 240 });
    } else if (Math.abs(d) <= half) {
      combo = 0; api.sfx("place");
      floats.push({ x: x, wy: topY() + BH + 6, t: 0, txt: Math.abs(d) <= BW * 0.22 ? "Great" : "Good", col: "#ffffff", big: false });
      burstAt(x, topY(), { n: 10, colors: ["#e9e2d3", "#cfc6b4"], speed: 140, dots: true });
    } else {
      /* off the edge: it tips and falls */
      combo = 0; lives--; api.sfx("bad"); api.buzz(50); api.shake();
      debris.push({ x: x, wy: topY() + BH / 2, vx: (d > 0 ? 1 : -1) * 120, vy: 60, rot: 0, vr: (d > 0 ? 1 : -1) * 4, col: fall.col });
      if (Math.abs(d) < half + BW / 2) tipOnce("edge", "Drop when the box is right above the tower");
      fall = null; afterDrop(); return;
    }
    stack.push({ x: x, w: BW, col: fall.col, sq: 1 });
    fall = null;
    var f = check();
    if (f > 0) { collapse(f); return; }
    if (danger > 0.6) tipOnce("lean", "Leaning! Drop on the other side to balance it");
    var n = floors(), s = M.stars;
    if (n % 5 === 0 && s.indexOf(n) < 0) { api.callout(n + " floors!", n >= 20 ? "epic" : "great"); api.pop(); api.confetti(30); api.sfx("win"); }
    for (var k = 0; k < 3; k++) if (n === s[k]) { api.pop(); floats.push({ x: W / 2, wy: topY() + 70, t: 0, txt: "\u2605 " + (k + 1) + " star" + (k ? "s" : ""), col: "#ffd34d", big: true, scr: true }); api.sfx("unlock"); if (k === 2) api.confetti(80); }
    afterDrop();
  }
  function afterDrop() { hud(); if (lives <= 0) return over("Out of lives"); spawn(false); st = "hang"; }
  function collapse(k) {
    for (var j = stack.length - 1; j >= k; j--) {
      var b = stack[j], side = b.x > stack[k - 1].x ? 1 : -1;
      debris.push({ x: b.x, wy: j * BH + BH / 2, vx: side * (60 + (j - k) * 30), vy: 40 + Math.random() * 60, rot: 0, vr: side * (1.5 + Math.random() * 2), col: b.col });
    }
    stack.length = k;
    api.sfx("bad"); api.buzz([40, 30, 80]); api.shake();
    over("The tower tipped over");
  }
  function over(why) {
    st = "over"; overAt = 0; lastDrop = why; hud();
  }
  function showEnd() {
    var n = floors(), s = M.stars, stars = 0;
    for (var k = 0; k < 3; k++) if (n >= s[k]) stars = k + 1;
    var rec = stars ? T.record(li, stars) : null, nx = T.next(li);
    var prevBest = api.save("best-" + M.key) || 0;
    if (n > prevBest) api.save("best-" + M.key, n);
    api.best.set(n, n + " floors", "max");
    api.say(lastDrop + ". " + n + " floors.");
    api.finish({
      title: stars ? (stars === 3 ? "Sky high!" : "Great tower!") : (n >= s[0] - 2 && n ? "So close!" : "Nice try!"), stars: stars || null, rec: rec, level: M.name, score: n + " floors",
      count: n, countLabel: n === 1 ? "floor" : "floors", newBest: n > prevBest && prevBest > 0,
      html: "<p>" + lastDrop + ". Perfect drops: " + perfects + ". Best combo: " + bestCombo + "." + (n <= prevBest ? " Your best in " + M.name + ": " + prevBest + " floors." : "") + "</p>",
      near: stars < 3 ? (s[stars] - n) + " more floor" + (s[stars] - n === 1 ? "" : "s") + " for " + (stars ? "the next star" : "your first star") + "." : "",
      next: stars && nx >= 0 ? function () { li = nx; newRound(); } : null,
      retry: newRound,
      levels: showMap
    });
  }
  function burstAt(x, wy, o) { c.burst(x, GROUND - (wy - camY), o); }

  /* ---------- update ---------- */
  function update(dt) {
    tPh += dt;
    /* trolley: smooth back-and-forth that speeds up a little as the tower grows */
    var sp = M.speed * (1 + Math.min(0.25, floors() * 0.01)), amp = Math.min(M.amp * Math.min(W, 460), W / 2 - BW / 2 - 14);
    tPh2 += sp * dt;
    tx = W / 2 + amp * Math.sin(tPh2); txv = amp * sp * Math.cos(tPh2);
    var acc = -amp * sp * sp * Math.sin(tPh2);
    /* wind: slow swell plus gusts */
    if (M.wind) {
      windT -= dt; if (windT <= 0) { windT = 3 + Math.random() * 3; gustDir = Math.random() < 0.5 ? -1 : 1; }
      var target = M.wind * gustDir * (0.55 + 0.45 * Math.sin(tPh * 0.9));
      wind += (target - wind) * Math.min(1, dt * 1.5);
    } else wind = 0;
    /* pendulum on a moving support */
    var a = -(G / CABLE) * Math.sin(th) - 0.5 * (acc / CABLE) * Math.cos(th) + (wind * 2.4 / CABLE) * Math.cos(th) - 1.4 * om;
    om += a * dt; th += om * dt; th = Math.max(-0.9, Math.min(0.9, th));
    if (box && box.drop > 0) box.drop = Math.max(0, box.drop - dt * 4);
    /* falling box */
    if (fall) {
      fall.vy -= G * dt; fall.wy += fall.vy * dt; fall.x += (fall.vx + wind * 0.5) * dt; fall.vx *= 1 - 1.5 * dt;
      if (fall.wy - BH / 2 <= topY()) land(fall.x);
      else if (fall.wy < -200) { fall = null; afterDrop(); }
    }
    stack.forEach(function (b) { if (b.sq) { b.sq = Math.max(0, b.sq - dt * 6); } });
    for (var i = debris.length - 1; i >= 0; i--) { var d = debris[i]; d.vy -= G * 0.8 * dt; d.wy += d.vy * dt; d.x += d.vx * dt; d.rot += d.vr * dt; if (d.wy < camY - 300) debris.splice(i, 1); }
    for (i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t > 1.3) floats.splice(i, 1); }
    var tgt = Math.max(0, topY() - (GROUND - 390));
    camY += (tgt - camY) * Math.min(1, dt * 4);
    if (tipT > 0 && tipT < 90) tipT -= dt;
    wob += dt;
    if (M.key === "storm" && Math.random() < dt * 0.12) flash = 1;
    flash = Math.max(0, flash - dt * 3);
    if (st === "over") { overAt += dt; if (overAt > 1.1 && !debris.length || overAt > 2.2) { st = "done"; showEnd(); } }
  }

  /* ---------- draw ---------- */
  function sy(wy) { return GROUND - (wy - camY); }
  function draw() {
    var sk = skyAt(camY), g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sk[0]); g.addColorStop(1, sk[1]);
    c.begin(); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (camY > 2600) { ctx.fillStyle = "#fff"; var al = Math.min(1, (camY - 2600) / 1000); starsBg.forEach(function (s) { ctx.globalAlpha = al * (0.4 + 0.6 * s[2]); ctx.fillRect(s[0], (s[1] + camY * 0.05) % H, 2, 2); }); ctx.globalAlpha = 1; }
    /* clouds, slow parallax */
    ctx.fillStyle = "rgba(255,255,255,.75)";
    clouds.forEach(function (cl) {
      var y = H - (cl[1] - camY * 0.6), x = (cl[0] + tPh * 8 + (wind || 0) * tPh * 0.02) % (W + 120) - 60;
      if (y < -40 || y > H + 40) return;
      ctx.beginPath(); ctx.ellipse(x, y, cl[2], cl[2] * 0.38, 0, 0, 6.283); ctx.ellipse(x + cl[2] * 0.5, y - 8, cl[2] * 0.55, cl[2] * 0.32, 0, 0, 6.283); ctx.fill();
    });
    /* skyline */
    var sl = GROUND + camY * 0.35;
    if (sl - 160 < H) {
      ctx.fillStyle = "rgba(40,60,110,.28)";
      sky.forEach(function (b) { ctx.fillRect(b[0], sl - b[2], b[1], b[2]); });
      ctx.fillStyle = "rgba(40,60,110,.42)";
      sky.forEach(function (b, i) { if (b[3]) ctx.fillRect(b[0] + 10, sl - b[2] * 0.6, b[1] * 0.7, b[2] * 0.6); });
    }
    /* ground and foundation */
    var gy = sy(0);
    if (gy < H + 10) {
      ctx.fillStyle = "#3a4a5c"; ctx.fillRect(0, gy, W, H - gy + 10);
      ctx.fillStyle = "#f2c230";
      for (var x = 0; x < W; x += 40) ctx.fillRect(x, gy + 6, 20, 4);
    }
    /* tower with a small wobble when it leans */
    var lean = danger > 0.55 ? (danger - 0.55) * 0.05 * Math.sin(wob * 9) : 0;
    ctx.save(); ctx.translate(W / 2, gy); ctx.rotate(lean); ctx.translate(-W / 2, -gy);
    stack.forEach(function (b, k) {
      var y = sy((k + 1) * BH);
      if (y > H + 10 || y < -BH) return;
      if (b.col < 0) {
        ctx.fillStyle = "#8b96a3"; ctx.fillRect(b.x - b.w / 2, y, b.w, BH);
        ctx.fillStyle = "#a9b3be"; ctx.fillRect(b.x - b.w / 2, y, b.w, 6);
        ctx.fillStyle = "#6f7a87"; for (var q = 0; q < 4; q++) ctx.fillRect(b.x - b.w / 2 + 14 + q * 36, y + 14, 18, 14);
        return;
      }
      var sq = b.sq || 0;
      ctx.drawImage(spr[b.col], b.x - BW / 2 - sq * 4, y + sq * 5, BW + sq * 8, BH - sq * 5);
    });
    ctx.restore();
    if (danger > 0.7 && st !== "over" && st !== "done") { ctx.fillStyle = "rgba(255,70,70," + (0.12 + 0.1 * Math.sin(wob * 10)) + ")"; ctx.fillRect(0, 0, W, H); }
    /* falling box and debris */
    if (fall) ctx.drawImage(spr[fall.col], fall.x - BW / 2, sy(fall.wy) - BH / 2, BW, BH);
    debris.forEach(function (d) { ctx.save(); ctx.translate(d.x, sy(d.wy)); ctx.rotate(d.rot); ctx.drawImage(spr[d.col], -BW / 2, -BH / 2, BW, BH); ctx.restore(); });
    /* crane: rail, trolley, cable, hook, box */
    ctx.fillStyle = "#f2b705"; ctx.fillRect(0, RAIL - 22, W, 14);
    ctx.strokeStyle = "#c48f00"; ctx.lineWidth = 2; ctx.beginPath();
    for (x = 0; x < W; x += 28) { ctx.moveTo(x, RAIL - 22); ctx.lineTo(x + 14, RAIL - 8); ctx.lineTo(x + 28, RAIL - 22); }
    ctx.stroke();
    ctx.fillStyle = "#2c3a4a"; ctx.fillRect(tx - 22, RAIL - 12, 44, 16);
    ctx.fillStyle = "#ffcf33"; ctx.fillRect(tx - 18, RAIL - 9, 8, 4);
    var h = hookPos(), dropOff = box && box.drop ? box.drop * -90 : 0;
    if (st === "hang" || st === "fall" || st === "over") {
      ctx.strokeStyle = "#2c3a4a"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(tx, RAIL + 4); ctx.lineTo(h.x, h.y + dropOff); ctx.stroke();
      ctx.fillStyle = "#2c3a4a"; ctx.beginPath(); ctx.arc(h.x, h.y + dropOff, 5, 0, 6.283); ctx.fill();
    }
    if (st === "hang") {
      ctx.save(); ctx.translate(h.x, h.y + dropOff + 8); ctx.rotate(th * 0.6);
      ctx.strokeStyle = "rgba(44,58,74,.8)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-BW / 2 + 8, 0); ctx.moveTo(0, -8); ctx.lineTo(BW / 2 - 8, 0); ctx.stroke();
      ctx.drawImage(spr[box.col], -BW / 2, 0, BW, BH); ctx.restore();
      /* a faint guide line down to the tower */
      if (!box.drop) {
        var px = predict(), top = stack[stack.length - 1], ok = Math.abs(px - top.x) <= PERF ? 2 : Math.abs(px - top.x) <= top.w / 2 ? 1 : 0, py = sy(topY());
        ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.setLineDash([4, 8]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(h.x, h.y + BH + 14); ctx.lineTo(px, py - 4); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = ok === 2 ? "#fff36b" : ok ? "rgba(255,255,255,.9)" : "rgba(255,90,90,.9)";
        ctx.beginPath(); ctx.moveTo(px, py - 2); ctx.lineTo(px - 7, py - 12); ctx.lineTo(px + 7, py - 12); ctx.closePath(); ctx.fill();
      }
    }
    /* rain and lightning in a storm */
    if (M.key === "storm") {
      ctx.strokeStyle = "rgba(220,235,255,.45)"; ctx.lineWidth = 1.2; ctx.beginPath();
      rain.forEach(function (r) { var y = (r[1] + tPh * 620) % H, x = (r[0] + tPh * wind * 0.8 + 4000) % W; ctx.moveTo(x, y); ctx.lineTo(x + wind * 0.05, y + 14); });
      ctx.stroke();
      if (flash > 0) { ctx.fillStyle = "rgba(255,255,255," + flash * 0.5 + ")"; ctx.fillRect(0, 0, W, H); }
    }
    /* wind flag */
    if (M.wind) {
      var wl = Math.abs(wind) / M.wind, dir = wind >= 0 ? 1 : -1, fx = W - 58;
      ctx.fillStyle = "rgba(15,25,45,.55)"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(fx - 40, 86, 86, 30, 15) : ctx.rect(fx - 40, 86, 86, 30); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "600 13px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.fillText("Wind", fx - 30, 106);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(fx + 22 - dir * 14 * wl, 101); ctx.lineTo(fx + 22 + dir * 14 * wl, 101);
      ctx.lineTo(fx + 22 + dir * (14 * wl - 5), 96); ctx.moveTo(fx + 22 + dir * 14 * wl, 101); ctx.lineTo(fx + 22 + dir * (14 * wl - 5), 106); ctx.stroke();
    }
    /* big floor counter and next-star bar */
    ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.font = "800 46px system-ui, sans-serif";
    ctx.shadowColor = "rgba(0,0,0,.25)"; ctx.shadowBlur = 8; ctx.fillText(String(floors()), W / 2, 118); ctx.shadowBlur = 0;
    var s = M.stars, got = 0; while (got < 3 && floors() >= s[got]) got++;
    var lo = got ? s[got - 1] : 0, hi = got < 3 ? s[got] : s[2], fr = got < 3 ? (floors() - lo) / (hi - lo) : 1, bw = 120;
    ctx.fillStyle = "rgba(15,25,45,.35)"; ctx.fillRect(W / 2 - bw / 2, 130, bw, 6);
    ctx.fillStyle = "#ffd34d"; ctx.fillRect(W / 2 - bw / 2, 130, bw * fr, 6);
    ctx.font = "600 13px system-ui, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.95)";
    ctx.fillText(("\u2605\u2605\u2605".slice(0, got) + "\u2606\u2606\u2606".slice(got)), W / 2, 154);
    /* lives */
    ctx.textAlign = "left"; ctx.font = "600 18px system-ui, sans-serif";
    for (var i = 0; i < LIVES; i++) { ctx.fillStyle = i < lives ? "#ff4d6d" : "rgba(255,255,255,.4)"; ctx.fillText("\u2665", 14 + i * 22, 104); }
    /* floating text */
    floats.forEach(function (f) {
      var a = 1 - f.t / 1.3, y = (f.scr ? 190 : sy(f.wy)) - f.t * 50;
      ctx.globalAlpha = Math.max(0, a); ctx.textAlign = "center"; ctx.font = (f.big ? "800 28px" : "800 20px") + " system-ui, sans-serif";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(20,25,50,.55)"; ctx.strokeText(f.txt, f.x, y); ctx.fillStyle = f.col; ctx.fillText(f.txt, f.x, y);
    });
    ctx.globalAlpha = 1;
    /* tip */
    if (tip && tipT > 0) {
      var pulse = 0.85 + 0.15 * Math.sin(wob * 5), ty = st === "hang" && tip === "Tap to drop" ? hookPos().y + BH + 58 : 280;
      ctx.font = "700 17px system-ui, sans-serif"; var tw = ctx.measureText(tip).width + 30;
      ctx.globalAlpha = Math.min(1, tipT) * pulse; ctx.fillStyle = "rgba(15,25,45,.75)";
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(W / 2 - tw / 2, ty - 22, tw, 34, 17) : ctx.rect(W / 2 - tw / 2, ty - 22, tw, 34); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(tip, W / 2, ty);
      ctx.globalAlpha = 1;
    }
  }
  function hud() {
    var b = api.save("best-" + M.key) || 0;
    api.hud("<span><b>" + M.name + "</b></span><span>Floors <b>" + floors() + "</b></span><span>Best <b>" + Math.max(b, floors()) + "</b></span>");
  }
  function showMap() { T.map(li, function (i) { li = i; newRound(); }); }

  /* ---------- input: tap anywhere on the game, or Space ---------- */
  api.on(c.cv, "pointerdown", function (e) { e.preventDefault(); c.cv.focus({ preventScroll: true }); drop(); });
  api.on(window, "keydown", function (e) {
    if (e.key !== " " && e.key !== "Enter" && e.key !== "ArrowDown") return;
    if (api.view.querySelector(".stage-msg")) return;
    var a = document.activeElement; if (a && a !== c.cv && a !== document.body && /^(BUTTON|A|INPUT|TEXTAREA|SUMMARY|SELECT)$/.test(a.tagName)) return;
    e.preventDefault(); drop();
  });
  api.info("<p>Tap, click or press <kbd>Space</kbd> to drop the box. Land it right on top for a perfect drop and a combo. If the tower leans too far, it falls. Three misses and the round ends.</p>");
  api.controls([
    { label: "Modes", onClick: showMap },
    { label: "Restart", onClick: newRound }
  ]);
  return {
    start: function () { newRound(); api.loop(function (dt) { update(dt); draw(); }); },
    theme: function () { sprites(); },
    stop: function () {},
    debug: {
      W: W, H: H, track: T, modes: MODES,
      state: function () { return { st: st, floors: floors(), lives: lives, combo: combo, danger: danger, li: li, tip: tip, stack: stack.map(function (b) { return b.x; }), fall: !!fall }; },
      drop: drop, predict: predict, land: function (dx) { fall = { x: 0, col: 0, wy: 0, vx: 0, vy: 0 }; land(stack[stack.length - 1].x + dx); },
      setLevel: function (i) { li = i; newRound(); }, newRound: newRound, update: update, draw: draw, end: function () { st = "done"; showEnd(); }
    }
  };
});
