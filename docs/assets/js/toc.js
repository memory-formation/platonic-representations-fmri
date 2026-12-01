/* Floating table of contents (wide screens): sections (h2) and subsections, with the current one highlighted. */
(function () {
  "use strict";
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const items = [];
  document.querySelectorAll("main > section").forEach((sec) => {
    const h2 = sec.querySelector(":scope > h2");
    if (!h2) return;
    const secIdx = items.filter((x) => x.level === 1).length;
    items.push({ el: sec, label: h2.textContent.trim(), level: 1, id: sec.id, sec: secIdx });
    sec.querySelectorAll(":scope > h3.sub, :scope > h3.section-title").forEach((h) => {
      if (!h.id) h.id = slug(h.textContent);
      items.push({ el: h, label: h.textContent.trim().replace(/^Intuition: /, "Intuition"), level: 2, id: h.id, sec: secIdx });
    });
  });
  const nav = document.createElement("nav");
  nav.className = "toc";
  nav.setAttribute("aria-label", "Contents");
  nav.innerHTML = `<p class="toc-title">Contents</p><ul>${items.map((it) =>
    `<li class="l${it.level}" data-sec="${it.sec}"><a href="#${it.id}">${it.label}</a></li>`).join("")}</ul>`;
  document.body.appendChild(nav);
  const links = [...nav.querySelectorAll("a")];

  // the current item is the last one whose top has passed 30% of the viewport
  function spy() {
    const y = window.innerHeight * 0.3;
    let cur = 0;
    items.forEach((it, k) => { if (it.el.getBoundingClientRect().top < y) cur = k; });
    links.forEach((a, k) => a.classList.toggle("on", k === cur));
    // a subsection also highlights its section
    let sec = cur;
    while (sec > 0 && items[sec].level > 1) sec--;
    links.forEach((a, k) => a.classList.toggle("parent", k === sec && sec !== cur));
    // only the current section's subsections are shown; everything starts collapsed
    const open = window.scrollY > 380 ? items[sec].sec : -1;
    nav.querySelectorAll("li.l2").forEach((li) => li.classList.toggle("open", +li.dataset.sec === open));
    // show the panel once the header is out of view
    nav.classList.toggle("visible", window.scrollY > 380);
  }
  window.addEventListener("scroll", spy, { passive: true });
  window.addEventListener("resize", spy);
  spy();
})();
