/* Builder: for engineers and makers. Monospace headings and dates, a slim accent bar on the left of
 * the page, skills as chips and tools under each project. Plain structure: reads well in ATS. */
Resume.template({
  id: "builder", name: "Builder", order: 24,
  description: "For engineers: monospace headings and dates, skill chips, tools under projects",
  width: 794, accent: "#0f766e", fonts: { head: "JetBrains Mono", body: "Inter" }, dateFmt: "num", skills: "chips",
  tags: ["simple", "ats"], ats: "high", example: "engineer",
  slots: { main: ["summary", "skills", "work", "projects", "education", "certificates", "awards", "publications", "languages", "volunteer", "references", "interests", "personal", "declaration"] },
  own: ["contact"], titles: { summary: "About", skills: "Stack" },
  options: { header: [["center", "Centred"], ["band", "Colour band"]] },
  css: `
    .doc { font-size: 11.6px; line-height: 1.55; color: #1f2933; }
    .doc::before { content: ""; top: 0; bottom: 0; left: 0; width: 7px; background: var(--accent); }
    .page { padding-inline: calc(50px * var(--pad)) calc(46px * var(--pad)); }
    .top { padding-bottom: 12px; border-bottom: 1px dashed #c3ccd5; }
    h1 { font-family: var(--font-body); font-size: 29px; font-weight: 800; letter-spacing: -.02em; color: #0b1218; line-height: 1.1; }
    .label { font-family: var(--font-head); font-size: 12px; color: var(--accent); margin-top: 6px; }
    .cts { display: flex; flex-wrap: wrap; gap: 3px 16px; margin-top: 10px; font-size: 11px; color: #4a5561; }
    .cts span { display: inline-flex; align-items: center; gap: 6px; }
    .cts .ico { width: 11px; height: 11px; color: var(--accent); }
    h2 { font-size: 12px; font-weight: 700; color: #0b1218; letter-spacing: .02em; margin-bottom: calc(8px * var(--sp)); }
    h2::before { content: "## "; color: var(--accent); }
    .sec, .sec:first-child { margin-top: calc(17px * var(--sp)); }
    .t { color: #0b1218; }
    .sub { color: var(--accent); font-weight: 600; }
    .when { font-family: var(--font-head); font-size: 10.5px; color: #5d6873; }
    .where { font-size: 10.8px; color: #5d6873; }
    .tags { margin-top: 5px; }
    .tags span { font-family: var(--font-head); font-size: 10px; padding: 1px 7px; border-radius: 4px; background: color-mix(in srgb, var(--accent) 9%, #fff); color: #134e4a; }
    .grp { display: flex; gap: 10px; align-items: baseline; } .grp b { flex: 0 0 18%; font-family: var(--font-head); font-size: 10.5px; font-weight: 600; }
    .grp .tags { margin-top: 0; }
    .pts li::marker { content: "▸ "; color: var(--accent); }
    .doc.hd-center .cts { justify-content: center; }
  `,
  frame(r, h, slot) {
    const b = r.basics;
    return `<div class="page col">
      <header class="top"><h1>${h.esc(b.name)}</h1>${b.label ? `<div class="label">${h.esc(b.label)}</div>` : ""}
        <div class="cts">${h.contacts(b).map((c) => `<span>${h.icon(c.kind)}${h.link(c, c.text)}</span>`).join("")}</div></header>
      ${slot.main}
    </div>`;
  },
});
