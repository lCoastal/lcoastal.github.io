// 6★ at the Magma Forge: the new quality is the average of the two 5★ items (two 100% make 100%;
// 50% and 70% came out at about 60 to 65%, so the game may round up a little)
(() => {
  const $ = (id) => document.getElementById(id);
  let M = { a: "", b: "" };
  try {
    Object.assign(M, JSON.parse(localStorage.getItem("cq-mf") || "{}"));
  } catch (e) {}
  const out = () => {
    const a = parseFloat($("mfA").value),
      b = parseFloat($("mfB").value);
    if (!isFinite(a) || !isFinite(b)) {
      $("mfOut").innerHTML = `<span class="hint">Enter both qualities.</span>`;
      return;
    }
    const c = (x) => Math.min(100, Math.max(0, x)),
      avg = (c(a) + c(b)) / 2;
    $("mfOut").innerHTML =
      `<b style="font-size:1.4em">About ${formatNumber(avg, 1)}%</b> <span class="hint">6★ quality${a !== b ? ", maybe a few % higher" : ""}</span>`;
  };
  $("mfA").value = M.a;
  $("mfB").value = M.b;
  ["mfA", "mfB"].forEach((id) =>
    $(id).addEventListener("input", () => {
      M = { a: $("mfA").value, b: $("mfB").value };
      try {
        localStorage.setItem("cq-mf", JSON.stringify(M));
      } catch (e) {}
      out();
    }),
  );
  out();
})();
