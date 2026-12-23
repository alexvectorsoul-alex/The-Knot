import type { KBArticle } from "./knowledgeBase";

// What to do in the most common emergencies, written for any country.
// Based on the IFRC's Public Awareness and Public Education (PAPE) key messages and WHO advice;
// each guide lists the sources it follows.

export const emergencyGuides: KBArticle[] = [
  {
    id: "em-1",
    title: "Your 72-Hour Kit and Household Plan",
    category: "Emergencies",
    type: "guide",
    progress: 100,
    sections: [
      {
        title: "Why 72 hours",
        content: `Aim for your household to manage on its own for at least 72 hours (3 days). After a big disaster, help can take that long to reach you.`,
      },
      {
        title: "Kit (one bag, easy to carry, checked twice a year)",
        content: `- Bottled water and non-perishable food\n- Your usual medicines, plus a basic first-aid kit\n- Torch (flashlight) with spare batteries; a battery or crank radio\n- Charged power bank for your phone\n- Copies of ID and key documents, and some cash\n- Whistle, multi-tool, tape and cord, waterproof matches or a lighter\n- Warm clothes and a thermal blanket\n- Babies, older people, pets: nappies, formula, mobility aids, pet food`,
      },
      {
        title: "Household plan",
        content: `1. Know the risks where you live: floods, fire, earthquakes, snow.\n2. Agree two meeting points: one safe spot at home and one outside.\n3. Define two ways out of your home and neighbourhood.\n4. Decide who does what: who turns off gas, water and power, and who helps children, older people and pets.\n5. Save your local emergency number and your family's numbers on paper, not only on your phone.\n6. Practise the plan.`,
      },
      {
        title: "Official alerts and emergency numbers",
        content: `- Many countries send emergency alerts to every phone in the affected area, with a loud tone. First check whether it says it is a drill or a test. If it is real, follow its instructions straight away.\n- Learn the emergency number wherever you are: 112 across the EU, 911 in North America, 999 in the UK. Save it before you travel.\n- Follow only official channels: your civil protection agency, the national weather service and emergency services. Don't forward rumours.`,
      },
    ],
    tip: "Put the kit in Supplies so everyone sees what's running low. Agree your meeting points in the Knot, and set your status as soon as an alert arrives.",
    sources: [{ label: "IFRC — Prepare your family and home", url: "https://www.ifrc.org/document/prepare-your-family-and-home-pape-messages" }],
  },
  {
    id: "em-2",
    title: "Floods and Flash Floods",
    category: "Emergencies",
    type: "guide",
    progress: 100,
    sections: [
      {
        title: "The rule",
        content: `If water is above your ankles, stop and turn around. Most flood deaths happen to people who walk or drive into water.`,
      },
      {
        title: "Before",
        content: `- Clean roof gutters and drains. Clear debris from the gullies around your home.\n- Move valuables, documents and chemicals to upper floors.\n- Don't park in riverbeds, dry gullies or low-lying streets when heavy rain is forecast.`,
      },
      {
        title: "During",
        content: `- TURN AROUND. Never walk or drive through floodwater. 15 cm of fast water can knock you off your feet. 20 cm can make you lose control of a car, and 50 cm can carry most vehicles away.\n- Go up: higher floors or higher ground. Never go down to a garage or basement to save the car.\n- If water rises around your car, leave it and climb to higher ground. Never step into moving water.\n- Stay off bridges over fast-moving water.\n- If you must evacuate: carry what you need to upper floors, turn off the mains electricity and gas, then follow the authorities' instructions.\n- If you are outdoors, keep away from rivers, ravines and low parts of slopes.`,
      },
      {
        title: "After",
        content: `- Go home only when the authorities say it is safe.\n- Don't touch or step near fallen power cables. Don't enter a room if water covers the sockets.\n- Don't drink tap water until it is confirmed safe: boil or filter it. Throw away any food that floodwater touched.\n- Don't move injured people; call emergency services.`,
      },
    ],
    tip: "If you are cut off, set HELP and check in. The group sees the last place you shared, so share it again whenever you move.",
    sources: [{ label: "IFRC — Floods: Key messages", url: "https://www.ifrc.org/sites/default/files/2021-06/18-FLOODS-HR.pdf" }],
  },
  {
    id: "em-3",
    title: "Wildfires",
    category: "Emergencies",
    type: "guide",
    progress: 100,
    sections: [
      {
        title: "The rule",
        content: `If you see a fire, call emergency services first. The core rules: never drive through it, never run uphill, don't play the hero.`,
      },
      {
        title: "Before (homes near woodland)",
        content: `- Keep grass and brush cleared around your home and its access roads. Keep the roof free of anything that burns.\n- Never burn leaves or garden waste on hot or windy days, or without a permit.\n- Know your evacuation routes, and have a fire plan.`,
      },
      {
        title: "If you are caught outdoors",
        content: `- Only try to put out a fire that is tiny and just starting, and only if it is safe.\n- Move away from the fire and smoke, in the opposite direction. Breathe through your nose behind a wet cloth.\n- Go DOWNHILL: fire climbs slopes fast. Don't shelter in gullies, thick woodland, wells or caves.\n- Never cross the flames. If there is truly no other way out, cross where the fire front is weakest.\n- If the fire reaches you, get into the area that has already burned, with your back to the wind.\n- If your clothes catch fire: stop, drop and roll, and smother the flames with a blanket. Keep your clothes on; they shield you from radiant heat.`,
      },
      {
        title: "If fire approaches your home",
        content: `- Unless you are ordered to evacuate, staying inside is usually safest.\n- Close every door, window and shutter. Block gaps with wet cloths.\n- Wet the roof and surroundings with a hose, but never near electrical cables. Turn off the utilities.\n- If an evacuation is ordered, leave straight away and follow the route the authorities give.`,
      },
      {
        title: "In a car",
        content: `Turn on your lights and drive slowly away from the smoke. Follow the routes that emergency services give.`,
      },
    ],
    tip: "Agree in the Knot who leaves and by which route. Set HELP or CRITICAL the moment you are cut off: the push alert reaches the whole group.",
    sources: [{ label: "IFRC — Wildfires: Key messages", url: "https://www.ifrc.org/document/wildfires-key-messages" }],
  },
  {
    id: "em-4",
    title: "Earthquakes and Tsunami",
    category: "Emergencies",
    type: "guide",
    progress: 100,
    sections: [
      {
        title: "The rule",
        content: `When the ground shakes: DROP, COVER, HOLD ON. Most injuries come from falling objects and from trying to move or run during the shaking.`,
      },
      {
        title: "Before",
        content: `- Fix shelves, wardrobes, mirrors and pictures to the wall. Keep heavy things on low shelves.\n- Know how to shut off water, gas and electricity.\n- Pick safe spots in each room, away from windows, and practise with your household.`,
      },
      {
        title: "During",
        content: `1. DROP onto your hands and knees.\n2. COVER your head and neck with your arms. Get under a sturdy table if one is close.\n3. HOLD ON to it until the shaking stops, and be ready to move with it.\n\n- Indoors: stay inside. Keep away from windows, glass, lamps and tall furniture. Don't use lifts. A doorway is NOT a safe place.\n- Outdoors: stay outside. Move to an open area away from buildings, walls, trees and power lines.\n- Driving: stop somewhere safe, put the hazard lights on and stay in the car.\n- In a wheelchair: lock the wheels and protect your head and neck with your arms.\n- In a theatre or stadium: stay low between the rows, or cover your head in your seat.`,
      },
      {
        title: "After",
        content: `- Expect aftershocks: Drop, Cover, Hold On again each time.\n- Put out any small fires. Turn off gas, water and electricity if they are damaged.\n- Use a torch, never candles or matches: there may be a gas leak.\n- Stay out of damaged buildings, and keep away from their façades.\n- Trapped? Cover your mouth and nose. Don't shout, because dust is dangerous to breathe. Tap on a pipe or wall so rescuers can find you.`,
      },
      {
        title: "On the coast: tsunami",
        content: `- After a strong or long earthquake, or if the sea suddenly pulls back, go to high ground NOW. Don't wait for an official warning.\n- A tsunami is a series of waves that can last for hours. Return only when the authorities say so.`,
      },
    ],
    tip: "Once the shaking stops, check in with OK or HELP. Text and the app use far less of the network than calls do.",
    sources: [
      { label: "IFRC — Earthquakes: Key messages", url: "https://www.ifrc.org/sites/default/files/2021-06/13-EARTHQUAKE-HR.pdf" },
      { label: "IFRC — Tsunamis: Key messages", url: "https://www.ifrc.org/document/tsunamis-key-messages" },
    ],
  },
  {
    id: "em-5",
    title: "Heatwave and Heatstroke",
    category: "Emergencies",
    type: "guide",
    progress: 100,
    sections: [
      {
        title: "The rule",
        content: `Heatstroke is a medical emergency: call emergency services and start cooling the person at once.`,
      },
      {
        title: "Stay safe in the heat",
        content: `- Drink water often, even when you're not thirsty. Avoid alcohol.\n- Stay in the shade or indoors during the hottest hours. Keep blinds down by day, and ventilate at night.\n- Wear light, loose clothes, a hat and sunglasses. Eat light meals.\n- Never leave anyone in a parked car, not even for a few minutes.\n- Check on older people, babies, people with chronic illness, and anyone who lives alone.\n- Keep medicines in a cool place.`,
      },
      {
        title: "Heat exhaustion: rest and cool down",
        content: `Signs: heavy sweating, weakness, dizziness, headache, nausea, cramps.\n\n- Move to a cool place, loosen clothing, apply wet cloths, sip water.\n- Get medical help if the person vomits, gets worse, or still has symptoms after 1 hour.`,
      },
      {
        title: "Heatstroke: call emergency services",
        content: `Signs: hot, red skin (dry or damp), body temperature of 40 °C or more, fast pulse, confusion, seizures, fainting.\n\n1. Call emergency services. Don't give aspirin or paracetamol.\n2. Move the person to shade or somewhere cool, and remove extra clothing.\n3. Cool them by any means: cool shower or bath, wet cloths, spray and fan.\n4. Give sips of water only if they are fully awake and can swallow.\n5. Stay with them until help arrives.`,
      },
    ],
    tip: "During a heat alert, check in on the older people in your Knot every day.",
    sources: [
      { label: "WHO — Heatwaves: how to stay cool", url: "https://www.who.int/news-room/questions-and-answers/item/heatwaves-how-to-stay-cool" },
      { label: "WHO — What to do if you see signs of heatstroke", url: "https://cdn.who.int/media/docs/default-source/environment-climate-change-and-health/signs-of-heat-stroke.pdf?sfvrsn=96800ae4_1" },
      { label: "IFRC — Heat waves: Key messages", url: "https://www.ifrc.org/document/heat-waves-key-messages" },
    ],
  },
  {
    id: "em-6",
    title: "Storms, Lightning and Strong Winds",
    category: "Emergencies",
    type: "guide",
    progress: 100,
    sections: [
      {
        title: "The rule",
        content: `In a thunderstorm, get inside a building or a closed car. Open, high ground is where lightning hits people.`,
      },
      {
        title: "Lightning, outdoors",
        content: `- Shelter in a building or a closed car.\n- Stay off hills and out of open fields. Don't shelter under trees.\n- Keep away from fences, wire, railway lines and other metal objects.`,
      },
      {
        title: "Lightning, indoors",
        content: `- Close doors and windows, and don't look out at the storm. Avoid draughts.\n- Unplug electrical appliances. Don't take a bath or shower, and don't run the taps.\n- Keep a torch handy in case the power goes out.`,
      },
      {
        title: "Strong winds",
        content: `- Secure doors, windows, awnings and anything on balconies that could fall onto the street.\n- Keep away from cornices, trees, walls, scaffolding and cranes.\n- On the coast: keep off beaches, sea walls and low ground. Don't risk your life to film the waves.`,
      },
      {
        title: "Torrential rain",
        content: `Treat it as a possible flood (see Floods and Flash Floods). Never cross a flooded stretch of road on foot or by car.`,
      },
    ],
    tip: "Before a big storm, send a quick OK check-in. That way the group starts with a fresh location for everyone.",
    sources: [
      { label: "IFRC — Cyclones: Key messages", url: "https://www.ifrc.org/document/cyclones-key-messages" },
      { label: "UNDRR — Thunderstorms", url: "https://www.undrr.org/understanding-disaster-risk/terminology/hips/mh0103" },
    ],
  },
  {
    id: "em-7",
    title: "Power Outage (Blackout)",
    category: "Emergencies",
    type: "guide",
    progress: 100,
    sections: [
      {
        title: "The rule",
        content: `In a long blackout, the two big risks are carbon monoxide and spoiled food.`,
      },
      {
        title: "Before",
        content: `- Keep a torch, spare batteries, a battery or crank radio, and a charged power bank.\n- Keep some cash: card payments may not work.\n- If someone depends on electrical medical equipment, plan a backup with their doctor.`,
      },
      {
        title: "During",
        content: `- Use torches, not candles. If you must use candles, never leave them unattended.\n- CARBON MONOXIDE: never run a generator, barbecue, camping stove or car indoors, in a garage or near windows. Never heat your home with a gas oven or hob.\n- Keep the fridge and freezer closed. A closed fridge keeps food cold for about 4 hours; a full freezer for about 48 hours (24 hours if half full).\n- Unplug appliances to protect them from power surges when the power comes back. Leave one lamp switched on, so you know when it's back.\n- Save phone battery: turn on power-saving mode and switch off Wi-Fi and Bluetooth when you don't need them.\n- Travel as little as possible. Traffic lights and public transport may be down.\n- Don't call emergency services to ask about the outage. Use the radio.`,
      },
      {
        title: "After",
        content: `- Throw away perishable food from the fridge (meat, fish, eggs, leftovers) if it has been above 4 °C for more than 4 hours. When in doubt, throw it out.\n- Check medicines that need to stay cold.`,
      },
    ],
    tip: "The app works offline and syncs when signal returns. Mark supplies that are Running low so the group can share water and batteries.",
    sources: [{ label: "IFRC — Technological hazards: Key messages", url: "https://www.ifrc.org/media/13381" }],
  },
  {
    id: "em-8",
    title: "Chemical Leak: Shelter in Place",
    category: "Emergencies",
    type: "guide",
    progress: 100,
    sections: [
      {
        title: "The rule",
        content: `In a chemical accident, the authorities will tell you either to evacuate or to stay inside and seal yourself in. Do exactly what they say.`,
      },
      {
        title: "If you are told to shelter in place",
        content: `1. Go inside now, with children and pets.\n2. Close and lock all doors and windows. Locking them pulls them tighter.\n3. Turn off air conditioning, heating, extractor fans and ventilation. Close fireplace dampers.\n4. Go to an inner room with few windows, ideally one with water. Take your kit.\n5. Seal gaps under doors and around windows with wet towels, tape and plastic sheeting.\n6. Turn on the radio. Use the phone only for emergencies.\n7. Stay inside until the authorities say it is safe. Then air out the home.`,
      },
      {
        title: "If you are in a car",
        content: `Keep the windows and vents closed and turn off the air and heating. Cars are not airtight, so get into the nearest building.`,
      },
      {
        title: "If you are told to evacuate",
        content: `Leave by the route the authorities give. Close windows and turn off ventilation before you go.`,
      },
    ],
    tip: "Set OK once you are sealed in, so nobody goes out to look for you.",
    sources: [{ label: "IFRC — Technological hazards: Key messages", url: "https://www.ifrc.org/media/13381" }],
  },
];

