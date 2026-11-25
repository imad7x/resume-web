/* W4: the resume as a Word file (.docx), for job sites and recruiters that ask for Word.
 *
 *   RS.docxOf(doc) -> Blob      one column, real headings, real bullets, dates on a right tab: what an applicant
 *                               tracking system reads best, and easy to edit in Word, Google Docs or LibreOffice.
 *
 * The sections, their order, headings and hidden ones follow the version's design (Resume.plan), with the main column
 * first. Written here, on this device: a small zip (stored, no compression) of five XML parts. */
(function () {
  "use strict";
  const RS = window.RS = window.RS || {};

  // ------------------------------------------------------------------ zip
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) {
    const enc = new TextEncoder(), parts = [], dir = [];
    let off = 0;
    const u16 = (v) => [v & 255, (v >>> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    for (const [name, text] of files) {
      const data = enc.encode(text), nm = enc.encode(name), crc = crc32(data);
      const common = [...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nm.length), ...u16(0)];
      const local = new Uint8Array([...u32(0x04034b50), ...common]);
      parts.push(local, nm, data);
      dir.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...common, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nm);
      off += local.length + nm.length + data.length;
    }
    const size = dir.reduce((n, p) => n + p.length, 0);
    const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(size), ...u32(off), ...u16(0)]);
    return new Blob([...parts, ...dir, end], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  }

  // ------------------------------------------------------------ document
  const x = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]))
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
  const plain = (s) => { const t = document.createElement("textarea"); t.innerHTML = String(s || ""); return t.value; };   // render.js escapes dates
  /* Text with **bold** and *italic* as Word runs (bold first, as render.js md() does). */
  function runs(text, base) {
    const r = (t, b, i) => t ? `<w:r><w:rPr>${base || ""}${b ? "<w:b/>" : ""}${i ? "<w:i/>" : ""}</w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>` : "";
    const italic = (s) => {
      const out = [], re = /(^|[\s(])\*(\S(?:[^*]*\S)?)\*(?=$|[\s).,;:!?])/g;
      let last = 0, m;
      while ((m = re.exec(s))) { out.push(r(s.slice(last, m.index) + m[1]), r(m[2], false, true)); last = re.lastIndex; }
      return out.join("") + r(s.slice(last));
    };
    return String(text || "").split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 ? r(part, true) : italic(part))).join("");
  }
  const P = (inner, ppr) => `<w:p>${ppr ? `<w:pPr>${ppr}</w:pPr>` : ""}${inner}</w:p>`;
  const para = (text, style) => P(runs(text), style ? `<w:pStyle w:val="${style}"/>` : "");
  const bullet = (text) => P(runs(text), `<w:pStyle w:val="ListBullet"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>`);

  function body(doc) {
    const R = window.Resume, r = R.tidy(doc.resume), b = r.basics, design = doc.design || {};
    const paper = design.paper === "letter" ? { w: 12240, h: 15840 } : { w: 11906, h: 16838 };
    const margin = 1000, tab = paper.w - 2 * margin;
    // what fits a right tab: the title on the left, the dates on the right
    const line = (left, right, style) => P(runs(left, style === "b" ? "<w:b/>" : "") + (right ? `<w:r><w:tab/><w:t xml:space="preserve">${x(right)}</w:t></w:r>` : ""),
      `<w:pStyle w:val="${style === "b" ? "ItemTitle" : "ItemSub"}"/><w:tabs><w:tab w:val="right" w:pos="${tab}"/></w:tabs>`);
    const out = [];
    out.push(para(b.name || "Your name", "Title"));
    if (b.label) out.push(para(b.label, "Subtitle"));
    const contact = R.h.contacts(b).map((c) => plain(c.text)).filter(Boolean);
    if (contact.length) out.push(para(contact.join("  |  "), "Contact"));

    const def = (R.templates || {})[design.template] || {};
    const slots = def.slots || { main: [] }, names = Object.keys(slots);
    const main = names.find((n) => slots[n].includes("work")) || names[0];
    const planned = R.plan(def.slots ? def : { slots: { main: [] }, titles: def.titles }, r, design);
    const order = planned.filter((c) => c.slot === main).concat(planned.filter((c) => c.slot !== main));
    const summary = order.findIndex((c) => c.key === "summary");
    if (summary > 0) order.unshift(order.splice(summary, 1)[0]);

    for (const c of order) {
      const key = c.key, part = [];
      if (key === "contact") continue;
      if (key === "summary") { if (b.summary) part.push(para(b.summary)); }
      else if (key === "skills") {
        for (const g of r.skills) {
          const words = (g.keywords || []).join(", ");
          if (g.name || words) part.push(P((g.name ? runs(g.name + (words ? ": " : ""), "<w:b/>") : "") + runs(words)));
        }
      } else if (key === "interests") {
        const all = r.interests.map((i) => (i.keywords.length ? i.name + ": " + i.keywords.join(", ") : i.name)).filter(Boolean);
        if (all.length) part.push(para(all.join(" · ")));
      } else if (key === "personal") {
        for (const f of b.personal) if (f.label || f.value) part.push(P(runs(f.label + ": ", "<w:b/>") + runs(f.value)));
      } else if (key === "declaration") {
        const d = r.declaration;
        if (d.text) {
          part.push(para(d.text));
          const pd = [d.place && "Place: " + d.place, d.date && "Date: " + d.date].filter(Boolean).join("    ");
          part.push(line(pd, b.name));
        }
      } else if (key.startsWith("custom:")) {
        const cs = r.custom.find((s) => "custom:" + s.id === key);
        if (cs && cs.kind === "text") for (const p of cs.text.split(/\n\s*\n/)) { if (p.trim()) part.push(para(p.trim())); }
        else if (cs && cs.kind === "list") for (const l of cs.lines) part.push(bullet(l));
        else part.push(...items(r, key));
      } else part.push(...items(r, key));
      if (part.length) out.push(para(c.title, "Heading1"), ...part);
    }
    return { xml: out.join(""), paper, margin };

    function items(res, key) {
      const list = R.h.items(res, key), out2 = [];
      for (const it of list) {
        const title = plain(it.title), sub = plain([it.sub, it.where, it.note].filter(Boolean).join(", "));
        const when = plain(it.when);
        if (title || when) out2.push(line(title, when, "b"));
        if (sub) out2.push(line(sub, "", "s"));
        if (it.text) out2.push(para(plain(it.text)));
        for (const p of it.points || []) out2.push(bullet(plain(p)));
        for (const l of it.lines || []) out2.push(para(plain(l)));
        if ((it.tags || []).length) out2.push(para(it.tags.map(plain).join(", ")));
      }
      return out2;
    }
  }

  function docxOf(doc) {
    const { xml, paper, margin } = body(doc);
    const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
    const font = '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/>';
    const style = (id, name, ppr, rpr, extra) => `<w:style w:type="paragraph" w:styleId="${id}"${extra || ""}><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
    const files = [
      ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>`],
      ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`],
      ["word/_rels/document.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>`],
      ["word/styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr>${font}<w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>`
        + `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>`
        + style("Title", "Title", '<w:spacing w:after="0"/>', '<w:b/><w:sz w:val="40"/><w:szCs w:val="40"/>')
        + style("Subtitle", "Subtitle", '<w:spacing w:after="40"/>', '<w:color w:val="444444"/><w:sz w:val="24"/>')
        + style("Contact", "Contact", '<w:spacing w:after="120"/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="6" w:color="999999"/></w:pBdr>', '<w:sz w:val="19"/>')
        + style("Heading1", "heading 1", '<w:keepNext/><w:spacing w:before="220" w:after="80"/><w:outlineLvl w:val="0"/>', '<w:b/><w:caps/><w:color w:val="1F3864"/><w:sz w:val="23"/>')
        + style("ItemTitle", "Item title", '<w:keepNext/><w:spacing w:before="120" w:after="0"/>', '')
        + style("ItemSub", "Item details", '<w:keepNext/><w:spacing w:after="40"/>', '<w:i/><w:color w:val="444444"/>')
        + style("ListBullet", "List Bullet", '<w:spacing w:after="30"/><w:ind w:left="360" w:hanging="240"/>', '')
        + `</w:styles>`],
      ["word/numbering.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="240"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`],
      ["word/document.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${xml}<w:sectPr><w:pgSz w:w="${paper.w}" w:h="${paper.h}"/><w:pgMar w:top="${margin}" w:right="${margin}" w:bottom="${margin}" w:left="${margin}" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>`],
    ];
    return zip(files);
  }

  /* Download it: "<Name> Resume.docx" (in the app, the phone's "Save to" picker takes it). */
  function downloadDocx(doc) {
    const name = ((doc.resume.basics || {}).name || "").replace(/[\\/:*?"<>|]+/g, " ").trim();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(docxOf(doc));
    a.download = (name ? name + " " : "") + "Resume.docx";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    RS.toast && RS.toast(RS.ANDROID ? "Pick where to save the Word file" : "Word file downloaded");
  }

  Object.assign(RS, { docxOf, downloadDocx });
})();
