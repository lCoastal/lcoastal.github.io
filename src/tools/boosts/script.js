// the shared game data (src/data/)
const gameData = (() => {
  try {
    return window.parent.PTDATA || null;
  } catch (e) {
    return null;
  }
})() || { mins: [], mods: [], museumOrder: [] };

// zone filter: which zones each mineral drops in, from the shared mineral data
const baseZone = (n) =>
  String(n)
    .replace(/\s*\((inside|outside) Firefly Zones\)/, "")
    .replace(/\s*\(when in the loot pool\)/, "");
const ZONES = (() => {
  const m = {};
  try {
    (window.parent.PTDATA.mins || []).forEach((x) =>
      (x.ch || []).forEach((c) =>
        (m[x.n.toLowerCase()] = m[x.n.toLowerCase()] || new Set()).add(baseZone(c[0])),
      ),
    );
  } catch (e) {}
  return m;
})();
const ZONE_LIST = (() => {
  let locs = [];
  try {
    locs = window.parent.PTDATA.locs || [];
  } catch (e) {}
  const all = new Set(Object.values(ZONES).flatMap((s) => [...s]));
  const groups = [];
  const seen = new Set();
  locs.forEach((l) => {
    if (!all.has(l.n) || seen.has(l.n)) return;
    seen.add(l.n);
    let g = groups.find((x) => x.rg === l.rg);
    if (!g) groups.push((g = { rg: l.rg, z: [] }));
    g.z.push(l.n);
  });
  const rest = [...all].filter((z) => !seen.has(z)).sort();
  if (rest.length) groups.push({ rg: "Other", z: rest });
  return groups;
})();
const inZone = (name, z) => !z || (ZONES[name.toLowerCase()] || new Set()).has(z);
const ICONS = (() => {
  try {
    return Object.fromEntries((window.parent.PTDATA.mins || []).filter((m) => m.ic).map((m) => [m.n, m.ic]));
  } catch (e) {
    return {};
  }
})();

const SLOTS = { Exotic: 1, Mythic: 2, Legendary: 3, Epic: 3, Rare: 3, Uncommon: 3, Common: 3 };
const ORDER = ["Exotic", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common"];
// [name, rarity, min kg for max boost, [[stat, max boost], ...]]
// every museum mineral: [name, rarity, max-boost kg, boosts], from the shared data (src/data/mins.js, museumOrder.js)
const MUSEUM_MINERALS = (() => {
  const M = Object.fromEntries(gameData.mins.map((m) => [m.n, m]));
  return gameData.museumOrder.filter((n) => M[n] && M[n].mu).map((n) => [n, M[n].r, M[n].mu.kg, M[n].mu.b]);
})();
const MUSEUM_RARITY_BONUS = {
  Common: 0.0051,
  Uncommon: 0.0075,
  Rare: 0.0125,
  Epic: 0.02,
  Legendary: 0.03,
  Mythic: 0.05,
  Exotic: 0.08,
};
// [modifier, stats, factor, how to get]
// modifiers: [name, stats, museum multiplier, how to get], from the shared data (src/data/mods.js)
const MODS = gameData.mods.filter((m) => m[0] !== "None").map((m) => [m[0], m[1].join(" + "), m[2], m[3]]);
// mutations table, with a star per modifier for your picks
function renderMods() {
  const R = [...ORDER].reverse();
  const f = (v) => "+" + +v.toFixed(4) + "×";
  // with a stat picked, only the modifiers that boost it (on the page and in the saved image)
  const rows = MODS.filter(([m]) => !pickOn || pickedMutated.has(m)).filter(
    ([, st]) => stat === "All" || st.split(" + ").includes(stat),
  );
  document.getElementById("mods").innerHTML = rows.length
    ? `<table><thead><tr><th class="pk" aria-label="Pick"></th><th>Modifier</th><th>Boosts</th>${R.map((r) => `<th class="w" style="color:var(--c-${r.toLowerCase()})">${r}</th>`).join("")}<th>How to get</th></tr></thead><tbody>${rows.map(([m, s, k, h]) => `<tr><td class="pk"><button type="button" class="star" data-mpick="${m}" aria-pressed="${pickedMutated.has(m)}" title="${pickedMutated.has(m) ? "Remove from" : "Add to"} your picks" aria-label="${pickedMutated.has(m) ? "Unpick" : "Pick"} ${m}">${pickedMutated.has(m) ? "★" : "☆"}</button></td><td class="n">${m}</td><td class="s">${s}</td>${R.map((r) => `<td class="w" data-l="${r}">${f(MUSEUM_RARITY_BONUS[r] * k)}</td>`).join("")}<td class="h">${h}</td></tr>`).join("")}</tbody></table>`
    : `<p class="empty" data-lx="l-9a3bf5">You haven't picked any mutations. Turn off “Only my picks” to star some.</p>`;
}
const STATS = [
  "All",
  "Luck",
  "Size Boost",
  "Modifier Boost",
  "Sell Boost",
  "Capacity",
  "Dig Strength",
  "Dig Speed",
  "Shake Strength",
  "Shake Speed",
  "Walk Speed",
];
let stat = "All",
  query = "",
  reversed = false,
  zone = "";
try {
  const s = localStorage.getItem("mb-stat");
  if (s && STATS.includes(s)) stat = s;
} catch (e) {}
const chips = document.getElementById("chips");
STATS.forEach((s) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "chip pt-k" + (s === "All" ? " pt-any" : "");
  if (s !== "All" && window.ptK) b.style.setProperty("--kc", ptK(s));
  b.id = "chip-" + s.replace(/\s/g, "");
  b.textContent = s;
  b.onclick = () => {
    stat = s;
    try {
      localStorage.setItem("mb-stat", s);
    } catch (e) {}
    render();
  };
  chips.appendChild(b);
});
const directionButton = document.createElement("button");
directionButton.type = "button";
directionButton.className = "chip dirb";
directionButton.setAttribute("aria-label", "Sort direction");
directionButton.onclick = () => {
  reversed = !reversed;
  render();
};
chips.appendChild(directionButton);
const includeLabel = document.createElement("label");
includeLabel.className = "incm";
includeLabel.dataset.ptopt = "1";
includeLabel.title = "Add the mutations table under the minerals in the saved image";
includeLabel.innerHTML = '<input type="checkbox" id="incMut"> Include mutations';
chips.appendChild(includeLabel);
const includeMutated = includeLabel.querySelector("input");
try {
  includeMutated.checked = localStorage.getItem("mb-incmut") === "1";
} catch (e) {}
includeMutated.onchange = () => {
  try {
    localStorage.setItem("mb-incmut", includeMutated.checked ? "1" : "0");
  } catch (e) {}
};
// the picture's name: follows the filters on its own until you type your own (clear it to go back to the automatic one)
const nameWrap = document.createElement("label");
nameWrap.className = "imgname";
nameWrap.innerHTML =
  '<span>Name</span><input id="imgName" type="text" maxlength="80" autocomplete="off" aria-label="Image name">';
chips.appendChild(nameWrap);
const nameInput = nameWrap.querySelector("input");
let nameCustom = "";
try {
  nameCustom = localStorage.getItem("mb-name") || "";
} catch (e) {}
const saveName = () => {
  try {
    localStorage.setItem("mb-name", nameCustom);
  } catch (e) {}
};
nameInput.value = nameCustom;
nameInput.addEventListener("input", () => {
  nameCustom = nameInput.value.trim();
  saveName();
  nameInput.classList.toggle("custom", !!nameCustom);
});
nameInput.addEventListener("blur", () => {
  if (!nameCustom) nameInput.value = autoTitle();
});
const imageButton = document.createElement("button");
imageButton.type = "button";
imageButton.className = "chip img";
imageButton.id = "toImg";
imageButton.textContent = "Save as image";
chips.appendChild(imageButton);
const zoneSel = document.getElementById("zone");
zoneSel.innerHTML =
  '<option value="">All zones</option>' +
  ZONE_LIST.map(
    (g) =>
      `<optgroup label="${g.rg}">${g.z.map((z) => `<option value="${z.replace(/"/g, "&quot;")}">${z}</option>`).join("")}</optgroup>`,
  ).join("");
try {
  const z = localStorage.getItem("mb-zone");
  if (z && ZONE_LIST.some((g) => g.z.includes(z))) zone = z;
} catch (e) {}
zoneSel.value = zone;
zoneSel.addEventListener("change", () => {
  zone = zoneSel.value;
  try {
    localStorage.setItem("mb-zone", zone);
  } catch (e) {}
  render();
});
// rarity filter, like the zone one
let rarityFilter = "";
const raritySelect = document.getElementById("rar");
raritySelect.innerHTML =
  '<option value="">All rarities</option>' + ORDER.map((r) => `<option value="${r}">${r}</option>`).join("");
try {
  const v = localStorage.getItem("mb-rar");
  if (v && ORDER.includes(v)) rarityFilter = v;
} catch (e) {}
raritySelect.value = rarityFilter;
raritySelect.addEventListener("change", () => {
  rarityFilter = raritySelect.value;
  try {
    localStorage.setItem("mb-rar", rarityFilter);
  } catch (e) {}
  render();
});
window.ptBoostsZone = (z) => {
  zone = ZONE_LIST.some((g) => g.z.includes(z)) ? z : "";
  zoneSel.value = zone;
  render();
};
document.getElementById("q").addEventListener("input", (e) => {
  query = e.target.value.trim().toLowerCase();
  render();
});
// your own picks: star minerals, then switch "Only my picks" on or off to show just those
let pickedMinerals = new Set(),
  pickedMutated = new Set(),
  pickOn = false;
try {
  pickedMinerals = new Set(
    JSON.parse(localStorage.getItem("mb-pick") || "[]").filter((n) =>
      MUSEUM_MINERALS.some((d) => d[0] === n),
    ),
  );
  pickedMutated = new Set(
    JSON.parse(localStorage.getItem("mb-mpick") || "[]").filter((n) => MODS.some((m) => m[0] === n)),
  );
  pickOn = localStorage.getItem("mb-pickon") === "1";
} catch (e) {}
const pickCount = () => pickedMinerals.size + pickedMutated.size;
const savePick = () => {
  try {
    localStorage.setItem("mb-pick", JSON.stringify([...pickedMinerals]));
    localStorage.setItem("mb-mpick", JSON.stringify([...pickedMutated]));
    localStorage.setItem("mb-pickon", pickOn ? "1" : "0");
  } catch (e) {}
};
const zoneRow = zoneSel.parentElement;
const picksButton = document.createElement("button");
picksButton.type = "button";
picksButton.className = "chip pickb";
picksButton.id = "pickOn";
zoneRow.appendChild(picksButton);
const clearButton = document.createElement("button");
clearButton.type = "button";
clearButton.className = "chip clrp";
clearButton.textContent = "Clear picks";
zoneRow.appendChild(clearButton);
picksButton.onclick = () => {
  if (!pickCount() && !pickOn) {
    toast("Star the minerals or mutations you want first (☆ next to each name)");
    return;
  }
  pickOn = !pickOn;
  savePick();
  render();
};
clearButton.onclick = () => {
  const n = pickCount();
  pickedMinerals.clear();
  pickedMutated.clear();
  pickOn = false;
  savePick();
  render();
  toast(`Cleared ${n} pick${n === 1 ? "" : "s"}`);
};
document.getElementById("mods").addEventListener("click", (e) => {
  const b = e.target.closest("[data-mpick]");
  if (!b) return;
  const n = b.dataset.mpick;
  pickedMutated.has(n) ? pickedMutated.delete(n) : pickedMutated.add(n);
  if (!pickCount()) pickOn = false;
  savePick();
  render();
});
document.getElementById("list").addEventListener("click", (e) => {
  const b = e.target.closest("[data-pick]");
  if (!b) return;
  e.stopPropagation();
  const n = b.dataset.pick;
  pickedMinerals.has(n) ? pickedMinerals.delete(n) : pickedMinerals.add(n);
  if (!pickCount()) pickOn = false;
  savePick();
  render();
});
const formatMultiplier = (v) => (v < 0 ? "−" : "+") + Math.abs(v) + "×";
const rarityColor = (r) => "var(--c-" + r.toLowerCase() + ")";
// the minerals one rarity shows with the current search, stat filter and sort
function rarityRows(r) {
  let rows = MUSEUM_MINERALS.filter(
    (d) =>
      d[1] === r &&
      (!query || d[0].toLowerCase().includes(query)) &&
      inZone(d[0], zone) &&
      (!pickOn || pickedMinerals.has(d[0])),
  );
  if (stat !== "All") rows = rows.filter((d) => d[3].some(([s, v]) => s === stat && v > 0));
  const val = (d) =>
    stat === "All" ? Math.max(...d[3].map((x) => x[1])) : d[3].find((x) => x[0] === stat)[1];
  rows.sort((a, b) => val(b) - val(a) || a[2] - b[2] || a[0].localeCompare(b[0]));
  const best = stat !== "All" && rows.length ? val(rows[0]) : null;
  if (reversed) rows.reverse();
  return { rows, best, val };
}
// weakest-first with a stat picked also turns the rarities around, so Common comes first and each rarity starts with its weakest
const rarOrder = () =>
  (reversed && stat !== "All" ? [...ORDER].reverse() : ORDER).filter(
    (r) => !rarityFilter || r === rarityFilter,
  );
function render() {
  [...chips.children].forEach((c) => {
    if (c !== directionButton) c.setAttribute("aria-pressed", String(c.textContent === stat));
  });
  directionButton.innerHTML = reversed ? "<b>↑</b> Ascending" : "<b>↓</b> Descending";
  directionButton.title = reversed
    ? stat !== "All"
      ? "Common first, weakest boost first"
      : "Weakest boost first"
    : "Strongest boost first";
  picksButton.textContent = `★ Only my picks${pickCount() ? ` (${pickCount()})` : ""}`;
  picksButton.setAttribute("aria-pressed", String(pickOn));
  picksButton.title = pickCount()
    ? pickOn
      ? "Showing only your starred minerals and mutations. Click to show everything again."
      : "Show only the minerals and mutations you starred"
    : "Star minerals or mutations with ☆ to pick them";
  clearButton.hidden = !pickCount();
  renderMods();
  if (!nameCustom && document.activeElement !== nameInput) nameInput.value = autoTitle();
  nameInput.placeholder = autoTitle();
  nameInput.classList.toggle("custom", !!nameCustom);
  nameInput.title = nameCustom
    ? "Your own name, shown at the top of the picture. Clear it for no title."
    : "The file name, which follows the filters. Type your own name to also show it at the top of the picture.";
  const list = document.getElementById("list");
  list.innerHTML = "";
  if (pickOn && !pickedMinerals.size) {
    list.innerHTML = `<p class="empty">You haven't picked any minerals. Turn off “Only my picks” to star some.</p>`;
    return;
  }
  rarOrder().forEach((r) => {
    const { rows, best, val } = rarityRows(r);
    const sec = document.createElement("section");
    sec.style.setProperty("--rc", rarityColor(r));
    sec.innerHTML = `<div class="rh"><h2>${r}</h2><span>${SLOTS[r]} museum slot${SLOTS[r] > 1 ? "s" : ""}, ${rows.length} mineral${rows.length === 1 ? "" : "s"}</span></div>`;
    if (!rows.length && pickOn) return;
    if (!rows.length) {
      const p = document.createElement("p");
      p.className = "empty";
      p.textContent =
        stat === "All"
          ? zone
            ? `No ${r} minerals drop in ${zone}.`
            : "No matches."
          : `No ${r} mineral${zone ? " from " + zone : ""} boosts ${stat}.`;
      sec.appendChild(p);
      list.appendChild(sec);
      return;
    }
    const tw = document.createElement("div");
    tw.className = "tw";
    tw.innerHTML = `<table><thead><tr><th class="pk" aria-label="Pick"></th><th>Mineral</th><th>Max boost</th><th class="w">Max boost at</th></tr></thead><tbody>${rows.map((d) => `<tr class="${best !== null && val(d) === best ? "top" : ""}"><td class="pk"><button type="button" class="star" data-pick="${d[0]}" aria-pressed="${pickedMinerals.has(d[0])}" title="${pickedMinerals.has(d[0]) ? "Remove from" : "Add to"} your picks" aria-label="${pickedMinerals.has(d[0]) ? "Unpick" : "Pick"} ${d[0]}">${pickedMinerals.has(d[0]) ? "★" : "☆"}</button></td><td class="n mlink" data-mineral="${d[0]}" title="Open ${d[0]}"><span class="mn">${ICONS[d[0]] ? `<img src="${ICONS[d[0]]}" alt="" width="26" height="26" loading="lazy">` : ""}${d[0]}</span></td><td><div class="b">${d[3].map(([s, v]) => `<span class="${v < 0 ? "neg" : ""}">${s} <em>${formatMultiplier(v)}</em></span>`).join("")}</div></td><td class="w">${d[2]} kg</td></tr>`).join("")}</tbody></table>`;
    sec.appendChild(tw);
    list.appendChild(sec);
  });
}
// ---- save as image: what's shown (search, stat and sort included), rarities in two balanced columns, mutations underneath ----
function toast(t) {
  const d = document.createElement("div");
  d.className = "toast";
  d.setAttribute("role", "status");
  d.textContent = t;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2200);
}
const IMAGE_RARITY_HEX = {
  Common: "#a3adb8",
  Uncommon: "#6cc46e",
  Rare: "#68a6f0",
  Epic: "#b880ee",
  Legendary: "#f2b53a",
  Mythic: "#f0687f",
  Exotic: "#f17ad6",
};
const autoTitle = () =>
  (stat === "All"
    ? rarityFilter
      ? rarityFilter + " mineral max boosts"
      : "Mineral max boosts"
    : "Max " + stat + " boosts" + (rarityFilter ? ", " + rarityFilter : "")) +
  (zone ? ", " + zone : "") +
  (pickOn ? ", my picks" : "");
const imgTitle = () => nameCustom || autoTitle();
imageButton.onclick = () =>
  ptExportSave(imgTitle(), {
    toast,
    title: nameCustom,
    empty: "Nothing to save. Change the search, zone or stat filter.",
    split: "#list > section, .modsec",
    els: [document.getElementById("list"), includeMutated.checked ? document.querySelector(".modsec") : null],
  });
render();
