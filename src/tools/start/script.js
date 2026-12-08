// the home page: "I want to…" tasks, each opening the tool that does it. Keys are menu entries: "tool" or "tool:tab"
const PW = window.parent;
const TASKS = [
  ["Get started", [
    ["Enter my gear", "Pan, shovel, equipment and museum. Every tool uses it", "calc"],
    ["Mark what I own", "Pans, blueprints, runes and museum minerals", "calc:inv"],
  ]],
  ["Get a better build", [
    ["Find my best build", "Says what to get first, and why", "bestbuild"],
    ["Make more money", "The best build for farming and selling", "moneymaker"],
    ["Compare builds", "Several builds side by side for one mineral", "buildcmp"],
    ["Write or share a build", "Build sheets", "builds"],
  ]],
  ["Farm", [
    ["See my odds of a mineral", "Your chance of each mineral per pan", "odds"],
    ["Pick a luck cap", "Which cap finds a mineral most often", "bestcap"],
    ["Get a modifier", "Chance of each one, and how many pans it takes", "mododds"],
    ["Do Dredge Master's requests", "Where to pan for his three requests", "dredge"],
    ["Plan builds for Dredge Master", "Four builds for every request he can make", "dredgebuilds"],
  ]],
  ["Museum", [
    ["Fill my museum", "A whole museum for a goal", "museumfind"],
    ["Improve my museum", "Paste yours, find better swaps", "museumopt"],
    ["Plan a farm route", "Which zones to farm, in order", "farmroute"],
  ]],
  ["Weight", [
    ["Get a heavier mineral", "The Size Boost you need for a weight", "sizefinder"],
    ["See how heavy a mineral gets", "Lightest, typical and heaviest", "weightrange"],
  ]],
  ["Craft and upgrade", [
    ["Plan what to craft", "Every material for what you want to make", "checklist"],
    ["Get 5-star crafts", "Your star rating from your ores", "craftquality"],
    ["Reforge", "Chance and cost of a good reroll", "reforge"],
    ["Upgrade my sluice", "Spend points, see stats and cost", "sluiceplan"],
  ]],
  ["Look something up", [
    ["Minerals", "Value, rarity, where to find them", "minerals"],
    ["Equipment", "Every ring, necklace and charm", "equipment"],
    ["Codes", "Every code", "codes"],
    ["Quests", "Every quest", "quests"],
  ]],
];
const known = (k) => { const [t, s] = k.split(":"); return !!(PW.ptGroups || []).some((g) => g[4].some((x) => x[0] === t && (x[2] || "") === (s || ""))); };
document.getElementById("jobs").innerHTML = TASKS.map(([h, list]) => {
  const items = list.filter((x) => known(x[2]));
  return items.length ? `<section class="tgrp"><h2>${esc(h)}</h2><div class="tlist">${items.map(([n, d, k]) => `<button type="button" class="job" data-go="${k}"><b>${esc(n)}</b><span>${esc(d)}</span></button>`).join("")}</div></section>` : "";
}).join("") + `<p class="hint">Something else? <button type="button" class="lnk" data-menu>See every tool</button> or use the search at the top.</p>`;
document.getElementById("jobs").addEventListener("click", (e) => {
  const b = e.target.closest("[data-go]");
  if (b) { const [t, s] = b.dataset.go.split(":"); try { PW.openHubTab(t, s || ""); } catch (err) {} return; }
  if (e.target.closest("[data-menu]")) try { PW.document.getElementById("menuBtn").click(); } catch (err) {}
});
