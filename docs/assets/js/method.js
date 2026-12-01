/* Method section: expandable stage panels, explanatory diagrams and charts that use the paper's numbers. */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const C = {
    ink: "#1d2330", ink2: "#4a5263", muted: "#6b7280", grid: "#e3e7ee", line: "#c3cde0",
    blueDark: "#1f3b73", blue: "#4c6b9f", blueLight: "#d0dbf0",
    green: "#68904c", greenLight: "#d4dfcc", greenDark: "#3f6b2a", maroon: "#8b1e3f", orange: "#c08a1e",
  };
  const CAT = ["#5b8f3a", "#c08a1e", "#3d6ab3", "#7b5ea7", "#b5523b"];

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
    const defs = el("defs", {}, s);
    ["ink", "green", "maroon", "blue"].forEach((k) => {
      const m = el("marker", { id: `mh-${id}-${k}`, viewBox: "-1 -1 12 12", refX: 9.5, refY: 5, markerWidth: 9, markerHeight: 9, markerUnits: "userSpaceOnUse", orient: "auto" }, defs);
      el("path", { d: "M2,0.5 L9.5,5 L2,9.5", fill: "none", stroke: k === "ink" ? "#333" : C[k], "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, m);
    });
    s.head = (k) => `url(#mh-${id}-${k || "ink"})`;
    return s;
  }
  function text(g, x, y, t, o) {
    const a = Object.assign({ x, y, "font-size": 13, fill: C.ink2, "text-anchor": "middle" }, o || {});
    return el("text", a, g, t);
  }
  // italic symbol with a subscript, e.g. sym(g, x, y, "R", "s→t")
  function sym(g, x, y, base, sub, o) {
    const t = text(g, x, y, "", Object.assign({ "font-family": "Noto Serif, Georgia, serif", "font-size": 15, fill: C.ink }, o || {}));
    el("tspan", { "font-style": "italic" }, t, base);
    if (sub) el("tspan", { "font-size": "0.68em", dy: 4 }, t, sub);
    return t;
  }
  let seed = 11;
  const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const gauss = () => { let u = 0, v = 0; while (!u) u = rng(); while (!v) v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  // ------------------------------------------------------------------ expandable stage cards
  const cards = document.querySelectorAll(".stage-card");
  cards.forEach((card) => card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); card.click(); }
  }));
  cards.forEach((card) => card.addEventListener("click", () => {
    const id = card.dataset.panel, open = card.getAttribute("aria-expanded") === "true";
    cards.forEach((c) => {
      const p = document.getElementById(c.dataset.panel);
      const show = !open && c === card;
      c.setAttribute("aria-expanded", show);
      c.classList.toggle("open", show);
      p.hidden = !show;
    });
    if (!open) setTimeout(() => document.getElementById(id).scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  }));

  // ------------------------------------------------------------------ A1 reliability (illustration)
  (function reliability() {
    const s = svg("fig-reliability", 640, 270);
    if (!s) return;
    const panels = [
      { x: 30, title: "Reliable voxel", r: 0.8, col: C.blue },
      { x: 250, title: "Noisy voxel", r: 0.03, col: "#9aa3b2" },
    ];
    const W = 170;
    panels.forEach((p) => {
      const g = el("g", {}, s);
      el("rect", { x: p.x, y: 40, width: W, height: W, fill: "#f6f8fb", stroke: C.grid }, g);
      for (let k = 0; k < 70; k++) {
        const a = gauss(), b = p.r * a + Math.sqrt(1 - p.r * p.r) * gauss();
        el("circle", { cx: p.x + W / 2 + a * 26, cy: 40 + W / 2 - b * 26, r: 2.6, fill: p.col, "fill-opacity": 0.75 }, g);
      }
      text(g, p.x + W / 2, 28, p.title, { "font-weight": 600, fill: C.ink });
      text(g, p.x + W / 2, 40 + W + 18, "response, repeat 1", { "font-size": 11, fill: C.muted });
      text(g, p.x - 10, 40 + W / 2, "repeat 2", { "font-size": 11, fill: C.muted, transform: `rotate(-90 ${p.x - 10} ${40 + W / 2})` });
      const gm = p.r === 0.8 ? 0.62 : 0.02;
      sym(g, p.x + W / 2, 40 + W + 42, "γ", "v", { "font-size": 14 }).appendChild(document.createTextNode(` = ${gm.toFixed(2)}`));
    });
    // weight bars
    const g = el("g", {}, s);
    text(g, 545, 28, "Weight max(0, γ)", { "font-weight": 600, fill: C.ink });
    [[0.62, C.blue, "reliable"], [0.02, "#9aa3b2", "noisy"]].forEach(([v, col, lab], k) => {
      const x = 500 + k * 60, h = v * 220;
      el("rect", { x, y: 210 - h, width: 36, height: Math.max(h, 1.5), rx: 3, fill: col }, g);
      text(g, x + 18, 228, lab, { "font-size": 11, fill: C.muted });
      text(g, x + 18, 204 - h, v.toFixed(2), { "font-size": 12, fill: C.ink });
    });
    el("line", { x1: 490, x2: 606, y1: 210, y2: 210, stroke: "#9aa3b2" }, g);
  })();

  // ------------------------------------------------------------------ A3 MCCA diagram
  (function mcca() {
    const s = svg("fig-mcca", 680, 240);
    if (!s) return;
    const label = (x, y, parts, size) => {   // parts: [[text, "it"|"sub"|"sup"|""], ...]
      const t = text(s, x, y, "", { "font-family": "Noto Serif, Georgia, serif", "font-size": size || 15, fill: C.ink });
      let shift = 0;
      parts.forEach(([str, kind]) => {
        const dy = kind === "sub" ? 4 : kind === "sup" ? -6 : 0;
        el("tspan", { "font-style": kind === "it" ? "italic" : "normal", "font-size": kind === "sub" || kind === "sup" ? "0.7em" : "1em", dy: dy - shift }, t, str);
        shift = dy;
      });
    };
    const ys = [50, 120, 190];
    text(s, 72, 16, "PCA features", { "font-size": 11, fill: C.muted });
    text(s, 222, 16, "projected repeats", { "font-size": 11, fill: C.muted });
    ys.forEach((y, i) => {
      el("rect", { x: 40, y: y - 24, width: 64, height: 48, rx: 6, fill: C.blueLight, stroke: C.blue, "stroke-width": 1.4 }, s);
      label(72, y + 5, [["Y", "it"], [String(i + 1), "sub"]]);
      el("path", { d: `M110,${y} L180,${y}`, stroke: "#333", "stroke-width": 1.5, fill: "none", "marker-end": s.head() }, s);
      label(145, y - 8, [["U", "it"], [String(i + 1), "sub"]], 13);
      el("rect", { x: 188, y: y - 20, width: 68, height: 40, rx: 6, fill: C.greenLight, stroke: C.green, "stroke-width": 1.4 }, s);
      label(222, y + 5, [["Y", "it"], [String(i + 1), "sub"], ["U", "it"], [String(i + 1), "sub"]], 13);
      el("path", { d: `M262,${y} C300,${y} 306,120 340,120`, stroke: "#333", "stroke-width": 1.5, fill: "none", "marker-end": s.head() }, s);
    });
    el("circle", { cx: 366, cy: 120, r: 24, fill: C.greenLight, stroke: C.green, "stroke-width": 1.6 }, s);
    text(s, 366, 124, "mean", { "font-size": 12, fill: C.greenDark, "font-weight": 600 });
    el("path", { d: "M394,120 L444,120", stroke: "#333", "stroke-width": 1.5, fill: "none", "marker-end": s.head() }, s);
    el("rect", { x: 452, y: 96, width: 62, height: 48, rx: 6, fill: C.greenLight, stroke: C.green, "stroke-width": 1.6 }, s);
    label(483, 126, [["Z̄", "it"], ["lin", "sub"]]);
    el("path", { d: "M520,120 L570,120", stroke: "#333", "stroke-width": 1.5, fill: "none", "marker-end": s.head() }, s);
    text(s, 545, 108, "ridge", { "font-size": 11, fill: C.muted });
    el("rect", { x: 578, y: 96, width: 76, height: 48, rx: 6, fill: C.blueLight, stroke: C.blue, "stroke-width": 1.6 }, s);
    label(616, 126, [["Y W", "it"], ["*", "sup"]]);
    text(s, 616, 166, "one linear map", { "font-size": 11, fill: C.muted });
    text(s, 616, 180, "for any response", { "font-size": 11, fill: C.muted });
    text(s, 366, 226, "only what is common to the 3 repeats survives", { "font-size": 11.5 });
  })();

  // ------------------------------------------------------------------ A4 InfoNCE diagram
  (function infonce() {
    const s = svg("fig-infonce", 640, 300);
    if (!s) return;
    const cx = 230, cy = 150;
    el("circle", { cx, cy, r: 120, fill: "#f6f8fb", stroke: C.grid }, s);
    el("circle", { cx, cy, r: 46, fill: C.greenLight, "fill-opacity": 0.6, stroke: C.green, "stroke-dasharray": "4 3" }, s);
    // negatives pushed out
    const neg = [[-80, -72], [86, -60], [96, 48], [-92, 54], [8, 96], [-30, -100]];
    neg.forEach(([dx, dy]) => {
      const x = cx + dx, y = cy + dy, n = Math.hypot(dx, dy);
      el("path", { d: `M${x},${y} L${x + dx / n * 30},${y + dy / n * 30}`, stroke: C.maroon, "stroke-width": 1.5, fill: "none", "marker-end": s.head("maroon") }, s);
      el("circle", { cx: x, cy: y, r: 6, fill: "#fff", stroke: "#9aa3b2", "stroke-width": 1.8 }, s);
    });
    // positives pulled in
    [[34, -14], [-26, 26]].forEach(([dx, dy]) => {
      const x = cx + dx * 1.9, y = cy + dy * 1.9;
      el("path", { d: `M${x},${y} L${cx + dx * 0.75},${cy + dy * 0.75}`, stroke: C.green, "stroke-width": 1.6, fill: "none", "marker-end": s.head("green") }, s);
      el("circle", { cx: x, cy: y, r: 6.5, fill: C.green }, s);
    });
    el("circle", { cx, cy, r: 8, fill: C.blueDark, stroke: "#fff", "stroke-width": 2 }, s);
    // legend
    const L = 410;
    [[C.blueDark, "fill", "anchor: one repeat of an image"], [C.green, "fill", "positives: the other repeats of the same image"],
      ["#9aa3b2", "ring", "negatives: other images in the batch"]].forEach(([col, kind, lab], k) => {
      const y = 92 + k * 40;
      el("circle", { cx: L, cy: y, r: 7, fill: kind === "fill" ? col : "#fff", stroke: col, "stroke-width": kind === "ring" ? 1.8 : 0 }, s);
      const words = lab.split(": ");
      text(s, L + 16, y - 2, words[0], { "text-anchor": "start", fill: C.ink, "font-weight": 600, "font-size": 12.5 });
      text(s, L + 16, y + 13, words[1], { "text-anchor": "start", "font-size": 11.5 });
    });
    text(s, L + 16, 230, "pull together →  ← push apart", { "text-anchor": "start", "font-size": 11.5, fill: C.muted });
  })();

  // ------------------------------------------------------------------ A5 ablation (paper table)
  (function ablation() {
    const s = svg("fig-ablation", 640, 270);
    if (!s) return;
    const rows = [
      ["Reliability + PCA", 0.09], ["PCA + MCCA", 0.20], ["Reliability + PCA + MCCA", 0.73],
      ["PCA + nonlinear", 0.60], ["PCA + MCCA + nonlinear", 0.60], ["Reliability + PCA + nonlinear", 0.43],
      ["Full encoder", 0.82],
    ];
    const L = 220, W = 360, rh = 31;
    [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
      el("line", { x1: L + v * W, x2: L + v * W, y1: 8, y2: 8 + rows.length * rh, stroke: C.grid }, s);
      text(s, L + v * W, 8 + rows.length * rh + 16, v, { "font-size": 11, fill: C.muted });
    });
    rows.forEach(([name, v], k) => {
      const y = 8 + k * rh, full = name === "Full encoder";
      text(s, L - 10, y + rh / 2 + 4, name, { "text-anchor": "end", "font-size": 12.5, fill: full ? C.greenDark : C.ink, "font-weight": full ? 700 : 400 });
      el("rect", { x: L, y: y + 6, width: v * W, height: rh - 12, rx: 3, fill: full ? C.green : C.blue }, s);
      text(s, L + v * W + 6, y + rh / 2 + 4, v.toFixed(2), { "text-anchor": "start", "font-size": 12, fill: C.ink2, "font-weight": full ? 700 : 400 });
    });
    text(s, L + W / 2, 8 + rows.length * rh + 36, "within-subject R@1 (chance 0.002)", { "font-size": 12 });
  })();

  // ------------------------------------------------------------------ B1 anchors diagram (illustration)
  (function anchors() {
    const s = svg("fig-anchors", 680, 290);
    if (!s) return;
    seed = 5;
    const cent = [[-0.55, 0.35], [0.45, 0.5], [0.6, -0.35], [-0.2, -0.55], [0.0, 0.05]];
    const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
    function cloud(ox, oy, a, label) {
      el("circle", { cx: ox, cy: oy, r: 96, fill: C.greenLight, stroke: C.green, "stroke-width": 1.4 }, s);
      cent.forEach((c, k) => {
        for (let i = 0; i < 9; i++) {
          const p = rot([c[0] + gauss() * 0.11, c[1] + gauss() * 0.11], a);
          el("circle", { cx: ox + p[0] * 80, cy: oy - p[1] * 80, r: 2.6, fill: CAT[k], "fill-opacity": 0.6 }, s);
        }
        const q = rot(c, a);
        el("path", { d: `M${ox + q[0] * 80},${oy - q[1] * 80 - 6} l1.8,4.2 4.6,.4 -3.5,3 1.1,4.5 -4,-2.4 -4,2.4 1.1,-4.5 -3.5,-3 4.6,-.4z`, fill: CAT[k], stroke: "#fff", "stroke-width": 0.8 }, s);
      });
      text(s, ox, oy + 120, label, { "font-weight": 600, fill: C.ink });
    }
    cloud(110, 130, 0, "subject s");
    cloud(570, 130, 2.1, "subject t");
    // similarity matrices of the centroids: same pattern, rows permuted back by the matching
    const S = cent.map((a) => cent.map((b) => Math.exp(-((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) * 1.6)));
    [[238, "centroid similarity, s"], [352, "centroid similarity, t"]].forEach(([x0, lab], m) => {
      const cs = 18;
      S.forEach((row, i) => row.forEach((v, j) => {
        const jit = m ? 0.06 * gauss() : 0;
        const t = Math.max(0, Math.min(1, v + jit));
        el("rect", { x: x0 + j * cs, y: 76 + i * cs, width: cs - 1.5, height: cs - 1.5, rx: 1.5, fill: `rgba(31,59,115,${0.12 + 0.85 * t})` }, s);
      }));
      cent.forEach((c, k) => el("rect", { x: x0 - 8, y: 76 + k * cs + 4, width: 5, height: cs - 9, fill: CAT[k] }, s));
      text(s, x0 + 45, 64, lab, { "font-size": 11, fill: C.muted });
    });
    text(s, 340, 196, "≈", { "font-size": 26, fill: C.ink });
    text(s, 340, 236, "matching π: centroids that relate to the", { "font-size": 11.5 });
    text(s, 340, 251, "others in the same way are paired (same colour)", { "font-size": 11.5 });
  })();

  // ------------------------------------------------------------------ B3 cycle consistency
  (function cycle() {
    const s = svg("fig-cycle", 640, 290);
    if (!s) return;
    const P = { s: [110, 230], t: [250, 60], p: [390, 230] };
    const node = (k, [x, y]) => {
      el("circle", { cx: x, cy: y, r: 26, fill: C.greenLight, stroke: C.green, "stroke-width": 1.6 }, s);
      const t = text(s, x, y + 5, "", { "font-family": "Noto Serif, Georgia, serif", "font-size": 15, fill: C.ink });
      el("tspan", { "font-style": "italic" }, t, "𝒵");
      el("tspan", { "font-size": "0.7em", dy: -7 }, t, `(${k})`);
    };
    const arrow = (a, b, col, dash, lab, off) => {
      const [x1, y1] = P[a], [x2, y2] = P[b], dx = x2 - x1, dy = y2 - y1, n = Math.hypot(dx, dy);
      const ux = dx / n, uy = dy / n, nx = -uy * (off || 0), ny = ux * (off || 0);
      el("path", { d: `M${x1 + ux * 32 + nx},${y1 + uy * 32 + ny} L${x2 - ux * 32 + nx},${y2 - uy * 32 + ny}`, stroke: col, "stroke-width": 1.8, fill: "none", "stroke-dasharray": dash || "", "marker-end": s.head(col === C.maroon ? "maroon" : "ink") }, s);
      if (lab) sym(s, (x1 + x2) / 2 + nx * 3.2, (y1 + y2) / 2 + ny * 3.2 + 5, "R", lab, { "font-size": 14, fill: col === C.maroon ? C.maroon : C.ink });
    };
    arrow("s", "t", "#333", "", "s→t", -9);
    arrow("t", "p", "#333", "", "t→p", -9);
    arrow("s", "p", "#333", "", "s→p", 9);
    arrow("s", "p", C.maroon, "5 4", "", -14);
    Object.entries(P).forEach(([k, xy]) => node(k, xy));
    const L = 452;
    text(s, L, 96, "Consistent cycle", { "text-anchor": "start", "font-weight": 600, fill: C.ink });
    const t1 = text(s, L, 118, "", { "text-anchor": "start", "font-family": "Noto Serif, Georgia, serif", "font-size": 13.5, fill: C.ink });
    [["R", "s→t"], ["R", "t→p"], [" ≈ R", "s→p"]].forEach(([b, sub]) => { el("tspan", { "font-style": "italic", dy: 0 }, t1, b); el("tspan", { "font-size": "0.7em", dy: 4 }, t1, sub); el("tspan", { dy: -4 }, t1, ""); });
    text(s, L, 164, "A wrong seed (dashed)", { "text-anchor": "start", "font-weight": 600, fill: C.maroon });
    text(s, L, 182, "breaks the cycles it is part of,", { "text-anchor": "start", "font-size": 12 });
    text(s, L, 197, "so it scores low in J and", { "text-anchor": "start", "font-size": 12 });
    text(s, L, 212, "is not selected.", { "text-anchor": "start", "font-size": 12 });
  })();

  // ------------------------------------------------------------------ C1 synchronization graph
  (function sync() {
    const s = svg("fig-sync", 680, 300);
    if (!s) return;
    const n = 8, R = 92;
    const pos = (cx, cy, k) => [cx + R * Math.cos(-Math.PI / 2 + k * 2 * Math.PI / n), cy + R * Math.sin(-Math.PI / 2 + k * 2 * Math.PI / n)];
    // left: complete graph of pairwise rotations
    const L = [150, 140];
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
      const [x1, y1] = pos(...L, a), [x2, y2] = pos(...L, b);
      el("line", { x1, y1, x2, y2, stroke: "#9aa3b2", "stroke-width": 1 }, s);
    }
    for (let k = 0; k < n; k++) {
      const [x, y] = pos(...L, k);
      el("circle", { cx: x, cy: y, r: 13, fill: C.greenLight, stroke: C.green, "stroke-width": 1.4 }, s);
      text(s, x, y + 4, `S${k + 1}`, { "font-size": 10.5, fill: C.ink });
    }
    text(s, L[0], 268, "56 pairwise rotations, each with its own error", { "font-size": 12 });
    el("path", { d: "M300,140 L372,140", stroke: "#333", "stroke-width": 1.8, fill: "none", "marker-end": s.head() }, s);
    text(s, 336, 128, "sync", { "font-size": 11, fill: C.muted });
    // right: star around the shared space
    const Rc = [530, 140];
    el("circle", { cx: Rc[0], cy: Rc[1], r: 34, fill: C.greenLight, stroke: C.green, "stroke-width": 2 }, s);
    text(s, Rc[0], Rc[1] + 6, "𝒵", { "font-family": "Noto Serif, Georgia, serif", "font-size": 20, fill: C.ink, "font-style": "italic" });
    for (let k = 0; k < n; k++) {
      const [x, y] = pos(...Rc, k), dx = Rc[0] - x, dy = Rc[1] - y, d = Math.hypot(dx, dy);
      el("path", { d: `M${x + dx / d * 16},${y + dy / d * 16} L${Rc[0] - dx / d * 38},${Rc[1] - dy / d * 38}`, stroke: "#333", "stroke-width": 1.4, fill: "none", "marker-end": s.head() }, s);
      el("circle", { cx: x, cy: y, r: 13, fill: C.greenLight, stroke: C.green, "stroke-width": 1.4 }, s);
      text(s, x, y + 4, `S${k + 1}`, { "font-size": 10.5, fill: C.ink });
    }
    const t = text(s, Rc[0], 268, "", { "font-size": 12 });
    el("tspan", {}, t, "8 rotations ");
    el("tspan", { "font-style": "italic", "font-family": "Noto Serif, Georgia, serif" }, t, "R");
    el("tspan", { "font-size": "0.75em", dy: 3, "font-family": "Noto Serif, Georgia, serif" }, t, "s");
    el("tspan", { dy: -3 }, t, ", consistent by construction");
  })();

  // ------------------------------------------------------------------ C2 pairwise vs shared (paper heatmaps)
  (function syncPairs() {
    const D = window.PAPER_DATA;
    const s = svg("fig-sync-pairs", 640, 330);
    if (!s || !D) return;
    const X0 = 70, Y0 = 290, W = 260, lo = 0.3, hi = 1.0;
    const x = (v) => X0 + (v - lo) / (hi - lo) * W, y = (v) => Y0 - (v - lo) / (hi - lo) * W;
    [0.4, 0.6, 0.8, 1.0].forEach((v) => {
      el("line", { x1: x(v), x2: x(v), y1: y(hi), y2: Y0, stroke: C.grid }, s);
      el("line", { x1: X0, x2: x(hi), y1: y(v), y2: y(v), stroke: C.grid }, s);
      text(s, x(v), Y0 + 16, v.toFixed(1), { "font-size": 11, fill: C.muted });
      text(s, X0 - 8, y(v) + 4, v.toFixed(1), { "font-size": 11, fill: C.muted, "text-anchor": "end" });
    });
    el("line", { x1: x(lo), y1: y(lo), x2: x(hi), y2: y(hi), stroke: "#9aa3b2", "stroke-dasharray": "4 4" }, s);
    let up = 0;
    D.pairwise.R1.forEach((row, i) => row.forEach((p, j) => {
      if (i === j) return;
      const q = D.shared.R1[i][j];
      if (q > p) up++;
      el("circle", { cx: x(p), cy: y(q), r: 4.2, fill: q >= p ? C.green : C.maroon, "fill-opacity": 0.8, stroke: "#fff", "stroke-width": 0.8 }, s);
    }));
    text(s, X0 + W / 2, Y0 + 36, "R@1, pairwise rotation", { "font-size": 12 });
    text(s, 22, Y0 - W / 2, "R@1, shared space", { "font-size": 12, transform: `rotate(-90 22 ${Y0 - W / 2})` });
    const L = 380;
    text(s, L, 90, `${up} of 56 pairs improve`, { "text-anchor": "start", "font-weight": 700, fill: C.greenDark, "font-size": 15 });
    text(s, L, 120, "mean R@1", { "text-anchor": "start", "font-size": 12, fill: C.muted });
    text(s, L, 142, "pairwise 0.78 → shared 0.82", { "text-anchor": "start", "font-size": 14, fill: C.ink });
    text(s, L, 172, "worst pair", { "text-anchor": "start", "font-size": 12, fill: C.muted });
    const wp = Math.min(...D.pairwise.R1.flatMap((r, i) => r.filter((v, j) => i !== j)));
    const ws = Math.min(...D.shared.R1.flatMap((r, i) => r.filter((v, j) => i !== j)));
    text(s, L, 194, `pairwise ${wp.toFixed(2)} → shared ${ws.toFixed(2)}`, { "text-anchor": "start", "font-size": 14, fill: C.ink });
  })();
})();
