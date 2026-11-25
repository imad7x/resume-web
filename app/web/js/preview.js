/* The live page preview and click-to-edit. */
(function () {
  "use strict";
  const RS = window.RS = window.RS || {};
  const {
    S, prefs, calm, NODE, icon, iconBtn, el, plural, clean, pulse, tplDef, changed, setView,
    showSection,
  } = RS;

  // ---------------------------------------------------------------- preview

  function previewPane() {
    const host = el("div.host");
    const sheet = el("div.sheet", {}, host);
    const stage = el("div.stage", {}, sheet);      // (the phone's pager is added under the sheet below)
    const draw = Resume.mount(host);
    const pages = el("span.pages");
    const tplName = el("span");
    const zoom = el("div.seg", { attrs: { role: "group", "aria-label": "Zoom" } },
      [["fit", "Fit"], ["100", "100%"]].map(([v, t]) => el("button", { type: "button", text: t, attrs: { "data-v": v },
        on: { click: () => { S.pv.zoom = v; prefs.set("zoom", v); layoutPreview(); } } })));
    const arrange = el("button.btn.small.ghost.pv-arrange", { type: "button", attrs: { title: "Drag sections to new places on the page", "aria-pressed": "false" },
      on: { click: () => RS.toggleArrange() } }, icon("grip"), el("span", { text: "Move sections" }));
    const banner = el("div.pv-banner", { hidden: true });
    const hint = el("div.pv-hint", { text: "Tap any line on the page to edit it" });
    if (prefs.get("hinted2")) hint.hidden = true;
    else setTimeout(() => { hint.classList.add("off"); prefs.set("hinted2", "1"); }, 5000);
    // the fill meter (W1): how full the last page is, in lines, and a way to fit
    const meter = el("div.pv-meter", { attrs: { "aria-live": "polite" } });
    // phones (W1): one page at a time, full width; swipe or the arrows move between pages
    const pager = el("div.pager", { hidden: true },
      iconBtn("back", "Previous page", () => turn(-1), "pg-prev"),
      el("span.pg-dots"),
      el("span.pg-n"),
      iconBtn("right", "Next page", () => turn(1), "pg-next"));
    stage.append(pager);
    S.pv = { host, sheet, stage, draw, pages, tplName, banner, marks: [], bands: [], zoomBox: zoom, meter, pager, arrange,
      zoom: prefs.get("zoom") === "100" ? "100" : "fit", page: 0, paged: false };
    host.shadowRoot.addEventListener("click", previewClick);
    swipe(stage);
    new ResizeObserver(() => layoutPreview()).observe(stage);
    new ResizeObserver(() => layoutPreview()).observe(draw.doc);
    return el("section.preview-pane", { attrs: { "aria-label": "Preview" } },
      el("div.pv-bar", {},
        el("button.btn.small.ghost", { type: "button", attrs: { title: "Template, colour and paper" }, on: { click: () => RS.openDesign() } },
          icon("palette"), tplName, icon("chev")),
        arrange,
        el("span.spacer"), pages, zoom),
      meter, banner, stage, hint);
  }

  /* A sideways swipe on a phone's page turns it; the click that ends a swipe does not edit. */
  function swipe(stage) {
    let x0 = 0, y0 = 0, on = false;
    stage.addEventListener("pointerdown", (e) => { if (!S.pv.paged || e.pointerType === "mouse") return; on = true; x0 = e.clientX; y0 = e.clientY; S.pv.swiped = false; }, { passive: true });
    stage.addEventListener("pointermove", (e) => {
      if (!on) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.3) S.pv.sheet.style.translate = Math.max(-80, Math.min(80, dx * 0.5)) + "px 0";
    }, { passive: true });
    const end = (e) => {
      if (!on) return;
      on = false;
      S.pv.sheet.style.translate = "";
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) { S.pv.swiped = true; turn(dx < 0 ? 1 : -1); setTimeout(() => { S.pv.swiped = false; }, 350); }
    };
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", () => { on = false; S.pv.sheet.style.translate = ""; });
  }
  function turn(by) {
    if (!S.pv || !S.pv.paged) return;
    const to = Math.max(0, Math.min(S.pv.count - 1, S.pv.page + by));
    if (to === S.pv.page) return;
    S.pv.page = to;
    if (!calm.matches) {
      S.pv.sheet.animate([{ opacity: 0.2, transform: `translateX(${by * 28}px)` }, { opacity: 1, transform: "none" }], { duration: 220, easing: RS.EASE });
    }
    layoutPreview();
  }
  function showPage(n) { if (S.pv && S.pv.paged && n !== S.pv.page) { S.pv.page = n; layoutPreview(); } }

  let pvRaf = 0;
  function drawPreview() {
    if (!S.pv || pvRaf) return;
    pvRaf = requestAnimationFrame(() => {
      pvRaf = 0;
      if (!S.pv || !S.doc) return;
      const src = S.viewing || S.doc;
      try {
        S.pv.draw(src.resume, src.design);
      } catch (err) {
        S.pv.draw.doc.textContent = String(err.message || err);
      }
      layoutPreview();
      RS.refreshDesign();
      if (RS.refreshScore) RS.refreshScore();
    });
  }

  /* How the content sits on the pages, in design px: the pages it needs and how full the last one is. */
  function measure(def, L, doc) {
    const pad = def.frame ? L.margin / L.zoom : 0;
    const used = Math.max(0, (doc._tall || doc.offsetHeight) - pad);
    const pages = used <= L.first + 2 ? 1 : 1 + Math.ceil((used - L.first - 2) / L.next);
    const last = pages === 1 ? used : used - L.first - (pages - 2) * L.next;
    const room = (pages === 1 ? L.first : L.next) - last;
    const cs = getComputedStyle(doc), fs = parseFloat(cs.fontSize) || 12;
    const lh = parseFloat(cs.lineHeight) > 0 ? parseFloat(cs.lineHeight) : fs * 1.5;
    return { pages, last, room, lh, lines: Math.max(1, Math.round(last / lh)), free: Math.max(0, Math.floor(room / lh)) };
  }

  function meterText(m, design) {
    const box = S.pv.meter;
    const v2 = !!tplDef(design.template).frame;
    if (S.viewing) { box.hidden = true; return; }
    box.hidden = false;
    const full = Math.round(100 * Math.min(1, m.last / (m.last + m.room)));
    const bar = el("span.fm-bar", { attrs: { role: "img", "aria-label": `Page ${m.pages} is ${full}% full` } }, el("i"));
    bar.firstChild.style.width = full + "%";
    let text, fix = null;
    if (m.pages === 1) text = m.free > 2 ? `One page · room for about ${plural(m.free, "more line")}` : "One page · full";
    else {
      text = `${m.lines} ${m.lines === 1 ? "line" : "lines"} over ${m.pages === 2 ? "one page" : (m.pages - 1) + " pages"}`;
      if (m.lines <= (v2 ? 40 : 26)) fix = el("button.btn.small.soft", { type: "button", on: { click: () => RS.fitTo(m.pages - 1) } },
        icon("check"), m.pages === 2 ? "Fit to one page" : `Fit to ${m.pages - 1} pages`);
    }
    box.classList.toggle("over", m.pages > 1 && !!fix);
    box.replaceChildren(bar, el("span.fm-text", { text }), fix);
  }

  function layoutPreview() {
    if (!S.pv || !S.pv.stage.isConnected || !S.doc) return;
    const src = S.viewing || S.doc;
    const def = tplDef(src.design.template);
    const L = Resume.layout(def, src.design.paper, src.design);
    const doc = S.pv.draw.doc;
    const width = Resume.width(def, src.design), height = doc.offsetHeight;
    const cs = getComputedStyle(S.pv.stage);
    const room = S.pv.stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (room <= 0 || !height) return;
    const m = measure(def, L, doc);
    const paged = innerWidth <= 900 && S.pv.zoom === "fit" && !S.pv.arrangeOn;
    S.pv.paged = paged;
    S.pv.count = m.pages;
    if (S.pv.page >= m.pages) S.pv.page = m.pages - 1;
    const scale = S.pv.zoom === "fit" ? Math.min(paged ? 2 : 1.25, room / width) : 1;
    const mg = L.margin / L.zoom;
    S.pv.scale = scale;
    S.pv.host.style.width = width + "px";
    S.pv.sheet.classList.toggle("paged", paged);
    S.pv.stage.classList.toggle("is-paged", paged);
    S.pv.sheet.style.width = width * scale + "px";
    for (const b of S.pv.bands.splice(0)) b.remove();
    if (paged) {
      const p = S.pv.page, top = p === 0 ? 0 : L.first + (p - 1) * L.next - mg;
      S.pv.top = top;
      S.pv.host.style.transform = `translateY(${-top * scale}px) scale(${scale})`;
      S.pv.sheet.style.height = L.page * scale + "px";
      // the margins of the page shown: paper, plus the colour of any column that runs down the page
      const bandAt = (y, h) => {
        const b = el("div.pv-band");
        b.style.top = y * scale + "px";
        b.style.height = h * scale + "px";
        b.style.background = getComputedStyle(doc).getPropertyValue("--paper").trim() || "#fff";
        const stripes = [];
        const before = getComputedStyle(doc, "::before");
        if (before.content !== "none" && before.position === "absolute") stripes.push({ st: before });
        for (const c of doc.querySelectorAll(".col")) stripes.push({ st: getComputedStyle(c), node: c });
        for (const { st, node } of stripes) {
          const bg = st.backgroundColor, img = st.backgroundImage;
          if ((bg === "rgba(0, 0, 0, 0)" || bg === "transparent") && img === "none") continue;
          let left, w;
          if (node) { left = node.offsetLeft; w = node.offsetWidth; } else {
            w = parseFloat(st.width) || 0;
            left = st.left !== "auto" ? parseFloat(st.left) : width - w - (parseFloat(st.right) || 0);
          }
          const s = el("i");
          s.style.left = left * scale + "px";
          s.style.width = w * scale + "px";
          s.style.backgroundColor = bg;
          s.style.backgroundImage = img;
          b.append(s);
        }
        S.pv.sheet.append(b);
        S.pv.bands.push(b);
      };
      if (p > 0) bandAt(0, mg);
      bandAt(L.page - mg, mg);
      for (const mk of S.pv.marks.splice(0)) mk.remove();
      S.pv.pager.hidden = m.pages < 2;
      const dots = S.pv.pager.querySelector(".pg-dots");
      dots.replaceChildren(...Array.from({ length: m.pages }, (_, i) => el("button" + (i === p ? ".on" : ""), { type: "button",
        attrs: { "aria-label": "Page " + (i + 1), "aria-current": i === p ? "page" : "false" }, on: { click: () => showPage(i) } })));
      S.pv.pager.querySelector(".pg-n").textContent = `Page ${p + 1} of ${m.pages}`;
      S.pv.pager.querySelector(".pg-prev").disabled = p === 0;
      S.pv.pager.querySelector(".pg-next").disabled = p === m.pages - 1;
    } else {
      S.pv.top = 0;
      S.pv.pager.hidden = true;
      S.pv.host.style.transform = `scale(${scale})`;
      S.pv.sheet.style.height = height * scale + "px";
      const at = [];
      const pad = def.frame ? mg : 0;       // a v2 page ends with its bottom margin
      for (let y = L.first; y < height - pad - 4; y += L.next) at.push(y);
      while (S.pv.marks.length > at.length) S.pv.marks.pop().remove();
      while (S.pv.marks.length < at.length) {
        const mk = el("div.page-mark", {}, el("span", { text: "Page " + (S.pv.marks.length + 2) }));
        S.pv.sheet.append(mk);
        S.pv.marks.push(mk);
      }
      at.forEach((y, i) => { S.pv.marks[i].style.top = y * scale + "px"; });
    }
    S.pv.pages.textContent = `${plural(m.pages, "page")} · ${src.design.paper === "letter" ? "US Letter" : "A4"}`;
    S.pv.tplName.textContent = def.name;
    for (const b of S.pv.zoomBox.children) b.classList.toggle("on", b.dataset.v === S.pv.zoom);
    meterText(m, src.design);
    for (const fn of RS.pvHooks) fn();
  }
  RS.pvHooks = [];

  /* Clicking the page opens what was clicked in the editor. */
  function previewClick(e) {
    e.preventDefault();
    if (S.viewing || S.pv.swiped || S.pv.arrangeOn) return;
    if (RS.quickEdit && RS.quickEdit(e)) return;
    const r = S.doc.resume;
    const targets = [];
    const put = (text, go) => { const t = clean(text); if (t.length > 1) targets.push({ t, go }); };
    const b = r.basics;
    for (const k of ["name", "label", "email", "phone", "summary", "url"]) put(b[k], { section: "basics", field: k });
    put(b.location.city, { section: "basics", field: "city" });
    b.profiles.forEach((p) => put(String(p.url || "").replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, ""), { section: "basics" }));
    for (const key of ["work", "education", "projects"]) {
      r[key].forEach((item) => {
        for (const f of ["position", "name", "institution", "studyType", "area", "description", "location", "url"]) put(item[f], { section: key, item, field: f });
        (item.highlights || []).forEach((h, i) => put(h, { section: key, item, field: "highlights", index: i }));
      });
    }
    r.certificates.forEach((c) => put(c.name, { section: "certificates", item: c, field: "name" }));
    r.languages.forEach((l) => put(l.language, { section: "languages", item: l, field: "language" }));
    r.skills.forEach((g) => {
      put(g.name, { section: "skills", item: g, field: "name" });
      g.keywords.forEach((k, i) => put(k, { section: "skills", item: g, field: "keywords", index: i }));
    });

    let n = e.target.nodeType === 1 ? e.target : e.target.parentElement;
    for (let depth = 0; n && depth < 4 && !n.classList.contains("doc"); depth++, n = n.parentElement) {
      const text = clean(n.textContent);
      if (!text || text.length > 600) break;
      const exact = targets.find((x) => x.t === text);
      const inside = exact || targets.filter((x) => text.includes(x.t)).sort((a, z) => z.t.length - a.t.length)[0];
      if (inside) return jumpTo(inside.go);
      if (/^(summary|contact|about|profile)$/.test(text)) return jumpTo({ section: "basics" });
      const sec = RS.railKeys().find((k) => clean(RS.sectionOf(k).title) === text);
      if (sec) return jumpTo({ section: sec });
    }
    // nothing matched by its text: the section the click landed in (new-style designs mark them)
    const box = e.target.closest && e.target.closest("[data-sec]");
    if (box) {
      const key = box.dataset.sec;
      jumpTo({ section: key === "summary" || key === "contact" ? "basics" : key });
    }
  }

  function jumpTo(t) {
    if (innerWidth <= 900) setView(false);
    showSection(t.section);
    let target = null;
    if (t.item) {
      const node = NODE.get(t.item);
      if (!node) return;
      if (node._open && !node.classList.contains("open")) node._open(true, true);
      if (t.field === "highlights") target = node.querySelectorAll(".point textarea")[t.index];
      else if (t.field === "keywords") target = node.querySelectorAll(".chip")[t.index];
      else target = node.querySelector(`[data-k="${t.field}"]`) || node;
    } else if (t.field) {
      target = S.ui.inner.querySelector(`[data-k="${t.field === "city" ? "city" : t.field}"]`);
    }
    if (!target) return;
    requestAnimationFrame(() => {
      target.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
      if (target.matches("input, textarea")) target.focus({ preventScroll: true });
      pulse(target.closest(".point, .chip, .field, .row, .group, .entry") || target);
    });
  }

  function setDesign(patch) {
    Object.assign(S.doc.design, patch);
    for (const k of Object.keys(patch)) if (patch[k] === undefined) delete S.doc.design[k];
    changed();
  }

  Object.assign(RS, {
    previewPane, drawPreview, layoutPreview, previewClick, jumpTo, setDesign, showPage, measurePages: measure,
  });
})();
