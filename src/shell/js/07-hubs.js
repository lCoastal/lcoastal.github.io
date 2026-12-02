// menu groups: [group id, title, colour, tabs?, [tool id, tab label, sub page, menu name, menu text]...]
// every tool is listed straight in the menu; groups with tabs show the same tools as a tab strip
// the site's pages: [page id, title, colour, tabs?, [tool id, tab label, sub page, menu name, menu text]..., what the page is for]
// every page is one job a player wants done; its tools show as a tab strip
const GROUPS = [
  ["g-gear", "My gear", "", false, [["calc", "My gear", "", "My gear", "Your pan, shovel, equipment, museum and boosts. Every page uses it"]],
    "Enter your gear once and every page uses it"],
  ["g-build", "Builds", "", true, [
      ["bestbuild", "Find a build", "", "Find a build", "Pick a goal, get the best build and what to get first"],
      ["moneymaker", "Make money", "", "Make money", "The build that makes the most money: farming and selling"],
      ["buildcmp", "Compare", "", "Compare builds", "Several builds side by side"],
      ["builds", "Saved builds", "", "Saved builds", "Write, keep and share full builds"],
      ["loadcompare", "Museum & equipment", "", "Compare museum & equipment", "Two museums or equipment sets side by side", 1],
      ["rpm", "Pan speed", "", "Pan speed", "Pans and minerals per minute from your stats", 1],
      ["pansize", "Minerals per pan", "", "Minerals per pan", "Fewest, average and most minerals per pan", 1],
    ], "The best build for a goal, money, or a side-by-side"],
  ["g-min", "Minerals", "", true, [
      ["odds", "Odds", "", "Mineral odds", "Your chance of each mineral per pan, and where to farm it"],
      ["weightrange", "Weight", "", "Weight range", "Lightest, typical and heaviest weight of a mineral"],
      ["mododds", "Modifiers", "", "Modifier odds", "Chance of each modifier, and how many pans it takes"],
      ["dredge", "Dredge Master", "", "Dredge Master", "Where to pan for his three requests"],
      ["bestcap", "Best luck cap", "", "Best luck cap", "Which luck cap finds a mineral most often", 1],
      ["sizefinder", "Size Boost for a weight", "", "Size Boost finder", "The Size Boost you need for a weight", 1],
    ], "Odds, weight and modifiers for any mineral"],
  ["g-museum", "Museum", "", true, [
      ["museumopt", "Improve mine", "", "Improve my museum", "Paste your museum, find better swaps"],
      ["museumfind", "Best museum", "", "Best museum", "Fills a whole museum for a goal"],
      ["planner", "Planner", "", "Museum planner", "Pick minerals, see the totals"],
      ["farmroute", "Farm route", "", "Museum farm route", "Which zones to farm, in order, to fill it"],
    ], "Fill and improve your museum"],
  ["g-craft", "Crafting", "", true, [
      ["checklist", "What to craft", "", "What to craft", "Every material for what you want to make"],
      ["craftquality", "5-star crafting", "", "5-star crafting", "Your star rating from your ores"],
      ["reforge", "Reforge", "", "Reforge odds", "Chance and cost of a good reroll"],
      ["eqload", "Equipment", "", "Equipment loadouts", "Your rings, necklace and charm with totals"],
      ["sluiceplan", "Sluice upgrades", "", "Sluice upgrades", "Spend upgrade points, see stats and cost"],
      ["eqcompare", "Compare equipment", "", "Compare equipment", "Rings, necklaces and charms side by side", 1],
    ], "Craft, reforge and plan upgrades"],
  ["g-db", "Database", "", true, [
      ["minerals", "Minerals"],
      ["equipment", "Equipment"],
      ["pans", "Pans"],
      ["shovels", "Shovels"],
      ["sluices", "Sluices"],
      ["mutations", "Mutations", "mut", "Equipment mutations", "Every equipment mutation and its multiplier"],
      ["mutations", "Pan enchants", "pan", "Pan enchants", "Every pan enchant and what it does"],
      ["mutations", "Shovel enchants", "sh", "Shovel enchants", "Every shovel enchant and what it does"],
      ["items", "Potions", "pot", "Potions", "Every potion, its effect and where to get it"],
      ["items", "Totems", "tot", "Totems", "Every totem, its effect and where to get it"],
      ["items", "Trinkets", "trn", "Trinkets", "Every trinket and what it does"],
      ["runes", "Runes"],
      ["minmuts", "Modifiers", "", "Modifiers", "Sell value, chance and museum boost of each"],
      ["boosts", "Museum boosts", "", "Museum boosts", "Every mineral's boost and the weight for max boost"],
      ["locations", "Locations"],
      ["npcs", "NPCs"],
      ["quests", "Quests"],
      ["events", "Events"],
      ["codes", "Codes"],
      ["tierlist", "Tier list", "", "Tier list", "Rank minerals, equipment or runes"],
    ], "Look up any mineral, item, place or code"],
  ["g-how", "How it works", "", true, [
      ["mechanics", "How it works"],
      ["formulas", "Formulas"],
      ["testlog", "Test log", "", "Test log", "What we tested and found", 1],
      ["testdata", "Check your data", "", "Check your data", "Check a log of your own finds", 1],
    ], "The maths behind the toolkit"],
  ["g-more", "More", "", false, [["start", "Home", "", "Home", "Quick asks and every page"], ["settings", "Settings"]]],
];
window.ptGroups = GROUPS;
// groups with tabs, in the shape the tab strip uses: [id, title, text, [[tool, tab label, sub]...]]
const HUBS = GROUPS.filter((g) => g[3]).map((g) => [g[0], g[1], "", g[4].map((x) => [x[0], x[1], x[2], x[5] ? 1 : 0])]);
// Advanced-only tabs (the 6th item is 1) show once Advanced is on
const ptAdvOn = () => !!(typeof SET !== "undefined" && SET.adv);
const hubOf = (id) => HUBS.find((h) => h[3].some((t) => t[0] === id));
// what the menu, the top bar and search call each entry
const entryName = (x) => x[3] || (LIST.find((t) => t.id === x[0]) || {}).name || x[1];
const entryDesc = (x) => x[4] || (LIST.find((t) => t.id === x[0]) || {}).desc || "";
