# lcoastal.github.io
goat level project

**Formulas are not exact**

Prospecting Toolkit by @__coastal. The live site is `index.html`.

**Don't edit `index.html` by hand.** Edit the files in `src/` and push. GitHub Actions rebuilds `index.html` for you.
To build it yourself, run `node build.mjs` (needs Node 18 or newer, nothing else).

## Where things are

```
src/
  page.html          the page skeleton: header comment, top bar, menu markup; @@...@@ lines are filled in by the build
  version.txt        the version shown in the toolkit (bump only when functionality changes)
  styles/
    site.css         the only stylesheet: shell, every tool and the shared parts, scoped by data-tool
  shell/
    js/              the shell's script, split by job; joined in file-name order
                     (01-image-lookup … 05-tool-frames … 08-menu … 17-search … 19-startup)
  tools/
    tools.json       tool ids, in order
    <tool>/          one folder per tool: index.html plus script.js (styles go in styles/site.css)
  shared/
    common.html      head + styles shared by most tools  (tools use it as %%COMMON%%)
    route.html       farm-route pieces                   (%%ROUTE%%)
    gear-list.js     the Pans, Shovels and Sluices pages  (%%GEARLIST%%)
  data/
    data.json        which data files make up window.PTDATA, in order
    <key>.js         one per PTDATA key (mins, gear, ench, x2, equip, …); sources.js labels where each tool's numbers come from
    minerals-list.json   the minerals list shared by Minerals + Locations (%%MINS%%)
  images/
    images.json      every picture's label ("Mineral: Copper") and file, in order
    <kind>/*.webp    the pictures; tools refer to them as %%IMG:Mineral: Copper%%
build.mjs            builds index.html from src/  (node build.mjs --check: is index.html up to date?)
```

## Adding things

- **A picture:** put the .webp in `src/images/<kind>/` and add `["Kind: Name", "kind/name.webp"]` to `images.json`.
- **A tool:** make `src/tools/<id>/index.html` (+ css/js files) and add the id to `tools/tools.json`; then add it to
  the menu in `src/shell/js/04-tool-list.js` and `08-menu.js`.
- **Data:** edit the matching file in `src/data/`.
