// Item farming build: a fixed build, worked out with the Dredge builds search for minerals per minute
// (every money potion, Strength and Luminant Totems, 6★ Prismatic gear at 100%)
const $ = (id) => document.getElementById(id);
const PW = window.parent;
const he = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const nf = (v, d = 0) => Number(v).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
const ico = (kind, n) => { let p = ""; try { p = PW.ptIcon(kind, n); } catch (e) {} return p ? `<img src="${p}" alt="">` : "<i></i>"; };
// minerals a minute: [what it's for, enchant, with Feather, with Krampus Coal] by ring slots. Critical I, Critical II (20% each) and Overdrive (60%)
// are added up, so Overdrive always crits. Tempered is counted in a Toughness 8 deposit (+10%)
const USE = {
  8: [["Commons to Rares, by hand", "Excavating", 10395, 10929], ["Commons to Rares, auto-pan", "Excavating", 9653, 10145], ["Epics and up, by hand", "Overdrive", 6324, 6651], ["Epics and up, by hand, deposit Toughness 8 or less", "Tempered", 6534, 6870], ["Epics and up, auto-pan", "Mastered", 5940, 6245], ["Epics and up, auto-pan, deposit Toughness 8 or less", "Tempered", 6067, 6377]],
  6: [["Commons to Rares, by hand", "Excavating", 9355, 9820], ["Commons to Rares, auto-pan", "Excavating", 8616, 9111], ["Epics and up, by hand", "Overdrive", 5734, 6026], ["Epics and up, by hand, deposit Toughness 8 or less", "Tempered", 5881, 6173], ["Epics and up, auto-pan", "Mastered", 5346, 5612], ["Epics and up, auto-pan, deposit Toughness 8 or less", "Tempered", 5416, 5727]],
};
// stats with Excavating on: [stat, with Feather, with Krampus Coal, unit]
const STATS = {
  8: [["Capacity", 19669, 22868], ["Dig Strength", 7439, 8705], ["Shake Strength", 2806, 2851], ["Dig Speed", 1195, 1129, "%"], ["Shake Speed", 806, 764, "%"], ["Toughness", 10, 10]],
  6: [["Capacity", 17719, 20601], ["Dig Strength", 7033, 8230], ["Shake Strength", 2740, 2784], ["Dig Speed", 1019, 963, "%"], ["Shake Speed", 696, 660, "%"], ["Toughness", 10, 10]],
};
const E = "Equipment", M = "Mineral";
const same = "same";
// pieces are [name, extra, backup]
const TOOLS = [
  ["Pan", "Pan", ["Nebula Pan", "Hyperspeed", "Mystical enchant, 1.2% slower"]],
  ["Shovel", "Shovel", ["Starcrusher", "enchant from the table above"]],
  ["Trinket", "", ["Duplicator", "", "any: trinkets don't change minerals per minute here"]],
  ["Necklace", E, ["Meteor Core", "", "Heart Scarab, 2.1% slower"]],
  ["Charm", E, ["Starlight Wings", "", "Timelocked Soul, 18% slower"]],
];
const RINGS = {
  8: [["Ring of Champions", "", "Accretion Disk, 14% slower"], ["Dredge Master's Ring", "", "Vortex Ring, 3.9% slower"], ["Embalmer's Ring", "", "Accretion Disk, 3.8% slower"], ["Ring of the Stars", "", "Accretion Disk, " + same], ["4× Vortex Ring", "", "Umbrite Ring, 1.9% slower for each"]],
  6: [["Ring of Champions"], ["Dredge Master's Ring"], ["Embalmer's Ring"], ["3× Vortex Ring", "", "Umbrite Ring"]],
};
const RUNES = ["Summit Seeker", "Mountain Climber", "Critical I", "Critical II", "Speed I"];
// museum: every slot Cosmic unless a modifier is given
const MUS = [
  ["Exotic", [["Feather of Ma'at", "Treasured", "Umbrite, 3.9% slower"]]],
  ["Mythic", [["Prismara", "", "Aetherium, 2.1% slower"], ["Vortessence", "", "Aetherium, 1.7% slower"]]],
  ["Legendary", [["Luminum", "", "Firefly Stone, " + same], ["Catseye", "", "Firefly Stone, " + same], ["Bismuth", "", "Aetherite, " + same]]],
  ["Epic", [["Mercury", "", "Ammonite Fossil, 1% slower"], ["Iridium", "", "Aurorite, " + same], ["Borealite", "", "Aurorite, " + same]]],
  ["Rare", [["Ruby", "", "Glacial Quartz, 1.4% slower"], ["Meteoric Iron", "", "Glacial Quartz, 1.4% slower"], ["Azuralite", "", "Glacial Quartz, " + same]]],
  ["Uncommon", [["Neodymium", "", "Sapphire, 0.8% slower"], ["Nickel", "", "Coral, " + same], ["Smoky Quartz", "", "Sapphire, 0.8% slower"]]],
  ["Common", [["Silver", "", "Blue Ice, " + same], ["Pyrite", "", "Seashell, " + same], ["Platinum", "", "Blue Ice, " + same]]],
];
// Krampus Coal museum: Feather museum mineral -> what replaces it (all Cosmic)
const KSWAP = { "Feather of Ma'at": "Krampus Coal", "Vortessence": "Aetherium", "Luminum": "Rose Gold", "Bismuth": "Specterite", "Silver": "Seashell" };
// the backups were worked out for the Feather museum, so the Krampus Coal one only says what changed
const musNew = (x) => (!K ? x : KSWAP[x[0]] ? [KSWAP[x[0]], "", "instead of " + x[0]] : [x[0]]);
const cell = (kind, x) => {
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
  const pick = (f, c) => nf(K ? c : f);
  $("use").innerHTML = `<thead><tr><th>For</th><th>Enchant</th><th class="r">Minerals per minute</th></tr></thead><tbody>` +
    USE[N].map(([l, e, f, c]) => `<tr><td>${he(l)}</td><td>${he(e)}</td><td class="r"><b>${pick(f, c)}</b></td></tr>`).join("") + "</tbody>";
  const sec = (t) => `<tr class="sec"><th colspan="2">${t}</th></tr>`, row = (l, a) => `<tr class="item"><th>${he(l)}</th><td>${a}</td></tr>`;
  $("bt").innerHTML = `<colgroup><col class="c1"><col></colgroup><tbody>` +
    sec("Stats with Excavating") + STATS[N].map(([k, f, c, u]) => `<tr class="stat"><th style="color:${statVar(k)}">${k}</th><td>${pick(f, c)}${u || ""}</td></tr>`).join("") +
    sec("Gear") + TOOLS.map(([l, k, x]) => row(l, cell(k, x))).join("") +
    RINGS[N].map((x, i) => row(i ? "" : "Rings", cell(E, x))).join("") +
    sec("Runes") + RUNES.map((x, i) => row(i ? "" : "Runes", cell("Rune", [x]))).join("") +
    sec("Museum (Cosmic unless it says otherwise)") + MUS.map(([r, a]) => a.map((x, i) => row(i ? "" : r, cell(M, musNew(x)))).join("")).join("") + "</tbody>";
}
$("rg").addEventListener("click", (e) => { const b = e.target.closest("[data-n]"); if (!b) return; N = +b.dataset.n; draw(); });
$("mu").addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (!b) return; K = b.dataset.k === "1"; draw(); });
draw();
