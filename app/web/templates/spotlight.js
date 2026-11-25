/* Spotlight: a colour block across the top with a large round photo sitting on its edge, the name
 * centred beneath, then two balanced columns. For creative and customer-facing roles. */
Resume.template({
  id: "spotlight", name: "Spotlight", order: 26,
  description: "Colour block with a big round photo on its edge, name centred, two balanced columns",
  width: 794, accent: "#9f3a50", fonts: { head: "Raleway", body: "Nunito Sans" }, dateFmt: "year", skills: "bars",
  tags: ["photo", "creative"], ats: "low", example: "creative",
  slots: { side: ["contact", "skills", "languages", "education", "certificates", "interests", "personal"],
    main: ["summary", "work", "projects", "awards", "volunteer", "publications", "references"] },
  titles: { summary: "Hello", contact: "Get in touch" },
  css: `
    .doc { font-size: 11.6px; line-height: 1.55; color: #3a3236; }
    .doc::before { content: ""; top: 0; left: 0; right: 0; height: 128px; background: var(--accent); }
    .hero { position: relative; text-align: center; padding: 58px calc(40px * var(--pad)) 0; }
    .hero .photo, .hero .photo.initials { width: 140px; height: 140px; margin: 0 auto; border-radius: 50%; border: 6px solid var(--paper, #fff);
      background: color-mix(in srgb, var(--accent) 15%, #fff); color: var(--accent); font-size: 42px; }
    h1 { font-size: 30px; font-weight: 700; letter-spacing: .06em; color: #241d20; margin-top: 12px; }
    .label { font-size: 12.5px; letter-spacing: .26em; text-transform: uppercase; color: var(--accent); margin-top: 4px; }
    .cols { display: flex; gap: 0; }
    .side { width: 36%; flex: none; padding-inline: calc(38px * var(--pad)) calc(22px * var(--pad)); }
    .main { flex: 1; min-width: 0; padding-inline: calc(26px * var(--pad)) calc(38px * var(--pad)); border-left: 1px solid #eadfe2; }
    h2 { font-size: 15px; font-weight: 700; color: var(--accent); margin-bottom: calc(9px * var(--sp)); }
    .sec, .sec:first-child { margin-top: calc(18px * var(--sp)); }
    .col > .sec:first-child { margin-top: 0; }
    .t { color: #241d20; }
    .sub { color: var(--accent); font-weight: 600; }
    .when { font-weight: 700; color: #8a7d82; font-size: 10.8px; }
    .c .ico { color: var(--accent); }
    .skill > span:first-child { flex-basis: 50%; }
    .bar { color: var(--accent); }
    .side .row1, .side .row2 { display: block; } .side .when { display: block; }
    .fact { flex-direction: column; gap: 0; } .fact b { flex: none; }
  `,
  frame(r, h, slot) {
    const b = r.basics;
    return `
      <header class="hero">${h.avatar(b)}<h1>${h.esc(b.name)}</h1>${b.label ? `<div class="label">${h.esc(b.label)}</div>` : ""}</header>
      <div class="cols"><aside class="side col">${slot.side}</aside><main class="main col">${slot.main}</main></div>`;
  },
});
