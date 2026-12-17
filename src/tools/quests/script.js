const byId = (id) => document.getElementById(id);
const QUESTS = ((gameData.x2 && gameData.x2.quests) || []).map((q, i) => ({
  ...q,
  id: q.loc + "|" + q.npc + "|" + q.n,
  i,
}));
let progress = {};
try {
  progress = JSON.parse(localStorage.getItem("pq-done") || "{}") || {};
} catch (e) {}
// quests whose name, giver or place was corrected: carry the ticks saved under the old one over
[
  ["Rubble Creek|Sluice Mechanic|New Sluice [1]", "Rubble Creek|Mechanic|New Sluice [1]"],
  ["Rubble Creek|Sluice Mechanic|New Sluice [2]", "Rubble Creek|Mechanic|New Sluice [2]"],
  ["Fortune River|Steve|He sells Sea Shells [1]", "Fortune River|Steve|He Sells Sea Shells [1]"],
  ["Museum|Museum Receptionist|Museum Restoration [2]", "Museum|Receptionist|Museum Restoration [2]"],
  [
    "Sunset Beach|Drake|Unpearlelled Beauty (Only available after completing He Sells Sea Shells [2]",
    "Sunset Beach|Drake|Unpearlelled Beauty (Only available after completing He Sells Sea Shells [2])",
  ],
  [
    "The Magma Furnace|Master of the Forge|The Deep Forge",
    "Magma Furnace|Master of the Forge|The Deep Forge",
  ],
  [
    "Frostbitten Path|Mountain Surveyor|Clearing The Path [3]",
    "Frostbitten Path|Mountain Surveyor|Clearing the Path [3]",
  ],
  [
    "Enchanted Ruins|Ruins Archaeologist|Legacy of the Round table [1]",
    "Enchanted Ruins|Ruins Archaeologist|Legacy of the Round Table [1]",
  ],
  [
    "Enchanted Ruins|Ruins Archaeologist|Legacy of the Round table [2]",
    "Enchanted Ruins|Ruins Archaeologist|Legacy of the Round Table [2]",
  ],
  [
    "Enchanted Ruins|Ruins Archaeologist|Legacy of the Round table [3]",
    "Enchanted Ruins|Ruins Archaeologist|Legacy of the Round Table [3]",
  ],
  ["Meteor Valley|Valley Girl|Clockwork Coolant", "Meteor Valley|Clockmaker|Clockwork Coolant"],
].forEach(([a, b]) => {
  if (progress[a]) {
    progress[b] = progress[b] || progress[a];
    delete progress[a];
  }
});
let filters = { hide: false, bp: false, buff: false, loc: "" };
try {
  Object.assign(filters, JSON.parse(localStorage.getItem("pq-f") || "{}"));
} catch (e) {}
const saveProgress = () => {
  try {
    localStorage.setItem("pq-done", JSON.stringify(progress));
  } catch (e) {}
};
if (filters.loc === "The Magma Furnace") filters.loc = "Magma Furnace";
const saveFilters = () => {
  try {
    localStorage.setItem("pq-f", JSON.stringify(filters));
  } catch (e) {}
};
const LOCS = [...new Set(QUESTS.map((q) => q.loc))];
byId("loc").innerHTML += LOCS.map(
  (l) => `<option${l === filters.loc ? " selected" : ""}>${escapeHtml(l)}</option>`,
).join("");
// link mineral names inside step text so Ctrl+click opens them
const MINERAL_NAMES = gameData.mins.map((m) => m.n).sort((a, b) => b.length - a.length);
const MINERAL_RE = new RegExp(
  "\\b(" + MINERAL_NAMES.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")s?\\b",
  "gi",
);
const linkMinerals = (t) =>
  escapeHtml(t).replace(MINERAL_RE, (m, n) => {
    const real = MINERAL_NAMES.find((x) => x.toLowerCase() === n.toLowerCase());
    return `<span class="mlink" data-mineral="${escapeHtml(real)}">${window.ptIc ? ptIc(real) : ""}${m}</span>`;
  });
const questState = (q) => progress[q.id] || { s: [], d: false };
const isDone = (q) => {
  const s = questState(q);
  return s.d || (q.steps.length > 0 && q.steps.every((_, k) => s.s[k]));
};
function render() {
  const t = byId("q").value.trim().toLowerCase();
  ["hideDone", "onlyBp", "onlyBuff"].forEach((id, k) =>
    byId(id).setAttribute("aria-pressed", String([filters.hide, filters.bp, filters.buff][k])),
  );
  const rows = QUESTS.filter(
    (q) =>
      (!filters.loc || q.loc === filters.loc) &&
      (!filters.hide || !isDone(q)) &&
      (!filters.bp || /blueprint/i.test(q.rw)) &&
      (!filters.buff || q.buff) &&
      (!t ||
        (q.n + " " + q.npc + " " + q.steps.join(" ") + " " + q.rw + " " + q.buff + " " + q.loc)
          .toLowerCase()
          .includes(t)),
  );
  byId("count").textContent =
    `${rows.length} quests, ${QUESTS.filter(isDone).length} of ${QUESTS.length} finished`;
  byId("list").innerHTML =
    LOCS.map((l) => {
      const rs = rows.filter((q) => q.loc === l);
      if (!rs.length) return "";
      const all = QUESTS.filter((q) => q.loc === l),
        dn = all.filter(isDone).length;
      return `<section class="loc"><div class="lh"><h2>${escapeHtml(l)}</h2><span class="lbar">${dn} / ${all.length} done<span class="bar"><i style="width:${all.length ? (dn / all.length) * 100 : 0}%"></i></span></span></div><div class="qs">${rs
        .map((q) => {
          const s = questState(q),
            done = isDone(q);
          const rw = q.rw
            ? q.rw
                .split(/\s*•\s*/)
                .filter(Boolean)
                .map(
                  (r) =>
                    `<span class="${/blueprint/i.test(r) ? "bp" : ""}">${/blueprint/i.test(r) && window.ptIc ? ptIc("Blueprint", "Relic") : ""}${escapeHtml(r)}</span>`,
                )
                .join("")
            : "";
          return `<article class="q${done ? " done" : ""}"><div class="qh"><div><b>${escapeHtml(q.n)}</b><div class="npc">${q.npc ? "From " + escapeHtml(q.npc) : ""}</div></div><button type="button" class="donebtn" data-done="${q.i}" aria-pressed="${done}">${done ? "✓ Done" : "Mark done"}</button></div>
        ${q.sub ? `<p class="qsub">${escapeHtml(q.sub)}</p>` : ""}
        ${q.steps.length ? `<ul class="steps">${q.steps.map((x, k) => `<li><label class="${s.s[k] || s.d ? "ok" : ""}"><input type="checkbox" data-q="${q.i}" data-k="${k}"${s.s[k] || s.d ? " checked" : ""}><span>${linkMinerals(x)}</span></label></li>`).join("")}</ul>` : ""}
        ${rw || q.buff ? `<div class="rw">${rw}${q.buff ? `<span class="buff">${escapeHtml(q.buff)}</span>` : ""}</div>` : ""}</article>`;
        })
        .join("")}</div></section>`;
    }).join("") || '<div class="empty">No quests match these filters.</div>';
}
byId("q").oninput = render;
byId("loc").onchange = () => {
  filters.loc = byId("loc").value;
  saveFilters();
  render();
};
[
  ["hideDone", "hide"],
  ["onlyBp", "bp"],
  ["onlyBuff", "buff"],
].forEach(
  ([id, k]) =>
    (byId(id).onclick = () => {
      filters[k] = !filters[k];
      saveFilters();
      render();
    }),
);
// Dredge Master never ends: refuse to mark it done with a random line, then undo it
const ENDLESS_MESSAGES = [
  "This can never truly be done.",
  "You can't finish this.",
  "You're lying.",
  "Nice try.",
  "The Dredge Master is never satisfied.",
  "There is always more ore.",
  "Done? Done?? No.",
  "He has another request already.",
  "The river does not run dry, and neither does this quest.",
  "Finished? Not in this lifetime.",
  "Back to panning.",
  "Who told you that you were done?",
  "The grind is eternal.",
  "Sure you are, buddy.",
];
let lastInf = -1;
const isEndless = (q) => q.n === "Dredge Master";
function refuse(q) {
  let i;
  do {
    i = Math.floor(Math.random() * ENDLESS_MESSAGES.length);
  } while (ENDLESS_MESSAGES.length > 1 && i === lastInf);
  lastInf = i;
  delete progress[q.id];
  saveProgress();
  render();
  const btn = document.querySelector(`[data-done="${q.i}"]`);
  const art = btn && btn.closest(".q");
  if (!art) return;
  art.classList.add("done");
  art.querySelectorAll("input[data-q]").forEach((c) => (c.checked = true));
  btn.textContent = "✓ Done";
  btn.setAttribute("aria-pressed", "true");
  const m = document.createElement("p");
  m.className = "infmsg";
  m.setAttribute("role", "status");
  m.textContent = ENDLESS_MESSAGES[i];
  art.querySelector(".qh").after(m);
  clearTimeout(refuse.t);
  refuse.t = setTimeout(() => {
    m.classList.add("out");
    setTimeout(() => {
      render();
      const nb = document.querySelector(`[data-done="${q.i}"]`);
      nb && document.activeElement === document.body && nb.focus();
    }, 400);
  }, 2200);
}
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.q == null) return;
  const q = QUESTS[+t.dataset.q];
  if (isEndless(q)) {
    const s = Object.assign({ s: [], d: false }, progress[q.id]);
    s.s[+t.dataset.k] = t.checked;
    progress[q.id] = s;
    if (q.steps.every((_, k) => s.s[k])) {
      refuse(q);
      return;
    }
    saveProgress();
    render();
    return;
  }
  const s = Object.assign({ s: [], d: false }, progress[q.id]);
  if (s.d && !t.checked) {
    s.d = false;
    s.s = q.steps.map(() => true);
  }
  s.s[+t.dataset.k] = t.checked;
  progress[q.id] = s;
  saveProgress();
  render();
});
document.addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey) return;
  const b = e.target.closest("[data-done]");
  if (!b) return;
  const q = QUESTS[+b.dataset.done];
  if (isEndless(q)) {
    refuse(q);
    return;
  }
  const done = isDone(q);
  progress[q.id] = done ? { s: [], d: false } : { s: q.steps.map(() => true), d: true };
  saveProgress();
  render();
  const nb = document.querySelector(`[data-done="${b.dataset.done}"]`);
  nb && nb.focus();
});
window.ptOpenItem = (name) => {
  byId("q").value = name;
  filters.loc = "";
  byId("loc").value = "";
  render();
};
render();
