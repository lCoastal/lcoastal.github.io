// menu groups: [group id, title, colour, tabs?, [tool id, tab label, sub page, menu name, menu text]...]
// a whole tool's name and text come from LIST (04-tool-list.js); only entries that open one part of a tool
// (a sub page) carry their own menu name and text here.
// every tool is listed straight in the menu under its group; only the Database keeps a tab strip
const GROUPS = [
  [
    "g-setup",
    "My setup",
    "#14b8a6",
    false,
    [
      ["calc", "My setup"],
      ["calc", "What I have", "inv", "What I have", "Mark what you own: pans, blueprints, runes, museum"],
    ],
    "Enter your gear once and every page uses it",
  ],
  [
    "g-build",
    "My build",
    "#14b8a6",
    true,
    [
      ["bestbuild", "Build advisor"],
      ["moneymaker", "Money maker"],
      ["buildcmp", "Compare builds for a mineral"],
      ["loadcompare", "Compare museums & loadouts"],
      ["builds", "Build sheets"],
    ],
    "Find a better build or compare builds",
  ],
  [
    "g-farm",
    "Where to farm",
    "#f59e0b",
    true,
    [
      ["odds", "Luck odds"],
      ["bestcap", "Best luck cap"],
      ["mododds", "Modifier odds"],
      ["rpm", "Pan speed"],
      ["pansize", "Minerals per pan"],
      ["dredge", "Dredge Master"],
      ["dredgebuilds", "Dredge builds"],
    ],
    "What to farm, where, and how often you'll get it",
  ],
  [
    "g-museum",
    "Museum",
    "#a78bfa",
    true,
    [
      ["museumopt", "Improve"],
      ["museumfind", "Best museum"],
      ["planner", "Planner"],
      ["farmroute", "Farm route"],
      ["boosts", "Museum boosts"],
      ["museumcheck", "Piece check"],
      ["museumguess", "Guesser"],
    ],
    "Fill and improve your museum",
  ],
  [
    "g-weight",
    "Weight",
    "#f97316",
    true,
    [
      ["weightrange", "Weight range"],
      ["sizefinder", "Size Boost finder"],
      ["museumsize", "Museum size chance"],
    ],
    "How heavy a mineral can get",
  ],
  [
    "g-craft",
    "Gear & crafting",
    "#fb923c",
    true,
    [
      ["equipment", "Equipment"],
      ["checklist", "Crafting checklist"],
      ["craftquality", "5-star crafting"],
      ["reforge", "Reforge"],
      ["eqcompare", "Compare equipment"],
      ["eqload", "Loadouts"],
      ["sluiceplan", "Sluice upgrades"],
    ],
    "Craft, reforge and plan upgrades",
  ],
  [
    "g-db",
    "Database",
    "#60a5fa",
    true,
    [
      ["minerals", "Minerals"],
      ["gear", "Pans", "pans", "Pans", "Luck, capacity, shake stats and passives"],
      ["gear", "Shovels", "shovels", "Shovels", "Dig Strength, Dig Speed and Toughness"],
      ["gear", "Sluices", "sluices", "Sluices", "Stats plus every Mad Scientist upgrade"],
      ["mutations", "Mutations", "mut", "Equipment mutations", "Every equipment mutation and its multiplier"],
      ["mutations", "Pan enchants", "pan", "Pan enchants", "Every pan enchant and what it does"],
      ["mutations", "Shovel enchants", "sh", "Shovel enchants", "Every shovel enchant and what it does"],
      ["items", "Potions", "pot", "Potions", "Every potion, its effect and where to get it"],
      ["items", "Totems", "tot", "Totems", "Every totem, its effect and where to get it"],
      ["items", "Trinkets", "trn", "Trinkets", "Every trinket and what it does"],
      ["catalysts", "Catalysts"],
      ["runes", "Runes"],
      ["minmuts", "Modifiers"],
      ["locations", "Locations"],
      [
        "loot",
        "Treasure chests",
        "chest",
        "Treasure chests",
        "What every chest can give and how likely it is",
      ],
      ["loot", "Excavations", "exc", "Excavations", "Cost, time and rewards of every excavation"],
      ["npcs", "NPCs"],
      ["quests", "Quests"],
      ["events", "Events"],
      ["codes", "Codes"],
      ["tierlist", "Tier list"],
    ],
    "Look up any mineral, item, place or code",
  ],
  [
    "g-research",
    "How it works",
    "#f472b6",
    true,
    [
      ["mechanics", "How it works"],
      ["formulas", "Formulas"],
      ["testlog", "Test log"],
      ["testdata", "Check your data"],
    ],
    "The maths behind the toolkit",
  ],
  ["g-more", "More", "#94a3b8", false, [["settings", "Settings"]]],
];
window.ptGroups = GROUPS;
// groups with tabs, in the shape the tab strip uses: [id, title, text, [[tool, tab label, sub]...]]
const HUBS = GROUPS.filter((g) => g[3]).map((g) => [g[0], g[1], "", g[4].map((x) => [x[0], x[1], x[2]])]);
const hubOf = (id) => HUBS.find((h) => h[3].some((t) => t[0] === id));
// what the menu, the top bar and search call each entry
const entryName = (x) => x[3] || (LIST.find((t) => t.id === x[0]) || {}).name || x[1];
const entryDesc = (x) => x[4] || (LIST.find((t) => t.id === x[0]) || {}).desc || "";
// pages that moved: old links (#pans), pins and recent tools still find them
const PT_MOVED = { start: "bestbuild", pans: "gear:pans", shovels: "gear:shovels", sluices: "gear:sluices" };
// a menu entry's text by its key ("tool" or "tool:sub"), for tool pages such as Home
window.ptEntryTitle = (k) => {
  const [t, s] = k.split(":");
  for (const g of GROUPS)
    for (const x of g[4]) if (x[0] === t && (x[2] || "") === (s || "")) return entryName(x);
  return "";
};
window.ptEntryDesc = (k) => {
  const [t, s] = k.split(":");
  const x = GROUPS.flatMap((g) => g[4]).find((e) => e[0] === t && (e[2] || "") === (s || ""));
  return x ? entryDesc(x) : "";
};
