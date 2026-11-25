/* Fresher: a modern first-job layout for Indian students. A tinted side column with an optional
 * photo, contact, skills and personal details; objective, education with scores, projects and
 * internships in the main column; the declaration at the end. */
Resume.template({
  id: "fresher", name: "Fresher", order: 8,
  description: "First job: tinted side column, education with scores up front, projects and internships",
  width: 794, accent: "#1d4e89", fonts: { head: "Poppins", body: "Lato" }, dateFmt: "short", skills: "chips",
  tags: ["photo", "sidebar", "india", "student"], ats: "medium", example: "fresher",
  slots: { side: ["contact", "skills", "languages", "personal", "interests"],
    main: ["summary", "education", "projects", "work", "certificates", "awards", "volunteer", "references", "declaration"] },
  titles: { summary: "Career objective", work: "Internships", awards: "Achievements", personal: "Personal details", skills: "Skills" },
  options: { swap: true },
  css: `
    .doc { display: flex; font-size: 11.8px; line-height: 1.5; color: #1f2937; }
    .doc::before { content: ""; top: 0; bottom: 0; left: 0; width: 33%; background: color-mix(in srgb, var(--accent) 8%, #fff); }
    .side { width: 33%; flex: none; padding-inline: calc(26px * var(--pad)) calc(20px * var(--pad)); }
    .main { flex: 1; min-width: 0; padding-inline: calc(30px * var(--pad)) calc(36px * var(--pad)); }
    .side .photo { width: 120px; height: 144px; border-radius: 10px; margin: 0 auto calc(20px * var(--sp)); }
    h1 { font-size: 30px; font-weight: 700; color: #0f172a; line-height: 1.1; letter-spacing: -.01em; }
    .label { color: var(--accent); font-weight: 600; font-size: 13.5px; margin-top: 4px; font-family: var(--font-head); }
    .hd { padding-bottom: calc(6px * var(--sp)); }
    h2 { display: flex; align-items: center; gap: 10px; font-size: 12.5px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--accent); }
    .main h2::after { content: ""; flex: 1; height: 1.5px; background: color-mix(in srgb, var(--accent) 28%, #fff); }
    .main .sec:first-child { margin-top: calc(18px * var(--sp)); }
    .side .sec { margin-top: calc(20px * var(--sp)); }
    .side .sec:first-of-type { margin-top: 0; }
    .c .ico { color: var(--accent); }
    .side .tags span { padding: 2px 8px; border-radius: 5px; background: #fff; border: 1px solid color-mix(in srgb, var(--accent) 24%, #fff); font-size: 11px; }
    .side .grp b { font-size: 11px; color: #334155; margin-bottom: 4px; }
    .t { color: #0f172a; }
    .sub { color: #475569; font-weight: 600; }
    .when, .where { color: #64748b; font-size: 11px; }
    .sec-education .where { color: var(--accent); font-weight: 700; }
    .fact { flex-direction: column; gap: 0; margin-top: 7px; }
    .fact b { flex: none; font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: .06em; }
    .tags { margin-top: 4px; }
    .main .tags span { font-size: 10.5px; color: #475569; }
    .main .tags span + span::before { content: "· "; }
    .sign b { border-top: 1px solid #1f2937; padding-top: 4px; min-width: 160px; text-align: center; }
    .doc.swap { flex-direction: row-reverse; }
    .doc.swap::before { left: auto; right: 0; }
    .doc.swap .main { padding-inline: calc(36px * var(--pad)) calc(30px * var(--pad)); }
    .doc.swap .side { padding-inline: calc(20px * var(--pad)) calc(26px * var(--pad)); }
  `,
  frame(r, h, slot) {
    const b = r.basics;
    return `
      <aside class="side col">${h.photo(b)}${slot.side}</aside>
      <main class="main col">
        <header class="hd"><h1>${h.esc(b.name)}</h1>${b.label ? `<div class="label">${h.esc(b.label)}</div>` : ""}</header>
        ${slot.main}
      </main>`;
  },
});
