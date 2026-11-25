/* Ledger: the classic CV with dates in a left gutter, so the history reads down the page like a
 * ledger. Serif headings with a rule, plain body text. */
Resume.template({
  id: "ledger", name: "Ledger", order: 21,
  description: "Classic CV: dates in a left gutter, serif headings with a rule",
  width: 794, accent: "#8a3b12", fonts: { head: "Fraunces", body: "Inter" }, dateFmt: "short", dateSep: " – ",
  tags: ["simple", "ats"], ats: "high", example: "marketing", skills: "groups", joiner: ", ",
  slots: { main: ["summary", "work", "education", "projects", "skills", "certificates", "languages", "awards", "publications", "volunteer", "references", "interests", "personal", "declaration"] },
  own: ["contact"], titles: { summary: "Summary" },
  options: { header: [["center", "Centred"], ["band", "Colour band"]] },
  css: `
    .doc { font-size: 11.8px; line-height: 1.52; color: #24211f; }
    .page { padding-inline: calc(52px * var(--pad)); }
    .top { display: flex; justify-content: space-between; align-items: flex-end; gap: 26px; padding-bottom: 12px; border-bottom: 2px solid #24211f; }
    h1 { font-size: 31px; font-weight: 600; line-height: 1.05; color: #1b1816; }
    .label { font-size: 13px; color: var(--accent); margin-top: 5px; font-weight: 600; }
    .cts { text-align: right; font-size: 11px; line-height: 1.6; color: #4b4642; }
    h2 { font-size: 15px; font-weight: 600; color: var(--accent); padding-bottom: 3px; border-bottom: 1px solid #d6d0ca; margin-bottom: calc(9px * var(--sp)); }
    .sec, .sec:first-child { margin-top: calc(18px * var(--sp)); }
    .item { display: grid; grid-template-columns: 112px 1fr; column-gap: 16px; }
    .item .gut { font-size: 10.8px; color: #6d6660; padding-top: 1px; font-variant-numeric: tabular-nums; }
    .t { color: #1b1816; }
    .sub { font-style: italic; color: #4b4642; }
    .text { margin-top: 3px; }
    .grp { display: grid; grid-template-columns: 112px 1fr; column-gap: 16px; }
    .grp b { font-weight: 600; color: #4b4642; }
    .grp > span:first-child { grid-column: 1 / -1; }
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
  item(it, h) {
    const pts = (it.points || []).length ? `<ul class="pts">${it.points.map((x) => `<li>${h.md(x)}</li>`).join("")}</ul>` : "";
    return `<div class="item">
      <div class="gut">${it.when || ""}</div>
      <div><div class="keep"><b class="t">${h.esc(it.title)}</b>${it.sub || it.where || it.note ? `<div class="sub">${h.esc(h.join([it.sub, it.where, it.note], ", "))}</div>` : ""}</div>
        ${it.text ? `<p class="text">${h.md(it.text)}</p>` : ""}${pts}
        ${(it.lines || []).map((l) => `<div class="line">${h.esc(l)}</div>`).join("")}
        ${(it.tags || []).length ? `<div class="line">${h.esc(it.tags.join(", "))}</div>` : ""}</div>
    </div>`;
  },
});
