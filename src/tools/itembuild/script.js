// Item farming build: a fixed build, worked out with the Dredge builds search for minerals per minute
// (every money potion, Strength and Luminant Totems, 6★ Prismatic gear at 100%), next to the older Items Farming V. it improves on
const $ = (id) => document.getElementById(id);
const PW = window.parent;
const he = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const nf = (v, d = 0) => Number(v).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
const ico = (kind, n) => { let p = ""; try { p = PW.ptIcon(kind, n); } catch (e) {} return p ? `<img src="${p}" alt="">` : "<i></i>"; };
// minerals a minute: [what it's for, enchant, new, old] by ring slots
const USE = {
  8: [["Commons to Rares, by hand", "Excavating", 10353, 5175], ["Commons to Rares, auto-pan", "Excavating", 9608, 4539], ["Epics and up, by hand", "Non Euclidean", 6216, 5175], ["Epics and up, auto-pan", "Mastered", 5916, 4539]],
  6: [["Commons to Rares, by hand", "Excavating", 9313, 4702], ["Commons to Rares, auto-pan", "Excavating", 8572, 4137], ["Epics and up, by hand", "Non Euclidean", 5760, 4702], ["Epics and up, auto-pan", "Mastered", 5322, 4137]],
};
// stats with Excavating on, and the old hand-panning build: [stat, new, old, unit]
const STATS = {
  8: [["Capacity", 19669, 18539], ["Dig Strength", 7439, 6788], ["Shake Strength", 2806, 3183], ["Dig Speed", 1195, 471, "%"], ["Shake Speed", 806, 815, "%"], ["Toughness", 10, 10]],
  6: [["Capacity", 17719, 15976], ["Dig Strength", 7033, 6312], ["Shake Strength", 2740, 2886], ["Dig Speed", 1019, 471, "%"], ["Shake Speed", 696, 815, "%"], ["Toughness", 10, 10]],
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
const cell = (kind, x) => {
  if (!x) return "-";
  const bare = x[0].replace(/^\d+× /, "");
  return `<div class="it">${kind ? ico(kind, bare) : "<i></i>"}<span>${he(x[0])}${x[1] ? ` <em>${he(x[1])}</em>` : ""}${x[2] ? `<small>${he(x[2])}</small>` : ""}</span></div>`;
};
let N = (+ptInv.prog().rings || 8) < 8 ? 6 : 8;
function draw() {
  $("rg").innerHTML = [8, 6].map((n) => `<button type="button" class="chip" data-n="${n}" aria-pressed="${n === N}">${n} ring slots</button>`).join("");
  $("use").innerHTML = `<thead><tr><th>For</th><th>Enchant</th><th class="r">New</th><th class="r">Old</th><th class="r">Faster</th></tr></thead><tbody>` +
    USE[N].map(([l, e, a, b]) => `<tr><td>${he(l)}</td><td>${he(e)}</td><td class="r"><b>${nf(a)}</b></td><td class="r">${nf(b)}</td><td class="r up">+${nf((a / b - 1) * 100)}%</td></tr>`).join("") + "</tbody>";
  const sec = (t) => `<tr class="sec"><th colspan="3">${t}</th></tr>`, row = (l, a, b) => `<tr class="item"><th>${he(l)}</th><td>${a}</td><td>${b}</td></tr>`;
  $("bt").innerHTML = `<colgroup><col class="c1"><col><col></colgroup><thead><tr><th></th><th>New build</th><th>Old build</th></tr></thead><tbody>` +
    sec("Stats") + STATS[N].map(([k, a, b, u]) => `<tr class="stat"><th style="color:${statVar(k)}">${k}</th><td>${nf(a)}${u || ""}</td><td>${nf(b)}${u || ""}</td></tr>`).join("") +
    sec("Gear") + TOOLS.map(([l, k, a, b]) => row(l, cell(k, a), cell(k, b))).join("") +
    RINGS[N].map(([a, b], i) => row(i ? "" : "Rings", cell(E, a), cell(E, b))).join("") +
    sec("Runes") + RUNES.map(([a, b], i) => row(i ? "" : "Runes", cell("Rune", [a]), cell("Rune", [b]))).join("") +
    sec("Museum (Cosmic unless it says otherwise)") + MUS.map(([r, a, b]) => a.map((x, i) => row(i ? "" : r, cell(M, x), cell(M, [b[i]]))).join("")).join("") + "</tbody>";
}
$("rg").addEventListener("click", (e) => { const b = e.target.closest("[data-n]"); if (!b) return; N = +b.dataset.n; draw(); });
draw();
