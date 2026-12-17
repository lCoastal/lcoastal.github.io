# lcoastal.github.io

**Formulas are not exact**

Prospecting Toolkit by @__coastal. The live site is `index.html`.

**Don't edit `index.html` by hand.** Edit the files in `src/` and push. GitHub Actions rebuilds `index.html` for you.
To build it yourself, run `node build.mjs` (needs Node 18 or newer, nothing else).

## Using the toolkit

You're welcome to use the toolkit and to reuse its resources (code, data, formulas and research) in your own
projects, changed or not. Just give credit:

- name **Prospecting Toolkit by @__coastal** and link to https://lcoastal.github.io (or this repo);
- say if you changed anything.

This only covers the toolkit's own work. *Prospecting!* and its names, pictures and game data belong to the game's
developers.

## Where things are

```
src/
  page.html          the page skeleton: header comment, top bar, menu markup; @@...@@ lines are filled in by the build
  version.txt        the version shown in the toolkit (bump by 1 with every change)
  styles/
    site.css         the only stylesheet: shell, every tool and the shared parts, scoped by data-tool.
                     Each tool's frame only gets the rules that can apply to it (see 05-tool-frames.js)
  shell/
    js/              the shell's script, split by job; joined in file-name order
                     (01-image-lookup … 04-tool-list … 05-tool-frames … 07-hubs … 08-menu … 17-search … 19-startup)
  tools/
    tools.json       tool ids, in order
    <tool>/          one folder per tool: index.html plus script.js (styles go in styles/site.css)
  shared/
    common.html          head + styles shared by most tools       (tools use it as %%COMMON%%)
    equipment-entry.html entering a rolled equipment piece: My setup, Compare equipment, Loadouts  (%%EQUIPMENT_ENTRY%%)
    route.html           farm-route pieces                                                      (%%ROUTE%%)
    money-model.js       money and drop maths for the Build advisor and Money maker             (%%MONEYMODEL%%)
  data/
    data.json        which data files make up window.PTDATA, in order
    <key>.js         one per PTDATA key (mins, gear, ench, x2, equip, …); sources.js labels where each tool's numbers come from.
                     mins.js is the one list of minerals: the build also hands it to Minerals and Locations as %%MINS%%
  images/
    images.json      every picture's label ("Mineral: Copper") and file, in order
    <kind>/*.webp    the pictures; tools refer to them as %%IMG:Mineral: Copper%%. They stay separate files
                     (the site loads them from src/images/, sw.js keeps them for offline)
build.mjs            builds index.html from src/  (node build.mjs --check: is index.html up to date?)
sw.js                keeps a copy of the site and its pictures so it opens offline (registered in 19-startup.js)
research/            test logs, findings and sources behind the numbers (not part of the site; see research/README.md)
```

## Adding things

- **A picture:** put the .webp in `src/images/<kind>/` and add `["Kind: Name", "kind/name.webp"]` to `images.json`.
- **A tool:**
  1. make `src/tools/<id>/index.html` and `script.js`, and add the id to `src/tools/tools.json`;
  2. give it a name and one-line description in `src/shell/js/04-tool-list.js` (the menu, search and top bar all read it from there);
  3. put it in a menu group in `src/shell/js/07-hubs.js`;
  4. add its styles to `src/styles/site.css`, scoped with `:where(:root[data-tool="<id>"])`.

  The footer's `Last edited %%EDITED%%` fills itself in: the date of the last commit that changed the tool's folder
  (today, while it has uncommitted changes). Don't type dates by hand.
- **Data:** edit the matching file in `src/data/`.

The build stops with a list of problems if the pieces don't line up: a tool missing from `tools.json`, the tool
list or the menu, two tools with the same name, a `%%IMG:...%%` with no picture, a picture file that doesn't
exist, or an unknown `%%PIECE%%`.
