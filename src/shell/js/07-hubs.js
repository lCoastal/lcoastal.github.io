// menu groups: [group id, title, colour, tabs?, [tool id, tab label, sub page, menu name, menu text]...]
// every tool is listed straight in the menu; groups with tabs show the same tools as a tab strip
// the site's pages: [page id, title, colour, tabs?, [tool id, tab label, sub page, menu name, menu text]..., what the page is for]
// every page is one job a player wants done; its tools show as a tab strip
const GROUPS = [
  ["g-setup", "My setup", "#14b8a6", false, [["calc", "My setup", "", "My setup", "Your gear, equipment, museum and boosts. Every page uses it"]],
    "Enter your gear once and every page uses it"],
  ["g-build", "My build", "#14b8a6", true, [
      ["bestbuild", "Best build", "", "Best build for a goal", "Pick a mineral or goal, get a whole build"],
      ["buildmaker", "From priorities", "", "Build from priorities", "Say how much each stat matters, get a build"],
      ["buildcmp", "Compare builds", "", "Compare builds", "Several builds side by side for one mineral"],
      ["loadcompare", "Compare museum & equipment", "", "Compare museum & equipment", "Two museums or equipment sets side by side"],
      ["builds", "Build sheets", "", "Build sheets", "Write and share full builds"],
    ], "Find a better build or compare builds"],
  ["g-farm", "Where to farm", "#f59e0b", true, [
      ["odds", "Luck odds", "", "Luck odds", "Your chance of each mineral per pan"],
      ["bestcap", "Best luck cap", "", "Best luck cap", "Which luck cap finds a mineral most often"],
      ["mododds", "Modifiers", "", "Modifier odds", "Chance of each modifier, and how many pans it takes"],
      ["rpm", "Pan speed", "", "Pan speed", "Minerals and rolls per minute from your stats"],
      ["pansize", "Minerals per pan", "", "Minerals per pan", "Fewest, average and most minerals per pan"],
      ["dredge", "Dredge Master", "", "Dredge Master", "Where to pan for his three requests"],
    ], "What to farm, where, and how often you'll get it"],
  ["g-museum", "Museum", "#a78bfa", true, [
      ["museumopt", "Improve", "", "Improve my museum", "Paste your museum, find better swaps"],
      ["museumfind", "Best museum", "", "Best museum", "Fills a whole museum for a goal"],
      ["planner", "Planner", "", "Museum planner", "Pick minerals, see the totals"],
      ["farmroute", "Farm route", "", "Museum farm route", "Which zones to farm, in order, to fill it"],
    ], "Fill and improve your museum"],
  ["g-weight", "Weight", "#f97316", true, [
      ["weightrange", "How heavy", "", "How heavy can it get", "Lightest, typical and heaviest weight of a mineral"],
      ["sizefinder", "Size Boost needed", "", "Size Boost needed", "The Size Boost you need for a weight"],
    ], "How heavy a mineral can get"],
  ["g-craft", "Gear & crafting", "#fb923c", true, [
      ["checklist", "What to craft", "", "What to craft", "Every material for what you want to make"],
      ["craftquality", "5-star crafting", "", "5-star crafting", "Your star rating from your ores"],
      ["reforge", "Reforge", "", "Reforge odds", "Chance and cost of a good reroll"],
      ["eqcompare", "Compare equipment", "", "Compare equipment", "Rings, necklaces and charms side by side"],
      ["eqload", "Loadouts", "", "Equipment loadouts", "Your rings, necklace and charm with totals"],
      ["sluiceplan", "Sluice upgrades", "", "Sluice upgrades", "Spend upgrade points, see stats and cost"],
    ], "Craft, reforge and plan upgrades"],
  ["g-db", "Database", "#60a5fa", false, [["database", "Database", "", "Database", "Look up any mineral, item, place or code"]],
    "Look up any mineral, item, place or code"],
  ["g-dbmin", "Minerals", "#60a5fa", true, [
      ["minerals", "Minerals"],
      ["minmuts", "Modifiers", "", "Modifiers", "Sell value, chance and museum boost of each"],
      ["boosts", "Museum boosts", "", "Museum boosts", "Every mineral's boost and the weight for max boost"],
    ]],
  ["g-dbgear", "Gear", "#60a5fa", true, [
      ["pans", "Pans"],
      ["shovels", "Shovels"],
      ["sluices", "Sluices"],
      ["equipment", "Equipment"],
      ["runes", "Runes"],
    ]],
  ["g-dbboost", "Enchants & boosts", "#60a5fa", true, [
      ["mutations", "Mutations", "mut", "Equipment mutations", "Every equipment mutation and its multiplier"],
      ["mutations", "Pan enchants", "pan", "Pan enchants", "Every pan enchant and what it does"],
      ["mutations", "Shovel enchants", "sh", "Shovel enchants", "Every shovel enchant and what it does"],
      ["items", "Potions", "pot", "Potions", "Every potion, its effect and where to get it"],
      ["items", "Totems", "tot", "Totems", "Every totem, its effect and where to get it"],
      ["items", "Trinkets", "trn", "Trinkets", "Every trinket and what it does"],
    ]],
  ["g-dbworld", "World", "#60a5fa", true, [
      ["locations", "Locations"],
      ["npcs", "NPCs"],
      ["quests", "Quests"],
      ["events", "Events"],
      ["codes", "Codes"],
      ["tierlist", "Tier list", "", "Tier list", "Rank minerals, equipment or runes"],
    ]],
  ["g-research", "How it works", "#f472b6", true, [
      ["mechanics", "How it works"],
      ["formulas", "Formulas"],
      ["testlog", "Test log"],
      ["testdata", "Check your data"],
    ], "The maths behind the toolkit"],
  ["g-more", "More", "#94a3b8", false, [["start", "Start", "", "Start", "Every page and what it's for"], ["settings", "Settings"]]],
];
window.ptGroups = GROUPS;
// the Database page lists these three; their tools open with a "Database" tab first
const DB_GROUPS = ["g-dbmin", "g-dbgear", "g-dbboost", "g-dbworld"];
// groups with tabs, in the shape the tab strip uses: [id, title, text, [[tool, tab label, sub]...]]
const HUBS = GROUPS.filter((g) => g[3]).map((g) => [g[0], g[1], "", (DB_GROUPS.includes(g[0]) ? [["database", "‹ Database"]] : []).concat(g[4].map((x) => [x[0], x[1], x[2]]))]);
const hubOf = (id) => HUBS.find((h) => h[3].some((t) => t[0] === id && id !== "database"));
// what the menu, the top bar and search call each entry
const entryName = (x) => x[3] || (LIST.find((t) => t.id === x[0]) || {}).name || x[1];
const entryDesc = (x) => x[4] || (LIST.find((t) => t.id === x[0]) || {}).desc || "";
