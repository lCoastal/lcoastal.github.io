"""Export two-column observed full-pan counts from the original capacity study."""

import argparse
import csv
from collections import Counter
from decimal import Decimal, InvalidOperation
from itertools import groupby
from math import floor, sqrt
from pathlib import Path

from load import rows

RESEARCH = Path(__file__).resolve().parents[1]
LOG_NAMES = (
    "2026-11-18_logger.tsv.xz",
    "2026-11-19_galaxis.tsv.xz",
    "2026-11-20_galaxis.tsv.xz",
    "2026-11-22_galaxis.tsv.xz",
    "2026-11-24_galaxis.tsv.xz",
)


def full_pans(path, counts):
    for pan, minerals in groupby(rows(str(path)), key=lambda row: row["Pan"]):
        counts["logged"] += 1
        capacity_values, zones = set(), set()
        mineral_count = 0
        unknown_mineral = False
        for row in minerals:
            capacity_values.add(row["Capacity"])
            zones.add(row["Zone"])
            unknown_mineral |= row["Mineral"] in ("", "UNKNOWN")
            mineral_count += 1
        try:
            capacities = {Decimal(value) for value in capacity_values}
            capacity = next(iter(capacities))
            valid = capacity.is_finite() and capacity > 0
        except InvalidOperation:
            valid = False
        if not pan.isdigit() or unknown_mineral or not valid:
            counts["invalid"] += 1
        elif len(capacities) != 1 or len(zones) != 1 or zones & {"", "UNKNOWN"}:
            counts["mixed"] += 1
        elif mineral_count < floor(0.5 * sqrt(capacity)):
            counts["low"] += 1
        elif mineral_count > floor(2.5 * sqrt(capacity)):
            counts["high"] += 1
        else:
            counts["included"] += 1
            yield format(capacity.normalize(), "f"), mineral_count


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=RESEARCH / "capacity-pans.csv")
    args = parser.parse_args()

    with args.output.open("w", encoding="utf-8", newline="") as output:
        writer = csv.writer(output, lineterminator="\n")
        writer.writerow(("capacity", "minerals"))
        for name in LOG_NAMES:
            counts = Counter()
            writer.writerows(full_pans(RESEARCH / "logs" / name, counts))
            print(name, dict(counts))


if __name__ == "__main__":
    main()
