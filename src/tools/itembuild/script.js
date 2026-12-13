// Item farming build: a fixed build, worked out with the Dredge builds search for minerals per minute
// (every money potion, Strength and Luminant Totems, 6★ Prismatic gear at 100%)
const $ = (id) => document.getElementById(id);
const PW = window.parent;
const he = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const nf = (v, d = 0) => Number(v).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
const ico = (kind, n) => { let p = ""; try { p = PW.ptIcon(kind, n); } catch (e) {} return p ? `<img src="${p}" alt="">` : "<i></i>"; };
// minerals a minute: [what it's for, by hand, auto-pan], each [enchant, with Feather, with Krampus Coal], by ring slots. Critical I, Critical II (20% each)
// and Overdrive (60%) add up, so Overdrive always crits. Tempered is counted in a Toughness 8 deposit (+10%)
const USE = {
  8: [["Commons to Rares", ["Excavating", 10395, 10929], ["Excavating", 9653, 10145]], ["Epics and up", ["Overdrive", 6324, 6651], ["Mastered", 5940, 6245]], ["Epics and up, deposit Toughness 8 or less", ["Tempered", 6534, 6870], ["Tempered", 6067, 6377]]],
  6: [["Commons to Rares", ["Excavating", 9355, 9820], ["Excavating", 8616, 9111]], ["Epics and up", ["Overdrive", 5734, 6026], ["Mastered", 5346, 5612]], ["Epics and up, deposit Toughness 8 or less", ["Tempered", 5881, 6173], ["Tempered", 5416, 5727]]],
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
  ["Shovel", "Shovel", ["Starcrusher", "", "enchant from the table above"]],
  ["Trinket", "", ["Duplicator", "", "any trinket works"]],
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
const musNew = (x) => (!K ? x : KSWAP[x[0]] ? [KSWAP[x[0]], "", "was " + x[0]] : [x[0]]);
// a backup reads "or Umbrite, −3.9%"
const bkTxt = (t) => (/slower|, same$|^Umbrite Ring$/.test(t) ? "or " + t.replace(/([\d.]+)% slower/, "−$1%") : t);
const cell = (kind, x) => {
  const bare = x[0].replace(/^\d+× /, "");
  return `<div class="it">${kind ? ico(kind, bare) : ""}<span>${he(x[0])}${x[1] ? ` <em>${he(x[1])}</em>` : ""}${x[2] ? `<small>${he(bkTxt(x[2]))}</small>` : ""}</span></div>`;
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
  const en = ([e, f, c]) => `<td>${he(e)} <b>${pick(f, c)}</b></td>`;
  $("use").innerHTML = `<thead><tr><th>Farming</th><th>By hand</th><th>Auto-pan</th></tr></thead><tbody>` + USE[N].map(([l, h, a]) => `<tr><td>${he(l)}</td>${en(h)}${en(a)}</tr>`).join("") + "</tbody>";
  $("st").innerHTML = STATS[N].map(([k, f, c, u]) => `<span><i style="color:${statVar(k)}">${k}</i> <b>${pick(f, c)}${u || ""}</b></span>`).join("");
  const grp = (l, a, c) => `<h3>${l}</h3><div class="ig${c || ""}">${a.join("")}</div>`;
  $("bt").innerHTML = grp("Tools and equipment", TOOLS.map(([, k, x]) => cell(k, x))) + grp("Rings", RINGS[N].map((x) => cell(E, x))) + grp("Runes", RUNES.map((x) => cell("Rune", [x])), " run") +
    `<h3>Museum <em>Cosmic unless it says otherwise</em></h3><div class="mu">${MUS.map(([r, a]) => `<div class="mr"><span class="rl">${r}</span>${a.map((x) => cell(M, musNew(x))).join("")}</div>`).join("")}</div>`;
}
$("rg").addEventListener("click", (e) => { const b = e.target.closest("[data-n]"); if (!b) return; N = +b.dataset.n; draw(); });
$("mu").addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (!b) return; K = b.dataset.k === "1"; draw(); });
draw();
