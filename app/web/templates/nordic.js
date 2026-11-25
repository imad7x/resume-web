/* Nordic: quiet and airy. Headings sit in a narrow left column beside their section, generous
 * white space, one accent for the headline. Reads well in application systems. */
Resume.template({
  id: "nordic", name: "Nordic", order: 20,
  description: "Airy and calm: headings in a narrow left column, lots of white space",
  width: 794, accent: "#2f6f8f", fonts: { head: "Inter", body: "Inter" }, dateFmt: "short",
  tags: ["simple", "ats"], ats: "high", example: "designer", skills: "groups", joiner: ", ",
  slots: { main: ["summary", "work", "projects", "education", "skills", "certificates", "languages", "awards", "volunteer", "references", "interests", "personal", "declaration"] },
  own: ["contact"], titles: { summary: "Profile" },
  options: { header: [["center", "Centred"], ["rule", "Thick rule"]] },
  css: `
    .doc { font-size: 11.7px; line-height: 1.6; color: #2a3138; }
    .page { padding-inline: calc(56px * var(--pad)); }
    .top { padding-bottom: 18px; border-bottom: 1px solid #dfe4e8; }
    h1 { font-size: 34px; font-weight: 400; letter-spacing: -.02em; color: #14191e; line-height: 1.1; }
    .label { font-size: 14px; color: var(--accent); margin-top: 6px; }
    .cts { display: flex; flex-wrap: wrap; gap: 2px 18px; margin-top: 12px; font-size: 11px; color: #5b6570; }
    .sec { display: grid; grid-template-columns: 128px 1fr; column-gap: 26px; }
    .sec, .sec:first-child { margin-top: calc(22px * var(--sp)); }
    .sec > * { grid-column: 2; }
    .sec > .head { grid-column: 1; grid-row: 1 / span 40; margin: 0; padding-top: 1px; font-family: var(--font-body);
      font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: #8a949e; }
    .head + .item, .head + .grp, .head + * { margin-top: 0; }
    .t { font-weight: 600; color: #14191e; }
    .sub { color: #4a545e; }
    .when, .where { color: #8a949e; font-size: 11px; }
    .grp { display: grid; grid-template-columns: 30% 1fr; gap: 12px; }
    .grp b { font-weight: 600; }
    .grp > span:first-child { grid-column: 1 / -1; }
    .pts li::marker { color: var(--accent); }
    .doc.hd-center .cts { justify-content: center; }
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
