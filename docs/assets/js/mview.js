/* Method panels with real data (window.MD): reliability, PCA, encoder stages, refinement, anchors, ICP,
   candidate selection and synchronization spectrum. Replaces the illustrations drawn by method.js where data exist. */
(function () {
  "use strict";
  const M = window.MD;
  if (!M) return;
  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);
  const C = { ink: "#1d2330", ink2: "#4a5263", muted: "#6b7280", grid: "#e3e7ee", blueDark: "#1f3b73", blue: "#4c6b9f",
    blueLight: "#d0dbf0", green: "#68904c", greenLight: "#d4dfcc", greenDark: "#3f6b2a", maroon: "#8b1e3f" };
  const SUBJ = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"];
  function el(tag, attrs, parent, text) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  const T = (g, x, y, t, o) => el("text", Object.assign({ x, y, "font-size": 11, fill: C.ink2, "text-anchor": "middle" }, o || {}), g, t);
  function svgIn(host, w, h) { const s = el("svg", { viewBox: `0 0 ${w} ${h}`, role: "img" }, host); return s; }
  function toggle(host, items, initial, onPick) {
    const d = document.createElement("div");
    d.className = "toggle small";
    d.innerHTML = items.map(([v, l]) => `<button data-v="${v}" class="${v === initial ? "on" : ""}">${l}</button>`).join("");
    d.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      d.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); onPick(b.dataset.v);
    });
    host.appendChild(d);
    return d;
  }
  // simple line chart: series = [{xs, ys, color, label, width}]
  function lines(host, { w = 600, h = 220, xs, series, xlabel, ylabel, xlog = false, ymin = 0, ymax = 1, xticks, yticks, marks = [] }) {
    const s = svgIn(host, w, h), L = 50, R = 16, Tp = 12, B = 38, pw = w - L - R, ph = h - Tp - B;
    const xmin = Math.min(...xs), xmax = Math.max(...xs);
    const X = (v) => L + (xlog ? (Math.log(v) - Math.log(xmin)) / (Math.log(xmax) - Math.log(xmin)) : (v - xmin) / (xmax - xmin)) * pw;
    const Y = (v) => Tp + ph - (v - ymin) / (ymax - ymin) * ph;
    (yticks || []).forEach((v) => { el("line", { x1: L, x2: L + pw, y1: Y(v), y2: Y(v), stroke: C.grid }, s); T(s, L - 6, Y(v) + 4, v, { "text-anchor": "end", fill: C.muted }); });
    (xticks || []).forEach((v) => T(s, X(v), Tp + ph + 15, v, { fill: C.muted }));
    series.forEach((se) => {
      const d = se.ys.map((y, i) => `${i ? "L" : "M"}${X(se.xs ? se.xs[i] : xs[i]).toFixed(1)},${Y(y).toFixed(1)}`).join("");
      el("path", { d, fill: "none", stroke: se.color, "stroke-width": se.width || 1.6, "stroke-opacity": se.opacity || 1 }, s);
    });
    marks.forEach((m) => m(s, X, Y));
    T(s, L + pw / 2, h - 4, xlabel, { "font-size": 11.5 });
    T(s, 12, Tp + ph / 2, ylabel, { "font-size": 11.5, transform: `rotate(-90 12 ${Tp + ph / 2})` });
    el("line", { x1: L, x2: L, y1: Tp, y2: Tp + ph, stroke: "#9aa3b2" }, s);
    el("line", { x1: L, x2: L + pw, y1: Tp + ph, y2: Tp + ph, stroke: "#9aa3b2" }, s);
    return { s, X, Y };
  }
  // scale a 2-D point set so 97% of points fit in [-1, 1]
  function fit(points) {
    const r = points.map((p) => Math.hypot(p[0], p[1])).sort((a, b) => a - b);
    const k = 0.92 / r[Math.floor(0.97 * (r.length - 1))];
    return (p) => [p[0] * k, -p[1] * k];
  }

  // ------------------------------------------------------------------ A1 reliability
  (function reliability() {
    const host = $("fig-reliability");
    if (!host) return;
    host.innerHTML = `<div class="mw-head"><span class="mw-title">Reliability of every vertex (γ)</span></div>
      <img id="rel-map" class="mw-map" alt="reliability map"><img class="mw-cbar" src="assets/method/reliability/colorbar.png" alt="colour scale">
      <div class="mw-row3" id="rel-row"></div>`;
    const head = host.querySelector(".mw-head");
    toggle(head, SUBJ.map((s) => [s, s]), "S1", (s) => { $("rel-map").src = `assets/method/reliability/${s}.webp`; });
    $("rel-map").src = "assets/method/reliability/S1.webp";
    const row = $("rel-row");
    // two example vertices of S1: repeat 1 vs repeat 2
    M.rel.examples.forEach((ex, k) => {
      const d = document.createElement("div"); row.appendChild(d);
      const s = svgIn(d, 200, 200), lim = 3;
      const X = (v) => 20 + (Math.max(-lim, Math.min(lim, v)) + lim) / (2 * lim) * 165, Y = (v) => 180 - (Math.max(-lim, Math.min(lim, v)) + lim) / (2 * lim) * 165;
      el("rect", { x: 20, y: 15, width: 165, height: 165, fill: "#f6f8fb", stroke: C.grid }, s);
      ex.rep1.forEach((a, i) => el("circle", { cx: X(a), cy: Y(ex.rep2[i]), r: 1.8, fill: k ? "#9aa3b2" : C.blue, "fill-opacity": 0.65 }, s));
      T(s, 102, 11, `${k ? "Unreliable" : "Reliable"} vertex, γ = ${ex.gamma.toFixed(2)}`, { "font-weight": 600, fill: C.ink, "font-size": 11.5 });
      T(s, 102, 196, "repeat 1", { fill: C.muted, "font-size": 10 });
      T(s, 12, 98, "repeat 2", { fill: C.muted, "font-size": 10, transform: "rotate(-90 12 98)" });
    });
    // histogram of gamma, S1..S8
    const d = document.createElement("div"); row.appendChild(d);
    const H = M.rel.hist, edges = H.edges, mids = edges.slice(0, -1).map((e, i) => (e + edges[i + 1]) / 2);
    const maxc = Math.max(...Object.values(H.counts).flat());
    lines(d, { w: 240, h: 200, xs: mids, xlabel: "γ (reliability)", ylabel: "vertices", ymin: 0, ymax: maxc * 1.05,
      xticks: [0, 0.2, 0.4], yticks: [],
      series: SUBJ.map((s, i) => ({ ys: H.counts[s], color: i ? "#9aa3b2" : C.blue, width: i ? 1 : 2, opacity: i ? 0.6 : 1 })),
      marks: [(s, X, Y) => el("line", { x1: X(0), x2: X(0), y1: Y(0), y2: Y(maxc), stroke: C.maroon, "stroke-dasharray": "3 3" }, s)] });
  })();

  // ------------------------------------------------------------------ A2 PCA variance
  (function pca() {
    const host = $("fig-pca");
    if (!host) return;
    host.innerHTML = `<div class="mw-head"><span class="mw-title">Cumulative variance explained</span>
      <label class="mw-slider">components kept <b id="pca-d">768</b><input type="range" id="pca-r" min="0" max="${M.pca.idx.length - 1}" value="${M.pca.idx.indexOf(768)}"></label></div>
      <div id="pca-chart"></div><p class="mw-note" id="pca-note"></p>`;
    let mk = null;
    const { s, X, Y } = lines($("pca-chart"), { w: 600, h: 230, xs: M.pca.idx, xlog: true, xlabel: "number of components (log scale)", ylabel: "variance explained",
      ymin: 0, ymax: 1, xticks: [1, 10, 100, 768, 2000], yticks: [0, 0.25, 0.5, 0.75, 1],
      series: SUBJ.map((sb, i) => ({ ys: M.pca.cum[sb], color: i ? "#9aa3b2" : C.blue, width: i ? 1 : 2.2, opacity: i ? 0.7 : 1 })) });
    function upd() {
      const i = +$("pca-r").value, d = M.pca.idx[i], v = M.pca.cum.S1[i];
      $("pca-d").textContent = d;
      if (mk) mk.remove();
      mk = el("g", {}, s);
      el("line", { x1: X(d), x2: X(d), y1: Y(0), y2: Y(1), stroke: C.blueDark, "stroke-dasharray": "4 3" }, mk);
      el("circle", { cx: X(d), cy: Y(v), r: 4.5, fill: C.blueDark }, mk);
      $("pca-note").innerHTML = `Keeping ${d} of the weighted voxel space's directions retains ${(v * 100).toFixed(0)}% of S1's variance (grey: other subjects). The encoder uses 768.`;
    }
    $("pca-r").addEventListener("input", upd);
    upd();
  })();

  // ------------------------------------------------------------------ A3 encoder stages: where the 3 repeats land
  (function stages() {
    const host = $("fig-stages");
    if (!host || !M.stages) return;
    const ST = [["pca", "PCA"], ["linear", "MCCA (linear)"], ["refined", "+ refinement"]];
    host.innerHTML = `<div class="mw-head"><span class="mw-title">The 3 repeats of each test image (S1), stage by stage</span></div>
      <div class="mw-two"><svg id="stg-svg" viewBox="-1.08 -1.08 2.16 2.16"></svg>
      <div><p class="mw-note">Each colour is one image; its three dots are the three repeats, joined to their mean. Repeats that
      scatter after PCA collapse onto one point after MCCA and refinement.</p></div></div>`;
    const head = host.querySelector(".mw-head");
    const ids = Object.keys(M.stages.pca);
    const fits = {}; ST.forEach(([k]) => (fits[k] = fit(Object.values(M.stages[k]).flat())));
    const svg = $("stg-svg");
    el("circle", { cx: 0, cy: 0, r: 1.05, fill: C.greenLight, "fill-opacity": 0.6, stroke: C.green, "stroke-width": 0.01 }, svg);
    const bg = el("g", {}, svg), fg = el("g", {}, svg);
    // 12 highlighted images spread over the space
    const pick = ids.filter((_, i) => i % 43 === 7).slice(0, 12);
    const COLS = ["#5b8f3a", "#c08a1e", "#3d6ab3", "#7b5ea7", "#b5523b", "#2a9d8f", "#8b1e3f", "#6d6875", "#e76f51", "#264653", "#9c6644", "#577590"];
    let cur = "pca", anim = null;
    const pos = (stg, id) => M.stages[stg][id].map(fits[stg]);
    const bgDots = [], fgItems = [];
    ids.forEach((id) => { if (!pick.includes(id)) for (let r = 0; r < 3; r++) bgDots.push([id, r, el("circle", { r: 0.012, fill: "#9aa3b2", "fill-opacity": 0.35 }, bg)]); });
    pick.forEach((id, k) => {
      const ls = [0, 1, 2].map(() => el("line", { stroke: COLS[k], "stroke-width": 0.008, "stroke-opacity": 0.8 }, fg));
      const ds = [0, 1, 2].map(() => el("circle", { r: 0.028, fill: COLS[k], stroke: "#fff", "stroke-width": 0.006 }, fg));
      fgItems.push([id, ls, ds]);
    });
    function draw(a, b, t) {
      const lerp = (p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      bgDots.forEach(([id, r, c]) => { const p = lerp(pos(a, id)[r], pos(b, id)[r]); c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); });
      fgItems.forEach(([id, ls, ds]) => {
        const P = [0, 1, 2].map((r) => lerp(pos(a, id)[r], pos(b, id)[r])), m = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3];
        P.forEach((p, r) => { ds[r].setAttribute("cx", p[0]); ds[r].setAttribute("cy", p[1]); ls[r].setAttribute("x1", m[0]); ls[r].setAttribute("y1", m[1]); ls[r].setAttribute("x2", p[0]); ls[r].setAttribute("y2", p[1]); });
      });
    }
    draw("pca", "pca", 0);
    toggle(head, ST, "pca", (v) => {
      cancelAnimationFrame(anim);
      const from = cur, t0 = performance.now(); cur = v;
      const step = (now) => { const k = Math.min(1, (now - t0) / 900), e = k < 0.5 ? 4 * k ** 3 : 1 - Math.pow(-2 * k + 2, 3) / 2; draw(from, v, e); if (k < 1) anim = requestAnimationFrame(step); };
      anim = requestAnimationFrame(step);
    });
    // canonical correlations per MCCA component
    lines($("stg-canon-host") || $("stg-canon"), { w: 460, h: 200, xs: M.canon.S1.map((_, i) => i + 1), xlabel: "MCCA component", ylabel: "repeat-to-repeat r",
      ymin: 0, ymax: 1, xticks: [1, 32, 64, 96, 128], yticks: [0, 0.5, 1],
      series: SUBJ.map((sb, i) => ({ ys: M.canon[sb], color: i ? "#9aa3b2" : C.blue, width: i ? 1 : 2, opacity: i ? 0.6 : 1 })) });
  })();

  // ------------------------------------------------------------------ A4 refinement training curves
  (function refine() {
    const host = $("fig-refine");
    if (!host || !M.refine) return;
    host.innerHTML = `<div class="mw-head"><span class="mw-title">Training the refiner (S1)</span>
      <span class="mw-legend"><i style="background:${C.blueDark}"></i>InfoNCE <i style="background:${C.green}"></i>pull</span></div><div id="ref-chart"></div>`;
    const R = M.refine, all = R.L_NCE.concat(R.L_pull);
    lines($("ref-chart"), { w: 600, h: 180, xs: R.step, xlabel: "training step", ylabel: "loss",
      ymin: Math.floor(Math.min(...all) * 10) / 10, ymax: Math.ceil(Math.max(...all) * 10) / 10, xticks: [0, 500, 1000, 1500, 2000].filter((v) => v >= R.step[0] || v === 0).slice(1), yticks: [],
      series: [{ ys: R.L_NCE, color: C.blueDark, width: 2 }, { ys: R.L_pull, color: C.green, width: 2 }] });
  })();

  // ------------------------------------------------------------------ B1 anchors: matched centroids (S1 -> S2)
  (function anchors() {
    const host = $("fig-anchors");
    if (!host || !M.anchors || !M.anchors.view) return;
    host.innerHTML = `<div class="mw-head"><span class="mw-title">Matching clusters across two brains (S1 → S2)</span>
      <span class="hint-sm">hover a cluster to see its match</span></div>`;
    const head = host.querySelector(".mw-head");
    const A = M.anchors, V = A.view, k = A.perm.length, s = svgIn(host, 760, 470);
    const hue = (i) => `hsl(${Math.round(i * 360 / k)}, 58%, 46%)`;
    const inv = Array(k); A.perm.forEach((j, i) => (inv[j] = i));
    const sc2 = 112 / Math.max(...V.c2.flat().map(Math.abs)), sc1 = 112 / Math.max(...V.c1_own.flat().map(Math.abs));
    const L = [190, 150], Rr = [570, 150];
    const own1 = V.c1_own.map(([x, y]) => [L[0] + x * sc1, L[1] - y * sc1]);
    const rot1 = V.c1_rot.map(([x, y]) => [Rr[0] + x * sc2, Rr[1] - y * sc2]);
    const pos2 = V.c2.map(([x, y]) => [Rr[0] + x * sc2, Rr[1] - y * sc2]);
    const circL = el("circle", { cx: L[0], cy: L[1], r: 130, fill: C.greenLight, stroke: C.green, "stroke-width": 1.6 }, s);
    el("circle", { cx: Rr[0], cy: Rr[1], r: 130, fill: C.greenLight, stroke: C.green, "stroke-width": 1.6 }, s);
    const labL = T(s, L[0], 300, "subject S1, its own axes", { "font-size": 13, "font-weight": 600, fill: C.ink });
    T(s, Rr[0], 300, "subject S2", { "font-size": 13, "font-weight": 600, fill: C.ink });
    const links = el("g", {}, s);
    // S2 clusters: squares; S1 clusters: circles, same colour when matched
    const sq = pos2.map(([x, y], j) => el("rect", { x: x - 7, y: y - 7, width: 14, height: 14, rx: 2, fill: "#fff", stroke: hue(inv[j]), "stroke-width": 2.4, style: "cursor:pointer" }, s));
    const dots = own1.map(([x, y], i) => el("circle", { cx: x, cy: y, r: 7, fill: hue(i), stroke: "#fff", "stroke-width": 1.4, style: "cursor:pointer" }, s));
    // kernels below
    const cs = 7, rows = [];
    function kernel(x0, Mk, lab) {
      const all = Mk.flat(), lo = Math.min(...all), hi = Math.max(...all);
      Mk.forEach((row, i) => row.forEach((v, jj) => el("rect", { x: x0 + jj * cs, y: 330 + i * cs, width: cs + 0.1, height: cs + 0.1, fill: `rgba(31,59,115,${0.08 + 0.9 * (v - lo) / (hi - lo)})` }, s)));
      for (let i = 0; i < k; i++) el("rect", { x: x0 - 6, y: 330 + i * cs, width: 4, height: cs, fill: hue(i) }, s);
      rows.push(el("rect", { x: x0 - 1, y: 0, width: k * cs + 2, height: cs, fill: "none", stroke: C.maroon, "stroke-width": 1.6, visibility: "hidden" }, s));
      T(s, x0 + k * cs / 2, 322, lab, { "font-size": 11, fill: C.muted });
    }
    kernel(200, A.k1, "S1: similarity between its clusters");
    kernel(420, A.k2p, "S2, rows in matched order");
    T(s, 380, 404, "≈", { "font-size": 26, fill: C.ink });
    let t = 0, hov = null, anim = null;
    const cur = (i) => [own1[i][0] + (rot1[i][0] - own1[i][0]) * t, own1[i][1] + (rot1[i][1] - own1[i][1]) * t];
    function draw() {
      dots.forEach((d, i) => { const [x, y] = cur(i); d.setAttribute("cx", x); d.setAttribute("cy", y); d.setAttribute("r", hov === i ? 10 : 7); });
      sq.forEach((q, j) => { const big = hov !== null && A.perm[hov] === j; q.setAttribute("stroke-width", big ? 3.6 : 2.4); });
      circL.setAttribute("opacity", 1 - t);
      labL.setAttribute("opacity", 1 - t);
      links.innerHTML = "";
      rows.forEach((r) => r.setAttribute("visibility", hov === null ? "hidden" : "visible"));
      if (hov === null) return;
      const [x1, y1] = cur(hov), [x2, y2] = pos2[A.perm[hov]];
      el("path", { d: `M${x1},${y1} C${x1 + 90 * (1 - t)},${y1 - 50 * (1 - t)} ${x2 - 90 * (1 - t)},${y2 - 50 * (1 - t)} ${x2},${y2}`, fill: "none", stroke: hue(hov), "stroke-width": 2.4 }, links);
      rows.forEach((r) => r.setAttribute("y", 330 + hov * cs));
    }
    dots.forEach((d, i) => { d.addEventListener("mouseenter", () => { hov = i; draw(); }); d.addEventListener("mouseleave", () => { hov = null; draw(); }); });
    sq.forEach((q, j) => { q.addEventListener("mouseenter", () => { hov = inv[j]; draw(); }); q.addEventListener("mouseleave", () => { hov = null; draw(); }); });
    toggle(head, [["own", "Separate spaces"], ["rot", "S1 rotated onto S2"]], "own", (v) => {
      cancelAnimationFrame(anim);
      const from = t, to = v === "rot" ? 1 : 0, t0 = performance.now();
      const step = (now) => { const q = Math.min(1, (now - t0) / 1100), e = q < 0.5 ? 4 * q ** 3 : 1 - Math.pow(-2 * q + 2, 3) / 2; t = from + (to - from) * e; draw(); if (q < 1) anim = requestAnimationFrame(step); };
      anim = requestAnimationFrame(step);
    });
    draw();
    const note = document.createElement("p");
    note.className = "mw-note";
    note.innerHTML = "Circles: the 20 cluster centres of S1; squares: those of S2; same colour = matched by π, found only by comparing the two similarity matrices. " +
      "Press “S1 rotated onto S2”: the rotation fitted on these 20 pairs brings each S1 cluster onto its S2 match.";
    host.appendChild(note);
  })();

  // ------------------------------------------------------------------ B2 ICP iterations (S1 -> S2)
  (function icp() {
    const host = $("fig-icp");
    if (!host || !M.icp) return;
    const I = M.icp, n = I.iters.length;
    host.innerHTML = `<div class="mw-head"><span class="mw-title">S1 → S2, by iteration</span>
      <label class="mw-slider">iteration <b id="icp-it">0</b><input type="range" id="icp-r" min="-1" max="${n - 1}" value="-1"></label>
      <button class="btn small ghost" id="icp-play">▶ Play</button></div>
      <svg id="icp-svg" class="icp-big" viewBox="-1.08 -1.08 2.16 2.16"></svg>
      <p class="mw-note"><span class="sw" style="background:#9aa3b2"></span>S2 (target) <span class="sw" style="background:${C.blue}"></span>S1 (source);
      lines join each image's two points. The first frame is S1 before any rotation.</p>`;
    const svg = $("icp-svg"), X = (p) => [p[0] * 0.95, -p[1] * 0.95];
    el("circle", { cx: 0, cy: 0, r: 1.05, fill: C.greenLight, "fill-opacity": 0.5, stroke: C.green, "stroke-width": 0.01 }, svg);
    const sub = I.target.map((_, i) => i).filter((i) => i % 3 === 0);
    const links = sub.map(() => el("line", { stroke: C.ink, "stroke-opacity": 0.12, "stroke-width": 0.005 }, svg));
    sub.forEach((i) => { const [x, y] = X(I.target[i]); el("circle", { cx: x, cy: y, r: 0.016, fill: "#9aa3b2" }, svg); });
    const src = sub.map(() => el("circle", { r: 0.016, fill: C.blue }, svg));
    const frame = (f) => (f < 0 ? I.unaligned : I.byIter[f]);
    let curF = -1, anim = null;
    function show(fa, fb, t) {
      const A = frame(fa), B = frame(fb);
      sub.forEach((i, k) => {
        const p = [A[i][0] + (B[i][0] - A[i][0]) * t, A[i][1] + (B[i][1] - A[i][1]) * t], [x, y] = X(p), [tx, ty] = X(I.target[i]);
        src[k].setAttribute("cx", x); src[k].setAttribute("cy", y);
        links[k].setAttribute("x1", x); links[k].setAttribute("y1", y); links[k].setAttribute("x2", tx); links[k].setAttribute("y2", ty);
      });
    }
    const C2 = M.icpCurve;
    const ch = lines($("icp-curve-host") || $("icp-curve"), { w: 460, h: 210, xs: C2.iter.map((v) => Math.max(v, 1)), xlog: true, xlabel: "iteration (log)", ylabel: "objective (mean cosine)",
      ymin: Math.floor(Math.min(...C2.obj) * 20) / 20, ymax: Math.ceil(Math.max(...C2.obj) * 20) / 20, xticks: [1, 10, 100, 1000], yticks: [],
      series: [{ ys: C2.obj, color: C.blueDark, width: 2 }] });
    const dot = el("circle", { r: 4.5, fill: C.maroon }, ch.s);
    function setF(f, animate) {
      $("icp-r").value = f;
      $("icp-it").textContent = f < 0 ? "before" : I.iters[f];
      const it = f < 0 ? 1 : Math.max(1, I.iters[f]);
      let j = 0; C2.iter.forEach((v, q) => { if (v <= it) j = q; });
      dot.setAttribute("cx", ch.X(Math.max(C2.iter[j], 1))); dot.setAttribute("cy", ch.Y(C2.obj[j]));
      cancelAnimationFrame(anim);
      if (!animate) { show(f, f, 0); curF = f; return; }
      const from = curF, t0 = performance.now(); curF = f;
      const step = (now) => { const k = Math.min(1, (now - t0) / 450); show(from, f, k); if (k < 1) anim = requestAnimationFrame(step); };
      anim = requestAnimationFrame(step);
    }
    $("icp-r").addEventListener("input", () => setF(+$("icp-r").value, true));
    let timer = null;
    $("icp-play").addEventListener("click", () => {
      clearInterval(timer); let f = -1; setF(f, false);
      timer = setInterval(() => { f++; if (f >= n) { clearInterval(timer); return; } setF(f, true); }, 520);
    });
    setF(-1, false);
  })();

  // ------------------------------------------------------------------ B3 candidates: cycle consistency picks good seeds
  (function candidates() {
    const host = $("fig-candidates");
    if (!host || !M.candidates) return;
    host.innerHTML = `<div class="mw-head"><span class="mw-title">Every candidate rotation (5 seeds × 56 pairs)</span></div><div id="cand-chart"></div>
      <p class="mw-note">Each dot is one candidate. Its cycle-consistency score is computed from the rotations alone; the
      retrieval accuracy on the test images is shown only to check the choice. Filled dots are the selected candidates.</p>`;
    const rows = M.candidates, xs = rows.map((r) => r[3]), ys = rows.map((r) => r[5]);
    const xmin = Math.min(...xs), xmax = Math.max(...xs);
    const ch = lines($("cand-chart"), { w: 600, h: 230, xs: [xmin, xmax], xlabel: "cycle consistency (no labels used)", ylabel: "test R@1 (check only)",
      ymin: 0, ymax: 1, xticks: [], yticks: [0, 0.5, 1], series: [] });
    rows.forEach((r) => el("circle", { cx: ch.X(r[3]), cy: ch.Y(r[5]), r: r[4] ? 4 : 3, fill: r[4] ? C.green : "#fff", stroke: r[4] ? "#fff" : "#9aa3b2", "stroke-width": 1 }, ch.s));
  })();

  // ------------------------------------------------------------------ C1 spectrum of the block matrix
  (function eigs() {
    const host = $("fig-eigs");
    if (!host || !M.eigs) return;
    host.innerHTML = `<div class="mw-head"><span class="mw-title">Eigenvalues of the block matrix B</span></div><div id="eig-chart"></div>
      <p class="mw-note">Without noise, B would have exactly 128 eigenvalues equal to 8 (all subjects agree) and the rest 0
      (dashed). With real, noisy pairwise rotations the spectrum decays smoothly: the leading directions are shared by all
      subjects, weaker ones less so. Synchronization keeps the top 128, the directions most consistent across subjects.</p>`;
    const e = M.eigs.unsup, xs = e.map((_, i) => i + 1);
    lines($("eig-chart"), { w: 600, h: 200, xs, xlabel: "eigenvalue index", ylabel: "eigenvalue", ymin: 0, ymax: 8.5,
      xticks: [1, 64, 128, 192, 256], yticks: [0, 2, 4, 6, 8], series: [{ ys: e, color: C.blueDark, width: 2 }],
      marks: [(s, X, Y) => {
        el("path", { d: `M${X(1)},${Y(8)} L${X(128.5)},${Y(8)} L${X(128.5)},${Y(0)} L${X(256)},${Y(0)}`, fill: "none", stroke: "#9aa3b2", "stroke-dasharray": "5 4", "stroke-width": 1.4 }, s);
        T(s, X(128.5) + 6, Y(7.6), "d = 128 (ideal, no noise)", { "text-anchor": "start", fill: C.muted }); }] });
  })();
})();
