/* Drone Dash: fly a delivery drone through a factory. Hold to rise, let go to drop.
   Grab parcels for a combo, squeeze past pipes and swinging hooks. Just for fun: no engineering needed. */
PG.register("drone", function (api) {
  "use strict";
  var vw = api.view.clientWidth || 700, vh = api.view.clientHeight || 520;
  var H = 520, W = Math.round(Math.max(400, Math.min(920, H * (vw - 20) / Math.max(240, vh - 20))));
  var c = api.canvas(W, H), ctx = c.ctx;
  var CEIL = 46, FLOOR = H - 50, DX = Math.round(Math.min(W * 0.28, 200)), R = 15, PX_M = 36;
  var MODES = [
    { key: "day", name: "Day shift", gap: 222, speed: 215, ramp: 2.2, gust: 0, shields: 3, magnet: 1, dark: false, stars: [40, 150, 350], note: "Learn the feel. Hold to rise, let go to drop." },
    { key: "gusty", name: "Gusty", gap: 195, speed: 225, ramp: 2.5, gust: 1, shields: 2, magnet: 0.5, dark: false, stars: [40, 140, 320], note: "Wind gusts push the drone up or down. Watch for the arrows." },
    { key: "night", name: "Night shift", gap: 190, speed: 235, ramp: 2.8, gust: 0.6, shields: 1, magnet: 0, dark: true, stars: [35, 130, 300], note: "Lights out. Your lamp and the warning lights show the way." }
  ];
  var T = api.track({ seq: true, tiers: MODES.map(function (m) { return { name: m.name, need: 1, note: m.note, levels: [{ key: m.key, name: m.name }] }; }) });
  var li = T.resume(), M = MODES[li];
  var PIPE = ["#ff7a2f", "#18b6a8", "#7a6cff", "#ff4f7b", "#2f9bff"];

  /* ---------- state ---------- */
  var shield = 0, shieldsLeft = 0, inv = 0, mileNext = 100, st, y, vy, hold, dist, speed, obs, nextAt, parcels, combo, bestCombo, bonus, closes, floats, puffs, gust, gustT, gustWarn, prop, tAll, lastGap, deadT, tip, tipT, shownTips, held, lampFlick;
  shownTips = api.save("tips") || {};
  function newRound() {
    M = MODES[li];
    y = (CEIL + FLOOR) / 2; vy = 0; hold = false; dist = 0; speed = M.speed; obs = []; nextAt = W + 60; parcels = 0; combo = 0; bestCombo = 0; bonus = 0; closes = 0;
    floats = []; puffs = []; gust = 0; gustT = 3 + Math.random() * 2; gustWarn = 0; prop = 0; tAll = 0; lastGap = (CEIL + FLOOR) / 2; deadT = 0; held = 0; lampFlick = 0;
    shield = 0; shieldsLeft = M.shields; inv = 0; mileNext = 100;
    starShown = [0, 0, 0]; st = "ready"; tip = api.save("played") ? "" : "Hold to fly up"; tipT = 99;
    api.clearOverlay(); hud();
  }
  function score() { return Math.floor(dist / PX_M) + bonus; }
  function mult() { return Math.max(1, Math.min(5, combo)); }
  function say(t, d) { tip = t; tipT = d || 2.4; }
  function tipOnce(k, t) { if (shownTips[k]) return; shownTips[k] = 1; api.save("tips", shownTips); say(t, 2.8); }
  function pressed(on) {
    if (st === "dead" || st === "done") return;
    hold = on;
    if (on && st === "menu") { st = "run"; tip = ""; return; }
    if (on && st === "ready") { st = "run"; api.sfx("tap"); if (!api.save("played")) { api.save("played", 1); } say("Let go to drop", 1.6); }
  }

  /* ---------- level pieces ---------- */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function spawn() {
    var m = dist / PX_M, gap = Math.max(M.gap - Math.min(40, m * 0.08), 150);
    var lo = CEIL + gap / 2 + 18, hi = FLOOR - gap / 2 - 18;
    var gy = Math.max(lo, Math.min(hi, lastGap + rnd(-170, 170)));
    var x = nextAt, kind = m > 25 && Math.random() < 0.3 ? "hook" : "pipe";
    if (kind === "pipe") {
      obs.push({ k: "pipe", x: x, w: 58, gy: gy, gap: gap, col: PIPE[(Math.random() * PIPE.length) | 0], clr: 1e9, done: false });
      if (Math.random() < 0.75) obs.push({ k: "parcel", x: x + 29, y: gy, got: false });
    } else {
      /* a hook swinging from the roof, and crates on the floor under it */
      var L = rnd(100, Math.min(190, FLOOR - CEIL - 230)), crate = rnd(40, 90);
      obs.push({ k: "hook", x: x, L: L, A: rnd(0.35, 0.6), w0: rnd(1.6, 2.4), ph: rnd(0, 6.28), crate: crate, clr: 1e9, done: false });
      obs.push({ k: "parcel", x: x + 110, y: (CEIL + FLOOR - crate) / 2 + rnd(-40, 40), got: false });
      gy = FLOOR - crate - 120;
    }
    lastGap = gy;
    nextAt = x + Math.max(230, rnd(270, 350) - m * 0.15);
  }
  function hookEnd(o) { var a = o.A * Math.sin(tAll * o.w0 + o.ph); return { x: o.x + Math.sin(a) * o.L, y: CEIL + Math.cos(a) * o.L }; }
  function segDist(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - ax - dx * t, py - ay - dy * t);
  }
  function rectDist(px, py, x0, y0, x1, y1) { var dx = Math.max(x0 - px, 0, px - x1), dy = Math.max(y0 - py, 0, py - y1); return Math.hypot(dx, dy); }
  /* clearance from the drone to an obstacle: below 0 means a hit */
  function clearance(o) {
    if (o.k === "pipe") {
      return Math.min(rectDist(DX, y, o.x, CEIL, o.x + o.w, o.gy - o.gap / 2), rectDist(DX, y, o.x, o.gy + o.gap / 2, o.x + o.w, FLOOR)) - R;
    }
    var e = hookEnd(o);
    return Math.min(segDist(DX, y, o.x, CEIL, e.x, e.y) - 2, Math.hypot(DX - e.x, DY(e)) - 14, rectDist(DX, y, o.x - 36, FLOOR - o.crate, o.x + 36, FLOOR)) - R;
  }
  function DY(e) { return y - (e.y + 10); }

  /* ---------- update ---------- */
  function update(dt) {
    tAll += dt; prop += dt * (hold ? 60 : 40);
    if (tipT > 0 && tipT < 90) tipT -= dt;
    lampFlick += dt;
    if (st === "ready") { y = (CEIL + FLOOR) / 2 + Math.sin(tAll * 2.4) * 8; return; }
    if (st === "dead") { deadT += dt; vy += 1200 * dt; y = Math.min(FLOOR - 10, y + vy * dt); stepFx(dt); if (deadT > 0.9) { st = "done"; showEnd(); } return; }
    if (st !== "run") return;
    held = hold ? held + dt : 0;
    /* gusts */
    if (M.gust) {
      gustT -= dt;
      if (gustT <= 0 && !gustWarn && !gust) { gustWarn = 0.9; gust = 0; gustDir = Math.random() < 0.5 ? -1 : 1; }
      if (gustWarn) { gustWarn -= dt; if (gustWarn <= 0) { gustWarn = 0; gust = 1.2; tipOnce("gust", gustDir < 0 ? "Gust! It pushes you up" : "Gust! It pushes you down"); } }
      if (gust) { gust = Math.max(0, gust - dt); if (!gust) gustT = rnd(3.5, 6) / M.gust; }
    }
    var ay = hold ? -1550 : 1150;
    if (gust) ay += gustDir * 620 * M.gust;
    vy += ay * dt; vy = Math.max(-390, Math.min(470, vy)); y += vy * dt;
    if (hold && Math.random() < dt * 30) puffs.push({ x: DX + rnd(-10, 10), y: y + 14, vx: -speed * 0.4, vy: rnd(60, 120), t: 0 });
    speed = M.speed + Math.min(140, dist / PX_M * M.ramp * 0.12);
    var dx = speed * dt; dist += dx;
    for (var i = obs.length - 1; i >= 0; i--) { obs[i].x -= dx; if (obs[i].x < -260) obs.splice(i, 1); }
    nextAt -= dx; while (nextAt < W + 80) spawn();
    /* hits, near misses, parcels */
    if (inv > 0) inv -= dt;
    if (y - R < CEIL || y + R > FLOOR) { if (hit()) return; }
    for (i = 0; i < obs.length; i++) {
      var o = obs[i];
      if (o.k === "parcel") {
        /* a gentle magnet: parcels drift toward the drone as it gets near */
        if (!o.got && o.x > DX - 20 && o.x < DX + 110) o.y += (y - o.y) * Math.min(1, dt * 5 * M.magnet);
        if (!o.got && Math.hypot(o.x - DX, o.y - y) < R + 16) {
          o.got = true; combo++; parcels++; bestCombo = Math.max(bestCombo, combo);
          var p = 10 * mult(); bonus += p;
          floats.push({ x: DX + 20, y: y - 20, t: 0, txt: "+" + p + (mult() > 1 ? "  \u00d7" + mult() : ""), col: "#ffe14d" });
          c.burst(o.x, o.y, { n: 14 + combo * 2, colors: ["#ffe14d", "#ffb02e", "#ffffff"], speed: 220 });
          api.sfx(combo > 1 ? "combo" : "good", combo); api.buzz(10);
          if (combo === 3) api.callout("Nice!", "good"); else if (combo === 5) api.callout("Great!", "great"); else if (combo === 8) api.callout("Awesome!", "perfect"); else if (combo >= 12 && combo % 4 === 0) api.callout("Legendary!", "epic");
          if (combo % 5 === 0 && !shield && shieldsLeft > 0) { shield = 1; shieldsLeft--; floats.push({ x: DX, y: y - 44, t: 0, txt: "Shield on!", col: "#7ff0ff", big: true }); api.sfx("unlock"); api.pop(); }
          if (combo === 3) tipOnce("combo", "Combo! Keep grabbing parcels");
        } else if (!o.got && !o.miss && o.x < DX - 30) { o.miss = true; if (combo > 1) floats.push({ x: DX, y: y - 26, t: 0, txt: "Combo lost", col: "rgba(255,255,255,.8)" }); combo = 0; }
        continue;
      }
      if (o.x > DX + 260 || (o.k === "pipe" ? o.x + o.w : o.x + 220) < DX - 60) continue;
      var cl = clearance(o);
      if (cl < 0) { if (hit()) return; continue; }
      if (cl < o.clr) o.clr = cl;
      var right = o.k === "pipe" ? o.x + o.w : o.x + 40;
      if (!o.done && right < DX - R) {
        o.done = true;
        if (o.clr < 9) { closes++; bonus += 5; floats.push({ x: DX, y: y + 30, t: 0, txt: "Close call +5", col: "#7ff0ff" }); api.sfx("tick"); }
      }
    }
    var m = Math.floor(dist / PX_M), s = M.stars;
    for (var k = 0; k < 3; k++) if (!starShown[k] && score() >= s[k]) { starShown[k] = 1; floats.push({ x: W / 2, y: 130, t: 0, txt: "\u2605 " + (k + 1) + " star" + (k ? "s" : ""), col: "#ffd34d", big: true }); api.sfx("unlock"); if (k === 2) api.confetti(80); }
    if (m >= mileNext) { api.callout(mileNext + " m!", mileNext >= 300 ? "epic" : "great"); api.sfx("win"); mileNext += 100; }
    stepFx(dt);
    hud();
  }
  var starShown = [0, 0, 0], gustDir = 1;
  function stepFx(dt) {
    for (var i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t > 1.1) floats.splice(i, 1); }
    for (i = puffs.length - 1; i >= 0; i--) { var p = puffs[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t > 0.45) puffs.splice(i, 1); }
  }
  /* returns true when the run ends; a shield or the moment after it saves the drone */
  function hit() {
    if (inv <= 0 && !shield) { crash(); return true; }
    if (inv <= 0) { shield = 0; combo = 0; inv = 1.3; c.burst(DX, y, { n: 26, colors: ["#7ff0ff", "#ffffff"], speed: 260 }); api.sfx("pop"); api.buzz(30); api.callout("Saved!", "great"); }
    if (y - R < CEIL) { y = CEIL + R + 1; vy = 0; } else if (y + R > FLOOR) { y = FLOOR - R - 1; vy = 0; }
    return false;
  }
  function crash() {
    st = "dead"; deadT = 0; vy = -120; hold = false;
    c.burst(DX, y, { n: 40, colors: ["#ff7a2f", "#ffe14d", "#ffffff", "#2f9bff"], speed: 320 });
    api.sfx("bad"); api.buzz([40, 30, 80]); api.shake();
  }
  function showEnd() {
    var sc = score(), s = M.stars, stars = 0, m = Math.floor(dist / PX_M);
    for (var k = 0; k < 3; k++) if (sc >= s[k]) stars = k + 1;
    var rec = stars ? T.record(li, stars) : null, nx = T.next(li), prev = api.save("best-" + M.key) || 0;
    if (sc > prev) api.save("best-" + M.key, sc);
    api.best.set(sc, sc + " points", "max");
    api.say("Crashed. Score " + sc + ".");
    api.finish({
      title: stars ? (stars === 3 ? "Ace pilot!" : "Great flight!") : (sc >= s[0] - 10 ? "So close!" : "Nice try!"), stars: stars || null, rec: rec, level: M.name, score: sc + " points",
      count: sc, countLabel: "points", newBest: sc > prev && prev > 0,
      html: "<p>" + m + " m flown, " + parcels + " parcel" + (parcels === 1 ? "" : "s") + ", best combo " + bestCombo + (closes ? ", " + closes + " close call" + (closes === 1 ? "" : "s") : "") + "." + (sc <= prev ? " Your best in " + M.name + ": " + prev + " points." : "") + "</p>",
      near: stars < 3 ? (s[stars] - sc) + " more points for " + (stars ? "the next star" : "your first star") + "." : "",
      next: stars && nx >= 0 ? function () { li = nx; newRound(); } : null,
      retry: newRound,
      levels: showMap
    });
  }

  /* ---------- draw ---------- */
  var wallG, floorG;
  function grads() {
    wallG = ctx.createLinearGradient(0, CEIL, 0, FLOOR);
    if (M.dark) { wallG.addColorStop(0, "#1d2350"); wallG.addColorStop(1, "#2b2f62"); }
    else { wallG.addColorStop(0, "#bfe7ff"); wallG.addColorStop(1, "#ffe9c7"); }
  }
  function draw() {
    if (!wallG || wallG._m !== M.key) { grads(); wallG._m = M.key; }
    c.begin(); ctx.fillStyle = wallG; ctx.fillRect(0, 0, W, H);
    var off = dist;
    /* far: big windows and girders */
    ctx.fillStyle = M.dark ? "rgba(255,255,255,.05)" : "rgba(255,255,255,.55)";
    for (var x = -((off * 0.2) % 220); x < W; x += 220) { ctx.fillRect(x + 30, CEIL + 40, 120, 150); }
    ctx.strokeStyle = M.dark ? "rgba(140,150,220,.18)" : "rgba(80,110,150,.13)"; ctx.lineWidth = 5; ctx.beginPath();
    for (x = -((off * 0.35) % 160); x < W + 160; x += 160) { ctx.moveTo(x, CEIL); ctx.lineTo(x + 80, FLOOR - 120); ctx.lineTo(x + 160, CEIL); }
    ctx.stroke();
    /* mid: shelves */
    ctx.fillStyle = M.dark ? "rgba(70,80,150,.45)" : "rgba(90,120,170,.25)";
    for (x = -((off * 0.55) % 300); x < W; x += 300) { ctx.fillRect(x, FLOOR - 150, 120, 150); ctx.fillRect(x + 160, FLOOR - 90, 80, 90); }
    /* obstacles */
    obs.forEach(function (o) {
      if (o.x > W + 80 || o.x < -240) return;
      if (o.k === "pipe") drawPipe(o);
      else if (o.k === "hook") drawHook(o);
      else if (!o.got) drawParcel(o);
    });
    /* roof and floor */
    ctx.fillStyle = M.dark ? "#2a2d47" : "#3b4a5e"; ctx.fillRect(0, 0, W, CEIL);
    ctx.fillStyle = "#ffcc2e"; for (x = -((off) % 40); x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, CEIL - 10); ctx.lineTo(x + 20, CEIL - 10); ctx.lineTo(x + 30, CEIL); ctx.lineTo(x + 10, CEIL); ctx.fill(); }
    ctx.fillStyle = M.dark ? "#262a40" : "#465566"; ctx.fillRect(0, FLOOR, W, H - FLOOR);
    ctx.fillStyle = M.dark ? "#3b4060" : "#6b7c8f"; for (x = -(off % 24); x < W; x += 24) { ctx.beginPath(); ctx.arc(x, FLOOR + 9, 6, 0, 6.283); ctx.fill(); }
    ctx.fillStyle = "#1e2633"; ctx.fillRect(0, FLOOR, W, 3);
    /* exhaust puffs */
    ctx.fillStyle = M.dark ? "rgba(200,210,255,.35)" : "rgba(255,255,255,.75)";
    puffs.forEach(function (p) { ctx.globalAlpha = 1 - p.t / 0.45; ctx.beginPath(); ctx.arc(p.x, p.y, 4 + p.t * 14, 0, 6.283); ctx.fill(); });
    ctx.globalAlpha = 1;
    drawDrone();
    /* night: darkness with a lamp around the drone, warning lights stay visible */
    if (M.dark) {
      var g = ctx.createRadialGradient(DX + 40, y, 30, DX + 60, y, 210);
      g.addColorStop(0, "rgba(6,8,24,0)"); g.addColorStop(1, "rgba(6,8,24,.84)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var on = Math.sin(lampFlick * 6) > -0.2;
      obs.forEach(function (o) {
        if (o.x > W + 40 || o.x < -80) return;
        ctx.fillStyle = on ? "#ff4040" : "#7a1a1a";
        if (o.k === "pipe") { lamp(o.x + o.w / 2, o.gy - o.gap / 2 - 6); lamp(o.x + o.w / 2, o.gy + o.gap / 2 + 6); }
        else if (o.k === "hook") { var e = hookEnd(o); lamp(e.x, e.y - 4); lamp(o.x, FLOOR - o.crate - 5); }
        else if (!o.got) { ctx.fillStyle = "#ffe14d"; lamp(o.x, o.y - 14); }
      });
    }
    /* gust warning */
    if (gustWarn || gust) {
      var a = gustWarn ? 0.5 + 0.5 * Math.sin(tAll * 20) : 0.9;
      ctx.globalAlpha = a; ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "rgba(20,30,60,.6)"; ctx.lineWidth = 3;
      var gx = W - 60, gy = gustDir < 0 ? CEIL + 60 : FLOOR - 60;
      ctx.beginPath(); ctx.moveTo(gx, gy + gustDir * 26); ctx.lineTo(gx - 18, gy - gustDir * 4); ctx.lineTo(gx - 7, gy - gustDir * 4); ctx.lineTo(gx - 7, gy - gustDir * 26); ctx.lineTo(gx + 7, gy - gustDir * 26); ctx.lineTo(gx + 7, gy - gustDir * 4); ctx.lineTo(gx + 18, gy - gustDir * 4); ctx.closePath(); ctx.stroke(); ctx.fill();
      if (gust) { ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2; ctx.beginPath(); for (var i = 0; i < 8; i++) { var sx = (i * 137 + tAll * 400) % W, sy0 = CEIL + ((i * 61 + tAll * gustDir * 300) % (FLOOR - CEIL) + (FLOOR - CEIL)) % (FLOOR - CEIL); ctx.moveTo(sx, sy0); ctx.lineTo(sx, sy0 + gustDir * 22); } ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    /* score, combo, next-star bar */
    ctx.textAlign = "center"; ctx.font = "800 40px system-ui, sans-serif"; ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 8; ctx.fillText(String(score()), W / 2, CEIL + 46); ctx.shadowBlur = 0;
    var s = M.stars, got = 0, sc = score(); while (got < 3 && sc >= s[got]) got++;
    var lo = got ? s[got - 1] : 0, hi = got < 3 ? s[got] : s[2], fr = got < 3 ? (sc - lo) / (hi - lo) : 1, bw = 120;
    ctx.fillStyle = "rgba(15,25,45,.35)"; ctx.fillRect(W / 2 - bw / 2, CEIL + 56, bw, 6);
    ctx.fillStyle = "#ffd34d"; ctx.fillRect(W / 2 - bw / 2, CEIL + 56, bw * fr, 6);
    ctx.font = "600 13px system-ui, sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText("\u2605\u2605\u2605".slice(0, got) + "\u2606\u2606\u2606".slice(got), W / 2, CEIL + 80);
    if (combo > 1) { ctx.font = "800 20px system-ui, sans-serif"; ctx.fillStyle = "#ffe14d"; ctx.strokeStyle = "rgba(20,25,50,.5)"; ctx.lineWidth = 4; ctx.strokeText("Combo \u00d7" + mult(), W / 2, CEIL + 106); ctx.fillText("Combo \u00d7" + mult(), W / 2, CEIL + 106); }
    floats.forEach(function (f) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.1); ctx.textAlign = "center"; ctx.font = (f.big ? "800 28px" : "800 18px") + " system-ui, sans-serif";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(20,25,50,.55)"; ctx.strokeText(f.txt, f.x, f.y - f.t * 40); ctx.fillStyle = f.col; ctx.fillText(f.txt, f.x, f.y - f.t * 40);
    });
    ctx.globalAlpha = 1;
    if (tip && tipT > 0) {
      var pulse = 0.85 + 0.15 * Math.sin(tAll * 5);
      ctx.font = "700 17px system-ui, sans-serif"; var tw = ctx.measureText(tip).width + 30, tx0 = Math.min(W - tw / 2 - 8, DX + 30 + tw / 2), ty = y - 48;
      if (st !== "ready" && st !== "run") ty = H / 2;
      ctx.globalAlpha = Math.min(1, tipT) * pulse; ctx.fillStyle = "rgba(15,25,45,.78)";
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(tx0 - tw / 2, ty - 22, tw, 34, 17) : ctx.rect(tx0 - tw / 2, ty - 22, tw, 34); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillText(tip, tx0, ty); ctx.globalAlpha = 1;
    }
  }
  function lamp(x, yy) { ctx.beginPath(); ctx.arc(x, yy, 4, 0, 6.283); ctx.fill(); }
  function drawPipe(o) {
    var t = o.gy - o.gap / 2, b = o.gy + o.gap / 2;
    ctx.fillStyle = o.col; ctx.fillRect(o.x + 6, CEIL, o.w - 12, t - CEIL); ctx.fillRect(o.x + 6, b, o.w - 12, FLOOR - b);
    ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.fillRect(o.x + 12, CEIL, 8, t - CEIL); ctx.fillRect(o.x + 12, b, 8, FLOOR - b);
    ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(o.x + o.w - 16, CEIL, 10, t - CEIL); ctx.fillRect(o.x + o.w - 16, b, 10, FLOOR - b);
    ctx.fillStyle = "#3a4656"; ctx.fillRect(o.x, t - 16, o.w, 16); ctx.fillRect(o.x, b, o.w, 16);
    ctx.fillStyle = "#c9d3de"; for (var i = 0; i < 4; i++) { ctx.fillRect(o.x + 6 + i * 14, t - 11, 5, 5); ctx.fillRect(o.x + 6 + i * 14, b + 6, 5, 5); }
    ctx.fillStyle = "#ffcc2e"; ctx.fillRect(o.x, t - 3, o.w, 3); ctx.fillRect(o.x, b, o.w, 3);
  }
  function drawHook(o) {
    var e = hookEnd(o);
    ctx.strokeStyle = "#5b6676"; ctx.lineWidth = 3; ctx.setLineDash([6, 3]); ctx.beginPath(); ctx.moveTo(o.x, CEIL); ctx.lineTo(e.x, e.y); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#ffcc2e"; ctx.beginPath(); ctx.arc(e.x, e.y + 2, 12, 0, 6.283); ctx.fill();
    ctx.strokeStyle = "#2c3a4a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(e.x, e.y + 16, 10, -0.3, Math.PI + 0.9); ctx.stroke();
    var cw = 72, ch = o.crate;
    ctx.fillStyle = "#c98a4a"; ctx.fillRect(o.x - cw / 2, FLOOR - ch, cw, ch);
    ctx.strokeStyle = "#8a5a2a"; ctx.lineWidth = 3; ctx.strokeRect(o.x - cw / 2 + 2, FLOOR - ch + 2, cw - 4, ch - 4);
    ctx.beginPath(); ctx.moveTo(o.x - cw / 2 + 4, FLOOR - ch + 4); ctx.lineTo(o.x + cw / 2 - 4, FLOOR - 4); ctx.stroke();
  }
  function drawParcel(o) {
    var bob = Math.sin(tAll * 4 + o.x * 0.02) * 4, yy = o.y + bob;
    ctx.fillStyle = "rgba(255,225,77,.3)"; ctx.beginPath(); ctx.arc(o.x, yy, 20 + Math.sin(tAll * 6) * 2, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#e0a45a"; ctx.fillRect(o.x - 12, yy - 11, 24, 22);
    ctx.fillStyle = "#b9783a"; ctx.fillRect(o.x - 12, yy - 11, 24, 5);
    ctx.fillStyle = "#ffe14d"; ctx.fillRect(o.x - 2, yy - 11, 4, 22);
  }
  function drawDrone() {
    var tilt = Math.max(-0.35, Math.min(0.35, vy / 900));
    ctx.save(); ctx.translate(DX, y); ctx.rotate(tilt); ctx.scale(1.2, 1.2);
    var pw = 12 + Math.abs(Math.sin(prop)) * 10;
    ctx.fillStyle = "#2c3a4a"; ctx.fillRect(-26, -8, 52, 4);
    ctx.fillStyle = "rgba(220,235,255,.85)"; ctx.beginPath(); ctx.ellipse(-24, -11, pw, 3, 0, 0, 6.283); ctx.ellipse(24, -11, pw, 3, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#ff5a3c"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-16, -6, 32, 16, 7) : ctx.rect(-16, -6, 32, 16); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(8, 1, 4, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#13243a"; ctx.beginPath(); ctx.arc(9, 1, 2, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#e0a45a"; ctx.fillRect(-7, 11, 14, 10);
    ctx.fillStyle = "#ffe14d"; ctx.fillRect(-1, 11, 2, 10);
    if (shield || inv > 0) {
      ctx.globalAlpha = inv > 0 ? 0.25 + 0.25 * Math.sin(tAll * 30) : 0.55 + 0.15 * Math.sin(tAll * 6);
      ctx.strokeStyle = "#7ff0ff"; ctx.lineWidth = 2.5; ctx.fillStyle = "rgba(127,240,255,.14)";
      ctx.beginPath(); ctx.arc(0, 3, 34, 0, 6.283); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  function hud() {
    var b = api.save("best-" + M.key) || 0;
    api.hud("<span><b>" + M.name + "</b></span><span>Score <b>" + score() + "</b></span><span>Best <b>" + Math.max(b, score()) + "</b></span>");
  }
  function showMap() { if (st === "run") { st = "menu"; hold = false; say("Hold to keep flying", 99); } T.map(li, function (i) { li = i; newRound(); }); }
  function restart() { newRound(); }

  /* ---------- input: hold anywhere on the game, or hold Space / Up ---------- */
  api.on(c.cv, "pointerdown", function (e) { e.preventDefault(); try { c.cv.setPointerCapture(e.pointerId); } catch (x) {} c.cv.focus({ preventScroll: true }); pressed(true); });
  api.on(c.cv, "pointerup", function () { pressed(false); });
  api.on(c.cv, "pointercancel", function () { pressed(false); });
  api.on(c.cv, "contextmenu", function (e) { e.preventDefault(); });
  function isKey(e) { return e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W"; }
  api.on(window, "keydown", function (e) {
    if (!isKey(e) || api.view.querySelector(".stage-msg")) return;
    var a = document.activeElement; if (a && a !== c.cv && a !== document.body && /^(BUTTON|A|INPUT|TEXTAREA|SUMMARY|SELECT)$/.test(a.tagName)) return;
    e.preventDefault(); if (!e.repeat) pressed(true);
  });
  api.on(window, "keyup", function (e) { if (isKey(e)) pressed(false); });
  api.on(window, "blur", function () { pressed(false); });
  api.info("<p>Press and hold anywhere on the game (or hold <kbd>Space</kbd>) to fly up. Let go to drop. Grab parcels in a row for a combo, and slip close past pipes for bonus points. Don't touch anything.</p>");
  api.controls([
    { label: "Modes", onClick: showMap },
    { label: "Restart", onClick: restart }
  ]);
  return {
    start: function () { newRound(); api.loop(function (dt) { update(dt); draw(); }); },
    theme: function () {},
    stop: function () { hold = false; },
    debug: {
      W: W, H: H, track: T, modes: MODES, DX: DX,
      state: function () { return { shield: shield, inv: inv, st: st, y: y, vy: vy, score: score(), dist: dist, combo: combo, parcels: parcels, li: li, obs: obs, hold: hold, tip: tip }; },
      press: pressed, update: update, draw: draw, clearance: clearance, hookEnd: hookEnd,
      setLevel: function (i) { li = i; restart(); }, restart: restart, end: function () { st = "done"; showEnd(); }
    }
  };
});
