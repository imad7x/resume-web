/* Mentor: warm and readable, made for teachers, trainers and counsellors. A tinted box for the
 * profile, short accent rules under headings, subjects and skills in two columns. */
Resume.template({
  id: "mentor", name: "Mentor", order: 27,
  description: "Teachers and trainers: tinted profile box, warm headings, skills in two columns",
  width: 794, accent: "#b45309", fonts: { head: "Poppins", body: "Lato" }, dateFmt: "short", skills: "lines",
  tags: ["simple", "ats", "india"], ats: "high", example: "teacher",
  slots: { main: ["summary", "work", "education", "skills", "certificates", "awards", "projects", "languages", "volunteer", "references", "interests", "personal", "declaration"] },
  own: ["contact"], titles: { summary: "Teaching profile", skills: "Subjects and skills" },
  options: { header: [["center", "Centred"], ["band", "Colour band"], ["rule", "Thick rule"]] },
  css: `
    .doc { font-size: 12.1px; line-height: 1.55; color: #2f2a25; }
    .page { padding-inline: calc(50px * var(--pad)); }
    .top { display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; padding-bottom: 12px; }
    h1 { font-size: 30px; font-weight: 600; color: #231e1a; line-height: 1.1; }
    .label { font-size: 13.5px; color: var(--accent); font-weight: 600; margin-top: 4px; }
    .cts { text-align: right; font-size: 11.2px; line-height: 1.6; color: #5a5148; }
    .sec-summary .text { background: color-mix(in srgb, var(--accent) 8%, #fff); border-radius: 8px; padding: 12px 16px; }
    h2 { font-size: 14px; font-weight: 600; color: #231e1a; margin-bottom: calc(9px * var(--sp)); }
    h2::after { content: ""; display: block; width: 36px; height: 3px; border-radius: 2px; background: var(--accent); margin-top: 5px; }
    .sec, .sec:first-child { margin-top: calc(18px * var(--sp)); }
    .t { color: #231e1a; }
    .sub { color: var(--accent); font-weight: 600; }
    .when, .where { color: #7a6f64; font-size: 11px; }
    .sec-skills { columns: 2; column-gap: 30px; }
    .sec-skills .head { column-span: all; }
    .sec-skills .grp { break-inside: avoid; }
    .plain li { padding-left: 14px; position: relative; }
    .plain li::before { content: ""; position: absolute; left: 2px; top: .62em; width: 5px; height: 5px; border-radius: 50%; background: var(--accent); }
    .sign b { border-top: 1px solid #2f2a25; padding-top: 4px; min-width: 170px; text-align: center; }
    .doc.hd-center .cts { text-align: center; }
  `,
  frame(r, h, slot) {
    const b = r.basics;
    return `<div class="page col">
      <header class="top"><div><h1>${h.esc(b.name)}</h1>${b.label ? `<div class="label">${h.esc(b.label)}</div>` : ""}</div>
        <div class="cts">${h.contacts(b).map((c) => `<div>${h.link(c, c.text)}</div>`).join("")}</div></header>
      ${slot.main}
    </div>`;
  },
});
