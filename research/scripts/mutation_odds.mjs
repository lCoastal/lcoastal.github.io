// Checks the mutation odds against our own rolls in research/mutation-rolls.csv.
// Run from the repository root: node research/scripts/mutation_odds.mjs
import fs from "fs";
const ORDER = ["Silver", "Gold", "Diamond", "Festive", "Overclocked", "Granite", "Prismatic"];
const WEIGHTS = [50, 20, 9, 7.5, 4.5, 4.5, 2];
const NAMES = [...ORDER, "None"];
const rolls = fs
  .readFileSync(new URL("../mutation-rolls.csv", import.meta.url), "utf8")
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => line.split(","))
  .map(([, n, mutation, event]) => ({ n: +n, k: NAMES.indexOf(mutation), event: event === "yes" }));

// share of draws up to and including each mutation; Festive only counts while its event runs
function shares(event, weights = WEIGHTS) {
  const w = weights.map((x, i) => (i === 3 && !event ? 0 : x)),
    total = w.reduce((a, b) => a + b);
  let sum = 0;
  return w.map((x) => (sum += x) / total);
}
// real odds: one check for anything at all, then the best of all n (c = draws that count per catalyst)
function real(n, event, { q = 0.25, c = 1, weights } = {}) {
  const F = shares(event, weights),
    any = 1 - (1 - q) ** n;
  return [...F.map((f, i) => any * (f ** (c * n) - (i ? F[i - 1] ** (c * n) : 0))), 1 - any];
}
// what the forge shows: every catalyst has its own 25% check
function forge(n, event) {
  const cum = shares(event).map((f) => (0.75 + 0.25 * f) ** n);
  return [...cum.map((f, i) => f - (i ? cum[i - 1] : 0.75 ** n)), 0.75 ** n];
}
const add = (list, odds) => {
  const e = NAMES.map(() => 0);
  list.forEach((r) => odds(r.n, r.event).forEach((p, i) => (e[i] += p)));
  return e;
};
const count = (list) => NAMES.map((_, i) => list.filter((r) => r.k === i).length);
const distance = (got, expected) => got.reduce((s, x, i) => s + (expected[i] > 0 ? (x - expected[i]) ** 2 / expected[i] : 0), 0);
// how often pure chance is at least this far off
function pValue(list, odds, runs = 20000) {
  const expected = add(list, odds),
    seen = distance(count(list), expected),
    table = list.map((r) => odds(r.n, r.event));
  let worse = 0;
  for (let m = 0; m < runs; m++) {
    const got = NAMES.map(() => 0);
    for (const p of table) {
      let u = Math.random(),
        i = 0;
      while (i < 7 && (u -= p[i]) > 0) i++;
      got[i]++;
    }
    if (distance(got, expected) >= seen) worse++;
  }
  return worse / runs;
}
const logLik = (o) => rolls.reduce((s, r) => s + Math.log(real(r.n, r.event, o)[r.k]), 0);
function range(make, lo, hi) {
  const g = Array.from({ length: 401 }, (_, i) => lo + ((hi - lo) * i) / 400).map((x) => [x, logLik(make(x))]),
    top = g.reduce((a, b) => (b[1] > a[1] ? b : a)),
    ok = g.filter((x) => x[1] > top[1] - 1.92);
  return `${top[0].toFixed(3)} (95%: ${ok[0][0].toFixed(3)} to ${ok[ok.length - 1][0].toFixed(3)})`;
}
const f1 = (x) => x.toFixed(1);
console.log(`${rolls.length} rolls, ${rolls.reduce((s, r) => s + r.n, 0)} catalysts, ${rolls.filter((r) => r.event).length} during the event\n`);
console.log("| | Got | Real odds | Shown odds |\n|---|---|---|---|");
const got = count(rolls),
  e1 = add(rolls, real),
  e2 = add(rolls, forge);
[6, 5, 4, 3, 2, 1, 0, 7].forEach((i) => console.log(`| ${NAMES[i]} | ${got[i]} | ${f1(e1[i])} | ${f1(e2[i])} |`));
console.log(`\np: real ${pValue(rolls, real)}, shown ${pValue(rolls, forge)}\n`);
console.log("| Catalysts | Rolls | During the event | Prismatic got | Real odds | Shown odds |\n|---|---|---|---|---|---|");
[...new Set(rolls.map((r) => r.n))]
  .sort((a, b) => a - b)
  .forEach((n) => {
    const l = rolls.filter((r) => r.n === n);
    console.log(`| ${n} | ${l.length} | ${l.filter((r) => r.event).length} | ${count(l)[6]} | ${f1(add(l, real)[6])} | ${f1(add(l, forge)[6])} |`);
  });
[...new Set(rolls.map((r) => r.n))].filter((n) => rolls.filter((r) => r.n === n).length >= 10).sort((a, b) => a - b).forEach((n) => {
  const l = rolls.filter((r) => r.n === n);
  console.log(`p at ${n} (${l.length} rolls): real ${pValue(l, real, 4000)}, shown ${pValue(l, forge, 4000)}`);
});
console.log("\nEach number on its own, fitted to the rolls:");
console.log("draws that count per catalyst (1 in the rule):", range((c) => ({ c }), 0.5, 1.6));
console.log("check for anything at all (0.25 in the rule):", range((q) => ({ q }), 0.12, 0.4));
ORDER.forEach((name, i) =>
  console.log(`${name} weight (${WEIGHTS[i]} in the rule):`, range((x) => ({ weights: WEIGHTS.map((w, j) => (j === i ? x : w)) }), WEIGHTS[i] * 0.3, WEIGHTS[i] * 2.6)),
);
