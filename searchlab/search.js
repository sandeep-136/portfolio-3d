/* SearchLab engine - the same four rankers as the Python project, in plain JS.
   Numbers are float64 like NumPy's, and the page checks its own benchmark
   against the Python run shipped in the data file. */
const SearchLab = (() => {
  let D = null, STOP = null;

  function tokenize(text) {
    const out = [];
    const re = /[a-z][a-z']+/g;
    const s = String(text).toLowerCase();
    let m;
    while ((m = re.exec(s)) !== null) {
      const w = m[0].replace(/^'+/, "").replace(/'+$/, "");
      if (w && !STOP.has(w) && w.length > 1) out.push(w);
    }
    return out;
  }

  function counts(tokens) {
    const c = new Map();
    for (const t of tokens) c.set(t, (c.get(t) || 0) + 1);
    return c;
  }

  function build(data) {
    D = data;
    STOP = new Set(data.stopwords);
    D.vocabIndex = new Map();
    data.vocab.forEach((t, i) => D.vocabIndex.set(t, i));
    return api;
  }

  function tfidfScores(q) {
    const n = D.docs.length;
    const scores = new Float64Array(n);
    const qc = counts(tokenize(q));
    if (!qc.size) return scores;
    const qvec = new Float64Array(D.vocab.length);
    let qnorm = 0;
    qc.forEach((c, t) => {
      const j = D.vocabIndex.get(t);
      if (j === undefined) return;
      qvec[j] = (1 + Math.log(c)) * D.idf[j];
      qnorm += qvec[j] * qvec[j];
    });
    qnorm = Math.sqrt(qnorm);
    if (qnorm === 0) return scores;
    for (let i = 0; i < n; i++) {
      let dot = 0, dnorm = 0;
      for (const [j, c] of D.doc_terms[i]) {
        const w = (1 + Math.log(c)) * D.idf[j];
        dnorm += w * w;
        dot += w * (qvec[j] / qnorm);
      }
      scores[i] = dnorm === 0 ? 0 : dot / Math.sqrt(dnorm);
    }
    return scores;
  }

  function bm25Scores(q, k1 = 1.5, b = 0.75) {
    const n = D.docs.length;
    const scores = new Float64Array(n);
    const terms = [...new Set(tokenize(q))];
    for (const t of terms) {
      const j = D.vocabIndex.get(t);
      if (j === undefined) continue;
      let df = 0;
      for (let i = 0; i < n; i++) if (D.tf_lookup[i].has(j)) df++;
      const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
      for (let i = 0; i < n; i++) {
        const tf = D.tf_lookup[i].get(j) || 0;
        if (!tf) continue;
        const denom = tf + k1 * (1 - b + (b * D.doc_len[i]) / D.avg_len);
        scores[i] += (idf * (tf * (k1 + 1))) / (denom === 0 ? 1e-9 : denom);
      }
    }
    return scores;
  }

  function lsaScores(q) {
    const n = D.docs.length;
    const scores = new Float64Array(n);
    const qc = counts(tokenize(q));
    if (!qc.size) return scores;
    const qvec = new Float64Array(D.vocab.length);
    qc.forEach((c, t) => {
      const j = D.vocabIndex.get(t);
      if (j === undefined) return;
      qvec[j] = (1 + Math.log(c)) * D.idf[j];
    });
    const k = D.lsa.k;
    const latent = new Float64Array(k);
    for (let d = 0; d < k; d++) {
      const row = D.lsa.basis[d];
      let s = 0;
      for (const [j, v] of qvec.entries()) if (v) s += v * row[j];
      latent[d] = s;
    }
    let qn = 0;
    for (let d = 0; d < k; d++) qn += latent[d] * latent[d];
    qn = Math.sqrt(qn);
    if (qn === 0) return scores;
    for (let i = 0; i < n; i++) {
      const doc = D.lsa.docs[i];
      let dot = 0, dn = 0;
      for (let d = 0; d < k; d++) {
        dot += doc[d] * latent[d];
        dn += doc[d] * doc[d];
      }
      dn = Math.sqrt(dn);
      scores[i] = dn === 0 ? 0 : dot / (dn * qn);
    }
    return scores;
  }

  function hybridScores(q, k = 60) {
    const fused = new Float64Array(D.docs.length);
    for (const scores of [bm25Scores(q), lsaScores(q)]) {
      const order = [...scores.keys()].sort((a, b) => scores[b] - scores[a] || a - b);
      order.forEach((doc, rank) => { fused[doc] += 1 / (k + rank + 1); });
    }
    return fused;
  }

  const SCORERS = {tfidf: tfidfScores, bm25: bm25Scores, lsa: lsaScores, hybrid: hybridScores};

  function search(q, method = "bm25", top = 10) {
    const scores = SCORERS[method](q);
    const qterms = new Set(tokenize(q));
    return [...scores.keys()]
      .filter((i) => scores[i] > 0)
      .sort((a, b) => scores[b] - scores[a] || a - b)
      .slice(0, top)
      .map((i) => ({
        doc: i,
        score: Math.round(scores[i] * 10000) / 10000,
        text: D.docs[i],
        matched: [...qterms].filter((t) => D.tf_lookup[i].has(D.vocabIndex.get(t))).sort(),
      }));
  }

  /* metrics, mirroring app/evaluate.py */
  const dcg = (gains) => gains.reduce((s, g, i) => s + g / Math.log2(i + 2), 0);

  function ndcgAtK(ranked, rel, k = 10) {
    const gains = ranked.slice(0, k).map((d) => rel[d] || 0);
    const ideal = Object.values(rel).sort((a, b) => b - a).slice(0, k);
    const best = dcg(ideal);
    return best ? dcg(gains) / best : 0;
  }
  function reciprocalRank(ranked, rel, k = 10) {
    for (let i = 0; i < Math.min(ranked.length, k); i++) if ((rel[ranked[i]] || 0) > 0) return 1 / (i + 1);
    return 0;
  }
  function recallAtK(ranked, rel, k = 10) {
    const wanted = Object.keys(rel).filter((d) => rel[d] > 0);
    if (!wanted.length) return 0;
    const got = new Set(ranked.slice(0, k));
    return wanted.filter((d) => got.has(Number(d))).length / wanted.length;
  }

  function benchmark() {
    const out = {};
    for (const method of Object.keys(SCORERS)) {
      const per = D.queries.map((row) => {
        const ranked = search(row.q, method, 10).map((h) => h.doc);
        const rel = {};
        Object.entries(row.rel).forEach(([d, g]) => { rel[Number(d)] = g; });
        return {ndcg: ndcgAtK(ranked, rel), rr: reciprocalRank(ranked, rel), recall: recallAtK(ranked, rel)};
      });
      const mean = (k) => per.reduce((s, p) => s + p[k], 0) / per.length;
      out[method] = {
        ndcg: Math.round(mean("ndcg") * 1000) / 1000,
        mrr: Math.round(mean("rr") * 1000) / 1000,
        recall: Math.round(mean("recall") * 1000) / 1000,
      };
    }
    return out;
  }

  const api = {build, search, benchmark, tokenize, get data() { return D; }};
  return api;
})();

if (typeof module !== "undefined") module.exports = SearchLab;
