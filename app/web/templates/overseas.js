/* Overseas: the format Gulf and overseas employers expect. A passport-style photo, a strip with
 * nationality, passport and visa details, then experience by country and project, skills, education
 * and certifications. */
Resume.template({
  id: "overseas", name: "Overseas", order: 9,
  description: "Gulf and overseas jobs: passport photo, nationality and visa strip, roles by site",
  width: 794, accent: "#0f4c5c", fonts: { head: "Montserrat", body: "Lato" }, dateFmt: "short",
  tags: ["photo", "india"], ats: "medium", example: "gulf", skills: "groups",
  slots: { main: ["summary", "work", "skills", "education", "certificates", "languages", "projects", "references", "declaration"] },
  own: ["contact", "personal"], titles: { summary: "Professional summary", work: "Work experience", skills: "Key skills", certificates: "Licences and certifications" },
  options: { header: [["band", "Colour band"], ["rule", "Thick rule"]] },
  css: `
    .doc { font-size: 11.9px; line-height: 1.5; color: #1e293b; }
    .page { padding-inline: calc(46px * var(--pad)); }
    .top { display: flex; gap: 22px; align-items: center; padding-bottom: 14px; border-bottom: 2px solid var(--accent); }
    .top .id { flex: 1; min-width: 0; }
    .top .photo { width: 104px; height: 128px; border-radius: 4px; flex: none; order: 2; }
    h1 { font-size: 27px; font-weight: 700; color: var(--accent); line-height: 1.15; letter-spacing: .01em; }
    .label { font-family: var(--font-head); font-size: 13px; font-weight: 600; color: #334155; margin-top: 3px; text-transform: uppercase; letter-spacing: .06em; }
    .cts { display: flex; flex-wrap: wrap; gap: 3px 16px; margin-top: 9px; font-size: 11.2px; }
    .cts span { display: inline-flex; align-items: center; gap: 6px; }
    .cts .ico { width: 11px; height: 11px; color: var(--accent); }
    .strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; margin-top: 12px; background: color-mix(in srgb, var(--accent) 25%, #fff);
      border: 1px solid color-mix(in srgb, var(--accent) 25%, #fff); border-radius: 6px; overflow: hidden; }
    .strip div { background: color-mix(in srgb, var(--accent) 6%, #fff); padding: 6px 10px; }
    .strip b { display: block; font-size: 9.5px; letter-spacing: .08em; text-transform: uppercase; color: #64748b; font-weight: 700; }
    h2 { font-size: 13px; font-weight: 700; letter-spacing: .07em; text-transform: uppercase; color: var(--accent); padding-bottom: 4px;
      border-bottom: 1px solid color-mix(in srgb, var(--accent) 30%, #fff); margin-bottom: calc(9px * var(--sp)); }
    .sec, .sec:first-child { margin-top: calc(17px * var(--sp)); }
    .t { color: #0f172a; font-size: 12.5px; }
    .sub { font-weight: 700; color: #334155; }
    .where { color: var(--accent); font-weight: 600; }
    .when { color: #475569; font-weight: 600; }
    .grp { display: flex; gap: 10px; }
    .grp b { flex: 0 0 24%; display: block; }
    .sign b { border-top: 1px solid #1e293b; padding-top: 4px; min-width: 170px; text-align: center; }
    .doc.hd-band .top .label { opacity: .9; }
    .doc.hd-band .strip { margin-top: 14px; }
  `,
  frame(r, h, slot) {
    const b = r.basics;
    const strip = b.personal.slice(0, 8).map((f) => `<div><b>${h.esc(f.label)}</b>${h.esc(f.value)}</div>`).join("");
    return `<div class="page col">
      <header class="top">${h.photo(b)}<div class="id"><h1>${h.esc(b.name)}</h1>${b.label ? `<div class="label">${h.esc(b.label)}</div>` : ""}
        <div class="cts">${h.contacts(b).map((c) => `<span>${h.icon(c.kind)}${h.link(c, c.text)}</span>`).join("")}</div></div></header>
      ${strip ? `<div class="strip keep">${strip}</div>` : ""}
      ${slot.main}
    </div>`;
  },
});
