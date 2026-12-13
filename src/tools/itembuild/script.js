// Item farming build: a fixed build, worked out with the Dredge builds search for minerals per minute
// (every money potion, Strength and Luminant Totems, 6★ Prismatic gear at 100%), next to the older Items Farming V. it improves on
const $ = (id) => document.getElementById(id);
const PW = window.parent;
const he = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const nf = (v, d = 0) => Number(v).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
const ico = (kind, n) => { let p = ""; try { p = PW.ptIcon(kind, n); } catch (e) {} return p ? `<img src="${p}" alt="">` : "<i></i>"; };
// minerals a minute: [what it's for, enchant, new, old] by ring slots. Critical I, Critical II (20% each) and Overdrive (60%) are added up,
// so Overdrive always crits. Tempered is counted in a Toughness 8 deposit (+10%)
const USE = {
  8: [["Commons to Rares, by hand", "Excavating", 10395, 5480], ["Commons to Rares, auto-pan", "Excavating", 9653, 4539], ["Epics and up, by hand", "Overdrive", 6324, 5480], ["Epics and up, by hand, deposit Toughness 8 or less", "Tempered", 6534, 5480], ["Epics and up, auto-pan", "Mastered", 5940, 4539], ["Epics and up, auto-pan, deposit Toughness 8 or less", "Tempered", 6067, 4539]],
  6: [["Commons to Rares, by hand", "Excavating", 9355, 4980], ["Commons to Rares, auto-pan", "Excavating", 8616, 4137], ["Epics and up, by hand", "Overdrive", 5734, 4980], ["Epics and up, by hand, deposit Toughness 8 or less", "Tempered", 5881, 4980], ["Epics and up, auto-pan", "Mastered", 5346, 4137], ["Epics and up, auto-pan, deposit Toughness 8 or less", "Tempered", 5416, 4137]],
};
// stats with Excavating on, and the old hand-panning build: [stat, new, old, unit]
const STATS = {
  8: [["Capacity", 19669, 18539], ["Dig Strength", 7439, 6788], ["Shake Strength", 2806, 3183], ["Dig Speed", 1195, 471, "%"], ["Shake Speed", 806, 815, "%"], ["Toughness", 10, 10]],
  6: [["Capacity", 17719, 15976], ["Dig Strength", 7033, 6312], ["Shake Strength", 2740, 2886], ["Dig Speed", 1019, 471, "%"], ["Shake Speed", 696, 815, "%"], ["Toughness", 10, 10]],
};
// the same with Krampus Coal in the museum (limited: North Pole) and the four minerals that change with it
const USE_K = {
  8: [10929, 10145, 6651, 6870, 6245, 6377],
  6: [9820, 9111, 6026, 6173, 5612, 5727],
};
const STATS_K = {
  8: [22868, 8705, 2851, 1129, 764, 10],
  6: [20601, 8230, 2784, 963, 660, 10],
};
const E = "Equipment", M = "Mineral";
const same = "same";
// rows: [label, kind, new [name, extra, backup], old [name, extra]]
const TOOLS = [
  ["Pan", "Pan", ["Nebula Pan", "Hyperspeed", "Mystical enchant, 1.2% slower"], ["Nebula Pan", "Hyperspeed"]],
  ["Shovel", "Shovel", ["Starcrusher", "enchant from the table above"], ["Starcrusher", "Overdrive / Mastered"]],
  ["Trinket", "", ["Duplicator", "", "any: trinkets don't change minerals per minute here"], ["Duplicator", ""]],
  ["Necklace", E, ["Meteor Core", "", "Heart Scarab, 2.1% slower"], ["Meteor Core", ""]],
  ["Charm", E, ["Starlight Wings", "", "Timelocked Soul, 18% slower"], ["Starlight Wings", ""]],
];
const RINGS = {
  8: [[["Ring of Champions", "", "Accretion Disk, 14% slower"], ["Ring of Champions", ""]], [["Dredge Master's Ring", "", "Vortex Ring, 3.9% slower"], ["Dredge Master's Ring", ""]], [["Embalmer's Ring", "", "Accretion Disk, 3.8% slower"], ["Vortex Ring", ""]], [["Ring of the Stars", "", "Accretion Disk, " + same], ["Ring of the Stars", ""]], [["4× Vortex Ring", "", "Umbrite Ring, 1.9% slower for each"], ["4× Umbrite Ring", ""]]],
  6: [[["Ring of Champions", ""], ["Ring of Champions", ""]], [["Dredge Master's Ring", ""], ["Dredge Master's Ring", ""]], [["Embalmer's Ring", ""], ["Vortex Ring", ""]], [["3× Vortex Ring", "", "Umbrite Ring"], ["2× Umbrite Ring", ""]], [null, ["Ring of the Stars", ""]]],
};
const RUNES = [["Summit Seeker", "Summit Seeker"], ["Mountain Climber", "Mountain Climber"], ["Critical I", "Critical I"], ["Critical II", "Critical II"], ["Speed I", "Speed I"]];
// museum: every slot Cosmic unless a modifier is given; the old one is the hand-panning board
const MUS = [
  ["Exotic", [["Feather of Ma'at", "Treasured", "Umbrite, 3.9% slower"]], ["Starpiercer"]],
  ["Mythic", [["Prismara", "", "Aetherium, 2.1% slower"], ["Vortessence", "", "Aetherium, 1.7% slower"]], ["Prismara", "Mythril"]],
  ["Legendary", [["Luminum", "", "Firefly Stone, " + same], ["Catseye", "", "Firefly Stone, " + same], ["Bismuth", "", "Aetherite, " + same]], ["Luminum", "Catseye", "Firefly Stone"]],
  ["Epic", [["Mercury", "", "Ammonite Fossil, 1% slower"], ["Iridium", "", "Aurorite, " + same], ["Borealite", "", "Aurorite, " + same]], ["Ammonite Fossil", "Blue Faience", "Moonstone"]],
  ["Rare", [["Ruby", "", "Glacial Quartz, 1.4% slower"], ["Meteoric Iron", "", "Glacial Quartz, 1.4% slower"], ["Azuralite", "", "Glacial Quartz, " + same]], ["Ruby", "Meteoric Iron", "Silver Clamshell"]],
  ["Uncommon", [["Neodymium", "", "Sapphire, 0.8% slower"], ["Nickel", "", "Coral, " + same], ["Smoky Quartz", "", "Sapphire, 0.8% slower"]], ["Neodymium", "Nickel", "Coral"]],
  ["Common", [["Silver", "", "Blue Ice, " + same], ["Pyrite", "", "Seashell, " + same], ["Platinum", "", "Blue Ice, " + same]], ["Silver", "Pyrite", "Seashell"]],
];
// Krampus Coal museum: Feather museum mineral -> what replaces it (all Cosmic)
const KSWAP = { "Feather of Ma'at": "Krampus Coal", "Vortessence": "Aetherium", "Luminum": "Rose Gold", "Bismuth": "Specterite", "Silver": "Seashell" };
// the backups were worked out for the Feather museum, so the Krampus Coal one only says what changed
const musNew = (x) => (!K ? x : KSWAP[x[0]] ? [KSWAP[x[0]], "", "instead of " + x[0]] : [x[0]]);
const cell = (kind, x) => {
  if (!x) return "-";
  const bare = x[0].replace(/^\d+× /, "");
  return `<div class="it">${kind ? ico(kind, bare) : "<i></i>"}<span>${he(x[0])}${x[1] ? ` <em>${he(x[1])}</em>` : ""}${x[2] ? `<small>${he(x[2])}</small>` : ""}</span></div>`;
};
let N = (+ptInv.prog().rings || 8) < 8 ? 6 : 8;
let K = false; // Krampus Coal museum shown
function draw() {
  $("rg").innerHTML = [8, 6].map((n) => `<button type="button" class="chip" data-n="${n}" aria-pressed="${n === N}">${n} ring slots</button>`).join("");
  $("mu").innerHTML = [[0, "Feather of Ma'at"], [1, "Krampus Coal (limited)"]].map(([k, l]) => `<button type="button" class="chip" data-k="${k}" aria-pressed="${!!k === K}">${he(l)}</button>`).join("");
  $("muTxt").textContent = K
    ? "About 5% more minerals per minute, but roughly 40% less Luck. Best for Commons to Rares. Krampus Coal only drops at the North Pole."
    : "Has more Luck, so it's the better pick for Epics and up. Krampus Coal gives about 5% more minerals per minute if you have one.";
  const use = USE[N].map((x, i) => (K ? [x[0], x[1], USE_K[N][i], x[3]] : x)), stats = STATS[N].map((x, i) => (K ? [x[0], STATS_K[N][i], x[2], x[3]] : x));
  $("use").innerHTML = `<thead><tr><th>For</th><th>Enchant</th><th class="r">New</th><th class="r">Old</th><th class="r">Faster</th></tr></thead><tbody>` +
    use.map(([l, e, a, b]) => `<tr><td>${he(l)}</td><td>${he(e)}</td><td class="r"><b>${nf(a)}</b></td><td class="r">${nf(b)}</td><td class="r up">+${nf((a / b - 1) * 100)}%</td></tr>`).join("") + "</tbody>";
  const sec = (t) => `<tr class="sec"><th colspan="3">${t}</th></tr>`, row = (l, a, b) => `<tr class="item"><th>${he(l)}</th><td>${a}</td><td>${b}</td></tr>`;
  $("bt").innerHTML = `<colgroup><col class="c1"><col><col></colgroup><thead><tr><th></th><th>New build</th><th>Old build</th></tr></thead><tbody>` +
    sec("Stats") + stats.map(([k, a, b, u]) => `<tr class="stat"><th style="color:${statVar(k)}">${k}</th><td>${nf(a)}${u || ""}</td><td>${nf(b)}${u || ""}</td></tr>`).join("") +
    sec("Gear") + TOOLS.map(([l, k, a, b]) => row(l, cell(k, a), cell(k, b))).join("") +
    RINGS[N].map(([a, b], i) => row(i ? "" : "Rings", cell(E, a), cell(E, b))).join("") +
    sec("Runes") + RUNES.map(([a, b], i) => row(i ? "" : "Runes", cell("Rune", [a]), cell("Rune", [b]))).join("") +
    sec("Museum (Cosmic unless it says otherwise)") + MUS.map(([r, a, b]) => a.map((x, i) => row(i ? "" : r, cell(M, musNew(x)), cell(M, [b[i]]))).join("")).join("") + "</tbody>";
}
$("rg").addEventListener("click", (e) => { const b = e.target.closest("[data-n]"); if (!b) return; N = +b.dataset.n; draw(); });
$("mu").addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (!b) return; K = b.dataset.k === "1"; draw(); });
draw();
