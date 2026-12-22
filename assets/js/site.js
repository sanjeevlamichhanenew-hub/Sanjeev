/* Sanjeev Lamichhane portfolio interactions. No dependencies. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Theme ---------- */
  var themeBtn = $(".theme-toggle");
  function setTheme(t) {
    doc.setAttribute("data-theme", t);
    try { localStorage.setItem("theme", t); } catch (e) {}
    if (themeBtn) themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
  }
  if (themeBtn) {
    setTheme(doc.getAttribute("data-theme") || "light");
    themeBtn.addEventListener("click", function () {
      setTheme(doc.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });
  }

  /* ---------- Mobile menu ---------- */
  var menuBtn = $(".menu-toggle"), menu = $("#mobile-menu");
  if (menuBtn && menu) {
    menuBtn.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$("a", menu).forEach(function (a) {
      a.addEventListener("click", function () { menu.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); });
    });
  }

  /* ---------- Scroll: progress bar, header, back-to-top, gears ---------- */
  var bar = $(".progress span"), header = $(".site-header"), toTop = $(".to-top");
  var ticking = false;
  function onScroll() {
    var y = window.scrollY, h = doc.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = "scaleX(" + (h > 0 ? y / h : 0) + ")";
    if (header) header.classList.toggle("scrolled", y > 8);
    if (toTop) toTop.classList.toggle("show", y > 900);
    ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); });

  /* Gears: a planetary gearbox around the portrait. The ring is fixed, the carrier turns, the
     sun (behind the photo) turns faster the same way and the planets spin backwards as they orbit.
     Drag a planet round the photo; scrolling and pointer movement give it a push. */
  var gearSvg = $(".gears");
  if (gearSvg && gearSvg.getAttribute("data-zs")) {
    var Zs = +gearSvg.getAttribute("data-zs"), Zp = +gearSvg.getAttribute("data-zp"), Zr = +gearSvg.getAttribute("data-zr"),
      Np = +gearSvg.getAttribute("data-n"), Rc = +gearSvg.getAttribute("data-rc");
    var pS = 360 / Zs, pP = 360 / Zp, sunEl = $(".pg-sun", gearSvg), planetEls = $$(".pg-planet", gearSvg);
    var carrier = 0, idle = reduceMotion ? 0 : 0.06, boost = 0, vel = 0, lastY = window.scrollY, visible = true, running = false, drag = null;
    var hero = $(".hero"), hint = $(".gear-hint");
    var paint = function () {
      var sun = carrier * (1 + Zr / Zs);
      if (sunEl) sunEl.setAttribute("transform", "rotate(" + sun.toFixed(3) + ")");
      planetEls.forEach(function (g, k) {
        var phi = carrier + k * 360 / Np, rad = phi * Math.PI / 180;
        var spin = (phi + 180) - pP * (0.5 - (phi - sun) / pS);
        g.setAttribute("transform", "translate(" + (Rc * Math.cos(rad)).toFixed(2) + "," + (Rc * Math.sin(rad)).toFixed(2) + ") rotate(" + spin.toFixed(3) + ")");
      });
    };
    var spin = function () {
      if (!visible && !drag) { running = false; return; }
      var y = window.scrollY;
      if (!reduceMotion) boost += Math.abs(y - lastY) * 0.008;
      lastY = y; boost *= 0.94;
      if (!drag) { carrier += idle + boost + vel; vel *= 0.96; if (Math.abs(vel) < 0.004) vel = 0; }
      paint();
      if (reduceMotion && !drag && !vel) { running = false; return; }
      requestAnimationFrame(spin);
    };
    var kick = function () { if (!running) { running = true; requestAnimationFrame(spin); } };
    if ("IntersectionObserver" in window && hero) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible && !reduceMotion) kick(); }).observe(hero);
    }
    if (hero && !reduceMotion) hero.addEventListener("pointermove", function () { boost = Math.min(boost + 0.08, 1.2); });
    try { if (localStorage.getItem("gearsDragged") && hint) hint.classList.add("hide"); } catch (e) {}
    var centre = function () { var r = gearSvg.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width / 420 }; };
    var ang = function (ev) { return Math.atan2(ev.clientY - drag.cy, ev.clientX - drag.cx) * 180 / Math.PI; };
    gearSvg.addEventListener("pointerdown", function (ev) {
      var c = centre(), dist = Math.hypot(ev.clientX - c.x, ev.clientY - c.y) / c.s;
      if (dist < 140 || dist > 235) return;  /* the photo itself is not a handle */
      drag = { cx: c.x, cy: c.y, id: ev.pointerId }; drag.prev = ang(ev); vel = 0;
      gearSvg.classList.add("dragging");
      try { gearSvg.setPointerCapture(ev.pointerId); } catch (e) {}
      if (hint) hint.classList.add("hide");
      try { localStorage.setItem("gearsDragged", "1"); } catch (e) {}
      kick();
    });
    gearSvg.addEventListener("pointermove", function (ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      var a = ang(ev), d = a - drag.prev;
      if (d > 180) d -= 360; if (d < -180) d += 360;
      drag.prev = a; carrier += d; vel = vel * 0.5 + d * 0.5;
      if (reduceMotion) paint();
    });
    var end = function () { if (!drag) return; drag = null; gearSvg.classList.remove("dragging"); if (reduceMotion) vel = 0; kick(); };
    gearSvg.addEventListener("pointerup", end);
    gearSvg.addEventListener("pointercancel", end);
    paint(); kick();
  }

  /* ---------- Reveal on scroll + count-up ---------- */
  doc.classList.add("js");
  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count")), dec = (el.getAttribute("data-count").split(".")[1] || "").length;
    if (reduceMotion) { el.textContent = target.toFixed(dec); return; }
    var t0 = null, dur = 1400;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * e).toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        $$("[data-count]", en.target).forEach(countUp);
        if (en.target.hasAttribute("data-count")) countUp(en.target);
        io.unobserve(en.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Active nav link / table of contents ---------- */
  function spy(linkSel) {
    var links = $$(linkSel).filter(function (a) { return a.hash && $(a.hash); });
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (a) { (map[a.hash] = map[a.hash] || []).push(a); });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          links.forEach(function (a) { a.classList.remove("active"); a.removeAttribute("aria-current"); });
          (map["#" + en.target.id] || []).forEach(function (a) { a.classList.add("active"); a.setAttribute("aria-current", "true"); });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (h) { obs.observe($(h)); });
  }
  spy(".nav-links a");
  spy(".toc a");

  /* ---------- Project filters ---------- */
  var filters = $$(".filter");
  filters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var f = btn.getAttribute("data-filter");
      filters.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      var shown = 0;
      $$(".projects .card").forEach(function (card) {
        var ok = f === "all" || (" " + card.getAttribute("data-cats") + " ").indexOf(" " + f + " ") > -1;
        card.hidden = !ok;
        if (ok) shown++;
      });
      var live = $("#filter-status");
      if (live) live.textContent = shown + " project" + (shown === 1 ? "" : "s") + " shown";
    });
  });

  /* ---------- Toast + copy email ---------- */
  var toast = $(".toast");
  function say(msg) {
    if (!toast) return;
    toast.textContent = msg; toast.classList.add("show");
    clearTimeout(say.t); say.t = setTimeout(function () { toast.classList.remove("show"); }, 2200);
  }
  $$("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var text = b.getAttribute("data-copy");
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { say("Email copied to clipboard"); }, function () { say(text); });
      else say(text);
    });
  });

  /* ---------- Contact form (Web3Forms) ---------- */
  var form = $("#contact-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = $("#form-status"), btn = $("button[type=submit]", form);
      if (form.botcheck && form.botcheck.checked) return;
      btn.disabled = true; btn.style.opacity = "0.7";
      status.className = "form-status"; status.textContent = "Sending…";
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok && j.success !== false }; }); })
        .then(function (res) {
          if (!res.ok) throw new Error();
          status.className = "form-status ok"; status.textContent = "Message sent. Thank you.";
          form.reset();
        })
        .catch(function () {
          status.className = "form-status err";
          status.innerHTML = 'Sorry, that didn\u2019t go through. Please email me directly at <a class="link" href="mailto:sanjeevlamichhanenew@gmail.com">sanjeevlamichhanenew@gmail.com</a>.';
        })
        .then(function () { btn.disabled = false; btn.style.opacity = ""; });
    });
  }

  /* ---------- Lightbox ---------- */
  var lb = $(".lightbox");
  if (lb) {
    var items = $$("[data-lightbox]"), idx = 0, lbImg = $("img", lb), lbCap = $("figcaption", lb), lastFocus = null;
    var show = function (i) {
      idx = (i + items.length) % items.length;
      var it = items[idx];
      lbImg.src = it.getAttribute("data-full");
      lbImg.alt = it.getAttribute("data-alt") || "";
      lbCap.textContent = it.getAttribute("data-caption") || "";
    };
    var open = function (i) { lastFocus = document.activeElement; show(i); lb.classList.add("open"); document.body.style.overflow = "hidden"; $(".lb-close", lb).focus(); };
    var close = function () { lb.classList.remove("open"); document.body.style.overflow = ""; if (lastFocus) lastFocus.focus(); };
    items.forEach(function (it, i) { it.addEventListener("click", function () { open(i); }); });
    $(".lb-close", lb).addEventListener("click", close);
    $(".lb-prev", lb).addEventListener("click", function () { show(idx - 1); });
    $(".lb-next", lb).addEventListener("click", function () { show(idx + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(idx - 1);
      if (e.key === "ArrowRight") show(idx + 1);
      if (e.key === "Tab") {
        var f = $$(".lb-btn", lb), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var sx = null;
    lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
      sx = null;
    });
  }

  /* ---------- Before/after compare ---------- */
  $$(".compare").forEach(function (c) {
    var input = $("input", c);
    var upd = function () { c.style.setProperty("--pos", input.value + "%"); };
    input.addEventListener("input", upd); upd();
  });

  /* ---------- Bar chart with metric toggle ---------- */
  $$("[data-chart]").forEach(function (card) {
    var data = JSON.parse($("script[type='application/json']", card).textContent);
    var wrap = $(".bars", card), note = $(".chart-note", card), btns = $$(".seg button", card);
    function render(key) {
      var m = data.metrics[key], max = Math.max.apply(null, data.rows.map(function (r) { return r[key]; }));
      wrap.innerHTML = "";
      data.rows.forEach(function (r) {
        var row = document.createElement("div");
        row.className = "bar-row";
        row.title = r.name + ": " + r[key] + " " + m.unit;
        row.innerHTML = '<div class="lbl">' + r.name + "<small>" + r.type + "</small></div>" +
          '<div class="bar-track" role="img" aria-label="' + r.plain + ": " + r[key] + " " + m.unit + '"><div class="bar-fill"></div></div>' +
          '<div class="val">' + r[key] + " <small class=\"muted\">" + m.unit + "</small></div>";
        wrap.appendChild(row);
        var fill = $(".bar-fill", row);
        requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.width = (r[key] / max * 100) + "%"; }); });
      });
      note.textContent = m.note;
      btns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-metric") === key ? "true" : "false"); });
    }
    btns.forEach(function (b) { b.addEventListener("click", function () { render(b.getAttribute("data-metric")); }); });
    render(btns[0].getAttribute("data-metric"));
  });

  /* ---------- Thumbnails: stop SVG motion if reduced motion is on ---------- */
  if (reduceMotion) $$("svg.art").forEach(function (s) { if (s.pauseAnimations) s.pauseAnimations(); });

  /* ---------- Small helpers shared with the Playground ---------- */
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  var BOLT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="bh" d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z"/><circle class="bc" cx="12" cy="12" r="3.6"/><path class="bs" d="M9.6 12h4.8"/></svg>';

  /* ---------- Blueprint mode ---------- */
  var bpBtn = $(".bp-toggle"), DIM_SEL = ".card, .stat, .interest, .skill-group, .kpi, .teaser, .game-card";
  function dims() {
    $$(DIM_SEL).forEach(function (n) {
      var r = n.getBoundingClientRect();
      if (!r.width) return;
      n.classList.add("bpd");
      if (getComputedStyle(n).position === "static") n.classList.add("bpd-rel");
      n.setAttribute("data-w", Math.round(r.width) + " \u00d7 " + Math.round(r.height));
    });
  }
  function setBp(on, quiet) {
    if (on) doc.setAttribute("data-blueprint", ""); else doc.removeAttribute("data-blueprint");
    store("bp", on ? "1" : "0");
    if (bpBtn) { bpBtn.setAttribute("aria-pressed", on ? "true" : "false"); bpBtn.setAttribute("aria-label", on ? "Turn off blueprint mode" : "Turn on blueprint mode"); }
    if (on) requestAnimationFrame(dims);
    if (!quiet) say(on ? "Blueprint mode on. Look closely, something only shows up here." : "Blueprint mode off");
  }
  if (bpBtn) {
    setBp(doc.hasAttribute("data-blueprint"), true);
    bpBtn.addEventListener("click", function () { setBp(!doc.hasAttribute("data-blueprint")); });
    var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (doc.hasAttribute("data-blueprint")) dims(); }, 200); });
  }

  /* ---------- Hidden bolts hunt ---------- */
  var HINTS = { b1: "Near the gears on the home page", b2: "On one of the project cards", b3: "At the very bottom of a page", b4: "Inside the go-kart case study",
    b5: "Where lost pages end up", b6: "On the résumé page", b7: "Somewhere in the Playground", b8: "Only visible on a blueprint" };
  var IDS = Object.keys(HINTS), TOTAL = IDS.length;
  var found = []; try { found = JSON.parse(store("bolts") || "[]") || []; } catch (e) { found = []; }
  var chip = null, dlg = null;
  function makeChip() {
    if (chip) return;
    chip = el("button", "bolt-chip");
    chip.type = "button";
    chip.addEventListener("click", openBoltDlg);
    document.body.appendChild(chip);
  }
  function updChip(pop) {
    if (!found.length) return;
    makeChip();
    chip.innerHTML = BOLT + "<span>" + found.length + " / " + TOTAL + " bolts</span>";
    chip.setAttribute("aria-label", "Hidden bolts found: " + found.length + " of " + TOTAL + ". Open the list");
    if (pop) { chip.classList.remove("pop"); void chip.offsetWidth; chip.classList.add("pop"); }
  }
  function certificate() {
    var c = document.createElement("canvas"); c.width = 1200; c.height = 800;
    var x = c.getContext("2d"), blue = "#0a66c2";
    x.fillStyle = "#f4f2ee"; x.fillRect(0, 0, 1200, 800);
    x.strokeStyle = blue; x.lineWidth = 10; x.strokeRect(30, 30, 1140, 740); x.lineWidth = 2; x.strokeRect(48, 48, 1104, 704);
    x.fillStyle = blue; x.textAlign = "center";
    x.font = "600 22px monospace"; x.fillText("SANJEEVLAMICHHANE.COM.NP", 600, 150);
    x.fillStyle = "#1d2226"; x.font = "700 78px 'Space Grotesk', Arial, sans-serif"; x.fillText("Certified Explorer", 600, 300);
    x.font = "400 30px Inter, Arial, sans-serif"; x.fillStyle = "#38434f";
    x.fillText("Found all " + TOTAL + " hidden bolts on Sanjeev Lamichhane's portfolio.", 600, 380);
    x.fillText("Sharp eyes are an engineering skill.", 600, 430);
    x.font = "500 22px monospace"; x.fillText(new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }), 600, 620);
    x.strokeStyle = blue; x.lineWidth = 4;
    x.beginPath(); for (var k = 0; k < 6; k++) { var a = Math.PI / 3 * k - Math.PI / 6; x.lineTo(600 + 46 * Math.cos(a), 520 + 46 * Math.sin(a)); } x.closePath(); x.stroke();
    x.beginPath(); x.arc(600, 520, 20, 0, Math.PI * 2); x.stroke();
    var a2 = document.createElement("a"); a2.download = "certified-explorer.png"; a2.href = c.toDataURL("image/png"); a2.click();
  }
  function openBoltDlg() {
    if (!dlg) {
      dlg = el("dialog", "dlg");
      dlg.setAttribute("aria-labelledby", "bolt-dlg-h");
      document.body.appendChild(dlg);
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    }
    var all = found.length >= TOTAL, gold = doc.hasAttribute("data-gold");
    var list = IDS.map(function (id) {
      var ok = found.indexOf(id) > -1;
      return '<li class="' + (ok ? "ok" : "") + '"><span>' + (ok ? "\u2713" : "") + "</span>" + HINTS[id] + (ok ? " (found)" : "") + "</li>";
    }).join("");
    dlg.innerHTML = '<div class="dlg-in"><div class="dlg-head"><h2 id="bolt-dlg-h">Hidden bolts: ' + found.length + " of " + TOTAL + '</h2><button class="icon-btn" type="button" data-x aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>' +
      '<div class="bolt-meter"><span style="width:' + (found.length / TOTAL * 100) + '%"></span></div>' +
      '<ul class="bolt-list">' + list + "</ul>" +
      (all ? '<div class="reward"><h3>All bolts found. Nice work.</h3><p>You unlocked Golden gear mode, a certificate and a secret level in the Gear Train game.</p><div class="btns">' +
        '<button class="btn btn-primary btn-sm" type="button" data-gold>' + (gold ? "Turn off golden gear" : "Turn on golden gear") + '</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-cert>Download certificate</button></div></div>'
        : '<p class="muted" style="font-size:14px;margin:0">Collect all ' + TOTAL + " to unlock a reward.</p>") + "</div>";
    $("[data-x]", dlg).addEventListener("click", function () { dlg.close(); });
    var gb = $("[data-gold]", dlg), cb = $("[data-cert]", dlg);
    if (gb) gb.addEventListener("click", function () {
      var on = !doc.hasAttribute("data-gold");
      if (on) doc.setAttribute("data-gold", ""); else doc.removeAttribute("data-gold");
      store("gold", on ? "1" : "0"); gb.textContent = on ? "Turn off golden gear" : "Turn on golden gear";
    });
    if (cb) cb.addEventListener("click", certificate);
    if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
  }
  function collect(b) {
    var id = b.getAttribute("data-bolt");
    if (found.indexOf(id) === -1) { found.push(id); store("bolts", JSON.stringify(found)); }
    b.classList.add("got");
    setTimeout(function () { b.classList.add("gone"); }, 800);
    updChip(true);
    if (found.length >= TOTAL) { store("gearSecret", "1"); say("All " + TOTAL + " bolts found. Open the counter for your reward."); }
    else say("Bolt " + found.length + " of " + TOTAL + " found. " + (TOTAL - found.length) + " to go.");
  }
  function wireBolts(root) {
    $$("[data-bolt]", root).forEach(function (b) {
      if (found.indexOf(b.getAttribute("data-bolt")) > -1) { b.classList.add("gone"); return; }
      b.addEventListener("click", function (ev) { ev.preventDefault(); ev.stopPropagation(); collect(b); });
    });
  }
  wireBolts(document);
  updChip(false);

  /* ---------- 60-second tour ---------- */
  var tourEl = $("#tour-data"), tourBtn = $("[data-tour-start]");
  if (tourEl && tourBtn) {
    var steps = JSON.parse(tourEl.textContent), ti = 0, ring = null, card = null, raf = 0, opener = null;
    var place = function () {
      if (!ring) return;
      var t = $(steps[ti].sel); if (!t) return;
      var r = t.getBoundingClientRect(), hh = header ? header.offsetHeight : 0, ch = card.offsetHeight;
      var top = Math.max(r.top - 10, hh + 6), bot = Math.min(r.bottom + 10, window.innerHeight - ch - 30);
      ring.style.left = Math.max(r.left - 10, 6) + "px";
      ring.style.width = Math.min(r.width + 20, window.innerWidth - 12) + "px";
      ring.style.top = top + "px";
      ring.style.height = Math.max(bot - top, 40) + "px";
      raf = requestAnimationFrame(place);
    };
    var show = function (i) {
      ti = Math.max(0, Math.min(steps.length - 1, i));
      var st = steps[ti], t = $(st.sel);
      if (t) {
        $$(".reveal", t).concat(t.classList.contains("reveal") ? [t] : []).forEach(function (n) { n.classList.add("in"); });
        var hh = header ? header.offsetHeight : 0;
        window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - hh - 24, behavior: reduceMotion ? "auto" : "smooth" });
      }
      var last = ti === steps.length - 1;
      card.innerHTML = '<div class="tour-top"><span class="tour-step">Step ' + (ti + 1) + " of " + steps.length + '</span><button class="icon-btn tour-x" type="button" data-x aria-label="End tour"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>' +
        '<div aria-live="polite"><h3>' + st.t + "</h3><p>" + st.d + "</p></div>" +
        '<div class="tour-bar"><span style="width:' + ((ti + 1) / steps.length * 100) + '%"></span></div>' +
        '<div class="tour-actions"><button class="btn btn-ghost btn-sm" type="button" data-prev' + (ti ? "" : " disabled") + ">Back</button>" +
        (last ? '<div class="grp"><a class="btn btn-ghost btn-sm" href="playground.html">Playground</a><a class="btn btn-primary btn-sm" href="cv.html">Open résumé</a></div>'
              : '<button class="btn btn-primary btn-sm" type="button" data-next>Next</button>') + "</div>";
      $("[data-x]", card).addEventListener("click", stop);
      $("[data-prev]", card).addEventListener("click", function () { show(ti - 1); });
      var nx = $("[data-next]", card); if (nx) nx.addEventListener("click", function () { show(ti + 1); });
      (nx || $(".btn-primary", card)).focus({ preventScroll: true });
    };
    var key = function (e) {
      if (e.key === "Escape") stop();
      else if (e.key === "ArrowRight" && ti < steps.length - 1) show(ti + 1);
      else if (e.key === "ArrowLeft" && ti > 0) show(ti - 1);
    };
    var stop = function () {
      cancelAnimationFrame(raf);
      if (ring) ring.remove(); if (card) card.remove(); ring = card = null;
      document.removeEventListener("keydown", key);
      if (opener) opener.focus({ preventScroll: true });
    };
    tourBtn.addEventListener("click", function () {
      if (ring) return;
      opener = tourBtn;
      ring = el("div", "tour-ring"); ring.setAttribute("aria-hidden", "true");
      card = el("div", "tour-card"); card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "Site tour");
      document.body.appendChild(ring); document.body.appendChild(card);
      document.addEventListener("keydown", key);
      show(0); place();
    });
  }

  /* ---------- Quiz question on the home page: one at a time, a new one each day ---------- */
  var qodBox = $("[data-qod]"), qodData = $("#qod-data");
  if (qodBox && qodData) {
    var QS = JSON.parse(qodData.textContent), day = Math.floor(Date.now() / 864e5), qn = day % QS.length;
    var qEl = $(".qod-q", qodBox), oEl = $(".qod-opts", qodBox), fEl = $(".qod-fb", qodBox);
    var esc = function (t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
    var ask = function (k, focus) {
      var Q = QS[k], order = [0, 1, 2, 3];
      for (var i = 3; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
      qEl.textContent = Q.q; oEl.innerHTML = ""; fEl.innerHTML = "";
      order.forEach(function (oi) {
        var b = el("button", "qod-opt"); b.type = "button"; b.textContent = Q.a[oi];
        b.addEventListener("click", function () {
          $$(".qod-opt", oEl).forEach(function (x, xi) {
            x.disabled = true;
            if (order[xi] === 0) x.classList.add("right"); else if (x === b) x.classList.add("wrong");
          });
          var ok = oi === 0;
          fEl.innerHTML = '<p class="qod-res ' + (ok ? "ok" : "no") + '">' + (ok ? ["Correct.", "Spot on.", "Yes, well spotted."][qn % 3] : ["Not quite.", "Not this time.", "Good guess, but no."][qn % 3] + " The right answer: <b>" + esc(Q.a[0]) + "</b>.") + "</p><p>" + esc(Q.why) + "</p>" +
            '<div class="qod-act"><a class="btn btn-light btn-sm" href="playground.html#quiz">Play the full quiz</a><button class="qod-more" type="button">Try another question</button></div>';
          $(".qod-more", fEl).addEventListener("click", function () { qn = (qn + 1) % QS.length; ask(qn, true); });
        });
        oEl.appendChild(b);
      });
      if (focus) qEl.focus({ preventScroll: true });
    };
    qEl.setAttribute("tabindex", "-1");
    ask(qn, false);
  }

  /* expose a few helpers to the Playground script */
  window.SL = { say: function (m) { say(m); }, store: store, el: el, wireBolts: wireBolts, reduceMotion: reduceMotion };

  /* ---------- Footer year ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
