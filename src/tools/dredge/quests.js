// Dredge Master's quest rewards: +3 luck per quest (permanent), and a random relic every 5 quests below 100,
// every 4 below 250 and every 3 from then on (counted from the last relic; where exactly it switches isn't known)
(() => {
  const $ = (id) => document.getElementById(id);
  const step = (q) => (q < 100 ? 5 : q < 250 ? 4 : 3);
  const relicsAt = (n) => {
    n = Math.min(n, 1e5);
    const out = [];
    let last = 0;
    while (true) {
      const q = last + step(last);
      if (q > n) return { got: out.length, next: q };
      out.push(q);
      last = q;
    }
  };
  let N = "";
  try {
    N = localStorage.getItem("dq-n") || "";
  } catch (e) {}
  const draw = () => {
    const n = Math.max(0, Math.floor(+$("dqN").value || 0));
    if (!$("dqN").value) {
      $("dqOut").textContent =
        "Type how many quests you've done to see your luck, your relics and when the next one comes.";
      return;
    }
    const r = relicsAt(n);
    $("dqOut").innerHTML =
      `<b>+${formatNumber(n * 3, 0)} luck</b> from his quests · <b>${formatNumber(r.got, 0)} relic${r.got === 1 ? "" : "s"}</b> so far · next relic at quest <b>${formatNumber(r.next, 0)}</b> (${formatNumber(r.next - n, 0)} to go)${n < 100 ? ` · his ring's blueprint at 100 (${formatNumber(100 - n, 0)} to go)` : ""}`;
  };
  $("dqN").value = N;
  $("dqN").addEventListener("input", () => {
    try {
      localStorage.setItem("dq-n", $("dqN").value);
    } catch (e) {}
    draw();
  });
  draw();
})();
