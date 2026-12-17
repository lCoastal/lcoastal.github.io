# Notes for Claude (and anyone picking this up)

Prospecting Toolkit: the site at https://lcoastal.github.io, for the Roblox game *Prospecting*. Made by @__coastal (GitHub `lCoastal`).
`README.md` explains the file layout. This file holds what README doesn't: how the owner likes changes made, how to test them,
and how the bigger tools work inside.

## Rules for every change

1. **Edit `src/`, never `index.html`.** Run `node build.mjs` (writes index.html), then `node build.mjs --check` (fails if out of date).
   GitHub Actions (`.github/workflows/build.yml`) also rebuilds on push, but commit the built `index.html` yourself so the site updates at once.
2. **Version:** add 1 to `src/version.txt` for every change the owner asks for (no trailing newline: `printf 1017 > src/version.txt`).
   - A batch of the same kind counts as one: all pictures in one update = 1, data filled in item by item = 1, "add these three presets" = 1.
   - Never bump once per item. Say the new version in the reply.
3. **Commit and push as the owner, on `main`, with no co-author line:**
   ```sh
   git add -A && git -c user.name=lCoastal -c user.email=195131617+lCoastal@users.noreply.github.com commit -m "Short description (v1017)"
   git push origin HEAD:main
   ```
   Then wait until the live page matches (GitHub Pages takes ~30–60 s):
   ```sh
   L=$(tr -d '\r' < index.html | md5sum); for i in $(seq 1 30); do R=$(curl -s "https://lcoastal.github.io/?n=$RANDOM$i" | tr -d '\r' | md5sum); [ "$R" = "$L" ] && { echo "live after $i"; break; }; sleep 8; done
   ```
4. **Don't invent game data.** If a number or fact isn't known, leave it out (or say it isn't known) rather than guess. Use `src/data/` as the source.
5. **Test in a browser before pushing** (see below) and fix anything you find; report what you checked, with numbers.
6. Branches: only `main` and `test-data` exist. `test-data` is an orphan branch of raw panning logs (≈22 MB) — **keep it**, never delete it.
7. Write UI text in plain, short English, no jargon. The owner writes casually and briefly; answer the same way, lead with what changed.

## Testing locally

Serve the repo root as a static site (it behaves like GitHub Pages):

```js
// static.mjs — node static.mjs <repo folder> 8732
import http from "http"; import fs from "fs"; import path from "path";
const [root, port] = process.argv.slice(2);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".webp": "image/webp", ".json": "application/json" };
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p);
  if (!f.startsWith(path.resolve(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" });
  fs.createReadStream(f).pipe(res);
}).listen(+port);
```

- Every tool runs in its own iframe. Find one with
  `[...document.querySelectorAll("iframe")].find(f => f.contentDocument?.documentElement.dataset.tool === "bestbuild")`.
  `window.show("<toolId>")` switches tools in the top page.
- **Back up localStorage first** (`sessionStorage.bk = JSON.stringify({...localStorage})`) and restore it after — the toolkit keeps
  the owner's setup, owned items and skips there.
- Syntax-check a tool script that has `%%PIECE%%` placeholders with: `sed 's/%%[A-Z]*%%//' script.js > /tmp/x.js && node --check /tmp/x.js`.
  A syntax error in one script makes the *next* script's globals look undefined (e.g. "LAST is not defined"), so check this first.

## How the site fits together (beyond README)

- Tool ids and names: `src/shell/js/04-tool-list.js`. There is no Home page (removed v1021): a fresh visit opens the Build advisor, a refresh stays on the last tool, old `#start` links go to the Build advisor. Menu groups and split pages ("hub tabs", e.g. `loot` → Treasure chests / Excavations,
  `items` → Potions / Totems / Trinkets): `src/shell/js/07-hubs.js`.
- Search: `src/shell/js/17-search.js`. Tools split into pages are found by their page names, not the combined tool name.
  `PAGE_IMG` gives some pages an icon (Treasure chests = Treasure Chest relic, Potions = Basic Luck Potion).
- "Reset view and inputs" button: `src/shell/js/05-tool-reset.js` (`PT_RESET`: which localStorage keys each tool clears).
  Anything that clears `pt-bm-skip` calls `window.ptInvBroadcast()` so other open tools refresh.
- Pictures: `src/images/images.json`, looked up with `ptIcon(kind, name)` (shell) or `ptIc(name, kind)` (inside tools).
  Kinds include `Mineral`, `Equipment`, `Relic`, `Consumable`. Saved images get hidden PNG text tags (Author @__coastal etc.,
  `src/shell/js/10-image-metadata.js`).
- Shared skip list (items the user doesn't have, skipped everywhere): localStorage `pt-bm-skip`, helpers in `src/shared/common.html`.
- The stat engine is My setup (`src/tools/calc/script.js`, `compute()`); the Build advisor's fast search uses
  `src/tools/calc/advisor-engine.js`, which has **its own fast path** for totals. A new boost that changes a total must be added in both
  (`compute()` and the fast path after `t.Luck *= C_.ev * T_.lm`), or the advisor won't see it.
  - Event luck: `ev` multiplies final luck — Meteor Shower ×2, weather ×1.5 (`b.weather`), 4× Luck chip ×4 (`b.luck4`).
    Additive boosts go into `pile.Luck` — daily +1, Christmas Blessing +11 (`b.xmas`).
  - `b.mbEv` (Starfall/Sandstorm in their zones) multiplies Modifier Boost by 1.5.

## Build advisor (`src/tools/bestbuild/`)

`script.js` = form, goals, scoring (`goalFns`), search config (`cfg`), boosts; `results.js` = running, results, skips, pictures, copy as text.

- **Goals** (`GOALS`): One-tap luck efficiency, Money farming, Money per sell, Sell Boost, Hybrid (luck), Hybrid (modifiers & size), Modifier hunting, Maximum size,
  Items farming, Farm shards, Dredge Master, Treasure hunting, Tomb (best per pan), Tomb Raider hybrid, Geode opening, Walk speed, Custom.
  Each goal also needs entries in `GOAL_STATS` and `PRESET_W`; the score is in `goalFns` → `F`.
  - Treasure hunting: Treasure Map Chance first, then Dig Speed down to its 10 % minimum, then many digs / few shakes, Toughness for more zones.
    Golden Chalice trinket = 20 % of maps give 2 chests (×1.2 chests per map).
  - Hybrid (luck) = rare finds^0.5 × museum weight^2 × Cosmic+ chance^1.5; Hybrid (modifiers & size) (`hybmod`) = ^0.25 × ^3 × ^2.5.
  - Tomb Raider hybrid = the Hybrid score per pan instead of per minute (each tomb vein gives only 6 pans).
  - Geode opening = Luck × (1 + Size Boost); speed and capacity ignored. Not for Treasure Chests (luck doesn't affect them).
  - Walk speed = Walk Speed is a flat stat (not a %).
- **Defaults** (first open and after reset): Simple mode, museum max Exotic, crafting on, reforge on, mutations Sunforged + Prismatic
  (`mutsSet: 1` so Sunforged counts before the Pharaoh's Tomb is unlocked). Defaults are the `S = {…}` object at the top of `script.js`.
- **Boost chips** (`BUFF_B`, grouped by `B_GRP`): Totems / Weather / Temporary buffs / Potions / Relics. Each cycles Off → Always → Sometimes.
  - Weather events (`WX`) take their zones and spawning relic from the events data (`src/data/x2.js`, `events`), and only count when
    the zone being farmed is one of theirs: Blizzard (×1.5 luck, 1.5× items), Nimue's Blessing (×1.5 luck), Swamp Fog (×1.5 luck),
    Starfall and Sandstorm (×1.5 luck and Modifier Boost), River Rapids (2× items). The chip icon is the relic that spawns the event.
- **Skips**: buttons `[data-bskip="item|X"|"min|X"|"en|X"]`, shown by default, grouped by type. Re-running after a skip keeps the scroll
  position (`rerunHere`) and shows a sticky "Redoing your build… n of N" bar (`setProg`).
- Section headings have no step numbers; messages refer to sections by name ("under How do you pan?").

## Smaller tools worth knowing

- **Museum piece check** (`museumcheck`): boost = Bmax × min(1, W/K)^0.42 (rounded down to 2 decimals); modifier bonus = rarity multiplier × factor.
- **Catalysts** (`catalysts`): table cells must stay `display: table-cell` (a flex `<td>` breaks row alignment) — put flex on the inner span.
- **Treasure chests & excavations** (`loot`): one tool, two pages (`chest`, `exc`); the tab is remembered in `pl-loottab`.

## Research

`research/` (not part of the site): `FINDINGS.md` has the fitted formulas (weight, zone factors, minerals per pan, luck, modifiers,
dig/shake speed) and the test log; `SOURCES.md` where numbers come from. The owner's community build guide ("Prospecting! Build Guide",
stages Caldera → Desert, plus bonus builds: treasure, geode opening, money printers, shards, walk speed, spooky farming) was the reference
for the advisor's presets.

## Demo videos

Recorded with `playwright-core` driving Microsoft Edge headless (`channel: "msedge"`, `recordVideo` 1280×720, `colorScheme: "dark"`
for dark mode) against the live site. Captions are drawn into the page, written first person and casual ("I skip it, and…"), shown
*after* the action they describe. Cursor moves are eased arcs; typing uses random 55–130 ms gaps with a pause at spaces.
Playwright's bundled ffmpeg can't re-encode, so videos stay ~50 MB (over Discord's free limit) unless a full ffmpeg is installed.
