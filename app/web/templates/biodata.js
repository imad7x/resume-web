/* Marriage biodata: the one-page format families in India exchange. A framed page, the name in a
 * serif under a small ornament, personal details beside the photo, then about me, education,
 * profession, hobbies, family and more (sections of your own), and contact at the end. A kind of its own: not for jobs. */
Resume.template({
  id: "biodata", name: "Marriage biodata", order: 60,
  description: "Biodata for marriage: framed page, details beside the photo, family and contact",
  width: 794, accent: "#7a1f2b", fonts: { head: "Playfair Display", body: "Lato" }, dateFmt: "year",
  tags: ["photo", "india", "biodata"], ats: "low", example: "biodata", skills: "lines",
  slots: { main: ["summary", "education", "work", "interests", "languages"] },
  own: ["personal", "contact"],
  titles: { summary: "About me", work: "Profession", education: "Education", interests: "Hobbies and interests", contact: "Contact details",
    languages: "Languages known" },
  css: `
    .doc { font-size: 12.6px; line-height: 1.55; color: #2b2224; }
    .doc::before { content: ""; inset: 16px; border: 1.5px solid var(--accent); border-radius: 4px;
      box-shadow: inset 0 0 0 4px var(--paper, #fff), inset 0 0 0 5px color-mix(in srgb, var(--accent) 55%, #fff); }
    .page { padding-inline: calc(62px * var(--pad)); }
    .top { text-align: center; padding-top: 4px; }
    .orn { display: flex; align-items: center; justify-content: center; gap: 10px; color: var(--accent); }
    .orn::before, .orn::after { content: ""; width: 70px; height: 1px; background: currentColor; }
    .orn i { width: 9px; height: 9px; transform: rotate(45deg); border: 1.5px solid currentColor; }
    .kind { font-size: 11px; letter-spacing: .32em; text-transform: uppercase; color: var(--accent); margin-top: 10px; }
    h1 { font-size: 34px; font-weight: 600; color: #241a1c; margin-top: 4px; line-height: 1.15; }
    .who { display: flex; gap: 28px; align-items: flex-start; margin-top: calc(18px * var(--sp)); }
    .who .photo { width: 168px; height: 210px; border-radius: 8px; flex: none; border: 3px solid #fff; box-shadow: 0 0 0 1.5px var(--accent); }
    .facts { flex: 1; border-collapse: collapse; font-size: 12.4px; }
    .facts td { padding: 4px 0; vertical-align: top; border-bottom: 1px dotted color-mix(in srgb, var(--accent) 30%, #fff); }
    .facts td:first-child { width: 42%; color: #6b5458; font-weight: 600; padding-right: 10px; }
    h2 { display: flex; align-items: center; gap: 12px; font-size: 16px; font-weight: 600; color: var(--accent); margin-bottom: calc(8px * var(--sp)); }
    h2::before, h2::after { content: ""; flex: 1; height: 1px; background: color-mix(in srgb, var(--accent) 35%, #fff); }
    .sec, .sec:first-child { margin-top: calc(16px * var(--sp)); }
    .item { margin-top: calc(6px * var(--sp)); }
    .t { color: #241a1c; }
    .sub, .where { color: #6b5458; }
    .sec-contact { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 22px; }
    .sec-contact .head { flex: 0 0 100%; }
    .c { justify-content: center; }
    .sec-contact { text-align: center; }
    .plain li { display: inline; }
    .plain li + li::before { content: " · "; color: var(--accent); }
    .tags.interests span + span::before { content: " · "; color: var(--accent); }
  `,
  draw: {
    languages(r, h) { return r.languages.length ? `<p>${r.languages.map((l) => h.esc(l.language) + (l.fluency ? ` (${h.esc(l.fluency)})` : "")).join(" · ")}</p>` : ""; },
  },
  frame(r, h, slot) {
    const b = r.basics;
    const facts = b.personal.map((f) => `<tr><td>${h.esc(f.label)}</td><td>${h.esc(f.value)}</td></tr>`).join("");
    return `<div class="page col">
      <header class="top"><div class="orn"><i></i></div><div class="kind">${h.esc(b.label || "Biodata")}</div><h1>${h.esc(b.name)}</h1></header>
      ${facts || h.photo(b) ? `<div class="who keep">${facts ? `<table class="facts">${facts}</table>` : "<div></div>"}${h.photo(b)}</div>` : ""}
      ${slot.main}
      ${h.contacts(b).length ? `<section class="sec sec-contact keep"><h2 class="head">Contact details</h2>${h.contacts(b).map((c) => `<div class="c">${h.icon(c.kind)}<span>${h.link(c, c.text)}</span></div>`).join("")}</section>` : ""}
    </div>`;
  },
});
