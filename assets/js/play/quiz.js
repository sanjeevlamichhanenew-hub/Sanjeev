/* Engineer's Quiz: short sets of counter-intuitive questions for site visitors, eight on engineering and one general set. No maths, no timer, every level open.
   Each answer comes with the reason, because the surprise is the point. */
PG.register("quiz", function (api) {
  "use strict";
  /* a[0] is the right answer; options are shuffled when shown. */
  var P = "projects/";
  var BANK = [
    /* ---------- Easy: everyday physics most people get wrong ---------- */
    { c: "e1", q: "An ice cube floats in a glass filled right to the brim with water. What happens when it melts?", a: ["The water level stays exactly the same", "The glass overflows a little", "The water level drops a little", "It overflows only if the ice was very cold"],
      why: "A floating ice cube pushes aside exactly its own weight of water. When it melts it becomes that same weight of water, so it fills the hole it was making. Not a drop spills." },
    { c: "e1", q: "A 100 W computer and a 100 W electric heater each run all day in two identical closed rooms. Which room ends up warmer?", a: ["Both end up the same", "The heater's room", "The computer's room", "The heater's room, unless the computer is busy"],
      why: "Almost every watt a computer uses ends up as heat in the room: the chips, the fans, even the light from the screen once it hits the walls. A computer is a 100 W heater that does sums on the way." },
    { c: "e1", q: "On a hot day you leave the fridge door wide open in a closed kitchen. The kitchen gets...", a: ["Warmer", "Cooler", "No change at all", "Cooler at first, then back to normal"],
      why: "A fridge does not destroy heat, it moves it from inside the box to the coils on the back. With the door open it just moves kitchen heat around in a loop, and its motor adds extra heat on top." },
    { c: "e1", q: "Your room is cold, so you turn the thermostat from 20 \u00b0C up to 30 \u00b0C. Does the room warm up faster?", a: ["No, the heater runs at the same rate, just longer", "Yes, a higher setting sends out hotter air", "Yes, the heater switches to a stronger mode", "No, it warms more slowly to save energy"],
      why: "Most heating systems are simply on or off. The setting only decides when they switch off. Turning it way up just means you overshoot and waste energy later." },
    { c: "e1", q: "Is it worth leaving a fluorescent tube on for a few minutes, to avoid the surge of energy when you switch it back on?", a: ["No, the surge is worth seconds of running", "Yes, the surge uses about an hour's worth", "Yes, the surge uses about a day's worth", "Only if the tube is very old"],
      why: "The start-up surge is tiny, worth only a few seconds of normal running. Switching off when you leave the room saves energy. This myth survives even in offices full of engineers." },
    { c: "e1", q: "Old church windows are often thicker at the bottom than at the top. Why?", a: ["That is how the panes were made and fitted", "Glass is a liquid that slowly flowed down", "Centuries of rain wore away the top", "The lead frame squeezed the bottom thicker"],
      why: "Old window glass came out of the furnace uneven, and glaziers usually set the thick edge at the bottom. Some old panes are thicker at the top or the side. Cold glass would take far longer than the age of the universe to sag visibly." },
    { c: "e1", q: "When is an electric kettle at its loudest?", a: ["Just before the water boils", "At a full rolling boil", "Right after you switch it on", "It stays equally loud the whole time"],
      why: "Steam bubbles form on the hot element, rise into cooler water and collapse with a crackle. Once all the water is near 100 \u00b0C they stop collapsing, so the noise drops just as the kettle really starts to boil." },
    { c: "e1", q: "You spin an egg on the table, stop it with a fingertip for a moment, then let go. If the egg is raw, it...", a: ["Starts turning again on its own", "Stays stopped, like a boiled egg", "Starts spinning the other way", "Wobbles, but cannot turn"],
      why: "Your finger stops the shell, but the liquid inside keeps swirling. When you let go, the moving yolk and white drag the shell round again. A boiled egg is solid, so it stays put. It is a handy kitchen test." },

    { c: "e1", q: "Two identical cars, one black and one silver, stand in the same summer sun with the windows shut. How do the cabins compare?", a: ["The black car's cabin gets several degrees hotter", "Both cabins reach the same temperature", "The silver car gets hotter, because its metal flakes trap heat", "Only the dashboards differ, the air ends up the same"],
      why: "Here the obvious answer is the right one. In tests at Lawrence Berkeley National Laboratory, the cabin air of a silver car stayed about 5 to 6 \u00b0C cooler than a black car's. The black paint reflected about 5% of the sunlight, the silver about 58%." },
    { c: "e1", q: "A loaded cargo ship sails from the open sea into a freshwater river. With the same cargo, it sits...", a: ["A little lower in the water", "A little higher in the water", "At exactly the same level", "Lower, but only where the river is shallow"],
      why: "Your instinct is right. Fresh water is less dense than sea water, so the ship has to push aside more of it to carry the same weight. Cargo ships have load lines painted on the hull, with a separate, higher mark for fresh water." },

    /* ---------- Easy: not engineering, the world is stranger than you think ---------- */
    { c: "g1", q: "Cleopatra lived closer in time to which of these?", a: ["The first Moon landing", "The building of the Great Pyramid", "The first stones raised at Stonehenge", "The invention of writing"],
      why: "The Great Pyramid was already about 2,500 years old when Cleopatra was born. The Moon landing came about 2,000 years after her. To her, the pyramids were ancient monuments." },
    { c: "g1", q: "Which of these is older than the Aztec capital, Tenochtitlan?", a: ["The University of Oxford", "The printing press in Europe", "Columbus reaching the Americas", "Shakespeare's plays"],
      why: "Teaching was going on at Oxford by 1096. Tenochtitlan, today's Mexico City, was founded in 1325, more than two centuries later. The printing press arrived around 1440 and Columbus in 1492." },
    { c: "g1", q: "Which of these appeared on Earth first?", a: ["Sharks", "Trees", "Flowers", "Grass"],
      why: "Shark-like fish were swimming around 400 to 450 million years ago. The first trees grew about 385 million years ago, and flowers and grass came much later. Sharks are older than trees." },
    { c: "g1", q: "Tyrannosaurus rex lived closer in time to which of these?", a: ["You, today", "Stegosaurus", "Brontosaurus", "The very first dinosaurs"],
      why: "Stegosaurus died out roughly 145 million years ago, about 80 million years before T. rex appeared. T. rex lived 68 to 66 million years ago, so it is closer in time to us than to Stegosaurus." },
    { c: "g1", q: "When did the last woolly mammoths die out?", a: ["After the Great Pyramid was built", "Before the end of the last Ice Age", "Before the first humans reached Europe", "While the Romans ruled Europe"],
      why: "Most mammoths vanished about 10,000 years ago, but a small group lived on Wrangel Island in the Arctic until about 4,000 years ago. By then the Great Pyramid had stood for centuries." },
    { c: "g1", q: "On Venus, which takes longer?", a: ["Spinning once on its axis", "Going once around the Sun", "Both take exactly the same time", "Neither, Venus does not spin at all"],
      why: "Venus turns once every 243 Earth days but goes round the Sun in 225. It also spins backwards compared with most planets, so there the Sun rises in the west." },
    { c: "g1", q: "Which mountain top is farthest from the centre of the Earth?", a: ["Chimborazo, in Ecuador", "Mount Everest", "K2", "Kilimanjaro"],
      why: "The Earth bulges at the equator, and Chimborazo sits almost on top of the bulge. Its summit is about 2 km farther from the Earth's centre than Everest's, even though Everest is far higher above sea level." },
    { c: "g1", q: "How many people do you need in a room for a better than even chance that two share a birthday?", a: ["23", "57", "100", "183"],
      why: "With 23 people there are 253 different pairs, and every pair is a chance of a match. The odds pass 50% at 23 and reach 99% at 57. We think about people, but the matches come from pairs." },
    { c: "g1", q: "A ship goes through the Panama Canal from the Atlantic to the Pacific. Which way is it heading overall?", a: ["South-east", "West", "North-west", "South-west"],
      why: "Panama curves like a sideways S, so the canal runs from north-west to south-east. The Pacific end of the canal is farther east than the Atlantic end." },
    { c: "g1", q: "On many world maps Greenland looks almost as big as Africa. How many Greenlands would really fit inside Africa?", a: ["About 14", "About 1", "About 3", "About 6"],
      why: "The common Mercator map stretches places more the farther they are from the equator. Africa covers about 30 million km\u00b2, Greenland about 2 million." },
    { c: "g1", q: "To a botanist, which of these is a berry?", a: ["Banana", "Strawberry", "Raspberry", "Blackberry"],
      why: "A true berry grows from one flower's ovary with the seeds inside the flesh, so bananas, grapes and tomatoes count. Strawberries, raspberries and blackberries do not. A strawberry even wears its seeds on the outside." },

    { c: "g1", q: "Which mountain's summit is the highest above sea level?", a: ["Mount Everest", "Mauna Kea, in Hawaii", "Chimborazo, in Ecuador", "K2"],
      why: "Sometimes the famous answer is simply correct. Everest stands 8,849 m above sea level. Mauna Kea is taller if you measure from its base on the sea floor, and Chimborazo's top is farthest from the Earth's centre, but neither beats Everest above the sea." },
    { c: "g1", q: "Which is older: the first sections of the Great Wall of China, or the Roman Colosseum?", a: ["The first Great Wall sections", "The Roman Colosseum", "They were built in the same century", "The Great Wall, but only by about 50 years"],
      why: "No trick this time. The first walls were built in the 7th century BC and later joined up under the Qin dynasty. The Colosseum opened in 80 AD, roughly 700 years later. Most of the wall in photos is much younger, from the Ming dynasty." },

    /* ---------- Easy: energy at home ---------- */
    { c: "e2", q: "A heat pump uses 1 kWh of electricity on a mild winter day. How much heat can it put into the house?", a: ["About 3 to 4 kWh", "Exactly 1 kWh, nothing is free", "About 0.9 kWh, after losses", "About 20 kWh"],
      why: "A heat pump does not make heat, it moves heat from the outside air into the house, like a fridge running backwards. Moving heat takes far less energy than making it, so it beats a perfect electric heater three or four times over." },
    { c: "e2", q: "It is -15 \u00b0C outside. Can a heat pump still pull heat out of that freezing air?", a: ["Yes, cold-climate units keep heating", "No, it needs the outside above 0 \u00b0C", "Only if the air is humid", "Only during the daytime"],
      why: "Air at -15 \u00b0C still holds plenty of heat compared with absolute zero, -273 \u00b0C. The refrigerant boils at an even lower temperature, so heat still flows into it. Cold-climate heat pumps are rated well below -20 \u00b0C." },
    { c: "e2", q: "Two clear sunny days, one hot and one freezing. On which day do solar panels make more electricity?", a: ["The freezing day", "The hot day", "Exactly the same on both", "Neither, they stop below 0 \u00b0C"],
      why: "Solar cells lose voltage as they warm up, roughly 0.3 to 0.5% of their power for every degree. A bright, cold day is one of the best days of the year for a solar panel." },
    { c: "e2", q: "A fallen leaf covers just one of the 60 cells on a solar panel. Roughly how much of the panel's output is lost?", a: ["About a third", "About 1 part in 60", "Almost none", "All of it"],
      why: "The cells are wired in a chain, so one blocked cell holds back its whole group. Most panels have three groups, each with a diode that lets power bypass it, so one leaf can cost about a third of the panel." },
    { c: "e2", q: "A fridge-freezer is moved into a cold garage for the winter. What can happen to the food in the freezer?", a: ["It can start to thaw", "It freezes harder and saves energy", "Nothing, freezers ignore the room", "The fridge part stops, the freezer is fine"],
      why: "Many fridge-freezers have one thermostat, in the fridge part. In a cold garage the fridge stays cold by itself, so the compressor hardly runs, and the freezer slowly warms up. Some garage-ready models add a small heater near the thermostat to keep the compressor running." },
    { c: "e2", q: "To keep a phone or laptop battery healthy for more years, it is best to keep it mostly...", a: ["Between about 20% and 80%", "Full, at 100% all the time", "Run down to 0% every time", "Charged only once it is empty"],
      why: "Lithium-ion cells age fastest when they sit full, especially when warm, and deep drains stress them too. That is why many phones now offer to pause charging at 80%." },
    { c: "e2", q: "A heat pump heats a house most efficiently through radiators that are...", a: ["Large and only warm to the touch", "Small and very hot", "Hidden inside the walls", "Switched on and off often"],
      why: "The less a heat pump has to raise the temperature, the less work it does. Big radiators or underfloor pipes can heat a room with water at 35 to 45 \u00b0C, where a heat pump is far more efficient than at 60 to 70 \u00b0C." },
    { c: "e2", q: "In a washing machine running a warm wash, what uses most of the energy?", a: ["Heating the water", "Spinning the drum", "Pumping water in and out", "The electronics and display"],
      why: "Roughly 90% of the energy for a warm wash goes into heating the water. A cold wash cuts most of it, and modern detergents are made to work in cold water." },

    /* ---------- Hard: heat and pressure ---------- */
    { c: "h1", q: "A sealed flask of hot water has stopped boiling. You pour cold water over the outside. What happens?", a: ["It starts boiling again", "Nothing, it just cools down", "The glass bends inward slowly", "Ice forms on the inside"],
      why: "The cold glass condenses the steam inside, which lowers the pressure, which lowers the boiling point below the water's temperature. You can make water boil by cooling it." },
    { c: "h1", q: "A steel washer with a hole in the middle is heated. The hole gets...", a: ["Bigger", "Smaller", "No change", "Oval"],
      why: "Every part of the washer expands, including the ring of metal around the hole, so the hole grows as if it were made of steel too. Mechanics use this to fit bearings and gears onto shafts." },
    { c: "h1", q: "Three tanks are filled to the same depth: a narrow pipe, a wide tank and a cone. Where is the pressure at the bottom highest?", a: ["The same in all three", "The wide tank, it holds the most water", "The cone, its walls push inward", "The narrow pipe, it focuses the weight"],
      why: "Pressure in still water depends only on depth, not on the shape or the amount. A tall thin pipe of water can burst a barrel, a demonstration Pascal is said to have done." },
    { c: "h1", q: "You flick drops of water onto two pans, one at 150 \u00b0C and one at 250 \u00b0C. On which pan do the drops last longer?", a: ["The hotter pan", "The cooler pan", "The same on both", "Neither, both vanish at once"],
      why: "Above about 200 \u00b0C a drop sits on a thin cushion of its own steam, which insulates it, so it skates around for a minute or more. On the cooler pan it touches the metal and hisses away in seconds. This is the Leidenfrost effect." },
    { c: "h1", q: "The air stays at +3 \u00b0C all night, yet the car windscreen is frosted by morning. How?", a: ["The glass radiated heat to the clear sky", "Wind chill froze the glass", "Freezing rain fell during the night", "Cold seeped out of the car's metal"],
      why: "On a clear night the glass beams heat out to space, which is far colder than the air. It can fall several degrees below the air temperature and freeze the dew on it. Wind chill cannot do this: wind never cools an object below the air temperature." },
    { c: "h1", q: "A popular explanation says a skate blade's pressure melts the ice under it. Is that why skating works?", a: ["No, it lowers the melting point only a few degrees", "Yes, that is the whole reason", "Yes, but only with sharp blades", "No, the blade glides on trapped air"],
      why: "The blade's pressure lowers the melting point by only a few degrees, yet people skate at -30 \u00b0C. The real causes are a thin, loosely bound layer on the ice surface and heat from friction, and scientists still debate the details." },
    { c: "h1", q: "A water pipe freezes and bursts. Where does it usually split?", a: ["Where there is no ice yet", "Where the ice is thickest", "At the joints, as the metal shrinks", "Where the pipe touches the cold wall"],
      why: "Ice forms a plug, and as more water freezes it pushes the trapped water toward the closed tap. Pressure builds in the stretch that is still liquid, and the pipe splits there. A slowly dripping tap lets that pressure out." },
    { c: "h1", q: "Wet laundry is hung outside at -10 \u00b0C. Can it still dry?", a: ["Yes, the ice turns straight into vapour", "No, it just freezes solid", "Only once it thaws", "Only if it is windy"],
      why: "Ice can turn straight into vapour without melting, called sublimation. It is slow, but frozen laundry really does dry, and the same process causes freezer burn." },

    { c: "h1", q: "Two identical cups of water go into the same freezer, one hot and one cold. In careful lab tests, which one cooled to 0 \u00b0C first?", a: ["The cold one", "The hot one", "Both at the same moment", "The hot one, but only in a very cold freezer"],
      why: "You may have heard of the Mpemba effect, the claim that hot water freezes faster. When researchers from Imperial College London and Cambridge tested it with careful measurements in 2016, they found no evidence for it. The cold water got there first." },

    /* ---------- Hard: forces and structures ---------- */
    { c: "h2", q: "To start a quick turn to the left on a bike or motorbike at speed, the rider's hands first push the bars...", a: ["Briefly to the right", "To the left", "Straight, they only lean", "Down, to dip the front"],
      why: "Steering right for a moment pulls the wheels out from under you to the right, so the bike leans left, and the lean makes the turn. Motorcycle riders train this on purpose. It is called countersteering." },
    { c: "h2", q: "You cut a spring exactly in half. Each half is...", a: ["Twice as stiff", "Half as stiff", "Just as stiff", "Floppy, it loses its shape"],
      why: "A spring's stretch is shared by all its coils. With half the coils, the same pull stretches it half as far, so each half is twice as stiff." },
    { c: "h2", q: "Fresh glass fibres can be stronger in tension than steel. So why does a window break so easily?", a: ["Tiny surface scratches concentrate the stress", "Window glass is a softer chemical", "The fibre claim is a myth", "Glass weakens as it dries out"],
      why: "A microscopic scratch makes the stress at its tip many times higher than the average, and the crack runs. Steel can yield at a crack tip and blunt it. Glass cannot." },
    { c: "h2", q: "In a tug of war each team pulls with a force of 1,000 N and nobody moves. What is the tension in the rope?", a: ["1,000 N", "2,000 N", "Zero, the pulls cancel", "500 N"],
      why: "Tie one end to a tree and pull with 1,000 N, and the tree pulls back with 1,000 N. The other team simply takes the tree's place. The tension is 1,000 N, not the sum." },
    { c: "h2", q: "A ladder leans against a smooth wall. When is it most likely to slip at the bottom?", a: ["When you are near the top", "When you are on the bottom rung", "When you are halfway up", "It makes no difference"],
      why: "The higher you climb, the harder the top of the ladder pushes out against the wall, and the more friction the feet need to resist it. Ladders tend to slip when someone is near the top." },
    { c: "h2", q: "When a car brakes hard, which wheels do most of the stopping?", a: ["The front wheels", "The rear wheels", "All four equally", "The ones with the handbrake"],
      why: "Braking shifts the car's weight forward onto the front tyres, giving them more grip. The front brakes often do around 70% of the work, which is why they are bigger and their pads wear out first." },
    { c: "h2", q: "Why can steel bars be cast inside concrete without the two cracking apart as the weather heats and cools?", a: ["Both expand by almost the same amount", "Concrete does not expand with heat", "The bars are too thin to push hard", "The bars slide freely inside"],
      why: "By a lucky match, steel and concrete grow by nearly the same amount per degree. If they did not, every hot day would strain the bond between them, and reinforced concrete as we know it would not work." },
    { c: "h2", q: "Your car is stuck. You tie a rope tight from the car to a tree, then push sideways on the middle of the rope. The pull on the car is...", a: ["Much bigger than your push", "Exactly your push", "Half your push", "Zero, the push goes sideways"],
      why: "A nearly straight rope needs a huge tension to bend even slightly, so a modest sideways push on its middle becomes a much bigger pull along it. Pull the slack in, tie off and push again." },

    { c: "h2", q: "From the top of a tall tower you drop a bowling ball and a tennis ball at the same moment. Which hits the ground first?", a: ["The bowling ball", "They land at exactly the same time", "The tennis ball, because it has less inertia", "The tennis ball, because it has less weight to carry"],
      why: "Galileo showed that weight alone does not make things fall faster, and in a vacuum the two would land together. In real air, drag slows the light tennis ball far more than the heavy bowling ball, so from a tall tower the bowling ball clearly wins." },

    /* ---------- Very hard: factory energy (the industrial energy work I do) ---------- */
    { c: "v1", q: "Which of these uses the most electricity in the world?", a: ["Electric motors", "Lighting", "Computers and data centres", "Electric heaters"],
      why: "Motors drive pumps, fans, compressors and conveyors everywhere, and use about 45% of the world's electricity. That is why so many energy audit savings start with motors." },
    { c: "v1", q: "To run a 1 horsepower air tool in a factory, roughly how much electrical power does the air compressor draw?", a: ["About 7 to 8 horsepower", "About 1 horsepower", "About 2 horsepower", "Less than 1 horsepower"],
      why: "Most of the energy becomes heat in the compressor, and more is lost in leaks and pressure drops. A typical compressed air system turns only 10 to 15% of its electricity into useful work, so it is one of the most expensive kinds of energy in a plant." },
    { c: "v1", q: "In a factory with no leak checks, how much of the compressed air hisses away through leaks?", a: ["A fifth to a third", "Under 1%", "About 5%", "More than three quarters"],
      why: "Leaks in fittings and hoses are often drowned out by factory noise. Finding and fixing them is one of the cheapest savings an energy audit can recommend." },
    { c: "v1", q: "A fan is slowed to half its speed with a variable-speed drive. Its power drops to roughly...", a: ["An eighth", "A half", "A quarter", "No change"],
      why: "For fans and pumps, flow follows speed, pressure follows speed squared and power follows speed cubed. Half speed means about one eighth of the power in theory. Real systems save less, but still a lot." },
    { c: "v1", q: "A factory's electricity bill can depend heavily on...", a: ["Its single busiest 15 minutes of the month", "How many hours the lights stay on", "The number of machines it owns", "The weather at the power station"],
      why: "Many industrial tariffs add a demand charge set by the highest average power over any 15 or 30 minutes. Starting every machine at once on a Monday morning can cost more than a quiet week." },
    { c: "v1", q: "How much of an air compressor's electricity can be recovered as useful heat, to warm a building or water?", a: ["Most of it, often well over half", "Almost none, it is all lost", "About a tenth", "None, the heat is too cool to use"],
      why: "Up to 80 to 93% of a compressor's electricity turns into heat. A well-designed heat recovery system can capture 50 to 90% of that for space or water heating instead of blowing it outside." },
    { c: "v1", q: "A condensing gas boiler reaches its best efficiency only when...", a: ["The water returning to it is cool", "It runs flat out at full power", "The water leaving it is very hot", "It is switched off at night"],
      why: "It squeezes extra heat out of the steam in its flue gas, but only when the return water is cool enough, below about 55 \u00b0C, to condense that steam. With hot return water it works like an old, non-condensing boiler." },

    { c: "v1", q: "A factory lowers its compressed air pressure by 1 bar and every tool still works fine. Does that save electricity?", a: ["Yes, about 7% of the compressor's energy", "No, the compressor draws the same power", "No, it runs longer, so it uses more", "Only if the compressor is brand new"],
      why: "Yes, and it is one of the cheapest fixes in a plant. Compressor makers such as Atlas Copco put the saving at about 7% for each bar lower. Many plants run at a higher pressure than any tool needs, simply out of habit." },

    /* ---------- Very hard: ideas behind my projects ---------- */
    { c: "p", q: "How does a laser turn a plastic film called polyimide into graphene, with no chemicals?", a: ["The heat drives off other atoms and the carbon rearranges", "It pulls carbon out of the air onto the film", "The film melts and cools into a carbon crystal", "The light knocks carbon atoms into a flat layer"],
      why: "For a split second the laser spot gets hotter than 2,500 \u00b0C. Oxygen, nitrogen and hydrogen leave as gas, and the carbon left behind rearranges into porous graphene. That is why it is called laser-induced graphene.", proj: P + "lig-supercapacitor.html", pl: "graphene supercapacitors" },
    { c: "p", q: "Which of these has also been turned into graphene with a laser?", a: ["Wood and even toast", "Window glass", "Aluminium foil", "Table salt"],
      why: "Almost anything rich in carbon that chars rather than melts can work. Researchers have made laser-induced graphene from wood, cork, coconut shells, potatoes and even toast.", proj: P + "lig-supercapacitor.html", pl: "graphene supercapacitors" },
    { c: "p", q: "You measure a supercapacitor's capacitance with a fast-changing signal, then with a very slow one. The fast reading is...", a: ["Much lower", "Much higher", "Exactly the same", "Zero"],
      why: "Ions have to crawl into the narrow pores of the electrode. A fast signal reverses before they get far, so only the outer surface counts. My graphene supercapacitors were measured at 100 kHz, which is why their numbers are far below slow-test values.", proj: P + "lig-supercapacitor.html", pl: "graphene supercapacitors" },
    { c: "p", q: "A heavy vertical gate is perfectly balanced by a counterweight. What does the counterweight not help with?", a: ["Getting the gate moving quickly", "Holding the gate open", "Lifting the gate's weight", "Keeping the motor small"],
      why: "Balancing cancels gravity, so lifting and holding take almost no force. But the motor must still speed up and slow down the gate and the counterweight together, so there is more mass to accelerate, not less. My fin gate balances its fins against each other instead.", proj: P + "fin-gate.html", pl: "Automatic Fin Gate" },
    { c: "p", q: "A kart stops from 60 km/h in a crash. If a crumple zone doubles the stopping time, the average force on the kart...", a: ["Halves", "Stays the same", "Doubles", "Drops to a quarter"],
      why: "Force is the momentum lost divided by the time it takes. The same speed lost over twice the time means half the force. For my kart's chassis, a 100 kg kart and driver stopping in 0.2 s from 60 km/h meant a design load of 8.33 kN.", proj: P + "go-kart.html", pl: "FireBall 2.0 Go-Kart" },
    { c: "p", q: "A small hand-pumped bottle jack can lift a car. What is the catch?", a: ["The ram rises only a little per pump", "It works only on very light cars", "The oil has to be heated first", "The handle needs a force as big as the load"],
      why: "Oil pressure acts on a big ram, so a small force becomes a big one. But energy is not free: if the ram's area is 50 times the pump piston's, it moves 50 times less. My bamboo press used a bottle jack this way.", proj: P + "bamboo-panel-machine.html", pl: "Bamboo Panel Machine" },
    { c: "p", q: "A bamboo strip is very strong when pulled along its length. Pulled across the grain, it is...", a: ["Much weaker", "Just as strong", "Stronger", "Strong only when wet"],
      why: "Bamboo's strength comes from long fibres running along the stem, a little like steel bars in concrete. Across the grain only the softer material between the fibres holds, and it splits easily. Panels have to be designed around that.", proj: P + "bamboo-panel-machine.html", pl: "Bamboo Panel Machine" },
    { c: "p", q: "Why can a plastic injection molding machine reuse shredded bottle caps but not old epoxy parts?", a: ["Caps melt again, epoxy never remelts", "Epoxy melts too fast to mold", "Caps are made from recycled epoxy", "Epoxy damages the machine's heater"],
      why: "Thermoplastics like the HDPE and PP in caps soften when heated and set when cooled, again and again. Thermosets such as epoxy cure permanently, so heating only burns them.", proj: P + "injection-molding-machine.html", pl: "Injection Molding Machine" },

    { c: "p", q: "To turn a plastic film into graphene with a laser, what does the laser need around it?", a: ["Nothing special, ordinary room air", "A vacuum chamber", "A chamber of pure argon gas", "A chamber of hydrogen gas"],
      why: "No special chamber at all. In the 2014 paper that introduced laser-induced graphene, every laser run was done in ordinary room air. That is a big part of why the method is so cheap and quick.", proj: P + "lig-supercapacitor.html", pl: "graphene supercapacitors" },

    /* ---------- Expert: trips up engineers ---------- */
    { c: "x1", q: "Can adding insulation to a thin hot pipe or wire make it lose more heat?", a: ["Yes, below a critical thickness", "No, insulation always cuts heat loss", "Only if the insulation is wet", "Only for metal insulation"],
      why: "Insulation slows conduction but adds outer surface for heat to escape from. On a thin pipe or wire the extra surface wins until the insulation passes a critical radius, about k / h. Electrical wires use this to stay cooler." },
    { c: "x1", q: "What actually brought down the Tacoma Narrows Bridge in 1940?", a: ["Flutter that fed wind energy into the twist", "Resonance with gusts at its natural frequency", "Soldiers marching in step", "An earthquake during a storm"],
      why: "Textbooks often say resonance, but the wind was steady. The twisting deck shaped the airflow so that the wind pushed it a little more each cycle, called aeroelastic flutter. It changed how every suspension bridge since has been designed." },
    { c: "x1", q: "A ship's rope is wrapped a few turns round a post. Why can one sailor hold a huge pull on it?", a: ["Friction grows exponentially with each turn", "The post takes the load, turns do not matter", "The rope stretches and soaks up the force", "Each turn acts like a pulley and halves it"],
      why: "Each bit of contact multiplies the holding force, so friction grows exponentially with the angle wrapped. This is the capstan equation: a few turns can turn a person's grip into tonnes of holding force." },
    { c: "x1", q: "You fully close the outlet valve of a typical centrifugal pump. What happens to the motor power?", a: ["It drops to its lowest", "It rises to its highest", "It stays the same", "It goes to zero"],
      why: "With no flow the pump only churns the water, and for a normal radial pump that takes the least power. That is why they are started against a closed valve. Axial-flow pumps do the opposite." },
    { c: "x1", q: "You tighten a bolt with a torque wrench. Roughly how much of your effort actually stretches the bolt to clamp the joint?", a: ["About 10%", "About 50%", "About 90%", "Nearly all of it"],
      why: "With typical friction, about half the torque is lost under the nut or head and about 40% in the threads. Only around 10% stretches the bolt, so a little oil or dirt changes the clamping force a lot. Critical joints are tightened by stretch or angle instead." },
    { c: "x1", q: "A bolt is tightened hard, clamping two plates. You then pull the plates apart with less force than the clamp. The bolt's tension rises by...", a: ["Only a small part of your pull", "Your full pull", "Twice your pull", "Nothing, it drops instead"],
      why: "The clamped plates are much stiffer than the bolt, so your pull mostly just eases the squeeze on them. The bolt feels only a small part of it. That is why well-tightened bolts survive vibration that breaks loose ones." },
    { c: "x1", q: "In a heat exchanger a hot liquid warms a cold one, without mixing. Can the cold liquid leave hotter than the hot liquid leaves?", a: ["Yes, if they flow in opposite directions", "No, that would break the laws of heat", "Yes, but only with a pump adding energy", "Only if the two liquids touch"],
      why: "In counterflow the cold stream meets the hottest part of the hot stream just before it leaves, so it can exit hotter than the hot stream's outlet. It can never pass the hot stream's inlet temperature. Parallel flow cannot do this." },
    { c: "x1", q: "In 1981 two hotel walkways in Kansas City fell, killing 114 people. The cause was a late change to how they hung. What did the change do?", a: ["Doubled the load on one connection", "Swapped in thinner rods to save steel", "Removed the welds from the beams", "Moved the walkways off their supports"],
      why: "The design ran long rods through the upper walkway down to the lower one. As built, two shorter rods hung the lower walkway from the upper one, so the upper connection carried both walkways, double its intended load, on a joint that was already under-designed." },
    { c: "x1", q: "In 1943 the tanker SS Schenectady split in two while tied up at the dock in calm weather. What was the main problem?", a: ["Its welded steel was brittle in the cold", "A wave lifted its middle out of the water", "Rust had eaten through the hull", "It was loaded far beyond its limit"],
      why: "Steel that bends happily when warm can snap like glass below a certain temperature, and a welded hull gives a crack an unbroken path. Failures like this started decades of research into fracture toughness." },
    { c: "x1", q: "A transformer on 50 Hz mains hums. What is the pitch of the hum?", a: ["100 Hz, twice the mains", "50 Hz, the same as the mains", "25 Hz, half the mains", "No fixed pitch at all"],
      why: "The iron core changes length a tiny bit whenever it is magnetised, whichever way the field points. That peaks twice in every cycle, so 50 Hz mains gives a 100 Hz hum, and 60 Hz gives 120 Hz." },

    { c: "x1", q: "A sealed fizzy drink can is under pressure. Which stress in its thin wall is bigger?", a: ["The stress around the can", "The stress along the can's length", "Both are exactly the same", "Neither, the pressure only pushes on the ends"],
      why: "The textbook answer holds. In a thin cylinder under pressure, the stress around the circumference is twice the stress along its length. That is why an overpressured pipe, or a sausage in a pan, splits along its length." },

    /* ---------- Expert: even professors get these ---------- */
    { c: "x2", q: "You are in a small boat on a pond and throw a heavy iron anchor overboard. The pond's water level...", a: ["Drops slightly", "Rises slightly", "Stays exactly the same", "Rises, then falls back"],
      why: "In the boat, the anchor makes the boat push aside the anchor's whole weight in water, which is a lot because iron is heavy. On the bottom, it pushes aside only its own small volume. Less water is displaced, so the level falls." },
    { c: "x2", q: "You stir a cup of tea with loose leaves, then stop. Where do the leaves gather?", a: ["In the middle of the bottom", "Around the outer edge", "Spread evenly over the bottom", "Floating near the top"],
      why: "Friction slows the water at the bottom, so it cannot hold its spin and is pushed inward, sweeping the leaves to the middle. Einstein used the same idea in 1926 to explain why rivers wear away their outer banks." },
    { c: "x2", q: "A stretched rubber band holds up a weight. You warm the band with a hairdryer. The weight...", a: ["Rises", "Drops, as the band softens", "Stays where it is", "Swings from side to side"],
      why: "Rubber is a tangle of long chains. Stretching straightens them, and heat makes them jiggle back toward a tangle, so a stretched band pulls harder when warm. A metal wire does the opposite and sags." },
    { c: "x2", q: "You hold a long Slinky by its top so it hangs down, then let go. What does the bottom end do at first?", a: ["Stays still in midair", "Falls with the top", "Falls faster than the top", "Springs upward"],
      why: "Before you let go, the spring's pull holds the bottom up against gravity. Nothing changes down there until the collapse travels down the coils and reaches it, so the bottom hangs in the air for a moment." },
    { c: "x2", q: "In 2011 engineers built a bicycle with the gyroscopic effect of its wheels cancelled out. Pushed along with no rider, it...", a: ["Still balanced itself", "Fell over at once", "Wobbled and fell within a metre", "Balanced only at very high speed"],
      why: "A bike stays up by steering itself into a fall, and the right mix of mass placement and steering geometry does that even without gyroscopic wheels. The study, published in Science, overturned a common textbook explanation." },
    { c: "x2", q: "A car accelerates hard from a stop. A helium balloon floating inside it moves...", a: ["Forward, toward the windscreen", "Backward, like the passengers", "Nowhere, it stays still", "Straight up to the roof"],
      why: "Accelerating pushes the air in the car toward the back, making it denser there. The balloon floats away from denser air, just as it floats up, so it goes forward." },
    { c: "x2", q: "An ice cube made of fresh water floats in a glass of salt water filled to the brim. When it melts...", a: ["The glass overflows a little", "The level stays exactly the same", "The level drops a little", "The salt makes it refreeze"],
      why: "The ice pushes aside its own weight of salty water. Melted, it becomes the same weight of fresh water, which is less dense, so it takes up slightly more room than the salt water it displaced. Melting floating ice nudges sea level up for this reason." },
    { c: "x2", q: "How hard would you have to pull a heavy rope to make it perfectly straight and level between two posts?", a: ["Infinitely hard, it can never be straight", "Just more than its own weight", "Twice its own weight", "It depends only on its length"],
      why: "A perfectly straight rope cannot hold up its own weight, because its tension would have no upward part. Every power line sags, and pulling tighter only shrinks the sag." },
    { c: "x2", q: "Your coffee is too hot and you will drink it in 5 minutes. To have it coolest then, add the cold milk...", a: ["Just before drinking", "Right away", "It makes no difference", "Half now, half later"],
      why: "Hot things lose heat faster the hotter they are compared with the room. Keeping the coffee hotter for longer, by adding the milk last, lets it shed more heat, so it ends up colder." },
  ];
  var TAGS = { e1: "Everyday physics", g1: "General knowledge", e2: "Energy at home", h1: "Heat and pressure", h2: "Forces and structures", v1: "Factory energy", p: "From my projects", x1: "Trips up engineers", x2: "Even professors" };
  var LEVELS = [
    { key: "e1", name: "Everyday physics with a twist", note: "Kettles, eggs, fridges and old windows. Simple things, surprising answers." },
    { key: "g1", name: "Not engineering: general knowledge", note: "No engineering at all. Pharaohs, dinosaurs, planets, maps and birthdays that do not work the way you think." },
    { key: "e2", name: "Energy at home", note: "Heat pumps, solar panels, batteries and washing machines, each with a twist." },
    { key: "h1", name: "Heat and pressure", note: "Boiling, freezing and frost, where intuition lets you down." },
    { key: "h2", name: "Forces and structures", note: "Ropes, ladders, brakes and springs that behave against your instinct." },
    { key: "v1", name: "Factory energy", note: "From the industrial energy work I do: where a factory's money really goes." },
    { key: "p", name: "Ideas behind my projects", note: "The engineering behind the machines on this site, past the obvious." },
    { key: "x1", name: "Trips up engineers", note: "Bolts, pumps, insulation and famous failures. Engineers often miss these." },
    { key: "x2", name: "Even professors get these", note: "Anchors, tea leaves, rubber bands and a falling Slinky. Simple setups, startling answers." }
  ];
  var PER = 6;
  var T = api.track({ seq: false, tiers: [
    { name: "Easy", note: "Everyday surprises, plus one set with no engineering at all. No maths, no timer.", levels: LEVELS.slice(0, 3) },
    { name: "Hard", note: "Heat, pressure and forces.", levels: LEVELS.slice(3, 5) },
    { name: "Very hard", note: "Real industrial energy, and the ideas behind my projects.", levels: LEVELS.slice(5, 7) },
    { name: "Expert", note: "Counter-intuitive results that catch out professionals.", levels: LEVELS.slice(7) }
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
  /* feedback lines rotate so the same phrase does not repeat after every answer */
  var GOOD = ["Correct.", "Right.", "Yes, well spotted.", "Spot on.", "That's it."],
    MISS = ["Not quite.", "Not this time.", "Good guess, but no.", "Close, but no.", "Not this one."], fbN = 0;
  var fbStart = Math.floor(Math.random() * 5);
  function pick(list) { return list[(fbStart + fbN++) % list.length]; }
  function result(ok, rightText) {
    var Q = round[qi];
    if (ok) { score++; streak++; bestStreak = Math.max(bestStreak, streak); api.sfx(streak >= 2 ? "combo" : "good", streak);
      if (streak === 3) api.callout("Great!", "great"); else if (streak === 5) api.callout("On fire!", "perfect");
      if (streak >= 3) api.pop(); } else { streak = 0; api.sfx("bad"); api.buzz(40); }
    var last = qi === round.length - 1;
    fb.innerHTML = '<p class="qz-res ' + (ok ? "ok" : "no") + '">' + (ok ? (streak >= 3 ? pick(GOOD) + " " + streak + " in a row." : pick(GOOD)) : pick(MISS) + " The right answer: <b>" + esc(rightText) + "</b>.") + "</p>" +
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
    var msg = score === n ? "Full marks on this set." : s ? "Nicely done. These are built to catch people out." : "These are built to catch people out. Every one has a short reason worth reading.";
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

  api.info("<p>Short sets of surprising questions, from everyday physics and a general knowledge set with no engineering at all, to results that catch out professionals. No maths and no timer: just pick the answer you believe, then read why. On a keyboard, press <kbd>1</kbd> to <kbd>4</kbd> to answer and <kbd>Enter</kbd> for the next question.</p>");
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
