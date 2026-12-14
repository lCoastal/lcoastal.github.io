// the home page: "I want to…" tasks, each opening the tool that does it. Keys are menu entries: "tool" or "tool:tab".
// The line under each task is the tool's own description (from the shell's tool list), so it can't drift from the menu.
const PW = window.parent;
const TASKS = [
  ["New here? Start with this", [
    ["Find my best build", "bestbuild"],
  ]],
  ["Use your own gear", [
    ["Enter the build I'm wearing", "calc"],
    ["Mark everything I own", "calc:inv"],
  ], "Optional. Wearing fills in your luck, capacity and other stats on every page. Owning tells the build tools what you already have."],
  ["Get a better build", [
    ["Make more money", "moneymaker"],
    ["Compare builds for a mineral", "buildcmp"],
    ["Write or share a build", "builds"],
  ]],
  ["Farm", [
    ["See my odds of a mineral", "odds"],
    ["Pick a luck cap", "bestcap"],
    ["See my odds of a modifier", "mododds"],
    ["Do Dredge Master's requests", "dredge"],
    ["Plan builds for Dredge Master", "dredgebuilds"],
  ]],
  ["Museum", [
    ["Fill my museum", "museumfind"],
    ["Improve my museum", "museumopt"],
    ["Plan a farm route", "farmroute"],
  ]],
  ["Weight", [
    ["Get a heavier mineral", "sizefinder"],
    ["See how heavy a mineral gets", "weightrange"],
    ["See how many finds reach museum size", "museumsize"],
  ]],
  ["Craft and upgrade", [
    ["Add up materials for crafting", "checklist"],
    ["Get 5-star crafts", "craftquality"],
    ["Reforge", "reforge"],
    ["Upgrade my sluice", "sluiceplan"],
  ]],
  ["Look something up", [
    ["Minerals", "minerals"],
    ["Equipment", "equipment"],
    ["Codes", "codes"],
    ["Quests", "quests"],
  ]],
];
const known = (k) => { const [t, s] = k.split(":"); return !!(PW.ptGroups || []).some((g) => g[4].some((x) => x[0] === t && (x[2] || "") === (s || ""))); };
const descOf = (k) => { try { return PW.ptEntryDesc(k); } catch (e) { return ""; } };
// the page's own name, when the card calls it something else
const pageOf = (k, n) => { let t = ""; try { t = PW.ptEntryTitle(k); } catch (e) {} return t && t !== n ? `<small>Opens ${esc(t)}</small>` : ""; };
document.getElementById("jobs").innerHTML = TASKS.map(([h, list, note]) => {
  const items = list.filter((x) => known(x[1]));
  return items.length ? `<section class="tgrp"><h2>${esc(h)}</h2>${note ? `<p class="hint">${esc(note)}</p>` : ""}<div class="tlist">${items.map(([n, k]) => `<button type="button" class="job" data-go="${k}"><b>${esc(n)}</b><span>${esc(descOf(k))}</span>${pageOf(k, n)}</button>`).join("")}</div></section>` : "";
}).join("") + `<p class="hint">Something else? <button type="button" class="lnk" data-menu>See every tool</button> or use the search at the top.</p>`;
document.getElementById("jobs").addEventListener("click", (e) => {
  const b = e.target.closest("[data-go]");
  if (b) { const [t, s] = b.dataset.go.split(":"); try { PW.openHubTab(t, s || ""); } catch (err) {} return; }
  if (e.target.closest("[data-menu]")) try { PW.document.getElementById("menuBtn").click(); } catch (err) {}
});
