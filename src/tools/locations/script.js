const LOCS = [
  {
    "rg": "Rubble Creek",
    "n": "Rubble Creek Sands",
    "t": "1",
    "npc": "John, Trader, Mechanic",
    "d": "Where your journey begins. Speaking with John starts the tutorial and first quest; Trader begins a series of three quests.",
    "x": ["Main town with the Store, Blacksmith and Mechanic (Sluice Shack)."],
  },
  {
    "rg": "Rubble Creek",
    "n": "Rubble Creek Deposits",
    "t": "2",
    "npc": "John, Trader, Mechanic",
    "d": "The second digging site in Rubble Creek.",
    "x": [],
  },
  {
    "rg": "Fortune River",
    "n": "Fortune River",
    "t": "3",
    "npc": "Shard Merchant, Archaeologist, Kid, Resident, Steve, Fisherman, Dredge Master",
    "d": "Small town, big purpose!",
    "x": [
      "Has a Store, Alchemist Store, Blacksmith, Enchanting and the Void Portal.",
      "The Rotwood Swamp entrance is across the river, a bit upstream from the dock.",
    ],
  },
  {
    "rg": "Fortune River Delta",
    "n": "Fortune River Delta",
    "t": "4",
    "npc": "Shady Merchant, Old Prospector, Geologist, Rock Climber, Anne",
    "d": "Known for its rich sediment, where Fortune River flows into the ocean.",
    "x": ["Has a Sluice Shop."],
  },
  {
    "rg": "Sunset Beach",
    "n": "Sunset Beach",
    "t": "3",
    "npc": "Pirate, Beachgoer, Surfer, Lightkeeper, Drake, Pirate Captain",
    "d": "Once a tourist spot, now crowded by prospectors.",
    "x": ["Has a Lighthouse."],
  },
  {
    "rg": "Crystal Caverns",
    "n": "Crystal Cavern River",
    "t": "4",
    "npc": "Security Guard, Clyde, Head Researcher, Miner, Mad Scientist",
    "d": "A place rich with Azuralite that only experienced prospectors may enter.",
    "x": ["Has a Shop, a Sluice Upgrade Room and the Waterfall Temple."],
  },
  {
    "rg": "Crystal Caverns",
    "n": "Azuralite Oasis",
    "t": "5",
    "npc": "Botanist",
    "d": "A sub-area of the Crystal Caverns, reached after Crystal Cavern River.",
    "x": [
      "Needs at least a Divine Shovel (Toughness 5).",
      "Has Enchanting. The locked door to the Overgrown Grotto is here.",
    ],
  },
  {
    "rg": "Caldera Park",
    "n": "Volcanic Sands",
    "t": "4",
    "npc": "Ranger, Tourist, Surfer, Disgruntled Local, Arctic Traveler",
    "d": "The only place before the Magma Furnace where you can find a Fire Opal.",
    "x": ["Needs at least a Meteoric Shovel (Toughness 4)."],
  },
  {
    "rg": "Caldera Park",
    "n": "Volcanic Springs",
    "t": "5",
    "npc": "Volcanic Researcher",
    "d": "Between Volcanic Sands and the volcano, with 3 different springs to dig in.",
    "x": [],
  },
  {
    "rg": "Caldera Park",
    "n": "Windswept Beach",
    "t": "4",
    "npc": "Paleontologist, Lightkeeper",
    "d": "The area where you can find the Ancient Ruins.",
    "x": ["Has a Lighthouse, a Shop and the Ancient Ruins maze."],
  },
  {
    "rg": "Caldera Park",
    "n": "Magma Furnace",
    "t": "5",
    "npc": "Flame Priest, Master of the Forge",
    "d": "Extremely hot deposit area.",
    "x": ["You need protection from the Flame Priest (fire resistance) to dig here."],
  },
  {
    "rg": "Caldera Park",
    "n": "Infernal Heart",
    "t": "5",
    "npc": "-",
    "d": "A deposit inside the volcano.",
    "x": ["Opens once per hour at XX:15 for 30 minutes."],
  },
  {
    "rg": "Snowy Mountains",
    "n": "Frostbite River",
    "t": "5",
    "npc": "Arctic Traveler, Researcher, Apprentice Blacksmith, Sherpa, Builder",
    "d": "Snowy Shores, the base of the mountain, daring you to climb.",
    "x": ["The Apprentice Blacksmith gives the Mythril Ring quest."],
  },
  {
    "rg": "Snowy Mountains",
    "n": "Frostbite Waterfall",
    "t": "6",
    "npc": "Freezing Prospector, Mountain Surveyor",
    "d": "Frostbitten Path, a dangerous route winding up the icy cliffs.",
    "x": [],
  },
  {
    "rg": "Snowy Mountains",
    "n": "Frozen Peak",
    "t": "6",
    "npc": "Rock Climber, Mountain Climber, Fallen Artificer",
    "d": "The summit of the snowy mountain.",
    "x": ["Has a Shop and the Mutation Forge."],
  },
  {
    "rg": "Overgrown Caves",
    "n": "Overgrown Grotto",
    "t": "6",
    "npc": "Male Explorer, Female Explorer, Professor, Disgruntled Explorer, Old Druid, Explorer",
    "d": "A lush cavern filled with life from the Tree of Light.",
    "x": [
      "Reached through a locked door in the Azuralite Oasis.",
      "Firefly Zones can spawn here: dig inside one for far better Firefly Stone odds.",
      "The Old Druid gives the Enchanted Scissors that cut the vines.",
    ],
  },
  {
    "rg": "Overgrown Caves",
    "n": "Deeproot Spring",
    "t": "6",
    "npc": "Druid, Explorer",
    "d": "Underground roots curl around this precious fountain.",
    "x": [
      "Cut the vines with Enchanted Scissors from the Old Druid to get in.",
      "Sells the Lifetouched Pan ($100B), Shovel ($80B) and Sluice ($50B).",
      "Firefly Zones can spawn here.",
    ],
  },
  {
    "rg": "Overgrown Caves",
    "n": "Enchanted Ruins",
    "t": "6",
    "npc": "Ruins Archaeologist, Ancient Sword",
    "d": "The power of the ruins pulls you in.",
    "x": [
      "Inside Deeproot Spring: go left after entering, or follow the tunnel down from the waypoint.",
      "Has a Merchant. Firefly Zones can spawn here.",
    ],
  },
  {
    "rg": "Overgrown Caves",
    "n": "Abyssal Depth",
    "t": "7",
    "npc": "Skeleton",
    "d": "The darkness wraps around you.",
    "x": [
      "Reached up the path past the vines in Deeproot Spring.",
      "The Umbrite Ring blueprint is inside its maze.",
    ],
  },
  {
    "rg": "Swamp & Marsh",
    "n": "Rotwood Swamp",
    "t": "7",
    "npc": "Swamp Man, Ecologist, Familiar Fisherman, Fisherman's Friend, Nuclear Scientist, Swamp Kid",
    "d": "A thick fog hangs over the murky waters of the swamp.",
    "x": [
      "Cut the entrance vines with the Lifetouched Shovel; you must be level 30+.",
      "Has a Merchant, Blacksmith, Relic Crafting altar, Witch (potions) and Luminant Totems.",
      "Watch out for crocodiles.",
    ],
  },
  {
    "rg": "Swamp & Marsh",
    "n": "Fungal Marsh",
    "t": "7",
    "npc": "Mushroom Man, Froggy, The Greatest Prospector",
    "d": "Toxic spores obscure your vision.",
    "x": [
      "You need at least 1 Purifying Ring equipped to survive.",
      "Wear 4 Purifying Rings to buy the Blightflow Pan, Venomspade Shovel or Corroded Sluice.",
    ],
  },
  {
    "rg": "Swamp & Marsh",
    "n": "Timelocked Sanctuary",
    "t": "8",
    "npc": "Timelocked Spirit",
    "d": "A sub-location of the Fungal Marsh.",
    "x": ["Opens once per hour at XX:45 for 30 minutes."],
  },
  {
    "rg": "Meteor Valley",
    "n": "Meteor Falls",
    "t": "8",
    "npc": "Valley Girl, Familiar Merchant, Concussed Resident, Clockmaker",
    "d": "",
    "x": [],
  },
  {
    "rg": "Meteor Valley",
    "n": "Starfall River",
    "t": "9",
    "npc": "Meteor Wisp, Astronomer, Valley Golem",
    "d": "",
    "x": [],
  },
  { "rg": "Meteor Valley", "n": "Astral Caverns", "t": "10", "npc": "Meteor Guardian", "d": "", "x": [] },
  {
    "rg": "Sunscorched Desert",
    "n": "Sandstone Stream",
    "t": "10",
    "npc": "Craftsman, River Researcher, Resting Traveler",
    "d": "",
    "x": ["Home of the Pyramid."],
  },
  {
    "rg": "Sunscorched Desert",
    "n": "Mystic Floodplains",
    "t": "10",
    "npc": "-",
    "d": "A greener section in the middle of the Sandstone Stream, behind the Pyramid.",
    "x": ["Sells the Pharaoh's Sluice."],
  },
  {
    "rg": "Sunscorched Desert",
    "n": "Lifespring Oasis",
    "t": "11",
    "npc": "Environmentalist, Experienced Explorer",
    "d": "A small lake surrounded by palm trees, with two Sphinx statues at the entrance.",
    "x": ["Sells the Pharaoh's Shovel and Pharaoh's Pan.", "The only place the Key of Life drops."],
  },
  {
    "rg": "Pharaoh's Tomb",
    "n": "Tomb Vein I",
    "t": "10",
    "npc": "Chief Archaeologist",
    "d": "The first dig spot inside the Pyramid. The door opens for a Sun Seal, and one Seal lets your whole party in. The tomb collapses after a while, so get out in time.",
    "x": [
      "Sun Seal: craft it from 5 Scarab Fragments at a relic crafting station (12 h), or buy one at the stand by the door (the price rises with each one you buy in a week). You can hold 3. The Chief Archaeologist gives you the first one.",
      "Scarab Fragments turn up while digging around the desert and sometimes in treasure chests.",
      "Three dig spots: Tomb Vein I, II and III. Traps (darts, pressure plates, blades, boulders, flames) stun you; Trap Ward shortens the stun (up to −50%).",
      "Loot: Bronze, Gilded and Royal chests, Caches, jars and the Sarcophagus (guaranteed blueprint after 20 opens without one). Drops include the 4 tomb equipment blueprints, the Ring of Ra Blueprint, Scarab Catalysts (Sunforged mutation), Feather of Ma'at, Midas Enchant Books and Mythic Summons.",
      "Bronze chests are near this vein.",
    ],
  },
  {
    "rg": "Pharaoh's Tomb",
    "n": "Tomb Vein II",
    "t": "10",
    "npc": "-",
    "d": "Deeper in the tomb. Better odds than Vein I for the tomb minerals (Blue Faience, Canopic Gold, Ushabti) and the rarer desert ones.",
    "x": ["Gilded chests and Cache II are near this vein; they can drop the 4 tomb equipment blueprints."],
  },
  {
    "rg": "Pharaoh's Tomb",
    "n": "Tomb Vein III",
    "t": "10",
    "npc": "-",
    "d": "The deepest part of the tomb, by the Sarcophagus. The only place Sky Iron and Eternal Lotus drop, and the best odds for every tomb mineral except Natron Salt, which is most common in Vein I.",
    "x": [
      "Royal chests, Cache III and the Sarcophagus are near this vein. Only the Sarcophagus drops the Ring of Ra Blueprint (about 0.1%) and Feather of Ma'at.",
    ],
  },
  {
    "rg": "Limited time",
    "n": "The Void",
    "t": "None",
    "npc": "Interdimensional Traveler, Interdimensional Wanderer",
    "d": "An island at the edge of reality that appears as a rift.",
    "x": [
      "No toughness requirement. Its drop table changes; minerals only drop here while they're in its loot pool.",
    ],
  },
  {
    "rg": "Limited time",
    "n": "Haunted Creek",
    "t": "None",
    "npc": "Haunted Skeleton, The Reaper, Ghost, Headless Merchant",
    "d": "A limited-time Halloween area.",
    "x": ["No toughness requirement."],
  },
  {
    "rg": "Limited time",
    "n": "North Pole",
    "t": "None",
    "npc": "Gardener Elf, Manager Elf, Guard Elf, Shopkeeper Elf, Santa",
    "d": "A limited-time Christmas area.",
    "x": ["No toughness requirement."],
  },
  {
    "rg": "Limited time",
    "n": "Seashell Beach",
    "t": "1",
    "npc": "Island Guide, Drake, Photographer, Vagrant, Resident, Beachgoer, Surfer",
    "d": "Seashell Isle, a floating island only reachable in the summer.",
    "x": [],
  },
];
const MINERALS = %%MINS%%;
try {
  ((window.parent.PTCUSTOM || {}).mins || []).forEach((m) => MINERALS.push(m));
} catch (e) {}
const ZONE_REQUIREMENTS = {
  "Rubble Creek Sands": { "luck": null, "level": null, "access": null },
  "Rubble Creek Deposits": { "luck": null, "level": null, "access": null },
  "Fortune River": { "luck": null, "level": null, "access": null },
  "Fortune River Delta": { "luck": null, "level": null, "access": null },
  "Sunset Beach": { "luck": null, "level": null, "access": null },
  "Crystal Cavern River": { "luck": null, "level": 15, "access": null },
  "Azuralite Oasis": { "luck": null, "level": 15, "access": null },
  "Volcanic Sands": { "luck": 200, "level": 20, "access": null },
  "Volcanic Springs": { "luck": 200, "level": 20, "access": null },
  "Windswept Beach": { "luck": 200, "level": 20, "access": null },
  "Magma Furnace": { "luck": 200, "level": 20, "access": "Fire protection from the Flame Priest" },
  "Infernal Heart": { "luck": 200, "level": 20, "access": "Only open XX:15 – XX:45 each hour" },
  "Frostbite River": { "luck": 1000, "level": null, "access": null },
  "Frostbite Waterfall": { "luck": 1000, "level": null, "access": null },
  "Frozen Peak": { "luck": 1000, "level": null, "access": null },
  "Overgrown Grotto": {
    "luck": 2000,
    "level": null,
    "access": "Through the locked door in the Azuralite Oasis",
  },
  "Deeproot Spring": {
    "luck": 2000,
    "level": null,
    "access": "Enchanted Scissors from the Old Druid to cut the vines",
  },
  "Enchanted Ruins": {
    "luck": 2000,
    "level": null,
    "access": "Inside Deeproot Spring (needs the Enchanted Scissors)",
  },
  "Abyssal Depth": { "luck": 2000, "level": null, "access": "Up the path past the vines in Deeproot Spring" },
  "Rotwood Swamp": { "luck": 5000, "level": 30, "access": "Lifetouched Shovel to cut the entrance vines" },
  "Fungal Marsh": {
    "luck": 5000,
    "level": null,
    "access": "At least 1 Purifying Ring equipped (4 to buy its gear)",
  },
  "Timelocked Sanctuary": { "luck": 5000, "level": null, "access": "Only open XX:45 – XX:15 each hour" },
  "Meteor Falls": { "luck": 10000, "level": null, "access": null },
  "Starfall River": { "luck": 10000, "level": null, "access": null },
  "Astral Caverns": { "luck": 10000, "level": null, "access": null },
  "Sandstone Stream": { "luck": null, "level": null, "access": null },
  "Mystic Floodplains": { "luck": null, "level": null, "access": null },
  "Lifespring Oasis": { "luck": null, "level": null, "access": null },
  "Tomb Vein I": { "luck": null, "level": null, "access": "Sun Seal" },
  "Tomb Vein II": { "luck": null, "level": null, "access": "Sun Seal" },
  "Tomb Vein III": { "luck": null, "level": null, "access": "Sun Seal" },
  "The Void": { "luck": null, "level": null, "access": null },
  "Haunted Creek": { "luck": null, "level": null, "access": null },
  "North Pole": { "luck": null, "level": null, "access": null },
  "Seashell Beach": { "luck": null, "level": null, "access": null },
};
const SHOVELS = [
  { "n": "Rusty Shovel", "t": 1, "ev": false },
  { "n": "Iron Shovel", "t": 2, "ev": false },
  { "n": "Steel Shovel", "t": 2, "ev": false },
  { "n": "Silver Shovel", "t": 2, "ev": false },
  { "n": "Reinforced Shovel", "t": 3, "ev": false },
  { "n": "The Excavator", "t": 3, "ev": false },
  { "n": "Golden Shovel", "t": 3, "ev": false },
  { "n": "Meteoric Shovel", "t": 4, "ev": false },
  { "n": "Diamond Shovel", "t": 4, "ev": false },
  { "n": "Divine Shovel", "t": 5, "ev": false },
  { "n": "Obsidian Shovel", "t": 5, "ev": false },
  { "n": "Earthbreaker", "t": 5, "ev": false },
  { "n": "Dragonflame Shovel", "t": 6, "ev": false },
  { "n": "Fossilized Shovel", "t": 6, "ev": false },
  { "n": "Icebreaker", "t": 6, "ev": false },
  { "n": "Lifetouched Shovel", "t": 7, "ev": false },
  { "n": "Abyssal Shovel", "t": 8, "ev": false },
  { "n": "Venomspade Shovel", "t": 9, "ev": false },
  { "n": "Starcrusher", "t": 10, "ev": false },
  { "n": "Pharaoh's Shovel", "t": 11, "ev": false },
  { "n": "Galactic Shovel", "t": 6, "ev": true },
  { "n": "Pumpkin Shovel", "t": 8, "ev": true },
  { "n": "Candy Cane Shovel", "t": 9, "ev": true },
  { "n": "Cupid's Arrow", "t": 9, "ev": true },
];
const ORDER = ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
const escapeHtml = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const rarityColor = (r) => "var(--c-" + String(r).toLowerCase() + ")";
const baseLoc = (n) =>
  n.replace(/\s*\((inside|outside) Firefly Zones\)/, "").replace(/\s*\(when in the loot pool\)/, "");
const oneIn = (s) =>
  parseFloat(
    String(s)
      .split("=")[0]
      .replace(/1 in\s*/, "")
      .replace(/,/g, ""),
  ) || Infinity;
const LOCATION_BY_NAME = Object.fromEntries(LOCS.map((l) => [l.n.toLowerCase(), l]));
const minsAt = (name) =>
  MINERALS.filter((m) => m.ch.some((c) => baseLoc(c[0]) === name))
    .map((m) => ({
      m,
      odds: Math.min(...m.ch.filter((c) => baseLoc(c[0]) === name).map((c) => oneIn(c[2]))),
    }))
    .sort((a, b) => ORDER.indexOf(a.m.r) - ORDER.indexOf(b.m.r) || a.odds - b.odds);
let currentLocation = null;
try {
  currentLocation = localStorage.getItem("pl-loc");
} catch (e) {}
if (!currentLocation || !LOCATION_BY_NAME[currentLocation.toLowerCase()]) currentLocation = LOCS[0].n;

// side list + phone picker
const side = document.getElementById("side"),
  locationPicker = document.getElementById("mpick");
let sideHtml = "",
  optionsHtml = "",
  last = "";
LOCS.forEach((l) => {
  if (l.rg !== last) {
    sideHtml += `<div class="rg">${escapeHtml(l.rg)}</div>`;
    if (last) optionsHtml += "</optgroup>";
    optionsHtml += `<optgroup label="${escapeHtml(l.rg)}">`;
    last = l.rg;
  }
  sideHtml += `<button type="button" class="lk" data-location="${escapeHtml(l.n)}" data-go="${escapeHtml(l.n)}"><span>${escapeHtml(l.n)}</span><span class="tp" title="Toughness">${l.t === "None" ? "no req." : "T" + escapeHtml(l.t)}</span></button>`;
  optionsHtml += `<option value="${escapeHtml(l.n)}">${escapeHtml(l.n)}, ${l.t === "None" ? "no toughness needed" : "Toughness " + escapeHtml(l.t)}</option>`;
});
side.innerHTML = sideHtml;
locationPicker.innerHTML = optionsHtml + "</optgroup>";
side.addEventListener("click", (e) => {
  const b = e.target.closest("[data-go]");
  if (b && !(e.ctrlKey || e.metaKey)) {
    openLocation(b.dataset.go);
    const d = document.getElementById("detail");
    if (d && d.getBoundingClientRect().top < 0) d.scrollIntoView({ block: "start" });
  }
});
locationPicker.addEventListener("change", () => openLocation(locationPicker.value));

function reqHtml(l) {
  const r = ZONE_REQUIREMENTS[l.n] || {};
  const t = l.t === "None" ? null : parseFloat(l.t);
  const sh = t ? SHOVELS.find((s) => !s.ev && s.t >= t) : null;
  const cells = [
    `<div class="req"><span>Toughness</span><b>${t ? t : l.t === "None" ? "None" : "?"}</b><small>${sh ? "at least " + escapeHtml(sh.n) : t ? "" : l.t === "None" ? "any shovel works" : "not known yet"}</small></div>`,
    `<div class="req"><span>Recommended luck</span><b>${r.luck ? r.luck.toLocaleString("en-US") + "+" : "-"}</b><small>${r.luck ? "for the whole " + escapeHtml(l.rg) + " region" : "no recommendation listed"}</small></div>`,
    `<div class="req"><span>Level</span><b>${r.level ? r.level + "+" : "-"}</b><small>${r.level ? "to get in" : "no level gate listed"}</small></div>`,
  ];
  if (r.access)
    cells.push(`<div class="req wide"><span>To get in</span><b>${escapeHtml(r.access)}</b></div>`);
  return `<div class="reqs" aria-label="Requirements">${cells.join("")}</div>`;
}
function openLocation(name) {
  const l = LOCATION_BY_NAME[String(name).toLowerCase()];
  if (!l) return;
  currentLocation = l.n;
  try {
    localStorage.setItem("pl-loc", currentLocation);
  } catch (e) {}
  side
    .querySelectorAll(".lk")
    .forEach((b) => b.setAttribute("aria-current", String(b.dataset.go === currentLocation)));
  locationPicker.value = currentLocation;
  const ms = minsAt(l.n);
  const counts = ORDER.map((r) => [r, ms.filter((x) => x.m.r === r).length]).filter((x) => x[1]);
  document.getElementById("detail").innerHTML = `<section class="card">
    <div class="dh"><div><small>${escapeHtml(l.rg)}</small><h2>${escapeHtml(l.n)}</h2></div>
      <div class="tough" title="Shovel toughness needed to dig here"><b>${l.t === "None" ? "-" : escapeHtml(l.t)}</b><span>${l.t === "None" ? "No requirement" : "Toughness"}</span></div></div>
    ${l.d ? `<p class="desc">${escapeHtml(l.d)}</p>` : ""}
    ${reqHtml(l)}
    <dl class="facts">
      <dt>NPCs</dt><dd>${escapeHtml(l.npc)}</dd>
      <dt>Minerals</dt><dd>${ms.length} in total${counts.length ? ", " + counts.map(([r, n]) => `<span style="color:${rarityColor(r)};font-weight:600">${n} ${r}</span>`).join(", ") : ""}</dd>
    </dl></section>
  <section class="card"><div class="mh"><h3>Minerals found here</h3><span>Ctrl+click a mineral to open its page</span></div>
    ${ms.length ? `<div class="tiles">${ms.map(({ m }) => `<div class="tile" style="--rc:${rarityColor(m.r)}" data-mineral="${escapeHtml(m.n)}" title="${escapeHtml(m.n)}"><div class="ic">${m.ic ? `<img src="${m.ic}" alt="" width="36" height="36" loading="lazy">` : ""}</div><div class="t"><b>${escapeHtml(m.n)}</b><span>${escapeHtml(m.r)}</span></div></div>`).join("")}</div>` : '<p class="hint">No minerals are listed for this location.</p>'}</section>${chestHtml(l)}`;
}
// the treasure chests that take their minerals from this digsite
function chestHtml(l) {
  let C = [];
  try {
    C = (window.parent.PTDATA.chests || []).filter(
      (c) => c.dep === l.n || (c.dep === "Rubble Creek" && l.n === "Rubble Creek Sands"),
    );
  } catch (e) {}
  if (!C.length) return "";
  const items = [...new Set(C.flatMap((c) => c.r.map((x) => x[0])))].filter((n) => n !== "RandomOre");
  return `<section class="card"><div class="mh"><h3>${C.some((c) => c.chest === "Treasure") ? "Treasure chest" : "Tomb chests"}</h3></div><p class="desc">${C.some((c) => c.chest !== "Treasure") ? escapeHtml(C.map((c) => c.chest).join(", ")) + ": m" : "M"}inerals from here, plus ${escapeHtml(items.join(", "))}.</p><button type="button" class="chestgo" data-chest="${escapeHtml(l.n)}">See the chances</button></section>`;
}
document.getElementById("detail").addEventListener("click", (e) => {
  const b = e.target.closest("[data-chest]");
  if (b)
    try {
      window.parent.callTool("loot", "ptFind", "chest|" + b.dataset.chest);
    } catch (x) {}
});
window.openLocation = openLocation;
openLocation(currentLocation);

// ---- copy every location of a toughness ----
{
  const tv = (l) => (l.t === "None" ? 0 : parseFloat(l.t));
  const vals = [...new Set(LOCS.map(tv))].filter((v) => !isNaN(v)).sort((a, b) => a - b);
  const sel = document.getElementById("tSel"),
    below = document.getElementById("tBelow"),
    btn = document.getElementById("tCopy"),
    cnt = document.getElementById("tCnt");
  sel.innerHTML = vals.map((v) => `<option value="${v}">${v === 0 ? "None needed" : v}</option>`).join("");
  try {
    const s = JSON.parse(localStorage.getItem("pl-tcopy") || "{}");
    if (s.v != null && vals.includes(+s.v)) sel.value = s.v;
    below.checked = !!s.b;
  } catch (e) {}
  const pick = () => {
    const v = +sel.value;
    return LOCS.filter((l) => {
      const t = tv(l);
      return isNaN(t) ? false : below.checked ? t <= v : t === v;
    });
  };
  const upd = () => {
    const n = pick().length;
    cnt.textContent = `${n} location${n === 1 ? "" : "s"}`;
    try {
      localStorage.setItem("pl-tcopy", JSON.stringify({ v: sel.value, b: below.checked }));
    } catch (e) {}
  };
  sel.onchange = upd;
  below.onchange = upd;
  upd();
  btn.onclick = async () => {
    const v = +sel.value;
    const list = pick();
    const head =
      v === 0
        ? "Locations with no toughness requirement"
        : below.checked
          ? `Locations you can dig with toughness ${v}`
          : `Toughness ${v} locations`;
    const txt =
      `**${head}** (${list.length})\n` +
      list
        .map(
          (l) =>
            `• ${l.n}${l.rg && l.rg !== l.n ? ` (${l.rg})` : ""}${below.checked && tv(l) !== v ? `, toughness ${l.t === "None" ? "none" : l.t}` : ""}`,
        )
        .join("\n");
    let ok = await ptCopyText(txt);
    btn.textContent = ok ? "Copied!" : "Couldn't copy";
    btn.classList.toggle("ok", ok);
    setTimeout(() => {
      btn.textContent = "Copy list";
      btn.classList.remove("ok");
    }, 1500);
  };
}
