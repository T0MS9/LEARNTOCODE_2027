(() => {
  const $ = (id) => document.getElementById(id);
  // [key, label, min, max, default]
  const SLIDERS = [
    ["strength", "Dither strength %", 0, 100, 50], ["hue", "Hue shift", -180, 180, 0],
    ["sat", "Saturation %", 0, 200, 100], ["bright", "Brightness %", 0, 200, 100], ["tint", "Tint %", 0, 100, 0],
    ["shadows", "Curves: shadows", -64, 64, 0], ["mids", "Curves: midtones", -64, 64, 0],
    ["highs", "Curves: highlights", -64, 64, 0], ["blur", "Gaussian blur (px)", 0, 10, 0],
  ];
  const fx = {}, resets = [], files = [];
  let active = null, bitmap = null, queued = false;

  const makeCanvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

  // Halving step by step keeps more detail than one big jump
  function downscale(source, w, h) {
    let current = source;
    while (current.width > w * 2 && current.height > h * 2) {
      const half = makeCanvas(Math.ceil(current.width / 2), Math.ceil(current.height / 2));
      half.getContext("2d").drawImage(current, 0, 0, half.width, half.height);
      current = half;
    }
    const out = makeCanvas(w, h);
    const ctx = out.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(current, 0, 0, w, h);
    return out;
  }

  // Median cut: keep splitting the group of colors that varies the most
  function makePalette(data, count) {
    const pixels = [];
    for (let i = 0; i < data.length; i += 4) if (data[i + 3]) pixels.push([data[i], data[i + 1], data[i + 2]]);
    if (!pixels.length) return [[0, 0, 0]];
    const measure = (group) => {
      let best = { group, range: 0, channel: 0 };
      for (let k = 0; k < 3; k++) {
        let min = 255, max = 0;
        for (const p of group) { if (p[k] < min) min = p[k]; if (p[k] > max) max = p[k]; }
        if (max - min > best.range) best = { group, range: max - min, channel: k };
      }
      return best;
    };
    const boxes = [measure(pixels)];
    while (boxes.length < count) {
      boxes.sort((a, b) => b.range * Math.sqrt(b.group.length) - a.range * Math.sqrt(a.group.length));
      if (!boxes[0].range) break;
      const { group, channel } = boxes.shift();
      group.sort((a, b) => a[channel] - b[channel]);
      // Split at the median, but never between two equal values
      let cut = group.length >> 1;
      while (cut > 0 && group[cut - 1][channel] === group[cut][channel]) cut--;
      if (!cut) while (group[cut][channel] === group[0][channel]) cut++;
      boxes.push(measure(group.slice(0, cut)), measure(group.slice(cut)));
    }
    return boxes.map(({ group }) => [0, 1, 2].map((k) => Math.round(group.reduce((sum, p) => sum + p[k], 0) / group.length)));
  }

  // Ordered dithering matrix, built from the 2x2 pattern
  function bayerMatrix(n) {
    if (n === 1) return [[0]];
    const half = bayerMatrix(n / 2);
    return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) =>
      4 * half[y % (n / 2)][x % (n / 2)] + [[0, 2], [3, 1]][Math.floor((2 * y) / n)][Math.floor((2 * x) / n)]));
  }

  function process(image) {
    const size = +$("size").value;
    const scale = size / Math.max(image.width, image.height);
    const w = $("square").checked ? size : Math.max(1, Math.round(image.width * scale));
    const h = $("square").checked ? size : Math.max(1, Math.round(image.height * scale));
    const small = downscale(image, w, h);
    const out = makeCanvas(w, h);
    const ctx = out.getContext("2d", { willReadFrequently: true });
    ctx.filter = `hue-rotate(${fx.hue}deg) saturate(${fx.sat}%) brightness(${fx.bright}%) blur(${fx.blur}px)`;
    // Blur samples the neighbouring tiles, so the edges of tileable textures stay solid
    const around = fx.blur ? [-1, 0, 1] : [0];
    for (const x of around) for (const y of around) ctx.drawImage(small, x * w, y * h);

    const pixels = ctx.getImageData(0, 0, w, h), data = pixels.data;
    const points = [0, 64 + fx.shadows, 128 + fx.mids, 192 + fx.highs, 255];
    const curve = new Uint8ClampedArray(256).map((_, v) => {
      const i = Math.min(3, v >> 6), t = (v - i * 64) / (i === 3 ? 63 : 64);
      return points[i] + (points[i + 1] - points[i]) * t;
    });
    const tint = [1, 3, 5].map((i) => parseInt($("tintColor").value.slice(i, i + 2), 16));
    for (let i = 0; i < data.length; i += 4) {
      const light = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
      for (let k = 0; k < 3; k++) {
        const v = curve[data[i + k]];
        data[i + k] = v + (tint[k] * light - v) * (fx.tint / 100);
      }
    }

    const count = +$("colors").value;
    if (count) {
      const palette = makePalette(data, count);
      const n = +$("bayer").value;
      const matrix = n ? bayerMatrix(n) : null;
      const spread = (fx.strength / 100) * (256 / Math.cbrt(count));
      const nearest = (r, g, b) => {
        let best = palette[0], distance = Infinity;
        for (const c of palette) {
          const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2;
          if (d < distance) { distance = d; best = c; }
        }
        return best;
      };
      for (let i = 0; i < data.length; i += 4) {
        const x = (i / 4) % w, y = Math.floor(i / 4 / w);
        const offset = matrix ? ((matrix[y % n][x % n] + 0.5) / (n * n) - 0.5) * spread : 0;
        data.set(nearest(data[i] + offset, data[i + 1] + offset, data[i + 2] + offset), i);
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return out;
  }

  function draw(id, source) {
    const canvas = $(id);
    canvas.width = source ? source.width : 0;
    canvas.height = source ? source.height : 0;
    if (source) canvas.getContext("2d").drawImage(source, 0, 0);
  }

  // Process only when something changes, at most once per screen frame
  function update() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const result = bitmap && process(bitmap);
      draw("result", result);
      $("resultTitle").textContent = result ? `PSX result ${result.width}×${result.height}` : "PSX result";
    });
  }

  function showList() {
    $("list").replaceChildren(...files.map((file) => {
      const li = document.createElement("li");
      const button = Object.assign(document.createElement("button"), { type: "button", textContent: file.name, onclick: () => select(file) });
      button.setAttribute("aria-current", file === active);
      li.append(button);
      return li;
    }));
  }

  async function select(file) {
    active = file;
    showList();
    let image = null;
    try { image = file ? await createImageBitmap(file) : null; }
    catch { $("status").textContent = "That image could not be read."; }
    if (active !== file) return; // another file was picked meanwhile
    bitmap?.close();
    bitmap = image;
    const fit = image && Math.min(1, 1024 / Math.max(image.width, image.height));
    draw("original", image && downscale(image, Math.round(image.width * fit) || 1, Math.round(image.height * fit) || 1));
    update();
  }

  for (const [key, label, min, max, def] of SLIDERS) {
    const row = document.createElement("div");
    row.className = "slider";
    row.innerHTML = `<span>${label}</span><input type="range" aria-label="${label}"><input type="number" aria-label="${label} value"><button type="button" aria-label="Reset ${label}">Reset</button>`;
    const [range, number, reset] = row.querySelectorAll("input, button");
    for (const input of [range, number]) Object.assign(input, { min, max });
    const set = (value) => {
      fx[key] = range.value = number.value = Math.min(max, Math.max(min, value));
      update();
    };
    range.oninput = () => set(+range.value);
    number.onchange = () => set(number.value === "" ? def : +number.value);
    reset.onclick = () => set(def);
    resets.push(reset.onclick);
    set(def);
    $(key === "strength" ? "dither" : "sliders").append(row);
  }
  for (const id of ["size", "square", "colors", "bayer", "tintColor"]) $(id).oninput = update;
  $("resetAll").onclick = () => resets.forEach((reset) => reset());

  $("files").onchange = (event) => {
    const added = [...event.target.files];
    files.push(...added);
    event.target.value = "";
    $("status").textContent = "";
    if (added.length) select(added[0]);
  };
  $("remove").onclick = () => { if (active) { files.splice(files.indexOf(active), 1); select(files[0] || null); } };
  $("clear").onclick = () => { files.length = 0; select(null); };

  async function toPng(file) {
    const image = await createImageBitmap(file);
    const canvas = process(image);
    image.close();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    return { blob, name: `LTC_${file.name.replace(/\.[^.]+$/, "")}_${canvas.width}x${canvas.height}` };
  }

  function save(blob, name) {
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  async function exportFiles(list, asZip) {
    if (!list.length) { $("status").textContent = "Load a texture first."; return; }
    $("one").disabled = $("all").disabled = true;
    try {
      const zip = asZip ? new JSZip() : null;
      const used = new Set();
      for (const [index, file] of list.entries()) {
        $("status").textContent = `Exporting ${index + 1} of ${list.length}...`;
        const { blob, name } = await toPng(file);
        let unique = `${name}.png`;
        for (let n = 2; used.has(unique); n++) unique = `${name}_${n}.png`;
        used.add(unique);
        if (zip) zip.file(unique, blob);
        else save(blob, unique);
      }
      if (zip) save(await zip.generateAsync({ type: "blob" }), "LTC_psx_textures.zip");
      $("status").textContent = "Done.";
    } catch (error) {
      $("status").textContent = `Export failed: ${error.message}`;
    } finally {
      $("one").disabled = $("all").disabled = false;
    }
  }
  $("one").onclick = () => exportFiles(active ? [active] : [], false);
  $("all").onclick = () => exportFiles(files, true);
})();
