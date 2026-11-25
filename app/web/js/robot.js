/* W4 "What a robot reads": the text an applicant tracking system pulls out of this version's real PDF, and the details
 * that didn't come through (a name, an email, a job title, a skill, a point). Read on this device with pdf.js from the
 * PDF the builder makes anyway (the site's printer, or the phone in the app); nothing is kept. */
(function () {
  "use strict";
  const RS = window.RS = window.RS || {};
  const { S, el, btn, icon, toast, dialog } = RS;

  /* The PDF's text the plain way robots read it: each page's text runs in file order, a line break where pdf.js
   * marks one. No layout repair (the importer's), so what comes out mixed up here comes out mixed up there. */
  async function pdfText(buf) {
    const lib = await window.Importer.loadPdfjs();
    const pdf = await lib.getDocument({ data: buf, isEvalSupported: false, useSystemFonts: false, standardFontDataUrl: null, disableFontFace: true }).promise;
    const pages = [];
    for (let i = 1; i <= Math.min(pdf.numPages, 8); i++) {
      const tc = await (await pdf.getPage(i)).getTextContent();
      pages.push(tc.items.map((it) => it.str + (it.hasEOL ? "\n" : "")).join("").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim());
    }
    return { text: pages.join("\n\n"), pages: pdf.numPages };
  }

  const flat = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[*_`]/g, "").replace(/[^a-z0-9@.+#%&$€£₹]+/g, " ").trim();
  const digits = (s) => String(s || "").replace(/\D/g, "");
  const words = (s, n) => flat(s).split(" ").filter(Boolean).slice(0, n).join(" ");

  /* Every detail worth checking: [part, what, how to find it]. */
  function details(r) {
    const b = r.basics || {}, out = [];
    const add = (part, what, test) => { if (String(what || "").trim()) out.push({ part, what: String(what).trim(), test }); };
    const has = (t) => (hay) => hay.flat.includes(flat(t));
    add("Contact", b.name, has(b.name));
    add("Contact", b.email, (hay) => hay.flat.includes(flat(b.email)) || hay.flat.replace(/ /g, "").includes(flat(b.email).replace(/ /g, "")));
    if (digits(b.phone).length >= 6) add("Contact", b.phone, (hay) => hay.digits.includes(digits(b.phone).slice(-8)));
    for (const w of r.work || []) {
      add("Experience", w.position, has(w.position));
      add("Experience", w.name, has(w.name));
      const y = /^(\d{4})/.exec(w.startDate || "");
      if (y) add("Experience", `${y[1]} (${w.position || w.name || "a role"})`, (hay) => hay.flat.includes(y[1]));
      for (const h of (w.highlights || []).slice(0, 6)) add("Experience", h, (hay) => hay.flat.includes(words(h, 6)));
    }
    for (const e of r.education || []) { add("Education", e.institution, has(e.institution)); add("Education", e.studyType || e.area, has(e.studyType || e.area)); }
    for (const g of r.skills || []) for (const k of g.keywords || []) add("Skills", k, has(k));
    for (const p of r.projects || []) add("Projects", p.name, has(p.name));
    for (const c of r.certificates || []) add("Certifications", c.name, has(c.name));
    return out.filter((d) => flat(d.what));
  }

  async function openRobot() {
    await RS.flush();
    const doc = S.doc;
    toast("Making the PDF and reading it like a robot…");
    let got;
    try {
      const buf = await RS.pdfBytes(doc);
      got = await pdfText(new Uint8Array(buf));
    } catch (err) { toast("Couldn’t read the PDF: " + err.message); return; }
    const hay = { flat: flat(got.text), digits: digits(got.text) };
    const all = details(doc.resume), lost = all.filter((d) => !d.test(hay));
    const odd = (got.text.match(/[�-]/g) || []).length;
    const ok = all.length - lost.length;
    const tone = !got.text.trim() ? "low" : lost.length === 0 ? "good" : lost.length <= 2 ? "fair" : "low";
    const head = !got.text.trim()
      ? "No text came out of this PDF: a robot sees an empty page. That happens when text is drawn as a picture."
      : lost.length ? `${ok} of ${all.length} details came through. ${lost.length === 1 ? "This one didn’t" : "These didn’t"}:` : `All ${all.length} details came through.`;
    const body = el("div.robot", {},
      el("div.robot-top." + tone, {}, icon(tone === "good" ? "check" : "x"), el("p", { text: head })),
      lost.length ? el("ul.robot-lost", {}, lost.slice(0, 30).map((d) => el("li", {}, el("b", { text: d.part }),
        el("span", { text: d.what.length > 90 ? d.what.slice(0, 88) + "…" : d.what })))) : null,
      lost.length ? el("p.hint", { text: "A detail can go missing when it is drawn as a picture or icon, split across two columns, or written with unusual letters. An ATS-safe design or plain characters fix most of these." }) : null,
      odd ? el("p.hint", { text: `${odd} character${odd === 1 ? "" : "s"} came out as unreadable symbols.` }) : null,
      el("h3", { text: "The text, as read" }),
      el("pre.robot-text", { text: got.text.slice(0, 12000) || "(nothing)" }),
      el("p.hint", { text: `${got.pages} page${got.pages === 1 ? "" : "s"}. Read on this device from the same PDF you download; nothing is sent anywhere.` }));
    dialog({ title: "What a robot reads", text: "Job sites and applicant tracking systems read the text of your PDF, not its look.", body, wide: true, cancelLabel: "Close" });
  }

  Object.assign(RS, { openRobot, pdfText });
})();
