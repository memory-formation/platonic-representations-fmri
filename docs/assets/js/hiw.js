/* "How it works" widget: real flatmaps and embeddings (fsaverage encoder), linked across views. */
(function () {
  "use strict";
  const D = window.HIW_DATA;
  if (!D) return;
  const NS = "http://www.w3.org/2000/svg";
  const COL = { a: "#4c6b9f", b: "#8b1e3f", ink: "#1d2330" };
  const N = D.ids.length;
  const idx = new Map(D.ids.map((id, i) => [id, i]));
  const $ = (id) => document.getElementById(id);
  const st = { img: D.examples[0].nsdId, a: "S1", b: "S2", mode: "after", hover: null };
  const tip = $("tooltip");

  // ---------------------------------------------------------------- controls
  const thumbs = $("hiw-thumbs");
  D.examples.forEach((e) => {
    const b = document.createElement("button");
    b.dataset.id = e.nsdId;
    b.title = e.caption;
    b.innerHTML = `<img loading="lazy" src="assets/hiw/img_${e.nsdId}.jpg" alt="${e.caption}">`;
    b.addEventListener("click", () => { st.img = e.nsdId; update(); });
    thumbs.appendChild(b);
  });
  const subjects = Object.keys(D.own);
  [["hiw-sa", "a"], ["hiw-sb", "b"]].forEach(([id, k]) => {
    const sel = $(id);
    subjects.forEach((s) => { const o = document.createElement("option"); o.value = o.textContent = s; sel.appendChild(o); });
    sel.value = st[k];
    sel.addEventListener("change", () => {
      if (sel.value === st[k === "a" ? "b" : "a"]) { st[k === "a" ? "b" : "a"] = st[k]; $(k === "a" ? "hiw-sb" : "hiw-sa").value = st[k]; }
      st[k] = sel.value; update(true);
    });
  });
  $("hiw-mode").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.dataset.value === st.mode) return;
    $("hiw-mode").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
    st.mode = b.dataset.value;
    animateShared();
  });

  // ---------------------------------------------------------------- clouds
  function makeCloud(svg, layers) {
    svg.innerHTML = "";
    const g = document.createElementNS(NS, "g");
    svg.appendChild(g);
    const dots = {};
    layers.forEach((k) => {
      dots[k] = [];
      for (let i = 0; i < N; i++) {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("r", 0.022);
        c.setAttribute("fill", COL[k]);
        c.setAttribute("fill-opacity", layers.length > 1 ? 0.42 : 0.55);
        g.appendChild(c);
        dots[k].push(c);
      }
    });
    const line = document.createElementNS(NS, "line");
    line.setAttribute("stroke", COL.ink); line.setAttribute("stroke-width", 0.012); line.setAttribute("stroke-dasharray", "0.03 0.02");
    svg.appendChild(line);
    const marks = {};
    ["sel", "hov"].forEach((role) => {
      marks[role] = {};
      layers.forEach((k) => {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("r", role === "sel" ? 0.075 : 0.06);
        c.setAttribute("fill", COL[k]);
        c.setAttribute("stroke", role === "sel" ? "#fff" : COL.ink);
        c.setAttribute("stroke-width", role === "sel" ? 0.022 : 0.016);
        c.style.pointerEvents = "none";
        svg.appendChild(c);
        marks[role][k] = c;
      });
    });
    return { svg, dots, marks, line, layers, pos: {} };
  }
  const clouds = {
    a: makeCloud($("hiw-own-a"), ["a"]),
    b: makeCloud($("hiw-own-b"), ["b"]),
    z: makeCloud($("hiw-shared"), ["a", "b"]),
  };

  // PCA scale is arbitrary: rescale so that 97% of the points fit the panel
  const SCALED = {};
  function coords(space, s) {
    const key = space + s;
    if (!SCALED[key]) {
      const P = D[space][s];
      // shared space: one scale for all subjects, so the alignment is not distorted
      const pool = space === "shared" ? Object.values(D.shared).flat() : P;
      const r = pool.map((p) => Math.hypot(p[0], p[1])).sort((x, y) => x - y);
      const k = 0.9 / r[Math.floor(0.97 * (r.length - 1))];
      SCALED[key] = P.map((p) => {
        const q = [p[0] * k, p[1] * k], n = Math.hypot(q[0], q[1]);
        return n > 1.02 ? [q[0] * 1.02 / n, q[1] * 1.02 / n] : q;
      });
    }
    return SCALED[key];
  }
  function place(cl, k, P) {
    cl.pos[k] = P;
    cl.dots[k].forEach((c, i) => { c.setAttribute("cx", P[i][0]); c.setAttribute("cy", -P[i][1]); });
  }
  function mark(cl) {
    ["sel", "hov"].forEach((role) => {
      const id = role === "sel" ? st.img : st.hover;
      cl.layers.forEach((k) => {
        const m = cl.marks[role][k];
        if (id === null || id === undefined || (role === "hov" && id === st.img)) { m.setAttribute("visibility", "hidden"); return; }
        const p = cl.pos[k][idx.get(id)];
        m.setAttribute("visibility", "visible"); m.setAttribute("cx", p[0]); m.setAttribute("cy", -p[1]);
      });
    });
    if (cl.layers.length > 1) {
      const pa = cl.pos.a[idx.get(st.img)], pb = cl.pos.b[idx.get(st.img)];
      cl.line.setAttribute("x1", pa[0]); cl.line.setAttribute("y1", -pa[1]);
      cl.line.setAttribute("x2", pb[0]); cl.line.setAttribute("y2", -pb[1]);
    }
  }
  function markAll() { Object.values(clouds).forEach(mark); }

  // the shared panel morphs between the two own spaces overlaid (before) and the shared space (after)
  let anim = null;
  function sharedTarget(k) { return st.mode === "after" ? coords("shared", st[k]) : coords("own", st[k]); }
  function animateShared() {
    cancelAnimationFrame(anim);
    const from = { a: clouds.z.pos.a.map((p) => p.slice()), b: clouds.z.pos.b.map((p) => p.slice()) };
    const to = { a: sharedTarget("a"), b: sharedTarget("b") };
    const t0 = performance.now(), dur = 1100;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 4 * k ** 3 : 1 - Math.pow(-2 * k + 2, 3) / 2;
      ["a", "b"].forEach((s) => place(clouds.z, s, from[s].map((p, i) => [p[0] + (to[s][i][0] - p[0]) * e, p[1] + (to[s][i][1] - p[1]) * e])));
      mark(clouds.z);
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  // hover: nearest dot under the pointer, linked across the three views
  function hoverHandler(cl) {
    cl.svg.addEventListener("mousemove", (e) => {
      const pt = cl.svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const q = pt.matrixTransform(cl.svg.getScreenCTM().inverse());
      let best = null, bd = 0.004;
      cl.layers.forEach((k) => cl.pos[k].forEach((p, i) => {
        const d = (p[0] - q.x) ** 2 + (-p[1] - q.y) ** 2;
        if (d < bd) { bd = d; best = D.ids[i]; }
      }));
      if (best !== st.hover) { st.hover = best; markAll(); }
      if (best === null) { tip.style.opacity = 0; return; }
      tip.innerHTML = `<img loading="lazy" src="assets/hiw/thumbs/${best}.jpg" alt="">NSD image ${best}`;
      tip.style.opacity = 1;
      tip.style.left = Math.min(e.clientX + 14, innerWidth - 130) + "px";
      tip.style.top = Math.min(e.clientY + 14, innerHeight - 140) + "px";
    });
    cl.svg.addEventListener("mouseleave", () => { st.hover = null; markAll(); tip.style.opacity = 0; });
  }
  Object.values(clouds).forEach(hoverHandler);
  // click on a dot of an example image selects it
  Object.values(clouds).forEach((cl) => cl.svg.addEventListener("click", () => {
    if (st.hover !== null && D.examples.some((x) => x.nsdId === st.hover)) { st.img = st.hover; update(); }
  }));

  // ---------------------------------------------------------------- update
  function update(subjectsChanged) {
    const ex = D.examples.find((x) => x.nsdId === st.img);
    thumbs.querySelectorAll("button").forEach((b) => b.classList.toggle("on", +b.dataset.id === st.img));
    $("hiw-image").src = `assets/hiw/img_${st.img}.jpg`;
    $("hiw-image").alt = ex.caption;
    $("hiw-caption").textContent = ex.caption;
    $("hiw-fa").src = `assets/hiw/flatmaps/${st.a}_${st.img}.webp`;
    $("hiw-fb").src = `assets/hiw/flatmaps/${st.b}_${st.img}.webp`;
    [["hiw-na", "a"], ["hiw-nb", "b"]].forEach(([id, k]) => ($(id).textContent = `Subject ${st[k]}`));
    [["hiw-ea", "a"], ["hiw-eb", "b"], ["hiw-ra", "a"], ["hiw-rb", "b"]].forEach(([id, k]) => ($(id).textContent = st[k]));
    if (subjectsChanged || !clouds.a.pos.a) {
      place(clouds.a, "a", coords("own", st.a));
      place(clouds.b, "b", coords("own", st.b));
      if (!clouds.z.pos.a) { place(clouds.z, "a", sharedTarget("a")); place(clouds.z, "b", sharedTarget("b")); }
      else animateShared();
    }
    markAll();
  }
  update(true);

  // hovering an explanation card highlights the matching part of the diagram
  document.querySelectorAll(".hiw-explain [data-hl]").forEach((card) => {
    const targets = card.dataset.hl.split(",").map((c) => document.querySelector(`#hiw .${c}`)).filter(Boolean);
    // one box around all the targets (e.g. encoder + own spaces), drawn over the flow, labels included
    const flow = document.querySelector("#hiw .hiw-flow");
    let box = flow.querySelector(".hl-box");
    if (!box) { box = document.createElement("div"); box.className = "hl-box"; flow.appendChild(box); }
    const on = (v) => {
      targets.forEach((t) => t.classList.toggle("hl", v));
      document.getElementById("hiw").classList.toggle("dim", v);
      if (!v) { box.style.opacity = 0; return; }
      const f = flow.getBoundingClientRect(), rs = targets.map((t) => t.getBoundingClientRect());
      const x0 = Math.min(...rs.map((r) => r.left)) - f.left - 8, x1 = Math.max(...rs.map((r) => r.right)) - f.left + 8;
      const y0 = Math.min(...rs.map((r) => r.top)) - f.top - 6, y1 = Math.max(...rs.map((r) => r.bottom)) - f.top + 4;
      Object.assign(box.style, { left: x0 + "px", top: y0 + "px", width: x1 - x0 + "px", height: y1 - y0 + "px", opacity: 1 });
    };
    card.addEventListener("mouseenter", () => on(true));
    card.addEventListener("mouseleave", () => on(false));
  });
  // preload the other flatmaps of the default pair
  D.examples.forEach((e) => ["S1", "S2"].forEach((s) => { new Image().src = `assets/hiw/flatmaps/${s}_${e.nsdId}.webp`; }));
})();
