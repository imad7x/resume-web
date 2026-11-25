/* W1 (2026-11-23): editing on the page itself.
 *   - Tap a line of the preview: a small editor for just that line opens beside it (a sheet on phones),
 *     the page redraws as you type and the line stays marked. "More in the editor" opens the full form.
 *   - "Move sections": drag a section by its label to another place or column on the page (newer designs),
 *     or use its up and down arrows.
 * Both work on the preview's shadow-root page; the overlays live in the sheet, outside the design. */
(function () {
  "use strict";
  const RS = window.RS = window.RS || {};
  const { S, el, btn, icon, iconBtn, clean, autosize, changed, toast, tplDef, calm } = RS;

  // ------------------------------------------------------------ what a line on the page is
  const L = {
    basics: { name: "Your name", label: "Headline", email: "Email", phone: "Phone", url: "Website", summary: "Profile summary", city: "City", profile: "Profile link" },
    work: { position: "Job title", name: "Company", location: "Location", summary: "About the role", url: "Link", highlights: "What you did" },
    education: { studyType: "Degree", area: "Subject", institution: "School or college", location: "Location", score: "Grade", courses: "Courses" },
    projects: { name: "Project", description: "About it", url: "Link", highlights: "What you did", keywords: "Tools" },
    volunteer: { position: "Role", organization: "Organisation", summary: "About it", highlights: "What you did" },
    certificates: { name: "Certificate", issuer: "Issued by" },
    languages: { language: "Language", fluency: "How well" },
    awards: { title: "Award", awarder: "Given by", summary: "About it" },
    publications: { name: "Title", publisher: "Published by", summary: "About it" },
    references: { name: "Name", position: "Position", phone: "Phone", email: "Email", reference: "What they say" },
    interests: { name: "Interest", keywords: "Details" },
    skills: { name: "Group name", keywords: "Skill" },
    personal: { label: "Detail", value: "Value" },
    declaration: { text: "Declaration", place: "Place", date: "Date" },
    custom: { title: "Title", sub: "Second line", where: "Place", text: "Text", points: "Line", lines: "Line" },
  };
  const LONG = new Set(["summary", "description", "reference", "text", "highlights", "points", "courses", "lines"]);
  const LIST_FIELDS = new Set(["highlights", "points", "courses", "keywords", "lines"]);
  const bare = (u) => String(u || "").replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");

  /* Every piece of text the resume holds, with where it lives: {t, obj, key, index, section, item, label, shown}. */
  function targets() {
    const r = S.doc.resume, b = r.basics, out = [];
    const put = (section, obj, key, index, item, labelKey, shown) => {
      const v = index == null ? obj[key] : obj[key][index];
      const t = clean(shown != null ? shown : v);
      if (t.length < 2) return;
      const group = section.startsWith("custom:") ? "custom" : section;
      out.push({ t, obj, key, index, section, item, label: (L[group] || {})[labelKey || key] || "Text" });
    };
    for (const k of ["name", "label", "email", "phone", "summary"]) put("basics", b, k);
    if (b.url) put("basics", b, "url", null, null, null, bare(b.url));
    put("basics", b.location, "city", null, null, "city");
    b.profiles.forEach((p) => { if (p.url) put("basics", p, "url", null, null, "profile", bare(p.url)); });
    b.personal.forEach((f) => { put("personal", f, "label", null, f); put("personal", f, "value", null, f); });
    const lists = { work: ["position", "name", "location", "summary"], education: ["studyType", "area", "institution", "location", "score"],
      projects: ["name", "description"], volunteer: ["position", "organization", "summary"], certificates: ["name", "issuer"],
      languages: ["language", "fluency"], awards: ["title", "awarder", "summary"], publications: ["name", "publisher", "summary"],
      references: ["name", "position", "phone", "email", "reference"], interests: ["name"], skills: ["name"] };
    for (const [sec, fields] of Object.entries(lists)) {
      (r[sec] || []).forEach((item) => {
        for (const f of fields) put(sec, item, f, null, item);
        for (const lf of ["highlights", "courses", "keywords"]) {
          if (Array.isArray(item[lf])) item[lf].forEach((_, i) => put(sec, item, lf, i, item));
        }
      });
    }
    for (const k of ["text", "place"]) put("declaration", r.declaration, k);
    for (const c of r.custom) {
      const sec = "custom:" + c.id;
      put(sec, c, "text");
      c.lines.forEach((_, i) => put(sec, c, "lines", i));
      c.items.forEach((it) => {
        for (const f of ["title", "sub", "where", "text"]) put(sec, it, f, null, it);
        (it.points || []).forEach((_, i) => put(sec, it, "points", i, it));
      });
    }
    return out;
  }

  /* The innermost element on the page the click landed in that shows one of the resume's texts. */
  function hit(e) {
    const all = targets();
    let n = e.target.nodeType === 1 ? e.target : e.target.parentElement;
    for (let depth = 0; n && depth < 4 && !n.classList.contains("doc"); depth++, n = n.parentElement) {
      const text = clean(n.textContent);
      if (!text || text.length > 900) return null;
      const exact = all.find((x) => x.t === text);
      const inside = exact || all.filter((x) => text.includes(x.t)).sort((a, z) => z.t.length - a.t.length)[0];
      if (inside) return { target: inside, node: n };
    }
    return null;
  }

  // -------------------------------------------------------------- the quick editor
  const get = (t) => (t.index == null ? t.obj[t.key] : t.obj[t.key][t.index]) || "";
  function set(t, v) {
    if (t.index == null) t.obj[t.key] = v; else t.obj[t.key][t.index] = v;
    S.qe.dirty = true;
    changed();
  }
  const titleOf = (t) => {
    const s = t.section === "basics" ? { title: "Profile" } : RS.sectionOf(t.section);
    return s.title + " · " + t.label;
  };

  function quickEdit(e) {
    if (!S.doc) return false;
    const found = hit(e);
    if (!found) return false;
    open(found.target, found.node);
    return true;
  }

  function open(t, node) {
    close(true);
    const list = t.index != null && LIST_FIELDS.has(t.key);
    const long = LONG.has(t.key) || String(get(t)).length > 60;
    const input = long ? el("textarea", { value: get(t), attrs: { rows: 2, "aria-label": t.label } })
      : el("input", { value: get(t), attrs: { "aria-label": t.label, autocomplete: "off" } });
    input.addEventListener("input", () => { set(t, input.value); if (long) autosize(input); });
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") { ev.preventDefault(); close(); }
      else if (ev.key === "Enter" && !ev.shiftKey && (list || !long)) { ev.preventDefault(); if (list) addBelow(); else close(); }
    });
    const addBelow = () => {
      const arr = t.obj[t.key];
      arr.splice(t.index + 1, 0, "");
      S.qe.dirty = true;
      changed();
      open(Object.assign({}, t, { index: t.index + 1, t: "" }), null);
    };
    const remove = () => {
      t.obj[t.key].splice(t.index, 1);
      S.qe.dirty = true;
      changed();
      close();
      toast("Line deleted", "Undo", () => RS.undo());
    };
    const go = { section: t.section, item: t.item, field: t.key === "city" ? "city" : t.key, index: t.index };
    const box = el("div.qe", { attrs: { role: "dialog", "aria-label": "Edit " + t.label } },
      el("div.qe-head", {}, el("b", { text: titleOf(t) }), iconBtn("x", "Done", () => close())),
      input,
      el("div.qe-foot", {},
        list ? btn("Line below", "small ghost", addBelow, "plus", "Add a line under this one (Enter)") : null,
        list ? btn("Delete", "small ghost", remove, "trash", "Delete this line") : null,
        long ? btn("Ask AI", "small ghost", () => RS.askAI({ what: t.key === "summary" ? "summary" : "line", field: input, item: t.item }), "bulb",
          "Get help from your own AI app with this text") : null,
        el("span.spacer"),
        btn("More in the editor", "small ghost", () => { close(); RS.jumpTo(go); }, null, "Open this part of the resume in the full editor"),
        btn("Done", "small primary", () => close())));
    document.body.append(box);
    document.body.classList.add("qe-open");
    S.qe = { t, box, input, dirty: false, value: get(t) };
    // keep the line in view, above a phone's sheet
    if (S.pv) S.pv.stage.classList.add("qe-on");
    requestAnimationFrame(() => {
      place();
      const n = node || findNode();
      if (n && S.pv) {
        const r = n.getBoundingClientRect(), st = S.pv.stage.getBoundingClientRect();
        const phone = innerWidth <= 900;
        const want = phone ? 72 : Math.min(st.height * 0.35, 220);
        const off = r.top - st.top - want;
        if (phone || r.top < st.top + 20 || r.bottom > st.bottom - 40) S.pv.stage.scrollBy({ top: off, behavior: calm.matches ? "auto" : "smooth" });
      }
      input.focus({ preventScroll: true });
      if ("setSelectionRange" in input) { const n2 = input.value.length; try { input.setSelectionRange(n2, n2); } catch { /* */ } }
      if (long) autosize(input);
      mark();
    });
    setTimeout(() => document.addEventListener("pointerdown", outside, true));
  }

  function outside(e) {
    if (!S.qe) return document.removeEventListener("pointerdown", outside, true);
    if (S.qe.box.contains(e.target)) return;
    // a tap on another line of the page opens that one (the page's click handler does it)
    if (S.pv && S.pv.host.contains(e.target)) return;
    close();
  }

  function close() {
    document.removeEventListener("pointerdown", outside, true);
    const q = S.qe;
    S.qe = null;
    document.body.classList.remove("qe-open");
    if (S.pv) S.pv.stage.classList.remove("qe-on");
    if (S.pv && S.pv.qeMark) { S.pv.qeMark.remove(); S.pv.qeMark = null; }
    if (!q) return;
    q.box.remove();
    // the form shows the same section: draw it again so it holds what was typed on the page
    if (q.dirty && S.ui && S.section === q.t.section) RS.showSection(S.section, true);
  }

  /* The element on the redrawn page that shows the line being edited. */
  function findNode() {
    if (!S.qe || !S.pv) return null;
    const want = clean(get(S.qe.t));
    if (want.length < 2) return null;
    let best = null;
    for (const n of S.pv.draw.doc.querySelectorAll("*")) {
      const t = clean(n.textContent);
      if (t.includes(want) && t.length <= want.length + 60 && (!best || t.length <= clean(best.textContent).length)) best = n;
    }
    return best;
  }

  function mark() {
    if (!S.qe || !S.pv) return;
    const n = findNode();
    if (!S.pv.qeMark) { S.pv.qeMark = el("div.qe-mark"); S.pv.sheet.append(S.pv.qeMark); }
    const m = S.pv.qeMark;
    if (!n) { m.hidden = true; return; }
    const r = n.getBoundingClientRect(), s = S.pv.sheet.getBoundingClientRect();
    m.hidden = false;
    m.style.left = r.left - s.left - 4 + "px";
    m.style.top = r.top - s.top - 3 + "px";
    m.style.width = r.width + 8 + "px";
    m.style.height = r.height + 6 + "px";
  }

  /* Desktop: next to the line (below it, or above when there is no room); phones: a sheet at the bottom (CSS). */
  function place() {
    if (!S.qe || innerWidth <= 900) return;
    const n = findNode(), box = S.qe.box;
    const w = Math.min(440, innerWidth - 24);
    box.style.width = w + "px";
    const r = n ? n.getBoundingClientRect() : S.pv.stage.getBoundingClientRect();
    const h = box.offsetHeight;
    box.style.left = Math.max(12, Math.min(r.left, innerWidth - w - 12)) + "px";
    box.style.top = (r.bottom + 10 + h < innerHeight - 8 ? r.bottom + 10 : Math.max(8, r.top - h - 10)) + "px";
  }

  // ------------------------------------------------------------ moving sections on the page
  function toggleArrange(on) {
    if (!S.pv) return;
    const def = tplDef(S.doc.design.template);
    on = on == null ? !S.pv.arrangeOn : on;
    if (on && !def.frame) {
      toast("This design keeps its own order. The newer designs (Portrait, Director, ATS plain…) let you move sections.");
      return;
    }
    if (on && S.viewing) return;
    close(true);
    S.pv.arrangeOn = on;
    S.pv.arrange.setAttribute("aria-pressed", String(on));
    S.pv.arrange.classList.toggle("on", on);
    S.pv.arrange.querySelector("span").textContent = on ? "Done moving" : "Move sections";
    if (on) toast("Drag a section by its label, or use its arrows");
    RS.layoutPreview();
  }

  function arrangeLayer() {
    if (!S.pv) return;
    const old = S.pv.arrLayer;
    if (old) old.remove();
    S.pv.arrLayer = null;
    if (!S.pv.arrangeOn || !S.doc) return;
    const def = tplDef(S.doc.design.template);
    if (!def.frame) { S.pv.arrangeOn = false; S.pv.arrange.classList.remove("on"); return; }
    const slotOf = {};
    for (const c of Resume.plan(def, Resume.tidy(S.doc.resume), S.doc.design)) slotOf[c.key] = c;
    const secs = [...S.pv.draw.doc.querySelectorAll("section.sec[data-sec]")].filter((n) => slotOf[n.dataset.sec]);
    const layer = el("div.arr-layer");
    const s = S.pv.sheet.getBoundingClientRect();
    const boxes = secs.map((n) => {
      const key = n.dataset.sec, c = slotOf[key], r = n.getBoundingClientRect();
      const same = secs.filter((x) => slotOf[x.dataset.sec].slot === c.slot), i = same.indexOf(n);
      const up = same[i - 1], down = same[i + 1];
      const chip = el("div.arr-chip", {},
        el("span.arr-grip", { attrs: { title: "Drag to move" } }, icon("grip")), el("b", { text: c.title }),
        el("button.arr-btn", { type: "button", disabled: !up, attrs: { "aria-label": "Move " + c.title + " up", title: "Up" },
          on: { click: () => RS.moveSection(key, up.dataset.sec, false, c.slot) } }, icon("up")),
        el("button.arr-btn", { type: "button", disabled: !down, attrs: { "aria-label": "Move " + c.title + " down", title: "Down" },
          on: { click: () => RS.moveSection(key, down.dataset.sec, true, c.slot) } }, icon("down")));
      const box = el("div.arr-box", { attrs: { "data-key": key } }, chip);
      box.style.left = r.left - s.left - 3 + "px";
      box.style.top = r.top - s.top - 3 + "px";
      box.style.width = r.width + 6 + "px";
      box.style.height = r.height + 6 + "px";
      chip.querySelector(".arr-grip").addEventListener("pointerdown", (e) => drag(e, key, box, chip));
      chip.querySelector("b").addEventListener("pointerdown", (e) => drag(e, key, box, chip));
      return { key, slot: c.slot, box };
    });
    layer.append(...boxes.map((b) => b.box));
    S.pv.sheet.append(layer);
    S.pv.arrLayer = layer;
    S.pv.arrBoxes = boxes;
  }

  function drag(e, key, box, chip) {
    e.preventDefault();
    const line = el("div.arr-line");
    S.pv.arrLayer.append(line);
    box.classList.add("dragging");
    const ghost = el("div.arr-ghost", { text: chip.querySelector("b").textContent });
    document.body.append(ghost);
    let drop = null, scroll = 0;
    const move = (ev) => {
      ghost.style.left = ev.clientX + 12 + "px";
      ghost.style.top = ev.clientY + 12 + "px";
      const s = S.pv.sheet.getBoundingClientRect();
      let best = null, dist = Infinity;
      for (const b of S.pv.arrBoxes) {
        if (b.key === key) continue;
        const r = b.box.getBoundingClientRect();
        const inCol = ev.clientX >= r.left - 20 && ev.clientX <= r.right + 20;
        const d = (inCol ? 0 : 1e5) + (ev.clientY < r.top ? r.top - ev.clientY : ev.clientY > r.bottom ? ev.clientY - r.bottom : 0);
        if (d < dist) { dist = d; best = { b, r, after: ev.clientY > r.top + r.height / 2 }; }
      }
      drop = best;
      line.hidden = !best;
      if (best) {
        line.style.left = best.r.left - s.left + "px";
        line.style.width = best.r.width + "px";
        line.style.top = (best.after ? best.r.bottom : best.r.top) - s.top - 2 + "px";
      }
      const st = S.pv.stage.getBoundingClientRect();
      scroll = ev.clientY < st.top + 50 ? -12 : ev.clientY > st.bottom - 50 ? 12 : 0;
    };
    const tick = setInterval(() => { if (scroll) S.pv.stage.scrollTop += scroll; }, 16);
    const up = () => {
      clearInterval(tick);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      ghost.remove();
      line.remove();
      box.classList.remove("dragging");
      if (drop) RS.moveSection(key, drop.b.key, drop.after, drop.b.slot);
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    move(e);
  }

  RS.pvHooks.push(() => { if (S.qe) { mark(); place(); } }, arrangeLayer);
  addEventListener("resize", () => place());
  addEventListener("hashchange", () => close(true));

  Object.assign(RS, { quickEdit, closeQuickEdit: close, toggleArrange });
})();
