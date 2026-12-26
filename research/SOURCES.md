---
title: Where the toolkit's data and formulas come from
date: 2026-12-01
tags: [sources, data]
---

# Where the toolkit's data and formulas come from

Every dataset and formula the toolkit uses, where it lives in `src/`, and how sure we are of it. The labels under each tool's title come from `src/data/sources.js` and use the same kinds:

| Label | Meaning |
|---|---|
| From the game | Values the game shows, or the game's own code shared by the developer |
| Item data | The game's item lists and stats, not checked against test logs |
| Measured | Measured in our test logs ([FINDINGS.md](FINDINGS.md)) |
| Estimate | A curve fitted to test logs, not the game's own formula |
| Community test | From tests other players shared ([community/](community/)) |
| Unverified | No test or source confirms it yet |

## Data files (`src/data/`)

Each file is the only copy of its data; tools read it from `window.PTDATA`.

| File | What | Source |
|---|---|---|
| `mins.js` | Minerals: rarity, value, base weight, museum boost, drop chance per zone | Wiki; zone drop weights checked against logs (17/11 test) |
| `museumOrder.js` | Order of museum displays | In-game museum |
| `gear.js` | Pans, shovels, sluices | Wiki |
| `ench.js` | Enchants and gear mutations (with the odds the game shows) | Wiki / game text |
| `equip.js` | Rings, necklaces, charms: 5★ and 6★ ranges, % flag, reforge roll step, price, recipe | Wiki and [reference/](reference/) star tables |
| `mods.js`, `modInfo.js` | Mineral modifiers: stats, value multiplier, rarity, how to get | Wiki; chances measured in logs |
| `x2.js`, `locs.js`, `reqs.js`, `regLuck.js` | Quests, zones, zone gates, region luck | Wiki |
| `craft.js`, `chests.js`, `codes.js`, `eimg.js` | Crafting, chest drop tables, codes, equipment pictures | Wiki and [reference/](reference/) |
| `excav.js` | Excavations: cost, time, rewards and weights | The game's own settings (version 1941), shared by the developer |
| `sources.js` | The labels shown under each tool's title | This file |

Christmas 2026 update: North Pole chances from the all-deposits drop-rate table, stats from the update's stat notes, slots and rarities from the in-game shop. Base weights of the 4 new minerals are their max-boost weight ÷ 200, the rule every other mineral but Sandsteel follows. Their sell values were sent in by the site owner. The new equipment's recipes and 5★ ranges come from the client-side data the site owner sent in; its 6★ ranges are an estimate from their formula, not seen in game yet. Feather of Ma'at's Sarcophagus weight (0.008) is worked out from the stated 1 in 16.16 chests.

## Formulas

| Formula | Where | Source |
|---|---|---|
| Minerals per pan: ⌊√C × (R + B)⌋, average √C(1 + L/(L+40)) − ½ | `panItems`, `panCdf`, `panGrowth` in `src/shared/common.html` | Game code (developer); LuckyRandom fitted to 22,000 pans |
| Weight = base × (1 + Size Boost) × zone factor × k | `src/shared/common.html`, Weight Range, Size Boost Finder | Measured (k from 0.75, top roll set to 15.5); the spread by capacity is fitted on 3.0M minerals, 5,837 to 11,125 capacity (26/12/26) |
| Zone weight factors | Weight Range, Size Boost Finder, Locations | Measured on 7.9M minerals; six zones not measured (counted as ×1) |
| Eruption ×1.5 | Weight tools | Measured; the game's text says 2× |
| Luck model (how luck reshapes drop weights) | Luck Odds, Best Luck Cap and every tool built on them | Fitted |
| Luck cap: pans at 0.56 × cap | Best Luck Cap, Luck Odds | Measured |
| Chance of any modifier | `ptAnyMod` in `src/shared/common.html` | Fitted through measured points |
| Which modifier you get | Modifier Odds | Measured |
| Museum boost below max: Bmax × (W ÷ Kmax)^0.42 | Formulas page only (the museum tools use max boosts) | Unverified; how the exponent was found isn't recorded |
| Stat stacking: (gear + flat) × (1 + boosts) | Stat Calculator and the build tools | Wiki |
| Dig and shake times | Rolls per Minute, build tools | Fitted on community tests up to about 600% Dig Speed |
| Reforge chances | Reforge Odds | From star ranges and roll steps; the pity system isn't modelled |

## Suspected inaccuracies (for review)

- **Bunny Ears:** `equip.js` marks it as an event item, the old reforge table did not mark it limited. Reforge now follows `equip.js`.
- **Eruptions:** the game says 2× size; every logged eruption was 1.5×. The toolkit uses 1.5×.
- **Luck model at high luck:** too few mid-rare minerals at 90k+ luck; Enchanted Ruins, Magma Furnace, Sunset Beach, Windswept Beach and Overgrown Grotto come out much lower than shown at high luck.
- **Very rare minerals** drop about 1.9× more often than the model says.
- **Modifier chance at about 1,900% boost:** our logs say 20% unmodified, a community test says 4%.
- **Gear mutation odds:** the toolkit shows the game's odds; a community test found much better results with many ores (Prismatic 14.9% at 10 ores against 5.4% shown). The Catalyst calculator uses the real ones (see FINDINGS.md, Gear mutations).
- **Weights below 1,001 capacity** aren't measured; the formula is carried on down to there.
- **The ×1.1 single-mineral stretches** (k up to 17): cause unknown, the toolkit averages them in at 1.6%.
- **LuckyRandom** in the pan formula is fitted, not from code; behaviour far outside 5,800–9,200 capacity is unchecked.
- **Reforge pity:** the game has one, its size is unknown, so real reforge counts are lower than shown.
- **Modifier "how to get" text:** `mods.js` and `modInfo.js` word Lunar, Voidtorn and Crystalline differently; both are shown where they were before.
- **Firefly Zones** aren't in the drop rates.

## Inventory used for the remake

- **Tools:** 45, listed in `src/tools/tools.json`. The pans, shovels and sluices pages share one script (`src/shared/gear-list.js`).
- **Share links:** `?b=…#builds` (a build), `?comparison=…` (Museum & Equipment Compare), and `left`, `right`, `rings`, `featured` parameters. None changed.
- **Saved data:** every `localStorage` key kept its name and format (`pt-*`, `pcalc`, `pbs-*`, `mp-*`, `pmu-*` and the per-tool `*-s` keys), so nothing needs migrating.
- **Duplicates removed:** museum mineral tables in three tools, modifier tables in four, mutation tables in three, pan/shovel/sluice code in three, the reforge table, nine copy-to-clipboard snippets, nine image-saving functions and html2canvas. Each now reads from `src/data/` or the shared code.
- **Styles:** one stylesheet, `src/styles/site.css`, for the shell and every tool. Images come from one exporter (`src/shell/js/20-export.js`) that draws the result at a fixed width, so phone and computer give the same picture.

Related: [FINDINGS.md](FINDINGS.md), [README.md](README.md)
