/* Figures built from the second batch of real data (window.P2): shared-space axes, within-subject repeats,
   RSA matrices, data quality, cross-subject examples and brain-to-brain reconstruction maps. */
(function () {
  "use strict";
  const P = window.P2, H = window.HIW_DATA, D = window.PAPER_DATA;
  if (!P) return;
  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);
  const C = { ink: "#1d2330", ink2: "#4a5263", muted: "#6b7280", grid: "#e3e7ee", blueDark: "#1f3b73", blue: "#4c6b9f",
    green: "#68904c", greenLight: "#d4dfcc", greenDark: "#3f6b2a", maroon: "#8b1e3f" };
  const thumb = (id) => `assets/hiw/thumbs/${id}.jpg`;
  const EX = H ? H.examples : [];
  const caption = (id) => (EX.find((e) => e.nsdId === id) || {}).caption || "";
  function el(tag, attrs, parent, text) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  const tip = $("tooltip");
  function showTip(e, html) {
    tip.innerHTML = html; tip.style.opacity = 1;
    tip.style.left = Math.min(e.clientX + 14, innerWidth - 140) + "px";
    tip.style.top = Math.min(e.clientY + 14, innerHeight - 150) + "px";
  }
  const hideTip = () => (tip.style.opacity = 0);
  function chips(host, items, onPick, initial) {
    host.innerHTML = "";
    items.forEach(([value, html]) => {
      const b = document.createElement("button");
      b.className = "chip" + (value === initial ? " on" : "");
      b.innerHTML = html;
      b.addEventListener("click", () => { host.querySelectorAll(".chip").forEach((x) => x.classList.toggle("on", x === b)); onPick(value); });
      host.appendChild(b);
    });
  }
  // shared-space coordinates rescaled like the How-it-works widget (one scale for all subjects)
  const SCALE = (() => {
    if (!H) return 1;
    const r = Object.values(H.shared).flat().map((p) => Math.hypot(p[0], p[1])).sort((a, b) => a - b);
    return 0.9 / r[Math.floor(0.97 * (r.length - 1))];
  })();
  const sc = (p) => [p[0] * SCALE, -p[1] * SCALE];

  // ------------------------------------------------------------------ 1. axes of the shared space
  (function axes() {
    const host = $("axes-widget");
    if (!host) return;
    host.innerHTML = `
      <div class="axes-basis"><span class="hint-sm">Global basis</span>
        <select id="axes-basis" aria-label="Global basis"></select>
        <span class="hint-sm" id="axes-basis-note"></span></div>
      <div class="axes-chips" id="axes-chips"></div>
      <div class="axes-main">
        <div class="axes-maps">
          <div class="axes-group"><span class="tag-sm">Group (8 subjects)</span><img id="axes-group" alt="group cortical map"></div>
          <div class="axes-subjects" id="axes-subjects"></div>
          <img class="axes-cbar" src="assets/p2/axes/colorbar.png" alt="colour scale">
        </div>
        <div class="axes-images">
          <span class="tag-sm pos">Highest scores</span><div class="axes-strip" id="axes-top"></div>
          <span class="tag-sm neg">Lowest scores</span><div class="axes-strip" id="axes-bottom"></div>
          <p class="axes-parcels" id="axes-parcels"></p>
        </div>
      </div>`;
    // global bases: varimax from batch 2, the others from batch 4 (same space, same template)
    const BASES = { varimax: { axes: P.axes, dir: "assets/p2/axes" } };
    if (window.P4) ["pca", "hybrid", "ordered"].forEach((b) => { if (P4[b]) BASES[b] = { axes: P4[b], dir: `assets/p4/axes_${b}` }; });
    if (window.P5) ["ica_skew", "idio"].forEach((b) => { if (P5[b]) BASES[b] = { axes: P5[b], dir: `assets/p5/axes_${b}` }; });
    if (window.P7 && P7.spectral) BASES.spectral = { axes: P7.spectral, dir: "assets/p7/axes_spectral" };
    const NOTE = {
      spectral: "the shared space's own coordinates, no extra rotation: an arbitrary orientation, so most axes are mixed",
      pca: "axes ordered by variance: broad contrasts, often two categories at once",
      varimax: "each image loads on few axes: sparse, category-like axes",
      hybrid: "varimax + the same cortical map in every subject (nearly the same axes as varimax)",
      ordered: "axes ordered by how similar their cortical map is across subjects",
      ica_skew: "one-sided axes: a few images drive each axis strongly (detectors)",
      idio: "directions where each subject's map departs reliably from the group: compare the subject maps",
    };
    let basis = "varimax", cur = 1;
    const axList = () => BASES[basis].axes;
    // the "Different global bases" block above shares this selection
    const BINFO = {
      spectral: { name: "Default (no rotation)", angle: 0,
        tex: String.raw`R^*=I`,
        desc: "No criterion: the first 16 coordinates of the shared space exactly as the spectral synchronisation returns them. They span nearly the same subspace as the top 16 PCA axes (42.3% vs 44.0% of the variance), but each axis has an arbitrary orientation, so axes are bipolar and the later ones mix several categories." },
      ordered: { name: "Cross-subject consistency (CCA)", angle: 10,
        tex: String.raw`R^*=\arg\max_R\sum_k w_k\,c_k(R)`,
        desc: String.raw`\(c_k\) is the mean correlation between the cortical maps of axis \(k\) in every pair of subjects; decreasing weights \(w_k\) put the most consistent axes first.` },
      pca: { name: "PCA", angle: 32,
        tex: String.raw`\bar Z^\top\bar Z=V\Lambda V^\top,\qquad R^*=V\ \ (\lambda_1\ge\lambda_2\ge\dots)`,
        desc: "Axes ordered by the variance of the image scores: broad contrasts first." },
      varimax: { name: "Varimax", angle: 55,
        tex: String.raw`R^*=\arg\max_R\sum_k\operatorname{Var}_i\big(s_{ik}^2\big),\quad S=\bar Z R`,
        desc: "Each image scores high on few axes, so axes become sparse and category-like (on whitened scores this is the same as kurtosis-maximising ICA)." },
      hybrid: { name: "Hybrid", angle: 62,
        tex: String.raw`R^*=\arg\max_R\ \mathrm{varimax}(\bar Z R)+\lambda\sum_k c_k(R)`,
        desc: String.raw`Varimax plus the requirement that each axis has the same cortical map in every subject (\(c_k\) as above, \(\lambda = 1\)).` },
      ica_skew: { name: "One-sided ICA", angle: 18,
        tex: String.raw`R^*=\arg\max_R\sum_k\big|\,\mathbb{E}_i\big[(s_i^\top r_k)^3\big]\big|`,
        desc: "Maximises the skewness of each axis: a long positive tail, so each axis behaves like a detector that a few images switch on strongly." },
      idio: { name: "Individual differences", angle: 78,
        tex: String.raw`Q\,r_k=\mu_k\,W\,r_k`,
        desc: String.raw`\(Q\) is the covariance, across two halves of the images, of each subject's deviation from the group map; \(W\) the total map covariance. Axes come first where subjects differ reliably: here the subject maps, not the group map, are the point.` },
    };
    const sel = $("bases-sel"), asel = $("axes-basis");
    const opts = ["spectral", "ordered", "pca", "varimax", "hybrid", "ica_skew", "idio"].filter((b) => BASES[b]).map((b) => `<option value="${b}">${BINFO[b].name}</option>`).join("");
    [sel, asel].forEach((x) => { if (!x) return; x.innerHTML = opts; x.addEventListener("change", () => { if (BASES[x.value]) setBasis(x.value); }); });
    function renderEq(b) {
      const host = $("bases-eq"); if (!host) return;
      const desc = $("bases-desc");
      if (desc) desc.textContent = BINFO[b].desc;
      if (window.katex) {
        katex.render(BINFO[b].tex, host, { displayMode: true, throwOnError: false });
        if (desc && window.renderMathInElement) {
          renderMathInElement(desc, { delimiters: [{ left: "\\(", right: "\\)", display: false }] });
        }
      } else {
        host.textContent = "";
        window.addEventListener("load", () => renderEq(basis), { once: true });
      }
      if (window.__drawBases) window.__drawBases(BINFO[b].angle);
    }
    function setBasis(b) {
      basis = b;
      if (sel) sel.value = b;
      renderEq(b);
      asel.value = b;
      $("axes-basis-note").textContent = NOTE[b];
      cur = b === "varimax" ? 1 : 0;
      chips($("axes-chips"), axList().map((a) => [a.axis, `<b>${a.axis + 1}</b> · ${a.label}`]), show, cur);
      host.querySelector(".axes-cbar").src = `${BASES[b].dir}/colorbar.png`;
      show(cur);
    }
    const subj = $("axes-subjects");
    for (let s = 1; s <= 8; s++) subj.insertAdjacentHTML("beforeend", `<figure><img id="axes-S${s}" alt="S${s}"><figcaption>S${s}</figcaption></figure>`);
    function strip(hostId, ids) {
      $(hostId).innerHTML = ids.slice(0, 8).map((id) => `<img loading="lazy" src="${thumb(id)}" alt="" data-id="${id}">`).join("");
    }
    function show(k) {
      cur = k;
      const a = axList().find((x) => x.axis === k), dir = BASES[basis].dir;
      $("axes-group").src = `${dir}/axis${k}_group.webp`;
      for (let s = 1; s <= 8; s++) $(`axes-S${s}`).src = `${dir}/axis${k}_S${s}.webp`;
      strip("axes-top", a.top); strip("axes-bottom", a.bottom);
      const nice = a.parcels.map((p) => p.replace(/^([LR])_/, "$1 ")).join(", ");
      $("axes-parcels").innerHTML = `<strong>Strongest regions</strong> (HCP-MMP1 <a class="cite" href="#ref-18">[18]</a>): ${nice}`;
    }
    setBasis(BASES.ordered ? "ordered" : "varimax");
  })();

  // ------------------------------------------------------------------ 1b. diagram: subjects -> common space -> global rotation
  (function basesDiagram() {
    const host = $("fig-bases");
    if (!host) return;
    host.innerHTML = "";
    const s = el("svg", { viewBox: "0 0 560 250", role: "img" }, host);
    const m = el("marker", { id: "bh", viewBox: "-1 -1 12 12", refX: 9.5, refY: 5, markerWidth: 9, markerHeight: 9, markerUnits: "userSpaceOnUse", orient: "auto" }, el("defs", {}, s));
    el("path", { d: "M2,0.5 L9.5,5 L2,9.5", fill: "none", stroke: "#333", "stroke-width": 1.5, "stroke-linecap": "round" }, m);
    let seed = 4; const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const cloud = Array.from({ length: 14 }, () => [(rng() - 0.5) * 1.6, (rng() - 0.5) * 0.9]);
    const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
    // eight subject spaces, each in its own orientation
    for (let k = 0; k < 8; k++) {
      const cx = 36 + (k % 2) * 62, cy = 30 + Math.floor(k / 2) * 58, a = k * 0.8;
      el("circle", { cx, cy, r: 24, fill: C.greenLight, stroke: C.green, "stroke-width": 1.1 }, s);
      cloud.forEach((p) => { const q = rot(p, a); el("circle", { cx: cx + q[0] * 14, cy: cy + q[1] * 14, r: 1.6, fill: C.blue }, s); });
      el("text", { x: cx, y: cy + 36, "text-anchor": "middle", "font-size": 9, fill: C.muted }, s, `S${k + 1}`);
      el("path", { d: `M${cx + 26},${cy} C190,${cy} 190,125 214,125`, fill: "none", stroke: "#9aa3b2", "stroke-width": 1 }, s);
    }
    el("text", { x: 196, y: 112, "text-anchor": "middle", "font-size": 12, "font-style": "italic", fill: C.ink, "font-family": "Noto Serif, Georgia, serif" }, s, "Rₛ");
    // common space with its arbitrary axes
    const Z = [280, 125];
    el("circle", { cx: Z[0], cy: Z[1], r: 60, fill: C.greenLight, stroke: C.green, "stroke-width": 1.6 }, s);
    cloud.forEach((p) => el("circle", { cx: Z[0] + p[0] * 34, cy: Z[1] + p[1] * 34, r: 2.4, fill: C.blue }, s));
    [[0, "#9aa3b2"], [90, "#9aa3b2"]].forEach(([d]) => { const a = d * Math.PI / 180; el("line", { x1: Z[0], y1: Z[1], x2: Z[0] + 50 * Math.cos(a), y2: Z[1] - 50 * Math.sin(a), stroke: "#9aa3b2", "stroke-width": 1.4, "marker-end": "url(#bh)" }, s); });
    el("text", { x: Z[0], y: 205, "text-anchor": "middle", "font-size": 11, fill: C.ink2 }, s, "common space 𝒵");
    el("text", { x: Z[0], y: 219, "text-anchor": "middle", "font-size": 10, fill: C.muted }, s, "aligned, arbitrary axes");
    el("path", { d: "M346,125 L398,125", fill: "none", stroke: "#333", "stroke-width": 1.5, "marker-end": "url(#bh)" }, s);
    el("text", { x: 372, y: 115, "text-anchor": "middle", "font-size": 13, "font-style": "italic", fill: C.ink, "font-family": "Noto Serif, Georgia, serif" }, s, "R*");
    // same cloud, chosen axes (angle depends on the basis)
    const B = [470, 125];
    el("circle", { cx: B[0], cy: B[1], r: 60, fill: C.greenLight, stroke: C.green, "stroke-width": 1.6 }, s);
    cloud.forEach((p) => el("circle", { cx: B[0] + p[0] * 34, cy: B[1] + p[1] * 34, r: 2.4, fill: C.blue }, s));
    const axG = el("g", {}, s);
    el("text", { x: B[0], y: 205, "text-anchor": "middle", "font-size": 11, fill: C.ink2 }, s, "same space, chosen axes");
    const lab = el("text", { x: B[0], y: 219, "text-anchor": "middle", "font-size": 10, fill: C.blueDark, "font-weight": 600 }, s, "");
    const COLS = ["#c08a1e", "#3d6ab3", "#5b8f3a"];
    window.__drawBases = (deg, name) => {
      axG.innerHTML = "";
      [0, 90, 180 + 45].forEach((off, i) => {
        if (i === 2) return;
        const a = (deg + off) * Math.PI / 180;
        el("line", { x1: B[0], y1: B[1], x2: B[0] + 52 * Math.cos(a), y2: B[1] - 52 * Math.sin(a), stroke: COLS[i], "stroke-width": 2.4, "marker-end": "url(#bh)" }, axG);
      });
      const cur = document.getElementById("bases-sel");
      lab.textContent = cur && cur.selectedOptions[0] ? cur.selectedOptions[0].textContent : "";
    };
    const cur = document.getElementById("bases-sel");
    if (cur) cur.dispatchEvent(new Event("change"));
  })();

  // ------------------------------------------------------------------ 2. within-subject repeats
  (function within() {
    const host = $("within-widget");
    if (!host || !H) return;
    const st = { s: "S1", id: EX[0].nsdId };
    host.innerHTML = `
      <div class="wi-controls"><div class="wi-thumbs" id="wi-thumbs"></div>
        <div class="toggle" id="wi-subj"><button data-v="S1" class="on">S1</button><button data-v="S2">S2</button></div></div>
      <div class="wi-flow">
        <div class="wi-img"><img id="wi-image" alt=""></div>
        <svg class="wi-fan" viewBox="0 0 40 300" preserveAspectRatio="none" aria-hidden="true">
          <path d="M2,150 C22,150 18,50 38,50"/><path d="M2,150 L38,150"/><path d="M2,150 C22,150 18,250 38,250"/></svg>
        <div class="wi-maps" id="wi-maps"></div>
        <svg class="wi-fan" viewBox="0 0 40 300" preserveAspectRatio="none" aria-hidden="true">
          <path d="M2,50 C22,50 18,150 38,150"/><path d="M2,150 L38,150"/><path d="M2,250 C22,250 18,150 38,150"/></svg>
        <div class="wi-space"><span class="tag-sm">Shared space 𝒵</span><svg id="wi-cloud" viewBox="-1.12 -1.12 2.24 2.24"></svg></div>
      </div>
      <img class="wi-cbar" src="assets/p2/within/colorbar.png" alt="colour scale: z-scored single-trial response">`;
    chips($("wi-thumbs"), EX.map((e) => [e.nsdId, `<img loading="lazy" src="assets/hiw/img_${e.nsdId}.jpg" alt="">`]), (v) => { st.id = v; draw(); }, st.id);
    $("wi-subj").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      $("wi-subj").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      st.s = b.dataset.v; draw();
    });
    const REP = ["#1f3b73", "#4c6b9f", "#8fa7cf"];
    function draw() {
      $("wi-image").src = `assets/hiw/img_${st.id}.jpg`;
      const info = P.within[`${st.s}_${st.id}`] || [];
      $("wi-maps").innerHTML = info.map((r, k) => `<figure><img loading="lazy" src="assets/p2/within/${st.s}_${st.id}_rep${r.rep}.webp" alt="single-trial map, repeat ${r.rep}">
        <figcaption><span class="dot" style="background:${REP[k]}"></span><b>rep ${r.rep}</b> · session ${r.session}, trial ${r.trial_in_session}</figcaption></figure>`).join("");
      const svg = $("wi-cloud"); svg.innerHTML = "";
      H.shared[st.s].forEach((p) => { const [x, y] = sc(p); el("circle", { cx: x, cy: y, r: 0.018, fill: "#9aa3b2", "fill-opacity": 0.45 }, svg); });
      const reps = P.reps[st.s][String(st.id)] || [];
      const pts = reps.map(sc), m = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
      el("circle", { cx: m[0], cy: m[1], r: 0.16, fill: "none", stroke: C.green, "stroke-width": 0.015, "stroke-dasharray": "0.04 0.03" }, svg);
      pts.forEach(([x, y], k) => el("circle", { cx: x, cy: y, r: 0.075, fill: REP[k], stroke: "#fff", "stroke-width": 0.015 }, svg));
    }
    draw();
  })();

  // ------------------------------------------------------------------ 3. RSA with the real matrices (S1)
  (function rsaReal() {
    const host = $("fig-rsa");
    if (!host || !P.rsa) return;
    const svg = host.querySelector("svg");
    if (!svg) return;
    // replace the two illustrative RDMs (drawn by extra.js at x 330, y 15 / 145) with the real 40 x 40 matrices
    [...svg.querySelectorAll("rect")].filter((r) => +r.getAttribute("x") >= 320 && +r.getAttribute("x") < 430).forEach((r) => r.remove());
    const cats = [...new Set(P.rsa.category)];
    const CAT = ["#5b8f3a", "#c08a1e", "#3d6ab3", "#7b5ea7"];
    const all = P.rsa.rep1.flat().concat(P.rsa.rep2.flat()).filter((v) => v > 0).sort((a, b) => a - b);
    const lo = all[Math.floor(all.length * 0.02)], hi = all[Math.floor(all.length * 0.98)];
    [[P.rsa.rep1, 15], [P.rsa.rep2, 145]].forEach(([M, y0]) => {
      const cs = 2.25, x0 = 330;
      M.forEach((row, i) => row.forEach((v, j) => {
        const t = i === j ? 0 : Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
        el("rect", { x: x0 + j * cs, y: y0 + i * cs, width: cs + 0.05, height: cs + 0.05, fill: `rgba(31,59,115,${0.06 + 0.9 * t})` }, svg);
      }));
      P.rsa.category.forEach((c, i) => {
        const col = CAT[cats.indexOf(c)];
        el("rect", { x: x0 - 6, y: y0 + i * cs, width: 4, height: cs + 0.05, fill: col }, svg);
        el("rect", { x: x0 + i * cs, y: y0 - 6, width: cs + 0.05, height: 4, fill: col }, svg);
      });
    });
    const leg = document.createElement("p");
    leg.className = "fig-note";
    leg.innerHTML = "Real RDMs of S1 for 40 test images (" + cats.map((c, k) => `<span style="color:${CAT[k]};font-weight:600">${c}</span>`).join(", ") + "): the block structure is the same in both repeats.";
    host.appendChild(leg);
  })();

  // ------------------------------------------------------------------ 4. data quality vs retrieval
  (function quality() {
    const host = $("quality-chart");
    if (!host || !D) return;
    host.innerHTML = "";
    const s = el("svg", { viewBox: "0 0 600 300", role: "img" }, host);
    const X0 = 70, Y0 = 250, W = 470, Hh = 210;
    const xs = P.quality.map((q) => q.ncsnr_nsdgeneral), lo = 0.24, hi = 0.45;
    const x = (v) => X0 + (v - lo) / (hi - lo) * W, y = (v) => Y0 - (v - 0.55) / 0.47 * Hh;
    [0.6, 0.7, 0.8, 0.9, 1.0].forEach((v) => {
      el("line", { x1: X0, x2: X0 + W, y1: y(v), y2: y(v), stroke: C.grid }, s);
      el("text", { x: X0 - 8, y: y(v) + 4, "text-anchor": "end", "font-size": 11, fill: C.muted }, s, v.toFixed(1));
    });
    [0.25, 0.3, 0.35, 0.4, 0.45].forEach((v) => el("text", { x: x(v), y: Y0 + 18, "text-anchor": "middle", "font-size": 11, fill: C.muted }, s, v.toFixed(2)));
    P.quality.forEach((q, k) => {
      const r1 = D.within.R1[k], full = q.sessions === 40;
      const c = el("circle", { cx: x(q.ncsnr_nsdgeneral), cy: y(r1), r: 7, fill: full ? C.blue : "#fff", stroke: C.blue, "stroke-width": 2 }, s);
      const left = q.subject === 1;   // S1 and S2 nearly overlap: label S1 on the left
      el("text", { x: x(q.ncsnr_nsdgeneral) + (left ? -11 : 11), y: y(r1) + 4, "font-size": 12, fill: C.ink, "text-anchor": left ? "end" : "start" }, s, `S${q.subject}`);
      c.addEventListener("mousemove", (e) => showTip(e, `<b>S${q.subject}</b><br>noise-ceiling SNR ${q.ncsnr_nsdgeneral.toFixed(2)}<br>${q.sessions} sessions · R@1 ${r1.toFixed(2)}`));
      c.addEventListener("mouseleave", hideTip);
    });
    el("text", { x: X0 + W / 2, y: Y0 + 40, "text-anchor": "middle", "font-size": 12, fill: C.ink2 }, s, "signal-to-noise ratio (NSD ncsnr, visual cortex)");
    el("text", { x: 18, y: Y0 - Hh / 2, "text-anchor": "middle", "font-size": 12, fill: C.ink2, transform: `rotate(-90 18 ${Y0 - Hh / 2})` }, s, "within-subject R@1");
    el("circle", { cx: X0 + 8, cy: 20, r: 6, fill: C.blue }, s);
    el("text", { x: X0 + 20, y: 24, "font-size": 11.5, fill: C.ink2 }, s, "40 sessions");
    el("circle", { cx: X0 + 112, cy: 20, r: 6, fill: "#fff", stroke: C.blue, "stroke-width": 2 }, s);
    el("text", { x: X0 + 124, y: 24, "font-size": 11.5, fill: C.ink2 }, s, "30–32 sessions");
  })();

  // ------------------------------------------------------------------ 5. cross-subject examples
  (function cross() {
    const host = $("cross-widget");
    if (!host || !H) return;
    host.innerHTML = `<div class="cx-head"><div class="cx-legend" id="cx-legend"></div>
      <div class="toggle" id="cx-mode"><button data-v="before">Own spaces</button><button data-v="after" class="on">Shared space</button></div></div>
      <svg id="cx-svg" viewBox="-1.12 -1.12 2.24 2.24"></svg>`;
    const COL = ["#5b8f3a", "#c08a1e", "#3d6ab3", "#7b5ea7"];
    const ids = [...new Set(P.cross.map((r) => r.id))];
    $("cx-legend").innerHTML = ids.map((id, k) => `<span><img loading="lazy" src="assets/hiw/img_${id}.jpg" alt="" style="border-color:${COL[k]}"></span>`).join("");
    const svg = $("cx-svg");
    el("circle", { cx: 0, cy: 0, r: 1.08, fill: C.greenLight, "fill-opacity": 0.55, stroke: C.green, "stroke-width": 0.012 }, svg);
    H.shared.S1.forEach((p) => { const [x, y] = sc(p); el("circle", { cx: x, cy: y, r: 0.012, fill: "#9aa3b2", "fill-opacity": 0.35 }, svg); });
    const lay = el("g", {}, svg);
    // the before/after coordinates come from different PCAs: rescale each stage to fill the panel
    const scale = {};
    ["before", "after"].forEach((stg) => {
      const r = Math.max(...P.cross.filter((q) => q.stage === stg).map((q) => Math.hypot(q.x, q.y)));
      scale[stg] = 0.95 / r;
    });
    const dots = P.cross.filter((q) => q.stage === "after").map((q) => {
      const c = el("circle", { r: 0.045, fill: COL[ids.indexOf(q.id)], stroke: "#fff", "stroke-width": 0.012 }, lay);
      const t = el("text", { "font-size": 0.065, fill: C.ink2, "text-anchor": "middle", "pointer-events": "none" }, lay, `S${q.s}`);
      c.addEventListener("mousemove", (e) => showTip(e, `<img loading="lazy" src="${thumb(q.id)}" alt="">S${q.s}`));
      c.addEventListener("mouseleave", hideTip);
      return { q, c, t };
    });
    let mode = "after", anim = null;
    const pos = (q, stg) => { const r = P.cross.find((z) => z.s === q.s && z.id === q.id && z.stage === stg); return [r.x * scale[stg], -r.y * scale[stg]]; };
    function place(k) {
      dots.forEach(({ q, c, t }) => {
        const a = pos(q, "before"), b = pos(q, "after"), x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k;
        c.setAttribute("cx", x); c.setAttribute("cy", y); t.setAttribute("x", x); t.setAttribute("y", y - 0.06);
        t.setAttribute("opacity", k > 0.5 ? 0 : 1);
      });
    }
    place(1);
    $("cx-mode").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b || b.dataset.v === mode) return;
      $("cx-mode").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      mode = b.dataset.v; cancelAnimationFrame(anim);
      const from = mode === "after" ? 0 : 1, to = 1 - from, t0 = performance.now();
      const step = (now) => { const k = Math.min(1, (now - t0) / 1000), e2 = k < 0.5 ? 4 * k ** 3 : 1 - Math.pow(-2 * k + 2, 3) / 2; place(from + (to - from) * e2); if (k < 1) anim = requestAnimationFrame(step); };
      anim = requestAnimationFrame(step);
    });
  })();

  // ------------------------------------------------------------------ 6. brain-to-brain reconstruction card
  (function recon() {
    const host = $("recon-widget"), Q = window.P3;
    if (!host || !Q) return;
    const st = { id: Q.examples[0], src: 2, tgt: 1, mode: "measured" };
    const R6 = window.P6 ? window.P6.r : null;
    const btns = (arr, cur) => arr.map((v) => `<button data-v="${v}" class="${v === cur ? "on" : ""}">S${v}</button>`).join("");
    host.innerHTML = `
      <div class="rc-target"><span class="hint-sm">Target</span>
        <select id="rc-mode" aria-label="Reconstruction target">
          <option value="measured">Measured activity</option>
          ${R6 ? '<option value="explainable">Explainable activity (noise-ceiling normalised)</option>' : ""}
        </select><span class="hint-sm" id="rc-mode-note"></span></div>
      <div class="rc-head"><div class="rc-thumbs" id="rc-thumbs"></div>
        <div class="rc-sel"><span class="hint-sm">from</span><div class="toggle small" id="rc-src">${btns(Q.sources, st.src)}</div>
          <span class="hint-sm">to</span><div class="toggle small" id="rc-tgt">${btns(Q.targets, st.tgt)}</div></div></div>
      <div class="rc-flow">
        <div class="rc-node img"><img id="rc-img" alt=""><span>image</span></div>
        <div class="rc-arrow">→</div>
        <div class="rc-node map"><img id="rc-source" alt="measured map of the source subject"><span id="rc-source-lab"></span></div>
        <div class="rc-arrow">→</div>
        <div class="rc-node"><svg class="rc-trap" viewBox="0 0 48 62"><polygon points="2,2 46,13 46,49 2,60"/><text x="23" y="36" text-anchor="middle"><tspan font-style="italic">f</tspan><tspan id="rc-f" font-size="9" dy="4"></tspan></text></svg><span>encoder</span></div>
        <div class="rc-arrow">→</div>
        <div class="rc-node"><div class="rc-z">𝒵</div><span>shared space</span></div>
        <div class="rc-arrow">→</div>
        <div class="rc-node"><svg class="rc-trap" viewBox="0 0 48 62"><polygon points="2,13 46,2 46,60 2,49"/><text x="25" y="36" text-anchor="middle"><tspan font-style="italic">D</tspan><tspan id="rc-d" font-size="9" dy="4"></tspan></text></svg><span id="rc-d-lab"></span></div>
        <div class="rc-arrow">→</div>
        <div class="rc-node map"><img id="rc-pred" alt="predicted map"><span id="rc-pred-lab"></span></div>
        <div class="rc-arrow both">⇄<small id="rc-r-lab">Pearson r</small><b id="rc-r">…</b></div>
        <div class="rc-node map"><img id="rc-meas" alt="measured map of the target subject"><span id="rc-meas-lab"></span></div>
      </div>
      <img class="rc-cbar" src="assets/p3/recon/colorbar.png" alt="colour scale">
      <p class="hint-sm rc-foot">r is computed between the predicted and measured maps within visual cortex (nsdgeneral) for this image.
        Choosing the same subject as source and target gives the within-subject prediction.</p>
      <p class="rc-sub" id="rc-sub"></p>
      <div class="rc-grid" id="rc-rmaps"></div>
      <div class="rc-cbars"><img class="rc-cbar" id="rc-rcbar" alt="colour scale"><img class="rc-cbar" id="rc-nccbar" src="assets/p6/colorbar_nc.png" alt="colour scale of the noise ceiling"></div>`;
    $("rc-mode").addEventListener("change", () => { st.mode = $("rc-mode").value; draw(); });
    chips($("rc-thumbs"), Q.examples.map((id) => [id, `<img loading="lazy" src="assets/hiw/img_${id}.jpg" alt="">`]), (v) => { st.id = v; draw(); }, st.id);
    [["rc-src", "src"], ["rc-tgt", "tgt"]].forEach(([id, key]) => $(id).addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      $(id).querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      st[key] = +b.dataset.v; draw();
    }));
    function draw() {
      const { id, src, tgt } = st;
      $("rc-img").src = `assets/hiw/img_${id}.jpg`;
      $("rc-source").src = `assets/p3/recon/measured_S${src}_${id}.webp`;
      $("rc-source-lab").textContent = `measured S${src}`;
      $("rc-f").textContent = `S${src}`; $("rc-d").textContent = `S${tgt}`;
      $("rc-d-lab").textContent = `decoder of S${tgt}`;
      $("rc-pred").src = `assets/p3/recon/pred_S${src}_to_S${tgt}_${id}.webp`;
      $("rc-pred-lab").textContent = src === tgt ? `predicted S${tgt} (own)` : `predicted S${tgt}`;
      $("rc-meas").src = `assets/p3/recon/measured_S${tgt}_${id}.webp`;
      $("rc-meas-lab").textContent = `measured S${tgt}`;
      const ex = st.mode === "explainable";
      const key = `${src}_${tgt}_${id}`;
      let r = Q.r[key];
      if (ex && R6 && R6[key]) r = R6[key][1];
      $("rc-r-lab").textContent = ex ? "r / ceiling" : "Pearson r";
      $("rc-r").textContent = r === undefined ? "–" : (ex && r >= 1 ? "≥ 1.00" : r.toFixed(2));
      $("rc-mode-note").textContent = ex ? "r divided by the noise ceiling: 1 = all the reproducible signal" : "";
      // per-vertex maps follow the chosen target subject
      const d = "assets/p6";
      $("rc-sub").textContent = ex
        ? `Share of the explainable signal recovered at each vertex, target S${tgt} (r / √noise ceiling, 515 test images; grey: unreliable vertices)`
        : `How well each vertex is predicted, target S${tgt} (Pearson r over the 515 test images)`;
      const maps = ex
        ? [[`${d}/rnorm_within_S${tgt}.webp`, `S${tgt}'s decoder, S${tgt}'s embeddings`], [`${d}/rnorm_cross_S${tgt}.webp`, `S${tgt}'s decoder, other subjects' embeddings (mean of 7)`], [`${d}/nc_S${tgt}.webp`, `noise ceiling of S${tgt}`]]
        : [[`${d}/r_within_S${tgt}.webp`, `S${tgt}'s decoder, S${tgt}'s embeddings`], [`${d}/r_cross_S${tgt}.webp`, `S${tgt}'s decoder, other subjects' embeddings (mean of 7)`]];
      $("rc-rmaps").className = "rc-grid " + (ex ? "three" : "two");
      $("rc-rmaps").innerHTML = maps.map(([src2, cap]) => `<figure><img loading="lazy" src="${src2}" alt=""><figcaption>${cap}</figcaption></figure>`).join("");
      $("rc-rcbar").src = ex ? `${d}/colorbar_rnorm.png` : `${d}/colorbar_r.png`;
      $("rc-nccbar").style.display = ex ? "" : "none";
    }
    draw();
  })();

  // ------------------------------------------------------------------ 7. stable part + residual = trial (decomposition)
  (function decomp() {
    const host = $("decomp-widget");
    if (!host || !H) return;
    const st = { s: "S1", id: EX[0].nsdId };
    host.innerHTML = `
      <div class="wi-controls"><div class="wi-thumbs" id="dc-thumbs"></div>
        <div class="toggle" id="dc-subj"><button data-v="S1" class="on">S1</button><button data-v="S2">S2</button></div></div>
      <div class="dc-flow">
        <div class="wi-img"><img id="dc-image" alt=""></div>
        <svg class="wi-fan" viewBox="0 0 40 300" preserveAspectRatio="none" aria-hidden="true">
          <path d="M2,150 C22,150 18,50 38,50"/><path d="M2,150 L38,150"/><path d="M2,150 C22,150 18,250 38,250"/></svg>
        <div class="dc-rows" id="dc-rows"></div>
        <svg class="wi-fan" viewBox="0 0 40 300" preserveAspectRatio="none" aria-hidden="true">
          <path d="M2,50 C22,50 18,150 38,150"/><path d="M2,150 L38,150"/><path d="M2,250 C22,250 18,150 38,150"/></svg>
        <div class="dc-f"><svg viewBox="0 0 52 72"><polygon points="2,2 50,15 50,57 2,70"/><text x="24" y="42" text-anchor="middle">f</text></svg></div>
        <div class="rc-arrow">→</div>
        <div class="dc-z"><svg id="dc-cloud" viewBox="-1.12 -1.12 2.24 2.24"></svg><span>three trials, one point</span></div>
      </div>
      <div class="dc-legend"><span><b>stable part</b>: projection onto the 128 embedding dimensions</span>
        <span><b>residual</b>: everything the encoder ignores</span><span><b>trial</b>: the measured single-trial map</span></div>`;
    chips($("dc-thumbs"), EX.map((e) => [e.nsdId, `<img loading="lazy" src="assets/hiw/img_${e.nsdId}.jpg" alt="">`]), (v) => { st.id = v; draw(); }, st.id);
    $("dc-subj").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      $("dc-subj").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      st.s = b.dataset.v; draw();
    });
    const REP = ["#1f3b73", "#4c6b9f", "#8fa7cf"];
    function draw() {
      $("dc-image").src = `assets/hiw/img_${st.id}.jpg`;
      const info = P.within[`${st.s}_${st.id}`] || [];
      $("dc-rows").innerHTML = info.map((r, k) => `
        <div class="dc-row"><span class="dc-rep"><span class="dot" style="background:${REP[k]}"></span>rep ${r.rep}</span>
          <figure><img loading="lazy" src="assets/p3/decomp/${st.s}_${st.id}_rep${r.rep}_stable.webp" alt="stable part"><figcaption>stable</figcaption></figure><b class="op">+</b>
          <figure><img loading="lazy" src="assets/p3/decomp/${st.s}_${st.id}_rep${r.rep}_residual.webp" alt="residual"><figcaption>residual</figcaption></figure><b class="op">=</b>
          <figure><img loading="lazy" src="assets/p2/within/${st.s}_${st.id}_rep${r.rep}.webp" alt=""><figcaption>trial · session ${r.session}</figcaption></figure></div>`).join("");
      const svg = $("dc-cloud"); svg.innerHTML = "";
      H.shared[st.s].forEach((p) => { const [x, y] = sc(p); el("circle", { cx: x, cy: y, r: 0.02, fill: "#9aa3b2", "fill-opacity": 0.45 }, svg); });
      (P.reps[st.s][String(st.id)] || []).map(sc).forEach(([x, y], k) => el("circle", { cx: x, cy: y, r: 0.08, fill: REP[k], stroke: "#fff", "stroke-width": 0.015 }, svg));
    }
    draw();
  })();
})();
