/* W3, built for getting the job: a version made for one job, tailored from your main resume, its cover letter in the
 * same design, and the list of applications.
 *
 * Everything about the job lives on the version's own target (match.js already keeps role, company and the ad there):
 *   doc.target = { role, company, url, jd, slug,          the job (slug: a 7xjobs job)
 *                  base: {id, at},                        the resume it was tailored from, and that one's `updated` then
 *                  status, sent,                          the application: draft|sent|interview|offer|noreply|rejected
 *                  letter: {to, greeting, body, closing, date} }
 * so backups, the site's IndexedDB and the Android app's files carry it as it is.
 * Tailoring moves things, it never writes for you: the points and skills that fit the job go first, and what the ad
 * asks for that the resume doesn't show is listed (Job match), to add only if it is true. */
(function () {
  "use strict";
  const RS = window.RS = window.RS || {};
  const { S, el, btn, icon, iconBtn, api, toast, dialog, plural } = RS;

  const STATUS = [["draft", "Not sent yet"], ["sent", "Sent"], ["interview", "Interview"], ["offer", "Offer"],
    ["noreply", "No reply"], ["rejected", "Not this time"]];
  const statusName = (s) => (STATUS.find(([k]) => k === s) || STATUS[0])[1];
  const isJob = (t) => !!(t && (t.role || t.company || t.slug));
  /* 7xjobs titles can run long ("Lead Data Engineer - Data Engineering, Databricks, ..."): the part before a dash or bracket. */
  const short = (role) => { const s = String(role || "").split(/\s+[-–—|:]\s+|\s*\(/)[0].trim(); return s.length >= 3 ? s : String(role || "").trim(); };
  const jobName = (t) => [short(t.role), t.company].filter(Boolean).join(" at ") || "a job";
  const day = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };
  const clip = (s, n) => String(s || "").trim().slice(0, n);
  const SLUG = /^[a-z0-9][a-z0-9-]{2,160}$/;

  // ------------------------------------------------------------ the job itself
  /* A 7xjobs job link (or its slug) -> the slug, else "". */
  function slugOf(text) {
    const s = String(text || "").trim();
    const m = /(?:^|\/\/)(?:www\.)?7xjobs\.com\/jobs\/([a-z0-9-]+)/i.exec(s) || /^\/?jobs\/([a-z0-9-]+)$/i.exec(s);
    const slug = m ? m[1].toLowerCase() : s.toLowerCase();
    return SLUG.test(slug) && slug.includes("-") ? slug : "";
  }
  /* The job ad as plain text: parsed in an inert <template> (no scripts, nothing loaded), block ends as line breaks. */
  function plain(html) {
    const t = document.createElement("template");
    t.innerHTML = String(html || "").replace(/<\/(p|li|h\d|div|tr)>|<br\s*\/?>/gi, "$&\n");
    return t.content.textContent.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  /* One job from 7xjobs' public API: on the site from its own origin, in the app through the phone. */
  async function jobOf(slug) {
    if (!SLUG.test(slug)) throw new Error("that isn’t a 7xjobs job link");
    let j;
    if (RS.ANDROID) j = await RS.native("job", { slug });
    else {
      const res = await fetch("/api/v1/jobs/" + encodeURIComponent(slug), { cache: "no-store", credentials: "omit" });
      if (!res.ok) throw new Error(res.status === 404 ? "that job is no longer on 7xjobs" : "couldn’t reach 7xjobs");
      j = await res.json();
    }
    if (!j || !j.title) throw new Error("that job is no longer on 7xjobs");
    const tags = (Array.isArray(j.tags) ? j.tags : []).map((t) => t && t.label).filter(Boolean).slice(0, 30);
    const ad = plain(j.body_html);
    return { role: clip(j.title, 120), company: clip(j.company, 120), slug: j.slug || slug,
      url: "https://7xjobs.com/jobs/" + (j.slug || slug),
      jd: (ad + (tags.length ? "\n\nSkills: " + tags.join(", ") : "")).slice(0, 20000) };
  }

  // ------------------------------------------------------------------ tailoring
  /* A copy of `resume` with what fits `target` first: points under each role and project, and the skills inside
   * each group (groups keep their order: in many designs a group is one rated skill). */
  function tailor(resume, target) {
    const r = JSON.parse(JSON.stringify(resume));
    RS.normalise(r);
    const m = window.Smart.match(r, target);
    if (!m) return { resume: r, report: null };
    const want = new Set(m.skills.have.concat(m.skills.missing).map((s) => s.toLowerCase()));
    const words = m.words.have.map((w) => w.toLowerCase());
    const fit = (s) => {
      const t = String(s || "").toLowerCase();
      return window.Smart.skillsIn(t).filter((l) => want.has(l.toLowerCase())).length * 2 + words.filter((w) => t.includes(w)).length;
    };
    const sortBy = (list) => {
      const scored = list.map((x, i) => ({ x, i, n: fit(x) }));
      const out = scored.slice().sort((a, b) => b.n - a.n || a.i - b.i);
      return { list: out.map((s) => s.x), moved: out.filter((s, k) => s.i !== k).length };
    };
    let lines = 0, skills = 0;
    for (const key of ["work", "projects", "volunteer"]) for (const it of r[key] || []) {
      if (!Array.isArray(it.highlights) || it.highlights.length < 2) continue;
      const s = sortBy(it.highlights);
      it.highlights = s.list;
      lines += s.moved;
    }
    for (const g of r.skills || []) {
      if (!Array.isArray(g.keywords) || g.keywords.length < 2) continue;
      const s = sortBy(g.keywords);
      g.keywords = s.list;
      skills += s.moved;
    }
    return { resume: r, report: { score: m.score, lines, skills, missing: m.skills.missing.length + m.words.missing.length } };
  }
  const titleFor = (t) => clip(t.role && t.company ? `${short(t.role)}, ${t.company}` : short(t.role) || t.company || "For a job", 80);

  /* The resume that versions are made from: the newest one that isn't itself made for a job. */
  const mains = () => {
    const mine = S.lib.resumes.filter((r) => r.owner === S.person).sort((a, b) => (a.updated < b.updated ? 1 : -1));
    return mine.filter((r) => !r.job).concat(mine.filter((r) => r.job));
  };

  async function makeVersion(baseId, job) {
    const base = await api("resumes/" + baseId);
    const target = Object.assign({}, job, { base: { id: base.id, at: base.updated }, status: "draft" });
    delete target.letter;
    const { resume, report } = tailor(base.resume, target);
    const made = await api("resumes", { owner: S.person, from: base.id, title: titleFor(target), target });
    await api("resumes/" + made.id, { rev: made.rev, resume, target });
    return { id: made.id, report };
  }
  function opened(out, job, then) {
    RS.afterOpen = then || "match";
    location.hash = "#/r/" + out.id;
    const r = out.report;
    toast(r ? `Made for ${jobName(job)}: ${plural(r.lines, "point")} and ${plural(r.skills, "skill")} moved up` : `Made for ${jobName(job)}`);
  }

  /* "Tailor to a job": which resume to start from; the job comes from 7xjobs or from a pasted ad. */
  async function tailorDialog(job, from, then) {
    if (!S.lib) await RS.refreshLibrary();
    const list = mains();
    if (!list.length) {
      S.pendingJob = job || null;
      const go = await dialog({ title: "First, your resume", text: job ? `To tailor a resume to ${jobName(job)}, the builder needs your resume.` : "",
        body: el("p", { text: "Import the one you have (PDF or Word), or start from a design. Then tailor it from Applications on the home page." }),
        okLabel: "Import a file", cancelLabel: "Start from a design" });
      if (go) RS.importFile(); else RS.newResume();
      return;
    }
    const pick = el("select", {}, list.map((r) => el("option", { value: r.id, text: r.title + (r.job ? " (made for " + jobName(r.job) + ")" : "") })));
    if (from && list.some((r) => r.id === from)) pick.value = from;
    const link = el("textarea", { attrs: { rows: 4, maxlength: 20000, placeholder: "A 7xjobs job link, or the whole job ad" } });
    const role = el("input", { attrs: { maxlength: 120, placeholder: "e.g. Data Engineer", autocomplete: "off" } });
    const co = el("input", { attrs: { maxlength: 120, placeholder: "Optional", autocomplete: "off" } });
    const manual = el("div.grid.tailor-manual", {},
      el("label.field", {}, el("span", { text: "Job title" }), role), el("label.field", {}, el("span", { text: "Company" }), co));
    const showManual = () => { manual.hidden = !link.value.trim() || !!slugOf(link.value); };
    link.addEventListener("input", showManual);
    showManual();
    const body = el("div.tailor", {},
      job ? el("div.tailor-job", {}, icon("target"), el("div", {}, el("b", { text: job.role || "This job" }), el("span", { text: job.company || "" })))
        : el("div", {}, el("label.field", {}, el("span", { text: "The job" }), link), manual),
      el("label.field", {}, el("span", { text: "Start from" }), pick),
      el("p.hint", { text: "A new version is made; the one you pick stays as it is. Points and skills that fit the job move up, and Job match lists what the ad asks for that your resume doesn’t show. When you change the one you started from, the version can take those updates." }));
    const out = await dialog({ title: "Tailor to a job", body, okLabel: "Make the version", ok: async () => {
      let j = job;
      if (!j) {
        const slug = slugOf(link.value);
        if (slug) { toast("Getting the job from 7xjobs…"); j = await jobOf(slug); }
        else {
          if (link.value.trim().length < 80) throw new Error("Paste a 7xjobs job link, or the whole job ad");
          j = { role: clip(role.value, 120), company: clip(co.value, 120), jd: link.value.trim().slice(0, 20000) };
        }
      }
      return { made: await makeVersion(pick.value, j), job: j };
    } });
    if (out) opened(out.made, out.job, then);
  }

  /* #/tailor/<slug> (7xjobs' "Tailor my resume"): the job from 7xjobs, then the dialog. */
  /* 2026-12-04 `pdf` (7xjobs' job page, "Tailored PDF for this job"): with one resume to start from, no dialog: make the
     version, open it and download its PDF; with several, the dialog asks which, then the same. */
  async function tailorFromLink(slug, pdf) {
    try {
      toast("Getting the job from 7xjobs…");
      const job = await jobOf(slug);
      if (pdf) {
        if (!S.lib) await RS.refreshLibrary();
        const own = mains().filter((r) => !r.job);
        if (own.length === 1) return opened(await makeVersion(own[0].id, job), job, "pdf");
      }
      await tailorDialog(job, null, pdf ? "pdf" : null);
    } catch (err) { toast("Couldn’t tailor: " + err.message); }
  }

  // -------------------------------------------------------- 7xjobs' Applied list
  /* The site and the builder share an origin, so "Applied" on 7xjobs (nobs:applied, lib/track) is readable here. */
  const APPLIED = "nobs:applied";
  function appliedOn7x() {
    if (RS.ANDROID) return [];
    try { const a = JSON.parse(localStorage.getItem(APPLIED) || "[]"); return Array.isArray(a) ? a.filter((x) => x && typeof x.slug === "string") : []; }
    catch (e) { return []; }
  }
  function markApplied(t) {
    if (RS.ANDROID || !t.slug) return;
    try {
      const list = appliedOn7x();
      if (list.some((x) => x.slug === t.slug)) return;
      list.unshift({ slug: t.slug, title: t.role || "", company: t.company || "", at: Math.floor(Date.now() / 1000) });
      localStorage.setItem(APPLIED, JSON.stringify(list.slice(0, 300)));
    } catch (e) { /* storage off */ }
  }

  async function setStatus(id, status) {
    const doc = S.doc && S.doc.id === id ? S.doc : await api("resumes/" + id);
    const t = Object.assign({}, doc.target, { status });
    if (status === "sent" && !t.sent) t.sent = new Date().toISOString().slice(0, 10);
    if (status === "draft") delete t.sent;
    if (status !== "draft") markApplied(t);
    if (S.doc && S.doc.id === id) { S.doc.target = t; RS.changed({ noPreview: true }); return; }
    await api("resumes/" + id, { rev: doc.rev, target: t });
  }
  const statusPick = (r, after) => {
    const s = el("select.app-status", { attrs: { "aria-label": "Where this application is" } },
      STATUS.map(([k, label]) => el("option", { value: k, text: label, selected: (r.status || "draft") === k })));
    s.dataset.s = r.status || "draft";
    s.addEventListener("change", async () => {
      s.dataset.s = s.value;
      try { await setStatus(r.id, s.value); if (after) after(); } catch (err) { toast(err.message); }
    });
    return s;
  };

  // --------------------------------------------------------- home: Applications
  function applications() {
    const mine = S.lib.resumes.filter((r) => r.owner === S.person);
    if (!mine.length) return null;
    const made = mine.filter((r) => r.job).sort((a, b) => ((a.job.sent || a.created) < (b.job.sent || b.created) ? 1 : -1));
    const have = new Set(made.map((r) => r.job.slug).filter(Boolean));
    const other = appliedOn7x().filter((a) => !have.has(a.slug)).slice(0, 12);
    const refresh = async () => { await RS.refreshLibrary(); if (!S.doc) RS.renderLibrary(); };
    const row = (r) => {
      const j = r.job;
      return el("li.app", {},
        el("div.app-what", {}, el("b", { text: short(j.role) || r.title, attrs: { title: j.role || "" } }),
          el("span", { text: [j.company, j.sent ? "sent " + day(j.sent) : "", "version: " + r.title].filter(Boolean).join(" · ") })),
        el("div.app-do", {}, statusPick(Object.assign({ id: r.id }, j), refresh),
          btn("Letter", "small ghost", () => { RS.afterOpen = "letter"; location.hash = "#/r/" + r.id; }, "file", "Cover letter for this job"),
          btn("Open", "small soft", () => { location.hash = "#/r/" + r.id; }, "edit")));
    };
    const seven = (a) => el("li.app.app-7x", {},
      el("div.app-what", {}, el("b", { text: a.title || "A job" }),
        el("span", { text: [a.company, a.at ? "applied on 7xjobs " + day(a.at * 1000) : ""].filter(Boolean).join(" · ") })),
      el("div.app-do", {}, btn("Tailor a version", "small soft", () => tailorFromLink(a.slug), "target")));
    return el("section.lib-sec#applications", {},
      el("div.lib-head", {}, el("div", {}, el("h2", { text: "Applications" }),
        el("p", { text: made.length ? `${plural(made.length, "version")} made for a job` : "A version of your resume for each job you apply to" })),
        btn("Tailor to a job", "soft small", () => tailorDialog(null), "target")),
      made.length || other.length ? el("ul.apps", {}, made.map(row), other.map(seven))
        : el("p.hint.apps-empty", { text: "Paste a 7xjobs link or a job ad: a copy of your resume is made with what fits that job first, and you can track where each application is." }));
  }

  // --------------------------------------------------------------- cover letter
  const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const greetingFor = (to) => "Dear " + (String(to || "").trim().split("\n")[0] || "Hiring Manager") + ",";

  /* A first draft from what the resume already says (rules, no AI): you read it and make it yours. */
  function draft(doc) {
    const r = doc.resume, t = doc.target || {}, m = t.jd ? window.Smart.match(r, t) : null;
    const job = r.work && r.work[0], role = short(t.role) || (job && job.position) || "this role";
    const at = t.company ? ` at ${t.company}` : "";
    const lower = (s) => s.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()).replace(/[.;]\s*$/, "");
    const pts = (m ? m.lines.map((l) => l.text) : (job && job.highlights) || []).slice(0, 2);
    const skills = m ? m.skills.have.slice(0, 4) : (r.skills || []).flatMap((g) => g.keywords || []).slice(0, 4);
    const list = (a) => (a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0] || "");
    const p1 = `I am writing to apply for the ${role} role${at}.` + (r.basics.label ? ` I am a ${r.basics.label.toLowerCase()}` + (job && job.name ? `, most recently at ${job.name}.` : ".") : "");
    const p2 = pts.length ? (job && job.name ? `At ${job.name}, I ` : "In my work, I ") + lower(pts[0]) + "." + (pts[1] ? " I also " + lower(pts[1]) + "." : "") : "";
    const p3 = skills.length ? `I work with ${list(skills)}, which this role asks for.` : "";
    const p4 = `I would welcome the chance to talk about how I can help${t.company ? " " + t.company : " your team"}. Thank you for your time.`;
    return [p1, p2, p3, p4].filter(Boolean).join("\n\n");
  }

  /* The letter as a resume the design draws: the same header, contact and fonts, one text section in the main column. */
  function letterDoc(doc) {
    const t = doc.target || {}, L = t.letter || {}, b = doc.resume.basics || {};
    const def = (window.Resume.templates || {})[doc.design.template] || {};
    const slots = def.slots || { main: [] }, names = Object.keys(slots);
    const main = names.find((n) => slots[n].includes("work")) || names[0];
    const text = [L.date || today(), clip(L.to, 300), L.greeting || greetingFor(L.to), L.body || draft(doc),
      (L.closing || "Yours sincerely,") + "\n" + (b.name || "")].filter(Boolean).join("\n\n");
    const resume = { basics: Object.assign({}, b, { summary: "", personal: [] }),
      custom: [{ id: "letter", title: t.role ? "Application for " + short(t.role) : "Cover letter", kind: "text", text }] };
    const design = Object.assign({}, doc.design, { sections: [{ key: "custom:letter" }], place: { "custom:letter": main } });
    return { title: doc.title, kind: "letter", design, resume };
  }

  async function letterPdf(how) {
    await RS.flush();
    try {
      toast("Making your letter…");
      const L = letterDoc(S.doc);
      if (RS.ANDROID) return await RS.devicePdf(L, how || "save");
      await RS.devicePdf(L, null);
    } catch (err) { toast("Couldn’t make the letter: " + err.message); }
  }

  function openLetter() {
    const doc = S.doc;
    doc.target = doc.target || {};
    const L = () => (doc.target.letter = doc.target.letter || {});
    const host = el("div.host"), box = el("div.letter-sheet", {}, host);
    let timer = 0;
    const show = () => { clearTimeout(timer); timer = setTimeout(() => { const d = letterDoc(doc); RS.miniature(host, box, d.resume, d.design); }, 250); };
    const field = (label, key, opts) => {
      const o = opts || {};
      const node = o.rows
        ? el("textarea", { value: L()[key] || o.value || "", attrs: { rows: o.rows, maxlength: 6000, placeholder: o.placeholder || "" } })
        : el("input", { value: L()[key] || "", attrs: { maxlength: 160, placeholder: o.placeholder || "", autocomplete: "off" } });
      node.addEventListener("input", () => { L()[key] = node.value; if (o.rows) RS.autosize(node); RS.changed({ noPreview: true }); show(); });
      return { node, wrap: el("label.field" + (o.rows ? ".wide" : ""), {}, el("span", { text: label }), node) };
    };
    const to = field("To", "to", { placeholder: "Hiring Manager (a name if you know it)" });
    const greet = field("Greeting", "greeting", { placeholder: greetingFor(L().to) });
    const text = field("Letter", "body", { rows: 12, value: L().body ? "" : draft(doc) });
    if (!L().body) { L().body = text.node.value; RS.changed({ noPreview: true }); }
    const closing = field("Closing", "closing", { placeholder: "Yours sincerely," });
    const redo = btn("Start again from my resume", "small ghost", () => {
      text.node.value = L().body = draft(doc);
      RS.autosize(text.node);
      RS.changed({ noPreview: true });
      show();
    }, "undo", "A new first draft from this version and its job");
    const askAi = btn("Ask your AI app", "small ghost", () => RS.askAI({ what: "letter", field: text.node }), "bulb", "Polish the letter with the AI app you use");
    const body = el("div.drawer-body.letter-body", {},
      el("p.hint", { text: isJob(doc.target) ? `For ${jobName(doc.target)}. The first draft is made from your own lines: read it, make it sound like you.`
        : "The first draft is made from your own lines: read it, make it sound like you. Add the job in Job match to aim it at that job." }),
      el("div.grid", {}, to.wrap, greet.wrap, text.wrap, closing.wrap),
      el("div.letter-do", {}, redo, askAi, el("span.spacer"),
        RS.ANDROID ? btn("Share", "small ghost", () => letterPdf("share"), "share") : null,
        btn("Letter PDF", "small primary", () => letterPdf("save"), "download", "Download the cover letter as a PDF")),
      box);
    if (!RS.openDrawer("letter", "Cover letter", body, "page", show)) return;
    requestAnimationFrame(() => { RS.autosizeAll && RS.autosizeAll(body); show(); });
  }

  // ------------------------------------------------- editor: the bar of the job
  async function takeUpdates(base) {
    const t = S.doc.target;
    const ok = await dialog({ title: `Take the updates from “${base.title}”?`,
      text: "This version’s text is replaced by the new text of the one it was made from, tailored again for this job. Its design, job, letter and status stay. What it says now is kept in History.",
      okLabel: "Take the updates" });
    if (!ok) return;
    await RS.flush();
    const full = await api("resumes/" + base.id);
    const { resume } = tailor(full.resume, t);
    const target = Object.assign({}, t, { base: { id: base.id, at: full.updated } });
    const id = S.doc.id;
    await api("resumes/" + id, { rev: S.doc.rev, resume, target, checkpoint: true });
    S.doc = null;
    await RS.openResume(id);
    toast(`Updated from “${base.title}”. The text before is in History.`);
  }

  function jobBar(doc) {
    const t = doc.target;
    if (!S.ui || !isJob(t)) return;
    const old = S.ui.pane.querySelector(".jobbar");
    if (old) old.remove();
    const base = t.base && S.lib && S.lib.resumes.find((r) => r.id === t.base.id);
    const newer = base && t.base.at && base.updated > t.base.at;
    const bar = el("div.jobbar", {},
      icon("target"),
      el("div.jobbar-what", {}, el("b", { text: short(t.role) || "A job", attrs: { title: t.role || "" } }), el("span", { text: [t.company, base ? "from “" + base.title + "”" : ""].filter(Boolean).join(" · ") })),
      statusPick(Object.assign({ id: doc.id }, t)),
      btn("Letter", "small ghost", openLetter, "file", "Cover letter for this job"),
      t.url ? iconBtn("share", "This job on 7xjobs", () => window.open(t.url, "_blank", "noopener"), "sm") : null,
      newer ? el("div.jobbar-new", {}, el("span", { text: `“${base.title}” changed since this version was made.` }),
        btn("Take its updates", "small soft", () => takeUpdates(base), "undo")) : null);
    S.ui.pane.prepend(bar);
  }

  /* Called by the editor once a resume is open. */
  function onEditorOpen(doc) {
    jobBar(doc);
    if (S.pendingJob && !isJob(doc.target)) {
      const job = S.pendingJob;
      S.pendingJob = null;
      toast(`Tailor this resume to ${jobName(job)}?`, "Tailor", async () => {
        try { opened(await makeVersion(doc.id, job), job); } catch (err) { toast(err.message); }
      });
    }
  }

  Object.assign(RS, { tailor, tailorDialog, tailorFromLink, jobOf, slugOf, applications, openLetter, letterDoc,
    onEditorOpen, jobBar, statusName, isJob, jobName });
})();
