/* Heritage: a traditional serif page. The name in spaced capitals, small-capital headings between
 * fine rules with a diamond, justified text. For law, academia, finance and the civil services. */
Resume.template({
  id: "heritage", name: "Heritage", order: 23,
  description: "Traditional serif: spaced capitals, small-capital headings between fine rules",
  width: 794, accent: "#5b3a24", fonts: { head: "EB Garamond", body: "EB Garamond" }, dateFmt: "long", dateSep: " – ",
  tags: ["simple", "ats", "academic"], ats: "high", example: "lawyer", skills: "groups", joiner: ", ",
  slots: { main: ["summary", "work", "education", "publications", "awards", "certificates", "skills", "languages", "projects", "volunteer", "references", "interests", "personal", "declaration"] },
  own: ["contact"], titles: { summary: "Profile" },
  css: `
    .doc { font-size: 13.4px; line-height: 1.45; color: #1d1a17; }
    .page { padding-inline: calc(64px * var(--pad)); }
    .top { text-align: center; }
    h1 { font-size: 30px; font-weight: 500; letter-spacing: .2em; text-transform: uppercase; color: #1d1a17; }
    .label { font-style: italic; font-size: 15px; margin-top: 4px; color: var(--accent); }
    .cts { margin-top: 8px; font-size: 12.4px; }
    .cts span + span::before { content: "  ·  "; white-space: pre; color: var(--accent); }
    h2 { display: flex; align-items: center; gap: 12px; font-size: 15px; font-weight: 500; font-variant: small-caps; letter-spacing: .12em; color: var(--accent);
      margin-bottom: calc(8px * var(--sp)); }
    h2::before, h2::after { content: ""; flex: 1; height: 1px; background: #b9a999; }
    .sec, .sec:first-child { margin-top: calc(18px * var(--sp)); }
    .item { margin-top: calc(10px * var(--sp)); }
    .t { font-weight: 600; }
    .sub { font-style: italic; }
    .when { font-style: italic; color: #5e554c; }
    .text, .pts li { text-align: justify; hyphens: auto; }
    .grp { display: flex; gap: 10px; } .grp b { flex: 0 0 26%; font-weight: 600; }
  `,
  frame(r, h, slot) {
    const b = r.basics;
    return `<div class="page col">
      <header class="top"><h1>${h.esc(b.name)}</h1>${b.label ? `<div class="label">${h.esc(b.label)}</div>` : ""}
        <div class="cts">${h.contacts(b).map((c) => `<span>${h.link(c, c.text)}</span>`).join("")}</div></header>
      ${slot.main}
    </div>`;
  },
});
