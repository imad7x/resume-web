/* Metro: a full-width colour band with the name, photo and contact, then two columns: the story on
 * the left, skills and the short lists in a tinted column on the right. */
Resume.template({
  id: "metro", name: "Metro", order: 22,
  description: "Full-width colour band with photo, two columns, a tinted side column",
  width: 794, accent: "#123c69", fonts: { head: "Montserrat", body: "Lato" }, dateFmt: "short", skills: "chips",
  tags: ["photo", "sidebar"], ats: "medium", example: "marketing",
  slots: { main: ["summary", "work", "projects", "volunteer", "publications", "references"],
    side: ["skills", "education", "certificates", "languages", "awards", "interests", "personal"] },
  own: ["contact"], titles: { summary: "About" },
  options: { swap: true },
  css: `
    .doc { font-size: 11.6px; line-height: 1.55; color: #26303d; }
    .doc::before { content: ""; top: 0; bottom: 0; right: 0; width: 34%; background: color-mix(in srgb, var(--accent) 7%, #fff); }
    .band { position: relative; display: flex; align-items: center; gap: 24px; padding: 34px calc(40px * var(--pad)) 30px; background: var(--accent); color: #fff; }
    .band .photo { width: 104px; height: 104px; border-radius: 50%; border: 3px solid rgb(255 255 255 / .85); flex: none; }
    h1 { font-size: 32px; font-weight: 700; letter-spacing: .02em; line-height: 1.08; }
    .label { font-family: var(--font-head); font-size: 13px; letter-spacing: .18em; text-transform: uppercase; opacity: .88; margin-top: 6px; }
    .cts { display: flex; flex-wrap: wrap; gap: 4px 16px; margin-top: 12px; font-size: 11px; }
    .cts span { display: inline-flex; align-items: center; gap: 6px; }
    .cts .ico { width: 11px; height: 11px; opacity: .85; }
    .cols { display: flex; }
    .main { flex: 1; min-width: 0; padding-inline: calc(40px * var(--pad)) calc(28px * var(--pad)); }
    .side { width: 34%; flex: none; padding-inline: calc(24px * var(--pad)) calc(30px * var(--pad)); }
    h2 { font-size: 13px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--accent); margin-bottom: calc(10px * var(--sp)); }
    h2::after { content: ""; display: block; width: 32px; height: 3px; border-radius: 2px; background: var(--accent); margin-top: 6px; }
    .sec, .sec:first-child { margin-top: calc(20px * var(--sp)); }
    .col > .sec:first-child { margin-top: 0; }
    .t { color: #111a24; }
    .sub { color: var(--accent); font-weight: 700; }
    .when, .where { font-size: 10.8px; color: #6a7482; }
    .side .item { margin-top: calc(9px * var(--sp)); }
    .side .row1 { display: block; }
    .side .when { display: block; }
    .side .tags span { padding: 2px 8px; border-radius: 999px; background: #fff; border: 1px solid color-mix(in srgb, var(--accent) 22%, #fff); font-size: 10.8px; }
    .side .grp b { font-size: 11px; margin-bottom: 4px; }
    .fact { flex-direction: column; gap: 0; } .fact b { flex: none; }
    .doc.swap::before { right: auto; left: 0; }
    .doc.swap .cols { flex-direction: row-reverse; }
    .doc.swap .main { padding-inline: calc(28px * var(--pad)) calc(40px * var(--pad)); }
    .doc.swap .side { padding-inline: calc(30px * var(--pad)) calc(24px * var(--pad)); }
  `,
  frame(r, h, slot) {
    const b = r.basics;
    return `
      <header class="band">${h.photo(b)}<div><h1>${h.esc(b.name)}</h1>${b.label ? `<div class="label">${h.esc(b.label)}</div>` : ""}
        <div class="cts">${h.contacts(b).map((c) => `<span>${h.icon(c.kind)}${h.link(c, c.text)}</span>`).join("")}</div></div></header>
      <div class="cols"><main class="main col">${slot.main}</main><aside class="side col">${slot.side}</aside></div>`;
  },
});
