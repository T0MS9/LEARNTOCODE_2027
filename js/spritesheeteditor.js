(() => {
  const $ = (id) => document.getElementById(id);
  const PREVIEW_MAX = 1024;
  // [key, label, min, max, default]
  const SLIDERS = [
    ["hue", "Hue shift", -180, 180, 0], ["sat", "Saturation %", 0, 200, 100],
    ["bright", "Brightness %", 0, 200, 100], ["tint", "Tint %", 0, 100, 0],
    ["shadows", "Curves: shadows", -64, 64, 0], ["mids", "Curves: midtones", -64, 64, 0],
    ["highs", "Curves: highlights", -64, 64, 0], ["pixel", "Pixelation (px)", 1, 32, 1],
    ["blur", "Gaussian blur (px)", 0, 20, 0],
  ];
  const fx = {}, resets = [], items = [];
  let active = null, shown = null, frame = 0, last = 0, queued = false, job = 0, hq = false;

  const makeCanvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

  async function decode(file, max = Infinity) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = makeCanvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const result = { canvas, scale, w: bitmap.width, h: bitmap.height };
    bitmap.close();
    return result;
  }

  // Each cell is processed alone, so blur and pixels never bleed into the next frame
  function recolor(source, scale, { cols, rows }) {
    const { width: W, height: H } = source;
    const out = makeCanvas(W, H);
    const ctx = out.getContext("2d", { willReadFrequently: true });
    const block = Math.max(1, fx.pixel * scale);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = Math.round((c * W) / cols), y = Math.round((r * H) / rows);
      const w = Math.round(((c + 1) * W) / cols) - x, h = Math.round(((r + 1) * H) / rows) - y;
      if (!w || !h) continue;
      const small = makeCanvas(Math.max(1, Math.round(w / block)), Math.max(1, Math.round(h / block)));
      const sctx = small.getContext("2d");
      sctx.imageSmoothingEnabled = false;
      sctx.drawImage(source, x, y, w, h, 0, 0, small.width, small.height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      ctx.filter = `hue-rotate(${fx.hue}deg) saturate(${fx.sat}%) brightness(${fx.bright}%) blur(${fx.blur * scale}px)`;
      ctx.drawImage(small, x, y, w, h);
      ctx.restore();
    }
    if (fx.tint || fx.shadows || fx.mids || fx.highs) {
      const points = [0, 64 + fx.shadows, 128 + fx.mids, 192 + fx.highs, 255];
      const curve = new Uint8ClampedArray(256).map((_, v) => {
        const i = Math.min(3, v >> 6), t = (v - i * 64) / (i === 3 ? 63 : 64);
        return points[i] + (points[i + 1] - points[i]) * t;
      });
      const tint = [1, 3, 5].map((i) => parseInt($("tintColor").value.slice(i, i + 2), 16));
      const image = ctx.getImageData(0, 0, W, H), data = image.data, amount = fx.tint / 100;
      for (let i = 0; i < data.length; i += 4) {
        const light = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
        for (let k = 0; k < 3; k++) {
          const v = curve[data[i + k]];
          data[i + k] = v + (tint[k] * light - v) * amount;
        }
      }
      ctx.putImageData(image, 0, 0);
    }
    return out;
  }

  // Recolor only when something changes, at most once per screen frame
  function update() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(async () => {
      queued = false;
      const item = active, id = ++job;
      if (!item) { shown = null; return draw(); }
      if (hq && !item.full) item.full = await decode(item.file);
      if (id !== job) return;
      const src = hq ? item.full : item.preview;
      shown = recolor(src.canvas, src.scale, item);
      draw();
    });
  }

  function draw() {
    const sheet = $("sheet"), anim = $("anim");
    if (!shown) { sheet.width = anim.width = 0; return; }
    const { cols, rows, frames } = active;
    const w = shown.width / cols, h = shown.height / rows;
    frame %= frames;
    const x = (frame % cols) * w, y = Math.floor(frame / cols) * h;

    sheet.width = shown.width; sheet.height = shown.height;
    const ctx = sheet.getContext("2d");
    ctx.drawImage(shown, 0, 0);
    ctx.strokeStyle = "rgb(128 128 128 / 0.8)";
    ctx.beginPath();
    for (let c = 0; c <= cols; c++) { ctx.moveTo(c * w, 0); ctx.lineTo(c * w, sheet.height); }
    for (let r = 0; r <= rows; r++) { ctx.moveTo(0, r * h); ctx.lineTo(sheet.width, r * h); }
    ctx.stroke();
    ctx.lineWidth = Math.max(2, sheet.width / 200);
    ctx.strokeStyle = getComputedStyle(document.body).color;
    ctx.strokeRect(x, y, w, h);

    anim.width = Math.max(1, Math.round(w)); anim.height = Math.max(1, Math.round(h));
    anim.getContext("2d").drawImage(shown, x, y, w, h, 0, 0, anim.width, anim.height);
  }

  function tick(time) {
    if (active && shown && time - last >= 1000 / active.fps) { last = time; frame++; draw(); }
    requestAnimationFrame(tick);
  }

  function select(item) {
    if (active && active !== item) delete active.full; // free memory
    active = item; shown = null; frame = 0;
    if (item) for (const key of ["cols", "rows", "frames", "fps"]) $(key).value = item[key];
    $("list").replaceChildren(...items.map((entry) => {
      const li = document.createElement("li"), button = document.createElement("button");
      button.type = "button";
      button.textContent = `${entry.file.name} (${entry.preview.w}×${entry.preview.h})`;
      button.setAttribute("aria-current", entry === active);
      button.onclick = () => select(entry);
      li.append(button);
      return li;
    }));
    update();
  }

  const clamp = (input) => Math.min(+input.max, Math.max(+input.min, Math.round(+input.value) || +input.min));

  for (const [key, label, min, max, def] of SLIDERS) {
    const row = document.createElement("div");
    row.className = "slider";
    row.innerHTML = `<span>${label}</span><input type="range" aria-label="${label}"><input type="number" aria-label="${label} value"><button type="button" aria-label="Reset ${label}">Reset</button>`;
    const [range, number, reset] = row.querySelectorAll("input, button");
    for (const input of [range, number]) Object.assign(input, { min, max });
    const set = (value) => { fx[key] = range.value = number.value = value; update(); };
    range.oninput = () => set(+range.value);
    number.onchange = () => set(clamp(number));
    reset.onclick = () => set(def);
    resets.push(reset.onclick);
    set(def);
    $("sliders").append(row);
  }

  for (const key of ["cols", "rows", "frames", "fps"]) $(key).onchange = () => {
    if (!active) return;
    active[key] = clamp($(key));
    if (key === "cols" || key === "rows") active.frames = active.cols * active.rows;
    active.frames = Math.min(active.frames, active.cols * active.rows);
    $(key).value = active[key];
    $("frames").value = active.frames;
    update();
  };

  $("files").onchange = async (event) => {
    let failed = 0;
    for (const file of event.target.files) {
      try {
        const grid = { cols: clamp($("cols")), rows: clamp($("rows")), fps: clamp($("fps")) };
        items.push({ file, ...grid, frames: Math.min(clamp($("frames")), grid.cols * grid.rows), preview: await decode(file, PREVIEW_MAX) });
      } catch { failed++; }
    }
    event.target.value = "";
    $("status").textContent = failed ? `${failed} file(s) could not be read.` : "";
    select(active || items[0] || null);
  };
  $("remove").onclick = () => { if (active) { items.splice(items.indexOf(active), 1); select(items[0] || null); } };
  $("clear").onclick = () => { items.length = 0; select(null); };
  $("resetAll").onclick = () => resets.forEach((reset) => reset());
  $("tintColor").oninput = update;

  function setHq(on) {
    hq = on;
    if (!on && active) delete active.full;
    $("hq").setAttribute("aria-pressed", on);
    $("hq").textContent = `Full quality preview: ${on ? "on" : "off"}`;
    update();
  }
  $("hq").onclick = () => {
    if (hq) return setHq(false);
    $("hqWarning").returnValue = ""; // Esc must count as cancel
    $("hqWarning").showModal();
  };
  $("hqWarning").onclose = () => { if ($("hqWarning").returnValue === "ok") setHq(true); };

  const toBlob = (canvas) => new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("image too large"))), "image/png"));

  async function toGif(sheet, item, workerScript) {
    const w = Math.floor(sheet.width / item.cols), h = Math.floor(sheet.height / item.rows);
    const frames = [];
    let transparent = null;
    for (let i = 0; i < item.frames; i++) {
      const canvas = makeCanvas(w, h);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(sheet, Math.round(((i % item.cols) * sheet.width) / item.cols),
        Math.round((Math.floor(i / item.cols) * sheet.height) / item.rows), w, h, 0, 0, w, h);
      const image = ctx.getImageData(0, 0, w, h), data = image.data;
      // GIF has no partial alpha: pure green marks the transparent pixels
      for (let p = 0; p < data.length; p += 4) {
        if (data[p + 3] < 128) { data.set([0, 255, 0], p); transparent = 0x00ff00; }
        data[p + 3] = 255;
      }
      ctx.putImageData(image, 0, 0);
      frames.push(canvas);
    }
    const gif = new GIF({ workers: 2, quality: 1, width: w, height: h, workerScript, transparent });
    for (const canvas of frames) gif.addFrame(canvas, { delay: 1000 / item.fps });
    return new Promise((resolve) => { gif.on("finished", resolve); gif.render(); });
  }

  function save(blob, name) {
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  let worker;
  async function exportAll(type) {
    if (!items.length) { $("status").textContent = "Load an image first."; return; }
    $("png").disabled = $("gif").disabled = true;
    try {
      // Browsers refuse workers from another domain, so load the code as a local blob
      if (type === "gif" && !worker) {
        const response = await fetch("https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.worker.js");
        if (!response.ok) throw new Error("GIF worker did not load");
        worker = URL.createObjectURL(await response.blob());
      }
      const zip = $("mode").value === "zip" ? new JSZip() : null;
      const used = new Set();
      for (const [index, item] of items.entries()) {
        $("status").textContent = `Exporting ${index + 1} of ${items.length}...`;
        const original = await decode(item.file); // always the uncompressed original
        const sheet = recolor(original.canvas, 1, item);
        const blob = type === "png" ? await toBlob(sheet) : await toGif(sheet, item, worker);
        const base = `LTC_${item.file.name.replace(/\.[^.]+$/, "")}`;
        let name = `${base}.${type}`;
        for (let n = 2; used.has(name); n++) name = `${base}_${n}.${type}`;
        used.add(name);
        if (zip) zip.file(name, blob);
        else { save(blob, name); await new Promise((done) => setTimeout(done, 300)); }
      }
      if (zip) save(await zip.generateAsync({ type: "blob" }), `LTC_${type}.zip`);
      $("status").textContent = "Done.";
    } catch (error) {
      $("status").textContent = `Export failed: ${error.message}`;
    } finally {
      $("png").disabled = $("gif").disabled = false;
    }
  }
  $("png").onclick = () => exportAll("png");
  $("gif").onclick = () => exportAll("gif");

  requestAnimationFrame(tick);
})();
