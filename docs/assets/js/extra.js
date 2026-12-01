/* Diagrams and charts for "Exploring the shared space" and the extra Results subsections (paper numbers only). */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const C = {
    ink: "#1d2330", ink2: "#4a5263", muted: "#6b7280", grid: "#e3e7ee",
    blueDark: "#1f3b73", blue: "#4c6b9f", blueLight: "#d0dbf0",
    green: "#68904c", greenLight: "#d4dfcc", greenDark: "#3f6b2a", maroon: "#8b1e3f",
  };
  const CAT = ["#5b8f3a", "#c08a1e", "#3d6ab3", "#7b5ea7"];
  function el(tag, attrs, parent, text) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function svg(id, w, h) {
    const host = document.getElementById(id);
    if (!host) return null;
    host.innerHTML = "";
    const s = el("svg", { viewBox: `0 0 ${w} ${h}`, role: "img" }, host);
    const m = el("marker", { id: `mh-${id}`, viewBox: "-1 -1 12 12", refX: 9.5, refY: 5, markerWidth: 9, markerHeight: 9, markerUnits: "userSpaceOnUse", orient: "auto" }, el("defs", {}, s));
    el("path", { d: "M2,0.5 L9.5,5 L2,9.5", fill: "none", stroke: "#333", "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, m);
    s.head = `url(#mh-${id})`;
    return s;
  }
  const text = (g, x, y, t, o) => el("text", Object.assign({ x, y, "font-size": 13, fill: C.ink2, "text-anchor": "middle" }, o || {}), g, t);
  const arrow = (s, d) => el("path", { d, stroke: "#333", "stroke-width": 1.5, fill: "none", "marker-end": s.head }, s);
  function math(g, x, y, parts, o) {   // parts: [[text, "it"|"sub"|"sup"|""]]
    const t = text(g, x, y, "", Object.assign({ "font-family": "Noto Serif, Georgia, serif", "font-size": 14, fill: C.ink }, o || {}));
    let shift = 0;
    parts.forEach(([str, kind]) => {
      const dy = kind === "sub" ? 4 : kind === "sup" ? -6 : 0;
      el("tspan", { "font-style": kind === "it" ? "italic" : "normal", "font-size": kind === "sub" || kind === "sup" ? "0.7em" : "1em", dy: dy - shift }, t, str);
      shift = dy;
    });
    return t;
  }
  let seed = 3;
  const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const gauss = () => { let u = 0, v = 0; while (!u) u = rng(); while (!v) v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  // ------------------------------------------------------------------ what the encoder keeps
  (function invariance() {
    const s = svg("fig-invariance", 640, 270);
    if (!s) return;
    // stimulus part (same in every repeat) + trial-specific part (different each time)
    const mu = Array.from({ length: 12 }, () => gauss());
    const ys = [55, 135, 215];
    text(s, 60, 18, "repeat", { "font-size": 11, fill: C.muted });
    text(s, 205, 18, "response = image part + trial part", { "font-size": 11, fill: C.muted });
    ys.forEach((y, r) => {
      text(s, 60, y + 4, `rep ${r + 1}`, { fill: C.ink, "font-weight": 600 });
      const eps = mu.map(() => gauss() * 0.9);
      mu.forEach((m, k) => {
        const x = 100 + k * 18, hM = Math.max(-26, Math.min(26, m * 10)), hE = Math.max(-26, Math.min(26, eps[k] * 10));
        el("rect", { x, y: y - Math.max(hM, 0), width: 7, height: Math.max(Math.abs(hM), 1), fill: C.blue }, s);
        el("rect", { x: x + 7, y: y - Math.max(hE, 0), width: 7, height: Math.max(Math.abs(hE), 1), fill: "#c3c8d2" }, s);
      });
      el("line", { x1: 96, x2: 320, y1: y, y2: y, stroke: "#d5dbe5" }, s);
      arrow(s, `M330,${y} C380,${y} 390,135 432,135`);
    });
    el("polygon", { points: "440,105 492,92 492,178 440,165", fill: C.blueLight, stroke: C.blue, "stroke-width": 1.6, "stroke-linejoin": "round" }, s);
    math(s, 467, 140, [["f", "it"]], { "font-size": 17 });
    arrow(s, "M500,135 L540,135");
    el("circle", { cx: 585, cy: 135, r: 38, fill: C.greenLight, stroke: C.green, "stroke-width": 1.6 }, s);
    [[-6, -4], [5, 3], [-1, 7]].forEach(([dx, dy]) => el("circle", { cx: 585 + dx, cy: 135 + dy, r: 4.5, fill: C.blueDark, stroke: "#fff", "stroke-width": 1.2 }, s));
    text(s, 585, 190, "repeats land together", { "font-size": 11 });
    // legend
    el("rect", { x: 110, y: 250, width: 10, height: 10, fill: C.blue }, s);
    text(s, 126, 259, "stable, image-driven (kept)", { "text-anchor": "start", "font-size": 11.5 });
    el("rect", { x: 300, y: 250, width: 10, height: 10, fill: "#c3c8d2" }, s);
    text(s, 316, 259, "changes every viewing (removed)", { "text-anchor": "start", "font-size": 11.5 });
  })();

  // ------------------------------------------------------------------ RSA diagram
  (function rsa() {
    const s = svg("fig-rsa", 660, 270);
    if (!s) return;
    const n = 10, cat = [0, 0, 0, 1, 1, 1, 2, 2, 3, 3];
    function rdm(x0, y0, noise) {
      const cs = 9;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        let d = i === j ? 0 : cat[i] === cat[j] ? 0.25 : 0.85;
        if (i !== j) d = Math.max(0, Math.min(1, d + noise * gauss()));
        el("rect", { x: x0 + j * cs, y: y0 + i * cs, width: cs - 0.6, height: cs - 0.6, fill: `rgba(31,59,115,${0.08 + 0.85 * d})` }, s);
      }
      cat.forEach((c, i) => {
        el("rect", { x: x0 - 6, y: y0 + i * cs + 1, width: 4, height: cs - 2.5, fill: CAT[c] }, s);
        el("rect", { x: x0 + i * cs + 1, y: y0 - 6, width: cs - 2.5, height: 4, fill: CAT[c] }, s);
      });
    }
    [[60, "repeat 1"], [190, "repeat 2"]].forEach(([y, lab], r) => {
      // stack of image cards
      for (let k = 2; k >= 0; k--) el("rect", { x: 22 + k * 5, y: y - 26 + k * 5, width: 44, height: 44, rx: 3, fill: "#fff", stroke: "#666", "stroke-width": 0.9 }, s);
      el("rect", { x: 22, y: y - 26, width: 44, height: 44, rx: 3, fill: CAT[r ? 2 : 0], "fill-opacity": 0.35, stroke: "#555", "stroke-width": 0.9 }, s);
      text(s, 50, y + 38, lab, { "font-size": 11, fill: C.muted });
      arrow(s, `M82,${y} L118,${y}`);
      el("polygon", { points: `124,${y - 18} 158,${y - 28} 158,${y + 28} 124,${y + 18}`, fill: C.blueLight, stroke: C.blue, "stroke-width": 1.4, "stroke-linejoin": "round" }, s);
      math(s, 142, y + 5, [["f", "it"]], { "font-size": 15 });
      arrow(s, `M164,${y} L198,${y}`);
      el("circle", { cx: 236, cy: y, r: 32, fill: C.greenLight, stroke: C.green, "stroke-width": 1.4 }, s);
      for (let k = 0; k < n; k++) {
        const a = cat[k] * 1.6 + 0.3 * gauss(), rr = 14 + 6 * rng();
        el("circle", { cx: 236 + rr * Math.cos(a), cy: y + rr * Math.sin(a), r: 3, fill: CAT[cat[k]] }, s);
      }
      arrow(s, `M274,${y} L318,${y}`);
      text(s, 296, y - 8, "pairwise", { "font-size": 10, fill: C.muted });
      text(s, 296, y + 16, "distances", { "font-size": 10, fill: C.muted });
      rdm(330, y - 45, r ? 0.12 : 0.08);
      text(s, 375, y + 60, `RDM, ${lab}`, { "font-size": 11, fill: C.muted });
    });
    arrow(s, "M428,60 C480,60 490,120 528,124");
    arrow(s, "M428,190 C480,190 490,132 528,128");
    el("rect", { x: 534, y: 100, width: 104, height: 52, rx: 8, fill: "#eef2f9", stroke: C.blueDark, "stroke-width": 1.4 }, s);
    text(s, 586, 122, "correlate", { "font-size": 12, fill: C.blueDark, "font-weight": 600 });
    text(s, 586, 140, "→ RSA", { "font-size": 12, fill: C.blueDark });
  })();

  // ------------------------------------------------------------------ model -> brain (paper table)
  (function modelBrain() {
    const D = window.PAPER_DATA;
    const s = svg("model-brain-chart", 640, 330);
    if (!s || !D || !D.modelBrain) return;
    const L = 150, T = 30, W = 440, rowH = 62, x = (v) => L + v * W;
    [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
      el("line", { x1: x(v), x2: x(v), y1: T - 6, y2: T + rowH * 4, stroke: C.grid }, s);
      text(s, x(v), T + rowH * 4 + 16, v, { "font-size": 11, fill: C.muted });
    });
    D.modelBrain.forEach((m, k) => {
      const y = T + k * rowH;
      text(s, L - 10, y + rowH / 2 + 4, m.model, { "text-anchor": "end", "font-size": 12.5, fill: C.ink });
      [["ridge", C.blue, 8], ["semi", "#a9b4c6", 30]].forEach(([key, col, dy]) => {
        const v = m[key].R1;
        el("rect", { x: L, y: y + dy, width: v * W, height: 18, rx: 3, fill: col }, s);
        text(s, x(v) + 6, y + dy + 13, v.toFixed(2), { "text-anchor": "start", "font-size": 11.5, fill: C.ink2 });
      });
    });
    // brain-to-brain reference
    el("line", { x1: x(0.82), x2: x(0.82), y1: T - 10, y2: T + rowH * 4, stroke: C.green, "stroke-width": 2, "stroke-dasharray": "6 4" }, s);
    text(s, x(0.82), T - 14, "brain → brain, shared space 0.82", { "font-size": 11.5, fill: C.greenDark, "font-weight": 600 });
    el("rect", { x: L, y: T + rowH * 4 + 30, width: 12, height: 10, fill: C.blue }, s);
    text(s, L + 18, T + rowH * 4 + 39, "ridge regression", { "text-anchor": "start", "font-size": 11.5 });
    el("rect", { x: L + 140, y: T + rowH * 4 + 30, width: 12, height: 10, fill: "#a9b4c6" }, s);
    text(s, L + 158, T + rowH * 4 + 39, "semi-orthogonal (rotation only)", { "text-anchor": "start", "font-size": 11.5 });
    text(s, L + W - 10, T + rowH * 4 + 39, "R@1 ↑", { "text-anchor": "end", "font-size": 11.5, fill: C.muted });
  })();

  // ------------------------------------------------------------------ evaluation: image retrieval
  (function retrieval() {
    const s = svg("fig-retrieval", 680, 300);
    if (!s) return;
    const img = (href, x, y, w, stroke, sw) => {
      el("image", { href, x, y, width: w, height: w, preserveAspectRatio: "xMidYMid slice" }, s);
      el("rect", { x, y, width: w, height: w, fill: "none", stroke: stroke || "#555", "stroke-width": sw || 1 }, s);
    };
    // query
    img("assets/img/examples/ex-014.jpg", 16, 40, 70, "#1d2330", 2.5);
    text(s, 51, 128, "query", { "font-size": 12, fill: C.ink, "font-weight": 600 });
    arrow(s, "M92,75 L130,75");
    el("polygon", { points: "136,55 168,47 168,103 136,95", fill: C.blueLight, stroke: C.blue, "stroke-width": 1.4, "stroke-linejoin": "round" }, s);
    math(s, 152, 80, [["f", "it"]], { "font-size": 15 });
    arrow(s, "M174,75 L212,98");
    // candidates
    for (let k = 2; k >= 0; k--) el("rect", { x: 16 + k * 5, y: 190 + k * 5, width: 60, height: 60, rx: 3, fill: "#fff", stroke: "#666", "stroke-width": 0.9 }, s);
    img("assets/img/examples/ex-016.jpg", 16, 190, 60);
    text(s, 51, 270, "515 candidates", { "font-size": 12, fill: C.ink, "font-weight": 600 });
    arrow(s, "M92,220 L130,220");
    el("polygon", { points: "136,200 168,192 168,248 136,240", fill: C.blueLight, stroke: C.blue, "stroke-width": 1.4, "stroke-linejoin": "round" }, s);
    math(s, 152, 225, [["f", "it"]], { "font-size": 15 });
    arrow(s, "M174,220 L212,180");
    // embedding space
    el("circle", { cx: 280, cy: 140, r: 72, fill: C.greenLight, stroke: C.green, "stroke-width": 1.6 }, s);
    seed = 9;
    const pts = Array.from({ length: 26 }, () => [280 + gauss() * 26, 140 + gauss() * 26]);
    const q = [292, 128];
    pts.forEach(([x, y]) => el("circle", { cx: x, cy: y, r: 3.2, fill: C.blue, "fill-opacity": 0.6 }, s));
    el("circle", { cx: q[0] + 9, cy: q[1] + 5, r: 4.5, fill: "#2e9e3e", stroke: "#fff", "stroke-width": 1 }, s);
    el("path", { d: `M${q[0]},${q[1] - 6} l1.8,4.2 4.6,.4 -3.5,3 1.1,4.5 -4,-2.4 -4,2.4 1.1,-4.5 -3.5,-3 4.6,-.4z`, fill: C.ink, stroke: "#fff", "stroke-width": 0.8 }, s);
    el("circle", { cx: q[0], cy: q[1], r: 30, fill: "none", stroke: C.ink, "stroke-dasharray": "3 3", "stroke-width": 1 }, s);
    text(s, 280, 228, "embedding space", { "font-size": 11.5, fill: C.muted });
    arrow(s, "M358,140 L400,140");
    text(s, 379, 128, "rank by", { "font-size": 10.5, fill: C.muted });
    text(s, 379, 158, "cosine", { "font-size": 10.5, fill: C.muted });
    // ranked list
    const ranked = ["ex-015", "ex-017", "ex-018", "ex-019", "ex-020"];
    ranked.forEach((id, k) => {
      const y = 22 + k * 52;
      text(s, 420, y + 28, String(k + 1), { "font-size": 13, fill: C.ink, "font-weight": 600 });
      img(`assets/img/examples/${id}.jpg`, 434, y, 46, k === 0 ? "#2e9e3e" : "#666", k === 0 ? 3 : 1);
      el("rect", { x: 490, y: y + 16, width: Math.max(12, 80 - k * 15), height: 14, rx: 3, fill: k === 0 ? "#2e9e3e" : C.blue, "fill-opacity": k === 0 ? 0.9 : 0.5 }, s);
    });
    text(s, 455, 290, "⋮  515", { "font-size": 12, fill: C.muted });
    text(s, 580, 46, "correct image", { "text-anchor": "start", "font-size": 11.5, fill: "#2e9e3e", "font-weight": 600 });
    text(s, 580, 60, "rank 1", { "text-anchor": "start", "font-size": 11.5, fill: "#2e9e3e" });
  })();

  // ------------------------------------------------------------------ brains vs models: what is compared
  (function modelBrainDiagram() {
    const s = svg("fig-model-brain", 900, 230);
    if (!s) return;
    const box = (x, y, w, h, fill, stroke) => el("rect", { x, y, width: w, height: h, rx: 8, fill, stroke, "stroke-width": 1.4 }, s);
    el("image", { href: "assets/hiw/img_7944.jpg", x: 14, y: 75, width: 80, height: 80, preserveAspectRatio: "xMidYMid slice" }, s);
    el("rect", { x: 14, y: 75, width: 80, height: 80, fill: "none", stroke: "#333", "stroke-width": 1 }, s);
    text(s, 54, 172, "image", { "font-size": 12, fill: C.ink });
    // model lane
    arrow(s, "M100,100 C120,60 130,50 150,50");
    box(156, 22, 120, 56, "#f3f4f6", "#7d8796");
    for (let L = 0; L < 5; L++) for (let n = 0; n < 4; n++) el("circle", { cx: 172 + L * 22, cy: 32 + n * 12, r: 3.2, fill: "#fff", stroke: "#7d8796", "stroke-width": 1 }, s);
    text(s, 216, 94, "AI model", { "font-size": 11, fill: C.muted });
    text(s, 216, 107, "(DINOv2, CLIP, ...)", { "font-size": 10, fill: C.muted });
    arrow(s, "M282,50 L318,50");
    box(324, 30, 74, 40, "#fff", "#7d8796");
    text(s, 361, 55, "features", { "font-size": 11.5, fill: C.ink });
    arrow(s, "M404,50 L440,50");
    box(446, 20, 150, 60, "#eef2f9", C.blueDark);
    text(s, 521, 44, "linear map", { "font-size": 12.5, fill: C.blueDark, "font-weight": 600 });
    text(s, 521, 62, "ridge or rotation", { "font-size": 11, fill: C.blueDark });
    arrow(s, "M602,50 C650,50 660,96 700,104");
    text(s, 640, 40, "predicted", { "font-size": 11, fill: C.muted });
    // brain lane
    arrow(s, "M100,130 C120,175 130,180 150,180");
    el("image", { href: "assets/hiw/flatmaps/S1_7944.webp", x: 150, y: 152, width: 110, height: 50, preserveAspectRatio: "xMidYMid meet" }, s);
    text(s, 205, 216, "measured brain response", { "font-size": 10, fill: C.muted });
    arrow(s, "M264,180 L300,180");
    el("polygon", { points: "306,162 340,152 340,208 306,198", fill: C.blueLight, stroke: C.blue, "stroke-width": 1.4, "stroke-linejoin": "round" }, s);
    math(s, 324, 185, [["f", "it"], ["s", "sub"]], { "font-size": 15 });
    arrow(s, "M346,180 C520,180 640,150 700,128");
    text(s, 520, 196, "measured", { "font-size": 11, fill: C.muted });
    // subject space
    el("circle", { cx: 760, cy: 115, r: 62, fill: C.greenLight, stroke: C.green, "stroke-width": 1.6 }, s);
    el("circle", { cx: 748, cy: 106, r: 6, fill: "#7d8796", stroke: "#fff", "stroke-width": 1.2 }, s);
    el("circle", { cx: 768, cy: 124, r: 6, fill: C.blueDark, stroke: "#fff", "stroke-width": 1.2 }, s);
    el("line", { x1: 748, y1: 106, x2: 768, y2: 124, stroke: C.ink, "stroke-dasharray": "3 2" }, s);
    text(s, 760, 196, "subject's space", { "font-size": 11.5, fill: C.ink });
    text(s, 760, 212, "retrieval among 515", { "font-size": 11, fill: C.muted });
  })();

  // ------------------------------------------------------------------ exploring: from the aligned space to cortical modes
  (function dims() {
    const s = svg("fig-dims", 900, 260);
    if (!s) return;
    const im = (href, x, y, w, h, o) => el("image", Object.assign({ href, x, y, width: w, height: h, preserveAspectRatio: "xMidYMid meet" }, o || {}), s);
    // stacked images
    ["img_11333", "img_7944", "img_37224"].forEach((f, k) => {
      const x = 18 + (2 - k) * 7, y = 70 + (2 - k) * 7;
      im(`assets/hiw/${f}.jpg`, x, y, 70, 70);
      el("rect", { x, y, width: 70, height: 70, fill: "none", stroke: "#555", "stroke-width": 0.8 }, s);
    });
    text(s, 60, 172, "images", { "font-size": 11.5 });
    arrow(s, "M108,108 L138,108");
    // stacked cortical maps
    ["S1_11333_rep1", "S1_7944_rep1", "S1_37224_rep1"].forEach((f, k) => {
      const x = 144 + (2 - k) * 8, y = 76 + (2 - k) * 9;
      el("rect", { x, y, width: 124, height: 58, rx: 4, fill: "#fff", stroke: "#c9ced8" }, s);
      im(`assets/p2/within/${f}.webp`, x + 2, y + 2, 120, 54);
    });
    text(s, 216, 172, "responses (any subject)", { "font-size": 11.5 });
    arrow(s, "M290,108 L318,108");
    el("polygon", { points: "324,86 358,76 358,140 324,130", fill: C.blueLight, stroke: C.blue, "stroke-width": 1.4, "stroke-linejoin": "round" }, s);
    math(s, 341, 113, [["f", "it"], ["s", "sub"]], { "font-size": 15 });
    arrow(s, "M364,108 L396,108");
    // aligned space with a basis and a global rotation
    const cx = 460, cy = 108;
    el("circle", { cx, cy, r: 56, fill: C.greenLight, stroke: C.green, "stroke-width": 1.6 }, s);
    const ax = [[-20, "#5b8f3a"], [55, "#c08a1e"], [130, "#3d6ab3"]];
    ax.forEach(([a, col]) => {
      const r = a * Math.PI / 180;
      el("line", { x1: cx, y1: cy, x2: cx + 46 * Math.cos(r), y2: cy - 46 * Math.sin(r), stroke: col, "stroke-width": 2.4, "stroke-linecap": "round" }, s);
    });
    el("path", { d: `M${cx + 34},${cy + 40} A52,52 0 0 0 ${cx + 52},${cy + 4}`, fill: "none", stroke: C.ink, "stroke-width": 1.3, "marker-end": s.head }, s);
    text(s, cx, 186, "aligned space 𝒵 + a basis", { "font-size": 11.5 });
    text(s, cx, 200, "(global rotation: PCA, varimax, hybrid)", { "font-size": 10.5, fill: C.muted });
    // back-projection of each axis to a cortical mode
    const outs = [[1, "#c08a1e", "food"], [10, "#5b8f3a", "close-up faces"], [13, "#3d6ab3", "landscapes"]];
    outs.forEach(([k, col, lab], i) => {
      const y = 18 + i * 80;
      el("path", { d: `M${cx + 58},${cy} C600,${cy} 600,${y + 30} 650,${y + 30}`, fill: "none", stroke: col, "stroke-width": 1.6, "marker-end": s.head }, s);
      im(`assets/p2/axes/axis${k}_group.webp`, 660, y, 150, 62);
      el("rect", { x: 658, y: y - 2, width: 154, height: 66, rx: 4, fill: "none", stroke: col, "stroke-width": 1.4 }, s);
      text(s, 822, y + 34, lab, { "text-anchor": "start", "font-size": 11.5, fill: C.ink });
    });
    text(s, 600, 255, "back-projection of each axis (Haufe): its cortical mode", { "font-size": 11, fill: C.muted });
  })();
})();
