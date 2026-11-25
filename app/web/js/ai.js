/* W5 "Ask your AI app" (owner, 2026-11-22: only with the person's own AI, never ours). The builder writes a ready
 * prompt from the line, summary or letter being edited, its role and the version's job; the person sends it to the AI
 * app they already have and brings the answer back with a tap.
 *   App (7xResume on Android): the AI apps on the phone (ChatGPT, Gemini, Claude, Copilot, Perplexity, DeepSeek).
 *     One that offers Android's "Process text" returns its answer straight here; any other gets the prompt shared to
 *     it, and "Paste the answer" reads what you copied there (only when you tap it).
 *   Website: Copy prompt + links to those AIs' sites, and a box to paste the answer in.
 * Nothing goes anywhere unless the person sends it; no AI of ours, no lab AI. */
(function () {
  "use strict";
  const RS = window.RS = window.RS || {};
  const { S, el, btn, icon, toast, dialog, $dlg } = RS;

  const SITES = [["ChatGPT", "https://chatgpt.com/"], ["Gemini", "https://gemini.google.com/"], ["Claude", "https://claude.ai/new"],
    ["Copilot", "https://copilot.microsoft.com/"], ["Perplexity", "https://www.perplexity.ai/"], ["DeepSeek", "https://chat.deepseek.com/"]];

  function context() {
    const r = (S.doc && S.doc.resume) || {}, t = (S.doc && S.doc.target) || {}, w = (r.work || [])[0] || {};
    const job = t.role ? `The job I'm applying for: ${t.role}${t.company ? " at " + t.company : ""}.` : "";
    return { r, t, w, job };
  }
  /* The prompt for one kind of text. `item` is the role or project a line belongs to, when known. */
  function promptFor(what, text, item) {
    const { r, t, w, job } = context();
    const b = r.basics || {};
    const keep = "Keep every fact true: don't add numbers, tools, titles or results that aren't in what I wrote.";
    if (what === "summary") {
      const skills = (r.skills || []).flatMap((g) => g.keywords || []).slice(0, 10).join(", ");
      return [`Write a resume summary of 2 or 3 sentences for me. ${keep} Plain words, no clichés, no first-person "I".`,
        b.label ? `My headline: ${b.label}.` : "", w.position ? `My latest role: ${w.position}${w.name ? " at " + w.name : ""}.` : "",
        skills ? `My skills: ${skills}.` : "", job, text ? `What I have now:\n${text}` : "", "Reply with the summary only."].filter(Boolean).join("\n");
    }
    if (what === "letter") {
      return [`Polish this cover letter. ${keep} Keep it under 250 words, warm and direct, in my voice.`, job,
        `My letter:\n${text}`, "Reply with the letter only, without the greeting and the closing."].filter(Boolean).join("\n");
    }
    const role = item && (item.position || item.name) ? `It is from my role ${[item.position, item.name].filter(Boolean).join(" at ")}.` : "";
    return [`Rewrite this line from my resume so it starts with a strong verb and shows the result, in under 25 words. ${keep}`,
      role, job, `The line: ${text}`, "Reply with the line only."].filter(Boolean).join("\n");
  }

  /* Ask: `field` is the input or textarea the answer goes into (its own input event saves it, Undo takes it back). */
  async function askAI({ what, field, item }) {
    const prompt = el("textarea.ai-prompt", { value: promptFor(what || "line", field.value.trim(), item), attrs: { rows: 7, "aria-label": "The prompt" } });
    const answer = el("textarea.ai-answer", { attrs: { rows: 4, placeholder: "The AI’s answer goes here", "aria-label": "The answer" } });
    const status = el("p.hint");
    const take = (text) => { answer.value = String(text || "").trim().replace(/^["“]|["”]$/g, ""); RS.autosize && RS.autosize(answer); };
    let apps = [];
    if (RS.ANDROID) { try { apps = await RS.native("aiApps"); } catch (e) { apps = []; } }
    const appRow = RS.ANDROID ? (apps.length ? el("div.ai-apps", {}, apps.map((a) => btn(a.label, "small soft", async () => {
      try {
        const out = await RS.native("ai", { pkg: a.pkg, text: prompt.value, process: a.process });
        if (out && out.text) { take(out.text); status.textContent = `${a.label} answered. Check it, then use it.`; }
        else status.textContent = `When ${a.label} answers, copy the answer there, come back and tap Paste the answer.`;
      } catch (err) { status.textContent = "Couldn’t open " + a.label + ": " + err.message; }
    }, "share")))
      : el("p.hint", { text: "No AI app found on this phone (ChatGPT, Gemini, Claude, Copilot, Perplexity or DeepSeek). Copy the prompt into any AI you use, then paste its answer below." }))
      : el("div.ai-apps", {}, SITES.map(([name, url]) => el("a.btn.small.soft", { href: url, target: "_blank", rel: "noopener", text: name })));
    const copy = btn("Copy prompt", "small ghost", async () => {
      try { await navigator.clipboard.writeText(prompt.value); toast("Prompt copied"); }
      catch (e) { prompt.select(); document.execCommand && document.execCommand("copy"); toast("Prompt copied"); }
    }, "copy");
    const paste = btn("Paste the answer", "small ghost", async () => {
      try {
        const text = RS.ANDROID ? (await RS.native("clip")).text : await navigator.clipboard.readText();
        if (text && text.trim()) take(text); else status.textContent = "Nothing copied yet.";
      } catch (e) { status.textContent = "Paste it into the box with a long press (or Ctrl+V)."; }
    }, "download");
    const body = el("div.ai", {},
      el("p.hint", { text: RS.ANDROID ? "Send this to your AI app. Read what it says before you use it: you know what is true." : "Copy this into the AI you use, then paste its answer. Read it before you use it: you know what is true." }),
      prompt, el("div.ai-row", {}, copy, el("span.spacer"), RS.ANDROID ? null : el("small", { text: "Open:" })), appRow,
      el("h3", { text: "The answer" }), answer, el("div.ai-row", {}, paste), status);
    const used = await dialog({ title: "Ask your AI app", body, wide: true, okLabel: "Use the answer", ok: () => {
      if (!answer.value.trim()) throw new Error("Paste the answer first");
      return answer.value.trim();
    } });
    if (!used) return;
    field.value = used;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    toast("Replaced with the AI’s answer", "Undo", () => RS.undo());
  }

  Object.assign(RS, { askAI, promptFor });
})();
