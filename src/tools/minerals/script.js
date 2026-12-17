const MINERALS = %%MINS%%;
try {
  ((window.parent.PTCUSTOM || {}).mins || []).forEach((m) => MINERALS.push(m));
} catch (e) {}
const EQUIP_INGREDIENTS = {
  "Gold Ring": { "r": "Common", "n": "", "i": [[3, "Gold"]] },
  "Garden Glove": {
    "r": "Common",
    "n": "",
    "i": [
      [5, "Pyrite"],
      [1, "Titanium"],
      [5, "Gold"],
    ],
  },
  "Lapis Armband": {
    "r": "Rare",
    "n": "",
    "i": [
      [4, "Gold"],
      [2, "Lapis Lazuli"],
    ],
  },
  "Crown": {
    "r": "Legendary",
    "n": "",
    "i": [
      [8, "Gold"],
      [3, "Ruby"],
      [2, "Emerald"],
      [1, "Diamond"],
      [3, "Sapphire"],
    ],
  },
  "Krampus Chains": {
    "r": "Exotic",
    "n": "limited",
    "i": [
      [1, "Krampus Coal"],
      [6, "Hollystone"],
      [2, "Rime Pearl"],
      [3, "Frostshard"],
    ],
  },
  "Frostbound Band": {
    "r": "Exotic",
    "n": "limited",
    "i": [
      [1, "North Star"],
      [3, "Frostshard"],
      [4, "Rime Pearl"],
      [5, "Hollystone"],
    ],
  },
  "Snow Globe Locket": {
    "r": "Mythic",
    "n": "limited",
    "i": [
      [2, "Frostshard"],
      [2, "Rime Pearl"],
      [5, "Peppermint Prism"],
    ],
  },
  "Mistletoe Ring": {
    "r": "Mythic",
    "n": "limited",
    "i": [
      [1, "Frostshard"],
      [2, "Peppermint Prism"],
      [3, "Hollystone"],
      [6, "Candy Cane"],
    ],
  },
  "Elf's Mittens": {
    "r": "Legendary",
    "n": "limited",
    "i": [
      [5, "Candy Cane"],
      [8, "Tinsel Quartz"],
    ],
  },
  "5 Gold Rings": {
    "r": "Legendary",
    "n": "limited",
    "i": [
      [7, "Candy Cane"],
      [2, "Peppermint Prism"],
      [20, "Gold"],
    ],
  },
  "Helm of the Round": {
    "r": "Mythic",
    "n": "",
    "i": [
      [5, "Rose Gold"],
      [1, "Mythril"],
      [1, "Radiant Gold"],
      [5, "Gold"],
    ],
  },
  "Clockwork": {
    "r": "Ascended",
    "n": "",
    "i": [
      [1, "Celestium"],
      [5, "Gold"],
      [3, "Dinosaur Skull"],
      [2, "Bloodstone"],
    ],
  },
  "Amethyst Pendant": {
    "r": "Common",
    "n": "",
    "i": [
      [2, "Amethyst"],
      [8, "Platinum"],
    ],
  },
  "Heart of the Ocean": {
    "r": "Epic",
    "n": "",
    "i": [
      [10, "Coral"],
      [5, "Silver Clamshell"],
      [3, "Golden Pearl"],
    ],
  },
  "Fossilized Crown": {
    "r": "Exotic",
    "n": "",
    "i": [
      [1, "Dinosaur Skull"],
      [5, "Cinnabar"],
      [1, "Volcanic Core"],
      [5, "Dragon Bone"],
    ],
  },
  "Umbrite Ring": {
    "r": "Exotic",
    "n": "",
    "i": [
      [1, "Umbrite"],
      [3, "Chrysoberyl"],
      [3, "Painite"],
      [1, "Dinosaur Skull"],
      [5, "Specterite"],
    ],
  },
  "Ring of Champions": {
    "r": "Ascended",
    "n": "",
    "i": [
      [1, "Cryonic Artifact"],
      [1, "Dinosaur Skull"],
      [1, "Eternium"],
      [1, "Astral Spore"],
      [1, "Vineheart"],
      [1, "Umbrite"],
      [1, "Bloodstone"],
    ],
  },
  "Frostthorn Pendant": {
    "r": "Exotic",
    "n": "",
    "i": [
      [1, "Cryonic Artifact"],
      [5, "Tourmaline"],
      [10, "Cobalt"],
      [2, "Frostshard"],
      [5, "Aquamarine"],
    ],
  },
  "Witch Hat": {
    "r": "Exotic",
    "n": "limited",
    "i": [
      [1, "Inferlume"],
      [1, "Prismara"],
      [1, "Volcanic Core"],
      [1, "Pumpkin Soul"],
      [1, "Cryonic Artifact"],
    ],
  },
  "Jade Armband": { "r": "Uncommon", "n": "", "i": [[4, "Jade"]] },
  "Opal Amulet": {
    "r": "Epic",
    "n": "",
    "i": [
      [3, "Jade"],
      [1, "Opal"],
    ],
  },
  "Phoenix Heart": {
    "r": "Mythic",
    "n": "",
    "i": [
      [1, "Inferlume"],
      [3, "Uranium"],
      [2, "Starshine"],
    ],
  },
  "Sun's Gift": {
    "r": "Exotic",
    "n": "",
    "i": [
      [10, "Inferlume"],
      [5, "Agate"],
      [1, "Solarium"],
      [1, "Starpiercer"],
    ],
  },
  "Phoenix Wings": {
    "r": "Mythic",
    "n": "",
    "i": [
      [1, "Flarebloom"],
      [2, "Cinnabar"],
      [2, "Fire Opal"],
    ],
  },
  "Bunny Ears": {
    "r": "Mythic",
    "n": "limited",
    "i": [
      [2, "Flarebloom"],
      [5, "Catseye"],
      [5, "Luminum"],
      [3, "Pink Diamond"],
    ],
  },
  "Cryogenic Preserver": {
    "r": "Mythic",
    "n": "",
    "i": [
      [1, "Frostshard"],
      [5, "Borealite"],
      [3, "Aetherite"],
      [1, "Mythril"],
    ],
  },
  "Santa Hat": {
    "r": "Mythic",
    "n": "limited",
    "i": [
      [1, "Frostshard"],
      [8, "Candy Cane"],
      [4, "Peppermint Prism"],
    ],
  },
  "Santa's Bag": {
    "r": "Exotic",
    "n": "limited",
    "i": [
      [1, "North Star"],
      [2, "Frostshard"],
      [6, "Peppermint Prism"],
    ],
  },
  "Moon Ring": {
    "r": "Epic",
    "n": "",
    "i": [
      [1, "Iridium"],
      [1, "Moonstone"],
    ],
  },
  "Dragon Claw": {
    "r": "Legendary",
    "n": "",
    "i": [
      [5, "Ammonite Fossil"],
      [2, "Dragon Bone"],
    ],
  },
  "Apocalypse Bringer": {
    "r": "Mythic",
    "n": "",
    "i": [
      [4, "Ashvein"],
      [10, "Ruby"],
      [2, "Palladium"],
      [1, "Painite"],
    ],
  },
  "Spider Bowtie": {
    "r": "Legendary",
    "n": "limited",
    "i": [
      [5, "Bone"],
      [3, "Emerald"],
      [2, "Diamond"],
      [1, "Catseye"],
    ],
  },
  "Guiding Light": {
    "r": "Legendary",
    "n": "",
    "i": [
      [2, "Golden Pearl"],
      [1, "Catseye"],
    ],
  },
  "Royal Federation Crown": {
    "r": "Mythic",
    "n": "",
    "i": [
      [5, "Golden Pearl"],
      [3, "Rose Gold"],
      [1, "Pink Diamond"],
    ],
  },
  "Prismatic Star": {
    "r": "Mythic",
    "n": "",
    "i": [
      [5, "Borealite"],
      [1, "Diamond"],
      [1, "Prismara"],
      [1, "Pink Diamond"],
      [1, "Luminum"],
      [1, "Starshine"],
    ],
  },
  "Gravity Coil": {
    "r": "Epic",
    "n": "",
    "i": [
      [1, "Aurorite"],
      [1, "Moonstone"],
      [1, "Osmium"],
    ],
  },
  "Mass Accumulator": {
    "r": "Legendary",
    "n": "",
    "i": [
      [1, "Aurorite"],
      [1, "Uranium"],
      [2, "Osmium"],
    ],
  },
  "Eye of Fire": {
    "r": "Legendary",
    "n": "",
    "i": [
      [1, "Cinnabar"],
      [1, "Fire Opal"],
      [10, "Pyrelith"],
    ],
  },
  "Mythril Ring": {
    "r": "Mythic",
    "n": "",
    "i": [
      [2, "Tourmaline"],
      [2, "Cinnabar"],
      [1, "Starshine"],
      [1, "Mythril"],
    ],
  },
  "Candy Sack": {
    "r": "Mythic",
    "n": "limited",
    "i": [
      [5, "Cinnabar"],
      [10, "Lost Soul"],
      [2, "Vortessence"],
    ],
  },
  "Purifying Ring": {
    "r": "Mythic",
    "n": "",
    "i": [
      [10, "Diopside"],
      [5, "Diamond"],
      [1, "Chrysoberyl"],
      [1, "Bismuth"],
      [5, "Mercury"],
    ],
  },
  "Solar Ring": {
    "r": "Mythic",
    "n": "",
    "i": [
      [2, "Fire Opal"],
      [1, "Vortessence"],
      [1, "Volcanic Core"],
      [10, "Pyronium"],
    ],
  },
  "Celestial Rings": {
    "r": "Mythic",
    "n": "",
    "i": [
      [2, "Catseye"],
      [1, "Vortessence"],
      [8, "Meteoric Iron"],
      [5, "Moonstone"],
    ],
  },
  "Guardian Pendant": {
    "r": "Exotic",
    "n": "",
    "i": [
      [5, "Catseye"],
      [5, "Agate"],
      [5, "Prismara"],
      [1, "Key of Life"],
    ],
  },
  "Dredge Master's Ring": {
    "r": "Exotic",
    "n": "",
    "i": [
      [1, "Adamantine"],
      [3, "Chrysoberyl"],
      [3, "Prismara"],
      [5, "Aquamarine"],
      [1, "Umbrite"],
    ],
  },
  "Ring of Thorns": {
    "r": "Mythic",
    "n": "",
    "i": [
      [5, "Glowmoss"],
      [1, "Chrysoberyl"],
      [2, "Painite"],
      [5, "Lightshard"],
      [5, "Firefly Stone"],
    ],
  },
  "Amulet of Life": {
    "r": "Mythic",
    "n": "",
    "i": [
      [1, "Chrysoberyl"],
      [1, "Prismara"],
      [5, "Specterite"],
    ],
  },
  "Antlers of Life": {
    "r": "Exotic",
    "n": "",
    "i": [
      [3, "Chrysoberyl"],
      [1, "Vineheart"],
      [2, "Radiant Gold"],
      [10, "Firefly Stone"],
    ],
  },
  "Ring of Harvest": {
    "r": "Legendary",
    "n": "limited",
    "i": [
      [1, "Lost Soul"],
      [5, "Lapis Lazuli"],
      [3, "Bone"],
      [10, "Rock Candy"],
    ],
  },
  "Amulet of Spirits": {
    "r": "Mythic",
    "n": "limited",
    "i": [
      [1, "Vortessence"],
      [1, "Painite"],
      [10, "Bone"],
      [5, "Lost Soul"],
    ],
  },
  "Venomshank": {
    "r": "Exotic",
    "n": "",
    "i": [
      [1, "Bloodstone"],
      [3, "Mythril"],
      [10, "Bismuth"],
      [3, "Star Garnet"],
    ],
  },
  "Otherworldly Ring": {
    "r": "Exotic",
    "n": "",
    "i": [
      [1, "Astral Spore"],
      [1, "Vineheart"],
      [3, "Red Beryl"],
      [10, "Gloomcap"],
    ],
  },
  "Timelocked Soul": {
    "r": "Exotic",
    "n": "",
    "i": [
      [1, "Eternium"],
      [1, "Astral Spore"],
      [3, "Red Beryl"],
      [5, "Radiant Gold"],
      [1, "Umbrite"],
    ],
  },
  "Meteor Core": {
    "r": "Exotic",
    "n": "",
    "i": [
      [5, "Sunstone"],
      [1, "Astral Spore"],
      [1, "Singularium"],
      [10, "Depleted Shard"],
    ],
  },
  "Accretion Disk": {
    "r": "Exotic",
    "n": "",
    "i": [
      [1, "Celestium"],
      [5, "Sunstone"],
      [1, "Eternium"],
      [10, "Mythril"],
    ],
  },
  "Excalibur": {
    "r": "Exotic",
    "n": "",
    "i": [
      [1, "Adamantine"],
      [10, "Radiant Gold"],
      [2, "Prismara"],
      [5, "Mythril"],
    ],
  },
  "Starlight Wings": {
    "r": "Exotic",
    "n": "",
    "i": [
      [5, "Vortessence"],
      [5, "Star Garnet"],
      [1, "Starpiercer"],
      [10, "Depleted Shard"],
    ],
  },
  "Ring of the Stars": {
    "r": "Ascended",
    "n": "",
    "i": [
      [1, "Celestium"],
      [1, "Starpiercer"],
      [1, "Singularium"],
    ],
  },
  "Lunar Mask": {
    "r": "Exotic",
    "n": "",
    "i": [
      [1, "Singularium"],
      [3, "Umbrite"],
      [1, "Eye of the Sands"],
      [5, "Aetherium"],
    ],
  },
  "Shell Necklace": {
    "r": "Mythic",
    "n": "limited",
    "i": [
      [5, "Ammonite Fossil"],
      [5, "Nautilus Shell"],
      [1, "Inferlume"],
    ],
  },
  "Waverider": {
    "r": "Exotic",
    "n": "limited",
    "i": [
      [1, "Forgotten Totem"],
      [2, "Painite"],
      [2, "Inferlume"],
      [10, "Nautilus Shell"],
    ],
  },
  "Ruby Ring": {
    "r": "Rare",
    "n": "",
    "i": [
      [5, "Platinum"],
      [1, "Ruby"],
    ],
  },
  "Pearl Necklace": { "r": "Uncommon", "n": "", "i": [[8, "Pearl"]] },
  "Speed Coil": {
    "r": "Rare",
    "n": "",
    "i": [
      [3, "Neodymium"],
      [1, "Meteoric Iron"],
      [5, "Titanium"],
    ],
  },
  "Smoke Ring": { "r": "Uncommon", "n": "", "i": [[4, "Smoky Quartz"]] },
  "Lava Lantern": {
    "r": "Epic",
    "n": "",
    "i": [
      [5, "Peridot"],
      [5, "Onyx"],
      [3, "Pyronium"],
    ],
  },
  "Meteor Ring": { "r": "Rare", "n": "", "i": [[3, "Meteoric Iron"]] },
  "Vortex Ring": {
    "r": "Exotic",
    "n": "",
    "i": [
      [2, "Prismara"],
      [1, "Voidstone"],
      [3, "Vortessence"],
    ],
  },
  "Lightkeeper's Ring": {
    "r": "Legendary",
    "n": "",
    "i": [
      [2, "Opal"],
      [1, "Luminum"],
    ],
  },
  "Pumpkin Lord": {
    "r": "Exotic",
    "n": "limited",
    "i": [
      [1, "Pumpkin Soul"],
      [1, "Radiant Gold"],
      [10, "Lost Soul"],
    ],
  },
  "Dullahan's Curse": {
    "r": "Exotic",
    "n": "limited",
    "i": [
      [4, "Pumpkin Soul"],
      [10, "Lost Soul"],
      [1, "Moonspire"],
    ],
  },
  "Titanium Ring": { "r": "Common", "n": "", "i": [[5, "Titanium"]] },
  "Topaz Necklace": {
    "r": "Uncommon",
    "n": "",
    "i": [
      [3, "Titanium"],
      [1, "Topaz"],
    ],
  },
  "Scarab Signet": {
    "r": "Exotic",
    "n": "",
    "i": [
      [1, "Canopic Gold"],
      [1, "Key of Life"],
      [3, "Scarab Amber"],
    ],
  },
  "Embalmer's Ring": {
    "r": "Exotic",
    "n": "",
    "i": [
      [1, "Eye of the Sands"],
      [10, "Natron Salt"],
      [1, "Ushabti"],
    ],
  },
  "Heart Scarab": {
    "r": "Exotic",
    "n": "",
    "i": [
      [1, "Eternal Lotus"],
      [1, "Feather of Ma'at"],
      [5, "Scarab Amber"],
    ],
  },
  "Nemes of the Pharaoh": {
    "r": "Exotic",
    "n": "",
    "i": [
      [3, "Canopic Gold"],
      [2, "Sky Iron"],
      [1, "Solarium"],
    ],
  },
  "Ring of Ra": {
    "r": "Ascended",
    "n": "",
    "i": [
      [5, "Eternal Lotus"],
      [1, "Eye of the Sands"],
      [3, "Feather of Ma'at"],
      [1, "Key of Life"],
      [1, "Solarium"],
      [10, "Ushabti"],
    ],
  },
};
const ORDER = ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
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
const MINERAL_BY_NAME = Object.fromEntries(MINERALS.map((m) => [m.n.toLowerCase(), m]));
const escapeHtml = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const rarityColor = (r) => "var(--c-" + String(r).toLowerCase() + ")";
const parseNum = (v) => parseFloat(String(v).replace(/,/g, "")) || 0;
const oneIn = (s) =>
  parseFloat(
    String(s)
      .split("=")[0]
      .replace(/1 in\s*/, "")
      .replace(/,/g, ""),
  ) || Infinity;
const odds = (s) => "~1 in " + (isFinite(oneIn(s)) ? oneIn(s).toLocaleString("en-US") : "?");
const formatMultiplier = (v) => (v < 0 ? "−" : "+") + Math.abs(v) + "×";
const baseLoc = (n) =>
  n.replace(/\s*\((inside|outside) Firefly Zones\)/, "").replace(/\s*\(when in the loot pool\)/, "");
const museumText = (m) =>
  m.mu
    ? m.mu.b
        .map(([s, v]) => `<span class="${v < 0 ? "neg" : ""}">${s} <em>${formatMultiplier(v)}</em></span>`)
        .join(", ")
    : "-";
let filters = { q: "", loc: "", sort: "rarity", rar: new Set(), stat: "", rev: false };
try {
  const s = JSON.parse(localStorage.getItem("pm-filters") || "null");
  if (s) {
    filters.sort = s.sort && s.sort !== "chance" ? s.sort : "rarity";
    filters.rev = !!s.rev;
    filters.stat = s.stat || "";
    filters.rar = new Set(s.rar || []);
  }
} catch (e) {}
const save = () => {
  try {
    localStorage.setItem(
      "pm-filters",
      JSON.stringify({ sort: filters.sort, stat: filters.stat, rar: [...filters.rar], rev: filters.rev }),
    );
  } catch (e) {}
};

const locs = [...new Set(MINERALS.flatMap((m) => m.ch.map((c) => baseLoc(c[0]))))].sort();
document
  .getElementById("loc")
  .insertAdjacentHTML(
    "beforeend",
    locs.map((l) => `<option value="${escapeHtml(l)}">${escapeHtml(l)}</option>`).join(""),
  );
const rarityFilter = document.getElementById("rar");
const allRaritiesButton = document.createElement("button");
allRaritiesButton.type = "button";
allRaritiesButton.className = "chip";
allRaritiesButton.textContent = "All";
rarityFilter.appendChild(allRaritiesButton);
const drawRar = () => {
  allRaritiesButton.setAttribute("aria-pressed", String(!filters.rar.size));
  rarityFilter
    .querySelectorAll(".chip.r")
    .forEach((b) => b.setAttribute("aria-pressed", String(filters.rar.has(b.textContent))));
};
allRaritiesButton.onclick = () => {
  filters.rar.clear();
  drawRar();
  save();
  render();
};
ORDER.forEach((r) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "chip r";
  b.style.setProperty("--rc", rarityColor(r));
  b.textContent = r;
  b.onclick = () => {
    filters.rar.has(r) ? filters.rar.delete(r) : filters.rar.add(r);
    if (filters.rar.size === ORDER.length) filters.rar.clear();
    drawRar();
    save();
    render();
  };
  rarityFilter.appendChild(b);
});
drawRar();
const statEl = document.getElementById("stat");
["Any", ...STATS.filter((s) => s !== "Walk Speed")].forEach((s) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "chip pt-k" + (s === "Any" ? " pt-any" : "");
  if (s !== "Any" && window.ptK) b.style.setProperty("--kc", ptK(s));
  b.textContent = s;
  b.dataset.s = s === "Any" ? "" : s;
  b.setAttribute("aria-pressed", String((filters.stat || "") === b.dataset.s));
  b.onclick = () => {
    filters.stat = b.dataset.s;
    [...statEl.querySelectorAll(".chip")].forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    save();
    render();
  };
  statEl.appendChild(b);
});
document.getElementById("sort").value = filters.sort;
document.getElementById("q").addEventListener("input", (e) => {
  filters.q = e.target.value.trim().toLowerCase();
  render();
});
document.getElementById("loc").addEventListener("change", (e) => {
  filters.loc = e.target.value;
  render();
});
document.getElementById("sort").addEventListener("change", (e) => {
  filters.sort = e.target.value;
  filters.rev = false;
  save();
  render();
});
// natural direction of each sort: -1 descending (rarest / highest first), 1 ascending
const NATURAL_ORDER = { rarity: -1, value: -1, name: 1, chance: 1 };
document.getElementById("dir").addEventListener("click", () => {
  filters.rev = !filters.rev;
  save();
  render();
});
function drawDir() {
  const d = (NATURAL_ORDER[filters.sort] || 1) * (filters.rev ? -1 : 1);
  const b = document.getElementById("dir");
  b.innerHTML = d > 0 ? "<b>↑</b> Ascending" : "<b>↓</b> Descending";
  b.title = "Click to sort " + (d > 0 ? "descending" : "ascending");
}

// The Void goes last even when its odds look best (its pool is a rotating event), unless it's the only place
const isVoid = (c) => /^The Void/.test(c[0]);
// treasure chests that can give this mineral as a reward: chance per reward and per chest (average number of rewards)
const CHESTS = (() => {
  try {
    return window.parent.PTDATA.chests || [];
  } catch (e) {
    return [];
  }
})();
function chestsOf(m) {
  return CHESTS.map((c) => {
    const r = c.r.find((x) => x[0] === m.n);
    if (!r) return null;
    const tw = c.r.reduce((s, x) => s + x[1], 0),
      p = r[1] / tw,
      n = (c.rw[0] + c.rw[1]) / 2,
      pc = 1 - Math.pow(1 - p, n);
    return {
      name: `${c.place}, ${c.chest === "Treasure" ? "treasure chest" : c.chest + " chest"}`,
      place: c.place,
      dep: c.dep,
      p,
      pc,
      rw: c.rw,
    };
  })
    .filter(Boolean)
    .sort((a, b) => b.pc - a.pc);
}
const formatNum = (v, d) => Number(v).toLocaleString("en-US", { maximumFractionDigits: d });
const oneInText = (p) => (p >= 0.5 ? formatNum(p * 100, 1) + "%" : "1 in " + formatNum(Math.round(1 / p), 0));
function sortedChances(m) {
  return [...m.ch].sort((a, b) => isVoid(a) - isVoid(b) || oneIn(a[2]) - oneIn(b[2]));
}
const realChances = (m) => (m.ch.some((c) => !isVoid(c)) ? m.ch.filter((c) => !isVoid(c)) : m.ch);
function chanceAt(m, l) {
  const c = m.ch.filter((x) => baseLoc(x[0]) === l);
  return c.length ? Math.min(...c.map((x) => oneIn(x[2]))) : Infinity;
}
function rowHTML(m) {
  const ch = sortedChances(m);
  const best = filters.loc
    ? ch.find((c) => baseLoc(c[0]) === filters.loc)
    : ch.find((c) => !/^The Void/.test(c[0])) || ch[0];
  const cb0 = !best && chestsOf(m)[0];
  const bestTxt = cb0
    ? `<span data-location="${escapeHtml(cb0.place)}">${escapeHtml(cb0.name)}</span><small>${oneInText(cb0.pc)} chests</small>`
    : best
      ? `<span data-location="${escapeHtml(baseLoc(best[0]))}">${escapeHtml(best[0])}</span><small>${odds(best[2])}${ch.length > 1 ? `, +${ch.length - 1} more` : ""}</small>`
      : '<span class="none">No drop location listed</span>';
  return `<div class="row" data-mineral="${escapeHtml(m.n)}" role="button" tabindex="0" aria-label="Open ${escapeHtml(m.n)}" style="--rc:${rarityColor(m.r)}" data-n="${escapeHtml(m.n)}">
  <div class="c ic"><div class="icon">${m.ic ? `<img src="${m.ic}" alt="" width="44" height="44" loading="lazy">` : ""}</div></div>
  <div class="c"><div class="nm"><b>${escapeHtml(m.n)}</b><span>${escapeHtml(m.r)}</span></div></div>
  <div class="c cv"><div class="val">${m.v == null ? "?<small>value not known yet</small>" : `$${escapeHtml(m.v)}<small>per kg</small>`}</div></div>
  <div class="c cm"><div class="clip mus" title="${m.mu ? escapeHtml(m.mu.b.map(([s, v]) => s + " " + formatMultiplier(v)).join(", ")) : ""}">${museumText(m)}${m.mu ? `<small>max at ${m.mu.kg} kg</small>` : ""}</div></div>
  <div class="c cb"><div class="clip best">${bestTxt}</div></div></div>`;
}
function render() {
  // a search that matches a mineral name only looks at names, not at what they craft into
  filters.nameQ = !!filters.q && MINERALS.some((m) => m.n.toLowerCase().includes(filters.q));
  filters.exactQ = !!filters.q && MINERALS.some((m) => m.n.toLowerCase() === filters.q);
  let list = MINERALS.filter((m) => {
    if (filters.rar.size && !filters.rar.has(m.r)) return false;
    if (filters.stat && !(m.mu && m.mu.b.some(([s, v]) => s === filters.stat && v > 0))) return false;
    if (filters.loc && !m.ch.some((c) => baseLoc(c[0]) === filters.loc)) return false;
    if (filters.exactQ && m.n.toLowerCase() !== filters.q) return false;
    if (
      filters.q &&
      !(
        m.n.toLowerCase().includes(filters.q) ||
        (!filters.nameQ && m.u.some((u) => u[0].toLowerCase().includes(filters.q)))
      )
    )
      return false;
    return true;
  });
  const ri = (r) => ORDER.indexOf(r);
  const sorters = {
    rarity: (a, b) => ri(a.r) - ri(b.r) || parseNum(b.v) - parseNum(a.v),
    value: (a, b) => parseNum(b.v) - parseNum(a.v),
    name: (a, b) => a.n.localeCompare(b.n),
    chance: (a, b) =>
      filters.loc
        ? chanceAt(a, filters.loc) - chanceAt(b, filters.loc)
        : Math.min(...realChances(a).map((c) => oneIn(c[2]))) -
          Math.min(...realChances(b).map((c) => oneIn(c[2]))),
  };
  if (filters.stat && filters.sort === "rarity")
    list.sort(
      (a, b) =>
        ri(a.r) - ri(b.r) ||
        b.mu.b.find((x) => x[0] === filters.stat)[1] - a.mu.b.find((x) => x[0] === filters.stat)[1],
    );
  else list.sort(sorters[filters.sort] || sorters.rarity);
  if (filters.rev) list.reverse();
  drawDir();
  document.getElementById("count").textContent =
    `${list.length} of ${MINERALS.length} minerals` + (filters.loc ? ` found in ${filters.loc}` : "");
  const head = `<div class="head-row"><span class="c"></span><span class="c">Mineral</span><span class="c cv">Value</span><span class="c">Museum</span><span class="c">${filters.loc ? "Odds here" : "Best place to find"}</span></div>`;
  const groups = [];
  list.forEach((m) => {
    const g = groups[groups.length - 1];
    if (g && g.r === m.r) g.items.push(m);
    else groups.push({ r: m.r, items: [m] });
  });
  document.getElementById("list").innerHTML = list.length
    ? head +
      groups
        .map(
          (g) => `<div class="grp" style="--rc:${rarityColor(g.r)}">${g.items.map(rowHTML).join("")}</div>`,
        )
        .join("")
    : '<div class="empty">No minerals match these filters.</div>';
}

// ---------- pop-up mineral page ----------
const scrim = document.getElementById("scrim"),
  page = document.getElementById("page");
let opener = null;
function openMineral(name, fromEl) {
  const m = MINERAL_BY_NAME[name.toLowerCase()];
  if (!m) return;
  if (fromEl) opener = fromEl;
  try {
    window.ptRecent && ptRecent("Mineral", m.n);
  } catch (e) {}
  const ch = sortedChances(m),
    chs = chestsOf(m);
  const recipes = m.u
    .map(([e]) => e)
    .filter((e, i, a) => a.indexOf(e) === i)
    .map((e) => [e, EQUIP_INGREDIENTS[e]])
    .filter((x) => x[1]);
  page.style.setProperty("--rc", rarityColor(m.r));
  page.innerHTML = `<div class="ph"><div class="icon">${m.ic ? `<img src="${window.ptBig ? ptBig(m.ic) : m.ic}" alt="${escapeHtml(m.n)} icon" width="120" height="120">` : ""}</div>
    <div><h2 id="pname">${escapeHtml(m.n)}</h2><span class="rr">${escapeHtml(m.r)}</span></div>
    <div class="pv">${m.v == null ? "?<small>value not known yet</small>" : `$${escapeHtml(m.v)}<small>per kg</small>`}</div>
    <button type="button" class="close" id="pclose">Close</button></div>
  <div class="psec"><h3>Museum</h3><div class="mus2">${m.mu ? m.mu.b.map(([s, v]) => `<span class="${v < 0 ? "neg" : ""}">${s} <em>${formatMultiplier(v)}</em></span>`).join("") + `<span class="kg">max boost at ${m.mu.kg} kg</span>` + (m.bw ? `<span class="kg">base weight ${m.bw} kg</span>` : "") : '<span class="none">No museum boost listed</span>'}</div></div>
  <div class="psec"><div class="lochd"><h3>With your stats</h3></div>
    <div class="you"><label>Luck<input type="number" min="1" id="yLuck" inputmode="numeric"></label><label>Capacity<input type="number" min="1" id="yCap" inputmode="numeric"></label><label>Size Boost %<input type="number" min="0" id="ySb" inputmode="decimal"></label><label class="ck"><input type="checkbox" id="yMag"> Solar Magnifier</label><button type="button" class="cpy" id="yCalc">Use my setup</button></div>
    <div class="ytiles" id="yOut"></div>
    <div class="yopen"><span>Open in</span>${OPEN.map(([id, lab]) => `<button type="button" class="cpy" data-tool="${id}">${lab}</button>`).join("")}</div></div>
  <div class="psec">${ch.length || chs.length ? `<div class="lochd"><h3>Where to find it</h3><button type="button" class="cpy" id="copyLocs" title="Copy every zone and how rare it is there">Copy as text</button></div>` : ""}<div class="tw">${ch.length || chs.length ? `<table class="locs"><tr><th>Found in</th><th class="rt">How rare</th><th class="rt">Per pan for you</th></tr>${ch.map((c, i) => `<tr class="${i === 0 ? "best" : ""}"><td data-location="${escapeHtml(baseLoc(c[0]))}" title="Ctrl+click to open this location">${escapeHtml(c[0])}</td><td class="rt"><span class="rate"><span class="odd">${odds(c[2])}</span><span class="pct">${escapeHtml(c[1])} chance</span></span></td><td class="rt yp" data-yz="${escapeHtml(c[0])}">…</td></tr>`).join("")}${chs.map((c, i) => `<tr class="${!ch.length && i === 0 ? "best" : ""}"><td data-location="${escapeHtml(c.place)}" title="Chest found while digging ${escapeHtml(c.dep)}. Ctrl+click to open this location">${escapeHtml(c.name)}<small class="chs">from ${escapeHtml(c.dep)}, ${c.rw[0]}–${c.rw[1]} rewards</small></td><td class="rt"><span class="rate"><span class="odd">${oneInText(c.pc)} chests</span><span class="pct">${formatNum(c.p * 100, c.p < 0.01 ? 4 : 2)}% per reward</span></span></td><td class="rt"><span class="hint">chest</span></td></tr>`).join("")}</table>` : '<h3>Found in</h3><span class="none">No drop locations listed</span>'}</div></div>
  <div class="psec"><h3>Recipes that use ${escapeHtml(m.n)}</h3>${
    recipes.length
      ? `<div class="recipes">${recipes
          .map(
            ([e, o]) =>
              `<div class="rec" style="--rc:${rarityColor(o.r)}"><div class="rt"><b data-equip="${escapeHtml(e)}" title="Ctrl+click to open ${escapeHtml(e)} on the Equipment page" data-lx="l-b202c6">${escapeHtml(e)}</b><span>${escapeHtml(o.r)}${o.n ? ", " + escapeHtml(o.n) : ""}</span></div><ul class="ing">${o.i
                .map(([q, ing]) => {
                  const im = MINERAL_BY_NAME[ing.toLowerCase()];
                  const me = im && im.n === m.n;
                  return `<li class="${me ? "me" : ""}"><span class="q">${q}×</span>${im ? `<img src="${im.ic}" alt="">` : ""}${im && !me ? `<button type="button" data-open="${escapeHtml(im.n)}" data-mineral="${escapeHtml(im.n)}">${escapeHtml(im.n)}</button>` : escapeHtml(ing)}</li>`;
                })
                .join("")}</ul></div>`,
          )
          .join("")}</div>`
      : '<span class="none">Not used in any recipe yet</span>'
  }</div>`;
  const cb = document.getElementById("copyLocs");
  if (cb) cb.onclick = () => copyText(locText(m, ch), cb);
  youWire(m);
  scrim.hidden = false;
  scrim.scrollTop = 0;
  document.getElementById("pclose").focus();
}

// ---- the mineral at your stats: shared luck / capacity / Size Boost / magnifier, worked out by the toolkit's formulas ----
const OPEN = [
  ["odds", "Luck odds"],
  ["bestcap", "Best luck cap"],
  ["buildcmp", "Compare builds"],
  ["weightrange", "Weight range"],
  ["sizefinder", "Size Boost finder"],
  ["dredge", "Dredge Master"],
];
const formatNumber = (v, d) =>
  Number(v).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: 0 });
const oneInP = (p) =>
  !(p > 0) ? "-" : p >= 0.5 ? formatNumber(p * 100, 0) + "%" : "1 in " + formatNumber(Math.round(1 / p), 0);
const formatKg = (v) =>
  !isFinite(v)
    ? "-"
    : v >= 1000
      ? formatNumber(v, 0) + " kg"
      : v >= 100
        ? formatNumber(v, 1) + " kg"
        : formatNumber(v, 2) + " kg";
const youGet = () => {
  try {
    return window.parent.ptYou.get("minerals");
  } catch (e) {
    return {};
  }
};
let currentMineral = null;
async function youDraw() {
  const m = currentMineral;
  if (!m) return;
  const out = document.getElementById("yOut");
  if (!out) return;
  let r = null;
  try {
    r = await window.parent.ptMineralStats(m.n);
  } catch (e) {}
  if (currentMineral !== m) return;
  const y = youGet(),
    hasL = +y.luck > 0,
    hasC = +y.cap > 0;
  if (!r) {
    out.innerHTML = '<span class="none">Couldn\'t work this out here.</span>';
    return;
  }
  const real = r.zones.filter((z) => z.pan != null && !/^The Void/.test(z.z)),
    best = (real.length ? real : r.zones.filter((z) => z.pan != null)).sort((a, b) => b.pan - a.pan)[0];
  document.querySelectorAll("[data-yz]").forEach((td) => {
    const z = r.zones.find((x) => x.z === td.dataset.yz);
    td.textContent = z && z.pan != null && hasL && hasC ? oneInP(z.pan) : "-";
  });
  const T = (lab, v, sub) =>
    `<div class="yt"><span>${lab}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;
  out.innerHTML =
    (hasL && hasC && best
      ? T("Best zone for you", escapeHtml(best.z), `${oneInP(best.pan)} per pan`)
      : T("Best zone for you", "-", "Type your luck and capacity")) +
    (r.wt
      ? T(
          "Weight",
          `${formatKg(r.wt.lo)} – ${formatKg(r.wt.hi)}`,
          `typical ${formatKg(r.wt.mid)}, top 1% from ${formatKg(r.wt.top)}`,
        )
      : T("Weight", "-", "No base weight listed"));
}
function youWire(m) {
  currentMineral = m;
  const y = youGet(),
    I = { yLuck: "luck", yCap: "cap", ySb: "sb" };
  Object.entries(I).forEach(([id, k]) => {
    const el = document.getElementById(id);
    el.value = y[k] ?? "";
    el.addEventListener("input", () => {
      try {
        window.parent.ptYou.set({ [k]: el.value }, window, "minerals");
      } catch (e) {}
      clearTimeout(youWire.t);
      youWire.t = setTimeout(youDraw, 200);
    });
  });
  const mg = document.getElementById("yMag");
  mg.checked = !!y.mag;
  mg.onchange = () => {
    try {
      window.parent.ptYou.set({ mag: mg.checked }, window, "minerals");
    } catch (e) {}
    youDraw();
  };
  document.getElementById("yCalc").onclick = async () => {
    let t = null;
    try {
      t = await window.parent.ptGetTotals();
    } catch (e) {}
    if (!t) return;
    const p = {
      luck: String(Math.round(t.Luck || 0) || ""),
      cap: String(Math.round(t.Capacity || 0) || ""),
      sb: String(Math.round((t["Size Boost"] || 0) * 10) / 10),
    };
    try {
      window.parent.ptYou.set(p, window, "minerals");
    } catch (e) {}
    document.getElementById("yLuck").value = p.luck;
    document.getElementById("yCap").value = p.cap;
    document.getElementById("ySb").value = p.sb;
    youDraw();
  };
  document.querySelectorAll(".yopen [data-tool]").forEach(
    (b) =>
      (b.onclick = () => {
        const id = b.dataset.tool;
        closeMineral();
        try {
          window.parent.ptCallTool(id, "ptOpenFor", "mineral", m.n);
        } catch (e) {}
      }),
  );
  youDraw();
}
window.ptYouChanged = () => {
  if (scrim.hidden || !currentMineral) return;
  const y = youGet();
  [
    ["yLuck", "luck"],
    ["yCap", "cap"],
    ["ySb", "sb"],
  ].forEach(([id, k]) => {
    const el = document.getElementById(id);
    if (el && document.activeElement !== el) el.value = y[k] ?? "";
  });
  const mg = document.getElementById("yMag");
  if (mg) mg.checked = !!y.mag;
  youDraw();
};
function locText(m, ch) {
  const n = (s) => (isFinite(oneIn(s)) ? oneIn(s).toLocaleString("en-US") : "?");
  return (
    `**${m.n}** (${m.r}), ${m.v == null ? "value not known yet" : `$${m.v}/kg`}\nWhere to find it:\n` +
    ch
      .map((c) => `• ${c[0]}: ~1 in ${n(c[2])} (${c[1]})`)
      .concat(
        chestsOf(m).map(
          (c) =>
            `• ${c.name} (from ${c.dep}): ${oneInText(c.pc)} chests (${formatNum(c.p * 100, 4)}% per reward, ${c.rw[0]}–${c.rw[1]} rewards)`,
        ),
      )
      .join("\n")
  );
}
async function copyText(t, btn) {
  let ok = await ptCopyText(t);
  if (!btn) return;
  const o = btn.textContent;
  btn.textContent = ok ? "Copied!" : "Couldn't copy";
  btn.classList.toggle("ok", ok);
  setTimeout(() => {
    btn.textContent = o;
    btn.classList.remove("ok");
  }, 1600);
}
function closeMineral() {
  scrim.hidden = true;
  if (opener && document.contains(opener)) opener.focus();
  opener = null;
  if (window.PT_POPUP) {
    try {
      window.parent.ptPopupClosed();
    } catch (e) {}
  }
}
document.getElementById("list").addEventListener("click", (e) => {
  const r = e.target.closest(".row");
  if (r) openMineral(r.dataset.n, r);
});
document.getElementById("list").addEventListener("keydown", (e) => {
  const r = e.target.closest && e.target.closest(".row");
  if (r && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    openMineral(r.dataset.n, r);
  }
});
scrim.addEventListener("click", (e) => {
  if (e.target === scrim) closeMineral();
  else if (e.target.id === "pclose") closeMineral();
  else {
    const b = e.target.closest("[data-open]");
    if (b) openMineral(b.dataset.open);
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !scrim.hidden) closeMineral();
});
render();
