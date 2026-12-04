/* The design drawer (layouts and style) and the gallery of designs it shares with the home screen. */
(function () {
  "use strict";
  const RS = window.RS = window.RS || {};
  const { S, el, btn, icon, iconBtn, tplList, tplDef, miniature, setView, setDesign, toast, changed } = RS;

  const SWATCHES = ["#2563eb", "#1e3a5f", "#2b3350", "#0e7490", "#0f766e", "#047857", "#6d28d9", "#be123c", "#7f1d1d", "#b45309", "#37373a", "#111827"];
  const FILTERS = [["all", "All"], ["photo", "With photo"], ["sidebar", "Sidebar"], ["simple", "One column"], ["ats", "ATS-safe"],
    ["student", "Student"], ["india", "India"], ["academic", "Academic"], ["creative", "Creative"], ["biodata", "Biodata"]];
  const ATS = { high: "Reads well in application systems", medium: "Columns: most systems cope, some jumble the order", low: "For people, not for upload forms" };
  const matches = (t, f) => f === "all" || (f === "ats" ? t.ats === "high" : (t.tags || []).includes(f));

  /* Draw into `host` once it scrolls into view (a gallery holds a couple of dozen pages). */
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting && e.target._lazy) { const fn = e.target._lazy; e.target._lazy = null; seen.unobserve(e.target); fn(); }
  }, { rootMargin: "300px" });
  function lazy(node, fn) { node._lazy = fn; seen.observe(node); }

  /* A grid of designs with filter chips. opts: content(t) -> {resume, design} to draw, pick(t), current() -> id, small */
  function gallery(opts) {
    let filter = "all";
    const chips = el("div.chips-row", { attrs: { role: "group", "aria-label": "Kind of design" } });
    const grid = el("div.gallery" + (opts.small ? ".small" : ""));
    const RANK = { high: 0, medium: 1, low: 2 };  // 2026-12-04: designs that read well in hiring systems first
    const cards = tplList().slice().sort((a, b) => (RANK[a.ats] ?? 1) - (RANK[b.ats] ?? 1)).map((t) => {
      const host = el("div.host"), mini = el("div.mini", {}, host);
      const node = el("button.tpl", { type: "button", attrs: { "data-id": t.id }, on: { click: () => opts.pick(t) } },
        mini,
        el("span.tpl-meta", {}, el("span.tpl-name", { text: t.name }),
          (t.tags || []).includes("photo") ? el("span.tag", { text: "Photo" }) : null,
          t.ats === "high" ? el("span.tag.good", { text: "ATS-safe" }) : null),
        opts.small ? null : el("span.tpl-desc", { text: t.description || "" }));
      const draw = () => { const c = opts.content(t); miniature(host, mini, c.resume, c.design); };
      lazy(node, () => { node._drawn = true; draw(); });
      return { t, node, draw };
    });
    grid.append(...cards.map((c) => c.node));
    function refresh(redraw) {
      chips.replaceChildren(...FILTERS.map(([id, name]) => el("button.chip-f" + (id === filter ? ".on" : ""), { type: "button", text: name,
        on: { click: () => { filter = id; refresh(); } } })));
      const cur = opts.current ? opts.current() : "";
      for (const c of cards) {
        c.node.hidden = !matches(c.t, filter);
        c.node.classList.toggle("on", c.t.id === cur);
        if (redraw && c.node._drawn && !c.node.hidden) c.draw();
      }
    }
    refresh();
    return { node: el("div.gallery-wrap", {}, chips, grid), refresh };
  }

  // ------------------------------------------------------------ the drawer
  function closeDrawer() {
    if (!S.drawer) return;
    const d = S.drawer.node;
    S.drawer = null;
    d.classList.add("closing");
    d.addEventListener("animationend", () => d.remove(), { once: true });
    RS.syncTabs();
  }
  /* One drawer at a time. dock "form" lays it over the form (the page stays in view), "page" over the preview. */
  function openDrawer(kind, title, body, dock, refresh) {
    const same = S.drawer && S.drawer.kind === kind;
    if (S.drawer) { S.drawer.node.remove(); S.drawer = null; }
    if (same) { RS.syncTabs(); return null; }
    const node = el("aside.drawer.dock-" + dock, { attrs: { "aria-label": title } },
      el("div.drawer-head", {}, el("h2", { text: title }), iconBtn("x", "Close", closeDrawer)), body);
    S.drawer = { kind, node, refresh: refresh || (() => {}) };
    S.ui.workspace.append(node);
    RS.syncTabs();
    return node;
  }

  const slider = (label, key, min, max, step, show, only) => ({ label, key, min, max, step, show, only });
  const SLIDERS = [
    slider("Text size", "scale", 0.85, 1.2, 0.025, (v) => Math.round(v * 100) + "%"),
    slider("Spacing", "spacing", 0.7, 1.4, 0.05, (v) => (v === 1 ? "Normal" : v < 1 ? "Tighter" : "Roomier"), "v2"),
    slider("Page margins", "margins", 0.6, 1.5, 0.05, (v) => (v === 1 ? "Normal" : v < 1 ? "Narrower" : "Wider"), "v2"),
  ];

  /* How many pages a design would need, measured on a page drawn out of sight. */
  let probe = null;
  function pagesFor(design) {
    if (!probe) {
      const host = el("div.probe");
      document.body.append(host);
      probe = Resume.mount(host);
    }
    const def = tplDef(design.template), L = probe(S.doc.resume, design);
    const pad = def.frame ? L.margin / L.zoom : 0, tall = probe.doc.offsetHeight;
    return tall - pad <= L.first + 2 ? 1 : 1 + Math.ceil((tall - pad - L.first - 2) / L.next);
  }
  /* Shrink text and spacing just enough for the resume to fit `want` pages. */
  function fitTo(want) {
    const d = S.doc.design, v2 = !!tplDef(d.template).frame, tries = [];
    for (const spacing of v2 ? [1, 0.9, 0.8, 0.7] : [1]) {
      for (let scale = 1.05; scale >= 0.849; scale -= 0.025) tries.push({ scale: +scale.toFixed(3), spacing, cost: (1.05 - scale) * 2 + (1 - spacing) });
    }
    tries.sort((a, b) => a.cost - b.cost);
    const fits = tries.find((t) => pagesFor(Object.assign({}, d, t)) <= want);
    const use = fits || tries[tries.length - 1];
    setDesign({ scale: use.scale, spacing: use.spacing });
    if (fits) toast(`Fits ${want === 1 ? "one page" : want + " pages"} at ${Math.round(use.scale * 100)}% text size`);
    else toast(`Still ${pagesFor(S.doc.design)} pages at the smallest size. Hide a section or cut a few lines.`);
  }

  /* The studio's section list (v2 designs): order, column, heading and hide, per version. */
  function sectionsBox(def, slots) {
    const names = { side: "Side", main: "Main" };
    const order = RS.pageOrder(), own = new Set(def.own || []);
    const r = Resume.tidy(S.doc.resume);
    const drawn = new Map(Resume.plan(def, r, Object.assign({}, S.doc.design, { sections: order.map((x) => Object.assign({}, x, { hidden: false })) }))
      .map((c) => [c.key, c]));
    const rows = order.filter((x) => drawn.has(x.key) && !own.has(x.key) && (x.key === "summary" || x.key === "contact" || RS.railKeys().includes(x.key)));
    const list = el("div.sec-list");
    const bySlot = slots.length > 1 ? slots : [null];
    for (const slot of bySlot) {
      const mine = rows.filter((x) => !slot || drawn.get(x.key).slot === slot);
      if (!mine.length) continue;
      if (slot) list.append(el("div.sec-col", { text: (names[slot] || slot) + " column" }));
      mine.forEach((x, i) => {
        const c = drawn.get(x.key), s = x.key === "summary" ? { title: x.title || c.title, own: "Profile" } : x.key === "contact" ? { title: x.title || c.title, own: "Contact" } : RS.sectionOf(x.key);
        const title = el("input", { value: x.title || c.title, attrs: { "aria-label": "Heading of " + c.title, maxlength: 60 } });
        title.addEventListener("change", () => {
          const t = title.value.trim();
          const cs = x.key.startsWith("custom:") && RS.sectionOf(x.key).custom;
          if (cs) { cs.title = t || cs.title; changed(); RS.renderRail(); } else RS.sectionPatch(x.key, { title: t && t !== (s.own || c.title) ? t : "" });
        });
        list.append(el("div.sec-row" + (x.hidden ? ".off" : ""), {},
          iconBtn("up", "Move up", () => RS.moveSection(x.key, mine[i - 1].key, false, c.slot), i ? "" : "dis"),
          iconBtn("down", "Move down", () => RS.moveSection(x.key, mine[i + 1].key, true, c.slot), i < mine.length - 1 ? "" : "dis"),
          title,
          slots.length > 1 ? iconBtn("columns", "Move to the " + (c.slot === "side" ? "main" : "side") + " column",
            () => RS.moveSection(x.key, null, false, slots.find((n) => n !== c.slot))) : null,
          iconBtn(x.hidden ? "eyeoff" : "eye", x.hidden ? "Show " + c.title : "Hide " + c.title, () => RS.sectionPatch(x.key, { hidden: !x.hidden }))));
      });
    }
    for (const b of list.querySelectorAll(".icon-btn.dis")) b.disabled = true;
    return el("section", {}, el("h3", { text: "Sections" }), list,
      el("p.hint", { text: "Order, column and heading for this version. You can also drag sections on the page (Move sections)." }));
  }

  function openDesign() {
    if (innerWidth <= 900) setView(true);
    const design = S.doc.design;
    let tab = RS.prefs.get("designTab") === "style" ? "style" : "designs";
    const tabs = el("div.seg.drawer-tabs");
    const body = el("div.drawer-body");
    const g = gallery({ small: true, current: () => design.template,
      content: (t) => ({ resume: S.doc.resume, design: Object.assign({}, design, { template: t.id, sections: design.sections }) }),
      pick: (t) => { setDesign({ template: t.id }); } });
    const custom = el("input", { type: "color", attrs: { title: "Any colour", "aria-label": "Any colour" },
      on: { input: (e) => setDesign({ accent: e.target.value }) } });
    const style = el("div.style-tab");

    function drawStyle() {
      const def = tplDef(design.template), v2 = !!def.frame, photo = (def.tags || []).includes("photo");
      const seg = (key, options) => el("div.seg.wrap", {}, options.map(([v, t]) =>
        el("button" + ((design[key] === undefined ? "" : design[key]) === v ? ".on" : ""), { type: "button", text: t,
          on: { click: () => setDesign({ [key]: v === "" ? undefined : v }) } })));
      const range = (o) => {
        const value = typeof design[o.key] === "number" ? design[o.key] : 1;
        const out = el("output", { text: o.show(value) });
        const input = el("input", { type: "range", min: o.min, max: o.max, step: o.step, value, attrs: { "aria-label": o.label },
          on: { input: () => { const v = +input.value; out.textContent = o.show(v); setDesign({ [o.key]: v === 1 ? undefined : v }); } } });
        return el("label.range", {}, el("span", { text: o.label }), input, out);
      };
      const opt = def.options || {}, slots = def.slots ? Object.keys(def.slots) : [];
      const sw = (cls, color, label, on, fn) => {
        const b = el("button." + cls + (on ? ".on" : ""), { type: "button", attrs: { title: label, "aria-label": label, "aria-pressed": String(!!on) }, on: { click: fn } });
        b.style.background = color;
        return b;
      };
      const themeOn = (t) => (design.accent || "").toLowerCase() === t.accent && (design.tone || "white") === t.tone;
      style.replaceChildren(...[
        el("section", {}, el("h3", { text: "Fit" }),
          el("div.fit-row", {}, btn("Fit to one page", "small", () => fitTo(1), "check"), btn("Fit to two pages", "small", () => fitTo(2), "check")),
          el("p.hint", { text: "Shrinks text and spacing only as much as needed." })),
        el("section", {}, el("h3", { text: "Colour themes" }),
          el("div.theme-grid", {}, Resume.THEMES.map((t) => {
            const b = el("button.theme" + (themeOn(t) ? ".on" : ""), { type: "button", attrs: { "aria-pressed": String(themeOn(t)) },
              on: { click: () => setDesign({ accent: t.accent, tone: t.tone === "white" ? undefined : t.tone }) } },
              el("span.theme-chip", {}, el("i")), el("span", { text: t.name }));
            b.querySelector(".theme-chip").style.background = Resume.TONES[t.tone].paper;
            b.querySelector(".theme-chip i").style.background = t.accent;
            return b;
          }))),
        el("section", {}, el("h3", { text: "Colour" }),
          el("div.swatches", {},
            el("button.btn.small" + (!design.accent ? ".primary" : ""), { type: "button", text: "Design’s own", on: { click: () => setDesign({ accent: "" }) } }),
            ...SWATCHES.map((c) => sw("swatch", c, "Accent " + c, (design.accent || "").toLowerCase() === c, () => setDesign({ accent: c }))), custom)),
        el("section", {}, el("h3", { text: "Paper" }),
          el("div.swatches.tones", {}, Object.entries(Resume.TONES).map(([id, t]) =>
            el("span.tone-wrap", {}, sw("swatch.tone", t.paper, t.name + " paper", (design.tone || "white") === id,
              () => setDesign({ tone: id === "white" ? undefined : id })), el("small", { text: t.name })))),
          seg("paper", [["a4", "A4"], ["letter", "US Letter"]])),
        opt.header || opt.swap ? el("section", {}, el("h3", { text: "Layout" }),
          opt.header ? el("div.field-ish", {}, el("span.sub-h", { text: "Header" }), seg("header", [["", "Design’s own"]].concat(opt.header))) : null,
          opt.swap ? el("label.switch", {}, el("input", { type: "checkbox", checked: !!design.swap,
            on: { change: (e) => setDesign({ swap: e.target.checked || undefined }) } }), "Side column on the other side") : null) : null,
        el("section", {}, el("h3", { text: "Size and spacing" }),
          ...SLIDERS.filter((o) => v2 || o.only !== "v2").map(range),
          v2 ? null : el("p.hint", { text: "Spacing and margins change in the newer designs (Portrait, Director, ATS plain, Campus, Fresher…)." })),
        el("section", {}, el("h3", { text: "Fonts" }),
          el("div.font-grid", {}, [["", { name: "Design’s own", head: (def.fonts || {}).head, body: (def.fonts || {}).body }]].concat(Object.entries(Resume.FONTS)).map(([id, f]) => {
            const b = el("button.font" + ((design.font || "") === id ? ".on" : ""), { type: "button", on: { click: () => setDesign({ font: id || undefined }) } },
              el("b", { text: "Aa" }), el("span", { text: f.name }));
            if (f.head) b.firstChild.style.fontFamily = `"${f.head}"`;
            return b;
          }))),
        v2 ? sectionsBox(def, slots) : null,
        el("section", {}, el("h3", { text: "Dates" }),
          seg("dateFmt", [["", "Design’s own"], ["short", "Mar 2024"], ["long", "March 2024"], ["num", "03/2024"], ["year", "2024"]])),
        photo ? el("section", {}, el("h3", { text: "Photo" }),
          el("label.switch", {}, el("input", { type: "checkbox", checked: design.photo !== false,
            on: { change: (e) => setDesign({ photo: e.target.checked ? undefined : false }) } }), "Show the photo"),
          seg("photoShape", [["", "Design’s own"], ["round", "Round"], ["soft", "Soft corners"], ["square", "Square"]])) : null,
        el("section", {}, el("h3", { text: "QR code" }),
          el("label.switch", {}, el("input", { type: "checkbox", checked: design.qr === true,
            on: { change: (e) => setDesign({ qr: e.target.checked || undefined }) } }), "A QR code to your website or profile"),
          el("p.hint", { text: "Printed under your contact details, so a recruiter holding the paper can open your link. Add the link in Profile first." })),
        el("section", {}, btn("Back to the design’s own style", "small ghost", () => {
          for (const k of ["scale", "spacing", "margins", "font", "dateFmt", "photoShape", "photo", "tone", "header", "swap", "qr"]) delete design[k];
          design.accent = "";
          changed();
        }))].filter(Boolean));
      custom.value = design.accent || def.accent || "#2563eb";
    }

    function refresh() {
      tabs.replaceChildren(...[["designs", "Designs"], ["style", "Style"]].map(([id, name]) =>
        el("button" + (id === tab ? ".on" : ""), { type: "button", text: name, on: { click: () => { tab = id; RS.prefs.set("designTab", id); refresh(); } } })));
      body.replaceChildren(tab === "designs" ? g.node : style);
      if (tab === "designs") g.refresh(true); else drawStyle();
    }
    const node = openDrawer("design", "Design", el("div.drawer-fill", {}, tabs, body), "form", refresh);
    if (node) requestAnimationFrame(refresh);
  }

  let designTimer = 0;
  function refreshDesign() {
    if (!S.drawer) return;
    clearTimeout(designTimer);
    designTimer = setTimeout(() => S.drawer && S.drawer.refresh(), 300);
  }

  Object.assign(RS, { SWATCHES, ATS, gallery, lazy, openDrawer, closeDrawer, closeDesign: closeDrawer, openDesign, refreshDesign, pagesFor, fitTo });
})();
