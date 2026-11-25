/* W1 (2026-11-23): crop and zoom the photo before it goes on the resume.
 * A 4:5 frame (round designs cut its middle); drag the picture, zoom with the slider, the wheel or two
 * fingers. The result is a 480 x 600 JPEG kept inside the resume, as before. */
(function () {
  "use strict";
  const RS = window.RS = window.RS || {};
  const { el, dialog, toast } = RS;
  const W = 480, H = 600;

  /* src: a File, Blob or image URL. Resolves with a data: URL, or null when cancelled. */
  async function cropPhoto(src) {
    let bmp;
    try {
      const img = new Image();
      const url = typeof src === "string" ? src : URL.createObjectURL(src);
      img.src = url;
      await img.decode();
      if (typeof src !== "string") URL.revokeObjectURL(url);
      // drawn onto a canvas first: SVG portraits without a size of their own get the frame's
      const w = img.naturalWidth || W, h = img.naturalHeight || H;
      bmp = el("canvas", { width: w, height: h });
      bmp.getContext("2d").drawImage(img, 0, 0, w, h);
    } catch (err) { toast("Couldn’t read that image"); return null; }

    const view = el("canvas.crop-canvas", { width: W, height: H, attrs: { "aria-label": "Photo: drag to move it in the frame" } });
    const g = view.getContext("2d");
    const base = Math.max(W / bmp.width, H / bmp.height);     // scale at which the photo just covers the frame
    let zoom = 1, cx = bmp.width / 2, cy = bmp.height * 0.42;  // faces sit high in a photo
    const zoomIn = el("input", { type: "range", min: 1, max: 4, step: 0.01, value: 1, attrs: { "aria-label": "Zoom" } });

    function clamp() {
      const s = base * zoom, hw = W / s / 2, hh = H / s / 2;
      cx = Math.max(hw, Math.min(bmp.width - hw, cx));
      cy = Math.max(hh, Math.min(bmp.height - hh, cy));
    }
    function paint() {
      clamp();
      const s = base * zoom;
      g.fillStyle = "#fff";
      g.fillRect(0, 0, W, H);
      g.drawImage(bmp, cx - W / s / 2, cy - H / s / 2, W / s, H / s, 0, 0, W, H);
    }
    zoomIn.addEventListener("input", () => { zoom = +zoomIn.value; paint(); });

    // drag with one pointer, pinch with two
    const pts = new Map();
    let last = null;
    view.addEventListener("pointerdown", (e) => { view.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = null; });
    view.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) return;
      const prev = pts.get(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      const k = W / view.getBoundingClientRect().width / (base * zoom);   // screen px -> photo px
      if (pts.size === 1) { cx -= (e.clientX - prev[0]) * k; cy -= (e.clientY - prev[1]) * k; }
      else if (pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (last) { zoom = Math.max(1, Math.min(4, zoom * d / last)); zoomIn.value = zoom; }
        last = d;
      }
      paint();
    });
    const lift = (e) => { pts.delete(e.pointerId); last = null; };
    view.addEventListener("pointerup", lift);
    view.addEventListener("pointercancel", lift);
    view.addEventListener("wheel", (e) => { e.preventDefault(); zoom = Math.max(1, Math.min(4, zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); zoomIn.value = zoom; paint(); }, { passive: false });
    view.tabIndex = 0;
    view.addEventListener("keydown", (e) => {
      const step = 12 / (base * zoom), moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (moves[e.key]) { e.preventDefault(); cx += moves[e.key][0]; cy += moves[e.key][1]; paint(); }
      else if (e.key === "+" || e.key === "=") { zoom = Math.min(4, zoom * 1.1); zoomIn.value = zoom; paint(); }
      else if (e.key === "-") { zoom = Math.max(1, zoom / 1.1); zoomIn.value = zoom; paint(); }
    });
    paint();

    return dialog({
      title: "Crop your photo", text: "Drag to move it, zoom to fill the frame. Round designs show the middle.",
      body: [el("div.crop-wrap", {}, view, el("div.crop-ring")),
        el("label.range.crop-zoom", {}, el("span", { text: "Zoom" }), zoomIn)],
      okLabel: "Use photo",
      ok: () => view.toDataURL("image/jpeg", 0.86),
    });
  }

  /* Pick an image file, then crop it. */
  function pickPhoto(done) {
    const input = el("input", { type: "file", attrs: { accept: "image/png,image/jpeg,image/webp" } });
    input.addEventListener("change", async () => {
      const f = input.files[0];
      if (!f) return;
      const url = await cropPhoto(f);
      if (url) done(url);
    });
    input.click();
  }

  Object.assign(RS, { cropPhoto, pickPhoto });
})();
