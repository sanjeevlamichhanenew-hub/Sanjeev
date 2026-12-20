/* Hot Press: hold to pump the bottle jack. Keep pressure and platen temperature in the green zone until the panel cures, without overheating the oil. */
PG.register("hot-press", function (api) {
  "use strict";
  var vw = api.view.clientWidth || 900, vh = api.view.clientHeight || 560, portrait = vh > vw * 1.1;
  var W = portrait ? 580 : 900, H = portrait ? 1030 : 560, FS = portrait ? 1.4 : 1;
  function fz(n) { return Math.round(n * FS); }
  var c = api.canvas(W, H), ctx = c.ctx;
  /* game values, loosely inspired by the project (not process data) */
  var ROUNDS = [
    { name: "Urea formaldehyde", Pz: 6, Tz: 125, base: 49, real: 45.97 },
    { name: "Poly synthetic resin", Pz: 4.5, Tz: 105, base: 40 },
    { name: "Solvent-based adhesive", Pz: 7, Tz: 90, base: 34 }
  ];
  var PT = 0.7, TT = 12, OIL_MAX = 65;
  var ri, s, hold = false, results = [], col = {};
  function colors() { col = { bg: api.color("surface"), ink: api.color("ink"), muted: api.color("muted"), line: api.color("line"), acc: api.color("accent"), s2: api.color("surface-2") }; }
  function newRound(i) {
    ri = i; hold = false;
    s = { P: 0, T: 45, oil: 35, cure: 0, q: 0, qn: 0, phase: "ready", t: 0, utm: 0, strength: 0 };
    api.clearOverlay();
    var r = ROUNDS[i];
    api.overlay("<h3>Panel " + (i + 1) + " of 3</h3><p>Adhesive: <b>" + r.name + "</b></p><p>Hold to pump. Keep pressure near <b>" + r.Pz + " MPa</b> while the platens pass <b>" + r.Tz + " \u00b0C</b>. Watch the oil: it must stay under 65 \u00b0C.</p>",
      [{ label: "Heat the platens", primary: true, onClick: function () { s.phase = "press"; c.cv.focus({ preventScroll: true }); } }]);
  }
  function update(dt) {
    if (s.phase === "press") {
      var r = ROUNDS[ri];
      s.T += (5 + 0.14 * Math.max(0, r.Tz - TT - 10 - s.T)) * dt;
      if (hold) { s.P += (2.4 + s.P * 0.12) * dt; s.oil += 3.4 * dt; }
      else { s.P -= (0.5 + s.P * 0.08) * dt; s.oil -= 1.6 * dt; }
      s.P = Math.max(0, Math.min(10, s.P)); s.oil = Math.max(35, s.oil);
      var inP = Math.abs(s.P - r.Pz) <= PT, inT = Math.abs(s.T - r.Tz) <= TT;
      if (inP && inT) {
        s.cure += dt / 2.2;
        s.q += 1 - 0.5 * Math.abs(s.P - r.Pz) / PT - 0.5 * Math.abs(s.T - r.Tz) / TT; s.qn++;
      }
      if (s.cure >= 1) { s.phase = "utm"; s.utm = 0; var q = s.q / s.qn; s.strength = +(r.base * (0.62 + 0.38 * q)).toFixed(2); hold = false; }
      else if (s.oil >= OIL_MAX) fail("Oil overheated", "Too much pumping heated the hydraulic oil past 65 \u00b0C. The real press was checked with a thermal analysis to keep it below that.");
      else if (s.T > r.Tz + TT + 1) fail("Panel burned", "The platens went past the curing window before the panel finished curing. Build pressure earlier.");
    } else if (s.phase === "utm") {
      s.utm += dt / 1.8;
      if (s.utm >= 1.25) { s.phase = "done"; done(); }
    }
  }
  function fail(t, msg) {
    s.phase = "fail"; hold = false;
    api.overlay("<h3>" + t + "</h3><p>" + msg + "</p>", [{ label: "Try this panel again", primary: true, onClick: function () { newRound(ri); } }]);
  }
  function done() {
    var r = ROUNDS[ri]; results[ri] = s.strength;
    var best = api.best.set(s.strength, "Panel " + s.strength.toFixed(1) + " MPa", "max");
    var last = ri === ROUNDS.length - 1;
    var html = "<h3>UTM test: " + r.name + "</h3><p class='big'>" + s.strength.toFixed(1) + " MPa</p>" +
      (r.real ? "<p>In the real project, urea-formaldehyde panels reached <b>45.97 MPa</b>.</p>" : "") + (best ? "<p>New personal best.</p>" : "");
    if (last) {
      var top = Math.max.apply(null, results.filter(Boolean));
      html += "<p>Strongest panel this session: <b>" + top.toFixed(1) + " MPa</b>.</p>";
      api.overlay(html, [{ label: "Press three more", primary: true, onClick: function () { results = []; newRound(0); } }, { label: "See the bamboo machine", href: "projects/bamboo-panel-machine.html" }]);
    } else api.overlay(html, [{ label: "Next panel", primary: true, onClick: function () { newRound(ri + 1); } }]);
  }

  /* ---------- drawing ---------- */
  function gaugeDial(x, y, rad, v, max, lo, hi, label, unit) {
    var a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, A = function (val) { return a0 + (a1 - a0) * val / max; };
    ctx.lineWidth = 12; ctx.lineCap = "butt";
    ctx.strokeStyle = col.s2; ctx.beginPath(); ctx.arc(x, y, rad, a0, a1); ctx.stroke();
    ctx.strokeStyle = "rgba(31,157,85,.75)"; ctx.beginPath(); ctx.arc(x, y, rad, A(lo), A(hi)); ctx.stroke();
    ctx.strokeStyle = col.ink; ctx.lineWidth = 3; ctx.lineCap = "round";
    var a = A(Math.min(v, max)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rad - 4) * Math.cos(a), y + (rad - 4) * Math.sin(a)); ctx.stroke();
    ctx.fillStyle = col.ink; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
    ctx.textAlign = "center"; ctx.font = "700 " + fz(22) + "px 'Space Grotesk', sans-serif"; ctx.fillText(v.toFixed(1), x, y + rad * 0.62);
    ctx.font = "500 " + fz(11) + "px ui-monospace, monospace"; ctx.fillStyle = col.muted; ctx.fillText(label + " (" + unit + ")", x, y + rad + 22);
  }
  function bar(x, y, w, h, v, min, max, lo, hi, label, danger) {
    ctx.fillStyle = col.s2; ctx.fillRect(x, y, w, h);
    var Y = function (val) { return y + h - (val - min) / (max - min) * h; };
    if (lo != null) { ctx.fillStyle = "rgba(31,157,85,.35)"; ctx.fillRect(x, Y(hi), w, Y(lo) - Y(hi)); }
    if (danger != null) { ctx.fillStyle = "rgba(214,69,69,.35)"; ctx.fillRect(x, y, w, Y(danger) - y); }
    var vv = Math.max(min, Math.min(max, v));
    ctx.fillStyle = danger != null && v > danger - 6 ? "#d64545" : col.acc; ctx.fillRect(x + w * 0.3, Y(vv), w * 0.4, y + h - Y(vv));
    ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = col.ink; ctx.textAlign = "center"; ctx.font = "700 " + fz(15) + "px 'Space Grotesk', sans-serif"; ctx.fillText(Math.round(v) + "\u00b0", x + w / 2, y - 8);
    ctx.fillStyle = col.muted; ctx.font = "500 " + fz(11) + "px ui-monospace, monospace"; ctx.fillText(label, x + w / 2, y + h + 18);
  }
  function draw() {
    var r = ROUNDS[ri]; c.begin(col.bg);
    /* machine */
    var fx = 90, fw = 400, top = 60, base = 470;
    ctx.fillStyle = col.s2; ctx.strokeStyle = col.ink; ctx.lineWidth = 2;
    ctx.fillRect(fx, top, 22, base - top); ctx.strokeRect(fx, top, 22, base - top);
    ctx.fillRect(fx + fw - 22, top, 22, base - top); ctx.strokeRect(fx + fw - 22, top, 22, base - top);
    ctx.fillRect(fx - 20, top, fw + 40, 26); ctx.strokeRect(fx - 20, top, fw + 40, 26);
    ctx.fillRect(fx - 30, base, fw + 60, 24); ctx.strokeRect(fx - 30, base, fw + 60, 24);
    var contact = Math.min(1, s.P / 1.2), squeeze = Math.max(0, s.P - 1.2) * 1.6;
    var matH = 30 - squeeze, platY = contact < 1 ? 140 + contact * 214 : 410 - matH - 26;
    /* jack + piston */
    ctx.fillStyle = col.s2; ctx.fillRect(fx + fw / 2 - 30, top + 26, 60, 54); ctx.strokeRect(fx + fw / 2 - 30, top + 26, 60, 54);
    ctx.fillStyle = col.muted; ctx.fillRect(fx + fw / 2 - 10, top + 80, 20, platY - top - 80);
    /* heat glow */
    var heat = Math.max(0, Math.min(1, (s.T - 30) / 170));
    var glow = "rgba(" + (200 + 55 * heat | 0) + "," + (120 - 40 * heat | 0) + ",40," + (0.15 + 0.6 * heat).toFixed(2) + ")";
    ctx.fillStyle = glow; ctx.fillRect(fx + 30, platY, fw - 60, 26);
    ctx.strokeStyle = col.ink; ctx.strokeRect(fx + 30, platY, fw - 60, 26);
    ctx.fillStyle = glow; ctx.fillRect(fx + 30, 410, fw - 60, 26); ctx.strokeRect(fx + 30, 410, fw - 60, 26);
    /* bamboo mat */
    for (var k = 0; k < 14; k++) { ctx.fillStyle = k % 2 ? "#d4a85e" : "#c39448"; ctx.fillRect(fx + 50 + k * 22, 410 - matH, 21, matH); }
    if (s.phase === "press" || s.phase === "ready") {
      ctx.fillStyle = col.muted; ctx.font = "500 " + fz(12) + "px ui-monospace, monospace"; ctx.textAlign = "center";
      ctx.fillText(r.name.toUpperCase(), fx + fw / 2, base + 52);
    }
    /* gauges */
    ctx.save(); if (portrait) ctx.translate(-430, 470);
    gaugeDial(640, 170, 82, s.P, 10, r.Pz - PT, r.Pz + PT, "Pressure", "MPa");
    bar(760, 90, 34, 240, s.T, 20, 200, r.Tz - TT, r.Tz + TT, "Platen \u00b0C");
    bar(830, 90, 34, 240, s.oil, 20, 90, null, null, "Oil \u00b0C", OIL_MAX);
    /* cure meter */
    ctx.fillStyle = col.ink; ctx.textAlign = "left"; ctx.font = "600 " + fz(14) + "px Inter, sans-serif"; ctx.fillText("Cure", 560, 395);
    ctx.fillStyle = col.s2; ctx.fillRect(560, 405, 300, 16);
    ctx.fillStyle = "#1f9d55"; ctx.fillRect(560, 405, 300 * Math.min(1, s.cure), 16);
    ctx.strokeStyle = col.line; ctx.strokeRect(560, 405, 300, 16);
    var inP = Math.abs(s.P - r.Pz) <= PT, inT = Math.abs(s.T - r.Tz) <= TT;
    ctx.font = "500 " + fz(12.5) + "px Inter, sans-serif"; ctx.fillStyle = col.muted;
    ctx.fillText(s.phase !== "press" ? "" : inP && inT ? "Curing. Hold the pressure steady." : s.T < r.Tz - TT ? "Heating up. Build pressure now." : !inP ? (s.P < r.Pz ? "More pressure" : "Too much pressure, let go") : "", 560, 445);
    /* pump button hint */
    ctx.fillStyle = hold ? col.acc : col.s2; ctx.strokeStyle = col.acc; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(560, 470, 300, 56, 14) : ctx.rect(560, 470, 300, 56); ctx.fill(); ctx.stroke();
    ctx.fillStyle = hold ? "#fff" : col.ink; ctx.textAlign = "center"; ctx.font = "700 " + fz(17) + "px Inter, sans-serif";
    ctx.fillText(hold ? "Pumping\u2026" : "Hold to pump (Space)", 710, 504);
    ctx.restore();
    /* UTM curve */
    if (s.phase === "utm" || s.phase === "done") {
      var gx = 120, gy = 120, gw = 340, gh = 220;
      ctx.fillStyle = col.bg; ctx.globalAlpha = 0.94; ctx.fillRect(gx - 30, gy - 40, gw + 60, gh + 80); ctx.globalAlpha = 1;
      ctx.strokeStyle = col.line; ctx.strokeRect(gx - 30, gy - 40, gw + 60, gh + 80);
      ctx.fillStyle = col.ink; ctx.textAlign = "left"; ctx.font = "600 " + fz(14) + "px Inter, sans-serif"; ctx.fillText("UTM compression test", gx, gy - 16);
      ctx.strokeStyle = col.muted; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();
      ctx.font = "500 " + fz(10) + "px ui-monospace, monospace"; ctx.fillStyle = col.muted; ctx.fillText("STRESS (MPa)", gx + 4, gy + 10); ctx.fillText("STRAIN", gx + gw - 44, gy + gh - 6);
      var pk = s.strength / 55, u = Math.min(s.utm, 1.25);
      ctx.strokeStyle = col.acc; ctx.lineWidth = 3; ctx.beginPath();
      for (var t = 0; t <= u; t += 0.01) {
        var stv = t < 0.8 ? pk * Math.sin(t / 0.8 * Math.PI / 2) : pk * Math.max(0.2, 1 - (t - 0.8) * 2.2);
        var X = gx + t / 1.25 * gw, Y = gy + gh - stv * gh;
        if (t === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
      }
      ctx.stroke();
      if (r.real) { var ry = gy + gh - r.real / 55 * gh; ctx.setLineDash([5, 5]); ctx.strokeStyle = "#1f9d55"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(gx, ry); ctx.lineTo(gx + gw, ry); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "#1f9d55"; ctx.fillText("Real UF panel 45.97", gx + gw - 120, ry - 6); }
    }
  }
  function hud() {
    api.hud("<span>Panel <b>" + (ri + 1) + "/3</b></span><span>" + ROUNDS[ri].name + "</span><span>Best <b>" + (api.best.get() ? api.best.get().value.toFixed(1) + " MPa" : "--") + "</b></span>");
  }

  /* ---------- input ---------- */
  var setHold = function (v) { if (s.phase === "press") hold = v; else hold = false; };
  api.on(c.cv, "pointerdown", function (e) { e.preventDefault(); c.cv.setPointerCapture(e.pointerId); setHold(true); });
  api.on(c.cv, "pointerup", function () { setHold(false); });
  api.on(c.cv, "pointercancel", function () { setHold(false); });
  api.on(window, "keydown", function (e) { if (e.key === " " || e.key === "Enter") { if (!e.repeat) setHold(true); e.preventDefault(); } });
  api.on(window, "keyup", function (e) { if (e.key === " " || e.key === "Enter") { setHold(false); e.preventDefault(); } });

  api.info("<p>Hold <kbd>Space</kbd>, or press and hold anywhere on the machine, to pump the bottle jack. Let go to stop. Pressure slowly leaks when you are not pumping.</p><p>The platens heat up on their own. Keep the pressure in the green zone while the platen temperature passes through its green zone until the cure bar fills. Pumping heats the oil; above 65 \u00b0C the press fails. Values are game values, loosely based on the project.</p>");
  api.controls([{ label: "Restart", onClick: function () { results = []; newRound(0); } }]);
  return {
    start: function () { colors(); newRound(0); api.loop(function (dt) { update(dt); draw(); hud(); }); },
    theme: colors,
    debug: { state: function () { return s; }, hold: function (v) { setHold(v); } }
  };
});
