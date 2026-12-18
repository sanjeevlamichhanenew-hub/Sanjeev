/* Gear Merge: tap a column to drop a gear. Gears of the same size that touch merge into a bigger one,
   and the merges can set off chain reactions. Make the biggest gear you can before the rack fills up.
   Just for fun: no engineering needed. */
PG.register("gear-merge", function (api) {
  "use strict";
  var vw = api.view.clientWidth || 600, vh = api.view.clientHeight || 640;
  var H = 660, W = Math.round(Math.max(400, Math.min(820, H * (vw - 20) / Math.max(240, vh - 20))));
  var c = api.canvas(W, H), ctx = c.ctx;
  var MODES = [
    { key: "workshop", name: "Workshop", cols: 6, rows: 7, stars: [6, 8, 10], note: "A big rack. Merge gears and watch the chains roll." },
    { key: "factory", name: "Factory", cols: 5, rows: 6, stars: [7, 9, 10], note: "A smaller rack, so plan where each gear lands." },
    { key: "plant", name: "Power plant", cols: 4, rows: 6, stars: [7, 8, 10], note: "Only four columns. Every drop counts." }
  ];
  var T = api.track({ seq: true, tiers: MODES.map(function (m) { return { name: m.name, need: 1, note: m.note, levels: [{ key: m.key, name: m.name }] }; }) });
  var li = T.resume(), M = MODES[li];
  var COLS = ["#9aa7b8", "#2fb4ff", "#3ccf7a", "#ffb02e", "#ff6b4a", "#a374ff", "#ff5fa8", "#18c7b8", "#ffd23f", "#e0483e", "#5b6cff", "#ffffff", "#ffd700"];

  /* ---------- layout ---------- */
  var TOP = 150, cs, bx, by, bw, bh;
  function layout() {
    cs = Math.floor(Math.min((W - 36) / M.cols, (H - TOP - 26) / M.rows, 92));
    bw = cs * M.cols; bh = cs * M.rows; bx = Math.round((W - bw) / 2); by = TOP + Math.round((H - TOP - 16 - bh) / 2) + bh; /* by = bottom edge */
  }

  /* ---------- gear sprites, drawn once per size ---------- */
  var spr = {}, sprCs = 0;
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var m = function (v) { return Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); };
    return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")";
  }
  function gearSprite(v) {
    if (sprCs !== cs) { spr = {}; sprCs = cs; }
    if (spr[v]) return spr[v];
    var s = c.scale(), d = cs, cv = document.createElement("canvas");
    cv.width = Math.ceil(d * s); cv.height = Math.ceil(d * s);
    var x = cv.getContext("2d"); x.setTransform(s, 0, 0, s, 0, 0); x.translate(d / 2, d / 2);
    var col = COLS[Math.min(v, COLS.length) - 1] || "#ffffff", R = d * (0.34 + Math.min(v, 12) * 0.007), teeth = 6 + Math.min(v, 10) * 2, tl = d * 0.07;
    x.beginPath();
    for (var i = 0; i < teeth * 2; i++) {
      var a0 = i / (teeth * 2) * Math.PI * 2, a1 = (i + 1) / (teeth * 2) * Math.PI * 2, rr = i % 2 ? R - tl : R;
      x.arc(0, 0, rr, a0, a1);
    }
    x.closePath();
    var gr = x.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R);
    gr.addColorStop(0, shade(col, 0.35)); gr.addColorStop(1, shade(col, -0.18));
    x.fillStyle = gr; x.fill(); x.lineWidth = 2; x.strokeStyle = shade(col, -0.4); x.stroke();
    x.beginPath(); x.arc(0, 0, R * 0.62, 0, 6.283); x.fillStyle = "rgba(0,0,0,.14)"; x.fill();
    x.beginPath(); x.arc(0, 0, R * 0.5, 0, 6.283); x.fillStyle = shade(col, 0.15); x.fill();
    x.fillStyle = v >= 12 ? "#7a5a00" : "#13243a"; x.font = "800 " + Math.round(d * (v >= 10 ? 0.3 : 0.34)) + "px system-ui, sans-serif";
    x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(String(v), 0, 1);
    spr[v] = cv; return cv;
  }
  c.onfit = function () { spr = {}; sprCs = 0; };

  /* ---------- state ---------- */
  var grid, gears, dying, floats, pending, st, cur, nxt, top, score, chain, bestChain, merges, delay, hover, tip, tipT, shownTips, starShown, overT, tAll;
  shownTips = api.save("tips") || {};
  function spawnLevel() { var hi = Math.max(2, Math.min(6, top - 2)), r = Math.random(); return 1 + Math.floor(Math.pow(r, 1.6) * hi); }
  function newRound() {
    M = MODES[li]; layout();
    grid = []; for (var i = 0; i < M.cols; i++) grid.push([]);
    gears = []; dying = []; floats = []; pending = [];
    st = "idle"; top = 1; score = 0; chain = 0; bestChain = 0; merges = 0; delay = 0; hover = Math.floor(M.cols / 2); tAll = 0; overT = 0;
    cur = 1; nxt = 1 + (Math.random() < 0.5 ? 1 : 0);
    starShown = [0, 0, 0];
    tip = api.save("played") ? "" : "Tap a column to drop the gear"; tipT = 99;
    api.clearOverlay(); hud();
  }
  function tipOnce(k, t) { if (shownTips[k]) return; shownTips[k] = 1; api.save("tips", shownTips); tip = t; tipT = 3; }
  function cx(col) { return bx + (col + 0.5) * cs; }
  function cy(row) { return by - (row + 0.5) * cs; }
  function free() { var n = 0; grid.forEach(function (g) { n += M.rows - g.length; }); return n; }

  function drop(col) {
    if (st !== "idle") return;
    if (col == null) col = hover;
    col = Math.max(0, Math.min(M.cols - 1, col)); hover = col;
    if (grid[col].length >= M.rows) { api.sfx("bad"); api.buzz(30); tip = "That column is full"; tipT = 1.6; return; }
    if (!api.save("played")) { api.save("played", 1); tip = ""; }
    var g = { v: cur, c: col, r: grid[col].length, x: cx(col), y: TOP - cs * 0.2, vy: 0, sc: 1, rot: Math.random() * 6 };
    grid[col].push(g); gears.push(g);
    cur = nxt; nxt = spawnLevel();
    pending = [g]; chain = 0; st = "busy"; delay = 0;
    api.sfx("tap");
  }
  /* one merge at a time, so every step of a chain reaction can be seen and heard */
  function step() {
    while (pending.length) {
      var g = pending.shift();
      if (gears.indexOf(g) < 0) continue;
      var nb = [];
      [[g.c - 1, g.r], [g.c + 1, g.r], [g.c, g.r - 1], [g.c, g.r + 1]].forEach(function (q) {
        var o = grid[q[0]] && grid[q[0]][q[1]]; if (o && o.v === g.v) nb.push(o);
      });
      if (!nb.length) continue;
      /* merge: the neighbours fly into this gear, and it grows by one size for each of them */
      chain++; merges++; bestChain = Math.max(bestChain, chain);
      var nv = g.v + nb.length, pts = Math.pow(2, nv) * chain;
      nb.forEach(function (o) {
        dying.push({ v: o.v, x: o.x, y: o.y, tx: g.x, ty: g.y, t: 0, rot: o.rot });
        grid[o.c].splice(grid[o.c].indexOf(o), 1); gears.splice(gears.indexOf(o), 1);
      });
      g.v = nv; g.sc = 1.45; score += pts;
      c.burst(g.x, g.y, { n: 12 + chain * 6 + nv * 2, colors: [COLS[Math.min(nv, COLS.length) - 1], "#ffffff", "#ffe14d"], speed: 200 + chain * 40 });
      floats.push({ x: g.x, y: g.y - cs * 0.3, t: 0, txt: "+" + pts, col: "#ffe14d", big: chain >= 2 });
      api.sfx("combo", merges % 3 + chain * 2); api.buzz(10 + chain * 4);
      if (chain === 2) api.callout("Chain!", "good");
      else if (chain === 3) api.callout("Chain \u00d73!", "great");
      else if (chain >= 4) { api.callout("Mega chain \u00d7" + chain + "!", "epic"); api.shake(); }
      if (chain >= 2) api.pop();
      if (nv > top) {
        top = nv;
        var si = -1;
        for (var k = 0; k < 3; k++) if (!starShown[k] && top >= M.stars[k]) { starShown[k] = 1; si = k; }
        if (si >= 0) { floats.push({ x: W / 2, y: TOP + 40, t: 0, txt: "\u2605 " + (si + 1) + " star" + (si ? "s" : ""), col: "#ffd34d", big: true, scr: true }); api.sfx("unlock"); api.confetti(si === 2 ? 90 : 40); }
        else if (nv >= 4 && chain < 2) api.callout("Size " + nv + " gear!", nv >= 8 ? "perfect" : "great");
      }
      /* gravity: everything above a gap drops, and anything that moves gets checked again */
      grid.forEach(function (col, ci) { col.forEach(function (o, ri) { if (o.r !== ri) { o.r = ri; pending.push(o); } o.c = ci; }); });
      pending.unshift(g);
      delay = 0.16;
      hud();
      return;
    }
    /* settled */
    st = "idle";
    if (chain >= 3) tipOnce("chain", "Chains score extra. Line up sizes to set them off");
    var f = free();
    if (!f) { st = "over"; overT = 0; api.sfx("bad"); api.buzz([30, 30, 60]); return; }
    if (f <= M.cols) tipOnce("full", "Nearly full! Merge to make room");
  }

  /* ---------- update ---------- */
  function update(dt) {
    dt = Math.min(dt, 0.05); tAll += dt;
    var moving = false;
    gears.forEach(function (g) {
      var tx = cx(g.c), ty = cy(g.r);
      g.x += (tx - g.x) * Math.min(1, dt * 18);
      if (g.y < ty - 0.5) { g.vy += 4200 * dt; g.y = Math.min(ty, g.y + g.vy * dt); moving = true; if (g.y >= ty) { g.vy = 0; g.sc = Math.max(g.sc, 1.12); } }
      else { g.y = ty; g.vy = 0; }
      g.sc += (1 - g.sc) * Math.min(1, dt * 10);
      g.rot += dt * 0.25;
    });
    for (var i = dying.length - 1; i >= 0; i--) { var d = dying[i]; d.t += dt; if (d.t > 0.16) dying.splice(i, 1); }
    for (i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t > 1.1) floats.splice(i, 1); }
    if (tipT > 0 && tipT < 90) tipT -= dt;
    if (st === "busy" && !moving) { delay -= dt; if (delay <= 0) step(); }
    if (st === "over") { overT += dt; if (overT > 0.9) { st = "done"; showEnd(); } }
  }

  /* ---------- draw ---------- */
  function draw() {
    c.begin();
    var bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#1b2a4a"); bg.addColorStop(1, "#0e1628");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    /* rack */
    ctx.fillStyle = "rgba(255,255,255,.05)"; ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bx - 8, by - bh - 8, bw + 16, bh + 16, 14) : ctx.rect(bx - 8, by - bh - 8, bw + 16, bh + 16); ctx.fill();
    for (var ci = 0; ci < M.cols; ci++) {
      var full = grid[ci].length >= M.rows;
      ctx.fillStyle = ci === hover && st === "idle" ? (full ? "rgba(255,80,90,.16)" : "rgba(127,240,255,.10)") : ci % 2 ? "rgba(255,255,255,.025)" : "rgba(255,255,255,.045)";
      ctx.fillRect(bx + ci * cs, by - bh, cs, bh);
    }
    /* danger line when nearly full */
    var f = free();
    if (f <= M.cols && st !== "done") { ctx.fillStyle = "rgba(255,80,90," + (0.25 + 0.2 * Math.sin(tAll * 8)) + ")"; ctx.fillRect(bx - 8, by - bh - 10, bw + 16, 4); }
    /* gears */
    function put(v, x, y, s, rot, a) {
      var im = gearSprite(v), d = cs * s;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(Math.sin(rot) * 0.15); ctx.drawImage(im, -d / 2, -d / 2, d, d); ctx.restore();
    }
    gears.forEach(function (g) { put(g.v, g.x, g.y, g.sc, g.rot, 1); });
    dying.forEach(function (d) { var k = d.t / 0.16; put(d.v, d.x + (d.tx - d.x) * k, d.y + (d.ty - d.y) * k, 1 - k * 0.5, d.rot, 1 - k * 0.6); });
    /* the gear in hand, above the column you will drop into */
    if (st === "idle") { put(cur, cx(hover), TOP - cs * 0.15 + Math.sin(tAll * 4) * 3, 0.9, tAll, 1); }
    /* top bar: score, next gear, biggest gear and the next-star bar */
    ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = "800 40px system-ui, sans-serif";
    ctx.fillText(String(score), W / 2, 50);
    var s = M.stars, got = 0; while (got < 3 && top >= s[got]) got++;
    var lo = got ? s[got - 1] : 1, hi = got < 3 ? s[got] : s[2], fr = got < 3 ? Math.max(0, (top - lo) / (hi - lo)) : 1, barW = 130;
    ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fillRect(W / 2 - barW / 2, 62, barW, 6);
    ctx.fillStyle = "#ffd34d"; ctx.fillRect(W / 2 - barW / 2, 62, barW * fr, 6);
    ctx.font = "600 13px system-ui, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.fillText("\u2605\u2605\u2605".slice(0, got) + "\u2606\u2606\u2606".slice(got) + (got < 3 ? "  Make a size " + s[got] : "  All stars!"), W / 2, 86);
    ctx.textAlign = "left"; ctx.font = "600 12px system-ui, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.7)";
    ctx.fillText("Biggest", 16, 26); ctx.textAlign = "right"; ctx.fillText("Next", W - 16, 26);
    put(top, 36, 56, 46 / cs, 0, 1);
    put(nxt, W - 36, 56, 46 / cs, 0, 1);
    /* floating text */
    floats.forEach(function (fl) {
      var a = 1 - fl.t / 1.1, y = fl.y - fl.t * 46;
      ctx.globalAlpha = Math.max(0, a); ctx.textAlign = "center"; ctx.font = (fl.big ? "800 26px" : "800 18px") + " system-ui, sans-serif";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(10,15,35,.6)"; ctx.strokeText(fl.txt, fl.x, y); ctx.fillStyle = fl.col; ctx.fillText(fl.txt, fl.x, y);
    });
    ctx.globalAlpha = 1;
    if (tip && tipT > 0) {
      var ty = TOP + 30;
      ctx.font = "700 16px system-ui, sans-serif"; var tw = ctx.measureText(tip).width + 30;
      ctx.globalAlpha = Math.min(1, tipT) * (0.85 + 0.15 * Math.sin(tAll * 5)); ctx.fillStyle = "rgba(10,15,35,.8)";
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(W / 2 - tw / 2, ty - 22, tw, 34, 17) : ctx.rect(W / 2 - tw / 2, ty - 22, tw, 34); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(tip, W / 2, ty);
      ctx.globalAlpha = 1;
    }
  }
  function hud() {
    var b = api.save("best-" + M.key) || 0;
    api.hud("<span><b>" + M.name + "</b></span><span>Score <b>" + score + "</b></span><span>Best <b>" + Math.max(b, score) + "</b></span>");
  }
  function showEnd() {
    var s = M.stars, stars = 0;
    for (var k = 0; k < 3; k++) if (top >= s[k]) stars = k + 1;
    var rec = stars ? T.record(li, stars) : null, nx = T.next(li), prev = api.save("best-" + M.key) || 0;
    if (score > prev) api.save("best-" + M.key, score);
    api.best.set(score, score + " points", "max");
    api.say("The rack is full. Score " + score + ". Biggest gear size " + top + ".");
    api.finish({
      title: stars ? (stars === 3 ? "Master builder!" : "Great merging!") : (top >= s[0] - 1 ? "So close!" : "Nice try!"), stars: stars || null, rec: rec, level: M.name, score: score + " points",
      count: score, countLabel: "points", newBest: score > prev && prev > 0,
      html: "<p>Biggest gear: size " + top + ". Longest chain: " + bestChain + "." + (score <= prev ? " Your best in " + M.name + ": " + prev + " points." : "") + "</p>",
      near: stars < 3 ? "Make a size " + s[stars] + " gear for " + (stars ? "the next star" : "your first star") + "." : "",
      next: stars && nx >= 0 ? function () { li = nx; newRound(); } : null,
      retry: newRound,
      levels: showMap
    });
  }
  function showMap() { T.map(li, function (i) { li = i; newRound(); }); }

  /* ---------- input: tap a column, or move with the arrow keys and drop with Space ---------- */
  function colAt(e) { var p = c.pt(e); return Math.floor((p.x - bx) / cs); }
  api.on(c.cv, "pointermove", function (e) { if (e.pointerType === "touch") return; var k = colAt(e); if (k >= 0 && k < M.cols) hover = k; });
  api.on(c.cv, "pointerdown", function (e) { e.preventDefault(); c.cv.focus({ preventScroll: true }); var k = colAt(e); drop(Math.max(0, Math.min(M.cols - 1, k))); });
  api.on(window, "keydown", function (e) {
    if (api.view.querySelector(".stage-msg")) return;
    var a = document.activeElement; if (a && a !== c.cv && a !== document.body && /^(BUTTON|A|INPUT|TEXTAREA|SUMMARY|SELECT)$/.test(a.tagName)) return;
    if (e.key === "ArrowLeft") { hover = Math.max(0, hover - 1); e.preventDefault(); }
    else if (e.key === "ArrowRight") { hover = Math.min(M.cols - 1, hover + 1); e.preventDefault(); }
    else if (e.key === " " || e.key === "Enter" || e.key === "ArrowDown") { e.preventDefault(); drop(); }
  });
  api.info("<p>Tap a column (or use the arrow keys and <kbd>Space</kbd>) to drop the gear. Two gears of the same size that touch merge into a bigger one, and three make it jump two sizes. Merges can set off chains for extra points. The round ends when the rack is full.</p>");
  api.controls([
    { label: "Modes", onClick: showMap },
    { label: "Restart", onClick: newRound }
  ]);
  return {
    start: function () { newRound(); api.loop(function (dt) { update(dt); draw(); }); },
    theme: function () { spr = {}; },
    stop: function () {},
    debug: {
      W: W, H: H, track: T, modes: MODES,
      state: function () { return { st: st, score: score, top: top, cur: cur, nxt: nxt, chain: chain, bestChain: bestChain, free: free(), li: li, tip: tip, grid: grid.map(function (col) { return col.map(function (g) { return g.v; }); }) }; },
      drop: drop, setCur: function (v) { cur = v; },
      settle: function () { for (var i = 0; i < 400 && st === "busy"; i++) update(0.05); },
      setLevel: function (i) { li = i; newRound(); }, newRound: newRound, update: update, draw: draw, end: function () { st = "done"; showEnd(); }
    }
  };
});
