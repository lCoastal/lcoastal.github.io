// search across everything
const searchInput = document.getElementById("sIn"),
  searchResults = document.getElementById("sRes"),
  searchBox = document.getElementById("srch");
const gameData = window.PTDATA;
const searchIndex = [];
const normalizeSearch = (t) =>
  String(t || "")
    .toLowerCase()
    .replace(/[’‘`]/g, "'");
const addEntry = (name, type, sub, img, act, kw) =>
  searchIndex.push({
    name,
    lc: normalizeSearch(name),
    type,
    sub,
    img,
    act,
    kw: kw ? normalizeSearch(name + " " + sub + " " + kw).split(/[^a-z0-9%']+/) : null,
  });
// words people use for what they want to do, so a goal finds the right tool
const KEYWORDS = {
  bestbuild:
    "best build for my area each area zone progression starter early game mid game unlocked modifier build hunt farming voidtorn perfect mutated cosmic lunar iridescent beginner new player newbie noob starting out last zone build advisor best build goal stat priority weights custom one tap money size items loadout setup what to wear exotic mythic farm money rare finds per minute item farming items farm most minerals per minute lots of minerals autopan excavating meteor shards farm shards shard farming shard find frostbound band only cosmic ban lunar never use modifier skip things skip item skip mineral exclude leave out can't get don't have treasured museum chests luck cap 25k 50k 100k exotics farming exotic pharaoh's tomb veins",
  calc: "stats stat panel total my stats luck capacity strength speed calculate what to upgrade next suggestions improve",
  moneymaker: "money maker make money best money build farming selling sell boost cash rich",
  rpm: "rolls per minute pans per minute digs shakes speed how fast time",
  builds: "build guide sheet write share image",
  buildcmp: "compare builds which build better versus vs",
  odds: "chance chances odds drop rate how many pans find get mineral luck",
  bestcap: "luck cap best luck too much luck zone where to pan",
  mododds: "modifier chance odds lunar night mutation shiny glowing how many",
  minmuts: "modifier value worth sell price museum boost mineral mutation",
  weightrange: "weight heavy kg biggest smallest max weight size",
  sizefinder: "size boost need weight kg target heavy",
  museumsize:
    "museum size chance percent finds size boost weight max boost solar magnifier solar flare volcanic eruption",
  pansize: "pan size how many minerals per pan capacity fit",
  planner: "museum plan slots totals boosts",
  boosts: "museum boost each mineral max weight value",
  museumcheck:
    "museum piece check display boost weight kg percent of max modifier mutation cosmic perfect treasured my mineral",
  museumguess: "museum guesser guess which minerals someone else's museum from stats boosts reverse work out",
  museumfind: "best museum fill goal optimise optimize",
  museumopt: "improve museum better upgrade",
  farmroute: "farm route where to farm zones museum order",
  checklist: "what to craft crafting list materials recipe ingredients what to farm need",
  craftquality: "5 star five star quality ores craft weight stars",
  reforge: "reforge reroll roll max perfect stats stars cost money budget god roll",
  equipment: "rings necklace charm equipment stats recipe",
  eqcompare: "compare rings necklaces charms which better",
  eqload: "loadout equipment rings slots totals",
  "gear:pans": "pan pans stats luck capacity passive",
  "gear:shovels": "shovel shovels dig strength dig speed toughness",
  "gear:sluices": "sluice sluices stats upgrades",
  sluiceplan: "sluice upgrade points cost mad scientist",
  mutations: "mutation enchant gear pan shovel",
  runes: "rune runes loadout level levels slots",
  items: "potion totem trinket effect duration buff",
  minerals: "mineral value price drop rate recipe",
  locations: "location zone area toughness where",
  loot: "chest chests treasure excavation excavations loot drop rewards pool",
  "loot:chest":
    "chest chests treasure tomb sarcophagus cache royal gilded bronze loot drop rewards chance pool",
  "loot:exc":
    "excavation excavations dig site geode loot drop rewards chance cost time archaeologist xp exp experience level levels leveling levelling",
  quests: "quest quests tracker steps xp exp experience level levels leveling levelling level up rewards",
  dredge: "dredge master requests where to pan luck cap",
  npcs: "npc who where quests",
  events: "event clock timer next meteor shower timed area",
  codes: "codes free redeem meteor shards money luck",
  catalysts: "catalyst catalysts mutation forge reroll material limited event halloween christmas",
  mechanics: "how it works explain mechanics luck capacity modifiers weight",
  formulas:
    "formula formulas math equation digs shakes weight museum size reforge cost star quality chest chance",
  testlog: "tests evidence data proof",
  testdata: "check my data test verify",
  "items:pot": "potion potions buff effect duration",
  "items:tot": "totem totems buff",
  "items:trn": "trinket trinkets",
  "mutations:mut": "gear mutation equipment mutation multiplier",
  "mutations:pan": "pan enchant enchants",
  "mutations:sh": "shovel enchant enchants",
  tierlist: "tier list rank ranking",
  settings: "settings theme dark light colour color stats reset",
};

gameData.mins.forEach((m) => addEntry(m.n, "Mineral", m.r, m.ic, () => ptOpen("mineral", m.n)));
gameData.equip.forEach((x) =>
  addEntry(x.n, "Equipment", x.r + " " + x.slot, gameData.eimg[x.img], () =>
    callTool("equipment", "ptOpenItem", x.n),
  ),
);
[
  ["pans", "Pan"],
  ["shovels", "Shovel"],
  ["sluices", "Sluice"],
].forEach(([k, t]) =>
  gameData.gear[k].forEach((x) =>
    addEntry(x.name, t, x.location, gameData.gear.img[x.image], () =>
      callTool("gear", "ptOpenGear", k, x.name),
    ),
  ),
);
gameData.locs.forEach((l) =>
  addEntry(l.n, "Location", l.rg + (l.t !== "None" ? ", toughness " + l.t : ""), "", () =>
    ptOpen("location", l.n),
  ),
);
((gameData.codes["Active Codes"] || {}).rows || []).forEach((r) =>
  addEntry(r[0], "Code", "active code", "", () => show("codes")),
);
((gameData.ench || {}).pan || []).forEach((e) =>
  addEntry(e.n + " (pan enchant)", "Enchant", "Pan enchant", "", () =>
    callTool("mutations", "ptOpenTab", "pan"),
  ),
);
((gameData.ench || {}).shovel || []).forEach((e) =>
  addEntry(e.n + " (shovel enchant)", "Enchant", "Shovel enchant", "", () =>
    callTool("mutations", "ptOpenTab", "sh"),
  ),
);
addEntry(
  "Catalysts for each equipment",
  "Catalyst",
  "The full list: which mineral each ring, necklace and charm needs to roll a mutation",
  "",
  () => show("catalysts"),
  "mutation forge material reroll list what which",
);
addEntry(
  "Catalyst calculator",
  "Catalyst",
  "How many catalysts to use per roll for the mutation you want",
  "",
  () => callTool("mutations", "ptCatPlan"),
  "mutation forge reroll best optimal split prismatic granite overclocked how many",
);
((gameData.ench || {}).muts || []).forEach((m) => {
  if (m.cat)
    addEntry(m.cat, "Catalyst", "Gives equipment the " + m.n + " mutation", ptIcon("Relic", m.cat), () =>
      callTool("mutations", "ptOpenTab", "mut"),
    );
});
((gameData.ench || {}).muts || []).forEach((m) =>
  addEntry(m.n + " (mutation)", "Mutation", "Equipment mutation ×" + m.x, "", () =>
    callTool("mutations", "ptOpenTab", "mut"),
  ),
);
[
  "Perfect",
  "Treasured",
  "Entombed",
  "Lunar",
  "Voidtorn",
  "Mutated",
  "Cosmic",
  "Electrified",
  "Iridescent",
  "Irradiated",
  "Crystalline",
  "Scorching",
  "Glowing",
  "Pure",
  "Shiny",
  "Purified",
  "Charming",
  "Rosy",
  "Ghostly",
  "Spooky",
  "Jolly",
  "Hearthflame",
  "Summer",
  "Tidal",
].forEach((n) =>
  addEntry(n + " (mineral mutation)", "Mutation", "Mineral mutation", "", () =>
    callTool("minmuts", "ptFind", n),
  ),
);
const extraData = gameData.x2 || {};
(extraData.quests || []).forEach((q) =>
  addEntry(q.n, "Quest", (q.npc ? q.npc + ", " : "") + q.loc, "", () =>
    callTool("quests", "ptOpenItem", q.n),
  ),
);
{
  const seen = new Set();
  (extraData.npcs || []).forEach((n) => {
    if (seen.has(n.n)) return;
    seen.add(n.n);
    addEntry(n.n, "NPC", n.reg, "", () => callTool("npcs", "ptOpenItem", n.n));
  });
}
(extraData.potions || []).forEach((p) =>
  addEntry(p.n, "Potion", p.fx, ptIcon("Consumable", p.n), () => callTool("items", "ptOpenTab", "pot")),
);
(extraData.totems || []).forEach((t) =>
  addEntry(t.n, "Totem", t.d, ptIcon("Consumable", t.n), () => callTool("items", "ptOpenTab", "tot")),
);
(extraData.trinkets || []).forEach((t) =>
  addEntry(t.n, "Trinket", t.fx, "", () => callTool("items", "ptOpenTab", "trn")),
);
(extraData.runes || []).forEach((r) =>
  addEntry(r.n + " rune", "Rune", r.d, r.ic || "", () => callTool("runes", "ptOpenItem", r.n)),
);
(extraData.events || []).forEach((e) => {
  addEntry(e.n, "Event", e.cat || "Event", "", () => show("events"));
  (e.relic || []).forEach((r) =>
    addEntry(r, "Relic", "Starts " + e.n, ptIcon("Relic", r), () => show("events")),
  );
});
(extraData.relics || []).forEach((r) =>
  addEntry(r.n, "Relic", r.d, ptIcon("Relic", r.n), () => show("events")),
);
((gameData.excav || {}).list || []).forEach((x) =>
  addEntry(x.n, "Excavation", "Site " + x.site + ", takes " + x.secs / 3600 + " hours", "", () =>
    callTool("loot", "ptFind", "exc|" + x.n),
  ),
);
// a tool split into pages (Treasure chests and Excavations, Potions and Totems…) is found by its pages, not by its combined name
const SPLIT_TOOLS = new Set(GROUPS.flatMap((g) => g[4].filter((x) => x[2]).map((x) => x[0])));
LIST.filter((t) => !SPLIT_TOOLS.has(t.id)).forEach((t) =>
  addEntry(t.name, "Tool", t.desc, "", () => show(t.id), KEYWORDS[t.id] || " "),
);
// pictures for some pages
const PAGE_IMG = {
  "loot:chest": ptIcon("Relic", "Treasure Chest"),
  "items:pot": ptIcon("Consumable", "Basic Luck Potion"),
};
GROUPS.forEach((g) =>
  g[4]
    .filter((x) => x[2])
    .forEach((x) =>
      addEntry(
        entryName(x),
        "Tool",
        entryDesc(x),
        PAGE_IMG[x[0] + ":" + x[2]] || "",
        () => openHubTab(x[0], x[2]),
        KEYWORDS[x[0] + ":" + x[2]] || KEYWORDS[x[0]] || " ",
      ),
    ),
);
// the Database page lists and filters these too
window.ptIndex = searchIndex;
window.ptSearchNorm = normalizeSearch;
const escapeHtml = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
let hits = [],
  selected = 0;
// a tool matches a goal when every word typed starts one of its words ("reroll odds", "how many pans")
const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "to",
  "i",
  "my",
  "of",
  "for",
  "in",
  "do",
  "is",
  "can",
  "what",
  "it",
]);
function goalHit(x, q) {
  if (!x.kw) return false;
  const ws = q.split(/[^a-z0-9%']+/).filter((w) => w && !STOP_WORDS.has(w));
  return ws.length > 0 && ws.every((w) => x.kw.some((k) => k.startsWith(w)));
}
// how many letters apart two words are (a swapped pair counts as one), up to max
function typoDist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}
const sWords = (t) => t.split(/[^a-z0-9%']+/).filter(Boolean);
// nothing matched as typed: names where every word is at most a letter or two off ("dimond", "ametyst")
function closeHits(q) {
  const ws = topicWords(q);
  if (!ws.length) return [];
  return searchIndex
    .map((x) => {
      const nw = sWords(x.lc);
      let s = 0;
      for (const w of ws) {
        const max = w.length < 4 ? 0 : w.length < 8 ? 1 : 2;
        const best = Math.min(
          ...nw.map((k) => (k.startsWith(w) ? 0 : typoDist(w, k, max) + (k[0] === w[0] ? 0 : 0.5))),
          9,
        );
        if (best > max + 0.5) return null;
        s += best;
      }
      return { x, s: s + nw.length / 10 };
    })
    .filter(Boolean)
    .sort((a, b) => a.s - b.s || a.x.name.localeCompare(b.x.name))
    .slice(0, 12);
}
// words that say how you ask, not what you want
const FILLER_WORDS = new Set(
  "a an the to i me my you your we of for in on at with from by and or do does did is are be am can could should would will how what when where which who why it its this that there get getting got find need want use have make making made best good better great more most much many lot lots fast faster fastest easy easiest quick quickest way ways thing things please help show tell about really just some any unlock reach go".split(
    " ",
  ),
);
const topicWords = (q) => {
  const ws = sWords(q).map((w) => w.replace(/'s$/, ""));
  const t = ws.filter((w) => !FILLER_WORDS.has(w));
  return t.length ? t : ws;
};
// a question: look for what it's about. Things that have every word come first, then the ones with the most of them
function askHits(q) {
  const ws = topicWords(q);
  if (ws.join(" ") === q || (ws.length === 1 && ws[0].length < 2)) return [];
  const R = searchIndex
    .map((x) => {
      const nw = sWords(x.lc),
        sw = sWords(normalizeSearch(x.sub));
      let miss = 0,
        s = 0;
      ws.forEach((w) => {
        const one = w.length > 3 ? w.replace(/s$/, "") : w; // "rings" also means "ring"
        const hit = (l) => l.some((k) => k === w || k === one || k.startsWith(one));
        if (hit(nw)) s += nw.includes(w) || nw.includes(one) ? 0 : 0.5;
        else if (hit(x.kw || [])) s += 1;
        else if (hit(sw)) s += 1.5;
        else miss++;
      });
      // no exact answer: a tool named after part of it goes first ("best build for crystal caverns")
      const named = x.type === "Tool" && miss > 0 && ws.some((w) => nw.includes(w));
      return {
        x,
        miss: named ? miss - 1 : miss,
        s: s + (x.type === "Tool" ? -0.8 : 0) + nw.length / 20,
        all: miss,
      };
    })
    .filter((h) => h.all < ws.length);
  const least = Math.min(...R.map((h) => h.miss));
  return R.filter((h) => h.miss <= Math.max(least, Math.min(...R.map((g) => g.all))))
    .sort((a, b) => a.miss - b.miss || a.s - b.s || a.x.name.localeCompare(b.x.name))
    .slice(0, 24);
}
function search() {
  const q = normalizeSearch(searchInput.value.trim());
  if (!q) {
    searchResults.hidden = true;
    searchInput.setAttribute("aria-expanded", "false");
    return;
  }
  hits = searchIndex
    .map((x) => ({
      x,
      s:
        x.lc === q
          ? 0
          : x.lc.startsWith(q)
            ? 1
            : x.lc.split(/\s+/).some((w) => w.startsWith(q))
              ? 2
              : q.length > 2 && x.lc.includes(q)
                ? 3
                : q.length > 2 && (x.sub || "").toLowerCase().includes(q)
                  ? 4
                  : goalHit(x, q)
                    ? 4
                    : 9,
    }))
    .filter((h) => h.s < 9)
    .sort(
      (a, b) =>
        a.s - b.s ||
        (window.ptStore.get(b.x.name).fav ? 1 : 0) - (window.ptStore.get(a.x.name).fav ? 1 : 0) ||
        a.x.name.localeCompare(b.x.name),
    )
    .slice(0, 30);
  let guess = "";
  // a question that only matched a tool's keywords also gets what it's about, first ("best pan")
  if (hits.every((h) => h.s === 4 && h.x.kw)) {
    const ask = askHits(q),
      seen = new Set(ask.map((h) => h.x));
    hits = ask.concat(hits.filter((h) => !seen.has(h.x)));
  }
  if (!hits.length && (hits = closeHits(q)).length) guess = "Nothing spelled like that. Closest:";
  // still nothing: say what to try, with a few pages to start from (Enter doesn't open one by accident)
  const lost = !hits.length;
  if (lost) {
    guess = `Nothing found for “${escapeHtml(searchInput.value.trim())}”. Try one word, like a mineral, an item or a place. Or open one of these:`;
    hits = ["bestbuild", "minerals", "equipment", "locations", "mechanics"]
      .map((id) => ({
        x: searchIndex.find(
          (x) => x.type === "Tool" && x.name === (LIST.find((t) => t.id === id) || {}).name,
        ),
      }))
      .filter((h) => h.x);
  }
  // group by type, groups ordered by their best match
  const order = [];
  hits.forEach((h) => {
    if (!order.includes(h.x.type)) order.push(h.x.type);
  });
  hits = order.flatMap((t) => hits.filter((h) => h.x.type === t)).map((h) => h.x);
  selected = lost ? -1 : 0;
  let html = guess ? `<div class="guess" role="presentation">${guess}</div>` : "",
    last = "";
  hits.forEach((x, i) => {
    if (x.type !== last) {
      html += `<div class="grp" role="presentation">${x.type === "Equipment" ? "Equipment" : x.type + "s"}</div>`;
      last = x.type;
    }
    html += `<button type="button" role="option" id="sr${i}" data-i="${i}" aria-selected="${i === selected}"><span class="ri">${x.img ? `<img src="${x.img}" alt="">` : ""}</span><span class="rt"><b>${escapeHtml(x.name)}</b><span>${escapeHtml(x.sub || "")}</span></span>${window.ptStore.get(x.name).fav ? '<span class="st" aria-label="favourite">★</span>' : ""}</button>`;
  });
  // keep groups in first-seen order but list order must match index order for arrow keys
  searchResults.innerHTML = html;
  searchResults.hidden = false;
  searchInput.setAttribute("aria-expanded", "true");
  mark();
}
function mark() {
  searchResults
    .querySelectorAll("[data-i]")
    .forEach((b) => b.setAttribute("aria-selected", String(+b.dataset.i === selected)));
  const b = searchResults.querySelector(`[data-i="${selected}"]`);
  if (b) {
    b.scrollIntoView({ block: "nearest" });
    searchInput.setAttribute("aria-activedescendant", b.id);
  } else searchInput.removeAttribute("aria-activedescendant");
}
function pick(i) {
  const x = hits[i];
  if (!x) return;
  searchResults.hidden = true;
  searchInput.value = "";
  searchInput.setAttribute("aria-expanded", "false");
  searchBox.classList.remove("open");
  x.act();
}
searchInput.addEventListener("input", search);
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") {
    e.preventDefault();
    selected = Math.min(hits.length - 1, selected + 1);
    mark();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    selected = Math.max(0, selected - 1);
    mark();
  } else if (e.key === "Enter") {
    e.preventDefault();
    pick(selected);
  } else if (e.key === "Escape") {
    searchInput.value = "";
    searchResults.hidden = true;
    searchBox.classList.remove("open");
  }
});
searchResults.addEventListener("mousedown", (e) => e.preventDefault());
searchResults.addEventListener("click", (e) => {
  const b = e.target.closest("[data-i]");
  if (b) pick(+b.dataset.i);
});
searchInput.addEventListener("blur", () =>
  setTimeout(() => {
    searchResults.hidden = true;
    searchBox.classList.remove("open");
  }, 120),
);
document.getElementById("sBtn").onclick = () => {
  searchBox.classList.add("open");
  searchInput.focus();
};
