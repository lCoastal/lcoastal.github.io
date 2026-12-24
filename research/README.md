---
title: Prospecting research data
date: 2026-11-26
tags: [index]
---

# Prospecting research data

Test logs and findings behind the Prospecting Toolkit ([lcoastal.github.io](https://lcoastal.github.io)). This folder isn't part of the site: nothing links to it and `_config.yml` keeps it out of the published pages. It is still visible to anyone who opens the repo on GitHub.

## Start here

- [FINDINGS.md](FINDINGS.md): everything measured so far (weight, zone factors, luck, modifiers, mutations, speed), what the logs showed, and what's still open. Read this first; it starts with where we left off.
- [SOURCES.md](SOURCES.md): where every dataset and formula in the toolkit comes from, how sure we are, and the suspected inaccuracies.
- Test logs: kept out of the repo's files to keep it small. See [Getting the logs](#getting-the-logs); read them with [scripts/load.py](scripts/load.py).
- [mutation-rolls.csv](mutation-rolls.csv): our own Mutation Forge rolls (catalysts used, mutation, candy cane event or not). Check the odds against them with `node research/scripts/mutation_odds.mjs`.
- [community/](community/): tests other players shared, with their raw numbers ([2026-11-25_tests.md](community/2026-11-25_tests.md)).
- [reference/](reference/): equipment stats (5★ and 6★), treasure chest drop tables, Umbrite Ring Prismatic vs Festive.

## Capacity and minerals per pan

[Download the combined CSV](capacity-pans.csv) for **45,208 observed pans** from the five logs used in the [pan-count study](FINDINGS.md#minerals-per-pan). Each row has two columns, `capacity` and `minerals`. Counts are the number of mineral records for a pan, in source order. Identical capacity/count pairs can represent different pans and are kept.

The export groups consecutive rows by pan ID within each source. It skips pans with changing or unknown capacity or zone, invalid observations, or counts outside the study's full-pan screening range, from ⌊0.5 × √capacity⌋ to ⌊2.5 × √capacity⌋. This filter can also remove a genuine unusual pan, including a boosted pan above the upper bound. The CSV is a screened sample and should not be used to estimate how often extreme counts occur.

| Source | Logged | Included |
|---|---:|---:|
| 2026-11-18 logger | 576 | 576 |
| 2026-11-19 GalaxisHub | 6,080 | 5,839 |
| 2026-11-20 GalaxisHub | 6,247 | 6,083 |
| 2026-11-22 GalaxisHub | 23,877 | 22,818 |
| 2026-11-24 GalaxisHub | 10,348 | 9,892 |
| **Total** | **47,128** | **45,208** |

Of the 1,920 excluded pan IDs, 1,359 mixed capacity or zone, 394 fell below the lower bound, and 167 exceeded the upper bound. The later 26–28 November exports were left out because their pan boundaries were unreliable. The 26 November compressed log and its uncompressed original are copies of the same run. Community weight samples did not record per-pan counts.

Regenerate with `python research/scripts/export_capacity_pans.py` from the repository root, after [getting the logs](#getting-the-logs).

## Getting the logs

The logs are about 92 MB, more than the rest of the repo together, so they are no longer in its files: the site never used them, and every copy of the repo (and every GitHub Actions build) had to download them. Nothing was lost:

- **Logs up to 27/11** are still in the repo's history. To put them back in `research/logs/` (only on your computer; `.gitignore` keeps them from being committed again), run from the repository root:

  ```
  git restore --source=900d255 --worktree -- research/logs
  ```

- **Newer logs** go in the repo's **Releases** (see below): `gh release download <tag> --repo lCoastal/lcoastal.github.io --dir research/logs`.

## Adding a new log

Logs are big, so compress first, then put them in a release rather than in the repo's files.

1. **Compress the log.** With 7-Zip: right-click the file, 7-Zip, Add to archive, Archive format **xz**, Compression level **Ultra**. That makes a `.xz` about 11× smaller (350 MB came down to 32 MB). A `.zip` also works but is about 3× bigger than `.xz`.
2. **Name it by date**, like `2026-11-30_galaxis.txt.xz`, so it's clear which log is which.
3. **Upload it to a release:** open **Releases** (right side of the repo page), **Draft a new release**, give it a tag like `logs-2026-11-30`, drag the file into the box at the bottom (up to 2 GB per file), then **Publish release**.
4. Add a line to the table below with what the log is (zone, what you were testing, anything special like a potion or Seeker's Mark being on).

| File | Where | Date | What | Notes |
|---|---|---|---|---|
| `research/logs/2026-11-18_logger.tsv.xz` | history (900d255) | 18/11 | Meteor Falls, Abyssal Depths | 51,006 minerals |
| `research/logs/2026-11-19_galaxis.tsv.xz` | history (900d255) | 19/11 | GalaxisHub | 650,265; Windswept Beach eruption 13:00 to 13:20 |
| `research/logs/2026-11-20_galaxis.tsv.xz` | history (900d255) | 20/11 | GalaxisHub | 652,655 |
| `research/logs/2026-11-22_galaxis.tsv.xz` | history (900d255) | 22/11 to 24/11 | GalaxisHub, 24 zones | 2,567,738 |
| `research/logs/2026-11-24_galaxis.tsv.xz` | history (900d255) | 24/11 to 26/11 | GalaxisHub, 17 zones, the rest of the 22/11 log | 1,201,982; Windswept Beach eruption 05:30; 879 rows with UNKNOWN weight and modifier |
| `research/logs/2026-11-26_galaxis.tsv.xz` | history (900d255) | 26/11 06:17 to 27/11 15:46 | GalaxisHub, 28 zones, luck caps 1 to 100,000, capacity 4,904 to 11,513 | 2,794,365; five eruptions in Magma Furnace and Infernal Heart; 8,862 rows UNKNOWN; repeating storage minerals in Rotwood Swamp |

## Notes for analysing

- Read [FINDINGS.md](FINDINGS.md) first. The toolkit's code (`src/`, mainly `src/shared/common.html`) wins if it disagrees with it.
- Get the logs first ([Getting the logs](#getting-the-logs)); they then sit in `research/logs/` as `.tsv.xz`, read with `scripts/load.py`. The table above says what each log is.
- Log zone names differ from the toolkit's: Rubble Creek = Rubble Creek Sands, Abyssal Depths = Abyssal Depth, The Magma Furnace = Magma Furnace.
- After a new finding, update FINDINGS.md (and its Open questions), and add new logs to the table above.

Related: [FINDINGS.md](FINDINGS.md), [SOURCES.md](SOURCES.md)
