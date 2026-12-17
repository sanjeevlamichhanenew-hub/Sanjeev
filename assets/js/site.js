/* Sanjeev Lamichhane — portfolio interactions. No dependencies. */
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
  var gears = $$(".gears .g"), ticking = false;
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

  /* Gears: meshing rotation driven by time + scroll; pointer nudges speed */
  if (gears.length && !reduceMotion) {
    var angle = 0, speed = 0.12, boost = 0, lastY = window.scrollY, visible = true;
    var hero = $(".hero");
    if ("IntersectionObserver" in window && hero) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) requestAnimationFrame(spin); }).observe(hero);
    }
    if (hero) hero.addEventListener("pointermove", function () { boost = Math.min(boost + 0.25, 3); });
    var spin = function () {
      if (!visible) return;
      var y = window.scrollY; boost += Math.abs(y - lastY) * 0.02; lastY = y;
      boost *= 0.94; angle += speed + boost;
      gears.forEach(function (g) {
        var r = parseFloat(g.getAttribute("data-ratio")) || 1;
        g.setAttribute("transform", "rotate(" + (angle * r).toFixed(2) + ")");
      });
      requestAnimationFrame(spin);
    };
    requestAnimationFrame(spin);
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

  /* ---------- Autoplay looping media only while visible ---------- */
  var loops = $$("video[data-loop]");
  if (loops.length && "IntersectionObserver" in window && !reduceMotion) {
    var vo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) {
          if (v.preload === "none") { v.preload = "auto"; }
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        } else { v.pause(); }
      });
    }, { threshold: 0.25 });
    loops.forEach(function (v) { vo.observe(v); });
  }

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
          status.className = "form-status ok"; status.textContent = "Thank you — your message has been sent. I'll reply soon.";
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

  /* ---------- Footer year ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
