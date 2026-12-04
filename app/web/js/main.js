/* Routing between the library and the editor, and the start of the app. */
(function () {
  "use strict";
  const RS = window.RS = window.RS || {};
  const {
    S, $app, prefs, el, api, closeMenus, swap, loadTemplates, flush, renderLibrary, openResume,
  } = RS;

  // ---------------------------------------------------------------- routing
  async function route() {
    closeMenus();
    await flush();
    const m = /^#\/r\/([a-z0-9]+)/.exec(location.hash);
    if (m) return openResume(m[1]);
    /* W3: #/tailor/<7xjobs job slug> (7xjobs' "Tailor my resume"), #/tailor (paste a job).
       2026-12-04: #/tailor/<slug>/pdf = make the version and download its PDF in one go (7xjobs' job page). */
    const t = /^#\/tailor(?:\/([a-z0-9-]+))?(\/pdf)?/.exec(location.hash);
    /* 2026-12-04: #/import-from-7xjobs = the resume file 7xjobs.com/resume just read, handed over in this tab */
    const hand = location.hash === "#/import-from-7xjobs";
    if (t || hand) history.replaceState(null, "", location.pathname + location.search + "#/");
    S.doc = null;
    S.viewing = null;
    S.pv = null;
    await refreshLibrary();
    swap(renderLibrary);
    if (t) t[1] ? RS.tailorFromLink(t[1], !!t[2]) : RS.tailorDialog(null);
    else if (hand) RS.importHandoff();
  }
  addEventListener("hashchange", route);

  async function refreshLibrary() {
    S.lib = await api("library");
    if (!S.lib.people.some((p) => p.id === S.person)) {
      const saved = prefs.get("person");
      S.person = (S.lib.people.find((p) => p.id === saved) || S.lib.people[0] || {}).id || null;
    }
  }

  // ------------------------------------------------------------------- start
  Promise.all([loadTemplates(), document.fonts.ready]).then(route).catch((err) => {
    $app.replaceChildren(el("div.lib", {}, el("div.empty", { text: "Couldn’t reach the server: " + err.message })));
  });

  Object.assign(RS, {
    route, refreshLibrary,
  });
})();
