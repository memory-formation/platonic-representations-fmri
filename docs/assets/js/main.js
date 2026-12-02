/* Interactive parts of the project page. Vanilla JS, no dependencies. */
(function () {
  "use strict";
  const D = window.PAPER_DATA;
  const SVGNS = "http://www.w3.org/2000/svg";
  const C = {
    ink: "#1d2330", ink2: "#4a5263", muted: "#6b7280", grid: "#e3e7ee",
    blueDark: "#1f3b73", blue: "#4c6b9f", blueLight: "#d0dbf0",
    green: "#68904c", greenDark: "#3f6b2a", maroon: "#8b1e3f",
  };

  // ------------------------------------------------------------------ helpers
  function el(tag, attrs, parent, text) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function svg(w, h, host) {
    host.innerHTML = "";
    return el("svg", { viewBox: `0 0 ${w} ${h}`, role: "img" }, host);
  }
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const offDiag = (M) => M.flatMap((r, i) => r.filter((v, j) => i !== j && v !== null));
  function lerpColor(stops, t) {
    t = Math.max(0, Math.min(1, t));
    const seg = (stops.length - 1) * t, i = Math.min(stops.length - 2, Math.floor(seg)), f = seg - i;
    const a = hex(stops[i]), b = hex(stops[i + 1]);
    return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(",")})`;
  }
  function hex(h) { return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); }
  function lum(rgb) {
    const [r, g, b] = rgb.match(/\d+/g).map(Number);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }
  const GREENS = ["#f1f5ee", "#b9cdab", "#7fa364", "#3f6b2a"];
  const BLUES = ["#eef2f9", "#a9bbdb", "#4c6b9f", "#1f3b73"];

  // tooltip
  const tip = document.getElementById("tooltip");
  function showTip(evt, html) {
    tip.innerHTML = html;
    tip.style.opacity = 1;
    const x = evt.clientX + 14, y = evt.clientY + 14;
    tip.style.left = Math.min(x, window.innerWidth - tip.offsetWidth - 8) + "px";
    tip.style.top = Math.min(y, window.innerHeight - tip.offsetHeight - 8) + "px";
  }
  function hideTip() { tip.style.opacity = 0; }

  // toggles: <div class="toggle" data-target=".." data-key=".."> with buttons
  const state = { within: { metric: "R1" }, cross: { space: "shared", metric: "R1" }, compare: { metric: "R1" } };
  const renderers = {};
  document.querySelectorAll(".toggle[data-target]").forEach((tg) => {
    tg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      tg.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      state[tg.dataset.target][tg.dataset.key] = b.dataset.value;
      renderers[tg.dataset.target]();
    });
  });

  // ------------------------------------------------------------------ demo: two point clouds
  (function demo() {
    const cv = document.getElementById("demo-canvas");
    const ctx = cv.getContext("2d");
    const slider = document.getElementById("demo-angle");
    const r1El = document.getElementById("demo-r1");
    // four image categories, each with real NSD test images (thumbnails of the How-it-works widget)
    const CATS = [
      { name: "animals", col: "#5b8f3a", imgs: [3809, 7007, 7944, 9147, 11725, 14594, 14898, 15506, 15819, 20738, 21253, 3489, 19074, 12308] },
      { name: "food", col: "#c08a1e", imgs: [3157, 3164, 6521, 8509, 10064, 16252, 16917, 19181, 20633, 8394] },
      { name: "vehicles", col: "#3d6ab3", imgs: [3434, 4249, 4835, 5204, 6199, 7859, 9917, 10105, 14610, 16344, 19199, 20442] },
      { name: "sports", col: "#7b5ea7", imgs: [3049, 4892, 8006, 8109, 10006, 10471, 11521, 12796, 21279] },
    ];
    const CAT = CATS.map((c) => c.col);
    const thumb = (id) => `assets/hiw/thumbs/${id}.jpg`;
    let S = [], T = [], cat = [], img = [], theta = 0, target = 0, anim = null, seed = 7, hov = -1;

    function rng() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function gauss() { let u = 0, v = 0; while (!u) u = rng(); while (!v) v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
    const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];

    function generate() {
      // four categories at uneven angles and sizes, so only one rotation fits
      const centres = [[0.52, 0.10], [-0.28, 0.46], [-0.40, -0.30], [0.12, -0.52]];
      const spread = [[0.19, 0.09], [0.11, 0.16], [0.15, 0.12], [0.23, 0.08]];
      const G = []; cat = []; img = [];
      centres.forEach((c, k) => {
        const n = [14, 10, 12, 9][k], tilt = rng() * Math.PI;
        for (let i = 0; i < n; i++) {
          const q = rot([gauss() * spread[k][0], gauss() * spread[k][1]], tilt);
          G.push([c[0] + q[0], c[1] + q[1]]); cat.push(k); img.push(CATS[k].imgs[i]);
        }
      });
      const phi = (70 + rng() * 220) * Math.PI / 180;
      const noise = 0.014;
      S = G.map((p) => [p[0] + gauss() * noise, p[1] + gauss() * noise]);
      T = G.map((p) => rot([p[0] + gauss() * noise, p[1] + gauss() * noise], phi));
      target = bestAngle();
      setAngle(0);
    }

    // the alignment uses geometry only: the angle that minimises the distance from each
    // circle to its nearest square (no correspondences)
    function chamfer(a) {
      let s = 0;
      for (const p of S) {
        let best = 1e9;
        for (const q0 of T) { const q = rot(q0, a); const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < best) best = d; }
        s += best;
      }
      return s;
    }
    function bestAngle() {
      let best = 0, bv = 1e9;
      for (let d = 0; d < 360; d += 1) { const v = chamfer(d * Math.PI / 180); if (v < bv) { bv = v; best = d; } }
      return best;
    }
    function r1(a) {
      let hit = 0;
      const Tr = T.map((q) => rot(q, a));
      S.forEach((p, i) => {
        let bi = -1, bd = 1e9;
        Tr.forEach((q, j) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < bd) { bd = d; bi = j; } });
        if (bi === i) hit++;
      });
      return hit / S.length;
    }

    function resize() {
      const dpr = window.devicePixelRatio || 1, w = cv.clientWidth;
      cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr);
      draw();
    }
    function draw() {
      const W = cv.width, s = W / 2.5, o = W / 2, dpr = W / cv.clientWidth;
      ctx.clearRect(0, 0, W, W);
      const a = theta * Math.PI / 180;
      const Tr = T.map((q) => rot(q, a));
      const X = (p) => o + p[0] * s, Y = (p) => o - p[1] * s;
      // correspondence lines (for the viewer only)
      ctx.lineWidth = 1 * dpr; ctx.strokeStyle = "rgba(107,114,128,0.28)";
      S.forEach((p, i) => { ctx.beginPath(); ctx.moveTo(X(p), Y(p)); ctx.lineTo(X(Tr[i]), Y(Tr[i])); ctx.stroke(); });
      // subject t: squares
      Tr.forEach((q, i) => {
        const r = 5.2 * dpr;
        ctx.fillStyle = "#fff"; ctx.strokeStyle = CAT[cat[i]]; ctx.lineWidth = 1.8 * dpr;
        ctx.fillRect(X(q) - r, Y(q) - r, 2 * r, 2 * r); ctx.strokeRect(X(q) - r, Y(q) - r, 2 * r, 2 * r);
      });
      // subject s: circles
      S.forEach((p, i) => {
        ctx.beginPath(); ctx.arc(X(p), Y(p), 4.4 * dpr, 0, 2 * Math.PI);
        ctx.fillStyle = CAT[cat[i]]; ctx.fill(); ctx.lineWidth = 1 * dpr; ctx.strokeStyle = "#fff"; ctx.stroke();
      });
      // hovered image: ring on its circle and its square
      if (hov >= 0) {
        ctx.lineWidth = 2.2 * dpr; ctx.strokeStyle = C.ink;
        ctx.beginPath(); ctx.arc(X(S[hov]), Y(S[hov]), 8 * dpr, 0, 2 * Math.PI); ctx.stroke();
        ctx.strokeRect(X(Tr[hov]) - 8.5 * dpr, Y(Tr[hov]) - 8.5 * dpr, 17 * dpr, 17 * dpr);
        ctx.lineWidth = 1.4 * dpr; ctx.setLineDash([4 * dpr, 3 * dpr]);
        ctx.beginPath(); ctx.moveTo(X(S[hov]), Y(S[hov])); ctx.lineTo(X(Tr[hov]), Y(Tr[hov])); ctx.stroke(); ctx.setLineDash([]);
      }
      // legend
      ctx.font = `${13 * dpr}px "Noto Sans", sans-serif`; ctx.fillStyle = C.ink2; ctx.textBaseline = "middle";
      ctx.beginPath(); ctx.arc(16 * dpr, 18 * dpr, 4.4 * dpr, 0, 2 * Math.PI); ctx.fillStyle = C.blueDark; ctx.fill();
      ctx.fillStyle = C.ink2; ctx.fillText("subject s", 26 * dpr, 18 * dpr);
      ctx.strokeStyle = C.maroon; ctx.lineWidth = 1.8 * dpr; ctx.strokeRect(11 * dpr, 34 * dpr, 10 * dpr, 10 * dpr);
      ctx.fillText("subject t", 26 * dpr, 39 * dpr);
    }
    function setAngle(d) {
      theta = ((d % 360) + 360) % 360;
      slider.value = Math.round(theta);
      r1El.textContent = r1(theta * Math.PI / 180).toFixed(2);
      draw();
    }
    function animateTo(goal) {
      cancelAnimationFrame(anim);
      let from = theta, delta = ((goal - from + 540) % 360) - 180;
      const t0 = performance.now(), dur = 1400;
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        setAngle(from + delta * e);
        if (k < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    }

    slider.addEventListener("input", () => { cancelAnimationFrame(anim); setAngle(+slider.value); });
    document.getElementById("demo-play").addEventListener("click", () => animateTo(target));
    document.getElementById("demo-shuffle").addEventListener("click", () => { cancelAnimationFrame(anim); seed = Math.floor(Math.random() * 1e6) + 1; generate(); });
    // drag to rotate
    let drag = null;
    const ang = (e) => { const r = cv.getBoundingClientRect(); return Math.atan2(-(e.clientY - r.top - r.height / 2), e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
    cv.addEventListener("pointerdown", (e) => { cancelAnimationFrame(anim); drag = { a: ang(e), t: theta }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", (e) => {
      if (drag) { setAngle(drag.t + ang(e) - drag.a); return; }
      // hover: nearest circle or square under the pointer
      const r = cv.getBoundingClientRect(), k = cv.width / r.width, s = cv.width / 2.5, o = cv.width / 2;
      const mx = (e.clientX - r.left) * k, my = (e.clientY - r.top) * k, a = theta * Math.PI / 180;
      let best = -1, bd = (12 * k) ** 2;
      S.forEach((p, i) => {
        const q = rot(T[i], a);
        [p, q].forEach((u) => { const d = (o + u[0] * s - mx) ** 2 + (o - u[1] * s - my) ** 2; if (d < bd) { bd = d; best = i; } });
      });
      if (best !== hov) { hov = best; draw(); }
      if (best < 0) { hideTip(); return; }
      showTip(e, `<img loading="lazy" src="${thumb(img[best])}" alt="">${CATS[cat[best]].name}`);
    });
    cv.addEventListener("pointerup", () => { drag = null; });
    cv.addEventListener("pointerleave", () => { hov = -1; hideTip(); draw(); });
    // category legend with example images
    const leg = document.getElementById("demo-legend");
    if (leg) leg.innerHTML = CATS.map((c) => `<div class="cat"><span class="dot" style="background:${c.col}"></span>` +
      `<span class="nm">${c.name}</span>${c.imgs.slice(0, 3).map((id) => `<img loading="lazy" src="${thumb(id)}" alt="">`).join("")}</div>`).join("");
    window.addEventListener("resize", resize);
    generate(); resize();
    // play once when the demo first scrolls into view
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { setTimeout(() => animateTo(target), 500); io.disconnect(); } }, { threshold: 0.6 });
    io.observe(cv);
  })();

  // ------------------------------------------------------------------ retrieval explorer
  (function explorer() {
    const tabs = document.getElementById("ex-tabs"), row = document.getElementById("ex-row"), cap = document.getElementById("ex-caption");
    const COL = { "Success": "#2e9e3e", "Near miss": "#c08a1e", "Failure": C.maroon };
    const order = [2, 0, 1, 4, 3, 5, 8, 6, 7];   // success, near miss, failure
    const ord = (n) => n + (["th", "st", "nd", "rd"][((n % 100) - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");
    function show(k) {
      const [s, t, label, rank, col] = D.examples[k];
      tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("on", +b.dataset.k === k));
      let h = `<div class="cell query"><img loading="lazy" src="assets/img/examples/ex-${String(k * 7).padStart(3, "0")}.jpg" alt="query image"><div>Query (${s})</div></div><div class="arrow">→</div>`;
      for (let j = 1; j <= 6; j++) {
        h += `<div class="cell${col === j ? " correct" : ""}"><img loading="lazy" src="assets/img/examples/ex-${String(k * 7 + j).padStart(3, "0")}.jpg" alt="retrieved image ${j}"><div>Top-${j}</div></div>`;
      }
      row.innerHTML = h;
      cap.innerHTML = `<strong style="color:${COL[label]}">${label}</strong> · query seen by ${s}, candidates from ${t} (515 images). ` +
        (rank === 1 ? "The correct image is ranked first." :
          rank <= 6 ? `The correct image (green) is ranked ${ord(rank)}; the first one is a close neighbour.` :
            `The correct image is ranked ${ord(rank)}: the top candidates still share content with the query.`);
    }
    order.forEach((k) => {
      const [s, t, label] = D.examples[k];
      const b = document.createElement("button");
      b.dataset.k = k;
      b.innerHTML = `<span class="dot" style="background:${COL[label]}"></span>${label} · ${s}→${t}`;
      b.addEventListener("click", () => show(k));
      tabs.appendChild(b);
    });
    show(2);
  })();

  // ------------------------------------------------------------------ within-subject bars
  renderers.within = function () {
    const m = state.within.metric, vals = D.within[m], S = D.subjects;
    const W = 760, H = 300, L = 56, R = 110, T = 22, B = 34, pw = W - L - R, ph = H - T - B;
    const g = svg(W, H, document.getElementById("within-chart"));
    const log = m === "MR";
    const y = log ? (v) => T + ph - (Math.log10(v) / Math.log10(400)) * ph : (v) => T + ph - (v / 1.05) * ph;
    const ticks = log ? [1, 10, 100] : [0, 0.25, 0.5, 0.75, 1];
    ticks.forEach((v) => {
      el("line", { x1: L, x2: L + pw, y1: y(v), y2: y(v), stroke: C.grid }, g);
      el("text", { x: L - 8, y: y(v) + 4, "text-anchor": "end", "font-size": 12, fill: C.muted }, g, log ? v : v.toFixed(2));
    });
    const avg = { R1: 0.82, MR: 5.28, RSA: 0.53 }[m], chance = { R1: 0.002, MR: 258, RSA: 0 }[m];
    el("line", { x1: L, x2: L + pw, y1: y(avg), y2: y(avg), stroke: C.blueDark, "stroke-width": 1.6, "stroke-dasharray": "6 4" }, g);
    el("text", { x: L + pw + 8, y: y(avg) + 4, "font-size": 13, fill: C.blueDark, "font-weight": 600 }, g, `mean ${avg}`);
    el("line", { x1: L, x2: L + pw, y1: y(chance), y2: y(chance), stroke: C.muted, "stroke-dasharray": "2 3" }, g);
    el("text", { x: L + pw + 8, y: y(chance) + (m === "MR" ? 4 : -4), "font-size": 12, fill: C.muted }, g, `chance ${chance}`);
    const bw = pw / 8;
    vals.forEach((v, i) => {
      const x = L + i * bw + bw * 0.18, w = bw * 0.64, y0 = log ? y(1) : y(0);
      const r = el("rect", { x, y: Math.min(y(v), y0), width: w, height: Math.max(1.5, Math.abs(y0 - y(v))), rx: 3, fill: C.blue }, g);
      el("text", { x: x + w / 2, y: y(v) - 6, "text-anchor": "middle", "font-size": 12, fill: C.ink, stroke: "#fff", "stroke-width": 4, "paint-order": "stroke" }, g, v.toFixed(2));
      el("text", { x: x + w / 2, y: H - 12, "text-anchor": "middle", "font-size": 13, fill: C.ink2 }, g, S[i]);
      r.addEventListener("mousemove", (e) => showTip(e, `<b>${S[i]}</b><br>${{ R1: "R@1", MR: "Mean Rank", RSA: "RSA" }[m]} ${v.toFixed(2)}`));
      r.addEventListener("mouseleave", hideTip);
    });
    el("line", { x1: L, x2: L, y1: T, y2: T + ph, stroke: "#9aa3b2" }, g);
  };

  // ------------------------------------------------------------------ cross-subject heatmap
  renderers.cross = function () {
    const { space, metric } = state.cross, S = D.subjects;
    // RSA is reported in the paper for the pairwise rotations only
    const isRSA = metric === "RSA", M = isRSA ? D.pairwise.RSA : D[space][metric];
    const W = 470, H = 450, L = 60, T = 20, cell = 46;
    const g = svg(W, H, document.getElementById("cross-chart"));
    const allMR = offDiag(D.pairwise.MR).concat(offDiag(D.shared.MR));
    const maxMR = Math.max(...allMR);
    const tcol = (v) => metric === "R1" ? (v - 0.3) / 0.7 : isRSA ? (v - 0.45) / 0.3 : 1 - Math.log(v) / Math.log(maxMR);
    M.forEach((r, i) => r.forEach((v, j) => {
      const x = L + j * cell, yy = T + i * cell;
      if (i === j) { el("rect", { x, y: yy, width: cell - 2, height: cell - 2, rx: 3, fill: "#e4e6ea" }, g); return; }
      const fill = lerpColor(GREENS, tcol(v));
      const rc = el("rect", { x, y: yy, width: cell - 2, height: cell - 2, rx: 3, fill }, g);
      el("text", { x: x + cell / 2 - 1, y: yy + cell / 2 + 4, "text-anchor": "middle", "font-size": 12, fill: lum(fill) < 0.45 ? "#fff" : C.ink, "pointer-events": "none" }, g,
        metric === "MR" ? v.toFixed(1) : v.toFixed(2).slice(1));
      const other = isRSA ? null : D[space === "shared" ? "pairwise" : "shared"][metric][i][j];
      rc.addEventListener("mousemove", (e) => showTip(e, isRSA ? `<b>${S[i]} – ${S[j]}</b><br>RSA ${v.toFixed(2)}` :
        `<b>${S[i]} → ${S[j]}</b><br>${space === "shared" ? "Shared space" : "Pairwise rotation"}: ${metric === "R1" ? "R@1" : "Mean Rank"} ${v.toFixed(2)}` +
        `<br><span style="opacity:.75">${space === "shared" ? "Pairwise" : "Shared"}: ${other.toFixed(2)}</span>`));
      rc.addEventListener("mouseleave", hideTip);
    }));
    S.forEach((s, k) => {
      el("text", { x: L - 8, y: T + k * cell + cell / 2 + 4, "text-anchor": "end", "font-size": 13, fill: C.ink2 }, g, s);
      el("text", { x: L + k * cell + cell / 2 - 1, y: T + 8 * cell + 16, "text-anchor": "middle", "font-size": 13, fill: C.ink2 }, g, s);
    });
    el("text", { x: 14, y: T + 4 * cell, "text-anchor": "middle", "font-size": 13, fill: C.ink2, transform: `rotate(-90 14 ${T + 4 * cell})` }, g, "query subject s");
    el("text", { x: L + 4 * cell, y: T + 8 * cell + 36, "text-anchor": "middle", "font-size": 13, fill: C.ink2 }, g, "retrieved from subject t");

    const fmt = (v) => v.toFixed(2);
    if (isRSA) {
      document.getElementById("cross-summary").innerHTML =
        `<div class="kpi"><div class="v">${fmt(mean(offDiag(M)))}</div><div class="l">mean RSA over subject pairs (pairwise rotations)</div></div>` +
        `<p class="hint">RSA compares the global geometry of two subjects (their RDMs on the 515 test images), independently of retrieval. Reported for the pairwise rotations, as in the paper.</p>`;
      return;
    }
    const cur = mean(offDiag(M)), pw = mean(offDiag(D.pairwise[metric])), sh = mean(offDiag(D.shared[metric]));
    const minP = Math.min(...offDiag(D.pairwise.R1)), minS = Math.min(...offDiag(D.shared.R1));
    document.getElementById("cross-summary").innerHTML =
      `<div class="kpi"><div class="v">${fmt(cur)}</div><div class="l">mean ${metric === "R1" ? "R@1" : "Mean Rank"} over 56 pairs · ${space === "shared" ? "shared space" : "pairwise rotations"}</div></div>` +
      `<div class="kpi"><div class="v" style="font-size:1.25rem">${fmt(pw)} → ${fmt(sh)}</div><div class="l">pairwise rotations → shared space</div></div>` +
      `<p class="hint">Chance: R@1 0.002, Mean Rank 258. Synchronizing into one shared space helps most for the hardest pairs: the worst pair goes from R@1 ${minP.toFixed(2)} to ${minS.toFixed(2)}.</p>`;
  };

  // ------------------------------------------------------------------ comparison with baselines
  renderers.compare = function () {
    const m = state.compare.metric, rows = D.methods;
    const W = 860, rowH = 30, T = 10, L = 330, R = 70, gapG = 18;
    let n = 0, groups = [];
    rows.forEach((r, i) => { if (i === 0 || r.group !== rows[i - 1].group) groups.push({ name: r.group, start: n }); n++; });
    const H = T + rows.length * rowH + groups.length * gapG + 40;
    const g = svg(W, H, document.getElementById("compare-chart"));
    const pw = W - L - R;
    const log = m === "MR";
    const x = log ? (v) => L + (Math.log10(v) / Math.log10(260)) * pw : (v) => L + v * pw;
    const ticks = log ? [1, 10, 100] : [0, 0.25, 0.5, 0.75, 1];
    let yy = T, gi = 0;
    const ys = rows.map((r, i) => {
      if (gi < groups.length && groups[gi].start === i) { yy += gapG; groups[gi].y = yy; gi++; }
      const v = yy; yy += rowH; return v;
    });
    const bottom = yy + 4;
    ticks.forEach((v) => {
      el("line", { x1: x(v), x2: x(v), y1: T, y2: bottom, stroke: C.grid }, g);
      el("text", { x: x(v), y: bottom + 16, "text-anchor": "middle", "font-size": 12, fill: C.muted }, g, v);
    });
    groups.forEach((gr) => el("text", { x: 0, y: gr.y - 4, "font-size": 12, fill: C.muted, "font-style": "italic" }, g, gr.name));
    rows.forEach((r, i) => {
      const v = r[m], y0 = ys[i];
      const fill = r.ours ? C.green : (r.group.startsWith("Supervised") ? "#a9b4c6" : C.blue);
      el("text", { x: 12, y: y0 + rowH / 2 + 4, "font-size": 13, fill: r.ours ? C.greenDark : C.ink, "font-weight": r.ours ? 700 : 400 }, g, r.name);
      const x0 = log ? x(1) : x(0);
      const b = el("rect", { x: x0, y: y0 + 5, width: Math.max(2, x(v) - x0), height: rowH - 10, rx: 3, fill }, g);
      el("text", { x: x(v) + 6, y: y0 + rowH / 2 + 4, "font-size": 12, fill: C.ink2, "font-weight": r.ours ? 700 : 400 }, g, m === "R1" ? String(v) : v.toFixed(2));
      b.addEventListener("mousemove", (e) => showTip(e, `<b>${r.name}</b><br>${r.group}<br>R@1 ${r.R1} · Mean Rank ${r.MR}`));
      b.addEventListener("mouseleave", hideTip);
    });
    el("text", { x: L + pw / 2, y: bottom + 34, "text-anchor": "middle", "font-size": 13, fill: C.ink2 }, g,
      log ? "Mean Rank (log scale, lower is better; chance 258)" : "R@1 (higher is better; chance 0.002)");
  };

  // ------------------------------------------------------------------ decoding table
  (function decoding() {
    const R = D.decoding.r, TG = D.decoding.targets, S = D.subjects;
    const W = 860, L = 90, T = 10, cw = 72, ch = 44;
    const g = svg(W, T + 4 * ch + 60, document.getElementById("decoding-chart"));
    const within = [], cross = [];
    R.forEach((r, i) => r.forEach((v, j) => {
      const isW = S[j] === TG[i]; (isW ? within : cross).push(v);
      const x = L + j * cw, y = T + i * ch, fill = lerpColor(BLUES, (v - 0.28) / 0.22);
      const rc = el("rect", { x, y, width: cw - 2, height: ch - 2, rx: 3, fill }, g);
      if (isW) el("rect", { x: x + 2, y: y + 2, width: cw - 6, height: ch - 6, rx: 2, fill: "none", stroke: C.maroon, "stroke-width": 2.5, "pointer-events": "none" }, g);
      el("text", { x: x + cw / 2 - 1, y: y + ch / 2 + 4, "text-anchor": "middle", "font-size": 13, "font-weight": isW ? 700 : 400, fill: lum(fill) < 0.45 ? "#fff" : C.ink, "pointer-events": "none" }, g, v.toFixed(3).slice(1));
      rc.addEventListener("mousemove", (e) => showTip(e, isW ? `<b>Within ${TG[i]}</b><br>r = ${v.toFixed(3)}` :
        `<b>${S[j]} → ${TG[i]}</b><br>${S[j]}'s embeddings, ${TG[i]}'s decoder<br>r = ${v.toFixed(3)} (${Math.round(100 * v / R[i][S.indexOf(TG[i])])}% of within)`));
      rc.addEventListener("mouseleave", hideTip);
    }));
    TG.forEach((t, i) => el("text", { x: L - 10, y: T + i * ch + ch / 2 + 4, "text-anchor": "end", "font-size": 13, fill: C.ink2 }, g, t));
    S.forEach((s, j) => el("text", { x: L + j * cw + cw / 2 - 1, y: T + 4 * ch + 18, "text-anchor": "middle", "font-size": 13, fill: C.ink2 }, g, s));
    el("text", { x: 16, y: T + 2 * ch, "text-anchor": "middle", "font-size": 13, fill: C.ink2, transform: `rotate(-90 16 ${T + 2 * ch})` }, g, "decoder of t");
    el("text", { x: L + 4 * cw, y: T + 4 * ch + 40, "text-anchor": "middle", "font-size": 13, fill: C.ink2 }, g, "embeddings from subject s  ·  voxel-wise Pearson r, predicted vs. measured");
    const sx = L + 8 * cw + 22, wm = mean(within), cm = mean(cross);
    el("rect", { x: sx, y: T + 8, width: 22, height: 14, rx: 2, fill: "none", stroke: C.maroon, "stroke-width": 2.5 }, g);
    el("text", { x: sx + 30, y: T + 20, "font-size": 14, fill: C.ink }, g, `within: ${wm.toFixed(2)}`);
    el("text", { x: sx, y: T + 52, "font-size": 14, fill: C.ink }, g, `across: ${cm.toFixed(2)}`);
    el("text", { x: sx, y: T + 84, "font-size": 15, fill: C.blueDark, "font-weight": 700 }, g, `≈${Math.round(100 * cm / wm)}% retained`);
  })();

  // ------------------------------------------------------------------ bibtex copy
  // the header "BibTeX" button jumps to the entry and copies it at once
  const bibTop = document.querySelector('.links a[href="#bibtex"]');
  // copy with the Clipboard API, falling back to a hidden textarea (older browsers, non-secure contexts)
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise((ok, fail) => {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? ok() : fail(); } catch (e) { fail(e); } finally { ta.remove(); }
    });
  }
  if (bibTop) bibTop.addEventListener("click", () => {
    const old = bibTop.innerHTML, b = document.getElementById("bib-copy");
    copyText(document.getElementById("bib-text").textContent)
      .then(() => { bibTop.textContent = "BibTeX copied ✓"; b.textContent = "Copied"; })
      .catch(() => { bibTop.textContent = "BibTeX ↓"; })
      .finally(() => setTimeout(() => { bibTop.innerHTML = old; b.textContent = "Copy"; }, 1800));
  });
  document.getElementById("bib-copy").addEventListener("click", (e) => {
    navigator.clipboard.writeText(document.getElementById("bib-text").textContent).then(() => {
      e.target.textContent = "Copied"; setTimeout(() => (e.target.textContent = "Copy"), 1500);
    });
  });

  renderers.within(); renderers.cross(); renderers.compare();
})();
