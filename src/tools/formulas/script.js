(() => {
  const $ = (id) => document.getElementById(id);
  // [group, title, formula (copied as is), what it means]
  const F = [
    [
      "Pans",
      "Average minerals per pan",
      `n = ⌊√C × (R + B)⌋
B = (1 − LuckyRandom(1, L))^20
L = 1 + 2 × Q + C / 1000
average ≈ √C × (1 + L / (L + 40)) − ½`,
      "n = minerals in a full pan, C = capacity, R = an even roll from 0.5 to 1.5, Q = dig quality (1 at 100%). The first three lines are the game's code; what LuckyRandom does isn't in it. Our logs fit it as the lowest of L/2 rolls, which gives the average line (at Q = 1). Your Luck stat doesn't change it.",
    ],
    [
      "Pans",
      "Fewest and most minerals per pan",
      `min = ½ × √C
max ≈ 2.5 × √C`,
      "min = fewest minerals a full pan can give, max = most, C = capacity. Most pans sit in the lower part of that range.",
    ],
    [
      "Pans",
      "Digs to fill a pan",
      `digs = ⌈C ÷ (1.5 × D)⌉`,
      "C = capacity, D = Dig Strength, ⌈ ⌉ = rounded up. One dig fills 1.5 × your Dig Strength, so when that reaches your capacity the pan fills in one dig. It's never more digs than your capacity. A crit fills twice as much, so with crits you need fewer.",
    ],
    [
      "Pans",
      "Shakes to empty a pan",
      `shakes = ⌈C ÷ K⌉`,
      "C = capacity, K = Shake Strength, ⌈ ⌉ = rounded up. It's never more shakes than your capacity.",
    ],
    [
      "Weight",
      "Lightest and heaviest weight",
      `Wmin = 0.75 × B × (1 + S) × Z
Wmax = 15.5 × B × (1 + S) × Z`,
      "Estimated from the lightest and heaviest rolls in our test logs, not confirmed. Wmin = lightest weight (kg), Wmax = heaviest weight (kg), B = the mineral's base weight (kg), S = Size Boost as a number (1,476% = 14.76), Z = the zone's size factor (see below). With the Solar Magnifier (or a Solar Flare spot) multiply by 1.5, and by 1.5 in a Volcanic Eruption.",
    ],
    [
      "Weight",
      "Minimum Size Boost for a weight",
      `S = W ÷ (15.5 × B × Z) − 1`,
      "S = Size Boost you need, as a number (×100 for %, so 18.35 = 1,835%), W = the weight you want (kg), B = the mineral's base weight (kg), Z = the zone's size factor. With the Solar Magnifier (or a Solar Flare spot) use W ÷ 1.5 instead of W, and the same in a Volcanic Eruption.",
    ],
    [
      "Weight",
      "Reaching museum size",
      `roll = 200 ÷ ((1 + S) × Z × E)
S = 200 ÷ (15.5 × Z × E) − 1`,
      "roll = the weight roll a find needs to max its museum boost. Rolls go from 0.75 to 15.5, so above 15.5 it can't happen. The second line is the lowest Size Boost where it can. S = Size Boost as a number (1,476% = 14.76), Z = the zone's size factor, E = 1.5 for the Solar Magnifier (or a Solar Flare spot), 1.5 for a Volcanic Eruption, otherwise 1. Both events at once isn't tested. The same for every mineral, except Sandsteel: use 150 instead of 200. Museum size chance turns this into a %.",
    ],
    [
      "Weight",
      "Zone size factor",
      `Z = 0.80  Haunted Creek, Rubble Creek Sands
Z = 0.88  Rubble Creek Deposits
Z = 0.92  Fortune River
Z = 0.96  Azuralite Oasis, Magma Furnace, Sunset Beach, Volcanic Sands, Windswept Beach
Z = 1.00  Crystal Cavern River, Fortune River Delta, Frostbite River, Frostbite Waterfall, Lifespring Oasis, Meteor Falls, Mystic Floodplains, Sandstone Stream, Starfall River, Volcanic Springs
Z = 1.04  Astral Caverns, Deeproot Spring, Enchanted Ruins, Frozen Peak, Fungal Marsh, Overgrown Grotto, Rotwood Swamp
Z = 1.12  Abyssal Depth, Infernal Heart
Z = 1.20  Timelocked Sanctuary
Z = 1?    Not measured yet: North Pole, Seashell Beach, The Void, Tomb Vein I, II and III`,
      "Z = how much a zone multiplies every weight. Measured on 7.9 million minerals in 29 zones: a zone's lightest mineral is exactly 0.75 × its factor. Haunted Creek is from only 580 minerals, so it's the likeliest step rather than a sure one. Zones not listed count as 1. The best place to chase a heavy piece is Timelocked Sanctuary (20% heavier than most zones).",
    ],
    [
      "Luck",
      "Luck from a luck cap",
      `L = 0.56 × cap`,
      "L = the luck a capped session actually pans at, cap = the cap you set. Measured on 326,000 capped minerals in 17 zones: every cap from 100 to 10,000 landed between 0.54 and 0.60. A cap only helps for minerals that get rarer with more luck; Best luck cap works out which.",
    ],
    [
      "Museum",
      "Museum total for a stat",
      `stat with museum = stat × (1 + sum of its boosts)`,
      "sum of its boosts = every display's mineral boost and modifier boost for that stat, added together. A total of +2.5 Luck means ×3.5 Luck. Totems and other boosts that add to your multiplier go in the same sum.",
    ],
    [
      "Museum",
      "Museum display boost at a weight",
      `boost = Bmax × min(1, max(0, W ÷ Kmax))^0.42`,
      'boost = the stat boost the display gives, Bmax = its max boost (the mineral page shows "max boost at X kg"), Kmax = that X kg, W = the piece\'s weight (kg). Boost caps at Bmax once W reaches Kmax, and the game shows it rounded down to 2 decimals.',
    ],
    [
      "Museum",
      "Weight for a target display boost",
      `W = Kmax × (target ÷ Bmax)^2.38`,
      "W = weight (kg) you need, target = the boost you want, Bmax = the display's max boost, Kmax = the weight for max boost. The boost curve above, solved for weight.",
    ],
    [
      "Museum",
      "Share of max boost at a weight",
      `part = min(1, max(0, W ÷ Kmax))^0.42`,
      "part = how much of the max boost you get (×100 for %), W = the piece's weight (kg), Kmax = the weight for max boost. Same for every mineral, so half the max-boost weight already gives about 75%.",
    ],
    [
      "Crafting",
      "Star rating from your ores",
      `Q = 1 + (W × M − MW) ÷ QS
stars = ⌊average Q⌋, from 1 to 5`,
      "Q = one ore's quality, W = its weight (kg), M = its modifier's multiplier (Perfect 24, none 1), MW and QS = the recipe's minimum weight and quality step for that ore. The average runs over every ore in the recipe, so one great ore can make up for weak ones. 5-star crafting knows every recipe's MW and QS.",
    ],
    [
      "Crafting",
      "Weight for a 5-star ore",
      `W = (MW + 4 × QS) ÷ M`,
      "W = the weight (kg) that puts one ore at 5★ quality by itself. MW, QS and M as above.",
    ],
    [
      "Crafting",
      "Reforge cost",
      `cost = P × (1 + 0.5 × N^1.8)`,
      "cost = the next reforge, P = the item's crafting price, N = how many times you've already reforged it, so the first one costs the crafting price. From community testing.",
    ],
    [
      "Loot",
      "Chance of a reward from a chest or excavation",
      `each = w ÷ total
chance = 1 − (1 − each)^n`,
      "each = the chance for one reward, w = the reward's weight, total = all the weights in that chest added up, chance = getting at least one, n = how many rewards it gives (on average). Treasure chests and Excavations list every one worked out.",
    ],
  ];
  const box = (f) =>
    `<button type="button" class="box" data-copy="${escapeHtml(f)}" title="Click to copy"><span class="cp">Copy</span>${escapeHtml(f)}</button>`;
  let q = "";
  function render() {
    const t = q.trim().toLowerCase();
    const rows = F.filter((x) => !t || x.join(" ").toLowerCase().includes(t));
    const groups = [...new Set(rows.map((x) => x[0]))];
    $("list").innerHTML = rows.length
      ? groups
          .map(
            (g) =>
              `<section class="grp"><h2>${escapeHtml(g)}</h2><div class="cards">${rows
                .filter((x) => x[0] === g)
                .map(
                  ([, h, f, p]) =>
                    `<div class="fc"><h3>${escapeHtml(h)}</h3>${box(f)}<p>${escapeHtml(p)}</p></div>`,
                )
                .join("")}</div></section>`,
          )
          .join("")
      : `<p class="empty">No formulas match.</p>`;
  }
  $("q").addEventListener("input", (e) => {
    q = e.target.value;
    render();
  });
  $("list").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    const txt = b.dataset.copy;
    let ok = false;
    try {
      await navigator.clipboard.writeText(txt);
      ok = true;
    } catch (err) {
      const ta = document.createElement("textarea");
      ta.value = txt;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        ok = document.execCommand("copy");
      } catch (_) {}
      ta.remove();
    }
    const c = b.querySelector(".cp");
    b.classList.toggle("ok", ok);
    c.textContent = ok ? "Copied" : "Couldn't copy";
    setTimeout(() => {
      b.classList.remove("ok");
      c.textContent = "Copy";
    }, 1300);
  });
  render();
})();
