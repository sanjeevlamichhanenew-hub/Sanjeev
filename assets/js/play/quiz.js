/* Engineer's Quiz: short sets of counter-intuitive engineering questions for site visitors. No maths, no timer, every level open.
   Each answer comes with the reason, because the surprise is the point. */
PG.register("quiz", function (api) {
  "use strict";
  /* a[0] is the right answer; options are shuffled when shown. */
  var P = "projects/";
  var BANK = [
    /* ---------- the ideas behind my projects ---------- */
    /* ---------- ideas from my projects: the general engineering behind them, not project trivia ---------- */
    { c: "p", q: "How does a laser turn Kapton (polyimide) film into graphene, with no chemicals?", a: ["Heat breaks the polymer apart and the leftover carbon rearranges", "The laser pulls carbon out of the air onto the film", "The film melts and cools into a thin layer of diamond", "Laser light reacts with the glue on the back of the tape"],
      why: "The laser breaks the polymer's bonds. For a split second the spot gets hotter than 2,500 \u00b0C. Oxygen, nitrogen and hydrogen leave as gas, and the carbon left behind rearranges into graphene full of pores. That is why it is called laser-induced graphene.", proj: P + "lig-supercapacitor.html", pl: "graphene supercapacitors" },
    { c: "p", q: "Why does polyimide turn into graphene under a laser when most plastics just melt?", a: ["It resists heat and chars instead of melting", "It already contains graphene under the surface", "Its smooth surface reflects most of the light", "It conducts electricity before it is lasered"],
      why: "Polyimide is built from rigid, ring-shaped carbon units that do not soften easily. Instead of dripping away, it chars, and that char can reorganise into graphene.", proj: P + "lig-supercapacitor.html", pl: "graphene supercapacitors" },
    { c: "p", q: "Which of these has also been turned into graphene with a laser?", a: ["Wood", "Glass", "Aluminium foil", "Table salt"],
      why: "Almost anything rich in carbon that chars rather than melts can work. Researchers have made laser-induced graphene from wood, cork, coconut shells and even bread.", proj: P + "lig-supercapacitor.html", pl: "graphene supercapacitors" },
    { c: "p", q: "Why does porous graphene make a good supercapacitor electrode?", a: ["Its huge internal surface gives ions room to gather", "It is magnetic, so it pulls charge towards it", "It does not conduct, so it can never short out", "It slowly reacts with the electrolyte like a battery"],
      why: "A supercapacitor stores charge as a layer of ions on the electrode surface, so more surface means more storage. The pores in laser-induced graphene give a lot of surface in a small area.", proj: P + "lig-supercapacitor.html", pl: "graphene supercapacitors" },
    { c: "p", q: "What problem does a vertical fin gate solve compared with a swing or sliding gate?", a: ["It needs no space to swing or slide into", "It can only be opened from the inside", "It keeps more wind and dust out when closed", "It opens without any motor or power at all"],
      why: "A swing gate needs a clear arc in front of it, and a sliding gate needs a stretch of wall as long as the opening. My fin gate folds its fins vertically into the pillars, so it takes up almost no extra space.", proj: P + "fin-gate.html", pl: "Automatic Fin Gate" },
    { c: "p", q: "Gates and garage doors that lift vertically often use a counterweight or spring. Why?", a: ["So the motor only has to overcome friction", "To make the gate harder to force open", "To stop the gate rattling in strong wind", "To let the gate open faster in emergencies"],
      why: "Balancing the weight means almost no net force is needed to move it. My fin gate does this by mirroring the upper and lower fins and tying them with a chain and pulley, so their weights cancel.", proj: P + "fin-gate.html", pl: "Automatic Fin Gate" },
    { c: "p", q: "A shaft is held by two bushes spaced apart instead of one. What does the spacing mainly add?", a: ["Resistance to tipping and wobbling sideways", "Smoother rotation at high shaft speed", "Lower weight for the same shaft size", "Less wear from dust getting into the joint"],
      why: "Two supports a distance apart can push back against a tilting load as a pair of forces, and the wider the spacing, the stiffer the joint. Each fin gate panel uses two bushes 13 cm apart for this.", proj: P + "fin-gate.html", pl: "Automatic Fin Gate" },
    { c: "p", q: "A go-kart hits a wall at 60 km/h. Why is the crash force many times its weight?", a: ["It loses its momentum in a fraction of a second", "Its engine keeps pushing it during the crash", "Its weight goes up when it moves fast", "The wall pushes back harder than the kart pushes"],
      why: "Force is change in momentum divided by time, so stopping over a very short time needs a very large force. For my kart's chassis this gave design loads of 5 g for front and rear impacts.", proj: P + "go-kart.html", pl: "FireBall 2.0 Go-Kart" },
    { c: "p", q: "How can a small hand-pumped bottle jack lift a car?", a: ["The oil's pressure acts on a much bigger ram", "Each pump winds up a powerful hidden spring", "The oil expands a lot when it warms up", "Air trapped in the jack is squeezed like a spring"],
      why: "This is Pascal's law. A small force on a small piston makes a pressure that acts on a big ram, and force equals pressure times area. My bamboo press turned a bottle jack into a press this way.", proj: P + "bamboo-panel-machine.html", pl: "Bamboo Panel Machine" },
    { c: "p", q: "Why is bamboo attractive as a building material in places like Nepal?", a: ["It grows fast and is strong for its weight", "It never rots, cracks or catches fire", "It is heavier than steel, so it is very stable", "It can be used straight from the plant as it is"],
      why: "Bamboo is also widely available there. The hard part is turning it into consistent panels without expensive factory equipment, which is what my bamboo panel machine set out to do.", proj: P + "bamboo-panel-machine.html", pl: "Bamboo Panel Machine" },
    { c: "p", q: "Why is wood or bamboo glue often cured in a hot press rather than left to dry?", a: ["Heat speeds up curing, pressure closes the gaps", "Heat dries out the bamboo so glue is not needed", "The press squeezes out all of the glue again", "Cold glue would soak too deep into the bamboo"],
      why: "Resins such as urea formaldehyde set through a chemical reaction that heat speeds up, while pressure closes the gaps so the glue can bond every strip.", proj: P + "bamboo-panel-machine.html", pl: "Bamboo Panel Machine" },
    { c: "p", q: "Why can a plastic injection molding machine reuse shredded plastic waste?", a: ["Thermoplastics melt and set again and again", "The heat turns the plastic back into crude oil", "Any plastic, even a cured resin, melts the same", "The mold mixes the waste with fresh plastic"],
      why: "Thermoplastics like HDPE and PP soften when heated and harden when cooled, so they can be melted, pushed into a mold and cooled into a new part several times. Thermosets such as epoxy cure permanently and cannot be remelted.", proj: P + "injection-molding-machine.html", pl: "Injection Molding Machine" },

    /* ---------- energy systems: heat pumps, solar, industrial efficiency ---------- */
    /* ---------- Easy: myths most people believe ---------- */
    { c: "e1", q: "An ice cube floats in a glass filled right to the brim with water. What happens when it melts?", a: ["The water level stays exactly the same", "The glass overflows", "The water level drops a little", "It overflows only if the ice was very cold"],
      why: "A floating ice cube pushes aside exactly its own weight of water. When it melts it becomes that same weight of water, so it fills the hole it was making. Not a drop spills." },
    { c: "e1", q: "A metal spoon and a wooden spoon have sat in the same room all day. Why does the metal one feel colder?", a: ["Metal pulls heat out of your hand faster", "Metal really is a few degrees colder", "Wood makes a little heat of its own", "Metal reflects the warmth of the room away"],
      why: "Both are at room temperature. Your skin senses how fast heat leaves it, not temperature. Metal conducts heat away hundreds of times faster than wood, so it feels cold." },
    { c: "e1", q: "On a hot day you leave the fridge door wide open in a closed kitchen. The kitchen gets...", a: ["Warmer", "Cooler", "No change at all", "Cooler at first, then back to normal"],
      why: "A fridge does not destroy heat, it moves it from inside the box to the coils on the back. With the door open it just moves kitchen heat around in a loop, and its motor adds extra heat on top." },
    { c: "e1", q: "Your room is cold, so you turn the thermostat from 20 \u00b0C up to 30 \u00b0C. Does the room warm up faster?", a: ["No, the heater runs at the same rate, just for longer", "Yes, a higher setting sends out hotter air", "Yes, the heater switches to a stronger mode", "No, it warms more slowly to save energy"],
      why: "Most heating systems are simply on or off. The setting only decides when they switch off. Turning it way up just means you overshoot and waste energy later." },
    { c: "e1", q: "Is it worth leaving a fluorescent light on for a few minutes to avoid the big surge of energy when you switch it on?", a: ["No, the surge equals well under a minute of running", "Yes, the surge uses about an hour's worth", "Yes, the surge uses about a day's worth", "Only if the light is very old"],
      why: "The start-up surge is tiny, worth well under a minute of normal running. Switching off when you leave the room saves energy. This one is a classic myth, even in offices full of engineers." },
    { c: "e1", q: "Does a microwave oven cook food from the inside out?", a: ["No, it heats the outer couple of centimetres", "Yes, the waves meet in the middle", "Yes, it heats only the water deep inside", "No, it heats just the very surface, like a grill"],
      why: "Microwaves soak in only a centimetre or two before they are absorbed. The middle of a big piece of food is cooked by heat soaking inward, which is why the instructions say to let it stand." },

    /* ---------- Easy: energy at home ---------- */
    { c: "e2", q: "A heat pump uses 1 kWh of electricity on a mild winter day. How much heat can it put into the house?", a: ["About 3 to 4 kWh", "Exactly 1 kWh, nothing is free", "About 0.9 kWh, after losses", "About 20 kWh"],
      why: "A heat pump does not make heat, it moves heat from the outside air into the house, like a fridge running backwards. Moving heat takes far less energy than making it, so it beats a 100% efficient electric heater three or four times over." },
    { c: "e2", q: "It is -15 \u00b0C outside. Can a heat pump still pull heat out of that freezing air?", a: ["Yes, modern cold-climate units keep heating", "No, it needs the outside to be above 0 \u00b0C", "Only if the air is humid", "Only during the daytime"],
      why: "Air at -15 \u00b0C still holds plenty of heat compared with absolute zero (-273 \u00b0C). The refrigerant boils at an even lower temperature, so heat still flows into it. Cold-climate heat pumps are rated well below -20 \u00b0C." },
    { c: "e2", q: "Two clear sunny days: one hot, one freezing. On which day do solar panels make more electricity?", a: ["The freezing day", "The hot day", "Exactly the same", "Neither, they stop below 0 \u00b0C"],
      why: "Solar cells lose a little voltage as they warm up, roughly 0.3 to 0.5% of power for every degree. A bright, cold day is the best day of the year for a solar panel." },
    { c: "e2", q: "Do solar panels still make electricity on a cloudy day?", a: ["Yes, often a tenth to a quarter of their full output", "No, they need direct sunlight", "Only in the morning", "Yes, the same as on a sunny day"],
      why: "Clouds scatter sunlight rather than block it completely. Panels still catch that diffuse light, which is why solar works in places like Germany and the UK." },
    { c: "e2", q: "How much of the electricity going into an old incandescent bulb came out as visible light?", a: ["Less than 10%", "About half", "About 75%", "Almost all of it"],
      why: "More than 90% left as heat. That is why old bulbs were too hot to touch and why LEDs, which give the same light for a fraction of the power, saved so much." },
    { c: "e2", q: "Why does a pressure cooker cook food so much faster?", a: ["Higher pressure lets the water get hotter than 100 \u00b0C", "The pressure squeezes heat into the food", "Steam moves faster than boiling water", "It traps the food's own heat inside"],
      why: "Water boils at 100 \u00b0C only at sea-level pressure. Sealing the pot raises the pressure, so water stays liquid up to about 120 \u00b0C, and cooking speeds up a lot." },

    /* ---------- Hard: heat and pressure ---------- */
    { c: "h1", q: "At the top of Mount Everest, water boils at about...", a: ["70 \u00b0C", "100 \u00b0C, like everywhere", "110 \u00b0C", "40 \u00b0C"],
      why: "The air pressure up there is about a third of sea level, so water boils at roughly 70 \u00b0C. Climbers cannot properly cook pasta, even at a full boil." },
    { c: "h1", q: "A sealed flask of hot water has stopped boiling. You pour cold water over the outside. What happens?", a: ["It starts boiling again", "Nothing, it just cools", "The glass bends inward slowly", "Ice forms inside the flask"],
      why: "The cold glass condenses the steam inside, which lowers the pressure, which lowers the boiling point below the water's temperature. You can make water boil by cooling it." },
    { c: "h1", q: "A steel washer with a hole in the middle is heated. The hole gets...", a: ["Bigger", "Smaller", "Stays the same", "Oval"],
      why: "Everything in the washer expands, including the ring of metal around the hole, so the hole grows as if it were made of steel too. Mechanics use this to fit bearings and gears onto shafts." },
    { c: "h1", q: "Wet laundry is hung outside at -10 \u00b0C. Can it still dry?", a: ["Yes, the ice turns straight into vapour", "No, it just freezes solid", "Only once it thaws", "Only in the wind"],
      why: "Ice can go straight to vapour without melting, called sublimation. It is slow, but frozen laundry really does dry, and so do freezer-burnt foods." },
    { c: "h1", q: "Why does steam at 100 \u00b0C burn you much worse than water at 100 \u00b0C?", a: ["It releases a lot of extra heat as it turns back into water", "Steam is actually much hotter", "Steam goes deeper into the skin", "Steam carries tiny bits of metal from the pot"],
      why: "Turning water into steam soaks up a huge amount of energy, about five times what it took to heat it from 0 to 100 \u00b0C. All of it comes back out when steam condenses on your skin." },
    { c: "h1", q: "Three tanks are filled to the same height: a narrow pipe, a wide tank and a cone. Where is the pressure at the bottom highest?", a: ["The same in all three", "The wide tank, it holds the most water", "The cone, it pushes inward", "The narrow pipe, it focuses the weight"],
      why: "Pressure in still water depends only on its depth, not the shape or amount. This is why a tall thin pipe of water can burst a barrel, a demonstration Pascal is said to have done." },

    /* ---------- Hard: forces and structures ---------- */
    { c: "h2", q: "For the same amount of steel, which makes the stiffest beam?", a: ["A hollow tube", "A solid round bar", "A flat strip", "A bundle of thin wires"],
      why: "In bending, the material far from the centre does most of the work. A tube puts all its metal out there, which is why bike frames, scaffolding and bones are hollow." },
    { c: "h2", q: "Fresh glass fibres can be stronger in tension than steel. So why does a window break so easily?", a: ["Tiny scratches on its surface concentrate the stress", "Window glass is a different, softer chemical", "Glass is always weak, the fibre claim is a myth", "Glass gets weaker as it ages and dries out"],
      why: "A microscopic scratch makes the stress at its tip many times higher than the average, and the crack runs. Steel can bend at a crack and blunt it. Glass cannot." },
    { c: "h2", q: "Why are aeroplane windows rounded, not square?", a: ["Sharp corners concentrate stress and start cracks", "Round windows are cheaper to make", "They give passengers a wider view", "They are easier to keep clean"],
      why: "Every flight pressurises the cabin and stretches the skin. At a sharp corner the stress piles up. Fatigue cracks at window and hatch corners helped cause the de Havilland Comet crashes in the 1950s." },
    { c: "h2", q: "You cut a spring exactly in half. Each half is...", a: ["Twice as stiff", "Half as stiff", "Just as stiff", "Floppy, it loses its shape"],
      why: "A spring's stretch is shared by all its coils. With half the coils, the same pull stretches it half as far, so each half is twice as stiff." },
    { c: "h2", q: "A truck brakes hard from 50 km/h, then from 100 km/h. How much longer is the stopping distance from 100?", a: ["About four times longer", "About twice as long", "About the same", "About eight times longer"],
      why: "The brakes have to remove the moving energy, and that grows with speed squared. Double the speed means four times the energy and four times the distance." },
    { c: "h2", q: "To start a quick turn to the left on a bike or motorbike at speed, the rider's hands first push the bars...", a: ["Briefly to the right", "To the left", "Straight, they only lean", "Down, to dip the front"],
      why: "Steering right for a moment kicks the wheels out from under you to the right, so the bike leans left, and the lean makes the turn. Motorcycle riders train this on purpose. It is called countersteering." },

    /* ---------- Very hard: industrial energy (the energy audit work I do) ---------- */
    { c: "v1", q: "Which of these uses the most electricity in the world?", a: ["Electric motors", "Lighting", "Computers and data centres", "Electric heaters"],
      why: "Motors drive pumps, fans, compressors and conveyors everywhere, and use about 45% of the world's electricity. That is why so many energy audit savings start with motors." },
    { c: "v1", q: "A factory compressor turns electricity into compressed air. Roughly how much of that electricity ends up as useful work at the air tool?", a: ["Around a tenth", "About half", "About 80%", "Nearly all of it"],
      why: "Most of the energy becomes heat in the compressor, and more is lost in leaks and pressure drops. Compressed air is one of the most expensive forms of energy in a factory." },
    { c: "v1", q: "In a typical factory, how much of the compressed air is lost through leaks?", a: ["A fifth to a third", "Under 1%", "About 5%", "More than three quarters"],
      why: "Leaks hiss away in fittings and hoses, often unheard over the noise. Finding and fixing them is one of the cheapest savings an energy audit can recommend." },
    { c: "v1", q: "A fan is slowed to half its speed with a variable-speed drive. Its power drops to roughly...", a: ["An eighth", "A half", "A quarter", "It stays the same"],
      why: "For fans and pumps, flow goes with speed, pressure with speed squared and power with speed cubed. Half speed, about one eighth of the power, in theory. Real systems save less, but still a lot." },
    { c: "v1", q: "A factory's electricity bill can depend heavily on...", a: ["Its single busiest 15 minutes of the month", "How many hours the lights are on", "The number of machines it owns", "The weather at the power station"],
      why: "Many industrial tariffs add a demand charge set by the highest average power over any 15 or 30 minutes. Starting every machine at once on a Monday morning can cost more than a quiet week." },
    { c: "v1", q: "How much of the electricity an air compressor uses can be recovered as useful heat, for example to warm a building?", a: ["Up to about 80 to 90%", "Almost none, it is all lost", "About 10%", "Exactly 50%"],
      why: "Almost all the electricity a compressor uses ends up as heat. With heat recovery ducting or a heat exchanger, most of it can heat space or water instead of being blown outside." },

    /* ---------- Expert: trips up engineers ---------- */
    { c: "x1", q: "Can adding insulation to a thin hot pipe or wire make it lose more heat?", a: ["Yes, below a critical thickness", "No, insulation always cuts heat loss", "Only if the insulation is wet", "Only for metal insulation"],
      why: "Insulation slows conduction but adds outer surface area for heat to escape from. On a thin pipe or wire, the extra surface wins until the insulation passes a critical radius, about k / h. Electrical wires use this to stay cooler." },
    { c: "x1", q: "What actually brought down the Tacoma Narrows Bridge in 1940?", a: ["Wind-driven flutter that fed energy into the twisting", "Simple resonance with gusts at its natural frequency", "Marching soldiers in step", "An earthquake during a storm"],
      why: "Textbooks often say resonance, but the wind was steady. The twisting deck shaped the airflow so that the wind pushed it a little more each cycle, called aeroelastic flutter. It changed how every suspension bridge since is designed." },
    { c: "x1", q: "A sailor holds a ship's rope that is wrapped a few times round a post. Why can one person hold a huge pull?", a: ["Friction grows exponentially with each turn", "The post takes the load, the turns do not matter", "The rope stretches and absorbs the force", "The turns act like pulleys and halve the force each time"],
      why: "Each bit of contact multiplies the holding force, so friction grows exponentially with the angle wrapped, the capstan equation. A few turns can turn a person's grip into tonnes of holding force." },
    { c: "x1", q: "When does an electric motor draw the most current?", a: ["When it is stalled or just starting", "At full speed with no load", "At full load and full speed", "When it is switching off"],
      why: "A spinning motor makes a back voltage that opposes the supply. Stalled, there is no back voltage, so current is limited only by the winding resistance, often five to eight times the rated current. This is how stalled motors burn out." },
    { c: "x1", q: "The popular wing explanation says air over the top must meet the air below at the back edge. What really happens?", a: ["The air over the top arrives first, well ahead", "They meet exactly, as the theory says", "The air below arrives first", "The two streams never meet again"],
      why: "Wind tunnel smoke shows the upper air arriving much earlier, so the equal-time story is wrong. Lift comes from the wing turning the airflow downward, with lower pressure on top." },
    { c: "x1", q: "You fully close the outlet valve of a typical centrifugal pump. What happens to the motor power?", a: ["It drops to its lowest", "It rises to its highest", "It stays the same", "It goes to zero"],
      why: "With no flow, the pump only churns water, and for a normal radial pump that takes the least power. That is why they are started against a closed valve. Axial-flow pumps do the opposite." },

    /* ---------- Expert: even professors get these ---------- */
    { c: "x2", q: "Your coffee is too hot and you will drink it in 5 minutes. To have it coolest then, add the cold milk...", a: ["Just before drinking", "Right away", "It makes no difference", "Half now, half later"],
      why: "Hot things lose heat faster the hotter they are compared with the room. Keeping the coffee hotter for longer, by adding milk last, lets it shed more heat, so it ends up colder." },
    { c: "x2", q: "A car accelerates hard from a stop. A helium balloon floating inside moves...", a: ["Forward, toward the windscreen", "Backward, like the passengers", "Stays still", "Up to the roof only"],
      why: "Accelerating pushes the air in the car toward the back, making it denser there. The balloon floats away from denser air, just as it floats up, so it goes forward." },
    { c: "x2", q: "A loaded cargo ship sails from the sea into a freshwater river. It floats...", a: ["Lower in the water", "Higher in the water", "At exactly the same level", "Lower, but only if it is moving"],
      why: "Fresh water is less dense than salt water, so the ship must push aside more of it to carry the same weight. Ships carry load lines painted for fresh and tropical water." },
    { c: "x2", q: "How hard would you have to pull a heavy rope to make it perfectly straight and level between two posts?", a: ["Infinitely hard, it can never be perfectly straight", "Just more than its weight", "Twice its weight", "It depends only on the rope length"],
      why: "A perfectly straight rope cannot hold up its own weight, because the tension would have no upward part. Every power line and cable sags, and pulling tighter only shrinks the sag." },
    { c: "x2", q: "Does the Earth's rotation decide which way water swirls down a bathroom sink?", a: ["No, the sink's shape and leftover motion decide it", "Yes, always clockwise in the northern hemisphere", "Yes, but only near the equator", "Yes, always anticlockwise in the north"],
      why: "The Coriolis effect is real but far too weak for something sink-sized. It matters for hurricanes, which are hundreds of kilometres across." },
    { c: "x2", q: "Why do workers cut grooves into fresh concrete pavements every metre or so?", a: ["To make cracks form neatly in the grooves", "To help rain drain away", "To stop people slipping", "To make it look like tiles"],
      why: "Concrete shrinks as it cures and cools, and it will crack somewhere. The grooves are planned weak lines, so the cracks hide in them instead of wandering across the slab." },
  ];
  var TAGS = { e1: "Myths", e2: "Energy at home", h1: "Heat and pressure", h2: "Forces and structures", v1: "Factory energy", p: "From my projects", x1: "Trips up engineers", x2: "Even professors" };
  var LEVELS = [
    { key: "e1", name: "Myths most people believe", note: "Six things nearly everyone gets wrong about heat, light and kitchens." },
    { key: "e2", name: "Energy at home", note: "Heat pumps, solar panels and light bulbs, with a few surprises." },
    { key: "h1", name: "Heat and pressure", note: "Boiling, freezing and expanding, where intuition lets you down." },
    { key: "h2", name: "Forces and structures", note: "Why tubes, round windows and countersteering work." },
    { key: "v1", name: "Factory energy", note: "From the industrial energy audits I work on: where the money really goes." },
    { key: "p", name: "Ideas behind my projects", note: "The engineering behind the machines on this site." },
    { key: "x1", name: "Trips up engineers", note: "Insulation that heats, bridges that flutter, pumps that relax. Engineers often miss these." },
    { key: "x2", name: "Even professors get these", note: "Coffee, balloons and ships. Simple setups, surprising answers." }
  ];
  var PER = 6;
  var T = api.track({ seq: false, tiers: [
    { name: "Easy", note: "Everyday surprises. No maths, no timer.", levels: LEVELS.slice(0, 2) },
    { name: "Hard", note: "Heat, pressure and forces.", levels: LEVELS.slice(2, 4) },
    { name: "Very hard", note: "Real industrial energy, and the ideas behind my projects.", levels: LEVELS.slice(4, 6) },
    { name: "Expert", note: "Counter-intuitive results that catch out professionals.", levels: LEVELS.slice(6) }
  ] });
  function totalStars() { return T.levels.reduce(function (a, l) { return a + T.stars(l.i); }, 0); }
  /* realistic targets: 3 stars allows a slip, and half right already passes */
  function starsFor(s, n) { var f = s / n + 1e-9; return f >= 0.83 ? 3 : f >= 0.66 ? 2 : f >= 0.5 ? 1 : 0; }
  function needFor(k, n) { return Math.ceil([0.5, 0.66, 0.83][k] * n - 1e-9); }

  var li = T.resume(), lv = LEVELS[li], round = [], qi = 0, score = 0, streak = 0, bestStreak = 0, answered = false, running = false, order = [];
  var root = document.createElement("div"); root.className = "dom-game qz";
  api.view.appendChild(root);
  var card, optBtns = [], fb, nextBtn;

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function makeRound() { return shuffle(BANK.filter(function (q) { return q.c === lv.key; })).slice(0, PER); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function show() {
    var Q = round[qi]; answered = false;
    order = shuffle([0, 1, 2, 3]);
    root.innerHTML = "";
    card = document.createElement("div"); card.className = "qz-card";
    card.innerHTML = '<div class="qz-top"><span class="qz-tag">' + TAGS[Q.c] + '</span><span class="qz-count">Question ' + (qi + 1) + " of " + round.length + "</span></div>" +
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
  function result(ok, rightText) {
    var Q = round[qi];
    if (ok) { score++; streak++; bestStreak = Math.max(bestStreak, streak); api.sfx(streak >= 2 ? "combo" : "good", streak);
      if (streak === 3) api.callout("Great!", "great"); else if (streak === 5) api.callout("On fire!", "perfect");
      if (streak >= 3) api.pop(); } else { streak = 0; api.sfx("bad"); api.buzz(40); }
    var last = qi === round.length - 1;
    fb.innerHTML = '<p class="qz-res ' + (ok ? "ok" : "no") + '">' + (ok ? (streak >= 3 ? "Correct, " + streak + " in a row." : "Correct.") : "Surprising, right? The answer is " + esc(rightText) + ".") + "</p>" +
      "<p>" + esc(Q.why) + (Q.proj ? ' <a href="' + Q.proj + '">Read about the ' + esc(Q.pl) + "</a>." : "") + "</p>";
    nextBtn = document.createElement("button"); nextBtn.type = "button"; nextBtn.className = "btn btn-primary btn-sm qz-next";
    nextBtn.textContent = last ? "See my score" : "Next question";
    nextBtn.addEventListener("click", next);
    fb.appendChild(nextBtn);
    card.querySelector(".qz-bar span").style.width = ((qi + 1) / round.length * 100) + "%";
    hud();
    setTimeout(function () { if (nextBtn && document.body.contains(nextBtn)) nextBtn.focus({ preventScroll: true }); if (fb.scrollIntoView) fb.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 30);
  }
  function answer(k) {
    if (!running || answered) return;
    answered = true;
    var Q = round[qi], ok = k >= 0 && order[k] === 0;
    optBtns.forEach(function (b, i) {
      b.disabled = true;
      if (order[i] === 0) { b.classList.add("right"); b.insertAdjacentHTML("beforeend", '<span class="qz-mark">\u2713<span class="sr-only"> correct answer</span></span>'); }
      else if (i === k) { b.classList.add("wrong"); b.insertAdjacentHTML("beforeend", '<span class="qz-mark">\u2717<span class="sr-only"> your answer</span></span>'); }
    });
    result(ok, Q.a[0]);
  }
  function next() {
    if (!answered) return;
    if (qi < round.length - 1) { qi++; show(); } else finish();
  }
  function finish() {
    running = false; root.innerHTML = "";
    var n = round.length, s = starsFor(score, n), need = needFor(0, n);
    var pb = api.save("qb-" + lv.key); if (pb == null || score > pb) api.save("qb-" + lv.key, score);
    var rec = s ? T.record(li, s) : null, nx = (li + 1) % LEVELS.length;
    if (s) api.best.set(totalStars(), "\u2605 " + totalStars(), "max");
    api.say("Quiz finished. " + score + " out of " + n + ".");
    var msg = score === n ? "Full marks. That is rare on this set." : s ? "That beats most people on these." : "These catch most people out. Every one has a short reason worth reading.";
    if (pb != null && score <= pb) msg += " Your best here: " + pb + " of " + n + ".";
    api.finish({
      title: s ? (s === 3 ? "Brilliant!" : "Well done!") : (score >= need - 1 ? "So close!" : "Tricky, right?"), stars: s || null, rec: rec, level: lv.name, score: score + " / " + n,
      count: score, countLabel: "of " + n + " right", newBest: pb != null && score > pb,
      html: "<p>" + msg + "</p><p>Next up: <b>" + esc(LEVELS[nx].name) + "</b>.</p>",
      near: s && s < 3 ? "Get " + needFor(s, n) + " right for " + (s + 1) + " stars." : "",
      next: function () { load(nx, true); }, retry: function () { load(li, false); begin(); }, levels: showMap,
      extra: [{ label: "See my projects", href: "index.html#projects" }]
    });
  }
  function begin() { api.clearOverlay(); round = makeRound(); qi = 0; score = 0; streak = 0; bestStreak = 0; running = true; show(); }
  function load(i, intro) {
    li = i; lv = LEVELS[i]; running = false; round = []; qi = 0; score = 0; streak = 0; root.innerHTML = ""; hud();
    if (intro !== false) api.overlay("<h3>" + lv.name + "</h3><p>" + lv.note + "</p><p>" + PER + " quick questions. No maths, no timer. Each answer comes with the reason.</p>",
      [{ label: "Start", primary: true, onClick: begin }, { label: "Pick a set", onClick: showMap }]);
  }
  function showMap() { running = false; T.map(li, function (i) { load(i, true); }); }
  function hud() {
    api.hud("<span><b>" + T.label(li) + "</b></span><span>Question <b>" + Math.min(qi + 1, round.length || PER) + "/" + (round.length || PER) + "</b></span><span>Score <b>" + score + "</b></span>");
  }

  api.on(root, "keydown", function (e) {
    if (e.target && e.target.tagName === "A") return;
    if (!answered && /^[1-4]$/.test(e.key)) { e.preventDefault(); answer(+e.key - 1); }
    else if (answered && e.key === "Enter" && e.target !== nextBtn) { e.preventDefault(); next(); }
  });

  api.info("<p>Short sets of surprising engineering questions, from everyday myths to results that catch out professionals. No maths and no timer: just pick the answer you believe, then read why. On a keyboard, press <kbd>1</kbd> to <kbd>4</kbd> to answer and <kbd>Enter</kbd> for the next question.</p>");
  api.controls([
    { label: "Sets", onClick: showMap },
    { label: "Restart", onClick: function () { load(li, false); begin(); } }
  ]);
  return {
    start: function () { load(li, true); },
    stop: function () { running = false; },
    debug: {
      levels: LEVELS, track: T, load: load, begin: begin, round: function () { return round; },
      state: function () { return { li: li, qi: qi, score: score, streak: streak, answered: answered, running: running, n: round.length, correctKey: order.indexOf(0) }; },
      bank: function () { return BANK; },
      answer: answer, next: next
    }
  };
});
