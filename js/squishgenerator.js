(() => {
  const $ = (id) => document.getElementById(id);
  const WORLD = 512; // all positions use this square, whatever the export size
  // Drawing order: the last one is in front
  const layers = [
    { name: "Body", x: 256, y: 340 }, { name: "Head", x: 256, y: 200 }, { name: "Hand (optional)", x: 350, y: 320 },
  ].map((layer) => ({ ...layer, scale: 100, image: null }));
  const motion = { fps: 12, squish: 12 };
  let selected = null, drag = null;

  const makeCanvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

  function slider(parent, label, target, key, min, max) {
    const def = target[key];
    const row = document.createElement("div");
    row.className = "slider";
    row.innerHTML = `<span>${label}</span><input type="range" aria-label="${label}"><input type="number" aria-label="${label} value"><button type="button" aria-label="Reset ${label}">Reset</button>`;
    const [range, number, reset] = row.querySelectorAll("input, button");
    for (const input of [range, number]) Object.assign(input, { min, max });
    const set = (value) => {
      target[key] = range.value = number.value = Math.min(max, Math.max(min, value));
      drawStage();
    };
    range.oninput = () => set(+range.value);
    number.onchange = () => set(+number.value || def);
    reset.onclick = () => set(def);
    range.value = number.value = def;
    parent.append(row);
  }

  const bounds = (layer) => {
    const w = layer.image.width * layer.fit * layer.scale / 100, h = layer.image.height * layer.fit * layer.scale / 100;
    return { x: layer.x - w / 2, y: layer.y - h / 2, w, h };
  };

  // One function draws the stage, the preview and every exported frame.
  // phase goes from 0 to 1 over a loop
  function render(canvas, phase) {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const visible = layers.filter((layer) => layer.image);
    if (!visible.length) return ctx;
    const boxes = visible.map(bounds);
    // Pivot at the feet: bottom centre of all parts together
    const px = (Math.min(...boxes.map((b) => b.x)) + Math.max(...boxes.map((b) => b.x + b.w))) / 2;
    const py = Math.max(...boxes.map((b) => b.y + b.h));
    const amount = (motion.squish / 100) * (1 - Math.cos(phase * Math.PI * 2)) / 2;
    ctx.scale(canvas.width / WORLD, canvas.height / WORLD);
    ctx.translate(px, py);
    ctx.scale(1 + amount, 1 - amount);
    ctx.translate(-px, -py);
    visible.forEach((layer, i) => ctx.drawImage(layer.image, boxes[i].x, boxes[i].y, boxes[i].w, boxes[i].h));
    return ctx;
  }

  function drawStage() {
    const ctx = render($("stage"), 0);
    if (!selected?.image) return;
    const b = bounds(selected);
    ctx.strokeStyle = getComputedStyle(document.body).color;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.setLineDash([]);
  }

  function tick(time) {
    const count = +$("frames").value || 8;
    // The preview steps through the same frames that will be exported
    const frame = $("play").checked ? Math.floor((time / 1000) * motion.fps) % count : 0;
    render($("anim"), frame / count);
    requestAnimationFrame(tick);
  }

  for (const layer of layers) {
    const box = document.createElement("fieldset");
    box.innerHTML = `<legend>${layer.name}</legend><input type="file" accept="image/*" aria-label="${layer.name} image"><button type="button">Remove</button>`;
    const input = box.querySelector("input"), remove = box.querySelector("button");
    input.onchange = async () => {
      if (!input.files[0]) return;
      try {
        layer.image = await createImageBitmap(input.files[0]);
        // Large images start small enough to fit on the stage
        layer.fit = Math.min(1, (WORLD * 0.45) / Math.max(layer.image.width, layer.image.height));
        selected = layer;
        drawStage();
      } catch { $("status").textContent = "That image could not be read."; }
    };
    remove.onclick = () => { layer.image = null; input.value = ""; drawStage(); };
    slider(box, "Scale %", layer, "scale", 10, 300);
    $("layers").append(box);
  }
  slider($("motion"), "Speed (FPS)", motion, "fps", 1, 50);
  slider($("motion"), "Squish intensity %", motion, "squish", 0, 40);

  const stage = $("stage");
  const pointer = (event) => {
    const rect = stage.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * WORLD, y: ((event.clientY - rect.top) / rect.height) * WORLD };
  };
  const probe = makeCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  // Only visible pixels can be grabbed, so transparent borders do not block other parts
  function hit(layer, p) {
    if (!layer.image) return false;
    const b = bounds(layer);
    probe.clearRect(0, 0, 1, 1);
    probe.drawImage(layer.image, b.x - p.x, b.y - p.y, b.w, b.h);
    return probe.getImageData(0, 0, 1, 1).data[3] > 10;
  }
  stage.onpointerdown = (event) => {
    const p = pointer(event);
    selected = [...layers].reverse().find((layer) => hit(layer, p)) || null;
    if (selected) {
      drag = { dx: selected.x - p.x, dy: selected.y - p.y };
      stage.setPointerCapture(event.pointerId);
    }
    drawStage();
  };
  stage.onpointermove = (event) => {
    if (!drag) return;
    const p = pointer(event);
    selected.x = p.x + drag.dx;
    selected.y = p.y + drag.dy;
    drawStage();
  };
  stage.onpointerup = stage.onpointercancel = () => { drag = null; };
  stage.onkeydown = (event) => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!move || !selected) return;
    event.preventDefault();
    const step = event.shiftKey ? 10 : 1;
    selected.x += move[0] * step;
    selected.y += move[1] * step;
    drawStage();
  };

  function save(blob, name) {
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  const toBlob = (canvas) => new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("image too large"))), "image/png"));

  let worker;
  async function toGif(frames) {
    if (!worker) {
      const response = await fetch("https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.worker.js");
      if (!response.ok) throw new Error("GIF worker did not load");
      worker = URL.createObjectURL(await response.blob());
    }
    // GIF has no partial alpha: pure green marks the transparent pixels
    for (const canvas of frames) {
      const ctx = canvas.getContext("2d");
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height), data = image.data;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) data.set([0, 255, 0], i);
        data[i + 3] = 255;
      }
      ctx.putImageData(image, 0, 0);
    }
    const gif = new GIF({ workers: 2, quality: 1, width: frames[0].width, height: frames[0].height, workerScript: worker, transparent: 0x00ff00 });
    for (const canvas of frames) gif.addFrame(canvas, { delay: 1000 / motion.fps });
    return new Promise((resolve) => { gif.on("finished", resolve); gif.render(); });
  }

  const buttons = document.querySelectorAll("[data-export]");
  for (const button of buttons) button.onclick = async () => {
    if (!layers.some((layer) => layer.image)) { $("status").textContent = "Load at least one part first."; return; }
    buttons.forEach((b) => { b.disabled = true; });
    $("status").textContent = "Exporting...";
    try {
      const count = Math.min(36, Math.max(2, Math.round(+$("frames").value) || 8));
      const size = +$("size").value;
      const frames = Array.from({ length: count }, (_, i) => {
        const canvas = makeCanvas(size, size);
        render(canvas, i / count); // i / count, so the first frame is not repeated at the end
        return canvas;
      });
      let message = "Done.";
      if (button.dataset.export === "gif") save(await toGif(frames), "LTC_squish.gif");
      else if (button.dataset.export === "zip") {
        const zip = new JSZip();
        for (const [i, canvas] of frames.entries()) zip.file(`LTC_squish_${String(i + 1).padStart(2, "0")}.png`, await toBlob(canvas));
        save(await zip.generateAsync({ type: "blob" }), "LTC_squish_frames.zip");
      } else {
        const cols = Math.ceil(Math.sqrt(count)), rows = Math.ceil(count / cols);
        const sheet = makeCanvas(cols * size, rows * size);
        frames.forEach((canvas, i) => sheet.getContext("2d").drawImage(canvas, (i % cols) * size, Math.floor(i / cols) * size));
        save(await toBlob(sheet), "LTC_squish_sheet.png");
        message = `Done: ${cols} columns, ${rows} rows, ${count} frames.`;
      }
      $("status").textContent = message;
    } catch (error) {
      $("status").textContent = `Export failed: ${error.message}`;
    } finally {
      buttons.forEach((b) => { b.disabled = false; });
    }
  };

  requestAnimationFrame(tick);
})();
