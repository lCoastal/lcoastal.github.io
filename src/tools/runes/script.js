const byId = (id) => document.getElementById(id);
const extraData = gameData.x2 || { runes: [], runeSlots: [] };
const SLOTS = extraData.runeSlots.length
  ? extraData.runeSlots
  : [
      [1, 1],
      [10, 2],
      [20, 3],
      [30, 4],
      [40, 5],
    ];
const KIND = (n) =>
  /Abyssal|Sunblessed|Solitude|Purity|Veteran/.test(n)
    ? ["Luck", "var(--c-legendary)"]
    : /Speed I|Mountain|Summit|Equalizer|Bunny/.test(n)
      ? ["Movement & speed", "var(--c-rare)"]
      : /Critical/.test(n)
        ? ["Digging", "var(--c-mythic)"]
        : /Annihilation/.test(n)
          ? ["Auto-destroy", "var(--neg)"]
          : ["Utility", "var(--c-epic)"];
const KIND_COLORS = {
  "Luck": "var(--c-legendary)",
  "Movement & speed": "var(--c-rare)",
  "Digging": "var(--c-mythic)",
  "Utility": "var(--c-epic)",
  "Auto-destroy": "var(--neg)",
};
const RUNES = extraData.runes.map((r) => ({
  ...r,
  k: r.c && KIND_COLORS[r.c] ? [r.c, KIND_COLORS[r.c]] : KIND(r.n),
}));
let pageState = { lvl: 40, sel: [], fav: false, own: false };
try {
  Object.assign(pageState, JSON.parse(localStorage.getItem("pr-s") || "{}"));
} catch (e) {}
const save = () => {
  try {
    localStorage.setItem("pr-s", JSON.stringify(pageState));
  } catch (e) {}
};
const slotsFor = (l) => SLOTS.filter(([lv]) => l >= lv).reduce((m, [, s]) => Math.max(m, s), 1);
// rough summary of what the picked runes add
function summary(names) {
  const out = [];
  let walk = 0;
  names.forEach((n) => {
    if (/^Speed I$/.test(n)) walk += 2;
    if (/Mountain Climber/.test(n)) walk += 3;
  });
  if (names.includes("Sunblessed")) out.push("+0.2× Luck in sunlight");
  if (names.includes("Abyssal")) out.push("+0.2× Luck at night");
  if (names.includes("Solitude")) out.push("+0.2× Luck when alone");
  if (names.includes("Purity")) out.push("+1× Luck, no modifiers");
  if (names.includes("Veteran")) out.push("+0.25× Luck in fully mastered regions");
  if (names.includes("Seeker's Mark")) out.push("quest items 10% easier to get");
  if (walk) out.push(`+${walk} Walk Speed`);
  if (names.includes("Summit Seeker") && walk) out.push(`+${walk * 5}% Dig & Shake Speed`);
  if (names.includes("Critical I") || names.includes("Critical II"))
    out.push(
      (names.includes("Critical I") && names.includes("Critical II") ? "40%" : "20%") +
        " chance of 2× Dig Strength",
    );
  if (names.some((n) => /Annihilation/.test(n)))
    out.push(
      "auto-destroys " +
        names
          .filter((n) => /Annihilation/.test(n))
          .map(
            (n) =>
              ({
                "Annihilation I": "common & uncommon",
                "Annihilation II": "rare & epic",
                "Annihilation III": "legendary",
              })[n],
          )
          .join(", "),
    );
  return out;
}
// combined effects that depend on more than one rune, shown on the rune they belong to
function combos(names) {
  const o = {};
  let walk = 0;
  names.forEach((n) => {
    if (/^Speed I$/.test(n)) walk += 2;
    if (/Mountain Climber/.test(n)) walk += 3;
  });
  if (names.includes("Summit Seeker"))
    o["Summit Seeker"] = walk
      ? `With your runes: +${walk} Walk Speed → +${walk * 5}% Dig & Shake Speed`
      : "No walk speed runes picked, so this adds nothing yet";
  if (names.includes("Critical I") && names.includes("Critical II"))
    o["Critical II"] = "With Critical I: 40% chance in total";
  return o;
}
function render() {
  const max = slotsFor(+pageState.lvl || 1);
  byId("lvl").value = pageState.lvl;
  const extra = combos(pageState.sel);
  byId("slots").innerHTML = Array.from({ length: 5 }, (_, i) => {
    const n = pageState.sel[i];
    const r = RUNES.find((x) => x.n === n);
    const locked = i >= max;
    return locked
      ? `<div class="slot lock"><span class="lab">Slot ${i + 1}</span><span>Unlocks at level ${SLOTS[i] ? SLOTS[i][0] : "?"}</span></div>`
      : r
        ? `<div class="slot full" style="--rc:${r.k[1]}"><div class="sh">${r.ic ? `<img src="${r.ic}" alt="">` : ""}<b>${escapeHtml(r.n)}</b></div><p class="bf">${escapeHtml(r.d)}</p>${extra[r.n] ? `<p class="bf x">${escapeHtml(extra[r.n])}</p>` : ""}<button type="button" data-rm="${escapeHtml(r.n)}">Remove</button></div>`
        : `<div class="slot"><span class="lab">Slot ${i + 1}</span><span class="muted">Empty: add a rune below</span></div>`;
  }).join("");
  const q = byId("q").value.trim().toLowerCase();
  const all = Store.all();
  byId("fFav").setAttribute("aria-pressed", String(pageState.fav));
  byId("fOwn").setAttribute("aria-pressed", String(pageState.own));
  const rows = RUNES.filter(
    (r) =>
      (!q || (r.n + " " + r.d + " " + (r.where || "")).toLowerCase().includes(q)) &&
      (!pageState.fav || (all[r.n + " rune"] || {}).fav) &&
      (!pageState.own || (all[r.n + " rune"] || {}).own),
  );
  const groups = ["Luck", "Movement & speed", "Digging", "Utility", "Auto-destroy"];
  byId("list").innerHTML =
    groups
      .map((g) => {
        const rs = rows.filter((r) => r.k[0] === g);
        if (!rs.length) return "";
        return `<p class="grp">${g}</p><div class="grid">${rs
          .map((r) => {
            const on = pageState.sel.includes(r.n);
            return `<article class="r${on ? " on" : ""}" style="--rc:${r.k[1]}"><div class="rh"><span class="nm">${r.ic ? `<img class="ric" src="${r.ic}" alt="">` : ""}<b>${escapeHtml(r.n)}</b></span><button type="button" class="add" data-add="${escapeHtml(r.n)}" aria-pressed="${on}">${on ? "✓ In loadout" : "Add"}</button></div><p>${escapeHtml(r.d)}</p>${r.where ? `<p class="muted">${escapeHtml(r.where + (r.at ? ": " + r.at : ""))}</p>` : ""}${tagsHtml(r.n + " rune")}</article>`;
          })
          .join("")}</div>`;
      })
      .join("") || '<div class="empty">No runes match.</div>';
}
function toast(t) {
  const d = document.createElement("div");
  d.className = "toast";
  d.setAttribute("role", "status");
  d.textContent = t;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2200);
}
document.addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey) return;
  const a = e.target.closest("[data-add]"),
    rm = e.target.closest("[data-rm]");
  if (a) {
    const n = a.dataset.add;
    if (pageState.sel.includes(n)) pageState.sel = pageState.sel.filter((x) => x !== n);
    else {
      const max = slotsFor(+pageState.lvl || 1);
      if (pageState.sel.length >= max) {
        toast(`All ${max} rune slot${max > 1 ? "s are" : " is"} full at level ${pageState.lvl}`);
        return;
      }
      pageState.sel.push(n);
    }
    save();
    render();
    const nb = document.querySelector(`[data-add="${CSS.escape(n)}"]`);
    nb && nb.focus();
  } else if (rm) {
    pageState.sel = pageState.sel.filter((x) => x !== rm.dataset.rm);
    save();
    render();
  }
});
byId("lvl").addEventListener("input", () => {
  pageState.lvl = Math.max(1, +byId("lvl").value || 1);
  const max = slotsFor(pageState.lvl);
  if (pageState.sel.length > max) pageState.sel = pageState.sel.slice(0, max);
  save();
  render();
});
byId("q").oninput = render;
byId("fFav").onclick = () => {
  pageState.fav = !pageState.fav;
  save();
  render();
};
byId("fOwn").onclick = () => {
  pageState.own = !pageState.own;
  save();
  render();
};
byId("clr").onclick = () => {
  pageState.sel = [];
  save();
  render();
};
// ---- save the loadout as an image ----
const KIND_HEX = {
  "Luck": "#f2b53a",
  "Movement & speed": "#68a6f0",
  "Digging": "#f0687f",
  "Utility": "#b880ee",
  "Auto-destroy": "#ef7a66",
};
byId("toImg").onclick = () => {
  if (!pageState.sel.length) {
    toast("Pick at least one rune first");
    return;
  }
  ptExportSave("Rune loadout", { toast });
};
byId("toBuild").onclick = () => {
  if (!pageState.sel.length) {
    toast("Pick at least one rune first");
    return;
  }
  try {
    window.parent.ptCallTool("builds", "ptSetRunes", pageState.sel.slice());
  } catch (e) {
    toast("Couldn't reach Build sheets");
  }
};
byId("toCalc").onclick = () => {
  try {
    window.parent.ptCallTool("calc", "ptSetRunes", pageState.sel.slice());
  } catch (e) {
    toast("Couldn't reach My setup");
  }
};
window.onStoreChange = () => {
  if (pageState.fav || pageState.own) render();
};
window.ptOpenItem = (name) => {
  byId("q").value = String(name).replace(/ rune$/, "");
  render();
};
render();
