/* Rocket to the Planets: drag to aim one engine burn, let go to launch, and coast on real gravity.
   To reach an outer planet you speed up along your orbit; to reach Venus or Mercury you slow down.
   Later missions have moving planets (launch windows) and a gravity assist. Orbits are drawn closer together than in reality. */
PG.register("rocket", function (api) {
  "use strict";
  var vw = api.view.clientWidth || 900, vh = api.view.clientHeight || 600, portrait = vh > vw * 1.05;
  var W = portrait ? 600 : 900, H = portrait ? Math.round(Math.min(1000, Math.max(600, 600 * (vh - 8) / Math.max(200, vw - 8)))) : 600;
  var c = api.canvas(W, H), ctx = c.ctx;
  var AU = 175, MU = 5.87e6;                       /* Earth's orbit radius in px, and the Sun's gravity */
  var PL = {
    mercury: { name: "Mercury", r: 92, col: "#b9b1a8", size: 6 },
    venus: { name: "Venus", r: 132, col: "#f2c97a", size: 9 },
    earth: { name: "Earth", r: AU, col: "#3d9bff", size: 10 },
    mars: { name: "Mars", r: 245, col: "#ff6b4a", size: 8 },
    jupiter: { name: "Jupiter", r: 320, col: "#e6b48a", size: 17, mu: 0.045 },
    saturn: { name: "Saturn", r: 430, col: "#f0d58c", size: 14, ring: true }
  };
  /* missions: start, target, Δv budget (px/s), preview length, capture radius, par Δv for 3 stars */
  var MIS = [
    { key: "m1", name: "To the Moon", moon: true, budget: 60, preview: 1, cap: 16, par: 28, warp: 1.4,
      hint: "You are in orbit around Earth. Drag to aim a burn, watch the dotted path, and let go when it reaches the Moon. Tip: push along the way you are already moving.",
      fact: "Apollo crews did this with one burn that added about 3.1 km/s, then coasted for three days." },
    { key: "m2", name: "Mars", target: "mars", budget: 40, preview: 1, cap: 13, par: 14, warp: 1,
      hint: "Now you orbit the Sun with Earth. To climb out to Mars, speed up along your orbit. Drag until the path reaches Mars, then let go.",
      fact: "Real Mars missions fly this same half-orbit path, a Hohmann transfer. The trip takes seven to nine months, and the planets line up for it only every 26 months." },
    { key: "m3", name: "Venus", target: "venus", budget: 40, preview: 1, cap: 13, par: 10, warp: 1,
      hint: "Venus is closer to the Sun. Try pushing toward it, then try the other way. One of them is very surprising.",
      fact: "To fall toward the Sun you slow down, not aim at it. Venus missions brake against Earth's orbital speed, and the trip takes about five months." },
    { key: "m4", name: "Catch Mars", target: "mars", moving: true, budget: 40, preview: 1, cap: 12, par: 12, warp: 1,
      hint: "Now the planets move. Mars will not wait where it is: aim for where it will be. The faint circle shows Mars when your path crosses its orbit.",
      fact: "This is a launch window. For the cheapest trip, Mars has to be about 44 degrees ahead of Earth when you leave, which happens every 26 months." },
    { key: "m5", name: "Jupiter", target: "jupiter", moving: true, budget: 60, preview: 0.6, cap: 20, par: 21, warp: 1.6,
      hint: "Jupiter is far out and moves slowly. You only see part of your path now, so trust the shape: a bigger burn reaches farther.",
      fact: "NASA's Juno took about five years to reach Jupiter, swinging past Earth once on the way to pick up speed." },
    { key: "m6", name: "Slingshot to Saturn", target: "saturn", moving: true, budget: 30, preview: 1, cap: 20, par: 22, warp: 2.2, assist: true,
      hint: "You do not have enough fuel to reach Saturn on your own. Pass close behind Jupiter and let its gravity fling you outward.",
      fact: "Voyager and Cassini both used gravity assists. A close pass behind a planet steals a tiny bit of its orbital speed. Cassini swung by Venus twice, Earth and Jupiter to reach Saturn." },
    { key: "m7", name: "Mercury", target: "mercury", moving: true, budget: 70, preview: 0.4, cap: 10, par: 31, warp: 1,
      hint: "The innermost planet. You must shed a lot of Earth's speed, and you only see the start of your path.",
      fact: "Reaching the Sun takes more fuel than leaving the Solar System. MESSENGER needed six planet flybys and six and a half years to slow down enough to orbit Mercury." }
  ];
  var T = api.track({ seq: true, tiers: [
    { name: "Easy", note: "The full path is shown. Let go when it hits.", levels: MIS.slice(0, 2) },
    { name: "Hard", note: "Going inward, and moving planets.", levels: MIS.slice(2, 4) },
    { name: "Very hard", note: "Far planets, partial paths and a gravity assist.", levels: MIS.slice(4, 6) },
    { name: "Expert", note: "The hardest planet to reach.", levels: MIS.slice(6) }
  ] });
  var li = T.resume(), m;

  /* ---------- the system for each mission ---------- */
  var bodies, ship, st, aim, drag, trail, pv, tAll, cam, flight, result, ghost, stars, shownTip;
  /* Earth-Moon mission: Earth fixed at the centre, Moon fixed on the right */
  var MU_E = 864000, R0 = 60, MOON_R = 220;
  function setup() {
    m = MIS[li]; tAll = 0; trail = []; result = null; drag = null; flight = null;
    if (m.moon) {
      bodies = [{ name: "Earth", x: 0, y: 0, mu: MU_E, size: 22, col: "#3d9bff", fixed: true }, { name: "Moon", x: MOON_R, y: 0, mu: MU_E * 0.04, size: 8, col: "#d8d8d8", fixed: true, target: true }];
      var v0 = Math.sqrt(MU_E / R0);
      ship = { x: -R0, y: 0, vx: 0, vy: v0 };       /* moving clockwise on screen, upward on the left */
      cam = { R: MOON_R + 50 };
      m.vref = v0; m.kms = 7.8 / v0; m.kmPerPx = 384400 / MOON_R;
      TMAX = 1.6 * Math.PI * Math.sqrt(Math.pow((R0 + MOON_R) / 2, 3) / MU_E);
    } else {
      bodies = [{ name: "Sun", x: 0, y: 0, mu: MU, size: 20, col: "#ffcc33", fixed: true, sun: true }];
      var keys = ["mercury", "venus", "earth", "mars", "jupiter", "saturn"], maxR = 0;
      keys.forEach(function (k) {
        var p = PL[k]; if (p.r > (m.target ? PL[m.target].r : AU) + (m.assist ? 140 : 80) && k !== "earth") return;
        var b = { name: p.name, key: k, r: p.r, col: p.col, size: p.size, ring: p.ring, mu: (k === "jupiter" && m.assist ? p.mu : 0.0015) * MU, w: Math.sqrt(MU / Math.pow(p.r, 3)), a0: 0, target: k === m.target };
        bodies.push(b); maxR = Math.max(maxR, p.r);
      });
      /* Earth starts on the left, moving up; targets start where an ideal trip would arrive */
      var E = byKey("earth"); E.a0 = Math.PI;
      bodies.forEach(function (b) {
        if (!b.key || b.key === "earth") return;
        var tt = Math.PI * Math.sqrt(Math.pow((AU + b.r) / 2, 3) / MU);          /* Hohmann travel time */
        if (b.target && !m.moving) { b.a0 = 0; b.w = 0; }                            /* static target opposite Earth */
        else if (b.target) b.a0 = Math.PI + Math.PI - b.w * tt + (m.key === "m4" ? 0.55 : m.key === "m7" ? 0.4 : m.key === "m6" ? 0.55 : 0.25); /* not quite lined up: aim matters */
        else b.a0 = b.key === "jupiter" && m.assist ? 4.65 : Math.PI * (0.3 + 0.37 * keys.indexOf(b.key));
      });
      bodies.forEach(function (b) { if (b.key) place(b, 0); });
      var vE = Math.sqrt(MU / AU);
      ship = { x: E.x, y: E.y, vx: 0, vy: vE, onEarth: true };
      cam = { R: maxR + 40 };
      m.vref = vE; m.kms = 29.8 / vE; m.kmPerPx = 1.496e8 / AU;
      var rt = PL[m.target].r; TMAX = 1.6 * Math.PI * Math.sqrt(Math.pow((AU + rt) / 2, 3) / MU);
    }
    ship.x0 = ship.x; ship.y0 = ship.y; ship.vx0 = ship.vx; ship.vy0 = ship.vy;
    st = "aim"; aim = ghost ? { x: ghost.x, y: ghost.y } : { x: 0, y: 0 };
    fitCam(); preview(); hud();
  }
  function byKey(k) { for (var i = 0; i < bodies.length; i++) if (bodies[i].key === k) return bodies[i]; return null; }
  function place(b, t) { var a = b.a0 + b.w * t; b.x = b.r * Math.cos(a); b.y = -b.r * Math.sin(a); }
  function fitCam() {
    var s = Math.min(W, H - 70) / 2 / cam.R;
    cam.s = s; cam.ox = W / 2; cam.oy = 70 + (H - 70) / 2;
    if (m.moon) cam.ox = W / 2 - (portrait ? 0 : 60) * s;
  }
  function sx(x) { return cam.ox + x * cam.s; }
  function sy(y) { return cam.oy + y * cam.s; }

  /* ---------- physics: the ship feels every body; planets run on their orbits ---------- */
  function accel(x, y, t, out) {
    var ax = 0, ay = 0;
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i]; if (b.key === "earth" && !m.moon) continue;     /* we start at Earth: leave its pull out */
      var bx = b.x, by = b.y;
      if (b.key) { var a = b.a0 + b.w * t; bx = b.r * Math.cos(a); by = -b.r * Math.sin(a); }
      var dx = bx - x, dy = by - y, d2 = dx * dx + dy * dy + 25, d = Math.sqrt(d2), f = b.mu / (d2 * d);
      ax += dx * f; ay += dy * f;
    }
    out[0] = ax; out[1] = ay;
  }
  var A = [0, 0];
  function stepState(s, t, h) {
    accel(s.x, s.y, t, A); s.vx += A[0] * h; s.vy += A[1] * h; s.x += s.vx * h; s.y += s.vy * h;
  }
  function targetPos(t) {
    for (var i = 0; i < bodies.length; i++) if (bodies[i].target) {
      var b = bodies[i]; if (!b.key) return { x: b.x, y: b.y, size: b.size };
      var a = b.a0 + b.w * t; return { x: b.r * Math.cos(a), y: -b.r * Math.sin(a), size: b.size };
    }
    return null;
  }
  function hitBody(s, t) {
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i]; if (b.target || (b.key === "earth" && !m.moon && t < 1.5)) continue;
      var bx = b.x, by = b.y; if (b.key) { var a = b.a0 + b.w * t; bx = b.r * Math.cos(a); by = -b.r * Math.sin(a); }
      if (Math.hypot(bx - s.x, by - s.y) < (b.sun ? 16 : b.size + 2)) return b;
    }
    return null;
  }
  var TMAX = 16, H_STEP = 1 / 240;
  /* simulate a whole trip: used for the dotted preview and to judge a launch */
  function simulate(burn) {
    var s = { x: ship.x0, y: ship.y0, vx: ship.vx0 + burn.x, vy: ship.vy0 + burn.y }, t = 0, pts = [], best = 1e9, bestT = 0, hit = false, crash = null, k = 0;
    while (t < TMAX) {
      stepState(s, t, H_STEP); t += H_STEP; k++;
      if (k % 6 === 0) pts.push(s.x, s.y);
      var tp = targetPos(t), d = Math.hypot(tp.x - s.x, tp.y - s.y);
      if (d < best) { best = d; bestT = t; }
      if (d < m.cap) { hit = true; pts.push(s.x, s.y); break; }
      var hb = hitBody(s, t); if (hb) { crash = hb; break; }
      if (Math.hypot(s.x, s.y) > cam.R * 2.2) break;
    }
    return { pts: pts, hit: hit, t: t, best: best, bestT: bestT, crash: crash, apo: 0 };
  }
  function burnVec() { var L = Math.hypot(aim.x, aim.y); if (L > m.budget) return { x: aim.x / L * m.budget, y: aim.y / L * m.budget }; return { x: aim.x, y: aim.y }; }
  function preview() { pv = simulate(burnVec()); }

  /* ---------- flight ---------- */
  function launch() {
    var b = burnVec(), dv = Math.hypot(b.x, b.y);
    if (dv < 1) { api.say("Drag first to aim the burn."); tip("Drag to aim the burn, then let go"); return; }
    ghost = { x: aim.x, y: aim.y };
    flight = { s: { x: ship.x0, y: ship.y0, vx: ship.vx0 + b.x, vy: ship.vy0 + b.y }, t: 0, dv: dv, best: 1e9, flame: 0.6 };
    trail = []; st = "fly"; api.sfx("tap"); api.buzz(20);
    var sp = { x: sx(ship.x0), y: sy(ship.y0) }; c.burst(sp.x, sp.y, { n: 18, colors: ["#ffb02e", "#ff6b4a", "#ffffff"], speed: 160 });
  }
  function update(dt) {
    tAll += dt;
    if (tipT > 0) tipT -= dt;
    if (st === "fly") {
      var n = Math.ceil(dt * m.warp / H_STEP), f = flight;
      for (var i = 0; i < n && st === "fly"; i++) {
        stepState(f.s, f.t, H_STEP); f.t += H_STEP;
        var tp = targetPos(f.t), d = Math.hypot(tp.x - f.s.x, tp.y - f.s.y);
        if (d < f.best) f.best = d;
        if (d < m.cap) { arrive(); break; }
        var hb = hitBody(f.s, f.t); if (hb) { miss(hb.sun ? "You fell into the Sun." : "You crashed into " + hb.name + "."); break; }
        if (Math.hypot(f.s.x, f.s.y) > cam.R * 2.2 || f.t > TMAX) { miss(); break; }
      }
      if (st === "fly" && (trail.length === 0 || Math.hypot(trail[trail.length - 2] - f.s.x, trail[trail.length - 1] - f.s.y) > 3)) trail.push(f.s.x, f.s.y);
      f.flame = Math.max(0, f.flame - dt);
      bodies.forEach(function (b) { if (b.key) place(b, f.t); });
    } else if (st === "orbit") {
      result.t += dt; var tpp = targetPos(flight.t), a = result.t * 4;
      flight.s.x = tpp.x + Math.cos(a) * (tpp.size + 12); flight.s.y = tpp.y + Math.sin(a) * (tpp.size + 12);
      if (result.t > 1.3 && !result.shown) { result.shown = true; showEnd(); }
    } else if (st === "missed") {
      result.t += dt; if (result.t > 1.6) { setupKeepAim(); }
    } else if (st === "aim") {
      bodies.forEach(function (b) { if (b.key) place(b, 0); });
    }
  }
  function setupKeepAim() { var g = aim; setup(); aim = g; preview(); }
  function arrive() {
    st = "orbit"; result = { t: 0 }; var tp = targetPos(flight.t);
    c.burst(sx(tp.x), sy(tp.y), { n: 40, colors: ["#7cf2b0", "#ffd166", "#ffffff"], speed: 240 });
    api.sfx("win"); api.callout(m.moon ? "Moon orbit!" : PL[m.target].name + " orbit!", "perfect"); api.pop();
  }
  function miss(why) {
    st = "missed"; result = { t: 0 };
    var km = flight.best * m.kmPerPx, far = km > 1e6 ? (km / 1e6).toFixed(1) + " million km" : Math.round(km / 1000) * 1000 > 0 ? Math.round(km / 1000).toLocaleString("en-US") + " thousand km" : Math.round(km) + " km";
    api.sfx("bad"); api.buzz(30);
    note(why || ("Missed by " + far + ". Adjust the burn and try again."), 2600);
  }
  function showEnd() {
    var dv = flight.dv, kms = dv * m.kms, ratio = dv / m.par, stars2 = ratio <= 1.12 ? 3 : ratio <= 1.4 ? 2 : 1;
    var rec = T.record(li, stars2), nx = T.next(li), prev = api.save("dv-" + m.key);
    if (prev == null || kms < prev) api.save("dv-" + m.key, +kms.toFixed(2));
    api.best.set(totalStars(), "\u2605 " + totalStars(), "max");
    api.finish({ title: m.moon ? "In orbit around the Moon!" : "Arrived at " + PL[m.target].name + "!", stars: stars2, rec: rec, level: m.name, score: kms.toFixed(1) + " km/s",
      html: "<p>Your burn: <b>" + kms.toFixed(1) + " km/s</b>." + (m.moon ? "" : " The orbits here are squeezed together, so real burns are bigger.") +
        (prev != null && kms >= prev ? " Your best here: " + prev.toFixed(1) + " km/s." : "") + "</p><p>" + m.fact + "</p>",
      newBest: prev != null && kms < prev,
      near: stars2 < 3 ? "Use less fuel for 3 stars: about " + (m.par * 1.12 * m.kms).toFixed(1) + " km/s or less." : "",
      next: nx >= 0 ? function () { li = nx; ghost = null; setup(); intro(); } : null, retry: function () { setup(); }, levels: showMap });
  }
  function totalStars() { return T.levels.reduce(function (a, l) { return a + T.stars(l.i); }, 0); }

  /* ---------- drawing ---------- */
  var starsBg = [];
  (function () { var r = 11; function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647; } for (var i = 0; i < 140; i++) starsBg.push([rnd() * W, rnd() * H, rnd()]); })();
  var msg = null, tipText = "", tipT = 0;
  function note(t, ms) { msg = { t: t, until: performance.now() + (ms || 2400) }; api.say(t); }
  function tip(t) { tipText = t; tipT = 3; }
  function ui() { var r = c.cv.getBoundingClientRect(); return 1 / Math.min(1, (r.width || W) / W); }
  function draw() {
    c.begin("#060b1a");
    starsBg.forEach(function (s) { ctx.globalAlpha = 0.25 + 0.5 * s[2] * (0.7 + 0.3 * Math.sin(tAll * 2 + s[0])); ctx.fillStyle = "#fff"; ctx.fillRect(s[0], s[1], 1.6, 1.6); });
    ctx.globalAlpha = 1;
    /* orbits */
    bodies.forEach(function (b) {
      if (!b.key) return;
      ctx.strokeStyle = b.target ? "rgba(124,242,176,.45)" : "rgba(255,255,255,.14)"; ctx.lineWidth = b.target ? 1.6 : 1; ctx.setLineDash([3, 6]);
      ctx.beginPath(); ctx.arc(sx(0), sy(0), b.r * cam.s, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    });
    if (m.moon) { ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.arc(sx(0), sy(0), R0 * cam.s, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    /* bodies */
    var U = ui();
    bodies.forEach(function (b) {
      var x = sx(b.x), y = sy(b.y), r = Math.max(4, b.size * Math.min(1.4, cam.s * 1.6));
      if (b.sun || b.name === "Earth" && m.moon) {
        var g = ctx.createRadialGradient(x, y, 2, x, y, r * 3); g.addColorStop(0, b.sun ? "rgba(255,210,80,.9)" : "rgba(80,160,255,.6)"); g.addColorStop(1, "rgba(255,180,40,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3, 0, 7); ctx.fill();
      }
      ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      if (b.ring) { ctx.strokeStyle = "rgba(240,213,140,.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, r * 1.9, r * 0.6, -0.3, 0, 7); ctx.stroke(); }
      if (b.target) {
        ctx.strokeStyle = "rgba(124,242,176," + (0.5 + 0.3 * Math.sin(tAll * 4)) + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, m.cap * cam.s, 0, 7); ctx.stroke();
      }
      ctx.fillStyle = b.target ? "#7cf2b0" : "rgba(255,255,255,.75)"; ctx.font = (b.target ? "700 " : "600 ") + Math.round(13 * U) + "px Inter, sans-serif"; ctx.textAlign = "center";
      if (!b.sun) ctx.fillText(b.name, x, y - r - 8);
    });
    /* aiming: the dotted path and the burn arrow */
    if (st === "aim" && pv) {
      var n = Math.floor(pv.pts.length / 2 * (m.preview < 1 && !pv.hit ? m.preview : m.preview)), i;
      ctx.fillStyle = pv.hit ? "#7cf2b0" : "rgba(255,255,255,.8)";
      for (i = 0; i < n; i += 2) { ctx.globalAlpha = Math.max(0.2, 1 - i / (n + 1) * 0.7); ctx.beginPath(); ctx.arc(sx(pv.pts[2 * i]), sy(pv.pts[2 * i + 1]), 1.8 * U, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (m.moving && pv.bestT && m.preview >= 1) { var tg = targetPos(pv.bestT); ctx.strokeStyle = "rgba(124,242,176,.5)"; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(sx(tg.x), sy(tg.y), 10, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      var b2 = burnVec(), L = Math.hypot(b2.x, b2.y);
      if (L > 0.5) {
        var ax = sx(ship.x0), ay = sy(ship.y0), k2 = 0.3 * Math.min(W, H) / m.budget, ex = ax + b2.x * k2, ey = ay + b2.y * k2;
        ctx.strokeStyle = "#ffb02e"; ctx.fillStyle = "#ffb02e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke();
        var an = Math.atan2(ey - ay, ex - ax); ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - 11 * Math.cos(an - 0.4), ey - 11 * Math.sin(an - 0.4)); ctx.lineTo(ex - 11 * Math.cos(an + 0.4), ey - 11 * Math.sin(an + 0.4)); ctx.fill();
      }
      /* which way the ship is already moving */
      var vx0 = ship.vx0, vy0 = ship.vy0, vl = Math.hypot(vx0, vy0), px = sx(ship.x0), py = sy(ship.y0);
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + vx0 / vl * 34, py + vy0 / vl * 34); ctx.stroke(); ctx.setLineDash([]);
    }
    /* trail and ship */
    if (trail.length > 2) {
      ctx.strokeStyle = "rgba(255,176,46,.7)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx(trail[0]), sy(trail[1]));
      for (var j = 2; j < trail.length; j += 2) ctx.lineTo(sx(trail[j]), sy(trail[j + 1])); ctx.stroke();
    }
    var S = st === "aim" ? { x: ship.x0, y: ship.y0, vx: ship.vx0, vy: ship.vy0 } : flight.s;
    drawShip(sx(S.x), sy(S.y), Math.atan2(S.vy, S.vx), st === "fly" && flight.flame > 0);
    /* top bar: fuel and burn */
    var b3 = burnVec(), used = st === "aim" ? Math.hypot(b3.x, b3.y) : flight ? flight.dv : 0, fr = used / m.budget, bw = Math.min(240, W - 40);
    ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fillRect(20, 16, bw, 9 * U);
    ctx.fillStyle = fr > 0.95 ? "#ff6b6b" : "#ffb02e"; ctx.fillRect(20, 16, bw * Math.min(1, fr), 9 * U);
    ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.font = "600 " + Math.round(13 * U) + "px Inter, sans-serif"; ctx.textAlign = "left";
    ctx.fillText("Burn " + (used * m.kms).toFixed(1) + " km/s of " + (m.budget * m.kms).toFixed(1), 20, 16 + 27 * U);
    if (st === "aim" && pv && pv.hit && m.preview >= 1) { ctx.fillStyle = "#7cf2b0"; ctx.textAlign = "right"; ctx.font = "700 " + Math.round(14 * U) + "px Inter, sans-serif"; ctx.fillText("On target! Let go to launch", W - 20, 16 + 27 * U); }
    if (tipT > 0 && tipText) { ctx.globalAlpha = Math.min(1, tipT); ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.textAlign = "center"; ctx.font = "700 " + Math.round(15 * U) + "px Inter, sans-serif"; ctx.fillText(tipText, W / 2, H - 24 * U); ctx.globalAlpha = 1; }
    if (msg && performance.now() < msg.until) {
      ctx.font = "600 " + Math.round(15 * U) + "px Inter, sans-serif"; ctx.textAlign = "center";
      var tw = Math.min(W - 30, ctx.measureText(msg.t).width + 30), hh = 34 * U;
      ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(W / 2 - tw / 2, H - hh - 50 * U, tw, hh, hh / 2) : ctx.rect(W / 2 - tw / 2, H - hh - 50 * U, tw, hh); ctx.fill();
      ctx.fillStyle = "#0b1730"; ctx.fillText(msg.t, W / 2, H - hh - 50 * U + hh * 0.66, W - 40);
    }
  }
  function drawShip(x, y, a, flame) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    if (flame) { ctx.fillStyle = "#ffb02e"; ctx.beginPath(); ctx.moveTo(-7, -3); ctx.lineTo(-18 - Math.random() * 6, 0); ctx.lineTo(-7, 3); ctx.fill(); }
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-7, -5); ctx.lineTo(-4, 0); ctx.lineTo(-7, 5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function hud() {
    var b = api.save("dv-" + m.key);
    api.hud("<span><b>" + T.label(li) + "</b></span><span>" + m.name + "</span>" + (b != null ? "<span>Best <b>" + b.toFixed(1) + " km/s</b></span>" : ""));
  }

  /* ---------- input: drag anywhere to aim, let go to launch ---------- */
  api.on(c.cv, "pointerdown", function (e) {
    e.preventDefault(); c.cv.focus({ preventScroll: true });
    if (st !== "aim") return;
    var p = c.pt(e); drag = { x: p.x, y: p.y, ax: aim.x, ay: aim.y, moved: false };
    try { c.cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
  });
  api.on(c.cv, "pointermove", function (e) {
    if (!drag || st !== "aim") return;
    var p = c.pt(e), k = m.budget / (0.42 * Math.min(W, H));
    aim = { x: drag.ax + (p.x - drag.x) * k, y: drag.ay + (p.y - drag.y) * k };
    var L = Math.hypot(aim.x, aim.y); if (L > m.budget) { aim.x *= m.budget / L; aim.y *= m.budget / L; }
    if (Math.hypot(p.x - drag.x, p.y - drag.y) > 6) drag.moved = true;
    preview();
  });
  api.on(c.cv, "pointerup", function () {
    if (!drag) return; var moved = drag.moved; drag = null;
    if (st === "aim" && (moved || Math.hypot(aim.x, aim.y) > 1)) launch();
  });
  api.on(window, "keydown", function (e) {
    if (api.view.querySelector(".stage-msg")) return;
    var a = document.activeElement; if (a && a !== c.cv && a !== document.body && /^(BUTTON|A|INPUT|TEXTAREA|SUMMARY|SELECT)$/.test(a.tagName)) return;
    if (st !== "aim") return;
    var step2 = e.shiftKey ? 0.2 : 1;
    if (e.key === "ArrowUp") aim.y -= step2; else if (e.key === "ArrowDown") aim.y += step2;
    else if (e.key === "ArrowLeft") aim.x -= step2; else if (e.key === "ArrowRight") aim.x += step2;
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); launch(); return; } else return;
    e.preventDefault(); preview();
  });
  function intro() {
    api.overlay("<h3>" + m.name + "</h3><p>" + m.hint + "</p>", [{ label: "Aim", primary: true, onClick: function () { c.cv.focus({ preventScroll: true }); if (!shownTip) { shownTip = true; tip("Drag anywhere to aim, let go to launch"); } } }, { label: "Missions", onClick: showMap }]);
  }
  function showMap() { T.map(li, function (i) { li = i; ghost = null; setup(); intro(); }); }
  api.info("<p>Drag anywhere on the screen to aim one engine burn: the orange arrow shows its direction and size, and the dotted line shows where gravity will take you. Let go to launch. The faint dashed line from the rocket shows the way you are already moving.</p>" +
    "<p>Speeding up along your orbit takes you outward; slowing down drops you inward. Use as little fuel as you can for 3 stars. Distances are squeezed so every planet fits on the screen, but the physics is real gravity. Keyboard: arrows aim, <kbd>Space</kbd> launches.</p>");
  api.controls([
    { label: "Reset aim", onClick: function () { ghost = null; aim = { x: 0, y: 0 }; if (st !== "aim") setup(); preview(); } },
    { label: "Missions", onClick: showMap }
  ]);
  return {
    start: function () { setup(); intro(); api.loop(function (dt) { update(Math.min(dt, 0.05)); draw(); }); },
    stop: function () {},
    debug: {
      W: W, H: H, missions: MIS, track: T,
      setLevel: function (i) { li = i; ghost = null; setup(); }, setAim: function (x, y) { aim = { x: x, y: y }; preview(); return pv; },
      sim: function (x, y) { return simulate({ x: x, y: y }); },
      phase: function (k, a0, mu) { var b = byKey(k); if (a0 != null) b.a0 = a0; if (mu != null) b.mu = mu * MU; place(b, 0); return { a0: b.a0, w: b.w, mu: b.mu / MU }; }, launch: launch, update: update, draw: draw,
      state: function () { return { st: st, li: li, aim: aim, pv: pv && { hit: pv.hit, best: pv.best, t: pv.t }, flight: flight && { t: flight.t, dv: flight.dv, best: flight.best }, ship: { x: ship.x0, y: ship.y0, vx: ship.vx0, vy: ship.vy0 } }; }
    }
  };
});
