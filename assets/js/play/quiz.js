/* Engineer's Quiz: four tiers, from concept questions on energy, thermodynamics, fluids and machine design to typed-in calculations from real energy audits. */
PG.register("quiz", function (api) {
  "use strict";
  /* a[0] is the right answer; options are shuffled when shown. Project questions teach the general idea behind a project, and their facts come from the case studies on this site. */
  var P = "projects/";
  var BANK = [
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
    { c: "p", q: "How far does the outermost fin panel rotate from closed to open?", a: ["90\u00b0", "45\u00b0", "180\u00b0", "360\u00b0"],
      why: "The outermost panel makes a quarter turn. The linkage carries the other four panels along with it, so the whole wing folds smoothly into the pillar.", proj: P + "fin-gate.html", pl: "Automatic Fin Gate" },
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
    { c: "e", q: "In a heat pump, where does the refrigerant pick up heat from the cold outdoor air?", a: ["In the evaporator", "In the compressor", "In the condenser", "In the expansion valve"],
      why: "Its pressure is held so low that it boils below the outdoor temperature, so heat flows into it. The compressor then raises its pressure and temperature, and it gives that heat up indoors in the condenser." },
    { c: "e", q: "What is the ideal (Carnot) heating COP for moving heat from 0 \u00b0C outdoor air into 35 \u00b0C floor-heating water?", a: ["About 8.8", "About 1.0", "About 35", "About 0.9"],
      why: "Ideal heating COP = T(hot) / (T(hot) \u2212 T(cold)) in kelvin: 308 / 35 \u2248 8.8. A good real heat pump reaches about half of that, a COP near 4 at these conditions." },
    { c: "e", q: "Why does an air-source heat pump's COP fall as the weather gets colder?", a: ["It must lift heat across a bigger temperature gap", "Cold air holds too little heat to extract usefully", "The refrigerant gets too viscous to pump well", "Its compressor motor loses efficiency in the cold"],
      why: "The ideal COP is T(hot) / (T(hot) \u2212 T(cold)), so the gap between indoors and outdoors drives it. Cold-climate models use variable-speed and vapour-injection compressors to keep heating down to about \u221225 \u00b0C." },
    { c: "e", q: "Why do heat pumps work best with underfloor heating or large radiators?", a: ["They heat the home with cooler water", "They stop the outdoor unit icing up", "They let the compressor rest at night", "They store heat in the floor for days"],
      why: "A bigger warm surface delivers the same heat with water at 30\u201340 \u00b0C instead of 60\u201370 \u00b0C. A smaller temperature lift means a higher COP." },
    { c: "e", q: "On a cold, damp day an air-source heat pump briefly runs in reverse. Why?", a: ["To melt frost off the outdoor coil", "To push stale air out of the house", "To top up its refrigerant from the air", "To test its own safety valves"],
      why: "Moisture freezes on the outdoor coil once its surface drops below 0 \u00b0C, which can happen even when the air is a few degrees above freezing. The ice blocks airflow, so a short reverse cycle sends hot refrigerant outside to clear it." },
    { c: "e", q: "A heat pump gives about 3 kWh of heat for every 1 kWh of electricity. How?", a: ["It moves heat in rather than making it", "It burns a little fuel as well", "It stores up heat from the summer", "It turns electricity into extra energy"],
      why: "Like a fridge working in reverse, it uses electricity to pump heat that is already in the outside air or ground into the house. Energy is still conserved: 1 kWh of work plus 2 kWh from outside." },
    { c: "e", q: "Why does a ground-source heat pump usually beat an air-source one in a cold winter?", a: ["Deep soil stays near the year's average temperature", "Heat rising from the Earth's core warms the loop", "The buried loop does not need a compressor", "Buried pipes are sheltered from the wind chill"],
      why: "A few metres down, soil hardly changes through the year and sits near the local annual average, around 10\u201313 \u00b0C in much of the US Midwest. Lifting heat from 10 \u00b0C instead of \u221215 \u00b0C air means a far higher COP." },
    { c: "e", q: "Why are new heat pumps moving from R-410A to refrigerants like R-32, propane and CO\u2082?", a: ["Their global warming potential is far lower", "They need no compressor oil, so they last longer", "They let the unit work without an expansion valve", "They are nonflammable, so they are safer to fit"],
      why: "If it leaks, R-410A traps about 2,000 times as much heat over 100 years as the same mass of CO\u2082. R-32 is about 675, propane about 3 and CO\u2082 1. Propane is flammable, so charge sizes are limited." },
    { c: "e", q: "Why do solar panels make less power on very hot sunny days?", a: ["Their voltage drops as the cells heat up", "Hot air scatters part of the incoming sunlight", "Heat makes the cells' current fall sharply", "The inverter throttles output above 30 \u00b0C"],
      why: "Silicon panels lose about 0.3\u20130.4 % of their power for every degree above 25 \u00b0C, and in full sun the cells often run 20\u201330 \u00b0C hotter than the air." },
    { c: "e", q: "Roughly what share of sunlight do good commercial silicon solar panels turn into electricity?", a: ["About 20\u201323 %", "About 10\u201312 %", "About 35\u201340 %", "About 50\u201355 %"],
      why: "The theoretical limit for a single silicon cell is about 29 %, so the best panels are already fairly close. Stacked (tandem) cells, such as perovskite on silicon, can go higher." },
    { c: "e", q: "For the most energy over a year, a fixed solar panel is usually tilted at roughly what angle?", a: ["About the site's latitude", "Flat, so it sees the whole sky", "Vertical, facing the equator", "About 60\u00b0 in every location"],
      why: "Tilting at about the latitude, facing the equator, points the panel at the sun's average midday height across the year. In much of the US Midwest that is around 40\u00b0." },
    { c: "e", q: "What does maximum power point tracking (MPPT) in a solar inverter do?", a: ["Holds the panels at their best voltage", "Turns the panels to follow the sun", "Stores surplus midday power in a battery", "Caps the current so panels don't overheat"],
      why: "A panel's power depends on the voltage it is run at, and the best point moves with sunlight and temperature. MPPT keeps adjusting the voltage to stay at the knee of the I\u2013V curve." },
    { c: "e", q: "Why can shade on just a few cells sharply cut a whole string of solar panels' output?", a: ["Cells in series must carry the same current", "Shaded cells feed power back into the grid", "The inverter shuts down whenever it sees shade", "Shade lowers the voltage of every cell in the string"],
      why: "A shaded cell limits the current for everything in series with it and can overheat. Bypass diodes route current around shaded groups, and optimisers or microinverters let each panel work on its own." },
    { c: "e", q: "Which turns a larger share of the sunlight that hits it into useful energy?", a: ["A solar water-heating collector", "A silicon solar panel of the same size", "They capture almost exactly the same share", "It depends only on the colour of the glass"],
      why: "Solar thermal collectors turn roughly half or more of the sunlight into heat, while PV turns about a fifth into electricity. Electricity is the more valuable and flexible form, though." },
    { c: "e", q: "What problem does the \u201cduck curve\u201d describe on grids with lots of solar?", a: ["A midday dip, then a steep evening ramp", "Solar panels making most power at dawn", "Output falling as panels age each year", "Solar farms shading each other in winter"],
      why: "Net demand, what is left after solar, sinks at midday and then climbs fast as the sun sets and people get home. California sees this daily, and batteries and flexible loads are the main fixes." },
    { c: "e", q: "Why is compressed air often called the most expensive utility in a factory?", a: ["Only about 10 % of its input becomes useful work", "Its electricity is billed at a higher industrial rate", "Compressors must run round the clock to hold pressure", "The air must be dried with costly chemicals"],
      why: "Most of a compressor's input ends up as heat. Leaks, high pressure settings and using air for jobs like blowing off parts make it worse, so energy audits often start here." },
    { c: "e", q: "In a typical factory with no leak programme, roughly how much compressed air is lost to leaks?", a: ["About 20\u201330 %", "Less than 1 %", "About 70\u201380 %", "None, the systems are sealed"],
      why: "That is the US Department of Energy's typical figure. Leaks are found with ultrasonic detectors and are among the cheapest savings in an energy audit." },
    { c: "e", q: "A plant lowers its compressed-air pressure setting by 2 psi. Roughly how much compressor energy does that save?", a: ["About 1 %", "About 10 %", "About 25 %", "Nothing at all"],
      why: "A common rule of thumb is about 1 % for every 2 psi. Many plants run higher than their tools need, so lowering the setpoint is a frequent audit recommendation." },
    { c: "e", q: "What happens to most of the electricity an air compressor uses?", a: ["It becomes heat, much of which can be recovered", "It is stored as pressure energy in the receiver tank", "Most of it is lost as noise and vibration", "It goes into drying the moisture out of the air"],
      why: "About 80\u201393 % becomes heat in the cooling air or oil. A heat recovery unit can capture much of it for space heating or warming process water." },
    { c: "e", q: "A fan on a variable-speed drive slows to 80 % speed. Roughly how much power does it need?", a: ["About half", "About 80 %", "About 64 %", "About the same"],
      why: "For fans and centrifugal pumps, power goes with speed cubed: 0.8\u00b3 \u2248 0.51. That is why variable-speed drives save so much compared with throttling the flow with a damper or valve." },
    { c: "e", q: "Roughly what share of electricity in US manufacturing goes to motor-driven systems?", a: ["About two-thirds", "About one-tenth", "About one-quarter", "About one-third"],
      why: "Pumps, fans, compressors and conveyors all run on motors, so right-sizing motors and adding variable-speed drives are some of the biggest levers in industrial efficiency." },
    { c: "e", q: "A factory starts all its big motors at once every morning. Why can that raise its bill even if daily kWh stay the same?", a: ["Bills include a charge for the month's peak kW", "Starting a motor uses most of a day's energy", "The inrush current is billed as hours of running", "Motors run backward for a few seconds"],
      why: "Commercial and industrial tariffs usually add a demand charge on the highest 15- or 30-minute average power in the month. Staggering start-ups can cut it without saving a single kWh." },
    { c: "e", q: "Why do utilities charge factories with a low power factor extra?", a: ["The grid carries extra current that does no work", "A low power factor makes the meter read too low", "It means the factory's motors use more kWh", "It pushes the local supply voltage too high"],
      why: "Induction motors draw reactive current to magnetise their cores. It does no useful work but still heats cables and transformers. Capacitors near the load supply it locally and raise the power factor." },
    { c: "e", q: "A steam trap has failed open. What is the problem?", a: ["Live steam escapes with the condensate", "Condensate backs up and floods the line", "Boiler pressure climbs until it trips", "Air gets sucked into the steam system"],
      why: "A trap should let only condensate out. A failed-open trap blows costly steam straight into the return line or the air, which is why steam audits survey every trap." },
    { c: "e", q: "Why are condensing boilers more efficient than older boilers?", a: ["They condense the water vapour in the flue gas", "They burn the fuel at a higher flame temperature", "They preheat the combustion air with electricity", "They hold more water, so standby losses are lower"],
      why: "Cooling the flue gas below about 55 \u00b0C condenses its water vapour and releases latent heat that older boilers send up the chimney. Efficiency can pass 90 %, but only with cool return water." },
    { c: "e", q: "A data centre has a PUE of 1.5. What does that mean?", a: ["Two-thirds of its power reaches the IT gear", "Its cooling uses 1.5 kW per 1 kW of IT", "It uses 50 % less energy than the average site", "Its servers run at 150 % of their rated load"],
      why: "Power usage effectiveness is total facility power divided by IT power, so 1 / 1.5, two-thirds, reaches the servers and the rest goes to cooling, lighting and power conversion. A perfect score would be 1.0." },
    { c: "e", q: "Why are many data centres moving from air cooling to liquid cooling?", a: ["Water carries far more heat than air", "Liquid cooling needs no pumps at all", "Air cooling causes chips to rust", "Water conducts electricity away from chips"],
      why: "Per litre, water carries about 3,500 times more heat than air for the same temperature rise, so it can pull heat from dense, hot chips with far less fan power." },
    { c: "e", q: "Why does electricity travel long distances on very high voltage lines?", a: ["Less current, so less heat lost in the wires", "High voltage pushes electricity along faster", "Low voltage would arc between the long spans", "High voltage keeps the wires from icing up"],
      why: "Power lost in a wire is I\u00b2R. For the same power, raising the voltage ten times cuts the current ten times and the loss a hundred times." },

    /* ---------- thermodynamics, fluids and heat transfer ---------- */
    { c: "t", q: "Refrigerant passes through an expansion valve. Which property stays essentially the same?", a: ["Enthalpy", "Entropy", "Temperature", "Pressure"],
      why: "No work is done and almost no heat is exchanged, so the steady-flow energy equation gives h(in) = h(out). Entropy rises because the process is irreversible: work an expander could have recovered is simply lost." },
    { c: "t", q: "A heat pump has a cooling COP of 3 when run as an air conditioner. Running the same cycle in heating mode, what is its heating COP?", a: ["4", "3", "2", "1/3"],
      why: "Heat delivered = heat absorbed + compressor work. Dividing by the work gives COP(heating) = COP(cooling) + 1, which is why a heat pump's heating COP is always above 1." },
    { c: "t", q: "Why do multi-stage air compressors cool the air between stages?", a: ["Compressing cooler gas takes less work", "Cooling the air raises its pressure for free", "Cooler air is less likely to leak past the seals", "Cool air lets the motor run at lower speed"],
      why: "Compression work is \u222bv dp, and cooler gas takes up less volume. Intercooling pushes the process toward isothermal compression, the least-work path, and keeps discharge temperatures safe." },
    { c: "t", q: "In an insulated tank you mix 1 kg of water at 80 \u00b0C with 1 kg at 20 \u00b0C. What happens to the total energy and entropy?", a: ["Energy is conserved, entropy rises", "Both stay exactly the same", "Energy falls, entropy rises", "Energy is conserved, entropy falls"],
      why: "The mix settles at 50 \u00b0C with no energy lost, but the cold water gains more entropy than the hot water loses. That entropy generation is lost potential: a heat engine run between the two could have done work." },
    { c: "t", q: "Why is 1 kWh of electricity worth far more than 1 kWh of heat at 60 \u00b0C?", a: ["All of it can do work; little of that heat can", "Hot water always loses half its heat in the pipes", "Hot water loses its heat within a few hours", "A kWh of electricity contains more joules"],
      why: "With surroundings at 20 \u00b0C, at most 1 \u2212 293/333 \u2248 12 % of heat at 60 \u00b0C can become work. This idea, exergy, is why burning fuel or using resistance heaters to warm homes wastes so much, and why heat pumps make sense." },
    { c: "t", q: "In a steam power plant, why is the steam condensed back to water before it is pumped to the boiler?", a: ["Pumping liquid takes far less work", "Water holds more heat than steam", "Steam would corrode the pump", "The boiler only accepts cold water"],
      why: "Pump work is about v\u00b7\u0394p, and liquid water takes up a tiny fraction of steam's volume. So the feed pump uses only about 1 % of the turbine's output." },
    { c: "t", q: "In a gas turbine, roughly how much of the turbine's output goes back into driving its own compressor?", a: ["Around half", "About 1 %", "About 10 %", "Almost none"],
      why: "Compressing a gas takes far more work than pumping a liquid, so the back-work ratio of a gas turbine is often 40\u201360 %. That is why gas turbines only became practical once compressors and turbines were very efficient." },
    { c: "t", q: "What sets the best possible efficiency of a heat engine?", a: ["Its hot and cold temperatures", "Its size and its working fluid", "How many cylinders or stages it has", "How fast its output shaft spins"],
      why: "The Carnot limit is 1 \u2212 T(cold) / T(hot), in kelvin. A hotter source or a colder sink raises the ceiling, which is why turbine inlet temperatures keep climbing." },
    { c: "t", q: "On a temperature\u2013entropy (T\u2013s) diagram, what does the area under a reversible process curve represent?", a: ["The heat transferred", "The work done", "The change in enthalpy", "The change in pressure"],
      why: "For a reversible process \u03b4q = T ds, so heat is the area under the T\u2013s curve, just as boundary work is the area under the p\u2013v curve. The area a cycle encloses is its net work." },
    { c: "t", q: "Why does an evaporative (swamp) cooler work well in Phoenix but poorly in Miami?", a: ["It can only cool air toward its wet-bulb temperature", "Hot dry air holds more heat for the water to remove", "Humid air makes the pads grow mould and clog", "Water evaporates faster in salty coastal air"],
      why: "Water evaporates only until the air is saturated. Dry desert air at 40 \u00b0C may have a wet-bulb temperature near 20 \u00b0C, while humid air at 32 \u00b0C may already be near 27 \u00b0C, leaving little room to cool." },
    { c: "t", q: "Why does steam at 100 \u00b0C scald far worse than water at 100 \u00b0C?", a: ["Steam releases its latent heat as it condenses", "Steam has a higher specific heat than water", "Steam moves faster, so it transfers heat by impact", "Steam gets deeper into the skin's pores"],
      why: "Condensing 1 kg of steam releases about 2,260 kJ, more than five times the 420 kJ it takes to heat that water from 0 to 100 \u00b0C." },
    { c: "t", q: "What does the Reynolds number tell an engineer about a flow?", a: ["Whether inertia or viscosity dominates", "How fast pressure waves travel in the fluid", "How much heat the fluid carries per kg", "How strongly the fluid's density can change"],
      why: "Re = \u03c1VD/\u03bc compares inertial to viscous forces. In pipes, flow is usually laminar below about 2,300 and turbulent above about 4,000, which changes friction and heat transfer completely." },
    { c: "t", q: "In laminar pipe flow at the same flow rate, how does halving the pipe diameter change the pressure drop?", a: ["16 times", "2 times", "4 times", "32 times"],
      why: "Hagen\u2013Poiseuille gives \u0394p = 128\u03bcLQ / (\u03c0D\u2074). In turbulent flow it is even worse, close to D\u207b\u2075, which is why undersized pipes and ducts cost so much pumping energy." },
    { c: "t", q: "What is cavitation in a pump?", a: ["Vapour bubbles form at low pressure, then collapse", "Air is drawn in through a worn shaft seal and trapped", "The impeller rubs and wears a groove in its casing", "Liquid recirculates backward through the impeller"],
      why: "Where local pressure drops below the vapour pressure, often at the impeller eye, the liquid boils. The bubbles collapse violently as pressure recovers and pit the metal. Designers keep the suction head available (NPSHa) above what the pump needs (NPSHr)." },
    { c: "t", q: "Why do dimples let a golf ball fly farther?", a: ["They make the flow turbulent, which shrinks the wake", "They keep the flow laminar, cutting skin friction", "They trap pockets of air that lift the ball", "They spread the ball's spin evenly across its surface"],
      why: "A turbulent boundary layer carries more momentum near the surface, so it clings to the ball longer before separating. The smaller wake can roughly halve the drag at golf-ball speeds." },
    { c: "t", q: "Air escapes from a high-pressure tank through a nozzle. Below a certain outside pressure, lowering it further no longer raises the flow. Why?", a: ["The throat flow has reached the speed of sound", "Friction in the nozzle rises to cancel the gain", "The gas cools so much that it starts to liquefy", "The tank pressure falls to match the outside"],
      why: "Once the throat reaches Mach 1, which for air happens when the outside pressure is below about 53 % of the tank pressure, changes downstream cannot travel upstream. The flow is choked, which is used to meter gas flows and size relief valves." },
    { c: "t", q: "Why can slamming a valve shut on a long water pipe burst it?", a: ["The water's momentum becomes a pressure spike", "The water freezes as the flow suddenly stops", "The valve's closing force is passed to the pipe", "Static pressure doubles once nothing is moving"],
      why: "The Joukowsky equation gives \u0394p = \u03c1\u00b7c\u00b7\u0394v. With a pressure wave speed of about 1,000\u20131,400 m/s in a pipe, stopping water moving at 1 m/s faster than a pressure wave can cross the pipe and back adds roughly 10\u201314 bar." },
    { c: "t", q: "When can a cooling part be treated as one uniform temperature throughout?", a: ["When its Biot number is below about 0.1", "When its Reynolds number is well above 2,300", "When it is cooled by radiation rather than air", "When it is made of one uniform material"],
      why: "Bi = hL/k compares the resistance to heat flow inside the part with the resistance at its surface. A small Biot number means the inside keeps up with the surface, so a simple exponential cooling curve works." },
    { c: "t", q: "Adding plastic insulation to a thin electrical wire can make it lose heat faster. How?", a: ["The added surface outweighs the added resistance", "Thin plastic conducts heat better than thick plastic", "Covering the wire makes its current rise", "Insulation only resists heat on flat surfaces"],
      why: "Insulating a cylinder adds conduction resistance but also more outer surface for convection. Below the critical radius, k/h (about 1\u20132 cm for plastic in still air), the surface effect wins, which helps keep wires cool." },
    { c: "t", q: "Why do most industrial heat exchangers use counterflow rather than parallel flow?", a: ["A steadier temperature gap along its whole length", "It needs much less pumping power to push the fluids", "Scale and fouling cannot build up on its tubes", "It lets the two fluids flow at the same speed"],
      why: "Counterflow keeps a more even temperature difference along the whole length, so it moves more heat for the same area. It also lets the cold stream exit hotter than the hot stream exits, which parallel flow can never do." },
    { c: "t", q: "What goes wrong if a boiling surface passes its critical heat flux?", a: ["A vapour film forms and the surface overheats", "The liquid starts to freeze onto the surface", "Bubbles grow too small to carry the heat away", "The pressure drops and the liquid stops boiling"],
      why: "Past the critical heat flux, bubbles merge into a vapour blanket that insulates the surface. Its temperature can jump by hundreds of degrees and burn out boiler tubes. Water drops skating on a very hot pan (the Leidenfrost effect) ride on the same kind of film." },
    { c: "t", q: "Why does making heat sink fins longer stop helping after a point?", a: ["The far ends get nearly as cool as the air", "Aluminium stops conducting past a few cm", "Longer fins radiate heat back into the base", "Long fins vibrate and work loose from the base"],
      why: "Temperature falls along a fin, so its outer part has little temperature difference to push heat into the air. Fin efficiency drops, and past a certain length extra metal adds weight and cost but almost no cooling." },

    /* ---------- mechanics of materials, machine design and dynamics ---------- */
    { c: "m", q: "A slender column is made twice as tall with the same cross-section. What happens to the load at which it buckles?", a: ["It drops to a quarter", "It halves", "It stays the same", "It drops to an eighth"],
      why: "For a pin-ended column, Euler's buckling load is \u03c0\u00b2EI / L\u00b2, so it falls with length squared. It depends on stiffness (E), not strength, so a stronger steel does not help a slender column." },
    { c: "m", q: "A steel beam is swapped for one the same size made of steel twice as strong. How much does it bend under the same load?", a: ["About the same", "About half as much", "About twice as much", "It no longer bends"],
      why: "Deflection depends on stiffness, and nearly every steel has a Young's modulus near 200 GPa. Higher strength lets the beam carry more before it yields, not bend less." },
    { c: "m", q: "Doubling a rectangular beam's depth, at the same width, makes it how much stiffer in bending?", a: ["8 times", "2 times", "4 times", "16 times"],
      why: "The second moment of area is bh\u00b3/12, so depth counts cubed. That is why joists stand on edge and I-beams put their material far from the middle." },
    { c: "m", q: "A small round hole is drilled in a wide plate under tension. How high does the stress get at the edge of the hole?", a: ["About 3 times the average", "The same as the average", "About half the average", "About 10 times the average"],
      why: "A round hole has a stress concentration factor of 3. Sharper corners concentrate even more, which is why cracks grew from sharp-cornered cutouts in the de Havilland Comet's cabin, and why drilling a round hole at a crack's tip can stop it." },
    { c: "m", q: "Why do polished surfaces and generous fillets make a shaft last longer under repeated loading?", a: ["Fatigue cracks start at scratches and sharp corners", "Polishing hardens the steel all the way through", "Smooth shafts need far less lubricating oil", "Fillets remove weight, so the shaft vibrates less"],
      why: "Bending stress peaks at the surface, and any notch multiplies it. Removing scratches, adding fillets and shot peening, which leaves the surface in compression, all delay the start of a crack." },
    { c: "m", q: "Steel has a fatigue (endurance) limit but aluminium does not. What does that mean in practice?", a: ["Aluminium parts get a finite design life", "Aluminium cannot be used under repeated loads", "Steel parts never need inspecting for cracks", "Aluminium is immune to fatigue below its yield"],
      why: "Below roughly half its tensile strength, steel survives essentially unlimited cycles in tests. Aluminium's S\u2013N curve keeps falling, so aircraft structures get a design life and regular crack inspections." },
    { c: "m", q: "Twist a stick of chalk until it snaps and the break runs in a 45\u00b0 spiral. Why?", a: ["Brittle materials fail where tension is highest", "Chalk's grains are laid down in spiral layers", "Your fingers bend the stick while they twist it", "Shear stress is greatest on a 45\u00b0 spiral"],
      why: "Pure torsion puts the largest tensile stress at 45\u00b0 to the axis, and chalk is weak in tension, so it cracks along that helix. A ductile steel bar twisted to failure breaks flat across instead, on the plane of largest shear." },
    { c: "m", q: "A steel rod is fixed between two rigid walls and warmed by 50 \u00b0C. Roughly what stress builds up?", a: ["About 120 MPa", "About 1 MPa", "About 12 MPa", "About 1,200 MPa"],
      why: "Stress = E\u00b7\u03b1\u00b7\u0394T = 200 GPa \u00d7 12\u00d710\u207b\u2076 /\u00b0C \u00d7 50 \u00b0C \u2248 120 MPa, about half the yield strength of mild steel. The rod's length does not matter." },
    { c: "m", q: "Why does a cork slide into a wine bottle easily while a rubber stopper jams?", a: ["Cork barely widens when it is squeezed", "Cork is much softer and more flexible than rubber", "Rubber bonds chemically to the glass surface", "Cork shrinks as soon as it touches the wine"],
      why: "Cork's Poisson's ratio is close to 0, so pushing on its end hardly makes it bulge sideways. Rubber's is close to 0.5: it keeps its volume, so squeezing it lengthwise makes it fatter." },
    { c: "m", q: "Why are critical bolts tightened to a high preload, often about 75 % of their proof load?", a: ["So the clamped parts take most of the changing load", "Stretching a bolt work-hardens it and makes it stronger", "Friction in tight threads welds them together", "It squeezes water out so the threads cannot rust"],
      why: "A well-preloaded joint is much stiffer than the bolt, so an outside load mostly just eases the clamping force. The bolt sees only a small part of each load cycle, which protects it from fatigue and keeps the joint from loosening." },
    { c: "m", q: "Why do almost all gears use an involute tooth shape?", a: ["The ratio stays constant even if the centres shift", "It is the easiest tooth shape to cast in sand moulds", "The rolling teeth need no lubrication at all", "It lets any two gears mesh at any shaft angle"],
      why: "Involute teeth push along one fixed line of action, so the speed ratio stays exactly constant and small errors in centre distance do not cause jerky motion. They are also easy to cut with a straight-sided rack tool." },
    { c: "m", q: "A ball bearing's load is doubled. What happens to its rated life?", a: ["It drops to about an eighth", "It drops to about a half", "It drops to about a quarter", "It drops to about a sixteenth"],
      why: "Ball bearing life goes with (C/P)\u00b3, where C is the rated load and P the actual load. Roller bearings use an exponent of 10/3, so doubling their load cuts life to about a tenth." },
    { c: "m", q: "A gearbox's output shaft turns much slower than its input but carries the same power. Why must it be thicker?", a: ["Lower speed means higher torque", "Slow shafts wear out faster", "Slow shafts need more oil", "Thicker shafts spin more smoothly"],
      why: "Power = torque \u00d7 angular speed, so cutting speed tenfold raises torque tenfold. For the same shear stress, shaft diameter grows with the cube root of torque." },
    { c: "m", q: "Why are bicycle frames and roll cages made from tubes rather than solid rods?", a: ["Outer material does most of the work in bending", "Tubes are easier to bend into curved shapes", "Solid rods are much harder to weld into joints", "Air sealed inside a tube resists being squashed"],
      why: "Bending stiffness grows fast with distance from the centre, so the middle of a solid rod adds weight but little stiffness. A tube is nearly as stiff for much less weight, and I-beams use the same idea." },
    { c: "m", q: "In an ideal pin-jointed truss loaded only at its joints, what do the members carry?", a: ["Only tension or compression", "Only bending", "Only twisting", "Bending and twisting together"],
      why: "Pins cannot pass a bending moment, so each member just pulls or pushes along its length. That is how Bridge Builder colours its beams." },
    { c: "m", q: "Why should a machine never run steadily at its natural frequency?", a: ["Small forces build up into huge vibrations", "The motor draws no current at that exact speed", "Its bearings lose their lubrication", "No motor can hold that exact speed"],
      why: "At resonance each push lands in step with the motion. With 2 % of critical damping, the vibration can grow to about 25 times the static deflection, since the factor is 1 / (2\u03b6)." },
    { c: "m", q: "A spring and mass bounce at 2 Hz. The spring is made four times stiffer. What is the new natural frequency?", a: ["4 Hz", "8 Hz", "2 Hz", "1 Hz"],
      why: "Natural frequency is \u221a(k/m) / 2\u03c0, so four times the stiffness only doubles it. Adding mass lowers it the same way." },
    { c: "m", q: "A machine is set on springy mounts to stop its vibration reaching the floor. Where should its natural frequency on the mounts be?", a: ["Well below its running speed", "Exactly at its running speed", "Well above its running speed", "It makes no difference"],
      why: "Mounts only reduce the force sent to the floor once the running frequency is more than \u221a2 times the natural frequency. Soft mounts give a low natural frequency, so the machine must pass quickly through resonance as it starts up." },
    { c: "m", q: "A solid cylinder and a thin-walled pipe of the same mass and radius are released together on a ramp. Which reaches the bottom first?", a: ["The solid cylinder", "The thin-walled pipe", "They arrive together", "It depends on the slope"],
      why: "Both turn the same potential energy into motion, but the pipe has all its mass at the rim, so more of it goes into spinning. The cylinder reaches \u221a(4gh/3) at the bottom, the pipe only \u221a(gh)." },
    { c: "m", q: "Modern flywheel energy stores spin very fast rather than being very heavy. Why?", a: ["Stored energy grows with speed squared", "Heavy flywheels are impossible to balance well", "Fast flywheels can run without any bearings", "Light materials hold energy for longer"],
      why: "Kinetic energy is \u00bdI\u03c9\u00b2, so doubling the speed stores four times the energy, while doubling the mass only doubles it. The limit is the stress in the spinning rim, which is why high-end flywheels use carbon fibre." },
    { c: "m", q: "Why did some World War II Liberty ships crack in two in cold seas?", a: ["Their steel turned brittle at low temperature", "The welds rusted through in the cold salt water", "The ships were overloaded with cargo", "Floating ice punched holes in them"],
      why: "Ordinary carbon steel has a ductile-to-brittle transition. Below it, a crack at a weld or a sharp hatch corner can run through the hull with little energy. These failures helped make Charpy impact tests at service temperature standard for ship steel." },
    { c: "m", q: "Why are the hottest jet-engine turbine blades cast as a single crystal?", a: ["No grain boundaries, so they resist creep", "Single crystals conduct heat away much faster", "Single crystals are cheaper to cast", "Crystals reflect the flame's heat"],
      why: "At high temperature metals slowly stretch under load (creep), and grain boundaries are where it starts. Single-crystal nickel superalloy blades, with internal cooling and ceramic coatings, run in gas hotter than their own melting point." },
    { c: "m", q: "Bend a paper clip back and forth and it gets harder to bend at that spot before it snaps. Why?", a: ["Dislocations pile up and tangle (work hardening)", "The metal heats up and expands at the bend", "Bending squeezes out tiny air bubbles inside", "The bend cools quickly and hardens like quenching"],
      why: "Plastic bending creates and moves dislocations, the defects that let metals deform. As they pile up and tangle, more force is needed to move them, until the metal runs out of ductility and cracks." }
  ];
  /* ---------- calculation questions (Very hard: pick the number; Expert: type it) ----------
     Each generator draws fresh numbers, so a level never repeats exactly. MC distractors are the classic slips. */
  function rnd(a, b, s) { s = s || 1; return Math.round((a + Math.random() * (b - a)) / s) * s; }
  function sig(x, n) { n = n || 3; if (!isFinite(x)) return "?"; if (x === 0) return "0"; var d = Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(x)))); var v = (+x.toFixed(Math.min(d, 6))); return v.toLocaleString("en-US", { maximumFractionDigits: Math.min(d, 6) }); }
  var CP = 4.186, KW_TON = 3.517, HP = 0.7457;
  var GEN = {
    /* ===== heat pumps and refrigeration ===== */
    carnot: function () { var th = rnd(35, 55, 5), tc = rnd(-10, 10, 5), T = th + 273.15, d = th - tc, v = T / d;
      return { q: "Supply water at " + th + " \u00b0C, outdoor air at " + tc + " \u00b0C. What is the Carnot (ideal) heating COP?", v: v, u: "", d: [th / d, (tc + 273.15) / d, T / (tc + 273.15)],
        why: "COP = T_hot / (T_hot \u2212 T_cold) in kelvin: " + sig(T, 4) + " / " + d + " = " + sig(v) + ". Real units reach about half of this." }; },
    hpPower: function () { var q = rnd(6, 16, 1), c = rnd(2.6, 4.4, 0.1), v = q / c;
      return { q: "A heat pump delivers " + q + " kW of heat at a COP of " + c.toFixed(1) + ". How much electric power does it draw?", v: v, u: "kW", d: [q * c, q / (c - 1), q / (c + 1)],
        why: "COP = heat out / work in, so W = " + q + " / " + c.toFixed(1) + " = " + sig(v) + " kW. The other " + sig(q - v) + " kW comes from the outdoor air." }; },
    copHC: function () { var c = rnd(2.5, 4.5, 0.1), v = c + 1;
      return { q: "A heat pump cycle has a cooling COP of " + c.toFixed(1) + ". Ignoring losses, what is its heating COP on the same cycle?", v: v, u: "", d: [c - 1, c, c * 2],
        why: "Heat rejected = heat absorbed + work, so COP_h = COP_c + 1 = " + sig(v) + "." }; },
    cond: function () { var qe = rnd(8, 30, 1), w = rnd(2, 8, 0.5), v = qe + w;
      return { q: "An evaporator absorbs " + qe + " kW and the compressor draws " + w + " kW. How much heat must the condenser reject?", v: v, u: "kW", d: [qe - w, qe, qe * w / 4],
        why: "Energy balance on the cycle: Q_cond = Q_evap + W = " + qe + " + " + w + " = " + sig(v) + " kW." }; },
    tons: function () { var n = rnd(20, 200, 10), c = rnd(3, 6, 0.1), v = n * KW_TON / c;
      return { q: "A " + n + " ton chiller runs at full load with a COP of " + c.toFixed(1) + ". What is its electric input?", v: v, u: "kW", d: [n / c, n * KW_TON * c, n * KW_TON], 
        why: "1 ton of refrigeration = 3.517 kW. Cooling = " + sig(n * KW_TON) + " kW, so W = " + sig(n * KW_TON) + " / " + c.toFixed(1) + " = " + sig(v) + " kW." }; },
    secondLaw: function () { var th = rnd(40, 55, 5), tc = rnd(-5, 10, 5), cc = (th + 273.15) / (th - tc), c = rnd(2.4, 4.2, 0.1), v = c / cc * 100;
      return { q: "A heat pump measures COP " + c.toFixed(1) + " heating " + th + " \u00b0C water from " + tc + " \u00b0C air. What is its second-law efficiency?", v: v, u: "%", d: [c / (th / (th - tc)) * 100, c / ((tc + 273.15) / (th - tc)) * 100, (cc - c) / cc * 100],
        why: "Carnot COP = " + sig(th + 273.15, 4) + " / " + (th - tc) + " = " + sig(cc) + ". \u03b7_II = " + c.toFixed(1) + " / " + sig(cc) + " = " + sig(v) + "%." }; },
    seasonCost: function () { var e = rnd(8000, 20000, 500), s = rnd(2.8, 4.0, 0.1), p = rnd(0.12, 0.24, 0.01), v = e / s * p;
      return { q: "A house needs " + e.toLocaleString("en-US") + " kWh of heat a year. A heat pump with a seasonal COP of " + s.toFixed(1) + " supplies it at $" + p.toFixed(2) + "/kWh. Annual running cost?", v: v, u: "$", pre: true, d: [e * s * p, e * p, e / s * p / 3.412],
        why: "Electricity = " + e.toLocaleString("en-US") + " / " + s.toFixed(1) + " = " + sig(e / s) + " kWh, times $" + p.toFixed(2) + " = $" + sig(v) + "." }; },
    /* ===== solar and buildings ===== */
    pvPower: function () { var a = rnd(10, 40, 1), g = rnd(600, 1000, 50), e = rnd(17, 22, 0.5), v = g * a * e / 100 / 1000;
      return { q: "A " + a + " m\u00b2 PV array with " + e + "% efficient modules sees " + g + " W/m\u00b2. What is its DC output?", v: v, u: "kW", d: [g * a / 1000, g * e / 100 / a, v * 10],
        why: "P = G \u00d7 A \u00d7 \u03b7 = " + g + " \u00d7 " + a + " \u00d7 " + (e / 100).toFixed(3) + " = " + sig(v * 1000) + " W." }; },
    pvYear: function () { var k = rnd(4, 12, 0.5), h = rnd(3.5, 5.5, 0.1), pr = rnd(0.75, 0.85, 0.01), v = k * h * 365 * pr;
      return { q: "A " + k + " kWp system gets " + h.toFixed(1) + " peak sun hours a day with a performance ratio of " + pr.toFixed(2) + ". Yearly energy?", v: v, u: "kWh", d: [k * h * 365, k * h * pr * 30, k * h * pr],
        why: "E = kWp \u00d7 PSH \u00d7 365 \u00d7 PR = " + k + " \u00d7 " + h.toFixed(1) + " \u00d7 365 \u00d7 " + pr.toFixed(2) + " = " + sig(v, 4) + " kWh." }; },
    wallLoss: function () { var u = rnd(0.2, 0.6, 0.05), a = rnd(60, 200, 10), dt = rnd(20, 35, 1), v = u * a * dt;
      return { q: "A wall of " + a + " m\u00b2 has U = " + u.toFixed(2) + " W/m\u00b2K. Inside 21 \u00b0C, outside " + (21 - dt) + " \u00b0C. Heat loss?", v: v, u: "W", d: [u * dt / a * 1000, a * dt / u, u * a * dt / 1000],
        why: "Q = U \u00d7 A \u00d7 \u0394T = " + u.toFixed(2) + " \u00d7 " + a + " \u00d7 " + dt + " = " + sig(v) + " W." }; },
    layers: function () { var r1 = rnd(0.5, 2.5, 0.1), r2 = rnd(1, 4, 0.1), rs = 0.17, v = 1 / (r1 + r2 + rs);
      return { q: "A wall has layers of R " + r1.toFixed(1) + " and R " + r2.toFixed(1) + " m\u00b2K/W, plus 0.17 for the two air films. What is its U-value?", v: v, u: "W/m\u00b2K", d: [1 / r1 + 1 / r2 + 1 / rs, r1 + r2 + rs, 1 / (r1 + r2)],
        why: "Resistances in series add: R = " + sig(r1 + r2 + rs) + ", so U = 1/R = " + sig(v) + " W/m\u00b2K." }; },
    tank: function () { var vl = rnd(150, 300, 10), t1 = rnd(10, 15, 1), t2 = rnd(50, 60, 5), v = vl * CP * (t2 - t1) / 3600;
      return { q: "How much energy heats a " + vl + " L solar storage tank from " + t1 + " \u00b0C to " + t2 + " \u00b0C?", v: v, u: "kWh", d: [vl * CP * (t2 - t1) / 1000, vl * (t2 - t1) / 3600, v * 3.6],
        why: "Q = m c \u0394T = " + vl + " \u00d7 4.186 \u00d7 " + (t2 - t1) + " = " + sig(vl * CP * (t2 - t1), 4) + " kJ = " + sig(v) + " kWh (divide kJ by 3600)." }; },
    infil: function () { var vol = rnd(300, 900, 50), ach = rnd(0.3, 1.0, 0.1), dt = rnd(15, 30, 1), vd = vol * ach / 3600, v = 1.2 * 1.005 * vd * dt * 1000;
      return { q: "A " + vol + " m\u00b3 building leaks " + ach.toFixed(1) + " air changes per hour with " + dt + " K between inside and out. Sensible heat loss?", v: v, u: "W", d: [1.2 * 1.005 * vol * ach * dt, v / 1.2, 1.005 * vol * ach * dt / 60],
        why: "Flow = " + vol + " \u00d7 " + ach.toFixed(1) + " / 3600 = " + sig(vd) + " m\u00b3/s. Q = \u03c1 c_p V\u0307 \u0394T = 1.2 \u00d7 1005 \u00d7 " + sig(vd) + " \u00d7 " + dt + " = " + sig(v) + " W." }; },
    payback: function () { var c = rnd(12000, 30000, 1000), inc = rnd(20, 30, 10) / 100, s = rnd(1200, 2600, 100), v = c * (1 - inc) / s;
      return { q: "A solar system costs $" + c.toLocaleString("en-US") + " with a " + Math.round(inc * 100) + "% tax credit and saves $" + s.toLocaleString("en-US") + " a year. Simple payback?", v: v, u: "years", d: [c / s, c * (1 + inc) / s, c * inc / s],
        why: "Net cost = " + c.toLocaleString("en-US") + " \u00d7 " + (1 - inc).toFixed(2) + " = $" + sig(c * (1 - inc), 4) + ". Payback = " + sig(c * (1 - inc), 4) + " / " + s + " = " + sig(v) + " years." }; },
    /* ===== thermo, fluids and machines ===== */
    pump: function () { var q = rnd(10, 60, 5), h = rnd(15, 60, 5), e = rnd(60, 80, 5), v = 1000 * 9.81 * q / 1000 * h / (e / 100) / 1000;
      return { q: "A pump moves " + q + " L/s against " + h + " m of head at " + e + "% efficiency. Shaft power?", v: v, u: "kW", d: [v * e / 100, v * (e / 100) * (e / 100), q * h / (e / 100) / 1000],
        why: "P = \u03c1 g Q H / \u03b7 = 1000 \u00d7 9.81 \u00d7 " + (q / 1000) + " \u00d7 " + h + " / " + (e / 100).toFixed(2) + " = " + sig(v) + " kW." }; },
    velocity: function () { var q = rnd(2, 20, 1), d = [50, 65, 80, 100][rnd(0, 3)], a = Math.PI * Math.pow(d / 1000, 2) / 4, v = q / 1000 / a;
      return { q: "Water flows at " + q + " L/s through a " + d + " mm pipe. Mean velocity?", v: v, u: "m/s", d: [v / 4, q / 1000 / (Math.PI * d / 1000), v * 1000 / d / 10],
        why: "A = \u03c0d\u00b2/4 = " + sig(a * 1e4) + " cm\u00b2, so v = Q/A = " + (q / 1000) + " / " + sig(a) + " = " + sig(v) + " m/s." }; },
    torque: function () { var p = rnd(5, 75, 5), n = [960, 1450, 1750, 2900][rnd(0, 3)], v = p * 1000 / (2 * Math.PI * n / 60);
      return { q: "A motor delivers " + p + " kW at " + n + " rpm. Shaft torque?", v: v, u: "N\u00b7m", d: [p * 1000 / n, p / (2 * Math.PI * n / 60), p * 1000 * 60 / n],
        why: "T = P / \u03c9, with \u03c9 = 2\u03c0N/60 = " + sig(2 * Math.PI * n / 60) + " rad/s. T = " + p * 1000 + " / " + sig(2 * Math.PI * n / 60) + " = " + sig(v) + " N\u00b7m." }; },
    beam: function () { var f = rnd(5, 40, 5), l = rnd(2, 8, 1), v = f * l / 4;
      return { q: "A simply supported beam spans " + l + " m with a " + f + " kN point load at midspan. Maximum bending moment?", v: v, u: "kN\u00b7m", d: [f * l / 8, f * l / 2, f * l],
        why: "Each support takes F/2, and the moment peaks at midspan: (F/2)(L/2) = FL/4 = " + sig(v) + " kN\u00b7m. FL/8 is the answer for the same load spread evenly." }; },
    rodStress: function () { var f = rnd(10, 80, 5), d = rnd(12, 30, 2), v = f * 1000 / (Math.PI * d * d / 4);
      return { q: "A " + d + " mm diameter rod carries " + f + " kN in tension. Normal stress?", v: v, u: "MPa", d: [f * 1000 / (Math.PI * d * d), f * 1000 / (Math.PI * d), v / 1000],
        why: "\u03c3 = F/A = " + f * 1000 + " N / " + sig(Math.PI * d * d / 4) + " mm\u00b2 = " + sig(v) + " MPa (N/mm\u00b2 = MPa)." }; },
    isen: function () { var t1 = rnd(15, 30, 5), r = rnd(4, 10, 1), T2 = (t1 + 273.15) * Math.pow(r, 0.4 / 1.4), v = T2 - 273.15;
      return { q: "Air at " + t1 + " \u00b0C is compressed isentropically by a pressure ratio of " + r + " (k = 1.4). Outlet temperature?", v: v, u: "\u00b0C", d: [t1 * Math.pow(r, 0.4 / 1.4), (t1 + 273.15) * r - 273.15, (t1 + 273.15) * Math.pow(r, 1 / 1.4) - 273.15],
        why: "T\u2082 = T\u2081 (P\u2082/P\u2081)^((k\u22121)/k) in kelvin: " + sig(t1 + 273.15, 4) + " \u00d7 " + r + "^0.286 = " + sig(T2, 4) + " K = " + sig(v) + " \u00b0C. This is why compressors need aftercoolers." }; },
    /* ===== Expert: typed answers, industrial and design calculations ===== */
    xLoad: function () { var ua = rnd(200, 450, 10), td = rnd(-20, -5, 1), v = ua * (21 - td) / 1000;
      return { q: "A house has a total heat loss coefficient UA of " + ua + " W/K. Design outdoor temperature is " + td + " \u00b0C and indoors is 21 \u00b0C. Design heat load?", v: v, u: "kW",
        why: "Q = UA \u00d7 \u0394T = " + ua + " \u00d7 " + (21 - td) + " = " + sig(v * 1000, 4) + " W = " + sig(v) + " kW." }; },
    xHpDesign: function () { var q = rnd(8, 16, 1), th = rnd(35, 50, 5), tc = rnd(-15, -5, 5), e2 = rnd(0.45, 0.55, 0.05), cop = e2 * (th + 273.15) / (th - tc), v = q / cop;
      return { q: "At design conditions a heat pump must deliver " + q + " kW with " + th + " \u00b0C supply water and " + tc + " \u00b0C outdoor air. Its second-law efficiency is " + e2.toFixed(2) + ". Electric input?", v: v, u: "kW",
        why: "Carnot COP = " + sig(th + 273.15, 4) + " / " + (th - tc) + " = " + sig((th + 273.15) / (th - tc)) + ". Real COP = " + e2.toFixed(2) + " \u00d7 that = " + sig(cop) + ". W = " + q + " / " + sig(cop) + " = " + sig(v) + " kW." }; },
    xDegree: function () { var ua = rnd(200, 400, 10), hdd = rnd(2500, 3500, 100), s = rnd(2.8, 3.6, 0.1), heat = ua * hdd * 24 / 1000, v = heat / s;
      return { q: "UA is " + ua + " W/K and the site has " + hdd.toLocaleString("en-US") + " heating degree days (\u00b0C\u00b7day). With a seasonal COP of " + s.toFixed(1) + ", how much electricity does heating use in a year?", v: v, u: "kWh",
        why: "Heat = UA \u00d7 HDD \u00d7 24 h = " + ua + " \u00d7 " + hdd + " \u00d7 24 / 1000 = " + sig(heat, 4) + " kWh. Electricity = " + sig(heat, 4) + " / " + s.toFixed(1) + " = " + sig(v, 4) + " kWh." }; },
    xMdot: function () { var q = rnd(5, 15, 1), h1 = rnd(395, 420, 1), h4 = rnd(240, 265, 1), v = q / (h1 - h4) * 1000;
      return { q: "An R-410A evaporator must absorb " + q + " kW. Refrigerant enters the evaporator at h\u2084 = " + h4 + " kJ/kg and leaves at h\u2081 = " + h1 + " kJ/kg. Mass flow?", v: v, u: "g/s",
        why: "\u1e41 = Q / (h\u2081 \u2212 h\u2084) = " + q + " / " + (h1 - h4) + " = " + sig(v / 1000) + " kg/s = " + sig(v) + " g/s." }; },
    xBore: function () { var q = rnd(6, 12, 1), cop = rnd(3.5, 4.5, 0.1), w = rnd(40, 60, 5), ex = q * (1 - 1 / cop) * 1000, v = ex / w;
      return { q: "A ground-source heat pump delivers " + q + " kW at COP " + cop.toFixed(1) + ". The ground gives " + w + " W per metre of borehole. Borehole length?", v: v, u: "m",
        why: "Heat taken from the ground = Q(1 \u2212 1/COP) = " + q + " \u00d7 " + sig(1 - 1 / cop) + " = " + sig(ex / 1000) + " kW. Length = " + sig(ex, 4) + " / " + w + " = " + sig(v) + " m." }; },
    xKwp: function () { var e = rnd(6000, 14000, 500), h = rnd(3.8, 5.2, 0.1), pr = rnd(0.76, 0.84, 0.01), v = e / (h * 365 * pr);
      return { q: "A home uses " + e.toLocaleString("en-US") + " kWh a year. The site gets " + h.toFixed(1) + " peak sun hours a day and the performance ratio is " + pr.toFixed(2) + ". What array size covers it?", v: v, u: "kWp",
        why: "kWp = E / (PSH \u00d7 365 \u00d7 PR) = " + e + " / (" + h.toFixed(1) + " \u00d7 365 \u00d7 " + pr.toFixed(2) + ") = " + sig(v) + " kWp." }; },
    xCell: function () { var ta = rnd(20, 38, 1), g = rnd(700, 1000, 50), noct = rnd(43, 47, 1), p = [350, 400, 430][rnd(0, 2)], tc = ta + (noct - 20) / 800 * g, v = p * (g / 1000) * (1 - 0.004 * (tc - 25));
      return { q: "A " + p + " W module (\u03b3 = \u22120.40%/K, NOCT " + noct + " \u00b0C) sits in " + ta + " \u00b0C air under " + g + " W/m\u00b2. Estimate its output.", v: v, u: "W",
        why: "Cell temp = T_a + (NOCT \u2212 20)/800 \u00d7 G = " + sig(tc) + " \u00b0C. P = " + p + " \u00d7 " + (g / 1000).toFixed(2) + " \u00d7 (1 \u2212 0.004 \u00d7 " + sig(tc - 25) + ") = " + sig(v) + " W." }; },
    xColl: function () { var e0 = rnd(0.72, 0.8, 0.01), a1 = rnd(3.5, 5, 0.1), tm = rnd(40, 70, 5), ta = rnd(5, 25, 5), g = rnd(600, 1000, 50), ar = rnd(2, 6, 0.5), eta = e0 - a1 * (tm - ta) / g, v = eta * g * ar;
      return { q: "A flat-plate collector has \u03b7\u2080 = " + e0.toFixed(2) + " and a\u2081 = " + a1.toFixed(1) + " W/m\u00b2K. Mean fluid " + tm + " \u00b0C, air " + ta + " \u00b0C, sun " + g + " W/m\u00b2, area " + ar + " m\u00b2. Useful heat?", v: v, u: "W",
        why: "\u03b7 = \u03b7\u2080 \u2212 a\u2081(T_m \u2212 T_a)/G = " + sig(eta) + ". Q = \u03b7 G A = " + sig(eta) + " \u00d7 " + g + " \u00d7 " + ar + " = " + sig(v) + " W." }; },
    xLcoe: function () { var cap = rnd(12000, 24000, 1000), i = rnd(4, 8, 1) / 100, n = 25, om = rnd(100, 250, 25), e = rnd(8000, 14000, 500), crf = i * Math.pow(1 + i, n) / (Math.pow(1 + i, n) - 1), v = (cap * crf + om) / e * 100;
      return { q: "A PV system costs $" + cap.toLocaleString("en-US") + ", lasts 25 years at a " + Math.round(i * 100) + "% discount rate, costs $" + om + " a year to run and makes " + e.toLocaleString("en-US") + " kWh a year. Levelized cost of energy?", v: v, u: "\u00a2/kWh",
        why: "CRF = i(1+i)\u207f / ((1+i)\u207f \u2212 1) = " + sig(crf) + ". LCOE = (" + cap + " \u00d7 " + sig(crf) + " + " + om + ") / " + e + " = " + sig(v) + " \u00a2/kWh." }; },
    xMotor: function () { var hp = [25, 40, 50, 75, 100][rnd(0, 4)], lf = rnd(0.6, 0.85, 0.05), hr = rnd(4000, 8000, 500), e1 = rnd(88, 91, 0.5), e2 = rnd(94, 96, 0.2), v = hp * HP * lf * hr * (100 / e1 - 100 / e2);
      return { q: "A " + hp + " hp motor runs " + hr.toLocaleString("en-US") + " h/yr at " + Math.round(lf * 100) + "% load. Replacing a " + e1 + "% efficient motor with a " + e2.toFixed(1) + "% one saves how much energy a year?", v: v, u: "kWh",
        why: "kWh saved = hp \u00d7 0.746 \u00d7 LF \u00d7 hours \u00d7 (1/\u03b7_old \u2212 1/\u03b7_new) = " + hp + " \u00d7 0.746 \u00d7 " + lf.toFixed(2) + " \u00d7 " + hr + " \u00d7 " + sig(100 / e1 - 100 / e2) + " = " + sig(v, 4) + " kWh." }; },
    xLeak: function () { var cfm = rnd(20, 120, 5), sp = rnd(18, 24, 0.5), hr = rnd(4000, 8760, 10), v = cfm * sp / 100 * hr;
      return { q: "An ultrasonic survey finds " + cfm + " cfm of compressed air leaks. The plant's compressors need " + sp + " kW per 100 cfm and run " + hr.toLocaleString("en-US") + " h/yr. Energy wasted?", v: v, u: "kWh",
        why: "Leak power = " + cfm + " \u00d7 " + sp + " / 100 = " + sig(cfm * sp / 100) + " kW. Times " + hr + " h = " + sig(v, 4) + " kWh a year." }; },
    xBoiler: function () { var f = rnd(4000, 15000, 500), e1 = rnd(74, 80, 1), e2 = rnd(83, 88, 1), v = f * (1 - e1 / e2);
      return { q: "A boiler burns " + f.toLocaleString("en-US") + " MMBtu of gas a year at " + e1 + "% combustion efficiency. Tuning the air-fuel ratio lifts it to " + e2 + "%. Fuel saved?", v: v, u: "MMBtu",
        why: "Same heat out, so fuel scales as 1/\u03b7: saved = F(1 \u2212 \u03b7\u2081/\u03b7\u2082) = " + f + " \u00d7 (1 \u2212 " + e1 + "/" + e2 + ") = " + sig(v, 4) + " MMBtu." }; },
    xFan: function () { var p = rnd(15, 75, 5), s = rnd(60, 85, 5), hr = rnd(3000, 6000, 500), v = p * (1 - Math.pow(s / 100, 3)) * hr;
      return { q: "A " + p + " kW fan runs " + hr.toLocaleString("en-US") + " h/yr. A VFD lets it run at " + s + "% speed instead of throttling at full speed. Energy saved (ideal affinity laws)?", v: v, u: "kWh",
        why: "Fan power scales with speed cubed: " + (s / 100).toFixed(2) + "\u00b3 = " + sig(Math.pow(s / 100, 3)) + ". Saved = " + p + " \u00d7 (1 \u2212 " + sig(Math.pow(s / 100, 3)) + ") \u00d7 " + hr + " = " + sig(v, 4) + " kWh." }; },
    xLight: function () { var n = rnd(60, 300, 10), w1 = [128, 112, 96][rnd(0, 2)], w2 = rnd(28, 50, 2), hr = rnd(3000, 6000, 250), p = rnd(0.08, 0.14, 0.01), v = n * (w1 - w2) / 1000 * hr * p;
      return { q: n + " fluorescent fixtures at " + w1 + " W each are swapped for " + w2 + " W LED fixtures. They burn " + hr.toLocaleString("en-US") + " h/yr at $" + p.toFixed(2) + "/kWh. Annual savings?", v: v, u: "$", pre: true,
        why: "\u0394P = " + n + " \u00d7 (" + w1 + " \u2212 " + w2 + ") = " + sig(n * (w1 - w2) / 1000, 4) + " kW. Savings = \u0394P \u00d7 hours \u00d7 price = $" + sig(v, 4) + "." }; }
  };
  var CALC = {
    v1: ["carnot", "hpPower", "copHC", "cond", "tons", "secondLaw", "seasonCost"],
    v2: ["pvPower", "pvYear", "wallLoss", "layers", "tank", "infil", "payback"],
    v3: ["pump", "velocity", "torque", "beam", "rodStress", "isen"],
    x1: ["xLoad", "xHpDesign", "xDegree", "xMdot", "xBore"],
    x2: ["xKwp", "xCell", "xColl", "xLcoe", "pvYear"],
    x3: ["xMotor", "xLeak", "xBoiler", "xFan", "xLight"]
  };
  function money(q, x) { return q.pre ? "$" + sig(x) : sig(x) + (q.u ? " " + q.u : ""); }
  /* make a multiple-choice question from a generator, with distinct options */
  function mcq(name) {
    var g = GEN[name](), opts = [money(g, g.v)], vals = [g.v];
    g.d.forEach(function (x, k) {
      var y = Math.abs(x), tries = 0;
      while ((!isFinite(y) || y <= 0 || vals.some(function (u) { return Math.abs(u - y) / Math.max(u, y) < 0.04; })) && tries < 8) { y = (isFinite(y) && y > 0 ? y : g.v) * [1.3, 0.75, 1.6, 0.6][(k + tries) % 4]; tries++; }
      vals.push(y); opts.push(money(g, y));
    });
    return { c: "calc", q: g.q, a: opts, why: g.why, gen: name, v: g.v };
  }
  function typed(name) { var g = GEN[name](); return { c: "calc", typed: true, q: g.q, v: g.v, u: g.u, pre: g.pre, why: g.why, gen: name }; }
  var TAGS = { p: "From my projects", e: "Energy systems", t: "Thermo and fluids", m: "Mechanics and design", calc: "Calculation" };
  var TIME = 20;
  var LEVELS = [
    { key: "e1", name: "Energy systems", draw: { e: 8 }, note: "Heat pumps, solar, buildings and industrial efficiency." },
    { key: "e2", name: "Thermo and fluids", draw: { t: 8 }, note: "The ideas under every energy system: cycles, entropy, flow and heat transfer." },
    { key: "e3", name: "Mechanics and design", draw: { m: 8 }, note: "Materials, stress, fatigue, vibration and machine design." },
    { key: "h1", name: "Energy, against the clock", draw: { e: 10 }, timed: true, note: "Ten energy questions, " + TIME + " seconds each." },
    { key: "h2", name: "Fundamentals, against the clock", draw: { t: 5, m: 5 }, timed: true, note: "Thermo, fluids and mechanics, " + TIME + " seconds each." },
    { key: "h3", name: "Mixed, against the clock", draw: { p: 2, e: 3, t: 3, m: 2 }, timed: true, note: "Everything, including the ideas behind my projects, " + TIME + " seconds each." },
    { key: "v1", name: "Heat pump numbers", calc: 6, note: "Six calculations on COP, chillers and running costs. Pick the right number: the wrong ones are the classic slips." },
    { key: "v2", name: "Solar and building numbers", calc: 6, note: "PV output, U-values, storage tanks, infiltration and payback." },
    { key: "v3", name: "Machine and fluid numbers", calc: 6, note: "Pumps, pipes, shafts, beams, rods and compressors." },
    { key: "x1", name: "Heat pump design", calc: 5, typed: true, note: "Size a heat pump from heat load to borehole. Type each answer; within 2% counts." },
    { key: "x2", name: "Solar design", calc: 5, typed: true, note: "Array sizing, hot-cell derating, collector efficiency and levelized cost. Within 2% counts." },
    { key: "x3", name: "Industrial energy audit", calc: 5, typed: true, note: "The calculations behind real assessment recommendations: motors, air leaks, boilers, fans and lighting. Within 2% counts." }
  ];
  var T = api.track({ seq: false, tiers: [
    { name: "Easy", note: "Concept questions, one topic at a time.", need: 1, levels: LEVELS.slice(0, 3) },
    { name: "Hard", note: "Mixed topics against the clock.", need: 1, levels: LEVELS.slice(3, 6) },
    { name: "Very hard", note: "Real calculations, multiple choice.", need: 1, levels: LEVELS.slice(6, 9) },
    { name: "Expert", note: "Type the number. No options to lean on.", levels: LEVELS.slice(9) }
  ] });
  function totalStars() { return T.levels.reduce(function (a, l) { return a + T.stars(l.i); }, 0); }
  /* realistic targets: 3 stars allows a slip on longer rounds, and half right already passes */
  function starsFor(s, n) { var f = s / n + 1e-9; return f >= 0.83 ? 3 : f >= 0.66 ? 2 : f >= 0.5 ? 1 : 0; }
  function needFor(k, n) { return Math.ceil([0.5, 0.66, 0.83][k] * n - 1e-9); }
  /* carry over best scores from the old three-mode quiz */
  (function () {
    if (api.save("migrated")) return;
    var be = api.save("best-e"), bf = api.save("best-f");
    if (be != null && starsFor(be, 10)) T.record(0, starsFor(be, 10));
    if (bf != null && starsFor(bf, 10)) { T.record(1, starsFor(bf, 10)); T.record(2, starsFor(bf, 10)); }
    api.save("migrated", 1);
  })();

  var li = T.resume(), lv = LEVELS[li], round = [], qi = 0, score = 0, streak = 0, bestStreak = 0, answered = false, running = false, order = [], left = TIME;
  var root = document.createElement("div"); root.className = "dom-game qz";
  api.view.appendChild(root);
  var card, optBtns = [], fb, nextBtn, timeBar;

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(c, k) { return shuffle(BANK.filter(function (q) { return q.c === c; })).slice(0, k); }
  function makeRound() {
    if (lv.calc) { var gens = shuffle(CALC[lv.key].slice()), r2 = []; for (var i = 0; i < lv.calc; i++) r2.push(lv.typed ? typed(gens[i % gens.length]) : mcq(gens[i % gens.length])); return r2; }
    var r = [];
    Object.keys(lv.draw).forEach(function (c) { r = r.concat(pick(c, lv.draw[c])); });
    return shuffle(r);
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function show() {
    var Q = round[qi]; answered = false; left = TIME;
    order = shuffle([0, 1, 2, 3]);
    root.innerHTML = "";
    card = document.createElement("div"); card.className = "qz-card";
    card.innerHTML = '<div class="qz-top"><span class="qz-tag">' + TAGS[Q.c] + '</span><span class="qz-count">' + T.label(li) + " \u00b7 Question " + (qi + 1) + " of " + round.length + "</span></div>" +
      '<div class="qz-bar" aria-hidden="true"><span style="width:' + (qi / round.length * 100) + '%"></span></div>' +
      (lv.timed ? '<div class="qz-time" aria-hidden="true"><span></span></div>' : "") +
      '<h3 class="qz-q" id="qz-q" tabindex="-1">' + esc(Q.q) + "</h3>";
    timeBar = card.querySelector(".qz-time span");
    if (Q.typed) {
      var f = document.createElement("form"); f.className = "qz-type"; f.setAttribute("autocomplete", "off");
      f.innerHTML = '<label class="sr-only" for="qz-in">Your answer</label>' + (Q.pre ? '<span class="qz-unit">$</span>' : "") +
        '<input id="qz-in" class="qz-in" type="text" inputmode="decimal" enterkeyhint="done" placeholder="Your answer">' +
        (Q.u && !Q.pre ? '<span class="qz-unit">' + esc(Q.u) + "</span>" : "") + '<button class="btn btn-primary btn-sm" type="submit">Check</button>';
      f.addEventListener("submit", function (e) { e.preventDefault(); answerTyped(f.querySelector("#qz-in").value); });
      card.appendChild(f); optBtns = [];
    } else {
      var list = document.createElement("div"); list.className = "qz-opts"; list.setAttribute("role", "group"); list.setAttribute("aria-labelledby", "qz-q");
      optBtns = order.map(function (oi, k) {
        var b = document.createElement("button"); b.type = "button"; b.className = "qz-opt";
        b.innerHTML = '<span class="qz-key" aria-hidden="true">' + (k + 1) + "</span><span>" + esc(Q.a[oi]) + "</span>";
        b.addEventListener("click", function () { answer(k); });
        list.appendChild(b); return b;
      });
      card.appendChild(list);
    }
    fb = document.createElement("div"); fb.className = "qz-fb"; fb.setAttribute("role", "status"); fb.setAttribute("aria-live", "polite");
    card.appendChild(fb);
    root.appendChild(card);
    root.scrollTop = 0;
    hud();
    var h = Q.typed ? card.querySelector("#qz-in") : card.querySelector(".qz-q"); if (h) h.focus({ preventScroll: true });
  }
  function result(ok, rightText, timeUp) {
    var Q = round[qi];
    if (ok) { score++; streak++; bestStreak = Math.max(bestStreak, streak); api.sfx(streak >= 2 ? "combo" : "good", streak);
      if (streak === 3) api.callout("Great!", "great"); else if (streak === 5) api.callout("On fire!", "perfect"); else if (streak >= 8 && streak % 4 === 0) api.callout("Genius!", "epic");
      if (streak >= 3) api.pop(); } else { streak = 0; api.sfx("bad"); api.buzz(40); }
    var last = qi === round.length - 1;
    fb.innerHTML = '<p class="qz-res ' + (ok ? "ok" : "no") + '">' + (ok ? (streak >= 3 ? "Correct, " + streak + " in a row." : "Correct.") : (timeUp ? "Time's up. " : "Not quite. ") + "The answer is " + esc(rightText) + ".") + "</p>" +
      "<p>" + esc(Q.why) + (Q.proj ? ' <a href="' + Q.proj + '">Read about the ' + esc(Q.pl) + "</a>." : "") + "</p>";
    nextBtn = document.createElement("button"); nextBtn.type = "button"; nextBtn.className = "btn btn-primary btn-sm qz-next";
    nextBtn.textContent = last ? "See my score" : "Next question";
    nextBtn.addEventListener("click", next);
    fb.appendChild(nextBtn);
    card.querySelector(".qz-bar span").style.width = ((qi + 1) / round.length * 100) + "%";
    hud();
    setTimeout(function () { if (nextBtn && document.body.contains(nextBtn)) nextBtn.focus({ preventScroll: true }); if (fb.scrollIntoView && root.scrollHeight > root.clientHeight) fb.scrollIntoView({ block: "nearest" }); }, 30);
  }
  function answer(k) {
    if (!running || answered || round[qi].typed) return;
    answered = true;
    var Q = round[qi], ok = k >= 0 && order[k] === 0;
    optBtns.forEach(function (b, i) {
      b.disabled = true;
      if (order[i] === 0) { b.classList.add("right"); b.insertAdjacentHTML("beforeend", '<span class="qz-mark">\u2713<span class="sr-only"> correct answer</span></span>'); }
      else if (i === k) { b.classList.add("wrong"); b.insertAdjacentHTML("beforeend", '<span class="qz-mark">\u2717<span class="sr-only"> your answer</span></span>'); }
    });
    result(ok, Q.a[0], k < 0);
  }
  function parseNum(s) { s = String(s).replace(/[$,\s]/g, "").replace(/\u2212/g, "-"); if (!/^-?\d*\.?\d+(e-?\d+)?$/i.test(s)) return NaN; return parseFloat(s); }
  function answerTyped(raw) {
    if (!running || answered) return;
    var Q = round[qi], x = parseNum(raw);
    if (!isFinite(x)) { api.say("Type a number, like 12.5"); var inp = card.querySelector("#qz-in"); if (inp) inp.focus(); return; }
    answered = true;
    var ok = Math.abs(x - Q.v) <= 0.02 * Math.abs(Q.v);
    var f = card.querySelector(".qz-type"); f.classList.add(ok ? "right" : "wrong"); [].forEach.call(f.querySelectorAll("input,button"), function (n) { n.disabled = true; });
    result(ok, money(Q, Q.v));
  }
  function next() {
    if (!answered) return;
    if (qi < round.length - 1) { qi++; show(); } else finish();
  }
  function finish() {
    running = false; root.innerHTML = "";
    var n = round.length, s = starsFor(score, n), need = needFor(0, n);
    var pb = api.save("qb-" + lv.key); if (pb == null || score > pb) api.save("qb-" + lv.key, score);
    var rec = s ? T.record(li, s) : null, nx = T.next(li);
    if (s) api.best.set(totalStars(), "\u2605 " + totalStars(), "max");
    api.say("Quiz finished. " + score + " out of " + n + ".");
    var msg = score === n ? "Full marks." : s ? "Passed." : "You need " + need + " of " + n + " to pass.";
    if (pb != null && score <= pb) msg += " Your best here: " + pb + " of " + n + ".";
    api.finish({
      title: s ? (s === 3 ? "Brilliant!" : "Well done!") : (score >= need - 1 ? "So close!" : "Good effort!"), stars: s || null, rec: rec, level: lv.name, score: score + " / " + n,
      count: score, countLabel: "of " + n + " right", newBest: pb != null && score > pb,
      html: "<p>" + msg + " Longest streak: " + bestStreak + ".</p>",
      near: s < 3 ? "Get " + needFor(s, n) + " right for " + (s ? (s + 1) + " stars." : "your first star.") : "",
      next: s && nx >= 0 ? function () { load(nx, true); } : null, retry: function () { load(li, false); begin(); }, levels: showMap,
      extra: [{ label: "See my projects", href: "index.html#projects" }]
    });
  }
  function begin() { api.clearOverlay(); round = makeRound(); qi = 0; score = 0; streak = 0; bestStreak = 0; running = true; show(); }
  function load(i, intro) {
    li = i; lv = LEVELS[i]; running = false; round = []; qi = 0; score = 0; streak = 0; root.innerHTML = ""; hud();
    if (intro !== false) api.overlay("<h3>" + T.label(i) + ": " + lv.name + "</h3><p>" + lv.note + "</p><p>" +
      (lv.calc ? lv.calc : lv.draw ? Object.keys(lv.draw).reduce(function (a, k) { return a + lv.draw[k]; }, 0) : 0) + " questions. Half right passes. Most right gets 3 stars.</p>",
      [{ label: "Start", primary: true, onClick: begin }, { label: "Levels", onClick: showMap }]);
  }
  function showMap() { running = false; T.map(li, function (i) { load(i, true); }); }
  function hud() {
    api.hud("<span><b>" + T.label(li) + "</b></span><span>Question <b>" + Math.min(qi + 1, round.length || 1) + "/" + (round.length || "\u2013") + "</b></span><span>Score <b>" + score + "</b></span><span>Streak <b>" + streak + "</b></span>");
  }

  api.on(root, "keydown", function (e) {
    if (e.target && e.target.tagName === "A") return;
    if (e.target && e.target.tagName === "INPUT") return;
    if (!answered && /^[1-4]$/.test(e.key)) { e.preventDefault(); answer(+e.key - 1); }
    else if (answered && e.key === "Enter" && e.target !== nextBtn) { e.preventDefault(); next(); }
  });

  api.info("<p><b>Easy:</b> concept questions on one topic. <b>Hard:</b> mixed topics with " + TIME + " seconds per question. <b>Very hard:</b> real calculations, pick the right number. The wrong options are the usual slips, like forgetting kelvin or an efficiency. <b>Expert:</b> type the number, within 2%.</p>" +
    "<p>Every answer comes with a worked explanation. Numbers change every round. On a keyboard, press <kbd>1</kbd> to <kbd>4</kbd> to answer and <kbd>Enter</kbd> for the next question.</p>");
  api.controls([
    { label: "Levels", onClick: showMap },
    { label: "Restart", onClick: function () { load(li, false); begin(); } }
  ]);
  return {
    start: function () {
      load(li, true);
      api.loop(function (dt) {
        if (!running || answered || !lv.timed) return;
        left -= dt; if (timeBar) { timeBar.style.width = Math.max(0, left / TIME * 100) + "%"; timeBar.classList.toggle("low", left < 5); }
        if (left <= 0) answer(-1);
      });
    },
    stop: function () { running = false; },
    debug: {
      levels: LEVELS, track: T, gen: GEN, calc: CALC, mcq: mcq, typed: typed, load: load, begin: begin, round: function () { return round; },
      state: function () { return { li: li, qi: qi, score: score, streak: streak, answered: answered, running: running, n: round.length, correctKey: order.indexOf(0), left: left }; },
      bank: function () { return BANK; },
      answer: answer, answerTyped: answerTyped, next: next
    }
  };
});
