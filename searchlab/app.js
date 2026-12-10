const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LABEL = {tfidf: "TF-IDF", bm25: "BM25", lsa: "LSA", hybrid: "Hybrid"};
const SAMPLES = ["Darcy refuses to dance with Elizabeth", "Mr Collins admires Lady Catherine", "Jane falls ill in the rain"];
let method = "bm25", ready = false;

function chips(box, items, active, onPick) {
  box.innerHTML = "";
  items.forEach((it) => {
    const b = document.createElement("button");
    b.className = "chip"; b.type = "button"; b.textContent = it.label;
    b.setAttribute("aria-pressed", it.value === active ? "true" : "false");
    b.onclick = () => onPick(it.value);
    box.appendChild(b);
  });
}

function highlight(text, terms) {
  let html = esc(text);
  terms.slice().sort((a, b) => b.length - a.length).forEach((t) => {
    if (!t) return;
    html = html.replace(new RegExp("\\b(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")\\b", "gi"), "<mark>$1</mark>");
  });
  return html;
}

function run() {
  if (!ready) return;
  const q = $("q").value.trim();
  if (!q) { $("out").innerHTML = '<p class="muted">Type a query first.</p>'; return; }
  const hits = SearchLab.search(q, method, 8);
  if (!hits.length) {
    $("out").innerHTML = `<p class="muted">${LABEL[method]} found nothing for that query. Try different words, or another ranker.</p>`;
    return;
  }
  const top = hits[0].score || 1;
  $("out").innerHTML = `<p class="muted" style="margin-top:14px">${LABEL[method]}: top 8 of ${hits.length}. Passage ids are fixed, so you can follow the same id across rankers.</p>` +
    hits.map((h, i) => `
      <div class="hit">
        <p class="h"><b>#${i + 1}</b> &middot; passage ${h.doc} &middot; score ${h.score}${h.matched.length ? ` &middot; matched ${h.matched.map(esc).join(", ")}` : ""}</p>
        <div class="bar"><i style="width:${Math.max(4, Math.round((h.score / top) * 100))}%"></i></div>
        <p>${highlight(h.text, h.matched)}</p>
      </div>`).join("");
}

function renderMethods() {
  chips($("methods"), Object.keys(LABEL).map((k) => ({label: LABEL[k], value: k})), method, (v) => {
    method = v; renderMethods(); run();
  });
}

function bench() {
  const mine = SearchLab.benchmark();
  const py = SearchLab.data.python_benchmark;
  const wins = {};
  Object.keys(LABEL).forEach((m) => { wins[m] = 0; });
  SearchLab.data.queries.forEach((row) => {
    const rel = {};
    Object.entries(row.rel).forEach(([d, g]) => { rel[Number(d)] = g; });
    const scores = Object.keys(LABEL).map((m) => {
      const ranked = SearchLab.search(row.q, m, 10).map((h) => h.doc);
      return [m, ranked];
    });
    // recompute per-query nDCG for the "best on" column
    const nd = scores.map(([m, ranked]) => [m, ndcg(ranked, rel)]);
    const top = Math.max(...nd.map(([, v]) => v));
    nd.forEach(([m, v]) => { if (v === top) wins[m] += 1; });
  });
  const best = {};
  ["ndcg", "mrr", "recall"].forEach((k) => { best[k] = Math.max(...Object.values(mine).map((v) => v[k])); });
  $("bench").innerHTML = Object.entries(mine).map(([k, v]) => `<div class="bcard">
      <p class="bname">${LABEL[k]}<span>best on ${wins[k]} of ${SearchLab.data.queries.length} queries</span></p>
      <div class="bmetrics">
        <div class="${v.ndcg === best.ndcg ? "best" : ""}"><b>${v.ndcg.toFixed(3)}</b><span>nDCG@10</span></div>
        <div class="${v.mrr === best.mrr ? "best" : ""}"><b>${v.mrr.toFixed(3)}</b><span>MRR@10</span></div>
        <div class="${v.recall === best.recall ? "best" : ""}"><b>${v.recall.toFixed(3)}</b><span>recall@10</span></div>
      </div></div>`).join("");
  const same = Object.keys(mine).every((m) => ["ndcg", "mrr", "recall"].every((k) => mine[m][k] === py[m][k]));
  $("check").textContent = same
    ? "Checked in this tab: these numbers match the Python run of the same code exactly."
    : "Note: this tab's numbers differ from the Python run; the table above is what this page computed.";
}

function ndcg(ranked, rel, k = 10) {
  const dcg = (gains) => gains.reduce((s, g, i) => s + g / Math.log2(i + 2), 0);
  const gains = ranked.slice(0, k).map((d) => rel[d] || 0);
  const ideal = Object.values(rel).sort((a, b) => b - a).slice(0, k);
  const b = dcg(ideal);
  return b ? dcg(gains) / b : 0;
}

chips($("samples"), SAMPLES.map((s) => ({label: s.length > 34 ? s.slice(0, 32) + "..." : s, value: s})), null, (v) => {
  $("q").value = v; run();
});
renderMethods();
$("go").onclick = run;
$("q").onkeydown = (e) => { if (e.key === "Enter") run(); };

fetch("./static-data.json").then((r) => r.json()).then((data) => {
  data.tf_lookup = data.doc_terms.map((pairs) => new Map(pairs));
  SearchLab.build(data);
  ready = true;
  run();
  bench();
}).catch(() => { $("out").innerHTML = '<p class="muted">Could not load the index.</p>'; });
