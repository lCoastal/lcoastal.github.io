// the shared game data (src/data/)
const gameData = (() => {
  try {
    return window.parent.PTDATA || null;
  } catch (e) {
    return null;
  }
})() || { mins: [], mods: [], museumOrder: [] };

// Random names: one adjective + one noun, drawn fresh on every page load
const randomName = () => "";
const PAGE_NAME = randomName();
const ORDER = ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
const SLOTS = { Exotic: 1, Mythic: 2, Legendary: 3, Epic: 3, Rare: 3, Uncommon: 3, Common: 3 };
const RARITY_VARS = {
  Exotic: "var(--r-exotic)",
  Mythic: "var(--r-mythic)",
  Legendary: "var(--r-legendary)",
  Epic: "var(--r-epic)",
  Rare: "var(--r-rare)",
  Uncommon: "var(--r-uncommon)",
  Common: "var(--r-common)",
};
const STAT_CODES = {
  "Luck": "L",
  "Capacity": "C",
  "Size Boost": "W",
  "Dig Strength": "D",
  "Dig Speed": "S",
  "Sell Boost": "$",
  "Walk Speed": "K",
  "Modifier Boost": "M",
  "Shake Strength": "A",
  "Shake Speed": "P",
};
// stat colours, the same as everywhere else in the toolkit (the sheet is always dark)
const STAT_HEX = {
  "Luck": "#c3ffb6",
  "Capacity": "#ffe6b6",
  "Size Boost": "#ff4444",
  "Dig Strength": "#ffc3b0",
  "Dig Speed": "#aadbff",
  "Sell Boost": "#ffdb1a",
  "Walk Speed": "#ffffff",
  "Modifier Boost": "#2cff4a",
  "Shake Strength": "#ffc3b0",
  "Shake Speed": "#ffffff",
  "Inventory Size": "#da8662",
  "Jump Power": "#ffbc8c",
};
const STAT_RE =
  /\b(luck|capacity|size boost|sell boost|modifier boost|dig strength|dig speed|shake strength|shake speed|walk ?speed)\b/gi;
const statKeyOf = (w) => {
  const k = w.toLowerCase().replace("walkspeed", "walk speed");
  return Object.keys(STAT_HEX).find((x) => x.toLowerCase() === k);
};
// colour every stat name in the sheet's text (only text between tags, never inside attributes)
const colourStats = (h) => {
  const i = h.indexOf("</h1>");
  const head = i >= 0 ? h.slice(0, i + 5) : "";
  return head + colorStatNames(i >= 0 ? h.slice(i + 5) : h);
};
const colorStatNames = (h) =>
  h.replace(
    />([^<]+)</g,
    (m, t) =>
      ">" +
      t.replace(STAT_RE, (w) => {
        const k = statKeyOf(w);
        return k ? `<span style="color:${statColor(k)}">${w}</span>` : w;
      }) +
      "<",
  );
const CODE_HEX = {
  L: "#c3ffb6",
  C: "#ffe6b6",
  W: "#ff4444",
  D: "#ffc3b0",
  S: "#aadbff",
  $: "#ffdb1a",
  K: "#ffffff",
  M: "#2cff4a",
  A: "#ffc3b0",
  P: "#ffffff",
  "2": "#86f34a",
  "+": "#86f34a",
  "-": "#ff5a5a",
};
// every museum mineral: [name, rarity, max-boost kg, boosts], from the shared data (src/data/mins.js, museumOrder.js)
const MUSEUM_MINERALS = (() => {
  const M = Object.fromEntries(gameData.mins.map((m) => [m.n, m]));
  return gameData.museumOrder.filter((n) => M[n] && M[n].mu).map((n) => [n, M[n].r, M[n].mu.kg, M[n].mu.b]);
})();
const MUSEUM_BY_NAME = Object.assign(
  Object.create(null),
  Object.fromEntries(MUSEUM_MINERALS.map((d) => [d[0].toLowerCase(), d])),
);
const MODS = {
  "Any": "",
  "None": "",
  "Perfect": "LCW",
  "Treasured": "2L",
  "Entombed": "2L",
  "Lunar": "SPK",
  "Voidtorn": "LC",
  "Mutated": "LDM",
  "Cosmic": "CA",
  "Electrified": "SP",
  "Iridescent": "L",
  "Irradiated": "M",
  "Crystalline": "W",
  "Scorching": "D",
  "Glowing": "P",
  "Pure": "S",
  "Shiny": "A",
};
const MODIFIER_HEX = {
  Perfect: "#5ef1e1",
  Treasured: "#ffd849",
  Entombed: "#40c8be",
  Lunar: "#ffe99b",
  Voidtorn: "#a35bff",
  Mutated: "#a07bff",
  Cosmic: "#ff5f9e",
  Electrified: "#ffeb0b",
  Iridescent: "#f36bff",
  Irradiated: "#67ff20",
  Crystalline: "#b7e6ff",
  Scorching: "#ff861c",
  Glowing: "#fff292",
  Pure: "#ffffff",
  Shiny: "#d4e7ff",
};
const MUTATION_HEX = {
  "": "",
  Silver: "#d6d6d6",
  Gold: "#ffcc33",
  Diamond: "#7fd8ff",
  Granite: "#c8a27a",
  Overclocked: "#6b8cff",
  Festive: "#ff6b6b",
  Sunforged: "#ffc457",
  Prismatic: "#c05bd8",
};
const SUGGEST = {
  charm: [
    "Garden Glove",
    "Jade Armband",
    "Speed Coil",
    "Lapis Armband",
    "Gravity Coil",
    "Lava Lantern",
    "Guiding Light",
    "Dragon Claw",
    "Crown",
    "Helm of the Round",
    "Royal Federation Crown",
    "Phoenix Wings",
    "Cryogenic Preserver",
    "Candy Sack",
    "Bunny Ears",
    "Santa Hat",
    "Fossilized Crown",
    "Antlers of Life",
    "Excalibur",
    "Pumpkin Lord",
    "Starlight Wings",
    "Timelocked Soul",
    "Lunar Mask",
    "Witch Hat",
    "Dullahan's Curse",
    "Clockwork",
    "Nemes of the Pharaoh",
  ],
  neck: [
    "Amethyst Pendant",
    "Pearl Necklace",
    "Topaz Necklace",
    "Opal Amulet",
    "Mass Accumulator",
    "Spider Bowtie",
    "Phoenix Heart",
    "Celestial Rings",
    "Amulet of Spirits",
    "Shell Necklace",
    "Amulet of Life",
    "Frostthorn Pendant",
    "Waverider",
    "Venomshank",
    "Meteor Core",
    "Santa's Bag",
    "Guardian Pendant",
    "Heart Scarab",
  ],
  ring: [
    "Gold Ring",
    "Titanium Ring",
    "Smoke Ring",
    "Ruby Ring",
    "Meteor Ring",
    "Moon Ring",
    "Heart of the Ocean",
    "Lightkeeper's Ring",
    "Eye of Fire",
    "Ring of Harvest",
    "5 Gold Rings",
    "Apocalypse Bringer",
    "Mythril Ring",
    "Prismatic Star",
    "Purifying Ring",
    "Ring of Thorns",
    "Solar Ring",
    "Vortex Ring",
    "Umbrite Ring",
    "Otherworldly Ring",
    "Sun's Gift",
    "Dredge Master's Ring",
    "Accretion Disk",
    "Ring of Champions",
    "Ring of the Stars",
    "Scarab Signet",
    "Embalmer's Ring",
    "Ring of Ra",
  ],
  pan: [
    "Plastic Pan",
    "Metal Pan",
    "Silver Pan",
    "Golden Pan",
    "Magnetic Pan",
    "Meteoric Pan",
    "Diamond Pan",
    "Aurora Pan",
    "Worldshaker",
    "Dragonflame Pan",
    "Fossilized Pan",
    "Galactic Pan",
    "Frostbite Pan",
    "Lifetouched Pan",
    "Pharaoh's",
    "Nebula",
    "Gingerbread",
  ],
  shovel: [
    "Iron Shovel",
    "Steel Shovel",
    "Silver Shovel",
    "Reinforced Shovel",
    "The Excavator",
    "Golden Shovel",
    "Meteoric Shovel",
    "Diamond Shovel",
    "Divine Shovel",
    "Earthbreaker",
    "Dragonflame Shovel",
    "Fossilized Shovel",
    "Galactic Shovel",
    "Icebreaker",
    "Lifetouched Shovel",
    "Pharaoh's",
    "Starcrusher",
    "Venomspade",
    "Candy Cane",
  ],
};
const escapeHtml = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const newId = () => Math.random().toString(36).slice(2, 10);
const PAN_ENCHANTS = [
  "Forceful",
  "Strong",
  "Swift",
  "Lucky",
  "Boosting",
  "Destructive",
  "Gigantic",
  "Glowing",
  "Greedy",
  "Unstable",
  "Blessed",
  "Midas",
  "Titanic",
  "Cosmic",
  "Divine",
  "Infernal",
  "Prismatic",
  "Cursed",
  "Devouring",
  "Hyperspeed",
  "Irregular",
  "Mystical",
  "Starstruck",
];
const SHOVEL_ENCHANTS = [
  "Crystal Touch",
  "Excavating",
  "Geothermal",
  "Mastered",
  "Mythical",
  "Non Euclidean",
  "Overdrive",
  "Rhythmic",
  "Synergized",
  "Tempered",
  "Toughened",
  "Treasure Hunter",
  "Void Touched",
  "Well Balanced",
  "Wormhole",
];
function blankBuild(name) {
  return {
    id: newId(),
    name: name || randomName(),
    subtitle: "",
    warning: "",
    notes: "",
    author: "",
    mod: "Any",
    modFallback: "",
    museum: Object.fromEntries(
      ORDER.map((r) => [
        r,
        Array.from({ length: SLOTS[r] }, () => ({ m: [], pick: 1, join: "|", mark: "", span: 1 })),
      ]),
    ),
    charm: { mut: "", name: "", note: "" },
    neck: { mut: "", name: "", note: "" },
    rings: [{ count: "", mut: "", name: "", note: "" }],
    split6: false,
    rings6: [],
    runes: "",
    pan: { name: "", enchant: "", trinket: "", note: "" },
    shovel: { name: "", enchant: "", note: "" },
    extras: [],
    updated: Date.now(),
  };
}

// fallback modifiers: a list (old builds kept one in modFallback)
const legacyFallbacks = (b) =>
  (Array.isArray(b.modFallbacks) ? b.modFallbacks : b.modFallback ? [b.modFallback] : []).filter(
    (m) => m && m !== "None" && m !== "Any",
  );
const fallbackList = (b) => (Array.isArray(b.modFallbacks) ? b.modFallbacks : legacyFallbacks(b));
const setFallbacks = (b, l) => {
  b.modFallbacks = l;
  b.modFallback = l.filter(Boolean)[0] || "";
};
// "Empty slots count as Any": every empty museum slot is shown and counted as Any (modifier only)
const withAny = (b) => {
  if (!b.emptyAny) return b;
  const c = Object.assign({}, b, { museum: {} });
  ORDER.forEach((r) => {
    const sl = b.museum[r] || [];
    c.museum[r] = sl.map((x, i) =>
      !covered(sl, i) && !(x.m || []).length ? Object.assign({}, x, { m: ["Any"] }) : x,
    );
  });
  return c;
};
// equally good modifiers next to the main one (e.g. Treasured or Entombed, both 2× luck); the main one counts in totals
const equalMods = (b) =>
  (Array.isArray(b.modEq) ? b.modEq : []).filter(
    (m) => m && MODS[m] !== undefined && m !== "Any" && m !== "None" && m !== b.mod,
  );
const sameBoost = (m) => {
  const a = MODIFIER_STATS[m];
  if (!a) return [];
  return Object.keys(MODIFIER_STATS).filter(
    (x) => x !== m && MODIFIER_STATS[x][1] === a[1] && MODIFIER_STATS[x][0].join() === a[0].join(),
  );
};
// several equally good modifiers: names joined with "or", what they boost listed once
const modGroup = (L) =>
  L.map((m) => `<span class="modtag" style="color:${modifierColor(m)}">${escapeHtml(m)}</span>`).join(
    `<span class="k">or</span>`,
  ) +
  (() => {
    const st = [...new Set(L.flatMap((m) => (MODIFIER_STATS[m] || [[]])[0]))];
    return st.length ? `<span class="k">boosts ${st.join(", ")}</span>` : "";
  })();
// ---------- storage ----------

let builds = [],
  currentId = null,
  deleteArmed = false;
let SHARED = null;
try {
  const x = JSON.parse(localStorage.getItem("pbs-builds") || "[]");
  if (Array.isArray(x)) builds = x.filter((b) => b && b.id && b.museum);
} catch (e) {}
try {
  currentId = localStorage.getItem("pbs-current");
} catch (e) {}
if (!builds.length) {
  const b = blankBuild(PAGE_NAME);
  builds.push(b);
}
if (!builds.find((b) => b.id === currentId)) currentId = builds[0].id;
const currentBuild = () => builds.find((b) => b.id === currentId);
// undo / redo: one history per build, a snapshot after each change (quick typing counts as one step)
const undoHistory = {};
let historyTimer = null,
  histMute = false;
function histCommit() {
  const b = currentBuild();
  if (!b) return;
  const j = JSON.stringify(b);
  const h = undoHistory[b.id] || (undoHistory[b.id] = { l: [], i: -1 });
  if (h.l[h.i] === j) return;
  h.l = h.l.slice(0, h.i + 1);
  h.l.push(j);
  if (h.l.length > 200) h.l.shift();
  h.i = h.l.length - 1;
  histBtns();
}
function histBtns() {
  const h = undoHistory[currentId] || { l: [], i: 0 };
  const u = document.getElementById("bUndo"),
    r = document.getElementById("bRedo");
  if (u) u.disabled = !(h.i > 0);
  if (r) r.disabled = !(h.i < h.l.length - 1);
}
function histGo(d) {
  clearTimeout(historyTimer);
  histCommit();
  const h = undoHistory[currentId];
  if (!h) return;
  const n = h.i + d;
  if (n < 0 || n >= h.l.length) return;
  h.i = n;
  const b = JSON.parse(h.l[n]);
  const k = builds.findIndex((x) => x.id === currentId);
  builds[k] = b;
  histMute = true;
  persist();
  histMute = false;
  const ta = document.getElementById("txIn");
  if (ta) {
    ta.value = toText(b);
    fitTextarea(ta);
  }
  renderAll();
  histBtns();
  toast(d < 0 ? "Undone" : "Redone");
}
let saveTimer;
function persist() {
  if (!histMute) {
    clearTimeout(historyTimer);
    historyTimer = setTimeout(histCommit, 450);
  }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem("pbs-builds", JSON.stringify(builds));
      localStorage.setItem("pbs-current", currentId);
    } catch (e) {}
  }, 250);
}

// ---------- sheet rendering ----------
function codesHTML(codes) {
  return codes
    ? `<span class="code">${[...codes].map((c) => `<span style="color:${CODE_HEX[c] || "#fff"}">${escapeHtml(c)}</span>`).join("")}</span>`
    : "";
}
function mineralCodes(name) {
  const d = MUSEUM_BY_NAME[name.toLowerCase()];
  if (!d) return "";
  return d[3].map(([s, v]) => (v < 0 ? "-" : "") + STAT_CODES[s]).join("");
}
// ---------- museum totals (first mineral in each slot + main modifier, at max weight) ----------
const STATS = [
  "Luck",
  "Size Boost",
  "Sell Boost",
  "Capacity",
  "Modifier Boost",
  "Dig Strength",
  "Shake Strength",
  "Dig Speed",
  "Shake Speed",
  "Walk Speed",
];
const MUSEUM_RARITY_BONUS = {
  Common: 0.0051,
  Uncommon: 0.0075,
  Rare: 0.0125,
  Epic: 0.02,
  Legendary: 0.03,
  Mythic: 0.05,
  Exotic: 0.08,
};
const MODIFIER_STATS = {
  Perfect: [["Luck", "Capacity", "Size Boost"], 1],
  Treasured: [["Luck"], 2],
  Entombed: [["Luck"], 2],
  Lunar: [["Dig Speed", "Shake Speed", "Walk Speed"], 1],
  Voidtorn: [["Luck", "Capacity"], 1],
  Mutated: [["Luck", "Dig Strength", "Modifier Boost"], 1],
  Cosmic: [["Capacity", "Shake Strength"], 1],
  Electrified: [["Dig Speed", "Shake Speed"], 1],
  Iridescent: [["Luck"], 1],
  Irradiated: [["Modifier Boost"], 1],
  Crystalline: [["Size Boost"], 1],
  Scorching: [["Dig Strength"], 1],
  Glowing: [["Shake Speed"], 1],
  Pure: [["Dig Speed"], 1],
  Shiny: [["Shake Strength"], 1],
};
const round3 = (v) => Math.round(v * 1000) / 1000;
const formatMultiplier = (v) => (v < 0 ? "−" : "+") + round3(Math.abs(v)) + "×";
// squares a slot takes: its span, or its "pick N" (older builds saved pick without span)
const spanOf = (s) => Math.max(1, s.span || 1, (s.m || []).length > 1 && s.pick > 1 ? s.pick : 1);
function covered(sl, i) {
  for (let j = 0; j < i; j++) {
    if (covered(sl, j)) continue;
    if (j + spanOf(sl[j]) > i) return true;
  }
  return false;
}
function gainOf(name) {
  const d = MUSEUM_BY_NAME[name.toLowerCase()];
  return d ? d[3] : [];
}
// a mineral can have its own modifier: s.u[name] (written "Diamond (Perfect)"); otherwise the build's modifier
const modOf = (s, n, main) => (s && s.u && s.u[n]) || main;
// the same mineral can be listed twice with different modifiers ("Key of Life (Entombed) or Key of Life (Perfect)"):
// then s.uo holds each option's own modifier by position ("" = the build's), and wins over s.u
const ownModAt = (s, i) => (s && s.uo && i < s.uo.length ? s.uo[i] || "" : (s && s.u && s.u[s.m[i]]) || "");
const modAt = (s, i, main) => ownModAt(s, i) || main;
function museumTotals(b0, ov) {
  const b = withAny(b0);
  const t = Object.fromEntries(STATS.map((s) => [s, 0]));
  ORDER.forEach((r) => {
    const sl = b.museum[r];
    sl.forEach((s, i) => {
      if (covered(sl, i)) return;
      const k = s.m.length > 1 && s.pick > 1 ? Math.min(s.pick, s.m.length) : 1;
      let names = s.m.slice(0, k);
      if (ov && ov.r === r && ov.i === i) names = [ov.name, ...names.slice(1)];
      names.forEach((n, j) => {
        if (!n) return;
        gainOf(n).forEach(([st, v]) => (t[st] += v));
        const md =
          MODIFIER_STATS[ov && ov.r === r && ov.i === i && j === 0 ? modOf(s, n, b.mod) : modAt(s, j, b.mod)];
        if (md) md[0].forEach((st) => (t[st] += MUSEUM_RARITY_BONUS[r] * md[1]));
      });
    });
  });
  return t;
}
const gainsHTML = (g) =>
  g
    .map(([s, v]) => `<span class="${v < 0 ? "neg" : ""}">${s} <em>${formatMultiplier(v)}</em></span>`)
    .join("");
function slotHTML(s) {
  if (!s.m.length) return "";
  const parts = s.m.map((n) => {
    const d = MUSEUM_BY_NAME[n.toLowerCase()];
    return `<span${d ? ` data-mineral="${escapeHtml(d[0])}"` : ""}>${escapeHtml(d ? d[0] : n)}${d ? `<span class="kg">${d[2]}</span>` : ""}</span>`;
  });
  const codes = [...new Set(s.m.map(mineralCodes).join(""))].join("");
  const pick = s.m.length > 1 && s.pick > 1 ? `<span class="pick">pick ${s.pick}:</span> ` : "";
  return `${codesHTML(codes)}${pick}${parts.join(s.join === ">" ? " &gt; " : " | ")}${s.mark ? ` <span class="mark">${escapeHtml(s.mark)}</span>` : ""}`;
}
function modLabel(m) {
  if (!m || m === "None") return "";
  if (m === "Any") return "Any";
  return `<span style="color:${modifierColor(m)}">${escapeHtml(m)}</span> ${codesHTML(MODS[m])}`;
}
function eqName(e) {
  return (
    (e.mut ? `<span class="mu" style="color:${mutationColor(e.mut)}">${escapeHtml(e.mut)}</span>` : "") +
    escapeHtml(e.name)
  );
}
const STAT_NAMES = {
  L: "Luck",
  C: "Capacity",
  W: "Size Boost",
  D: "Dig Strength",
  S: "Dig Speed",
  $: "Sell Boost",
  K: "Walk Speed",
  M: "Modifier Boost",
  A: "Shake Strength",
  P: "Shake Speed",
};
let viewMode = "table";
try {
  const v = localStorage.getItem("pbs-view");
  if (v === "text" || v === "table" || v === "edit" || v === "tut") viewMode = v;
} catch (e) {}
// the Tutorial tab: a built-in build that shows every feature; never saved into your builds
const TUT_TEXT =
  "Title: Tutorial\nSubtitle: How a build sheet is written. Make a copy and change anything you like\nAuthor: @__coastal\nNotes:\n- BOLD Notes go here, one per line\n- Start a line with a colour or style in capitals to change how it looks\n- RED BOLD Like this, for anything important\n- FADED Every colour and style is listed under the text box\n\nMuseum\n-- Each rarity is one line, and its slots are split with |\nModifier: Treasured or Entombed\nFallbacks: Perfect\nExotic: Key of Life\n-- Two dashes add a note under the line above, like this one\nMythic: Inferlume | Flarebloom > Pink Diamond\n-- > means the best one first, then the next if you don't have it\nLegendary: pick 2: Diamond, Catseye, Fire Opal | Any\n-- pick 2 takes two slots. Any means any mineral, only the modifier counts\nEpic: Emerald | Golden Pearl | Any\nRare: Any | Any | Any\nUncommon: Any | Any | Any\nCommon: Any | Any | Any\n\nEquipment\nCharm: Lunar Mask (Prismatic) // the mutation goes in brackets, a note after two slashes\nNecklace: Guardian Pendant (Diamond)\nRings:\n- 1× Ring of Ra (Sunforged)\n- 1× Ring of Champions (Gold)\n- 3× Sun's Gift (Sunforged) // how many first, then the ring\n- 2× Solar Ring (Overclocked)\n- 1× Vortex Ring\n-- No brackets means no mutation\nRunes: Abyssal/Sunblessed, Veteran\n-- A slash means either one\nExtra: Totem = Luck Totem // anything else goes in extra rows\nPan & shovel\nPan: Pharaoh's Pan; enchant Devouring; trinket Nomad's Compass\nShovel: Pharaoh's Shovel; enchant Rhythmic\n";
// ---------- the sheet: pictures, names and readable layout ----------
const RARITY_HEX = {
  Exotic: "#f17ad6",
  Mythic: "#f0687f",
  Legendary: "#f2b53a",
  Epic: "#b880ee",
  Rare: "#68a6f0",
  Uncommon: "#6cc46e",
  Common: "#a3adb8",
};
const colorVar = (pre, name, hex) =>
  `var(--${pre}-${String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")},${hex})`;
const rarityColor = (r) => `var(--pt-no-rarity,${colorVar("rh", r, RARITY_HEX[r] || "#a3adb8")})`;
const statColor = (s) => `var(--pt-no-stat,${colorVar("sh", s, STAT_HEX[s] || "#e8ecf0")})`;
const modifierColor = (m) => `var(--pt-no-modifier,${colorVar("mc", m, MODIFIER_HEX[m] || "#e8ecf0")})`;
const mutationColor = (m) => `var(--pt-no-mutation,${colorVar("eq", m, MUTATION_HEX[m] || "#e8ecf0")})`;
const parentData = (() => {
  try {
    return window.parent.PTDATA || null;
  } catch (e) {
    return null;
  }
})();
const normalizeName = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9]/g, "");
const PICTURE_NAMES = (() => {
  const out = { Equipment: [], Pan: [], Shovel: [], Rune: [] };
  if (!parentData) return out;
  (parentData.equip || []).forEach((x) => out.Equipment.push(x.n));
  ((parentData.gear || {}).pans || []).forEach((x) => out.Pan.push(x.name));
  ((parentData.gear || {}).shovels || []).forEach((x) => out.Shovel.push(x.name));
  ((parentData.x2 || {}).runes || []).forEach((x) => out.Rune.push(x.n));
  return out;
})();
const picOf = (kind, name) => {
  try {
    return window.parent.ptIcon(kind, name) || "";
  } catch (e) {
    return "";
  }
};
// match a typed name like "Pharaoh’s" or "Waverider†" to the real item
function findItem(kind, typed) {
  const t = normalizeName(String(typed || "").split("|")[0]);
  if (!t) return null;
  const L = PICTURE_NAMES[kind] || [];
  return (
    L.find((n) => normalizeName(n) === t) ||
    L.find((n) => normalizeName(n).startsWith(t)) ||
    L.find((n) => normalizeName(n).includes(t)) ||
    null
  );
}
const imgTag = (u, cls) =>
  u
    ? `<img src="${u}" alt=""${cls ? ` class="${cls}"` : ""}>`
    : `<span class="ph"${cls ? ` class="${cls}"` : ""}></span>`;
const gainSpans = (d) =>
  d
    ? d[3].map(([s, v]) => `<span style="color:${statColor(s)}">${s} ${formatMultiplier(v)}</span>`).join("")
    : "";
function slotCard(s, span, ed, r, mod) {
  const da = ed ? ` data-ed="${ed}"` : "";
  if (!s.m.length)
    return `<div class="sl empty"${da}${span > 1 ? ` style="grid-column:span ${span}"` : ""}>Any mineral</div>`;
  const multi = s.m.length > 1;
  const pick = multi && s.pick > 1 ? Math.min(s.pick, s.m.length) : 1;
  const how = !multi
    ? ""
    : pick > 1
      ? `Pick ${pick} of these ${s.m.length}`
      : s.join === ">"
        ? "Best first, then the next"
        : "Any one of these";
  const ovr = (i) => {
    const o = ownModAt(s, i);
    return o
      ? `<span class="ovm" title="This one uses a different modifier" style="color:${modifierColor(o)};border-color:${modifierColor(o)}">${o === "None" ? "No modifier" : escapeHtml(o)}</span>`
      : "";
  };
  const ops = s.m
    .map((n, i) => {
      if (n === "Any") {
        const am = s.u && s.u.Any;
        return `<div class="op anyop"><span class="ph anyi" style="color:${rarityColor(r)};border-color:${rarityColor(r)}">ANY</span><span class="nm">Any ${escapeHtml(String(r || "").toLowerCase())} mineral${ovr(i)}</span><span class="gs"><span>only the modifier counts</span></span></div>`;
      }
      const d = MUSEUM_BY_NAME[n.toLowerCase()];
      const nm = d ? d[0] : n;
      return `<div class="op">${imgTag(d ? picOf("Mineral", nm) : "")}<span class="nm"${d ? ` data-mineral="${escapeHtml(nm)}"` : ""}>${multi && s.join === ">" && pick === 1 ? `<span class="rk">${i + 1}</span>` : ""}${escapeHtml(nm)}${ovr(i)}</span><span class="gs">${gainSpans(d)}</span>${d ? `<span class="kgl">Max boost at ${d[2]} kg</span>` : ""}</div>`;
    })
    .join("");
  return `<div class="sl"${da}${span > 1 ? ` style="grid-column:span ${span}"` : ""}>${how ? `<span class="how">${how}</span>` : ""}${span > 1 ? `<div class="opsg" style="--cols:${Math.min(span, s.m.length)}">${ops}</div>` : ops}${s.mark ? `<span class="mark">${escapeHtml(s.mark)}</span>` : ""}</div>`;
}
function modTag(m) {
  if (!m || m === "None" || m === "Any") return `<span class="modtag" data-lx="l-fb72b0">Any modifier</span>`;
  const st = (MODIFIER_STATS[m] || [[]])[0];
  return `<span class="modtag" style="color:${modifierColor(m)}">${escapeHtml(m)}</span>${st.length ? `<span class="k">boosts ${st.join(", ")}</span>` : ""}`;
}
function gearCard(label, kind, e, extra, rs, count) {
  const real = e.name ? findItem(kind, e.name) : null;
  const u = real ? picOf(kind, real) : "";
  const alts = String(e.name || "")
    .split("|")
    .map((x) => x.trim())
    .filter(Boolean);
  const main = alts[0] || "-";
  const altT = alts.slice(1);
  const mut = e.mut
    ? `<span class="mu" style="color:${mutationColor(e.mut)}">${escapeHtml(e.mut)}</span>`
    : "";
  return `<div class="gc"${rs ? ` data-rs="${rs}"` : ""}>${u ? `<img src="${u}" alt="">` : `<span class="ph">${label.ico || ""}</span>`}<div class="gt"><small>${escapeHtml(label.t)}</small><b>${mut}${escapeHtml(main)}${count ? `<span class="cnt">${escapeHtml(count)}</span>` : ""}</b>${altT.length ? `<span class="alt">or ${altT.map(escapeHtml).join(" or ")}</span>` : ""}${extra || ""}${e.note ? `<span class="nt">${styledLines(e.note)}</span>` : ""}</div></div>`;
}
function quickChip(t, kind, name) {
  const real = name ? findItem(kind, name) : null;
  const u = real ? picOf(kind, real) : "";
  return `<div class="qc">${u ? `<img src="${u}" alt="">` : `<span class="ph"></span>`}<span><small>${t}</small><b>${escapeHtml(String(name).split("|")[0].trim())}</b></span></div>`;
}
// rings: always 8 slots; each ring is shown as many times as its count; with 6 ring slots, slots 7 and 8 are locked
const hasSixRings = (b) => !!b.split6 || (b.rings || []).some((x) => String(x.count || "").includes("/"));
function ringSlots(b, v) {
  const list = b.split6 && v === 6 ? b.rings6 || [] : b.rings || [];
  const out = [];
  list
    .filter((x) => x.name)
    .forEach((x) => {
      const c = String(x.count || "").trim();
      let n;
      if (c.includes("/")) {
        const ps = c.split("/");
        n = parseInt(ps[b.split6 ? 0 : v === 8 ? 0 : 1]);
      } else n = parseInt(c);
      if (!(n >= 0)) n = 1;
      for (let k = 0; k < n; k++) out.push({ x, first: k === 0 });
    });
  return out.slice(0, v);
}
function ringGrid(b, v, rs) {
  const got = ringSlots(b, v);
  let h = `<div class="rings8"${rs ? ` data-rs="${rs}"` : ""}>`;
  for (let i = 0; i < 8; i++) {
    if (i >= v) {
      h += `<div class="rs lock"><small>Slot ${i + 1}</small><span class="lt">Locked</span></div>`;
      continue;
    }
    const g = got[i];
    if (!g) {
      h += `<div class="rs empty"><small>Slot ${i + 1}</small><span class="lt">Any ring</span></div>`;
      continue;
    }
    const e = g.x;
    const real = findItem("Equipment", e.name);
    const u = real ? picOf("Equipment", real) : "";
    const alts = String(e.name)
      .split("|")
      .map((t) => t.trim())
      .filter(Boolean);
    h += `<div class="rs">${u ? `<img src="${u}" alt="">` : `<span class="ph"></span>`}<small>Slot ${i + 1}</small><b>${e.mut ? `<span class="mu" style="color:${mutationColor(e.mut)}">${escapeHtml(e.mut)}</span>` : ""}${escapeHtml(alts[0] || "")}</b>${g.first && e.note ? `<span class="lt">${styledLines(e.note)}</span>` : ""}</div>`;
  }
  return h + `</div>`;
}
function ringGrids(b) {
  if (!(b.rings || []).some((x) => x.name) && !(b.rings6 || []).some((x) => x.name)) return "";
  return (
    `<div data-lx="l-f4bbe4"><h3 data-lx="l-8d2a2b">Rings</h3>${hasSixRings(b) ? `<div class="rtoggle" role="group" aria-label="Ring slots shown"><span>Ring slots:</span><button type="button" data-rings="8" aria-pressed="${viewRings === "8"}">8 rings</button><button type="button" data-rings="6" aria-pressed="${viewRings === "6"}">6 rings</button></div>` : ""}</div>` +
    (hasSixRings(b) ? ringGrid(b, 8, "8") + ringGrid(b, 6, "6") : ringGrid(b, 8, ""))
  );
}
// ---- stats from the build, split by source (worked out by My setup, kept until the build changes) ----
const PERCENT_STATS = new Set(["Shake Speed", "Dig Speed", "Size Boost", "Modifier Boost", "Sell Boost"]);
let statsCache = { key: "", rows: null },
  statBusy = "";
const formatStatNumber = (s, v) => {
  const a = Math.abs(v);
  const d = s === "Luck" || s === "Capacity" ? 0 : a < 10 ? 2 : 1;
  return (+a.toFixed(d)).toLocaleString("en-US", { maximumFractionDigits: d });
};
const statValueHtml = (s, v, plus) =>
  !v
    ? '<span class="z">-</span>'
    : (plus ? (v < 0 ? "−" : "+") : v < 0 ? "−" : "") +
      formatStatNumber(s, v) +
      (PERCENT_STATS.has(s) ? "%" : "");
function statKey(b) {
  return JSON.stringify(calcState(b));
}
function statsHTML(b, text) {
  const key = statKey(b);
  if (statsCache.key !== key) {
    if (statBusy !== key) {
      statBusy = key;
      try {
        window.parent.ptBuildStats(JSON.parse(key)).then((rows) => {
          statsCache = { key, rows: rows || [] };
          statBusy = "";
          if (statKey(currentBuild()) === key) renderSheet();
        });
      } catch (e) {
        statBusy = "";
      }
    }
    return text
      ? ""
      : `<div class="blk"><h3><span class="n">4</span>Your stats</h3><span class="em">Working out stats…</span></div>`;
  }
  const rows = statsCache.rows || [];
  if (!rows.length) return "";
  if (text)
    return `<section><h2><span class="n">4</span>Your stats</h2><p class="dim" data-lx="l-3044b6">Pan, shovel, equipment and museum only, before potions, totems and events.</p><ul>${rows.map((x) => `<li><b style="color:${statColor(x.s)}">${x.s}</b>: <b>${statValueHtml(x.s, x.total)}</b> <span class="gv">(${[x.tools ? "pan & shovel " + statValueHtml(x.s, x.tools, 1) : "", x.jewelry ? "equipment " + statValueHtml(x.s, x.jewelry, 1) : "", x.museum ? "museum +" + +x.museum.toFixed(3) + "×" : ""].filter(Boolean).join(", ")})</span></li>`).join("")}</ul></section>`;
  return `<div class="blk"><h3><span class="n">4</span>Your stats</h3><div class="stt"><div class="sth"><span>Stat</span><span>Pan &amp; shovel</span><span>Equipment</span><span>Museum</span><span>Total</span></div>${rows.map((x) => `<div class="str"><b style="color:${statColor(x.s)}">${x.s}</b><span>${statValueHtml(x.s, x.tools, 1)}</span><span>${statValueHtml(x.s, x.jewelry, 1)}</span><span>${x.museum ? "+" + +x.museum.toFixed(3) + "×" : '<span class="z">-</span>'}</span><span class="tt">${statValueHtml(x.s, x.total)}</span></div>`).join("")}</div><span class="em" data-lx="l-6b9c17">Pan, shovel, equipment and museum only, before potions, totems and events. Total = (pan &amp; shovel + equipment) × (1 + museum).</span></div>`;
}
// shown text: ";" reads as ",", and a ";" at the end of a line is dropped
const tidyText = (t) =>
  String(t)
    .replace(/[ \t]*;[ \t]*$/gm, "")
    .replace(/\s*;\s*/g, ", ");
const tidy = (o) => {
  if (typeof o === "string") return tidyText(o);
  if (Array.isArray(o)) return o.map(tidy);
  if (o && typeof o === "object") {
    const r = {};
    for (const k in o) r[k] = k === "pic" || k === "id" ? o[k] : tidy(o[k]);
    return r;
  }
  return o;
};
// edit=true only for the page's own preview: parts get data-ed (click to edit) and empty parts get "+ Add" chips.
// Saved images and downloads call these without it, so none of that ends up in them.
const editAttr = (on, part) => (on ? ` data-ed="${part}"` : "");
// section order (dragged on the sheet); numbers follow the order
const SECTIONS = ["notes", "museum", "equip", "tools"];
const SECTION_NAMES = {
  notes: "Read this first",
  museum: "Museum",
  equip: "Equipment",
  tools: "Pan & shovel",
};
const secOrder = (b) => {
  const o = (Array.isArray(b.order) ? b.order : []).filter((k) => SECTIONS.includes(k));
  SECTIONS.forEach((k) => {
    if (!o.includes(k)) o.push(k);
  });
  return o;
};
function joinSecs(b, S, edit) {
  const o = secOrder(b);
  let n = 0;
  return o
    .filter((k) => S[k])
    .map((k, i) => {
      const html = S[k].replace(/<span class="n">\d<\/span>/, () => `<span class="n">${++n}</span>`);
      return edit
        ? `<div class="dsec" data-sec="${k}"><div class="dbar"><span class="dgrip" draggable="true" title="Drag to move this section" aria-hidden="true">⠿</span><button type="button" class="dmv" data-mv="-1" data-sec="${k}" aria-label="Move ${SECTION_NAMES[k]} up"${i === 0 ? " disabled" : ""}>▲</button><button type="button" class="dmv" data-mv="1" data-sec="${k}" aria-label="Move ${SECTION_NAMES[k]} down"${i === o.filter((x) => S[x]).length - 1 ? " disabled" : ""}>▼</button></div>${html}</div>`
        : html;
    })
    .join("");
}
// a line starting with a colour word in capitals (RED, GREEN…), [red] or a #hex code is shown in that colour
const LINE_COLORS = {
  red: "#ff5a5a",
  orange: "#ff9d3c",
  yellow: "#ffd84a",
  gold: "#ffcc33",
  green: "#6ee06a",
  lime: "#b6f24a",
  cyan: "#4ad8e0",
  blue: "#5aa8ff",
  purple: "#b880ee",
  pink: "#ff7ad6",
  white: "#ffffff",
  gray: "#97a3b0",
  grey: "#97a3b0",
};
// line styles, written in capitals at the start of a line and combinable: "RED BIG BOLD Don't sell this"
// (or in brackets, any case: "[red][big] …"). A #hex code sets any colour.
const LINE_STYLES = {
  BOLD: "font-weight:800",
  ITALIC: "font-style:italic",
  UNDERLINE: "text-decoration:underline",
  STRIKE: "text-decoration:line-through",
  BIG: "font-size:1.25em",
  HUGE: "font-size:1.6em;line-height:1.25",
  SMALL: "font-size:.85em",
  CAPS: ";",
  GLOW: "text-shadow:0 0 8px currentColor",
  OUTLINE: "display:inline-block;border:1.5px solid currentColor;border-radius:6px;padding:1px 7px",
  HIGHLIGHT: "",
  FADED: "opacity:.6",
};
const LINE_TOKENS = [...Object.keys(LINE_COLORS), ...Object.keys(LINE_STYLES).map((x) => x.toLowerCase())];
const LINE_STYLE_RE = new RegExp(
  "^(?:(" +
    LINE_TOKENS.map((x) => x.toUpperCase()).join("|") +
    ")\\b|\\[(" +
    LINE_TOKENS.join("|") +
    ")\\]|(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})\\b)[:\\s-]*",
  "i",
);
// notes under any area (written as "-- note" lines in Edit as text): b.anotes[key] = "line\nline"
const noteLines = (b, k) =>
  String((b.anotes || {})[k] || "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
const notesHtml = (b, k) => {
  const L = noteLines(b, k);
  return L.length
    ? `<div class="anote${/^r:/.test(k) ? " rn" : ""}">${L.map((l) => `<div>${styledLine(l)}</div>`).join("")}</div>`
    : "";
};
function plainText(t) {
  t = String(t ?? "");
  let m,
    n = 0;
  while (n++ < 8 && (m = t.match(LINE_STYLE_RE)) && (!m[1] || m[1] === m[1].toUpperCase()))
    t = t.slice(m[0].length);
  return t;
}
// several lines (a note with "--" lines under it): each line styled on its own
const styledLines = (t) =>
  String(t ?? "")
    .split("\n")
    .map(styledLine)
    .join("<br>");
function styledLine(t) {
  t = String(t ?? "");
  let col = "",
    st = [],
    hi = false,
    m,
    n = 0;
  while (n++ < 8 && (m = t.match(LINE_STYLE_RE))) {
    if (m[1] && m[1] !== m[1].toUpperCase()) break;
    const w = (m[1] || m[2] || "").toLowerCase();
    if (m[3]) col = m[3];
    else if (LINE_COLORS[w]) col = LINE_COLORS[w];
    else if (w === "highlight") hi = true;
    else st.push(LINE_STYLES[w.toUpperCase()]);
    t = t.slice(m[0].length);
  }
  if (!col && !st.length && !hi) return escapeHtml(t);
  // highlight: like a marker, the background in the line's colour (your theme's accent if none) with dark text on it
  if (hi) {
    const c = col || "var(--acc,var(--accent,#3cc2a8))";
    st.push(
      `background:${c};color:${col ? "#14181d" : "var(--on-acc,#14181d)"};border-radius:5px;padding:1px 6px;box-decoration-break:clone;-webkit-box-decoration-break:clone`,
    );
  }
  // lc: a colour (or highlight) was set, so stat names inside keep the line's colour
  return `<span class="${col || hi ? "lc" : ""}" style="${col && !hi ? `color:${col};` : ""}${st.join(";")}">${escapeHtml(t)}</span>`;
}
const addChip = (on, part, t) =>
  on ? `<button type="button" class="edadd" data-ed="${part}">+ ${t}</button>` : "";
function sheetHTML(b0, edit) {
  if (viewMode === "text") return textHTML(b0, edit);
  const b = withAny(tidy(b0));
  const notes = b.notes
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  let h = `<div class="sheet" data-rings="${hasSixRings(b) ? viewRings : ""}"><div class="bh"${editAttr(edit, "info")}>${b.pic ? `<img class="bpic" src="${b.pic}" alt="">` : ""}<div class="bht"><h1>${styledLine(b.name) || "Untitled build"}</h1>${b.subtitle ? `<p class="sub">${styledLine(b.subtitle)}</p>` : ""}</div></div>`;
  if (b.warning)
    h += `<div class="warnbox"${editAttr(edit, "info")}><span>${escapeHtml(b.warning)}</span></div>`;
  if (!notes.length && !b.warning)
    h += addChip(edit, "info", b.subtitle ? "Add a warning or notes" : "Add a subtitle, warning or notes");
  const q = [];
  if (b.pan.name) q.push(quickChip("Pan", "Pan", b.pan.name));
  if (b.shovel.name) q.push(quickChip("Shovel", "Shovel", b.shovel.name));
  if (b.charm.name) q.push(quickChip("Charm", "Equipment", b.charm.name));
  if (b.neck.name) q.push(quickChip("Necklace", "Equipment", b.neck.name));
  const SX = {};
  const h0 = h;
  h = "";
  if (notes.length)
    h += `<div class="tips"${editAttr(edit, "info")}><h3>Read this first</h3><ul>${notes.map((n) => `<li><span>${styledLine(n)}</span></li>`).join("")}</ul></div>`;
  SX.notes = h;
  h = "";
  // museum
  h += `<div class="blk"><h3><span class="n">1</span>Museum</h3>${notesHtml(b, "museum")}<div class="modline"${editAttr(edit, "mod")}><span class="k">Modifier on every mineral:</span>${equalMods(b).length ? modGroup([b.mod, ...equalMods(b)]) : modTag(b.mod)}${legacyFallbacks(b).length ? `<span class="k">if you can't, use</span>${legacyFallbacks(b).map(modTag).join(`<span class="k">then</span>`)}` : ""}</div>${notesHtml(b, "mod")}`;
  ORDER.forEach((r) => {
    const sl = b.museum[r];
    let cells = "";
    for (let i = 0; i < sl.length; i++) {
      if (covered(sl, i)) continue;
      const sp = Math.min(spanOf(sl[i]), sl.length - i);
      cells += slotCard(sl[i], sp, edit ? `slot-${r}-${i}` : "", r, b.mod);
    }
    h += `<div class="rrow" style="--rc:${rarityColor(r)}"><div class="rlab"><b>${r}</b><span>${sl.length} slot${sl.length > 1 ? "s" : ""}</span></div><div class="slots">${cells}</div></div>${notesHtml(b, "r:" + r)}`;
  });
  const t = museumTotals(b);
  const tl = STATS.filter((s) => Math.abs(t[s]) > 1e-9);
  if (tl.length)
    h += `<div class="tot">${tl.map((s) => `<span style="border-color:${statColor(s)}55"><span style="color:${statColor(s)}">${s}</span><em style="color:${t[s] < 0 ? "var(--bad)" : "var(--ink)"}">${formatMultiplier(t[s])}</em></span>`).join("")}</div><span class="em" data-lx="l-6b9c17">Museum total with the first choice in each slot at full weight, including the modifier.</span>`;
  const XS = (b.extra || []).filter((x) => x && x.n);
  if (!XS.length) h += addChip(edit, "extra", "Add backup minerals");
  if (XS.length)
    h += `<div class="xtra"${editAttr(edit, "extra")}><h4>Backup minerals <span>if one is hard to get</span></h4><div class="xl">${XS.map(
      (x) => {
        const d = MUSEUM_BY_NAME[String(x.n).toLowerCase()];
        const u = d ? picOf("Mineral", d[0]) : "";
        return `<div class="xc" style="--rc:${d ? RARITY_HEX[d[1]] : "#56616c"}">${u ? `<img src="${u}" alt="">` : ""}<span><b data-lx="l-936368">${escapeHtml(d ? d[0] : x.n)}</b>${d ? `<span class="gs">${gainSpans(d)}</span><small class="kgl">Max boost at ${d[2]} kg</small>` : ""}${x.note ? `<small class="xnote">${escapeHtml(x.note)}</small>` : ""}</span></div>`;
      },
    ).join("")}</div></div>`;
  h += notesHtml(b, "backup");
  h += `</div>`;
  SX.museum = h;
  h = "";
  // gear
  const cards = [];
  const tag = (h0, part) => (edit ? h0.replace('<div class="gc"', `<div class="gc" data-ed="${part}"`) : h0);
  const ph = (part, t, ico) =>
    edit
      ? `<div class="gc edgh" data-ed="${part}"><span class="ph">${ico}</span><div class="gt"><small>${t}</small><b>+ Add ${t.toLowerCase()}</b></div></div>`
      : "";
  if (b.charm.name || b.charm.note)
    cards.push(tag(gearCard({ t: "Charm" }, "Equipment", b.charm, notesHtml(b, "charm")), "charm"));
  else if (edit) cards.push(ph("charm", "Charm", ""));
  if (b.neck.name || b.neck.note)
    cards.push(tag(gearCard({ t: "Necklace" }, "Equipment", b.neck, notesHtml(b, "neck")), "neck"));
  else if (edit) cards.push(ph("neck", "Necklace", ""));
  h += `<div class="blk"><h3><span class="n">2</span>Equipment</h3>${notesHtml(b, "equip")}`;
  h += cards.length ? `<div class="gear">${cards.join("")}</div>` : "";
  {
    const rg = ringGrids(b);
    h += rg ? (edit ? `<div data-ed="rings">${rg}</div>` : rg) : addChip(edit, "rings", "Add rings");
    h += notesHtml(b, "rings") + notesHtml(b, "rings6");
  }
  if (!b.runes) h += addChip(edit, "runes", "Add runes");
  if (b.runes) {
    const rs = b.runes
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    h += `<h3 data-lx="l-b5c531">Runes</h3><div class="runes"${editAttr(edit, "runes")}>${rs
      .map((x) => {
        const parts = x.split("/").map((y) => y.trim());
        return `<span>${parts
          .map((p) => {
            const real = findItem("Rune", p);
            const u = real ? picOf("Rune", real) : "";
            return (u ? `<img src="${u}" alt="">` : "") + escapeHtml(p);
          })
          .join(' <i class="alt">or</i> ')}</span>`;
      })
      .join("")}</div>`;
  }
  h += notesHtml(b, "runes");
  // extra rows go last, after the rings and runes (same order as the text view)
  const xc = b.extras
    .filter((x) => x.label || x.name)
    .map((x) => tag(gearCard({ t: x.label || "Other", ico: "+" }, "Equipment", x), "extras"));
  if (xc.length) h += `<div class="gear" data-lx="l-d43169">${xc.join("")}</div>`;
  h += notesHtml(b, "extras");
  h += addChip(edit, "extras", xc.length ? "Add another row" : "Add a row (totems, potions, anything else)");
  h += `</div>`;
  SX.equip = h;
  h = "";
  // pan + shovel
  const tc = [];
  if (!(b.pan.name || b.pan.enchant || b.pan.trinket)) {
    if (edit) tc.push(ph("pan", "Pan", ""));
  } else
    tc.push(
      tag(
        gearCard(
          { t: "Pan" },
          "Pan",
          b.pan,
          `${b.pan.enchant ? `<span class="ex"><i>Enchant</i> ${escapeHtml(b.pan.enchant)}</span>` : ""}${b.pan.trinket ? `<span class="ex"><i>Trinket</i> ${escapeHtml(b.pan.trinket)}</span>` : ""}${notesHtml(b, "pan")}`,
        ),
        "pan",
      ),
    );
  if (b.shovel.name || b.shovel.enchant)
    tc.push(
      tag(
        gearCard(
          { t: "Shovel" },
          "Shovel",
          b.shovel,
          (b.shovel.enchant ? `<span class="ex"><i>Enchant</i> ${escapeHtml(b.shovel.enchant)}</span>` : "") +
            notesHtml(b, "shovel"),
        ),
        "shovel",
      ),
    );
  else if (edit) tc.push(ph("shovel", "Shovel", ""));
  if (tc.length)
    h += `<div class="blk"><h3><span class="n">3</span>Pan &amp; shovel</h3>${notesHtml(b, "tools")}<div class="gear">${tc.join("")}</div></div>`;
  SX.tools = h;
  h = h0 + joinSecs(b, SX, edit);
  if (b.author) h += `<p class="author"${editAttr(edit, "info")}>${escapeHtml(b.author)}</p>`;
  return colourStats(h + `</div>`);
}
function slotText(s, r, mod) {
  if (!s.m.length) return '<span class="dim">any mineral</span>';
  const one = (n, i) => {
    const om = ownModAt(s, i);
    if (n === "Any")
      return `<b>any ${escapeHtml(String(r || "").toLowerCase())} mineral</b>${om ? ` <span style="color:${modifierColor(om)}">${om === "None" ? "with no modifier" : "with " + escapeHtml(om)}</span>` : ""} <span class="gv">(only the modifier counts)</span>`;
    const d = MUSEUM_BY_NAME[n.toLowerCase()];
    const nm = d ? d[0] : n;
    const u = d ? picOf("Mineral", nm) : "";
    const g = d ? d[3].map(([st, v]) => `${st} ${formatMultiplier(v)}`).join(", ") : "";
    return `${u ? `<img src="${u}" alt="">` : ""}<span${d ? ` data-mineral="${escapeHtml(nm)}"` : ""}><b>${escapeHtml(nm)}</b></span>${om ? ` <span style="color:${modifierColor(om)}">${om === "None" ? "with no modifier" : "with " + escapeHtml(om)}</span>` : ""}${d ? ` <span class="gv">(${g}, needs ${d[2]} kg)</span>` : ""}`;
  };
  let t;
  if (s.m.length === 1) t = one(s.m[0], 0);
  else if (s.pick > 1) t = `pick ${Math.min(s.pick, s.m.length)}: ${s.m.map(one).join(", ")}`;
  else if (s.join === ">") t = s.m.map(one).join(" → if you don't have it, ");
  else t = s.m.map(one).join(' <span class="dim">or</span> ');
  return t + (s.mark ? ` <span class="mark">${escapeHtml(s.mark)}</span>` : "");
}
function textHTML(b0, edit) {
  const b = withAny(tidy(b0));
  const notes = b.notes
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const modT = (m) =>
    !m || m === "None" || m === "Any"
      ? "<b>any</b>"
      : `<b style="color:${modifierColor(m)}">${escapeHtml(m)}</b>`;
  let h = `<div class="sheet" data-rings="${b.split6 ? viewRings : ""}"><div class="bh"${editAttr(edit, "info")}>${b.pic ? `<img class="bpic" src="${b.pic}" alt="">` : ""}<div class="bht"><h1>${styledLine(b.name) || "Untitled build"}</h1>${b.subtitle ? `<p class="sub">${styledLine(b.subtitle)}</p>` : ""}</div></div>`;
  if (b.warning)
    h += `<div class="warnbox"${editAttr(edit, "info")}><span>${escapeHtml(b.warning)}</span></div>`;
  if (!notes.length && !b.warning)
    h += addChip(edit, "info", b.subtitle ? "Add a warning or notes" : "Add a subtitle, warning or notes");
  if (b.split6)
    h += `<div class="rtoggle" role="group" aria-label="Ring slots shown"><span>Ring slots:</span><button type="button" data-rings="8" aria-pressed="${viewRings === "8"}">8 rings</button><button type="button" data-rings="6" aria-pressed="${viewRings === "6"}">6 rings</button></div>`;
  h += `<div class="tx">`;
  const SX = {};
  const h0 = h;
  h = "";
  if (notes.length)
    h += `<section class="tsm"${editAttr(edit, "info")}><h2>Read this first</h2><ul>${notes.map((n) => `<li>${styledLine(n)}</li>`).join("")}</ul></section>`;
  SX.notes = h;
  h = "";
  h += `<section><h2><span class="n">1</span>Museum</h2>${notesHtml(b, "museum")}<p${editAttr(edit, "mod")}>Use ${[b.mod, ...equalMods(b)].map(modT).join(" or ")} modifier on every mineral${legacyFallbacks(b).length ? `; if you can't get it, use ${legacyFallbacks(b).map(modT).join(", then ")}` : ""}. Put these in each rarity:</p>${notesHtml(b, "mod")}<ul>`;
  ORDER.forEach((r) => {
    const sl = b.museum[r];
    const items = sl.map((s, i) => (covered(sl, i) ? null : [s, i])).filter(Boolean);
    h += `<li><span class="r" style="color:${rarityColor(r)}">${r}</span> <span class="dim">(${sl.length} slot${sl.length > 1 ? "s" : ""})</span><ol>${items.map(([s, i]) => `<li${editAttr(edit, `slot-${r}-${i}`)}>${slotText(s, r, b.mod)}</li>`).join("")}</ol>${notesHtml(b, "r:" + r)}</li>`;
  });
  h += `</ul>`;
  {
    const XS = (b.extra || []).filter((x) => x && x.n);
    if (!XS.length) h += addChip(edit, "extra", "Add backup minerals");
    if (XS.length)
      h += `<p${editAttr(edit, "extra")}>Backup minerals, if one is hard to get:</p><ul${editAttr(edit, "extra")}>${XS.map(
        (x) => {
          const d = MUSEUM_BY_NAME[String(x.n).toLowerCase()];
          return `<li><b${d ? ` style="color:${rarityColor(d[1])}"` : ""}>${escapeHtml(d ? d[0] : x.n)}</b>${d ? ` <span class="dim">(${d[1]})</span> ${d[3].map(([st, v]) => `${st} ${formatMultiplier(v)}`).join(", ")}, max boost at ${d[2]} kg` : ""}${x.note ? `, ${escapeHtml(x.note)}` : ""}</li>`;
        },
      ).join("")}</ul>`;
  }
  h += notesHtml(b, "backup");
  h += `</section>`;
  SX.museum = h;
  h = "";
  const nm = (kind, e) => {
    const real = e.name ? findItem(kind, e.name) : null;
    const u = real ? picOf(kind, real) : "";
    return (
      (u ? `<img src="${u}" alt="">` : "") +
      (e.mut ? `<span style="color:${mutationColor(e.mut)}">${escapeHtml(e.mut)}</span> ` : "") +
      `<b>${escapeHtml(e.name)}</b>`
    );
  };
  const nt = (n) => (n ? ` <span class="dim">${styledLines(n)}</span>` : "");
  const eq = [];
  const ad = (part, t) => (edit ? { h: `<span class="edadd in">+ ${t}</span>`, p: part } : null);
  if (b.charm.name || b.charm.note)
    eq.push({
      h: `Charm: ${nm("Equipment", b.charm)}${nt(b.charm.note)}${notesHtml(b, "charm")}`,
      p: "charm",
    });
  else eq.push(ad("charm", "Add a charm"));
  if (b.neck.name || b.neck.note)
    eq.push({
      h: `Necklace: ${nm("Equipment", b.neck)}${nt(b.neck.note)}${notesHtml(b, "neck")}`,
      p: "neck",
    });
  else eq.push(ad("neck", "Add a necklace"));
  const rings = (list, label, rs) => {
    const xs = list.filter((x) => x.name || x.note);
    if (xs.length)
      eq.push({
        h: `${label}:<ul>${xs.map((x) => `<li>${x.count ? `<b>${escapeHtml(x.count)}</b> ` : ""}${nm("Equipment", x)}${nt(x.note)}</li>`).join("")}</ul>${notesHtml(b, rs === "6" ? "rings6" : "rings")}`,
        rs,
        p: "rings",
      });
    return xs.length;
  };
  let nr = 0;
  if (b.split6) {
    nr += rings(b.rings, "Rings (8 ring slots)", "8");
    nr += rings(b.rings6 || [], "Rings (6 ring slots)", "6");
  } else nr += rings(b.rings, "Rings", "");
  if (!nr) eq.push(ad("rings", "Add rings"));
  if (b.runes) eq.push({ h: `Runes: <b>${escapeHtml(b.runes)}</b>${notesHtml(b, "runes")}`, p: "runes" });
  else eq.push(ad("runes", "Add runes"));
  b.extras
    .filter((x) => x.label || x.name)
    .forEach((x) =>
      eq.push({ h: `${escapeHtml(x.label || "Other")}: ${nm("Equipment", x)}${nt(x.note)}`, p: "extras" }),
    );
  {
    const xi = eq.filter((x) => x && x.p === "extras");
    if (xi.length) xi[xi.length - 1].h += notesHtml(b, "extras");
  }
  eq.push(ad("extras", "Add a row (totems, potions, anything else)"));
  const EQ = eq.filter(Boolean);
  h += `<section><h2><span class="n">2</span>Equipment</h2>${notesHtml(b, "equip")}${EQ.length ? `<ul>${EQ.map((x) => `<li${x.rs ? ` data-rs="${x.rs}"` : ""}${editAttr(edit, x.p)}>${x.h}</li>`).join("")}</ul>` : '<p class="dim">No equipment yet.</p>'}</section>`;
  SX.equip = h;
  h = "";
  const tl = [];
  if (!(b.pan.name || b.pan.enchant) && edit)
    tl.push(`<span class="edadd in" data-ed="pan">+ Add a pan</span>`);
  if (!(b.shovel.name || b.shovel.enchant) && edit)
    tl.push(`<span class="edadd in" data-ed="shovel">+ Add a shovel</span>`);
  if (b.pan.name || b.pan.enchant)
    tl.push(
      `Pan: ${nm("Pan", b.pan)}${b.pan.enchant ? ` with the <b>${escapeHtml(b.pan.enchant)}</b> enchant` : ""}${b.pan.trinket ? ` and the <b>${escapeHtml(b.pan.trinket)}</b> trinket` : ""}${nt(b.pan.note)}${notesHtml(b, "pan")}`,
    );
  if (b.shovel.name || b.shovel.enchant)
    tl.push(
      `Shovel: ${nm("Shovel", b.shovel)}${b.shovel.enchant ? ` with the <b>${escapeHtml(b.shovel.enchant)}</b> enchant` : ""}${nt(b.shovel.note)}${notesHtml(b, "shovel")}`,
    );
  if (tl.length)
    h += `<section><h2><span class="n">3</span>Pan &amp; shovel</h2>${notesHtml(b, "tools")}<ul>${tl.map((x) => `<li${edit ? ` data-ed="${/^Pan:/.test(x) ? "pan" : /^Shovel:/.test(x) ? "shovel" : (x.match(/data-ed="(\w+)"/) || [])[1]}"` : ""}>${x}</li>`).join("")}</ul></section>`;
  SX.tools = h;
  h = h0 + joinSecs(b, SX, edit);
  h += `</div>${b.author ? `<p class="author"${editAttr(edit, "info")}>${escapeHtml(b.author)}</p>` : ""}</div>`;
  return colourStats(h);
}
// ---------- the build as plain text: shown in "Edit as text", read back on every change ----------
// One line per thing. Museum slots are split with " | "; a slot lists choices with " or ", " > " (best first) or "pick 2: A, B".
// Equipment: Name (Mutation) // note. Rings start with "- " and an optional count like "5×".
const TEXT_SECTIONS = ["Museum", "Equipment", "Pan & shovel"];
const equipmentText = (e) =>
  `${e.name || ""}${e.mut ? ` (${e.mut})` : ""}${e.note ? ` // ${e.note}` : ""}`.trim();
function slotTxt(s) {
  if (!s.m.length) return "-";
  const M = s.m.map((n, i) => {
    const o = ownModAt(s, i);
    return n + (o ? ` (${o})` : "");
  });
  let t =
    M.length === 1
      ? M[0]
      : s.pick > 1
        ? `pick ${Math.min(s.pick, M.length)}: ${M.join(", ")}`
        : M.join(s.join === ">" ? " > " : " or ");
  return t + (s.mark ? ` [${s.mark}]` : "");
}
function toText(b) {
  const L = [];
  const AN = (k) => noteLines(b, k).forEach((x) => L.push("-- " + x));
  const has = (k) => noteLines(b, k).length > 0;
  L.push("Title: " + (b.name || ""));
  if (b.subtitle) L.push("Subtitle: " + b.subtitle);
  if (b.warning) L.push("Warning: " + b.warning);
  if (b.author) L.push("Author: " + b.author);
  const notes = String(b.notes || "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  if (notes.length) {
    L.push("Notes:");
    notes.forEach((n) => L.push("- " + n));
  }
  L.push("", "Museum");
  AN("museum");
  L.push("Modifier: " + [b.mod || "Any", ...equalMods(b)].join(" or "));
  if (legacyFallbacks(b).length) L.push("Fallbacks: " + legacyFallbacks(b).join(", "));
  if (b.emptyAny) L.push("Empty slots: Any");
  AN("mod");
  ORDER.forEach((r) => {
    const sl = b.museum[r] || [];
    L.push(
      `${r}: ` +
        sl
          .map((s, i) => (covered(sl, i) ? null : slotTxt(s)))
          .filter((x) => x !== null)
          .join(" | "),
    );
    AN("r:" + r);
  });
  const XS = (b.extra || []).filter((x) => x && x.n);
  if (XS.length || has("backup")) L.push("Backup: " + XS.map((x) => x.n).join(", "));
  AN("backup");
  L.push("", "Equipment");
  AN("equip");
  if (b.charm.name || b.charm.note || has("charm")) L.push("Charm: " + equipmentText(b.charm));
  AN("charm");
  if (b.neck.name || b.neck.note || has("neck")) L.push("Necklace: " + equipmentText(b.neck));
  AN("neck");
  const rl = (head, list, k) => {
    const xs = (list || []).filter((x) => x.name || x.note);
    if (!xs.length && !has(k)) return;
    L.push(head);
    AN(k);
    xs.forEach((x) => {
      const nl = String(x.note || "").split("\n");
      L.push(
        "- " +
          (x.count ? String(x.count).trim() + " " : "") +
          equipmentText(Object.assign({}, x, { note: nl[0] })),
      );
      nl.slice(1).forEach((l) => L.push("-- " + l));
    });
  };
  if (b.split6) {
    rl("Rings (8 slots):", b.rings, "rings");
    rl("Rings (6 slots):", b.rings6, "rings6");
  } else rl("Rings:", b.rings, "rings");
  if (b.runes || has("runes")) L.push("Runes: " + (b.runes || ""));
  AN("runes");
  (b.extras || [])
    .filter((x) => x.label || x.name)
    .forEach((x) => L.push(`Extra: ${x.label || "Other"} = ` + equipmentText(x)));
  AN("extras");
  L.push("", "Pan & shovel");
  AN("tools");
  if (b.pan.name || b.pan.enchant || b.pan.trinket || has("pan"))
    L.push(
      "Pan: " +
        [
          b.pan.name || "",
          b.pan.enchant ? "enchant " + b.pan.enchant : "",
          b.pan.trinket ? "trinket " + b.pan.trinket : "",
        ]
          .filter(Boolean)
          .join("; ") +
        (b.pan.note ? " // " + b.pan.note : ""),
    );
  AN("pan");
  if (b.shovel.name || b.shovel.enchant || has("shovel"))
    L.push(
      "Shovel: " +
        [b.shovel.name || "", b.shovel.enchant ? "enchant " + b.shovel.enchant : ""]
          .filter(Boolean)
          .join("; ") +
        (b.shovel.note ? " // " + b.shovel.note : ""),
    );
  AN("shovel");
  if (Array.isArray(b.order)) L.push("", "Section order: " + secOrder(b).join(", "));
  return L.join("\n");
}
// ---------- only real things in a build ----------
// the real name for what was typed in a gear, enchant, trinket or rune box ("" when there's no such thing). "A / B", "A | B" and
// "A or B" are fine when every part is real, and so is "Any …". list is the box's suggestion list (SUGGEST_LISTS)
function realName(list, v) {
  v = String(v || "").trim();
  if (!v) return "";
  if (/^any\b/i.test(v) || /^none$/i.test(v)) return v;
  const E = gameData.ench || {},
    all = SUGGEST_LISTS[list]()
      .filter((n) => n !== "Clear")
      .concat(
        list === "dl-panen"
          ? (E.pan || []).map((e) => e.n)
          : list === "dl-shen"
            ? (E.shovel || []).map((e) => e.n)
            : list === "dl-shovel"
              ? ["Rusty Shovel"]
              : [],
      );
  const one = (p) => {
    const t = normalizeName(p);
    if (!t) return null;
    const L = all.map((n) => [n, normalizeName(n)]);
    // a pan or shovel can go by its short name ("Pharaoh's"), which is kept as typed
    if (L.some(([, y]) => y === t + "pan" || y === t + "shovel")) return p.trim();
    return (L.find(([, y]) => y === t) || (t.length > 3 && L.find(([, y]) => y.startsWith(t))) || [null])[0];
  };
  const whole = one(v);
  if (whole) return whole;
  const bits = v.split(/(\s*[|/]\s*|\s+or\s+)/i);
  if (bits.length < 3) return "";
  const out = bits.map((p, i) => (i % 2 ? p : /^any\b/i.test(p.trim()) ? p.trim() : one(p)));
  return out.some((x) => !x) ? "" : out.join("");
}
// ring counts: "3", "3×" or "3/2" (8 and 6 slots), 8 at most
function realCount(v) {
  const s = String(v || "").replace(/[\s×x]/gi, ""),
    m = s.match(/^(\d{1,3})(?:\/(\d{1,3}))?$/);
  if (!m) return "";
  const c = (x) => Math.min(8, +x),
    a = c(m[1]),
    b = m[2] == null ? null : c(m[2]);
  if (!a && !b) return "";
  return a + (b == null ? "" : "/" + b) + (/[×x]/i.test(v) ? "×" : "");
}
// the museum: each mineral in one slot only (a slot may still list one mineral with two modifiers). all=true also takes out
// names that aren't museum minerals or belong to another rarity. Returns what was taken out
function cleanMuseum(b, all) {
  const out = [];
  ORDER.forEach((r) => {
    const used = new Set();
    b.museum[r].forEach((s) => {
      const here = new Set();
      const keep = s.m.map((n) => {
        if (n === "Any") return true;
        const d = MUSEUM_BY_NAME[n.toLowerCase()];
        if (all && !d) {
          out.push(`${n.slice(0, 40)} isn't a museum mineral`);
          return false;
        }
        if (all && d[1] !== r) {
          out.push(`${d[0]} is ${d[1]}, not ${r}`);
          return false;
        }
        const k = n.toLowerCase();
        if (used.has(k)) {
          out.push(`${n} is in two ${r} slots`);
          return false;
        }
        here.add(k);
        return true;
      });
      here.forEach((k) => used.add(k));
      if (keep.every(Boolean)) return;
      s.m = s.m.filter((_, i) => keep[i]);
      if (s.uo) s.uo = s.uo.filter((_, i) => keep[i]);
      const was = s.pick || 1;
      s.pick = Math.max(1, Math.min(was, s.m.length || 1));
      if ((s.span || 1) > 1 && was > 1) s.span = s.pick;
    });
  });
  return out;
}
const GEAR = [
  ["charm", "name", "dl-charm"],
  ["neck", "name", "dl-neck"],
  ["pan", "name", "dl-pan"],
  ["pan", "enchant", "dl-panen"],
  ["pan", "trinket", "dl-trinket"],
  ["shovel", "name", "dl-shovel"],
  ["shovel", "enchant", "dl-shen"],
];
// everything a build names that doesn't exist is taken out (text, shared links and imported files). Returns what was taken out
function cleanNames(b) {
  const out = cleanMuseum(b, true);
  const fix = (o, k, l) => {
    const v = String(o[k] || "").trim();
    if (!v) return;
    const n = realName(l, v);
    if (!n) out.push(`${v.slice(0, 40)} isn't in the game`);
    o[k] = n;
  };
  GEAR.forEach(([p, k, l]) => fix(b[p], k, l));
  b.rings.concat(b.rings6 || []).forEach((x) => {
    fix(x, "name", "dl-ring");
    if (x.count) x.count = realCount(x.count);
  });
  {
    const R = String(b.runes || "")
        .split(/\s*,\s*/)
        .filter(Boolean),
      seen = new Set(),
      ok = [];
    R.forEach((x) => {
      const n = realName("dl-rune", x);
      if (!n) {
        out.push(`${x.slice(0, 40)} isn't a rune`);
        return;
      }
      if (!/^(any|none)/i.test(n) && seen.has(n)) {
        out.push(`${n} is in two rune slots`);
        return;
      }
      seen.add(n);
      ok.push(n);
    });
    if (ok.length !== R.length || ok.some((x, i) => x !== R[i])) {
      b.runes = ok.slice(0, 5).join(", ");
      b.runeSlots = undefined;
      ringSlotCount(b);
    }
  }
  {
    const seen = new Set();
    b.extra = (b.extra || []).filter((x) => {
      const d = MUSEUM_BY_NAME[String(x.n).toLowerCase()];
      if (!d) {
        out.push(`${String(x.n).slice(0, 40)} isn't a museum mineral`);
        return false;
      }
      if (seen.has(d[0])) return false;
      seen.add(d[0]);
      x.n = d[0];
      return true;
    });
  }
  return out;
}
const outTxt = (l) =>
  l.length
    ? `Left out: ${[...new Set(l)].slice(0, 3).join(", ")}${new Set(l).size > 3 ? ` and ${new Set(l).size - 3} more` : ""}`
    : "";
// a build from a file or from this browser's storage, with every part the right kind of thing, so a broken one can't break the page
function tidyBuild(o) {
  const b = blankBuild();
  if (!o || typeof o !== "object") return b;
  const str = (v, n) =>
    typeof v === "string" ? v.slice(0, n || 300) : typeof v === "number" ? String(v) : "";
  const arr = (v, n) => (Array.isArray(v) ? v : []).slice(0, n),
    obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
  const mod = (v) => keyIgnoringCase(MODS, str(v)) || "",
    eq = (v, keys) => {
      v = obj(v);
      const r = {};
      keys.forEach(
        (k) =>
          (r[k] =
            k === "mut"
              ? keyIgnoringCase(MUTATION_HEX, str(v.mut)) || ""
              : str(v[k], k === "note" ? 2000 : 120)),
      );
      return r;
    };
  if (/^[\w-]{1,40}$/.test(o.id || "")) b.id = o.id;
  b.name = str(o.name);
  ["subtitle", "warning", "author"].forEach((k) => (b[k] = str(o[k])));
  b.notes = str(o.notes, 20000);
  b.mod = mod(o.mod) || "Any";
  if (typeof o.modFallback === "string") b.modFallback = mod(o.modFallback);
  if (Array.isArray(o.modFallbacks)) b.modFallbacks = arr(o.modFallbacks, 15).map(mod);
  if (Array.isArray(o.modEq)) b.modEq = arr(o.modEq, 15).map(mod);
  b.emptyAny = !!o.emptyAny;
  b.split6 = !!o.split6;
  b.updated = +o.updated || Date.now();
  if (
    typeof o.pic === "string" &&
    o.pic.length < 2e6 &&
    /^data:image\/(png|jpeg|webp|gif);base64,[\w+/=]+$/.test(o.pic)
  )
    b.pic = o.pic;
  const mu = obj(o.museum);
  ORDER.forEach(
    (r) =>
      (b.museum[r] = b.museum[r].map((s0, i) => {
        const s = obj(arr(mu[r], 3)[i]),
          t = Object.assign({}, s0, {
            m: arr(s.m, 40)
              .map((x) => str(x, 60).trim())
              .filter(Boolean),
            join: s.join === ">" ? ">" : "|",
            mark: str(s.mark, 60),
          });
        const int = (v, h) => Math.max(1, Math.min(h, Math.round(+v) || 1));
        t.pick = int(s.pick, Math.max(1, Math.min(t.m.length, SLOTS[r] - i)));
        t.span = int(s.span, SLOTS[r] - i);
        if (s.multi) t.multi = true;
        const u = {};
        Object.entries(obj(s.u))
          .slice(0, 40)
          .forEach(([k, v]) => {
            if (mod(v)) u[k] = mod(v);
          });
        if (Object.keys(u).length) t.u = u;
        if (Array.isArray(s.uo) && s.uo.length === t.m.length) t.uo = s.uo.map(mod);
        return t;
      })),
  );
  b.charm = eq(o.charm, ["mut", "name", "note"]);
  b.neck = eq(o.neck, ["mut", "name", "note"]);
  b.pan = eq(o.pan, ["name", "enchant", "trinket", "note"]);
  b.shovel = eq(o.shovel, ["name", "enchant", "note"]);
  const rk = ["count", "mut", "name", "note"];
  b.rings = arr(o.rings, 30).map((x) => eq(x, rk));
  if (!b.rings.length) b.rings = [eq({}, rk)];
  b.rings6 = arr(o.rings6, 30).map((x) => eq(x, rk));
  b.extras = arr(o.extras, 30).map((x) => eq(x, ["label", "mut", "name", "note"]));
  b.extra = arr(o.extra, 60)
    .map((x) => ({ n: str(obj(x).n, 60), note: str(obj(x).note, 200) }))
    .filter((x) => x.n);
  b.runes = str(o.runes);
  if (Array.isArray(o.runeSlots)) b.runeSlots = Array.from({ length: 5 }, (_, i) => str(o.runeSlots[i]));
  b.anotes = {};
  Object.entries(obj(o.anotes))
    .slice(0, 40)
    .forEach(([k, v]) => (b.anotes[k] = str(v, 4000)));
  if (Array.isArray(o.order)) b.order = o.order.filter((k) => SECTIONS.includes(k));
  cleanMuseum(b);
  return b;
}
const keyIgnoringCase = (obj, v) =>
  Object.keys(obj).find((k) => k.toLowerCase() === String(v).trim().toLowerCase());
const mineralName = (v) => {
  v = String(v).trim();
  if (/^any$/i.test(v)) return "Any";
  const d = MUSEUM_BY_NAME[v.toLowerCase()];
  return d ? d[0] : v;
};
function parseEquipment(t) {
  const e = { name: "", mut: "", note: "" };
  let s = String(t);
  const ni = s.indexOf("//");
  if (ni >= 0) {
    e.note = s.slice(ni + 2).trim();
    s = s.slice(0, ni);
  }
  const m = s.match(/\(([^)]*)\)\s*$/);
  if (m) {
    const k = keyIgnoringCase(MUTATION_HEX, m[1]);
    if (k) {
      e.mut = k;
      s = s.slice(0, m.index);
    }
  }
  e.name = s.trim();
  return e;
}
function parseSlot(t) {
  const s = { m: [], pick: 1, join: "|", mark: "", span: 1 };
  t = String(t).trim();
  const mk = t.match(/\[([^\]]*)\]\s*$/);
  if (mk) {
    s.mark = mk[1].trim();
    t = t.slice(0, mk.index).trim();
  }
  if (!t || t === "-") return s;
  const pk = t.match(/^pick\s*(\d+)\s*:\s*(.*)$/i);
  // "Diamond (Perfect)": that mineral's own modifier
  const uo = [];
  const one = (v) => {
    v = String(v).trim();
    const m = v.match(/\(([^)]*)\)\s*$/);
    const k = m ? keyIgnoringCase(MODS, m[1]) : null;
    const n = mineralName(k ? v.slice(0, m.index) : v);
    if (n) {
      uo.push(k || "");
      if (k && !(s.u && s.u[n])) (s.u = s.u || {})[n] = k;
    }
    return n;
  };
  if (pk) {
    s.m = pk[2].split(",").map(one).filter(Boolean);
    s.pick = Math.max(1, Math.min(+pk[1], s.m.length || 1));
  } else if (t.includes(">")) {
    s.m = t.split(">").map(one).filter(Boolean);
    s.join = ">";
  } else
    s.m = t
      .split(/\s+or\s+/i)
      .map(one)
      .filter(Boolean);
  // a mineral listed more than once keeps each modifier by position
  if (new Set(s.m).size < s.m.length && uo.some(Boolean)) s.uo = uo.slice(0, s.m.length);
  s.multi = s.m.length > 1;
  return s;
}
function fromText(txt, old) {
  const b = blankBuild(old.name);
  b.id = old.id;
  b.pic = old.pic;
  b.rings = [];
  b.anotes = {};
  const bad = [];
  let ctx = null,
    area = null,
    lastRing = null;
  const notes = [];
  const R = {};
  String(txt)
    .split("\n")
    .forEach((raw, ln) => {
      const line = raw.trim();
      if (!line) return;
      let m;
      if (!/^--/.test(line) && !(/^-\s*/.test(line) && ctx)) lastRing = null;
      if (TEXT_SECTIONS.some((x) => x.toLowerCase() === line.toLowerCase())) {
        ctx = null;
        area = { museum: "museum", equipment: "equip", "pan & shovel": "tools" }[line.toLowerCase()];
        return;
      }
      // "-- note": a note under the area just above
      if (/^--/.test(line)) {
        const v = line.replace(/^--\s*/, "");
        if (lastRing) {
          lastRing.note = (lastRing.note ? lastRing.note + "\n" : "") + v;
          return;
        }
        if (!area) {
          bad.push(ln + 1);
          return;
        }
        b.anotes[area] = (b.anotes[area] ? b.anotes[area] + "\n" : "") + v;
        return;
      }
      if (/^-\s*/.test(line) && ctx) {
        const v = line.replace(/^-\s*/, "");
        if (ctx === "notes") notes.push(v);
        else {
          const c = v.match(/^(\d+(?:\/\d+)?\s*[×x]?)\s+(.*)$/i);
          const e = parseEquipment(c ? c[2] : v);
          e.count = c ? c[1].replace(/\s+/g, "").replace(/x$/i, "×") : "";
          (ctx === "r6" ? (b.rings6 = b.rings6 || []) : b.rings).push(e);
          lastRing = e;
        }
        return;
      }
      if (!(m = line.match(/^([^:]+?):\s*(.*)$/))) {
        bad.push(ln + 1);
        return;
      }
      const k = m[1].trim().toLowerCase(),
        v = m[2].trim();
      ctx = null;
      area = ["modifier", "fallbacks", "fallback", "empty slots"].includes(k)
        ? "mod"
        : keyIgnoringCase(SLOTS, k)
          ? "r:" + keyIgnoringCase(SLOTS, k)
          : k === "necklace"
            ? "neck"
            : k === "extra"
              ? "extras"
              : k === "rings" || k === "rings (8 slots)"
                ? "rings"
                : k === "rings (6 slots)"
                  ? "rings6"
                  : ["backup", "charm", "runes", "pan", "shovel"].includes(k)
                    ? k
                    : null;
      if (k === "title") b.name = v;
      else if (k === "subtitle") b.subtitle = v;
      else if (k === "warning") b.warning = v;
      else if (k === "author") b.author = v;
      else if (k === "notes") {
        ctx = "notes";
        if (v) notes.push(v);
      } else if (k === "modifier") {
        const L = v
          .split(/\s+or\s+|\s*\/\s*/i)
          .map((x) => keyIgnoringCase(MODS, x))
          .filter(Boolean);
        b.mod = L[0] || "Any";
        b.modEq = L.slice(1).filter((m) => m !== "Any" && m !== "None" && m !== b.mod);
      } else if (k === "fallbacks" || k === "fallback")
        setFallbacks(
          b,
          v
            .split(",")
            .map((x) => keyIgnoringCase(MODS, x))
            .filter((x) => x && x !== "Any" && x !== "None"),
        );
      else if (k === "empty slots") b.emptyAny = /any/i.test(v);
      else if (keyIgnoringCase(SLOTS, k)) {
        const r = keyIgnoringCase(SLOTS, k);
        const parts = v.split("|").map((x) => x.trim());
        const out = [];
        let pi = 0;
        // slots fill left to right; "pick N" takes N squares, "~" merges into the slot before
        while (out.length < SLOTS[r]) {
          const p = parts[pi++] ?? "-";
          if (p === "~" && out.length) {
            const own = out.findLastIndex((x) => !x._cov);
            out[own].span = (out[own].span || 1) + 1;
            out.push({ m: [], pick: 1, join: "|", mark: "", span: 1, _cov: 1 });
            continue;
          }
          const sl = parseSlot(p);
          const n = Math.max(1, Math.min(sl.pick || 1, SLOTS[r] - out.length));
          sl.span = n;
          out.push(sl);
          for (let k2 = 1; k2 < n; k2++) out.push({ m: [], pick: 1, join: "|", mark: "", span: 1, _cov: 1 });
        }
        out.forEach((x) => delete x._cov);
        R[r] = out;
      } else if (k === "backup")
        b.extra = v
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean)
          .map((n) => {
            const d = MUSEUM_BY_NAME[n.toLowerCase()];
            const nm = d ? d[0] : n;
            const o = (old.extra || []).find((x) => x.n.toLowerCase() === nm.toLowerCase());
            return { n: nm, note: o ? o.note : "" };
          });
      else if (k === "charm") b.charm = parseEquipment(v);
      else if (k === "necklace") b.neck = parseEquipment(v);
      else if (k === "rings" || k === "rings (8 slots)") ctx = "r8";
      else if (k === "rings (6 slots)") {
        ctx = "r6";
        b.split6 = true;
      } else if (k === "runes") {
        b.runes = v;
        b.runeSlots = undefined;
        ringSlotCount(b);
      } else if (k === "extra") {
        const i = v.indexOf("=");
        const e = parseEquipment(i >= 0 ? v.slice(i + 1) : v);
        e.label = i >= 0 ? v.slice(0, i).trim() : "";
        b.extras.push(e);
      } else if (k === "pan" || k === "shovel") {
        let s = v,
          note = "";
        const ni = s.indexOf("//");
        if (ni >= 0) {
          note = s.slice(ni + 2).trim();
          s = s.slice(0, ni);
        }
        const ps = s.split(";").map((x) => x.trim());
        const o = { name: "", enchant: "", note };
        if (k === "pan") o.trinket = "";
        ps.forEach((p, i) => {
          const em = p.match(/^enchant\s+(.*)$/i),
            tm = p.match(/^trinket\s+(.*)$/i);
          if (em) o.enchant = em[1];
          else if (tm && k === "pan") o.trinket = tm[1];
          else if (i === 0) o.name = p;
        });
        b[k] = o;
      } else if (k === "section order") {
        b.order = v
          .split(",")
          .map((x) => x.trim().toLowerCase())
          .filter((x) => SECTIONS.includes(x));
      } else bad.push(ln + 1);
    });
  ORDER.forEach((r) => {
    if (R[r]) b.museum[r] = R[r];
  });
  b.notes = notes.join("\n");
  if (!b.rings.length) b.rings = [{ count: "", mut: "", name: "", note: "" }];
  if (!b.split6) b.rings6 = [];
  return { b, bad, out: cleanNames(b) };
}
let viewRings = "8";
try {
  const v = localStorage.getItem("pbs-rings");
  if (v === "6" || v === "8") viewRings = v;
} catch (e) {}
function renderSheet() {
  document
    .querySelectorAll(".vtoggle [data-view]")
    .forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.view === viewMode)));
  const el = document.getElementById("sheet");
  if (SHARED) {
    const vm = viewMode;
    viewMode = "table";
    const sh = sheetHTML(SHARED.b, false);
    viewMode = vm;
    el.innerHTML = `<div class="shbar" role="region" aria-label="${SHARED.feat ? "Featured build" : "Shared build"}"><div><b>${SHARED.feat ? "Featured build: " + escapeHtml(SHARED.feat) : "Someone shared this build with you"}</b><span>${SHARED.feat ? "Copy it to keep it and change it, or load it straight into My setup." : "It isn't saved yet. Copy it to keep it and change it, or load it straight into My setup."}</span></div><div class="shbtns"><button type="button" class="btn sm primary" id="shCopy">Copy to my builds</button><button type="button" class="btn sm" id="shCalc">Open in My setup</button><button type="button" class="btn sm" id="shX">Close</button></div></div>${sh}`;
    return;
  }
  if (viewMode === "tut") {
    const tb = fromText(TUT_TEXT, blankBuild()).b;
    const vm = viewMode;
    viewMode = "table";
    const sh = sheetHTML(tb, false);
    viewMode = vm;
    el.innerHTML = `<div class="tutbar"><b>Tutorial</b><span>A small example build. The left is what you'd write in Edit as text, the right is the sheet it makes. Nothing here changes your builds.</span><button type="button" class="btn sm primary" id="tutCopy">Make a copy to edit</button><button type="button" class="btn sm" id="tutTxt">Copy the text</button></div><div class="txed"><div class="txl"><textarea id="tutIn" readonly spellcheck="false" aria-label="The tutorial build as text">${escapeHtml(TUT_TEXT)}</textarea><details class="tutfmt"><summary>All colours, styles and text rules</summary>${fmtHelp()}</details></div><div class="txr">${sh}</div></div>`;
    fitTextarea(document.getElementById("tutIn"));
    return;
  }
  if (viewMode !== "edit") {
    el.innerHTML = sheetHTML(currentBuild(), true);
    return;
  }
  // edit as text: the text box stays put while you type; only the sheet beside it is redrawn
  const ta = document.getElementById("txIn");
  if (!ta) {
    el.innerHTML = `<div class="txed"><div class="txl"><div class="txbar"><button type="button" class="btn sm" id="txCopy">Copy</button><button type="button" class="btn sm" id="txPaste" title="Make a new build from text you've copied">Paste as new build</button><span class="txmsg" id="txMsg" aria-live="polite"></span></div><textarea id="txIn" spellcheck="false" aria-label="The build as text"></textarea><p class="txhelp">Change any line and the sheet follows. Museum slots are split with <code>|</code>; list choices with <code>or</code>, <code>&gt;</code> (best first) or <code>pick 2: A, B</code>; <code>Any</code> keeps just the modifier, <code>-</code> leaves it empty. Equipment: <code>Name (Mutation) // note</code>. Rings: <code>- 5× Sun's Gift (Sunforged)</code>. Put <code>-- your note</code> under any heading, rarity row or item to add notes there. Style a note by starting it with capitals: <code>RED BIG BOLD</code>, <code>OUTLINE</code>, <code>HIGHLIGHT</code>, <code>GLOW</code>, <code>ITALIC</code>…</p>${fmtHelp()}</div><div class="txr" id="txR"></div></div>`;
    document.getElementById("txIn").value = toText(currentBuild());
  } else if (document.activeElement !== ta) ta.value = toText(currentBuild());
  document.getElementById("txR").innerHTML = sheetHTML(currentBuild(), false);
  fitTextarea(document.getElementById("txIn"));
}
// formatting helper under the text box: every style and colour drawn in its own look; hover explains, click adds it to the current line
const FORMAT_HELP = {
  BOLD: "Heavy, thick text",
  ITALIC: "Slanted text",
  UNDERLINE: "A line under the text",
  STRIKE: "Crossed out, e.g. old advice",
  BIG: "Bigger text",
  HUGE: "Much bigger text, for headings",
  SMALL: "Smaller text, for fine print",
  CAPS: "Turns the line into capitals",
  GLOW: "A glow around the text",
  OUTLINE: "A rounded box around the line",
  HIGHLIGHT:
    "Marks the line like a highlighter, in its colour (your theme's accent colour if no colour is set)",
  FADED: "Dimmed, for optional tips",
};
const FORMAT_SYNTAX = [
  ["- line", "A note line, under Notes:"],
  [
    "-- note",
    "A note under the line above it: a heading, rarity row or item. Right under a ring, it goes on that ring; right under Rings:, it's for all the rings",
  ],
  ["// note", "A note on one item, at the end of its line"],
  ["A | B | C", "Museum slots in a rarity row, left to right"],
  ["A or B", "Any one of these in that slot"],
  ["A > B", "Best first, then the next"],
  ["pick 2: A, B, C", "Put two of these in"],
  ["Any", "Any mineral: only the modifier counts"],
  ["Diamond (Perfect)", "That mineral uses its own modifier instead of the build's. (None) for no modifier"],
  ["-", "Leave the slot empty"],
  ["[note]", "A short label on a museum slot"],
  ["Name (Mutation)", "Equipment with a mutation, e.g. Sun's Gift (Sunforged)"],
  ["- 5× Name", "A ring and how many of it"],
  ["#ff8800", "Any colour by hex code, at the start of a line"],
  ["[red] [big]", "Brackets work in any case"],
];
function fmtHelp() {
  const chip = (w, desc) =>
    `<button type="button" class="fchip" data-ins="${w} " title="${escapeHtml(desc)}, click to add it to this line, or take it off if it's already there">${styledLine(w + " " + (w.length > 2 ? w[0] + w.slice(1).toLowerCase() : w))}</button>`;
  return `<div class="fmt"><div class="fmth"><b>Formatting</b><span>Write these in capitals at the start of a line, and mix them: <code>RED BIG BOLD …</code>. Put the cursor on a line: the ones it already has light up. Click one to add it, click a lit one to take it off. Hover for what they do.</span></div>
  <div class="fgrp"><small>Styles</small>${Object.keys(FORMAT_HELP)
    .map((w) => chip(w, FORMAT_HELP[w]))
    .join("")}</div>
  <div class="fgrp"><small>Colours</small>${Object.keys(LINE_COLORS)
    .filter((k) => k !== "grey")
    .map((k) => chip(k.toUpperCase(), "Colours the line " + k))
    .join("")}</div>
  <details class="fsyn"><summary>Build text cheat sheet</summary><dl>${FORMAT_SYNTAX.map(([a, b]) => `<dt><code>${escapeHtml(a)}</code></dt><dd>${escapeHtml(b)}</dd>`).join("")}</dl></details></div>`;
}
// formatting chips follow the line the cursor is on: words already on it are lit; clicking toggles one on or off
// (a colour replaces the line's colour). Edits go through the browser's own text editing, so Ctrl+Z in the box undoes them.
const LINE_PREFIX_RE = /^(--?\s*|[A-Za-z &()0-9]+:\s*(?:.*\/\/\s*)?)/;
function currentLine(ta) {
  const v = ta.value,
    p = ta.selectionStart ?? 0;
  const ls = v.lastIndexOf("\n", p - 1) + 1;
  let le = v.indexOf("\n", p);
  if (le < 0) le = v.length;
  const line = v.slice(ls, le);
  const pre = (line.match(LINE_PREFIX_RE) || [""])[0];
  const toks = [];
  let at = pre.length,
    m,
    n = 0;
  while (n++ < 8 && (m = line.slice(at).match(LINE_STYLE_RE)) && (!m[1] || m[1] === m[1].toUpperCase())) {
    toks.push({ w: (m[1] || m[2] || m[3] || "").toUpperCase(), s: ls + at, e: ls + at + m[0].length });
    at += m[0].length;
  }
  return { start: ls + pre.length, toks, p };
}
const isColorWord = (w) => !!LINE_COLORS[w.toLowerCase()] || /^#/.test(w);
function drawFormatChips() {
  const ta = document.getElementById("txIn");
  if (!ta) return;
  const on = document.activeElement === ta ? new Set(currentLine(ta).toks.map((t) => t.w)) : new Set();
  document.querySelectorAll(".fchip").forEach((c) => {
    const w = c.dataset.ins.trim();
    const x = on.has(w);
    c.classList.toggle("on", x);
    c.setAttribute("aria-pressed", String(x));
  });
}
function editText(ta, a, b, text) {
  ta.focus();
  ta.setSelectionRange(a, b);
  const ok = text ? document.execCommand("insertText", false, text) : document.execCommand("delete");
  if (!ok) {
    ta.setRangeText(text, a, b, "end");
    ta.dispatchEvent(new Event("input", { bubbles: true }));
  }
}
document.addEventListener("mousedown", (e) => {
  if (e.target.closest(".fchip")) e.preventDefault();
}); // keep the cursor in the text box
document.addEventListener("click", (e) => {
  const c = e.target.closest(".fchip");
  if (!c) return;
  const ta = document.getElementById("txIn");
  if (!ta) return;
  const w = c.dataset.ins.trim();
  const L = currentLine(ta);
  const have = L.toks.find((t) => t.w === w);
  let p = L.p;
  if (have) {
    editText(ta, have.s, have.e, "");
    if (p > have.s) p = Math.max(have.s, p - (have.e - have.s));
  } else {
    const col = isColorWord(w) ? L.toks.find((t) => isColorWord(t.w)) : null;
    if (col) {
      editText(ta, col.s, col.e, w + " ");
      if (p > col.s) p += w.length + 1 - (col.e - col.s);
    } else {
      const at = L.toks.length ? L.toks[L.toks.length - 1].e : L.start;
      editText(ta, at, at, w + " ");
      if (p >= at) p += w.length + 1;
    }
  }
  ta.setSelectionRange(p, p);
  drawFormatChips();
});
["selectionchange"].forEach((ev) =>
  document.addEventListener(ev, () => {
    if (document.activeElement && document.activeElement.id === "txIn") drawFormatChips();
  }),
);
document.addEventListener("focusout", (e) => {
  if (e.target.id === "txIn") setTimeout(drawFormatChips, 0);
});
// grow a text box to fit its text
function fitTextarea(ta) {
  if (!ta) return;
  ta.style.height = "auto";
  ta.style.height = ta.scrollHeight + 4 + "px";
}
document.addEventListener("input", (e) => {
  if (e.target.id === "txIn") fitTextarea(e.target);
});
let textTimer = null;
document.addEventListener("input", (e) => {
  if (e.target.id !== "txIn") return;
  clearTimeout(textTimer);
  textTimer = setTimeout(() => {
    const cur0 = currentBuild();
    const { b, bad, out } = fromText(e.target.value, cur0);
    b.updated = Date.now();
    const i = builds.findIndex((x) => x.id === cur0.id);
    builds[i] = b;
    persist();
    renderSelect();
    renderSheet();
    renderEditor();
    document.getElementById("txMsg").textContent = bad.length
      ? `Couldn't read line${bad.length > 1 ? "s" : ""} ${bad.slice(0, 6).join(", ")}${bad.length > 6 ? "…" : ""}`
      : outTxt(out) || "Saved";
  }, 200);
});
document.addEventListener("click", async (e) => {
  if (e.target.closest("#tutCopy")) {
    const { b } = fromText(TUT_TEXT, blankBuild());
    b.name = "Tutorial (copy)";
    builds.push(b);
    currentId = b.id;
    persist();
    viewMode = "edit";
    try {
      localStorage.setItem("pbs-view", viewMode);
    } catch (err) {}
    renderAll();
    toast("Tutorial copied into your builds. Edit away");
    return;
  }
  if (e.target.closest("#tutTxt")) {
    try {
      await navigator.clipboard.writeText(TUT_TEXT);
      toast("Tutorial text copied");
    } catch (err) {
      const t = document.getElementById("tutIn");
      t.focus();
      t.select();
      toast("Press Ctrl+C to copy");
    }
    return;
  }
  if (e.target.closest("#txCopy")) {
    const v = document.getElementById("txIn").value;
    try {
      await navigator.clipboard.writeText(v);
      toast("Build copied as text");
    } catch (err) {
      const ta = document.getElementById("txIn");
      ta.focus();
      ta.select();
      toast("Press Ctrl+C to copy");
    }
  }
  if (e.target.closest("#txPaste")) {
    let t = "";
    try {
      t = await navigator.clipboard.readText();
    } catch (err) {}
    if (!t || !/title\s*:/i.test(t)) {
      toast("Copy a build's text first (it starts with Title:)");
      return;
    }
    const nb = blankBuild();
    const { b, out } = fromText(t.slice(0, 60000), nb);
    builds.push(b);
    currentId = b.id;
    persist();
    const ta = document.getElementById("txIn");
    if (ta) ta.value = toText(b);
    renderAll();
    toast(["Pasted as a new build", outTxt(out)].filter(Boolean).join(". "));
  }
});
document.querySelector(".vtoggle").addEventListener("click", (e) => {
  const t = e.target.closest("[data-view]");
  if (!t) return;
  viewMode = t.dataset.view;
  try {
    localStorage.setItem("pbs-view", viewMode);
  } catch (err) {}
  renderSheet();
});
// moving sections: drag the grip, or the arrows (keyboard and touch)
function moveSec(k, to) {
  const b = currentBuild();
  const o = secOrder(b).filter((x) => x !== k);
  o.splice(Math.max(0, Math.min(to, o.length)), 0, k);
  b.order = o;
  touch();
}
const SHEET = document.getElementById("sheet");
let draggedId = null;
SHEET.addEventListener(
  "click",
  (e) => {
    const m = e.target.closest(".dmv");
    if (!m) return;
    e.stopPropagation();
    const o = secOrder(currentBuild());
    const k = m.dataset.sec;
    moveSec(k, o.indexOf(k) + +m.dataset.mv);
    const n = SHEET.querySelector(`.dmv[data-sec="${k}"][data-mv="${m.dataset.mv}"]`);
    if (n && !n.disabled) n.focus();
  },
  true,
);
SHEET.addEventListener("dragstart", (e) => {
  const g = e.target.closest && e.target.closest(".dgrip");
  if (!g) return;
  const sec = g.closest(".dsec");
  draggedId = sec.dataset.sec;
  sec.classList.add("dragging");
  e.dataTransfer.effectAllowed = "move";
  try {
    e.dataTransfer.setData("text/plain", draggedId);
    e.dataTransfer.setDragImage(sec, 20, 20);
  } catch (err) {}
});
SHEET.addEventListener("dragover", (e) => {
  if (!draggedId) return;
  const sec = e.target.closest(".dsec");
  if (!sec) return;
  e.preventDefault();
  SHEET.querySelectorAll(".dsec").forEach((x) => x.classList.remove("dropb", "dropa"));
  if (sec.dataset.sec === draggedId) return;
  const r = sec.getBoundingClientRect();
  sec.classList.add(e.clientY < r.top + r.height / 2 ? "dropb" : "dropa");
});
SHEET.addEventListener("drop", (e) => {
  if (!draggedId) return;
  e.preventDefault();
  const sec = e.target.closest(".dsec");
  const k = draggedId;
  draggedId = null;
  if (!sec || sec.dataset.sec === k) {
    renderSheet();
    return;
  }
  const r = sec.getBoundingClientRect();
  const o = secOrder(currentBuild()).filter((x) => x !== k);
  let at = o.indexOf(sec.dataset.sec);
  if (e.clientY >= r.top + r.height / 2) at++;
  moveSec(k, at);
});
SHEET.addEventListener("dragend", () => {
  draggedId = null;
  SHEET.querySelectorAll(".dsec").forEach((x) => x.classList.remove("dropb", "dropa", "dragging"));
});
document.getElementById("sheet").addEventListener("click", (e) => {
  const t = e.target.closest(".rtoggle button");
  if (!t) return;
  viewRings = t.dataset.rings;
  try {
    localStorage.setItem("pbs-rings", viewRings);
  } catch (err) {}
  renderSheet();
});

// ---------- editor ----------
function datalistHtml(id, list) {
  return `<datalist id="${id}">${list.map((x) => `<option value="${escapeHtml(x)}"></option>`).join("")}</datalist>`;
}
function opts(list, v) {
  return list
    .map(
      (o) => `<option value="${escapeHtml(o)}"${o === v ? " selected" : ""}>${escapeHtml(o || "-")}</option>`,
    )
    .join("");
}
// example subtitles, one picked at random each time the editor is drawn
const SUBTITLE_EXAMPLES = [
  "Highest average rerolls",
  "Best for Exotic hunting",
  "Max luck, no limited gear",
  "Cheap early-game setup",
  "Fast panning for sell runs",
  "Size-focused for museum weights",
  "Modifier farming build",
  "Balanced all-rounder",
  "Endgame luck stack",
  "Budget build for new players",
  "Night farming setup",
  "Treasure hunting build",
  "Speed build for quests",
  "Big pans, big hauls",
];
// Build info, Museum and Equipment can be collapsed; remembered between visits
let FOLD = {};
try {
  FOLD = JSON.parse(localStorage.getItem("pbs-fold") || "{}") || {};
} catch (e) {}
function foldSetup() {
  document.querySelectorAll("#editor > section.card > h2").forEach((h) => {
    const k = h.firstChild.textContent.trim();
    h.classList.add("fold");
    h.tabIndex = 0;
    h.setAttribute("role", "button");
    const card = h.parentElement;
    const shut = !!FOLD[k];
    card.classList.toggle("shut", shut);
    h.setAttribute("aria-expanded", String(!shut));
    h.title = shut ? "Show this section" : "Collapse this section";
    if (!h.querySelector(".fh")) {
      const s = document.createElement("span");
      s.className = "fh";
      h.appendChild(s);
    }
    h.querySelector(".fh").textContent = shut ? "Show" : "Hide";
  });
}
function foldToggle(h) {
  const k = h.firstChild.textContent.trim();
  FOLD[k] = !FOLD[k];
  try {
    localStorage.setItem("pbs-fold", JSON.stringify(FOLD));
  } catch (e) {}
  foldSetup();
}
document.addEventListener("click", (e) => {
  const h = e.target.closest && e.target.closest("#editor h2.fold");
  if (h) foldToggle(h);
});
document.addEventListener("keydown", (e) => {
  const h = e.target.closest && e.target.closest("#editor h2.fold");
  if (h && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    foldToggle(h);
  }
});
function renderEditor() {
  const b = currentBuild();
  const ed = document.getElementById("editor");
  const modList = Object.keys(MODS);
  let h = `<section class="card" data-part="info"><h2>Build info</h2>
  <label class="field"><span>Title</span><input class="inp" autocomplete="off" id="f-name" maxlength="120" value="${escapeHtml(b.name)}"></label>
  <div class="row"><label class="field"><span>Subtitle</span><input class="inp" autocomplete="off" id="f-subtitle" maxlength="120" value="${escapeHtml(b.subtitle)}" placeholder="e.g. ${escapeHtml(SUBTITLE_EXAMPLES[Math.floor(Math.random() * SUBTITLE_EXAMPLES.length)])}"></label>
  <label class="field"><span>Warning (shown in red)</span><input class="inp" autocomplete="off" id="f-warning" maxlength="200" value="${escapeHtml(b.warning)}" placeholder="e.g. Needs modification for Fungal Marsh"></label></div>
  <label class="field"><span>Notes, one bullet per line <small data-lx="l-52e7b8">start a line with words in capitals to style it, and mix them: RED, GREEN, BLUE… (or #ff8800), BIG, HUGE, SMALL, BOLD, ITALIC, UNDERLINE, STRIKE, OUTLINE, HIGHLIGHT, GLOW, CAPS, FADED. E.g. RED BIG BOLD Don't sell this</small></span><textarea class="inp" id="f-notes" maxlength="1500" placeholder="This is a one-tap build.&#10;Use with Luck, Strength and Luminant totems.">${escapeHtml(b.notes)}</textarea></label>
  <label class="field"><span>Author / credit</span><input class="inp" autocomplete="off" id="f-author" maxlength="60" value="${escapeHtml(b.author)}" placeholder="e.g. YourName (@handle)"></label>
  <div class="field"><span>Picture <small data-lx="l-52e7b8">shown top left, cropped to a square</small></span><div class="picrow">${b.pic ? `<img class="picprev" src="${b.pic}" alt="">` : `<span class="picprev none">No picture</span>`}<label class="btn sm" for="f-pic">${b.pic ? "Change" : "Upload image"}</label><input type="file" id="f-pic" accept="image/*" hidden>${b.pic ? `<button type="button" class="btn sm" data-act="rmpic">Remove</button>` : ""}</div></div></section>`;
  h += `<section class="card"><h2>Museum</h2>
  <div data-part="mod"><div class="row"><label class="field"><span>Modifier</span><select class="inp" id="f-mod">${opts(
    modList.filter((m) => m !== "None"),
    b.mod,
  )}</select></label>
  </div>
  ${
    b.mod && b.mod !== "Any"
      ? `<div class="field"><span>Just as good <small data-lx="l-52e7b8">other modifiers that work the same; any of them will do</small></span>${(Array.isArray(b.modEq) ? b.modEq : []).map((m, k) => `<div class="row" data-lx="l-d54168"><span class="hint" data-lx="l-f948d1">or</span><select class="inp" id="meq-${k}" aria-label="Just as good ${k + 1}">${opts(["", ...modList.filter((x) => x !== "Any" && x !== "None" && x !== b.mod)], m)}</select><button type="button" class="x" data-act="rmeq" data-i="${k}" aria-label="Remove">×</button></div>`).join("")}<div class="row" data-lx="l-wrap-g6">${sameBoost(
          b.mod,
        )
          .filter((m) => !equalMods(b).includes(m))
          .map(
            (m) =>
              `<button class="btn sm" type="button" data-act="addeqm" data-m="${escapeHtml(m)}" title="Gives the same boost as ${escapeHtml(b.mod)}">+ ${escapeHtml(m)} <small data-lx="l-87ddc0">same boost</small></button>`,
          )
          .join("")}<button class="btn sm" type="button" data-act="addeq">+ Add another</button></div></div>`
      : ""
  }
  <div class="field"><span>Fallback modifiers <small data-lx="l-52e7b8">in order, if the one above can't be had</small></span>${fallbackList(
    b,
  )
    .map(
      (m, k) =>
        `<div class="row" data-lx="l-d54168"><span class="hint" data-lx="l-f948d1">${k + 1}.</span><select class="inp" id="fb-${k}" aria-label="Fallback ${k + 1}">${opts(["", ...modList.filter((x) => x !== "Any" && x !== "None")], m)}</select><button type="button" class="x" data-act="rmfb" data-i="${k}" aria-label="Remove fallback ${k + 1}">×</button></div>`,
    )
    .join(
      "",
    )}<div class="row"><button class="btn sm" type="button" data-act="addfb">+ Add a fallback</button></div></div>
  <label class="mini" data-lx="l-5d5123"><input type="checkbox" id="f-emptyAny"${b.emptyAny ? " checked" : ""}> Empty slots count as Any <small data-lx="l-87ddc0">(any mineral, the modifier still counts)</small></label>
  <p class="hint">Click a slot’s box to see every mineral with what it gives; hover one to preview the museum total. Add more than one to a slot to list choices; the first one counts in the total.</p>
  <div class="row" data-lx="l-d51702"><button class="btn sm" type="button" data-act="mymuseum" title="Fill these slots and the modifier from your current board on the Museum planner page">Use my Museum planner board</button></div></div>
  <div class="mtot"><div class="mtoth"><b>Museum total</b><span>first mineral in each slot + main modifier, at max weight</span></div><div class="mtotv" id="mtot"></div></div>`;
  const mname = (n) => (MUSEUM_BY_NAME[n.toLowerCase()] ? MUSEUM_BY_NAME[n.toLowerCase()][0] : n);
  ORDER.forEach((r) => {
    const sl = b.museum[r];
    h += `<div class="rar" style="--rc:${rarityColor(r)}"><div class="rarh"><i></i><b>${r}</b><span>${sl.length} slot${sl.length > 1 ? "s" : ""}</span></div><div class="slotgrid">`;
    sl.forEach((s, i) => {
      if (covered(sl, i)) return;
      const sp = Math.min(spanOf(s), sl.length - i);
      const maxSpan = SLOTS[r] - i;
      const how =
        s.m.length > 1
          ? s.pick > 1
            ? `Pick ${Math.min(s.pick, s.m.length)}`
            : s.join === ">"
              ? "Best first"
              : "Any one"
          : "";
      const multi = !!s.multi || s.m.length > 1;
      const hw = s.pick > 1 ? "pick" + s.pick : s.join === ">" ? "best" : "any";
      h += `<div class="se" data-part="slot-${r}-${i}"${sp > 1 ? ` style="grid-column:span ${sp}"` : ""}><div class="seh"><span>Slot ${i + 1}${sp > 1 ? `–${i + sp}` : ""}</span><label class="mtg" title="Let this slot list more than one mineral"><input type="checkbox" data-act="multi" data-r="${r}" data-i="${i}"${multi ? " checked" : ""}> Multiple</label></div>
      ${
        multi && s.m.length > 1
          ? `<label class="mhow"><span>How to choose</span><select class="inp" data-act="how" data-r="${r}" data-i="${i}"><option value="any"${hw === "any" ? " selected" : ""}>Any one of these</option><option value="best"${hw === "best" ? " selected" : ""}>Best first, then the next</option>${Array.from(
              { length: Math.min(s.m.length, SLOTS[r] - i) - 1 },
              (_, k) => k + 2,
            )
              .map(
                (n) =>
                  `<option value="pick${n}"${hw === "pick" + n ? " selected" : ""}>Pick ${n} of these (takes ${n} slots)</option>`,
              )
              .join("")}</select></label>`
          : ""
      }
      ${
        s.m.length
          ? `<div class="mlist">${s.m
              .map((n, k) => {
                const nm = mname(n);
                const u = MUSEUM_BY_NAME[n.toLowerCase()] ? picOf("Mineral", nm) : "";
                return `<div class="mrow${k === 0 ? " counted" : ""}" data-mineral="${escapeHtml(nm)}" title="${k === 0 ? "Counted in the museum total" : "Alternative, not counted in the total"}">${u ? `<img src="${u}" alt="">` : n === "Any" ? `<span class="np anyi" style="color:${rarityColor(r)};border-color:${rarityColor(r)}">ANY</span>` : `<span class="np"></span>`}<span class="mt"><b>${escapeHtml(nm)}</b><span class="cg">${gainsHTML(gainOf(n))}</span></span><select class="inp mu" data-act="mu" data-r="${r}" data-i="${i}" data-k="${k}" data-n="${escapeHtml(n)}" aria-label="Modifier for ${escapeHtml(nm)}" title="Its modifier: the build's one, or a different one for just this mineral"><option value="">${escapeHtml(b.mod && b.mod !== "Any" ? b.mod : "Any")} (build's)</option>${Object.keys(
                  MODS,
                )
                  .filter((x) => x !== "Any" && x !== b.mod)
                  .map(
                    (x) =>
                      `<option value="${escapeHtml(x)}"${ownModAt(s, k) === x ? " selected" : ""}>${escapeHtml(x === "None" ? "No modifier" : x)}</option>`,
                  )
                  .join(
                    "",
                  )}</select><button type="button" class="rmx" aria-label="Remove ${escapeHtml(n)}" data-act="rm" data-r="${r}" data-i="${i}" data-k="${k}">×</button></div>`;
              })
              .join("")}</div>`
          : ""
      }
      <div class="sugg"><input class="inp addm" placeholder="${multi ? "Search, click to tick or untick" : s.m.length ? "Search to change it" : "Search " + r.toLowerCase() + " minerals"}" data-act="add" data-r="${r}" data-i="${i}" id="add-${r}-${i}" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="sb-${r}-${i}"><div class="sbox" id="sb-${r}-${i}" role="listbox" hidden></div></div>
      </div>`;
    });
    h += `</div></div>`;
  });
  const XS = b.extra || [];
  h += `<div class="xed" data-part="extra"><div class="xedh"><b>Backup minerals</b><span>In case one is hard to get. Shown on the sheet, not counted in the total.</span></div>
    ${XS.map((x, k) => {
      const d = MUSEUM_BY_NAME[String(x.n).toLowerCase()];
      const u = d ? picOf("Mineral", d[0]) : "";
      return `<div class="xrow" style="--rc:${d ? RARITY_HEX[d[1]] : "var(--line)"}">${u ? `<img src="${u}" alt="">` : `<span class="np"></span>`}<span class="xn"><b data-lx="l-936368">${escapeHtml(d ? d[0] : x.n)}</b>${d ? `<small>${d[1]}, max boost at ${d[2]} kg</small><span class="cg">${gainsHTML(d[3])}</span>` : ""}</span><input class="inp" autocomplete="off" data-act="xnote" data-k="${k}" maxlength="80" value="${escapeHtml(x.note || "")}" placeholder="Note, e.g. instead of Bloodstone" aria-label="Note for ${escapeHtml(x.n)}"><button type="button" class="rmx" data-act="xrm" data-k="${k}" aria-label="Remove ${escapeHtml(x.n)}">×</button></div>`;
    }).join("")}
    <div class="xadd"><input class="inp" id="xIn" autocomplete="off" placeholder="+ Add a backup mineral" aria-label="Add a backup mineral"><div class="xbox" id="xBox" hidden></div></div></div>`;
  h += `</section>`;
  const mutSel = (id, v) =>
    `<input class="inp mutin" readonly id="${id}" data-sg="dl-mut" value="${escapeHtml(v || "")}" placeholder="No mutation" aria-label="Equipment mutation"${v && MUTATION_HEX[v] ? ` style="color:${mutationColor(v)}"` : ""}>`;
  const gpic = (kind, name) => {
    const real = name ? findItem(kind, name) : null;
    const u = real ? picOf(kind, real) : "";
    return `<span class="gpic" data-pk="${kind}">${u ? `<img src="${u}" alt="">` : ""}</span>`;
  };
  h += `<section class="card"><h2>Equipment</h2><div class="gedits">
  <div class="ge" data-part="charm"><div class="geh">${gpic("Equipment", b.charm.name)}<b>Charm</b></div><div class="g2"><input class="inp" autocomplete="off" id="f-charm-name" list="dl-charm" data-pk="Equipment" value="${escapeHtml(b.charm.name)}" placeholder="Charm name">${mutSel("f-charm-mut", b.charm.mut)}</div><input class="inp" autocomplete="off" id="f-charm-note" maxlength="100" value="${escapeHtml(b.charm.note)}" placeholder="Notes, e.g. fallback: Pumpkin Lord"></div>
  <div class="ge" data-part="neck"><div class="geh">${gpic("Equipment", b.neck.name)}<b>Necklace</b></div><div class="g2"><input class="inp" autocomplete="off" id="f-neck-name" list="dl-neck" data-pk="Equipment" value="${escapeHtml(b.neck.name)}" placeholder="Necklace name">${mutSel("f-neck-mut", b.neck.mut)}</div><input class="inp" autocomplete="off" id="f-neck-note" maxlength="100" value="${escapeHtml(b.neck.note)}" placeholder="Notes"></div></div>
  <div data-part="rings"><div class="ringh"><b>Rings</b><label class="mini" data-lx="l-aad9ba"><input type="checkbox" id="f-split6"${b.split6 ? " checked" : ""}> Separate 8-slot and 6-slot setups</label></div>`;
  const ringList = (list, p, act, ph) => {
    let s = "";
    list.forEach((x, i) => {
      s += `<div class="rge">${gpic("Equipment", x.name)}<input class="inp cnt" autocomplete="off" id="${p}-count-${i}" value="${escapeHtml(x.count)}" placeholder="${ph}" aria-label="Count"><input class="inp" autocomplete="off" id="${p}-name-${i}" list="dl-ring" data-pk="Equipment" value="${escapeHtml(x.name)}" placeholder="Ring" aria-label="Ring name">${mutSel(p + "-mut-" + i, x.mut)}<input class="inp nt" autocomplete="off" id="${p}-note-${i}" maxlength="100" value="${escapeHtml(x.note)}" placeholder="Notes" aria-label="Ring notes"><button type="button" class="x" data-act="rm${act}" data-i="${i}" aria-label="Remove ring">×</button></div>`;
    });
    return (
      s +
      `<div class="row"><button class="btn sm" type="button" data-act="add${act}">+ Add ring</button></div>`
    );
  };
  const cnt = (list) => list.reduce((a, x) => a + (parseInt(x.count) || 0), 0);
  if (b.split6) {
    h += `<p class="hint"><b>8 ring slots</b>, <span id="cnt8">${cnt(b.rings)}</span>/8 used</p>${ringList(b.rings, "ring", "ring", "5×")}`;
    h += `<p class="hint"><b>6 ring slots</b>, <span id="cnt6">${cnt(b.rings6)}</span>/6 used</p>${ringList(b.rings6, "ring6", "ring6", "3×")}`;
  } else h += ringList(b.rings, "ring", "ring", "1×");
  h += `</div>
  <div class="field" data-part="runes"><span>Runes <small data-lx="l-52e7b8">one per slot; use / for "either", e.g. Sunblessed/Abyssal</small></span><div class="runegrid">${ringSlotCount(
    b,
  )
    .map(
      (v, i) =>
        `<input class="inp" autocomplete="off" id="rn-${i}" list="dl-rune" value="${escapeHtml(v)}" placeholder="Slot ${i + 1}" aria-label="Rune slot ${i + 1}">`,
    )
    .join(
      "",
    )}</div><div class="row" data-lx="l-9e3c4c"><button class="btn sm" type="button" data-act="myrunes" title="Fill these slots from your loadout on the Runes page">Use my Runes loadout</button></div></div>
  <div class="gedits">
  <div class="ge" data-part="pan"><div class="geh">${gpic("Pan", b.pan.name)}<b>Pan</b></div><input class="inp" autocomplete="off" id="f-pan-name" list="dl-pan" data-pk="Pan" value="${escapeHtml(b.pan.name)}" placeholder="Pan"><div class="g2 half"><input class="inp" autocomplete="off" id="f-pan-enchant" list="dl-panen" value="${escapeHtml(b.pan.enchant)}" placeholder="Enchant"><input class="inp" autocomplete="off" id="f-pan-trinket" list="dl-trinket" value="${escapeHtml(b.pan.trinket)}" placeholder="Trinket (optional)"></div></div>
  <div class="ge" data-part="shovel"><div class="geh">${gpic("Shovel", b.shovel.name)}<b>Shovel</b></div><input class="inp" autocomplete="off" id="f-shovel-name" list="dl-shovel" data-pk="Shovel" value="${escapeHtml(b.shovel.name)}" placeholder="Shovel"><div class="g2 half"><input class="inp" autocomplete="off" id="f-shovel-enchant" list="dl-shen" value="${escapeHtml(b.shovel.enchant)}" placeholder="Enchant"><input class="inp" autocomplete="off" id="f-shovel-note" maxlength="100" value="${escapeHtml(b.shovel.note)}" placeholder="Notes"></div></div></div>
  <div data-part="extras"><b>Extra rows</b><p class="hint">For totems, potions, trinkets or anything else.</p>`;
  b.extras.forEach((x, i) => {
    h += `<div class="eqrow"><input class="inp" autocomplete="off" id="ex-label-${i}" value="${escapeHtml(x.label)}" placeholder="Label" aria-label="Row label"><input class="inp" autocomplete="off" id="ex-name-${i}" value="${escapeHtml(x.name)}" placeholder="Name" aria-label="Row name"><input class="inp" autocomplete="off" id="ex-note-${i}" maxlength="100" value="${escapeHtml(x.note)}" placeholder="Notes" aria-label="Row notes"><button type="button" class="x" data-act="rmex" data-i="${i}" aria-label="Remove row">×</button></div>`;
  });
  h += `<div class="row"><button class="btn sm" type="button" data-act="addex">Add row</button></div></div>
  ${datalistHtml("dl-charm", SUGGEST.charm)}${datalistHtml("dl-neck", SUGGEST.neck)}${datalistHtml("dl-ring", SUGGEST.ring)}${datalistHtml("dl-pan", SUGGEST.pan)}${datalistHtml("dl-shovel", SUGGEST.shovel)}${datalistHtml("dl-panen", PAN_ENCHANTS)}${datalistHtml("dl-shen", SHOVEL_ENCHANTS)}${datalistHtml("dl-rune", RUNE_NAMES)}${datalistHtml("dl-trinket", TRINKETS)}</section>`;
  ed.innerHTML = h;
  suggest = null;
  renderMTot();
  hookSugg();
  markPart();
}
// runes: five slots, kept in step with the comma list the sheet shows
const RUNE_NAMES = (() => {
  try {
    const X = window.parent.PTDATA.x2 || {};
    return (X.runes || []).map((r) => r.n);
  } catch (e) {
    return [];
  }
})();
const TRINKETS = (() => {
  try {
    return ((window.parent.PTDATA.x2 || {}).trinkets || []).map((t) => t.n);
  } catch (e) {
    return [];
  }
})();
function ringSlotCount(b) {
  if (!Array.isArray(b.runeSlots)) {
    const p = String(b.runes || "")
      .split(/\s*,\s*/)
      .filter(Boolean);
    const a = p.slice(0, 4);
    a.push(p.slice(4).join(", "));
    b.runeSlots = Array.from({ length: 5 }, (_, i) => a[i] || "");
  }
  return b.runeSlots;
}
const syncRunes = (b) => {
  b.runes = ringSlotCount(b)
    .map((x) => String(x || "").trim())
    .filter((x) => x && x.toLowerCase() !== "none")
    .join(", ");
};
function setPath(b, id, v) {
  const rn = id.match(/^rn-(\d)$/);
  if (rn) {
    ringSlotCount(b)[+rn[1]] = v;
    syncRunes(b);
    return true;
  }
  const m = id.match(/^f-(\w+)(?:-(\w+))?$/);
  if (m) {
    if (m[2]) b[m[1]][m[2]] = v;
    else b[m[1]] = v;
    return true;
  }
  let r = id.match(/^ring-(count|name|mut|note)-(\d+)$/);
  if (r) {
    b.rings[+r[2]][r[1]] = v;
    return true;
  }
  r = id.match(/^ring6-(count|name|mut|note)-(\d+)$/);
  if (r) {
    b.rings6[+r[2]][r[1]] = v;
    return true;
  }
  r = id.match(/^ex-(label|name|note)-(\d+)$/);
  if (r) {
    b.extras[+r[2]][r[1]] = v;
    return true;
  }
  r = id.match(/^meq-(\d+)$/);
  if (r) {
    const L = [...(Array.isArray(b.modEq) ? b.modEq : [])];
    L[+r[1]] = v;
    b.modEq = L;
    return true;
  }
  r = id.match(/^fb-(\d+)$/);
  if (r) {
    const L = [...fallbackList(b)];
    L[+r[1]] = v;
    setFallbacks(b, L);
    return true;
  }
  return false;
}
const editor = document.getElementById("editor");
editor.addEventListener("input", (e) => {
  const t = e.target,
    b = currentBuild();
  if (t.dataset.act === "add" || t.type === "checkbox") return;
  if (t.dataset.act === "pick") {
    b.museum[t.dataset.r][+t.dataset.i].pick = Math.max(
      1,
      Math.min(+t.value || 1, b.museum[t.dataset.r][+t.dataset.i].m.length),
    );
  } else if (!setPath(b, t.id, t.value)) return;
  if (t.id === "f-name") renderSelect();
  if (/^ring6?-count-/.test(t.id)) {
    const c = (l) => (l || []).reduce((a, x) => a + (parseInt(x.count) || 0), 0);
    const e8 = document.getElementById("cnt8"),
      e6 = document.getElementById("cnt6");
    if (e8) e8.textContent = c(b.rings);
    if (e6) e6.textContent = c(b.rings6);
  }
  touch();
});
// rings the game only lets you wear one of at a time
const ONE_ONLY = new Set(
  ((parentData || {}).equip || [])
    .filter((x) => /only one can be worn/i.test(x.d || ""))
    .map((x) => x.n.toLowerCase()),
);
function enforceOneOnly(t, b) {
  const r = t.id.match(/^(ring6?)-(count|name)-(\d+)$/);
  if (!r) return;
  const list = r[1] === "ring6" ? b.rings6 : b.rings;
  const i = +r[3];
  const x = list[i];
  if (!x) return;
  const nm = String(x.name || "").trim();
  if (!ONE_ONLY.has(nm.toLowerCase())) return;
  if (
    list.some(
      (y, j) =>
        j !== i &&
        String(y.name || "")
          .trim()
          .toLowerCase() === nm.toLowerCase(),
    )
  ) {
    x.name = "";
    const el = document.getElementById(r[1] + "-name-" + i);
    if (el) el.value = "";
    toast(`${nm} is already in this setup, and only one can be worn at a time`);
    touch();
    return;
  }
  const c = parseInt(x.count);
  if (c > 1 || /[\/]/.test(String(x.count || ""))) {
    x.count = "1×";
    const el = document.getElementById(r[1] + "-count-" + i);
    if (el) el.value = "1×";
    toast(`Only one ${nm} can be worn at a time, so the count is set to 1`);
    const cc = (l) => (l || []).reduce((a, y) => a + (parseInt(y.count) || 0), 0);
    const e8 = document.getElementById("cnt8"),
      e6 = document.getElementById("cnt6");
    if (e8) e8.textContent = cc(b.rings);
    if (e6) e6.textContent = cc(b.rings6);
    touch();
  }
}
// gear, enchant, trinket and rune boxes keep only real names; ring counts only real counts (before the one-only check below)
editor.addEventListener(
  "change",
  (e) => {
    const t = e.target,
      v = String(t.value || "").trim();
    if (!v) return;
    let n = v,
      why = "";
    if (/^ring6?-count-\d+$/.test(t.id)) {
      n = realCount(v);
      why = "Write the count as a number from 1 to 8, or 3/2 for 8 and 6 slots";
    } else if (t.dataset.sg && t.dataset.sg !== "dl-mut") {
      n = realName(t.dataset.sg, v);
      why = `“${v.slice(0, 40)}” isn't in the game's list. Pick one from the suggestions.`;
    } else return;
    if (n === t.value) return;
    t.value = n;
    setPath(currentBuild(), t.id, n);
    syncPic(t);
    touch();
    if (!n) toast(why);
  },
  true,
);
editor.addEventListener("change", (e) => {
  enforceOneOnly(e.target, currentBuild());
});
// build picture: crop the middle square and shrink it so it stays small in storage and downloads
editor.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id !== "f-pic" || !t.files || !t.files[0]) return;
  const f = t.files[0];
  t.value = "";
  if (!/^image\//.test(f.type)) {
    toast("That isn't an image");
    return;
  }
  if (f.size > 4e7) {
    toast("That picture is too big (40 MB at most)");
    return;
  }
  const rd = new FileReader();
  rd.onerror = () => toast("Couldn't read that image");
  rd.onload = () => {
    const im = new Image();
    im.onload = () => {
      const S = 200,
        side = Math.min(im.naturalWidth, im.naturalHeight);
      if (!side) {
        toast("Couldn't read that image");
        return;
      }
      const c = document.createElement("canvas");
      c.width = c.height = S;
      const x = c.getContext("2d");
      x.imageSmoothingQuality = "high";
      x.drawImage(im, (im.naturalWidth - side) / 2, (im.naturalHeight - side) / 2, side, side, 0, 0, S, S);
      let u = c.toDataURL("image/webp", 0.82);
      if (!u.startsWith("data:image/webp")) u = c.toDataURL("image/jpeg", 0.85);
      currentBuild().pic = u;
      touch();
      renderEditor();
      toast("Picture added");
    };
    im.onerror = () => toast("Couldn't read that image");
    im.src = rd.result;
  };
  rd.readAsDataURL(f);
});
// keep the little picture next to a gear name in step with what's typed
function syncPic(t) {
  if (!t || !t.dataset || !t.dataset.pk) return;
  const box = t.closest(".ge,.rge");
  const g = box && box.querySelector(".gpic");
  if (!g) return;
  const real = t.value ? findItem(t.dataset.pk, t.value) : null;
  const u = real ? picOf(t.dataset.pk, real) : "";
  g.innerHTML = u ? `<img src="${u}" alt="">` : "";
}
editor.addEventListener("input", (e) => syncPic(e.target));
editor.addEventListener("change", (e) => syncPic(e.target));
editor.addEventListener("change", (e) => {
  const t = e.target,
    b = currentBuild();
  if (t.dataset.act === "join") {
    b.museum[t.dataset.r][+t.dataset.i].join = t.value;
    touch();
  } else if (t.dataset.act === "mark") {
    b.museum[t.dataset.r][+t.dataset.i].mark = t.value;
    touch();
  } else if (t.dataset.act === "span") {
    b.museum[t.dataset.r][+t.dataset.i].span = +t.value || 1;
    touch();
    renderEditor();
  } else if (t.id === "f-emptyAny") {
    b.emptyAny = t.checked;
    touch();
  } else if (t.dataset.act === "mu") {
    const s2 = b.museum[t.dataset.r][+t.dataset.i];
    if (s2.uo) {
      s2.uo = s2.uo.slice();
      s2.uo[+t.dataset.k] = t.value || "";
    } else {
      s2.u = Object.assign({}, s2.u);
      if (t.value) s2.u[t.dataset.n] = t.value;
      else delete s2.u[t.dataset.n];
    }
    touch();
  } else if (t.id === "f-mod") {
    b.modEq = equalMods(b);
    touch();
    renderEditor();
  } else if (t.dataset.act === "multi") {
    const s2 = b.museum[t.dataset.r][+t.dataset.i];
    s2.multi = t.checked;
    if (!t.checked && s2.m.length > 1) {
      if (s2.uo) {
        const o = s2.uo[0];
        delete s2.uo;
        if (o) {
          s2.u = Object.assign({}, s2.u, { [s2.m[0]]: o });
        }
      }
      s2.m = [s2.m[0]];
      s2.pick = 1;
      s2.join = "|";
      s2.span = 1;
    }
    touch();
    renderEditor();
    const n = document.getElementById(`add-${t.dataset.r}-${t.dataset.i}`);
    if (n) {
      quiet = true;
      n.focus();
      quiet = false;
      openSugg(n);
    }
  } else if (t.dataset.act === "how") {
    const r2 = t.dataset.r,
      i2 = +t.dataset.i,
      s2 = b.museum[r2][i2];
    const v = t.value;
    s2.pick = /^pick/.test(v) ? +v.slice(4) : 1;
    s2.join = v === "best" ? ">" : "|";
    s2.span = Math.max(1, Math.min(s2.pick, SLOTS[r2] - i2));
    touch();
    renderEditor();
  } else if (t.id === "f-split6") {
    b.split6 = t.checked;
    if (!Array.isArray(b.rings6)) b.rings6 = [];
    if (b.split6 && !b.rings6.some((x) => x.name))
      b.rings6 = b.rings.map((x) =>
        Object.assign({}, x, { count: (String(x.count).split("/")[1] || x.count || "").trim() }),
      );
    if (b.split6)
      b.rings = b.rings.map((x) => Object.assign({}, x, { count: String(x.count).split("/")[0].trim() }));
    else
      b.rings = b.rings.map((x) => {
        const m = b.rings6.find((y) => y.name && y.name === x.name);
        return m && m.count && m.count !== x.count && !String(x.count).includes("/")
          ? Object.assign({}, x, { count: x.count + "/" + m.count })
          : x;
      });
    touch();
    renderEditor();
  }
});
// ---------- mineral picker with gains and museum-total preview ----------
let suggest = null; // {inp, items:[names], hot}
function suggestionBox(inp) {
  return document.getElementById("sb-" + inp.dataset.r + "-" + inp.dataset.i);
}
function openSugg(inp) {
  const r = inp.dataset.r,
    i = +inp.dataset.i,
    b = currentBuild(),
    slot = b.museum[r][i];
  const q = inp.value.trim().toLowerCase();
  const usedAt = {};
  b.museum[r].forEach((s, k) => {
    if (k !== i)
      s.m.forEach((x) => {
        usedAt[x.toLowerCase()] = k + 1;
      });
  });
  const inSlot = slot.m.map((x) => x.toLowerCase());
  let list = MUSEUM_MINERALS.filter((d) => d[1] === r && (!q || d[0].toLowerCase().includes(q)));
  list.sort(
    (a, c) =>
      Math.max(...c[3].map((x) => x[1])) - Math.max(...a[3].map((x) => x[1])) || a[0].localeCompare(c[0]),
  );
  // "Any": no particular mineral, only the modifier counts (allowed in any number of slots)
  if (!q || "any".includes(q)) list = [["Any", r, 0, []], ...list];
  delete usedAt.any;
  const box = suggestionBox(inp);
  if (!list.length) {
    box.innerHTML = `<div class="spv">No ${r.toLowerCase()} mineral matches “${escapeHtml(inp.value)}”.</div>`;
    box.hidden = false;
    inp.setAttribute("aria-expanded", "true");
    suggest = { inp, items: [], hot: -1 };
    return;
  }
  box.innerHTML = `<div class="slist">${list
    .map((d, k) => {
      const lc = d[0].toLowerCase();
      const here = inSlot.includes(lc);
      const other = usedAt[lc];
      const dis = !here && !!other;
      const u = picOf("Mineral", d[0]);
      if (d[0] === "Any")
        return `<button type="button" class="sopt${here ? " on" : ""}" role="option" id="so-${r}-${i}-${k}" data-name="Any" aria-selected="${here}"><span class="si anyi" style="color:${rarityColor(r)};border-color:${rarityColor(r)}">ANY</span><b>Any ${r.toLowerCase()} mineral</b><span class="kgs">${here ? "✓" : ""}</span><span class="g">${false ? "" : `<span>Only the modifier counts${b.mod && b.mod !== "Any" ? ": " + escapeHtml(b.mod) : ""}</span>`}</span></button>`;
      return `<button type="button" class="sopt${dis ? " taken" : ""}${here ? " on" : ""}" role="option" data-mineral="${escapeHtml(d[0])}" id="so-${r}-${i}-${k}" data-name="${escapeHtml(d[0])}" aria-selected="${here}"${dis ? ' aria-disabled="true"' : ""}>${u ? `<img class="si" src="${u}" alt="">` : '<span class="si"></span>'}<b>${escapeHtml(d[0])}</b><span class="kgs">${here ? "✓ " : ""}${d[2]} kg for max</span><span class="g">${other && !here ? `<span>Already in slot ${other}</span>` : gainsHTML(d[3])}</span></button>`;
    })
    .join("")}</div><div class="spv" id="spv-${r}-${i}" hidden></div>`;
  box.hidden = false;
  inp.setAttribute("aria-expanded", "true");
  // wider than a slot; keep it on screen
  box.style.left = "0px";
  {
    const rc = box.getBoundingClientRect(),
      over = rc.right - (document.documentElement.clientWidth - 8);
    if (over > 0) box.style.left = -Math.min(over, rc.left - 8) + "px";
  }
  suggest = { inp, items: list.map((d) => d[0]), hot: -1 };
}
function closeSugg() {
  if (!suggest) return;
  const box = suggestionBox(suggest.inp);
  if (box) {
    box.hidden = true;
  }
  suggest.inp.setAttribute("aria-expanded", "false");
  suggest.inp.removeAttribute("aria-activedescendant");
  suggest = null;
}
function previewSugg(name) {
  if (!suggest) return;
  const inp = suggest.inp,
    r = inp.dataset.r,
    i = +inp.dataset.i,
    b = currentBuild();
  const pv = document.getElementById(`spv-${r}-${i}`);
  if (!pv) return;
  pv.hidden = false;
  const before = museumTotals(b),
    after = museumTotals(b, { r, i, name });
  const ch = STATS.filter((s) => Math.abs(after[s] - before[s]) > 1e-9);
  const slot = b.museum[r][i];
  const verb = slot.m.length
    ? `Museum total if ${escapeHtml(name)} replaces ${escapeHtml(slot.m[0])}`
    : `Museum total with ${escapeHtml(name)}`;
  pv.innerHTML =
    `<b>${verb}</b>` +
    (ch.length
      ? ch
          .map((s) => {
            const d = after[s] - before[s];
            return `<span>${s} <em>${formatMultiplier(after[s])}</em> <em class="${d > 0 ? "" : "down"}">(${d > 0 ? "+" : "−"}${round3(Math.abs(d))})</em></span>`;
          })
          .join("")
      : "<span>No change</span>");
}
function setHot(k) {
  if (!suggest || !suggest.items.length) return;
  const n = suggest.items.length;
  k = (k + n) % n;
  suggest.hot = k;
  const r = suggest.inp.dataset.r,
    i = suggest.inp.dataset.i;
  suggestionBox(suggest.inp)
    .querySelectorAll(".sopt")
    .forEach((o, j) => o.classList.toggle("hot", j === k));
  const el = document.getElementById(`so-${r}-${i}-${k}`);
  if (el) {
    el.scrollIntoView({ block: "nearest" });
    suggest.inp.setAttribute("aria-activedescendant", el.id);
  }
  previewSugg(suggest.items[k]);
}
let quiet = false;
editor.addEventListener("focusin", (e) => {
  if (e.target.dataset && e.target.dataset.act === "add") {
    if (quiet) {
      quiet = false;
      return;
    }
    openSugg(e.target);
  }
});
editor.addEventListener("click", (e) => {
  const t = e.target;
  if (t.dataset && t.dataset.act === "add" && !suggest) openSugg(t);
});
editor.addEventListener("focusout", (e) => {
  if (e.target.dataset && e.target.dataset.act === "add")
    setTimeout(() => {
      if (suggest && suggest.inp === e.target && document.activeElement !== e.target) closeSugg();
    }, 120);
});
editor.addEventListener("input", (e) => {
  if (e.target.dataset.act === "add") openSugg(e.target);
});
// the museum-total preview only shows while a mineral is hovered (or picked with the arrow keys)
const hidePv = () => {
  if (!suggest) return;
  const pv = document.getElementById(`spv-${suggest.inp.dataset.r}-${suggest.inp.dataset.i}`);
  if (pv) pv.hidden = true;
};
editor.addEventListener("mouseover", (e) => {
  const o = e.target.closest(".sopt");
  if (!o || !suggest) return;
  if (o.getAttribute("aria-disabled") !== "true") previewSugg(o.dataset.name);
  else hidePv();
});
editor.addEventListener("mouseout", (e) => {
  const l = e.target.closest(".slist");
  if (l && !l.contains(e.relatedTarget)) hidePv();
});
editor.addEventListener("mousedown", (e) => {
  if (e.target.closest(".sbox")) e.preventDefault();
});
editor.addEventListener(
  "click",
  (e) => {
    const o = e.target.closest(".sopt");
    if (!o || !suggest) return;
    e.stopPropagation();
    if (o.getAttribute("aria-disabled") === "true") return;
    addMineral(suggest.inp, o.dataset.name);
  },
  true,
);
editor.addEventListener("keydown", (e) => {
  const t = e.target;
  if (t.dataset.act !== "add") return;
  if (e.key === "ArrowDown") {
    e.preventDefault();
    if (!suggest) openSugg(t);
    setHot(suggest.hot + 1);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (suggest) setHot(suggest.hot - 1);
  } else if (e.key === "Escape") {
    if (suggest) {
      e.preventDefault();
      closeSugg();
    }
  } else if (e.key === "Enter") {
    e.preventDefault();
    if (suggest && suggest.hot >= 0) addMineral(t, suggest.items[suggest.hot]);
    else addMineral(t);
  }
});
function renderMTot() {
  const el = document.getElementById("mtot");
  if (!el) return;
  const t = museumTotals(currentBuild());
  const on = STATS.filter((s) => Math.abs(t[s]) > 1e-9);
  el.innerHTML = on.length
    ? on
        .map(
          (s) =>
            `<span>${s} <em${t[s] < 0 ? ' data-lx="l-2067ae"' : ""}>${formatMultiplier(t[s])}</em></span>`,
        )
        .join("")
    : '<span class="hint">Add minerals to see the total.</span>';
}
function addMineral(t, pickName) {
  const v = (pickName || t.value).trim();
  if (!v) return;
  const b = currentBuild(),
    s = b.museum[t.dataset.r][+t.dataset.i];
  const d = MUSEUM_BY_NAME[v.toLowerCase()];
  const name = d ? d[0] : v;
  if (d && d[1] !== t.dataset.r) {
    toast(`${name} is ${d[1]}, not ${t.dataset.r}`);
    return;
  }
  if (!d && name !== "Any") {
    if (/^any$/i.test(name)) return addMineral(t, "Any");
    toast(`“${name.slice(0, 40)}” isn't a museum mineral. Pick one from the list.`);
    return;
  }
  const other =
    name === "Any"
      ? -1
      : b.museum[t.dataset.r].findIndex(
          (x, k) => k !== +t.dataset.i && x.m.some((y) => y.toLowerCase() === name.toLowerCase()),
        );
  if (other >= 0) {
    toast(`${name} is already in ${t.dataset.r} slot ${other + 1}. Each mineral can only go in one slot.`);
    return;
  }
  const at = s.m.findIndex((x) => x.toLowerCase() === name.toLowerCase());
  if (s.multi) {
    if (at >= 0) {
      s.m.splice(at, 1);
      if (s.uo) {
        s.uo = s.uo.slice();
        s.uo.splice(at, 1);
      }
    } else {
      s.m.push(name);
      if (s.uo) s.uo = s.uo.concat([""]);
    }
    s.pick = Math.min(s.pick || 1, Math.max(1, s.m.length));
    if ((s.span || 1) > 1) s.span = Math.max(1, s.pick);
  } else {
    if (at >= 0 && s.m.length === 1) return;
    s.m = [name];
    s.pick = 1;
    delete s.uo;
  }
  // keep the list open, so more can be ticked (or the choice changed)
  const keep = t.id;
  touch();
  renderEditor();
  const n = document.getElementById(keep);
  if (n) {
    quiet = true;
    n.focus();
    quiet = false;
    openSugg(n);
  }
}
// backup minerals: a small picker with pictures, notes per mineral
function backupList(q) {
  q = q.trim().toLowerCase();
  const have = new Set((currentBuild().extra || []).map((x) => String(x.n).toLowerCase()));
  const RO = ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
  return MUSEUM_MINERALS.filter(
    (d) => !have.has(d[0].toLowerCase()) && (!q || d[0].toLowerCase().includes(q)),
  )
    .sort(
      (a, b) =>
        (q ? b[0].toLowerCase().startsWith(q) - a[0].toLowerCase().startsWith(q) : 0) ||
        RO.indexOf(a[1]) - RO.indexOf(b[1]) ||
        a[0].localeCompare(b[0]),
    )
    .slice(0, 8);
}
function drawBackups() {
  const i = document.getElementById("xIn"),
    bx = document.getElementById("xBox");
  if (!i || !bx) return;
  const l = backupList(i.value);
  bx.hidden = !l.length;
  bx.innerHTML = l
    .map(
      (d) =>
        `<button type="button" class="xopt" data-xn="${escapeHtml(d[0])}" style="--rc:${rarityColor(d[1])}">${picOf("Mineral", d[0]) ? `<img src="${picOf("Mineral", d[0])}" alt="">` : ""}<b>${escapeHtml(d[0])}</b><span class="cg">${gainsHTML(d[3])}</span><small>${d[1]}</small></button>`,
    )
    .join("");
}
function addBackup(n) {
  const b = currentBuild();
  b.extra = b.extra || [];
  const d = MUSEUM_BY_NAME[String(n).toLowerCase()];
  if (!d) return;
  if (b.extra.some((x) => x.n.toLowerCase() === d[0].toLowerCase())) return;
  b.extra.push({ n: d[0], note: "" });
  touch();
  renderAll();
  const i = document.getElementById("xIn");
  if (i) i.focus();
}
editor.addEventListener(
  "input",
  (e) => {
    const t = e.target;
    if (t.id === "xIn") {
      drawBackups();
      return;
    }
    if (t.dataset.act === "xnote") {
      const b = currentBuild();
      (b.extra[+t.dataset.k] || {}).note = t.value;
      touch();
    }
  },
  true,
);
editor.addEventListener("focusin", (e) => {
  if (e.target.id === "xIn") drawBackups();
});
editor.addEventListener("focusout", (e) => {
  if (e.target.id === "xIn")
    setTimeout(() => {
      const bx = document.getElementById("xBox");
      if (bx && !bx.contains(document.activeElement)) bx.hidden = true;
    }, 150);
});
editor.addEventListener("keydown", (e) => {
  if (e.target.id === "xIn" && e.key === "Enter") {
    e.preventDefault();
    const l = backupList(e.target.value);
    if (l[0]) addBackup(l[0][0]);
  }
  if (e.target.id === "xIn" && e.key === "Escape") {
    const bx = document.getElementById("xBox");
    if (bx) bx.hidden = true;
  }
});
editor.addEventListener(
  "click",
  (e) => {
    const o = e.target.closest(".xopt");
    if (o) {
      e.stopPropagation();
      addBackup(o.dataset.xn);
      return;
    }
    const r = e.target.closest("[data-act=xrm]");
    if (r) {
      e.stopPropagation();
      const b = currentBuild();
      b.extra.splice(+r.dataset.k, 1);
      touch();
      renderAll();
    }
  },
  true,
);
editor.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  const b = currentBuild(),
    a = t.dataset.act;
  if (a === "rm") {
    const s = b.museum[t.dataset.r][+t.dataset.i];
    if (s.uo) {
      s.uo = s.uo.slice();
      s.uo.splice(+t.dataset.k, 1);
    }
    s.m.splice(+t.dataset.k, 1);
    s.pick = Math.min(s.pick, Math.max(1, s.m.length));
    if ((s.span || 1) > 1) s.span = Math.max(1, s.pick);
  } else if (a === "addring") b.rings.push({ count: "", mut: "", name: "", note: "" });
  else if (a === "rmring") b.rings.splice(+t.dataset.i, 1);
  else if (a === "addring6") {
    if (!Array.isArray(b.rings6)) b.rings6 = [];
    b.rings6.push({ count: "", mut: "", name: "", note: "" });
  } else if (a === "rmring6") b.rings6.splice(+t.dataset.i, 1);
  else if (a === "addex") b.extras.push({ label: "", name: "", note: "" });
  else if (a === "addfb") setFallbacks(b, [...fallbackList(b), ""]);
  else if (a === "addeq") b.modEq = [...(Array.isArray(b.modEq) ? b.modEq : []), ""];
  else if (a === "addeqm") b.modEq = [...equalMods(b), t.dataset.m];
  else if (a === "rmeq") {
    const L = [...(Array.isArray(b.modEq) ? b.modEq : [])];
    L.splice(+t.dataset.i, 1);
    b.modEq = L;
  } else if (a === "rmfb") {
    const L = [...fallbackList(b)];
    L.splice(+t.dataset.i, 1);
    setFallbacks(b, L);
  } else if (a === "mymuseum") {
    let bd = null;
    try {
      bd = JSON.parse(localStorage.getItem("mp-board") || "null");
    } catch (e) {}
    const real = (x) => x && x.m;
    if (!bd || !ORDER.some((r) => (bd[r] || []).some(real))) {
      toast("Your Museum planner board is empty. Fill it on the Museum planner page first.");
      return;
    }
    // the planner has a modifier per slot, a build has one main modifier (+ fallback): use the most common ones
    const cnt = {};
    b.museum = Object.fromEntries(
      ORDER.map((r) => [
        r,
        Array.from({ length: SLOTS[r] }, (_, i) => {
          const x = (bd[r] || [])[i];
          if (!real(x)) return { m: [], pick: 1, join: "|", mark: "", span: 1 };
          if (x.u && x.u !== "None" && MODS[x.u]) cnt[x.u] = (cnt[x.u] || 0) + 1;
          const d = MUSEUM_BY_NAME[String(x.m).toLowerCase()];
          return { m: [d ? d[0] : x.m], pick: 1, join: "|", mark: "", span: 1 };
        }),
      ]),
    );
    const mods = Object.entries(cnt)
      .sort((x, y) => y[1] - x[1])
      .map((x) => x[0]);
    if (mods.length) {
      b.mod = mods[0];
      setFallbacks(b, mods.slice(1));
    }
    toast(
      mods.length > 1
        ? `Museum filled from your Museum planner board (modifiers: ${mods[0]}, fallback ${mods[1]})`
        : "Museum filled from your Museum planner board",
    );
  } else if (a === "myrunes") {
    let sel = [];
    try {
      sel = JSON.parse(localStorage.getItem("pr-s") || "{}").sel || [];
    } catch (e) {}
    if (!sel.length) {
      toast("Your Runes loadout is empty. Pick runes on the Runes page first.");
      return;
    }
    b.runeSlots = Array.from({ length: 5 }, (_, i) => sel[i] || "");
    syncRunes(b);
    toast("Runes filled from your loadout");
  } else if (a === "rmex") b.extras.splice(+t.dataset.i, 1);
  else if (a === "rmpic") delete b.pic;
  else return;
  touch();
  renderEditor();
});
function touch() {
  currentBuild().updated = Date.now();
  persist();
  renderSheet();
  renderMTot();
}

// ---------- build list ----------
function renderSelect() {
  const s = document.getElementById("buildSel");
  s.innerHTML = builds
    .map(
      (b) =>
        `<option value="${b.id}"${b.id === currentId ? " selected" : ""}>${escapeHtml(plainText(b.name) || "Untitled build")}</option>`,
    )
    .join("");
}
document.getElementById("buildSel").addEventListener("change", (e) => {
  currentId = e.target.value;
  deleteArmed = false;
  delBtn();
  persist();
  renderAll();
});

const singlePick = (m, o) => Object.assign({ m, pick: 1, join: "|", mark: "", span: 1 }, o || {});
document.getElementById("bNew").onclick = () => {
  const b = blankBuild(randomName());
  builds.push(b);
  currentId = b.id;
  persist();
  renderAll();
  toast("New build added");
  document.getElementById("f-name").select();
};
document.getElementById("bDup").onclick = () => {
  const c = JSON.parse(JSON.stringify(currentBuild()));
  c.id = newId();
  c.name = (c.name || "Build") + " (copy)";
  builds.push(c);
  currentId = c.id;
  persist();
  renderAll();
  toast("Duplicated");
};
function delBtn() {
  const d = document.getElementById("bDel");
  d.textContent = deleteArmed ? "Confirm delete" : "Delete sheet";
  d.classList.toggle("warn", deleteArmed);
}
document.getElementById("bDel").onclick = () => {
  if (!deleteArmed) {
    deleteArmed = true;
    delBtn();
    return;
  }
  const n = currentBuild().name;
  builds = builds.filter((b) => b.id !== currentId);
  if (!builds.length) builds.push(blankBuild(randomName()));
  currentId = builds[0].id;
  deleteArmed = false;
  delBtn();
  persist();
  renderAll();
  toast(`Deleted “${n}”`);
};

// ---------- download / import ----------
// the build sheet's part of the site stylesheet, for downloaded sheets (their <html> says data-tool="builds" so the rules apply)
const SHEET_CSS = (
  [...document.querySelectorAll("style")]
    .map((s) => s.textContent)
    .join("\n")
    .split("/* ===== the build sheet")[1] || ""
)
  .split("/* ===== end of the build sheet")[0]
  .replace(/^[^\n]*\n/, "");
function fileHTML(b) {
  const data = JSON.stringify({ app: "prospecting-build-sheets", v: 1, build: b }).replace(/</g, "\\u003c");
  return `<!doctype html><html lang="en" data-tool="builds"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(b.name || "Build")}, Prospecting build</title><style>:root{--s-page:#3b3b3b;--s-cell:#2a2a2a;--s-gold:#c9a227;--s-fill:#7a5a0a;--s-text:#f2f2f2;--s-dim:#bdbdbd;--r-exotic:#ff3b3b;--r-mythic:#ff3fd8;--r-legendary:#ffd21f;--r-epic:#b36bff;--r-rare:#4d8dff;--r-uncommon:#86f34a;--r-common:#ffffff;color-scheme:dark}body{margin:0;background:#0d1014;padding:24px 12px}.sheet{max-width:900px;margin:0 auto}${SHEET_CSS}</style></head><body>${sheetHTML(b)}<script type="application/json" id="build-data">${data}<\/script><script>document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest(".rtoggle button");if(!t)return;var s=t.closest(".sheet");s.setAttribute("data-rings",t.getAttribute("data-rings"));s.querySelectorAll(".rtoggle button").forEach(function(x){x.setAttribute("aria-pressed",String(x===t))})});<\/script></body></html>`;
}
const parentSave = (() => {
  try {
    return window.parent !== window && typeof window.parent.ptSave === "function"
      ? window.parent.ptSave
      : null;
  } catch (e) {
    return null;
  }
})();
async function saveFile(filename, data) {
  if (parentSave) {
    try {
      await parentSave(filename, data);
      return true;
    } catch (e) {
      const c = e && e.code;
      if (c !== "declined")
        toast(
          c === "rate_limited"
            ? "A save prompt is already open"
            : c === "unavailable"
              ? "Saving isn't available in this view"
              : "Couldn't save here",
        );
      return false;
    }
  }
  if (window.hostBridge && hostBridge.use) {
    if (!downloadsApi) {
      toast("Downloads aren't available in this view");
      return false;
    }
    try {
      await downloadsApi.save({ filename, data });
      return true;
    } catch (e) {
      const c = e && e.code;
      if (c !== "declined")
        toast(c === "rate_limited" ? "A save prompt is already open" : "Couldn't save here");
      return false;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
  return true;
}
document.getElementById("bImg").onclick = async () => {
  const btn = document.getElementById("bImg");
  btn.disabled = true;
  const old = btn.textContent;
  btn.textContent = "Making image…";
  // the sheet is laid out off-screen without its edit toggles, then the shared exporter draws it
  const box = document.createElement("div");
  box.className = "sheet-export pt-offscreen";
  box.innerHTML = sheetHTML(currentBuild());
  box.querySelectorAll(".rtoggle").forEach((t) => t.remove());
  document.body.appendChild(box);
  try {
    const b = currentBuild();
    await ptExportSave((plainText(b.name) || "Build").replace(/\.+$/, "") || "Build", {
      toast,
      els: box,
      title: "",
    });
  } finally {
    box.remove();
    btn.disabled = false;
    btn.textContent = old;
  }
};
let downloadsApi = null;
(async () => {
  try {
    if (window.hostBridge && hostBridge.use) downloadsApi = await hostBridge.use("downloads");
  } catch (e) {
    downloadsApi = null;
  }
})();
// the toolkit's pictures are separate files; a downloaded build must open anywhere, so they go inside it
async function inlinePics(html) {
  const urls = [...new Set([...html.matchAll(/src="(https?:[^"]+)"/g)].map((m) => m[1]))];
  const map = {};
  await Promise.all(
    urls.map(async (u) => {
      try {
        const bl = await (await fetch(u)).blob();
        map[u] = await new Promise((ok, no) => {
          const r = new FileReader();
          r.onload = () => ok(r.result);
          r.onerror = no;
          r.readAsDataURL(bl);
        });
      } catch (e) {}
    }),
  );
  return html.replace(/src="(https?:[^"]+)"/g, (m, u) => (map[u] ? `src="${map[u]}"` : m));
}
document.getElementById("bDl").onclick = async () => {
  const b = currentBuild();
  const html = await inlinePics(fileHTML(b));
  const filename =
    ((plainText(b.name) || "Build").replace(/[\\/:*?"<>|]+/g, " ").trim() || "Build") +
    " - Prospecting Build.html";
  if (await saveFile(filename, html)) toast("Download started");
};
document.getElementById("imp").addEventListener("change", (e) => {
  const f = e.target.files && e.target.files[0];
  e.target.value = "";
  if (!f) return;
  if (f.size > 4e7) {
    toast("That file is too big to be a build sheet");
    return;
  }
  const rd = new FileReader();
  rd.onerror = () => toast("Couldn't read that file");
  rd.onload = () => {
    try {
      const m = String(rd.result).match(
        /<script type="application\/json" id="build-data">([\s\S]*?)<\/script>/,
      );
      const o = m && JSON.parse(m[1]);
      if (
        !o ||
        o.app !== "prospecting-build-sheets" ||
        !o.build ||
        !o.build.museum ||
        typeof o.build.museum !== "object"
      )
        throw 0;
      const nb = Object.assign(tidyBuild(o.build), { id: newId() }),
        out = cleanNames(nb);
      builds.push(nb);
      currentId = nb.id;
      persist();
      renderAll();
      toast([`Imported “${nb.name || "Untitled build"}”`, outTxt(out)].filter(Boolean).join(". "));
    } catch (err) {
      toast("That file isn't a build sheet from this page");
    }
  };
  rd.readAsText(f);
});

// ---------- view tabs, toast ----------
// ---------- editing straight from the sheet: a click opens just that part's fields in a small panel ----------
let openPart = null;
const editPopup = document.getElementById("edpop");
const partName = (p) => {
  const m = p.match(/^slot-(\w+)-(\d+)$/);
  if (m) return `${m[1]} slot ${+m[2] + 1}`;
  return (
    {
      info: "Build info",
      mod: "Museum modifier",
      extra: "Backup minerals",
      charm: "Charm",
      neck: "Necklace",
      rings: "Rings",
      runes: "Runes",
      pan: "Pan",
      shovel: "Shovel",
      extras: "Extra rows",
    }[p] || "Edit"
  );
};
// show only the chosen part: hide everything in the editor that isn't it or one of its parents
function markPart() {
  const ed = document.getElementById("editor");
  ed.querySelectorAll(".edhide").forEach((x) => x.classList.remove("edhide"));
  if (!openPart) return;
  const t = ed.querySelector(`[data-part="${openPart}"]`);
  if (!t) {
    closePartEditor();
    return;
  }
  for (let n = t; n && n !== ed; n = n.parentElement)
    [...n.parentElement.children].forEach((c) => {
      if (c !== n) c.classList.add("edhide");
    });
}
function openPartEditor(part, anchor) {
  openPart = part;
  document.getElementById("edT").textContent = partName(part);
  editPopup.hidden = false;
  markPart();
  document.querySelectorAll("#sheet .edon").forEach((x) => x.classList.remove("edon"));
  anchor.classList.add("edon");
  // place it under what was clicked, kept on screen
  const r = anchor.getBoundingClientRect(),
    W = Math.min(480, document.documentElement.clientWidth - 16);
  editPopup.style.width = W + "px";
  editPopup.style.left =
    Math.max(8, Math.min(r.left, document.documentElement.clientWidth - W - 8)) + scrollX + "px";
  popupAnchor = anchor;
  placePop();
  const f = document
    .querySelector(`#editor [data-part="${part}"]`)
    .querySelector("input:not([type=checkbox]):not([readonly]),textarea,select");
  // a slot opens straight onto its mineral list
  const add = /^slot-/.test(part)
    ? document.querySelector(`#editor [data-part="${part}"] [data-act="add"]`)
    : null;
  if (add) add.focus({ preventScroll: true });
  else if (f) f.focus({ preventScroll: true });
  requestAnimationFrame(() => {
    try {
      editPopup.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } catch (e) {}
  });
}
// under the part if it fits inside the page, otherwise above it; redone when the panel changes size
let popupAnchor = null;
function placePop() {
  if (editPopup.hidden || !popupAnchor || !popupAnchor.isConnected) return;
  const r = popupAnchor.getBoundingClientRect(),
    H = editPopup.offsetHeight,
    pageH = document.querySelector(".wrap").offsetHeight;
  const below = r.bottom + 6 + scrollY;
  editPopup.style.top =
    (below + H <= pageH || r.top + scrollY - H - 6 < 8 ? below : r.top + scrollY - H - 6) + "px";
}
try {
  new ResizeObserver(placePop).observe(editPopup);
} catch (e) {}
function closePartEditor() {
  openPart = null;
  editPopup.hidden = true;
  markPart();
  document.querySelectorAll("#sheet .edon").forEach((x) => x.classList.remove("edon"));
}
document.getElementById("edX").onclick = closePartEditor;
document.addEventListener(
  "click",
  (e) => {
    if (editPopup.contains(e.target) || e.target.closest(".sbox,.sgx,.toast")) return;
    const t = e.target.closest("#sheet [data-ed]");
    if (t && !e.target.closest(".rtoggle")) {
      e.preventDefault();
      openPartEditor(t.dataset.ed, t);
      return;
    }
    if (!editPopup.hidden) closePartEditor();
  },
  true,
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !editPopup.hidden && !suggest) {
    closePartEditor();
  }
  const t = e.target.closest && e.target.closest("#sheet [data-ed]");
  if (t && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    openPartEditor(t.dataset.ed, t);
  }
});
document.addEventListener("click", (e) => {
  const m = document.getElementById("sMenu");
  if (!m || !m.open) return;
  if (!m.contains(e.target) || e.target.closest(".smi")) m.open = false;
});
document.addEventListener("keydown", (e) => {
  const m = document.getElementById("sMenu");
  if (e.key === "Escape" && m && m.open) {
    m.open = false;
    m.querySelector("summary").focus();
  }
});
let pendingTimer;
function toast(m) {
  let el = document.querySelector(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = m;
  el.hidden = false;
  clearTimeout(pendingTimer);
  pendingTimer = setTimeout(() => (el.hidden = true), m.length > 50 ? 4500 : 1700);
}
// ---- My setup <-> build sheet ----

// ---- suggestion lists that show what each option does ----
const SUGGEST_INFO = (() => {
  const D = (() => {
    try {
      return window.parent.PTDATA || {};
    } catch (e) {
      return {};
    }
  })();
  const X = D.x2 || {},
    E = D.ench || {},
    G = D.gear || {};
  const k = (t) =>
    String(t)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  const I = {};
  const put = (list, name, sub, det) => {
    (I[list] = I[list] || {})[k(name)] = { sub, det };
  };
  put("dl-rune", "Clear", "Empty this rune slot", "");
  ["dl-charm", "dl-neck", "dl-ring", "dl-pan", "dl-shovel", "dl-panen", "dl-shen", "dl-trinket"].forEach(
    (l) => put(l, "Clear", "Empty this slot", ""),
  );
  put("dl-rune", "Any rune", "Any rune you like works in this slot", "");
  (X.runes || []).forEach((r) => put("dl-rune", r.n, r.d, ""));
  (X.trinkets || []).forEach((t) =>
    put("dl-trinket", t.n, t.fx, [t.where, t.quest && t.quest + " quest"].filter(Boolean).join(", ")),
  );
  const fx = (e) =>
    [
      ...Object.entries(e.a || {}).map(([s, v]) => `${s} +${v}`),
      ...Object.entries(e.m || {}).map(([s, v]) => `${s} ×${v}`),
    ].join(", ");
  (E.pan || []).forEach((e) =>
    put(
      "dl-panen",
      e.n,
      fx(e) || "No stat bonus",
      `Chance per roll: Aurorite ${e.ch[0]}, Aetherite ${e.ch[1]}, Aetherium ${e.ch[2]}` +
        (e.src ? `, Also from: ${e.src}` : ""),
    ),
  );
  (E.shovel || []).forEach((e) =>
    put(
      "dl-shen",
      e.n,
      e.d || "",
      `Chance per roll: Aetherite ${e.ch[0]}, Aetherium ${e.ch[1]}` +
        (e.lock ? ", Needs the Seed of Light quest" : ""),
    ),
  );
  [
    ["Alchemist's Crucible", "Can upgrade the modifier on minerals (which ones isn't fully listed)", ""],
    [
      "Beach Umbrella",
      "Every modified item panned gives +25 base luck for the next pan",
      "Bought at Seashell Isle",
    ],
    [
      "Duplicator",
      "Mythic and Exotic ores have a 10% chance to be duplicated",
      "Found at Starfall River, needs Crafting Mastery 5",
    ],
    [
      "Golden Chalice",
      "Dug-up treasure maps have a 20% chance to yield a Legendary Treasure Chest, which gives 2 treasure chests.",
      "Found at Fortune River Delta, needs Treasure Mastery 5",
    ],
    [
      "Mass Reactor",
      "Pans with more than 20 ores destroy the extra and give +25 base luck next pan per destroyed item",
      "Quest at Rotwood Swamp",
    ],
    [
      "Tombstone",
      "Summons the Halloween Spirit to pan for you and empowers the Pumpkin Set",
      "Found at Haunted Creek",
    ],
  ].forEach(([n, a, b]) => put("dl-trinket", n, a, b));
  (G.pans || []).forEach((p) => {
    const sub = [
      p.luck && `Luck ${p.luck}`,
      p.capacity && `Capacity ${p.capacity}`,
      p.strength && `Shake str ${p.strength}`,
      p.speed && `Shake Speed ${p.speed}`,
    ]
      .filter(Boolean)
      .join(", ");
    put(
      "dl-pan",
      p.name,
      sub,
      [
        p.passive && p.passive !== "None" ? "Passive: " + p.passive : "",
        p.price ? "Price: " + p.price : "",
        p.location ? "Where: " + p.location : "",
      ]
        .filter(Boolean)
        .join(", "),
    );
    if (/ Pan$/.test(p.name)) put("dl-pan", p.name.replace(/ Pan$/, ""), sub, I["dl-pan"][k(p.name)].det);
  });
  (G.shovels || []).forEach((p) => {
    const sub = [
      p.strength && `Dig str ${p.strength}`,
      p.speed && `Dig Speed ${p.speed}`,
      p.toughness && `Toughness ${p.toughness}`,
    ]
      .filter(Boolean)
      .join(", ");
    put(
      "dl-shovel",
      p.name,
      sub,
      [p.price ? "Price: " + p.price : "", p.location ? "Where: " + p.location : ""]
        .filter(Boolean)
        .join(", "),
    );
    if (/ Shovel$/.test(p.name))
      put("dl-shovel", p.name.replace(/ Shovel$/, ""), sub, I["dl-shovel"][k(p.name)].det);
  });
  // pans and shovels: picture plus their stats, same look as equipment
  [
    ["dl-pan", G.pans || [], / Pan$/, "Pan"],
    ["dl-shovel", G.shovels || [], / Shovel$/, "Shovel"],
  ].forEach(([l, list, re, kind]) =>
    list.forEach((p) => {
      const img = (G.img || {})[p.image] || "";
      [p.name, re.test(p.name) ? p.name.replace(re, "") : null].filter(Boolean).forEach((n) => {
        const e = I[l][k(n)];
        if (!e) return;
        e.img = img;
        e.rc = "var(--line)";
        e.html = `<b>${escapeHtml(p.name)}</b><span class="eqh">${kind}${p.section && !/^(Main|List)/.test(p.section) ? ", limited" : ""}</span>${e.sub ? `<span class="eqh">${escapeHtml(e.sub)}</span>` : ""}${e.det ? `<span class="eqh" data-lx="l-a18ac8">${escapeHtml(e.det)}</span>` : ""}`;
      });
    }),
  );
  // equipment: picture, rarity and 6★ max stats, the same look as Equipment loadouts
  const RC = {
    Common: "#a3adb8",
    Uncommon: "#6cc46e",
    Rare: "#68a6f0",
    Epic: "#b880ee",
    Legendary: "#f2b53a",
    Mythic: "#f0687f",
    Exotic: "#f17ad6",
    Ascended: "#ffd36b",
  };
  const SK = {
    "luck": "luck",
    "capacity": "cap",
    "size boost": "size",
    "dig strength": "digstr",
    "dig speed": "digspd",
    "sell boost": "sell",
    "walk speed": "walk",
    "walkspeed": "walk",
    "modifier boost": "mod",
    "shake strength": "shkstr",
    "shake speed": "shkspd",
    "inventory size": "inv",
    "jump power": "jump",
  };
  const SC = (n) => {
    const q = SK[String(n).toLowerCase()];
    return q ? `var(--k-${q})` : "";
  };
  const nf = (v) => (+v).toLocaleString("en-US", { maximumFractionDigits: 2 });
  const EQL = { Charm: "dl-charm", Necklace: "dl-neck", Ring: "dl-ring" };
  const LST = { "dl-charm": [], "dl-neck": [], "dl-ring": [] };
  const RO = ["Ascended", "Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
  (D.equip || [])
    .slice()
    .sort((a, b) => RO.indexOf(a.r) - RO.indexOf(b.r) || a.n.localeCompare(b.n))
    .forEach((x) => {
      const l = EQL[x.slot];
      if (!l) return;
      LST[l].push(x.n);
      const st = (x.st || []).map((s) => [s[0], s[4], s[5]]);
      put(
        l,
        x.n,
        x.r +
          ", " +
          st
            .slice(0, 3)
            .map(([n, v, p]) => `${n} +${nf(v)}${p ? "%" : ""}`)
            .join(", ") +
          (st.length > 3 ? "…" : ""),
        "",
      );
      const e = I[l][k(x.n)];
      e.img = x.img ? (D.eimg || {})[x.img] || "" : "";
      e.rc = RC[x.r] || "";
      e.html = `<b style="color:${RC[x.r] || "inherit"}">${escapeHtml(x.n)}</b><span class="eqh">${x.r} ${escapeHtml(x.slot)}, stats at 6★, 100% quality</span>${st.map(([n, v, p]) => `<span class="eql"><span style="color:${SC(n) || "inherit"}">${escapeHtml(n)}</span><span>+${nf(v)}${p ? "%" : ""}</span></span>`).join("")}${x.d ? `<span class="eqh" data-lx="l-a18ac8">${escapeHtml(x.d)}</span>` : ""}`;
    });
  // equipment mutations: hovering one shows what it does to the item (stats multiplied, plus any flat bonus)
  const MPCT = new Set(["Shake Speed", "Dig Speed", "Size Boost", "Modifier Boost", "Sell Boost"]);
  put("dl-mut", "No mutation", "", "");
  I["dl-mut"][k("No mutation")].html = `<b>No mutation</b><span class="eqh">The item's normal stats</span>`;
  I["dl-mut"][k("No mutation")].plain = true;
  (E.muts || []).forEach((m) => {
    put("dl-mut", m.n, "", "");
    const e = I["dl-mut"][k(m.n)];
    e.plain = true;
    e.col = MUTATION_HEX[m.n] ? mutationColor(m.n) : "";
    const pct = Math.round((m.x - 1) * 100);
    e.html = `<b style="color:${e.col || "inherit"}">${escapeHtml(m.n)}</b><span class="eql"><span>Item's stats</span><span>×${nf(m.x)} (+${pct}%)</span></span>${Object.entries(
      m.a || {},
    )
      .map(
        ([n, v]) =>
          `<span class="eql"><span style="color:${SC(n) || "inherit"}">${escapeHtml(n)}</span><span>+${nf(v)}${MPCT.has(n) ? "%" : ""} flat</span></span>`,
      )
      .join("")}${m.ev ? `<span class="eqh" data-lx="l-a18ac8">${escapeHtml(m.ev)}</span>` : ""}`;
  });
  return { I, k, LST };
})();
const SUGGEST_LISTS = {
  "dl-mut": () => ["No mutation", ...Object.keys(MUTATION_HEX).filter(Boolean)],
  "dl-charm": () => (SUGGEST_INFO.LST["dl-charm"].length ? SUGGEST_INFO.LST["dl-charm"] : SUGGEST.charm),
  "dl-neck": () => (SUGGEST_INFO.LST["dl-neck"].length ? SUGGEST_INFO.LST["dl-neck"] : SUGGEST.neck),
  "dl-ring": () => (SUGGEST_INFO.LST["dl-ring"].length ? SUGGEST_INFO.LST["dl-ring"] : SUGGEST.ring),
  "dl-rune": () => ["Clear", "Any rune", ...RUNE_NAMES],
  "dl-panen": () => PAN_ENCHANTS,
  "dl-shen": () => SHOVEL_ENCHANTS,
  "dl-trinket": () => TRINKETS,
  "dl-pan": () =>
    parentData && parentData.gear && parentData.gear.pans
      ? parentData.gear.pans.map((x) => x.name)
      : SUGGEST.pan,
  "dl-shovel": () =>
    parentData && parentData.gear && parentData.gear.shovels
      ? parentData.gear.shovels.filter((x) => x.name !== "Rusty Shovel").map((x) => x.name)
      : SUGGEST.shovel,
};
const suggestInfo = (list, name) => {
  const t = SUGGEST_INFO.I[list] || {};
  return t[SUGGEST_INFO.k(name)] || null;
};
let suggestBox = null,
  suggestInput = null,
  suggestActive = -1;
function closeSuggest() {
  if (suggestBox) {
    suggestBox.remove();
    suggestBox = null;
    suggestInput = null;
    suggestActive = -1;
  }
}
// rune names already used in the other rune slots (a slot can hold "A/B" alternatives)
const runeParts = (v) =>
  String(v || "")
    .split("/")
    .map((x) => x.trim().toLowerCase())
    .filter((x) => x && x !== "none" && x !== "any rune");
const runesElsewhere = (inp) =>
  new Set(
    [...document.querySelectorAll('#editor [id^="rn-"]')]
      .filter((x) => x !== inp)
      .flatMap((x) => runeParts(x.value)),
  );
// gear slots get a "Clear" option at the top once something is in them
const SUGGEST_CLEARABLE = new Set([
  "dl-charm",
  "dl-neck",
  "dl-ring",
  "dl-pan",
  "dl-shovel",
  "dl-panen",
  "dl-shen",
  "dl-trinket",
]);
let suggestPicking = false;
function openSuggest(inp) {
  if (suggestPicking) return;
  const list = inp.dataset.sg;
  let all = SUGGEST_LISTS[list]();
  if (SUGGEST_CLEARABLE.has(list) && inp.value.trim()) all = ["Clear", ...all];
  if (list === "dl-rune") {
    const used = runesElsewhere(inp);
    all = all.filter((n) => !used.has(n.toLowerCase()));
  }
  const q = inp.value.trim().toLowerCase();
  const opts =
    all.some((o) => o.toLowerCase() === q) || !q
      ? all
      : all.filter((o) => o === "Clear" || o.toLowerCase().includes(q));
  if (!suggestBox) {
    suggestBox = document.createElement("div");
    suggestBox.className = "sgx";
    suggestBox.setAttribute("role", "listbox");
    document.body.appendChild(suggestBox);
  }
  suggestInput = inp;
  const rc = inp.getBoundingClientRect();
  const w = Math.min(Math.max(rc.width, 340), window.innerWidth - 16);
  suggestBox.style.width = w + "px";
  suggestBox.style.left =
    Math.max(8, Math.min(rc.left + scrollX, window.innerWidth - w - 8 + scrollX)) + "px";
  suggestBox.style.top = rc.bottom + scrollY + 4 + "px";
  suggestBox.innerHTML = opts.length
    ? `<ul>${opts
        .map((o, i) => {
          const f = suggestInfo(list, o);
          return f && f.plain
            ? `<li role="option" data-i="${i}" data-v="${escapeHtml(o)}"><b${f.col ? ` style="color:${f.col}"` : ""}>${escapeHtml(o)}</b></li>`
            : f && f.html != null
              ? `<li role="option" class="eqo" data-i="${i}" data-v="${escapeHtml(o)}" style="--rc:${f.rc || "var(--line)"}">${f.img ? `<img src="${f.img}" alt="">` : `<i></i>`}<span class="eqt"><b>${escapeHtml(o)}</b></span></li>`
              : `<li role="option" data-i="${i}" data-v="${escapeHtml(o)}"><b>${escapeHtml(o)}</b>${f && f.sub ? `<span>${escapeHtml(f.sub)}</span>` : ""}</li>`;
        })
        .join("")}</ul><div class="det" hidden></div>`
    : '<div class="none">No matches</div>';
  suggestActive = -1;
}
function focusSuggest(i) {
  if (!suggestBox) return;
  const li = [...suggestBox.querySelectorAll("li")];
  if (!li.length) return;
  suggestActive = (i + li.length) % li.length;
  li.forEach((x, j) => x.classList.toggle("on", j === suggestActive));
  const el = li[suggestActive];
  el.scrollIntoView({ block: "nearest" });
  const f = suggestInfo(suggestInput.dataset.sg, el.dataset.v);
  const d = suggestBox.querySelector(".det");
  if (d) {
    const rune = suggestInput.dataset.sg === "dl-rune";
    d.hidden = !f || (rune && !f.det);
    if (f && f.html != null) {
      d.hidden = false;
      d.innerHTML = f.html;
    } else if (f)
      d.innerHTML = rune
        ? `<b>${escapeHtml(el.dataset.v)}</b><span data-lx="l-87ddc0">${escapeHtml(f.det)}</span>`
        : `<b>${escapeHtml(el.dataset.v)}</b>${escapeHtml(f.sub || "")}${f.det ? `<br><span data-lx="l-87ddc0">${escapeHtml(f.det)}</span>` : ""}`;
  }
}
// picking closes the list (and keeps it closed while the pick is saved); "Clear" empties the slot and its mutation
function pickSuggestion(v) {
  const inp = suggestInput;
  if (inp && inp.dataset.sg === "dl-mut") {
    if (v === "No mutation") v = "";
    inp.style.color = MUTATION_HEX[v] ? mutationColor(v) : "";
  }
  const clr = v === "Clear" && (inp.dataset.sg === "dl-rune" || SUGGEST_CLEARABLE.has(inp.dataset.sg));
  if (clr) v = "";
  inp.value = v;
  closeSuggest();
  suggestPicking = true;
  try {
    inp.dispatchEvent(new Event("input", { bubbles: true }));
    inp.dispatchEvent(new Event("change", { bubbles: true }));
    if (clr) {
      const ms = document.getElementById(inp.id.replace(/-name(-\d+)?$/, "-mut$1"));
      if (ms && ms !== inp && (ms.tagName === "SELECT" || ms.dataset.sg === "dl-mut") && ms.value) {
        ms.value = "";
        ms.style.color = "";
        ms.dispatchEvent(new Event("input", { bubbles: true }));
        ms.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
  } finally {
    suggestPicking = false;
  }
  suggestTitle(inp);
  const n = document.getElementById(inp.id);
  if (n && n === document.activeElement) n.blur();
}
function suggestTitle(inp) {
  const f = suggestInfo(inp.dataset.sg, inp.value);
  inp.title = f ? [f.sub, f.det].filter(Boolean).join("\n") : "";
}
function hookSugg() {
  document.querySelectorAll("#editor input[list]").forEach((inp) => {
    const l = inp.getAttribute("list");
    if (!SUGGEST_LISTS[l]) return;
    inp.dataset.sg = l;
    inp.removeAttribute("list");
    suggestTitle(inp);
  });
}
document.addEventListener("focusin", (e) => {
  const t = e.target;
  if (t.dataset && t.dataset.sg) openSuggest(t);
});
// the same rune can't go in two slots
document.addEventListener(
  "change",
  (e) => {
    const t = e.target;
    if (!t.id || !/^rn-\d$/.test(t.id)) return;
    const used = runesElsewhere(t);
    const dup = runeParts(t.value).find((x) => used.has(x));
    if (!dup) return;
    const nm = RUNE_NAMES.find((n) => n.toLowerCase() === dup) || dup;
    t.value = runeParts(t.value)
      .filter((x) => !used.has(x))
      .map((x) => RUNE_NAMES.find((n) => n.toLowerCase() === x) || x)
      .join("/");
    setPath(currentBuild(), t.id, t.value);
    touch();
    suggestTitle(t);
    toast(`${nm} is already in another rune slot`);
  },
  true,
);
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset && t.dataset.sg && t === document.activeElement) {
    openSuggest(t);
    suggestTitle(t);
  }
});
document.addEventListener("keydown", (e) => {
  if (!suggestBox || e.target !== suggestInput) return;
  if (e.key === "ArrowDown") {
    e.preventDefault();
    focusSuggest(suggestActive + 1);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    focusSuggest(suggestActive - 1);
  } else if (e.key === "Enter" && suggestActive >= 0) {
    e.preventDefault();
    const li = suggestBox.querySelectorAll("li")[suggestActive];
    if (li) pickSuggestion(li.dataset.v);
  } else if (e.key === "Escape" || e.key === "Tab") closeSuggest();
});
document.addEventListener("mouseover", (e) => {
  const li = e.target.closest && e.target.closest(".sgx li");
  if (li) focusSuggest(+li.dataset.i);
});
document.addEventListener("mousedown", (e) => {
  const li = e.target.closest && e.target.closest(".sgx li");
  if (li) {
    e.preventDefault();
    pickSuggestion(li.dataset.v);
    return;
  }
  if (suggestBox && !e.target.closest(".sgx") && e.target !== suggestInput) closeSuggest();
});
document.addEventListener("focusout", (e) => {
  if (e.target === suggestInput)
    setTimeout(() => {
      if (document.activeElement !== suggestInput) closeSuggest();
    }, 120);
});
window.addEventListener(
  "scroll",
  (e) => {
    if (!suggestInput || !suggestBox || suggestBox.contains(e.target)) return;
    const rc = suggestInput.getBoundingClientRect();
    suggestBox.style.top = rc.bottom + scrollY + 4 + "px";
    suggestBox.style.left =
      Math.max(8, Math.min(rc.left + scrollX, window.innerWidth - suggestBox.offsetWidth - 8 + scrollX)) +
      "px";
  },
  true,
);
window.ptSetRunes = (names) => {
  const b = currentBuild();
  b.runeSlots = Array.from({ length: 5 }, (_, i) => (names || [])[i] || "");
  syncRunes(b);
  touch();
  renderEditor();
  toast(`Added ${names.length} rune${names.length === 1 ? "" : "s"} to “${b.name || "this build"}”`);
};
window.ptAddBuild = (src) => {
  const nb = Object.assign(tidyBuild(src), { id: newId(), updated: Date.now() });
  builds.push(nb);
  currentId = nb.id;
  deleteArmed = false;
  persist();
  renderAll();
  toast(`Added “${nb.name}” from My setup`);
};
// a blank sheet to write a build into (the Build advisor's "Write a new build"), opened for editing
window.ptOpenBuild = (id) => {
  if (!builds.some((b) => b.id === id)) return;
  currentId = id;
  viewMode = "edit";
  renderAll();
};
window.ptNewBlankBuild = (name) => {
  const b = blankBuild(name || "");
  builds.push(b);
  currentId = b.id;
  deleteArmed = false;
  persist();
  viewMode = "edit";
  renderAll();
  setTimeout(() => {
    const n = document.getElementById("f-name");
    if (n) n.select();
  }, 50);
  return b.id;
};
window.ptAddBuildText = (txt) => {
  const { b } = fromText(String(txt || ""), blankBuild());
  window.ptAddBuild(b);
};
window.ptListBuilds = () => builds.map((b) => ({ id: b.id, name: plainText(b.name) || "Untitled build" }));
// "Non Euclidean or Rhythmic" / "Abyssal/Sunblessed": the first one is what gets counted
const first = (v) =>
  String(v || "")
    .split(/\s+or\s+|\s*\/\s*|\s*>\s*/i)[0]
    .trim();
function calcState(b0, ringCount) {
  const b = withAny(b0);
  const slots = {};
  const eq = (e) =>
    e && e.name
      ? {
          n: e.name.trim(),
          m: e.mut || "None",
          l: /5★/.test(e.note || "") ? "5" : /1★/.test(e.note || "") ? "1" : /0★/.test(e.note || "") ? "0" : "6",
          q: (() => {
            const m = String(e.note || "").match(/(\d+)%\s*quality/);
            return m ? +m[1] : 100;
          })(),
        }
      : {};
  slots.neck = eq(b.neck);
  slots.charm = eq(b.charm);
  let k = 0;
  let total = 0;
  (b.rings || []).forEach((x) => {
    if (!x.name) return;
    const n = Math.max(1, parseInt(x.count) || 1);
    total += n;
    for (let i = 0; i < n && k < 8; i++) slots["r" + k++] = eq(x);
  });
  if (ringCount === 6 || ringCount === 8) {
    for (let i = 0; i < 8; i++) delete slots["r" + i];
    ringSlots(b, ringCount).forEach(({ x }, i) => {
      slots["r" + i] = eq(x);
    });
  }
  const board = {};
  const u = b.mod && b.mod !== "Any" ? b.mod : "None";
  ORDER.forEach((r) => {
    const sl = b.museum[r] || [];
    board[r] = Array.from({ length: SLOTS[r] }, () => ({ m: null, u: "None" }));
    sl.forEach((s, i) => {
      if (covered(sl, i)) return;
      const k2 = s.m.length > 1 && s.pick > 1 ? Math.min(s.pick, s.m.length) : 1;
      s.m.slice(0, k2).forEach((n, j) => {
        if (n && board[r][i + j]) {
          const o = ownModAt(s, j);
          board[r][i + j] = { m: n, u: o ? (o === "Any" ? "None" : o) : u };
        }
      });
    });
  });
  return {
    extraRings: Math.max(0, total - 8),
    from: plainText(b.name),
    pan: (b.pan.name || "").trim(),
    panEn: first(b.pan.enchant),
    trinket: first(b.pan.trinket),
    shovel: (b.shovel.name || "").trim(),
    shEn: first(b.shovel.enchant),
    slots,
    museumBoard: board,
  };
}
window.ptBuildsList = () =>
  builds.map((b) => ({ id: b.id, name: plainText(b.name) || "Untitled build", kind: "mine" }));
window.ptCalcStateAny = (id, ringCount) => {
  const build = builds.find((b) => b.id === String(id || ""));
  return build ? calcState(build, ringCount) : null;
};
// someone else's build, from a share link (or the ?b= code, or the build's text): its gear for the advisor to score
window.ptCalcStateFromShare = async (s) => {
  s = String(s || "").trim();
  if (!s) return null;
  let q = null;
  try {
    const u = new URL(s);
    q = u.searchParams.get("b");
  } catch (e) {
    const m = s.match(/[?&]b=([^&#\s]+)/);
    if (m) q = m[1];
    else if (/^[a-z][A-Za-z0-9_-]{20,}$/.test(s)) q = s;
  }
  let txt = s;
  if (q) {
    try {
      txt = await window.ptUnpackText(q);
    } catch (e) {
      return null;
    }
  }
  let b;
  try {
    b = fromText(txt, blankBuild()).b;
  } catch (e) {
    return null;
  }
  const st = calcState(b);
  if (!st || (!st.pan && !st.shovel && !Object.keys(st.slots || {}).length)) return null;
  return { name: plainText(b.name) || "Shared build", st };
};
window.ptCalcState = (id) => {
  const b = builds.find((x) => x.id === id) || currentBuild();
  return calcState(b);
};
// a build as spreadsheet rows: every museum slot, piece of gear and note, plus luck and capacity with your boosts
async function sheetRows(b0) {
  const b = withAny(b0);
  const P_ = (v) => plainText(String(v || ""));
  const R = [["Build", P_(b.name)], ["Subtitle", P_(b.subtitle)], ["Author", b.author || ""], []];
  R.push(["Section", "Slot", "Item", "Mutation / modifier", "Note"]);
  ORDER.forEach((r) =>
    (b.museum[r] || []).forEach((s, i) => {
      if (covered(b.museum[r], i)) return;
      const items = s.m.length
        ? (s.pick > 1 ? `pick ${Math.min(s.pick, s.m.length)}: ` : "") +
          s.m.join(s.join === ">" ? " > " : " or ")
        : "Any";
      const mods = s.m.length
        ? s.m
            .map((n, j) => ownModAt(s, j) || b.mod || "")
            .filter(Boolean)
            .filter((x, j, a) => a.indexOf(x) === j)
            .join(" / ")
        : b.mod || "";
      R.push(["Museum", `${r} ${i + 1}`, items, mods, s.mark || ""]);
    }),
  );
  const eq = (lab, e) => {
    if (e && e.name) R.push(["Equipment", lab, e.name, e.mut || "", e.note || ""]);
  };
  eq("Charm", b.charm);
  eq("Necklace", b.neck);
  (b.rings || []).forEach((x) => {
    if (x.name)
      R.push([
        "Equipment",
        "Ring",
        (x.count ? String(x.count).replace("×", "") + "× " : "") + x.name,
        x.mut || "",
        x.note || "",
      ]);
  });
  if (b.runes) R.push(["Runes", "", b.runes, "", ""]);
  if (b.pan && b.pan.name)
    R.push([
      "Pan",
      "",
      b.pan.name,
      b.pan.enchant || "",
      [b.pan.trinket ? "Trinket: " + b.pan.trinket : "", b.pan.note || ""].filter(Boolean).join(", "),
    ]);
  if (b.shovel && b.shovel.name)
    R.push(["Shovel", "", b.shovel.name, b.shovel.enchant || "", b.shovel.note || ""]);
  (b.extras || []).forEach((x) => {
    if (x.name) R.push(["Extra", x.label || "", x.name, "", x.note || ""]);
  });
  String(b.notes || "")
    .split("\n")
    .map(P_)
    .filter((x) => x.trim())
    .forEach((n) => R.push(["Note", "", n.replace(/^-\s*/, ""), "", ""]));
  try {
    const cw = await window.parent.ptCalcWin();
    const t = cw.ptTotalsWithGear(calcState(b0));
    R.push([], ["Stats, with your setup's boosts"]);
    [
      "Luck",
      "Capacity",
      "Shake Strength",
      "Shake Speed",
      "Dig Strength",
      "Dig Speed",
      "Size Boost",
      "Modifier Boost",
      "Sell Boost",
    ].forEach((k) => R.push([k, Math.round(t[k] * 100) / 100]));
  } catch (e) {}
  return R;
}
document.getElementById("bCsv").onclick = async () => {
  const b = SHARED ? SHARED.b : currentBuild();
  if (!b) return;
  document.getElementById("sMenu").open = false;
  if (await ptDownloadCSV((plainText(b.name) || "Build") + " - Prospecting Build", await sheetRows(b)))
    toast("Download started");
};
document.getElementById("bCalc").onclick = () => {
  try {
    window.parent.ptSendCalc(calcState(currentBuild()));
  } catch (e) {
    toast("Couldn't reach My setup");
  }
};
function renderAll() {
  renderSelect();
  renderEditor();
  renderSheet();
  renderMTot();
  histBtns();
}
// builds saved earlier: the right shape, and each museum mineral in one slot only
{
  const was = builds.findIndex((b) => b.id === currentId);
  builds = builds.map(tidyBuild);
  if (!builds.some((b) => b.id === currentId)) currentId = builds[Math.max(0, was)].id;
}
renderAll();
persist();
// a share link (?b=…): show that build read-only on top, until it's copied or closed
function dropShareParam() {
  try {
    const L = new URL(window.parent.location.href);
    if (!L.searchParams.has("b") && !L.searchParams.has("featured")) return;
    L.searchParams.delete("b");
    L.searchParams.delete("featured");
    window.parent.history.replaceState(null, "", L.pathname + L.search + L.hash);
  } catch (e) {}
}
function endShared() {
  SHARED = null;
  dropShareParam();
  renderSheet();
}
(async () => {
  let params;
  try {
    params = new URLSearchParams(window.parent.location.search);
  } catch (e) {
    return;
  }
  const q = params.get("b"),
    featured = params.get("featured");
  if (!q) {
    if (featured) {
      dropShareParam();
      toast("This published build has been removed.");
    }
    return;
  }
  try {
    const txt = await ptUnpackText(q);
    const { b } = fromText(txt, blankBuild());
    SHARED = { b, txt };
    renderSheet();
    window.scrollTo(0, 0);
  } catch (e) {
    toast("That share link looks broken");
    dropShareParam();
  }
})();
document.getElementById("bShare").onclick = async () => {
  const b = currentBuild();
  if (!b) return;
  const url = await ptCopyShare(toText(b));
  if (!url) {
    toast("Couldn't copy, your browser blocked it");
    return;
  }
  toast(url.length > 1900 ? "Link copied (long, but it works)" : "Share link copied");
};
document.addEventListener("click", (e) => {
  if (!SHARED) return;
  if (e.target.closest("#shCopy")) {
    const nb = Object.assign(JSON.parse(JSON.stringify(SHARED.b)), { id: newId(), updated: Date.now() });
    builds.push(nb);
    currentId = nb.id;
    SHARED = null;
    dropShareParam();
    persist();
    renderAll();
    toast("Copied to your builds");
    return;
  }
  if (e.target.closest("#shCalc")) {
    try {
      window.parent.ptSendCalc(calcState(SHARED.b));
    } catch (err) {
      toast("Couldn't reach My setup");
    }
    return;
  }
  if (e.target.closest("#shX")) {
    endShared();
    return;
  }
  if (e.target.closest("#buildSel,#bNew,#bDup,.vtoggle [data-view]")) endShared();
});

// Ctrl+Z / Ctrl+Y (or Ctrl+Shift+Z) undo and redo the build; inside a text box the box's own undo runs instead
document.getElementById("bUndo").onclick = () => histGo(-1);
document.getElementById("bRedo").onclick = () => histGo(1);
document.addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k !== "z" && k !== "y") return;
  const t = e.target;
  if (
    t &&
    (t.tagName === "TEXTAREA" ||
      (t.tagName === "INPUT" && !["checkbox", "radio", "button"].includes(t.type)) ||
      t.isContentEditable)
  )
    return;
  e.preventDefault();
  histGo(k === "y" || e.shiftKey ? 1 : -1);
});
histCommit();
