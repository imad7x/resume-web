/* Dense: for long careers that should still fit. Small type, a ruled side column for education,
 * skills and certificates, tight but even spacing in the main column. */
Resume.template({
  id: "dense", name: "Dense", order: 25,
  description: "Long careers on fewer pages: small type, ruled side column, tight even spacing",
  width: 794, accent: "#334155", fonts: { head: "IBM Plex Sans", body: "IBM Plex Sans" }, dateFmt: "short", skills: "lines",
  tags: ["sidebar", "compact"], ats: "medium", example: "federal",
  slots: { main: ["summary", "work", "projects", "volunteer", "publications", "references", "declaration"],
    side: ["contact", "skills", "education", "certificates", "languages", "awards", "interests", "personal"] },
  titles: { summary: "Summary" },
  options: { swap: true },
  css: `
    .doc { display: flex; font-size: 10.9px; line-height: 1.42; color: #1e293b; }
    .side { width: 30%; flex: none; padding-inline: calc(30px * var(--pad)) calc(16px * var(--pad)); border-right: 1px solid #cbd5e1; }
    .main { flex: 1; min-width: 0; padding-inline: calc(20px * var(--pad)) calc(32px * var(--pad)); }
    .name { margin-bottom: calc(14px * var(--sp)); }
    h1 { font-size: 23px; font-weight: 700; color: #0f172a; line-height: 1.1; }
    .label { font-size: 12px; color: var(--accent); font-weight: 600; margin-top: 3px; }
    h2 { font-size: 10.5px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--accent);
      padding: 2px 0 3px; border-bottom: 1.5px solid var(--accent); margin-bottom: calc(6px * var(--sp)); }
    .sec, .sec:first-child { margin-top: calc(13px * var(--sp)); }
    .side .sec:first-child { margin-top: 0; }
    .item { margin-top: calc(8px * var(--sp)); }
    .t { color: #0f172a; }
    .sub { font-weight: 600; color: #334155; }
    .when, .where { font-size: 10.2px; color: #64748b; }
    .pts { padding-left: 13px; margin-top: 2px; }
    .pts li { margin-top: calc(1.5px * var(--sp)); }
    .side .row1, .side .row2 { display: block; }
    .side .when, .side .where { display: block; }
    .side .item { margin-top: calc(6px * var(--sp)); }
    .side .plain li { margin-top: 1px; }
    .side .grp b { font-size: 10.4px; margin-top: 4px; }
    .c { margin-top: 4px; gap: 7px; } .c .ico { width: 10px; height: 10px; color: var(--accent); }
    .fact { flex-direction: column; gap: 0; margin-top: 4px; } .fact b { flex: none; }
    .doc.swap { flex-direction: row-reverse; }
    .doc.swap .side { border-right: 0; border-left: 1px solid #cbd5e1; padding-inline: calc(16px * var(--pad)) calc(30px * var(--pad)); }
    .doc.swap .main { padding-inline: calc(32px * var(--pad)) calc(20px * var(--pad)); }
  `,
  frame(r, h, slot) {
    const b = r.basics;
    return `
      <aside class="side col">${slot.side}</aside>
      <main class="main col"><header class="name"><h1>${h.esc(b.name)}</h1>${b.label ? `<div class="label">${h.esc(b.label)}</div>` : ""}</header>${slot.main}</main>`;
  },
});
