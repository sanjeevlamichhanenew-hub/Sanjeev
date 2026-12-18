/* Engineer's Quiz: ten quick questions on my projects and on mechanical engineering basics. */
PG.register("quiz", function (api) {
  "use strict";
  /* a[0] is the right answer; options are shuffled when shown. Project facts come from the case studies on this site. */
  var P = "projects/";
  var BANK = [
    /* ---------- my projects ---------- */
    { c: "p", q: "What top speed did the FireBall 2.0 go-kart reach after its engine upgrade?", a: ["85 km/h", "60 km/h", "100 km/h", "120 km/h"],
      why: "Swapping the 100 cc Splendor engine for a 150 cc TVS Apache on day two took the kart to 85 km/h and first place at Mechtrix 2080.", proj: P + "go-kart.html", pl: "FireBall 2.0 Go-Kart" },
    { c: "p", q: "Which material was the FireBall 2.0 roll cage made from?", a: ["AISI 1018 steel tube", "6061 aluminium tube", "AISI 4130 chromoly tube", "Carbon fibre tube"],
      why: "Low-cost AISI 1018 steel, 25.4 mm diameter with a 2 mm wall. The whole cage weighed about 15 kg.", proj: P + "go-kart.html", pl: "FireBall 2.0 Go-Kart" },
    { c: "p", q: "In the go-kart's crash analysis, which load case came closest to failure?", a: ["Front impact at 60 km/h", "Static load with the driver", "Rear impact at 60 km/h", "Side impact at 30 km/h"],
      why: "The 5 g frontal impact peaked at 449.8 MPa, a factor of safety of 1.02. Every case stayed above 1, so the chassis was cleared to build.", proj: P + "go-kart.html", pl: "FireBall 2.0 Go-Kart" },
    { c: "p", q: "What was the go-kart chassis's factor of safety under static load (chassis, engine and driver)?", a: ["2.91", "1.02", "0.85", "6.5"],
      why: "158.3 MPa peak stress against the 460 MPa ultimate strength of AISI 1018 gives about 2.91.", proj: P + "go-kart.html", pl: "FireBall 2.0 Go-Kart" },
    { c: "p", q: "Which adhesive gave the strongest bamboo panels in compression?", a: ["Urea formaldehyde", "Poly synthetic resin", "Alicyclic and ketonic solvent adhesive", "Epoxy"],
      why: "Urea formaldehyde panels reached a peak compressive stress of 45.97 MPa on the universal testing machine. Epoxy was not one of the three tested.", proj: P + "bamboo-panel-machine.html", pl: "Bamboo Panel Machine" },
    { c: "p", q: "How did the bamboo panel machine get its pressing force without buying a hydraulic press?", a: ["A bottle jack driven through a curved cam follower", "A car scissor jack with a lever", "A pneumatic cylinder from a workshop compressor", "Stacked weights on the top platen"],
      why: "A standard bottle jack became a press, with a custom curved cam follower giving it a tailored motion profile.", proj: P + "bamboo-panel-machine.html", pl: "Bamboo Panel Machine" },
    { c: "p", q: "Below what temperature did the thermal analysis keep the press's hydraulic fluid while the platens were heated?", a: ["65 \u00b0C", "25 \u00b0C", "120 \u00b0C", "200 \u00b0C"],
      why: "A steady-state thermal analysis in ANSYS confirmed the fluid stays below 65 \u00b0C.", proj: P + "bamboo-panel-machine.html", pl: "Bamboo Panel Machine" },
    { c: "p", q: "Why does the automatic fin gate's motor only have to overcome friction?", a: ["Upper and lower fins mirror each other, so their weights cancel", "The fins are made of foam", "A spring stores energy when the gate closes", "Gravity opens the gate on its own"],
      why: "The mirrored fins are tied by a chain and pulley, so the net lifting force is close to zero.", proj: P + "fin-gate.html", pl: "Automatic Fin Gate" },
    { c: "p", q: "How far does the outermost fin panel rotate from closed to open?", a: ["90\u00b0", "45\u00b0", "180\u00b0", "360\u00b0"],
      why: "The outermost panel makes a quarter turn. The linkage carries the other four panels along with it, so the whole wing folds smoothly into the pillar.", proj: P + "fin-gate.html", pl: "Automatic Fin Gate" },
    { c: "p", q: "What kind of laser wrote the graphene electrodes for the supercapacitors?", a: ["A 60 W CO\u2082 laser", "A fibre laser", "A UV laser", "A blue diode laser"],
      why: "A GCC Mercury III 60 W CO\u2082 laser, tuned for power, speed and defocus.", proj: P + "lig-supercapacitor.html", pl: "LIG Supercapacitors" },
    { c: "p", q: "Which polymer film was turned into laser-induced graphene?", a: ["Polyimide", "PET", "PVC", "Polyethylene"],
      why: "Three layers of 50 \u00b5m polyimide tape, 150 \u00b5m in total.", proj: P + "lig-supercapacitor.html", pl: "LIG Supercapacitors" },
    { c: "p", q: "Which 1 M electrolyte gave the highest capacitance on the same LIG electrodes?", a: ["Hydrochloric acid (HCl)", "Sodium chloride (NaCl)", "Sodium bicarbonate (NaHCO\u2083)", "Sodium sulfate (Na\u2082SO\u2084)"],
      why: "HCl reached 129 \u00b5F/cm\u00b2. Small, mobile H\u207a ions get deep into the porous graphene.", proj: P + "lig-supercapacitor.html", pl: "LIG Supercapacitors" },
    { c: "p", q: "Which electrolyte gave the lowest internal resistance (ESR)?", a: ["Sulfuric acid (H\u2082SO\u2084)", "Sodium chloride (NaCl)", "Sodium hydroxide (NaOH)", "Sodium bicarbonate (NaHCO\u2083)"],
      why: "1 M H\u2082SO\u2084 measured 1.35 \u03a9 at 100 kHz. NaCl was the highest at 25.63 \u03a9.", proj: P + "lig-supercapacitor.html", pl: "LIG Supercapacitors" },
    { c: "p", q: "The injection molding machine is based on which open-source design?", a: ["Plasticpreneur", "Precious Plastic V1", "RepRap", "Open Source Ecology"],
      why: "Built at Fablab Nepal from the open Plasticpreneur design, with my own CAD and shop drawings.", proj: P + "injection-molding-machine.html", pl: "Injection Molding Machine" },
    { c: "p", q: "How was the injection molding machine's wooden frame made?", a: ["18 mm plywood cut on a CNC router", "Hand-sawn pine boards", "3D-printed panels", "Laser-cut MDF"],
      why: "Toolpaths were made in Vectric Aspire and cut on a 3-axis CNC router.", proj: P + "injection-molding-machine.html", pl: "Injection Molding Machine" },

    /* ---------- engineering basics ---------- */
    { c: "b", q: "A 20-tooth gear drives a 60-tooth gear. The small gear turns at 900 rpm. How fast does the big gear turn?", a: ["300 rpm", "2,700 rpm", "900 rpm", "450 rpm"],
      why: "Speed scales with the tooth ratio: 900 \u00d7 20 / 60 = 300 rpm, with three times the torque." },
    { c: "b", q: "What does an idler gear placed between two gears change?", a: ["Only the direction of rotation", "Only the gear ratio", "Both ratio and direction", "Neither"],
      why: "The idler's teeth cancel out of the ratio, but each external mesh reverses direction." },
    { c: "b", q: "A part has a factor of safety of 2. What does that mean?", a: ["It can take about twice the design load before it fails", "It will fail at half the design load", "It has two load paths", "It was tested twice"],
      why: "Factor of safety is strength divided by the working stress." },
    { c: "b", q: "Which stress is usually compared with yield strength for a ductile metal like steel?", a: ["Von Mises stress", "Hoop stress only", "Bearing stress", "Contact pressure"],
      why: "The von Mises criterion combines all stress components into one value you can compare with yield." },
    { c: "b", q: "Roughly what is the Young's modulus of steel?", a: ["200 GPa", "70 GPa", "2 GPa", "2,000 GPa"],
      why: "About 200 GPa. Aluminium is around 70 GPa, so it stretches about three times as much under the same stress." },
    { c: "b", q: "In a hydraulic press, a 100 N push on a 1 cm\u00b2 piston acts on a 50 cm\u00b2 ram. What force does the ram give?", a: ["5,000 N", "100 N", "50 N", "500 N"],
      why: "Pascal's law: pressure is the same everywhere, so force scales with area, 100 \u00d7 50 = 5,000 N." },
    { c: "b", q: "A 20 N force acts at right angles on a 0.5 m spanner. What is the torque?", a: ["10 N\u00b7m", "40 N\u00b7m", "20.5 N\u00b7m", "0.025 N\u00b7m"],
      why: "Torque is force times perpendicular distance: 20 \u00d7 0.5 = 10 N\u00b7m." },
    { c: "b", q: "How big is 1 MPa?", a: ["1 N/mm\u00b2", "1 N/m\u00b2", "1 kN/m\u00b2", "1 N/cm\u00b2"],
      why: "1 MPa = 10\u2076 N/m\u00b2 = 1 N/mm\u00b2, a handy unit for stress." },
    { c: "b", q: "In an ideal pin-jointed truss loaded only at its joints, what do the members carry?", a: ["Only tension or compression along their length", "Only bending", "Only torsion", "Shear across the member"],
      why: "Pins cannot pass a moment, so each member is a two-force member. That is how Bridge Builder colours its beams." },
    { c: "b", q: "How does a supercapacitor mainly store energy?", a: ["Ions gather at the electrode surface in an electric double layer", "Chemical reactions inside the electrodes, like a battery", "A spinning flywheel", "Compressed gas"],
      why: "That is why supercapacitors charge in seconds and last for many cycles but hold less energy than batteries." },
    { c: "b", q: "Two 100 \u00b5F capacitors are connected in parallel. What is the total capacitance?", a: ["200 \u00b5F", "50 \u00b5F", "100 \u00b5F", "10,000 \u00b5F"],
      why: "In parallel, capacitances add. In series they combine like resistors in parallel." },
    { c: "b", q: "A capacitor's voltage is doubled. What happens to the energy it stores?", a: ["It becomes four times larger", "It doubles", "It stays the same", "It halves"],
      why: "Stored energy is \u00bdCV\u00b2, so energy goes with the square of voltage." },
    { c: "b", q: "A cantilever beam is made twice as long with the same end load. How much more does its tip deflect?", a: ["8 times", "2 times", "4 times", "16 times"],
      why: "Tip deflection is PL\u00b3/3EI, so doubling L multiplies it by 2\u00b3 = 8." },
    { c: "b", q: "A go-kart's speed doubles. What happens to its kinetic energy?", a: ["It becomes four times larger", "It doubles", "It is unchanged", "It becomes eight times larger"],
      why: "Kinetic energy is \u00bdmv\u00b2. That is why braking from 85 km/h takes so much more than from 60." },
    { c: "b", q: "What does a cam and follower usually do?", a: ["Turn rotation into a set back-and-forth motion", "Store electrical energy", "Measure temperature", "Reduce friction in a bearing"],
      why: "The cam's profile sets the follower's motion, which is how the bamboo press got its custom stroke." },
    { c: "b", q: "Heat moves from a hot platen into a bamboo mat pressed against it. Which mode is that mainly?", a: ["Conduction", "Radiation", "Convection", "Evaporation"],
      why: "Heat through solids in contact moves by conduction." }
  ];
  var MODES = { mix: "Mixed", p: "My projects", b: "Basics" }, ROUND = 10;
  var mode = api.save("mode") || "mix", round = [], qi = 0, score = 0, streak = 0, bestStreak = 0, answered = false, running = false, order = [];
  var root = document.createElement("div"); root.className = "dom-game qz";
  api.view.appendChild(root);
  var card, optBtns = [], fb, nextBtn;

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(c, k) { return shuffle(BANK.filter(function (q) { return q.c === c; })).slice(0, k); }
  function makeRound() {
    var r = mode === "mix" ? pick("p", ROUND / 2).concat(pick("b", ROUND / 2)) : pick(mode, ROUND);
    return shuffle(r);
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function show() {
    var Q = round[qi]; answered = false;
    order = shuffle([0, 1, 2, 3]);
    root.innerHTML = "";
    card = document.createElement("div"); card.className = "qz-card";
    var tag = Q.c === "p" ? "My projects" : "Engineering basics";
    card.innerHTML = '<div class="qz-top"><span class="qz-tag">' + tag + '</span><span class="qz-count">Question ' + (qi + 1) + " of " + round.length + "</span></div>" +
      '<div class="qz-bar" aria-hidden="true"><span style="width:' + (qi / round.length * 100) + '%"></span></div>' +
      '<h3 class="qz-q" id="qz-q" tabindex="-1">' + esc(Q.q) + "</h3>";
    var list = document.createElement("div"); list.className = "qz-opts"; list.setAttribute("role", "group"); list.setAttribute("aria-labelledby", "qz-q");
    optBtns = order.map(function (oi, k) {
      var b = document.createElement("button"); b.type = "button"; b.className = "qz-opt";
      b.innerHTML = '<span class="qz-key" aria-hidden="true">' + (k + 1) + "</span><span>" + esc(Q.a[oi]) + "</span>";
      b.addEventListener("click", function () { answer(k); });
      list.appendChild(b); return b;
    });
    card.appendChild(list);
    fb = document.createElement("div"); fb.className = "qz-fb"; fb.setAttribute("role", "status"); fb.setAttribute("aria-live", "polite");
    card.appendChild(fb);
    root.appendChild(card);
    root.scrollTop = 0;
    hud();
    var h = card.querySelector(".qz-q"); if (h) h.focus({ preventScroll: true });
  }
  function answer(k) {
    if (!running || answered) return;
    answered = true;
    var Q = round[qi], ok = order[k] === 0;
    if (ok) { score++; streak++; bestStreak = Math.max(bestStreak, streak); } else streak = 0;
    optBtns.forEach(function (b, i) {
      b.disabled = true;
      if (order[i] === 0) { b.classList.add("right"); b.insertAdjacentHTML("beforeend", '<span class="qz-mark">\u2713<span class="sr-only"> correct answer</span></span>'); }
      else if (i === k) { b.classList.add("wrong"); b.insertAdjacentHTML("beforeend", '<span class="qz-mark">\u2717<span class="sr-only"> your answer</span></span>'); }
    });
    var last = qi === round.length - 1;
    fb.innerHTML = '<p class="qz-res ' + (ok ? "ok" : "no") + '">' + (ok ? (streak >= 3 ? "Correct, " + streak + " in a row." : "Correct.") : "Not quite. The answer is " + esc(Q.a[0]) + ".") + "</p>" +
      "<p>" + esc(Q.why) + (Q.proj ? ' <a href="' + Q.proj + '">Read about the ' + esc(Q.pl) + "</a>." : "") + "</p>";
    nextBtn = document.createElement("button"); nextBtn.type = "button"; nextBtn.className = "btn btn-primary btn-sm qz-next";
    nextBtn.textContent = last ? "See my score" : "Next question";
    nextBtn.addEventListener("click", next);
    fb.appendChild(nextBtn);
    card.querySelector(".qz-bar span").style.width = ((qi + 1) / round.length * 100) + "%";
    hud();
    setTimeout(function () { if (nextBtn && document.body.contains(nextBtn)) nextBtn.focus({ preventScroll: true }); if (fb.scrollIntoView && root.scrollHeight > root.clientHeight) fb.scrollIntoView({ block: "nearest" }); }, 30);
  }
  function next() {
    if (!answered) return;
    if (qi < round.length - 1) { qi++; show(); } else finish();
  }
  function finish() {
    running = false;
    var n = round.length, key = "best-" + mode, prev = api.save(key), rec = prev == null || score > prev;
    if (rec) api.save(key, score);
    api.best.set(score, score + "/" + n + " correct", "max");
    var msg = score === n ? "Full marks. You could have been on the team." :
      score >= 8 ? "Great work. You know your gears from your graphene." :
      score >= 5 ? "Solid. The case studies have the rest of the answers." :
      "A good start. Every answer is explained on the project pages.";
    api.say("Quiz finished. " + score + " out of " + n + ".");
    api.overlay("<h3>" + MODES[mode] + " quiz done</h3><p class='big'>" + score + " / " + n + "</p><p>" + msg + "</p><p>Longest streak: " + bestStreak + "." +
      (prev != null ? (rec && score > prev ? " New best for this quiz." : " Best: " + prev + " / " + n + ".") : "") + "</p>",
      [{ label: "Play again", primary: true, onClick: function () { begin(); } },
       { label: mode === "b" ? "Try my projects" : "Try the basics", onClick: function () { setMode(mode === "b" ? "p" : "b"); } },
       { label: "See my projects", href: "index.html#projects" }]);
  }
  function begin() {
    api.clearOverlay(); round = makeRound(); qi = 0; score = 0; streak = 0; bestStreak = 0; running = true; show();
  }
  function setMode(m) { mode = m; api.save("mode", m); setButtons(); begin(); }
  function setButtons() {
    Object.keys(MODES).forEach(function (m) {
      var b = document.getElementById("qz-" + m);
      if (b) { b.className = "btn btn-sm " + (m === mode ? "btn-primary" : "btn-ghost"); b.setAttribute("aria-pressed", String(m === mode)); }
    });
  }
  function hud() {
    api.hud("<span>Question <b>" + Math.min(qi + 1, round.length) + "/" + round.length + "</b></span><span>Score <b>" + score + "</b></span><span>Streak <b>" + streak + "</b></span>");
  }

  api.on(root, "keydown", function (e) {
    if (e.target && e.target.tagName === "A") return;
    if (!answered && /^[1-4]$/.test(e.key)) { e.preventDefault(); answer(+e.key - 1); }
    else if (answered && e.key === "Enter" && e.target !== nextBtn) { e.preventDefault(); next(); }
  });

  api.info("<p>Pick one of four answers. After each question you see the right answer and a short explanation. On a keyboard, press <kbd>1</kbd> to <kbd>4</kbd> to answer and <kbd>Enter</kbd> for the next question.</p><p>Mixed rounds have five questions on my projects and five on engineering basics. Questions and answer order change every round.</p>");
  api.controls([
    { id: "qz-mix", label: "Mixed", onClick: function () { setMode("mix"); } },
    { id: "qz-p", label: "My projects", onClick: function () { setMode("p"); } },
    { id: "qz-b", label: "Basics", onClick: function () { setMode("b"); } },
    { label: "Restart", onClick: function () { begin(); } }
  ]);
  return {
    start: function () {
      setButtons();
      round = makeRound(); qi = 0; hud();
      api.overlay("<h3>Engineer's Quiz</h3><p>Ten quick questions on my go-kart, bamboo press, fin gate, graphene supercapacitors and the engineering behind them.</p><p>Each answer comes with a short explanation.</p>",
        [{ label: "Start", primary: true, onClick: begin }]);
    },
    debug: {
      state: function () { return { mode: mode, qi: qi, score: score, streak: streak, answered: answered, running: running, n: round.length, correctKey: order.indexOf(0) }; },
      bank: function () { return BANK; },
      answer: answer, next: next
    }
  };
});
