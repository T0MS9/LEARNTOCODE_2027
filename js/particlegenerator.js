(() => {
  const $ = (id) => document.getElementById(id);
  // Controls: [panel, key, label, default, min, max] or [panel, key, label, default, options]
  const CONTROLS = [
    ["emitter", "mode", "Timing", "burst", ["burst", "loop"]],
    [
      "emitter",
      "area",
      "Spawn area",
      "point",
      ["point", "ring", "disc", "top", "bottom", "box"],
    ],
    ["emitter", "count", "Particles", 60, 1, 400],
    ["emitter", "radius", "Area radius %", 5, 0, 50],
    ["emitter", "angle", "Direction °", 270, 0, 360],
    ["emitter", "spread", "Spread °", 360, 0, 360],
    ["particle", "speed", "Speed", 45, -100, 150],
    ["particle", "gravity", "Gravity", 0, -150, 150],
    ["particle", "wind", "Wind", 0, -100, 100],
    ["particle", "drag", "Drag", 0, 0, 8],
    ["particle", "swirl", "Swirl °", 0, -720, 720],
    ["particle", "wobble", "Wobble", 0, 0, 20],
    ["particle", "random", "Randomness %", 50, 0, 100],
    ["particle", "size", "Size %", 8, 1, 50],
    ["particle", "sizeEnd", "Size at end %", 40, 0, 300],
    ["particle", "spin", "Spin °", 0, -720, 720],
    ["particle", "align", "Face direction", "no", ["no", "yes"]],
    ["particle", "opacity", "Opacity %", 100, 0, 100],
    ["particle", "fadeIn", "Fade in %", 0, 0, 100],
    ["particle", "fadeOut", "Fade out %", 50, 0, 100],
    ["color", "tint", "Coloring", "gradient", ["gradient", "random", "image"]],
    ["color", "from", "Start color", "#ffe27a"],
    ["color", "to", "End color", "#ff3b1f"],
    ["color", "glow", "Glow %", 30, 0, 100],
    ["color", "blend", "Blend", "add", ["add", "normal"]],
    [
      "output",
      "width",
      "Frame width",
      "256",
      ["64", "128", "256", "512", "1024"],
    ],
    [
      "output",
      "height",
      "Frame height",
      "256",
      ["64", "128", "256", "512", "1024"],
    ],
    ["output", "frames", "Frames", 24, 2, 64],
    ["output", "fps", "FPS", 20, 1, 50],
    [
      "output",
      "gifBg",
      "GIF background",
      "transparent",
      ["transparent", "black"],
    ],
  ];
  // Each preset only lists what differs from the defaults; "shape", "x" and "y" set shape and origin
  const PRESETS = {
    Explosion: { speed: 60, drag: 3 },
    Implosion: {
      area: "ring",
      radius: 45,
      speed: -40,
      spread: 0,
      fadeIn: 40,
      fadeOut: 10,
      from: "#b48cff",
      to: "#ffffff",
    },
    Fade: {
      area: "disc",
      radius: 25,
      speed: 3,
      fadeIn: 40,
      fadeOut: 60,
      from: "#ffffff",
      to: "#888888",
    },
    Fountain: {
      mode: "loop",
      spread: 30,
      speed: 90,
      gravity: 150,
      from: "#aee6ff",
      to: "#2a6bff",
      y: 0.85,
    },
    Fire: {
      mode: "loop",
      spread: 25,
      speed: 45,
      count: 100,
      size: 14,
      sizeEnd: 10,
      y: 0.85,
    },
    Smoke: {
      mode: "loop",
      spread: 30,
      speed: 35,
      size: 16,
      sizeEnd: 250,
      opacity: 45,
      fadeIn: 25,
      from: "#999999",
      to: "#333333",
      blend: "normal",
      glow: 0,
      y: 0.85,
    },
    Sparks: {
      shape: "streak",
      align: "yes",
      speed: 90,
      gravity: 90,
      size: 7,
      from: "#ffffff",
      to: "#ff9d00",
    },
    Rain: {
      mode: "loop",
      area: "top",
      angle: 100,
      spread: 2,
      speed: 130,
      shape: "streak",
      align: "yes",
      size: 6,
      fadeOut: 10,
      random: 20,
      from: "#bfdcff",
      to: "#6f9bd8",
      glow: 0,
      y: 0.05,
    },
    Snow: {
      mode: "loop",
      area: "top",
      angle: 90,
      spread: 30,
      speed: 85,
      wobble: 4,
      size: 3,
      from: "#ffffff",
      to: "#dce9ff",
      fadeOut: 20,
      y: 0.05,
    },
    Confetti: {
      shape: "square",
      tint: "random",
      spread: 80,
      speed: 90,
      gravity: 130,
      spin: 540,
      wobble: 3,
      size: 4,
      glow: 0,
      blend: "normal",
      fadeOut: 20,
      y: 0.8,
    },
    Fireworks: {
      count: 140,
      speed: 55,
      gravity: 40,
      drag: 3,
      size: 4,
      tint: "random",
      shape: "star",
    },
    Vortex: {
      mode: "loop",
      area: "ring",
      radius: 40,
      speed: -35,
      spread: 0,
      swirl: 360,
      fadeIn: 30,
      from: "#5ef0ff",
      to: "#7a2cff",
    },
    Portal: {
      mode: "loop",
      area: "ring",
      radius: 30,
      speed: 2,
      swirl: 180,
      count: 150,
      size: 6,
      fadeIn: 30,
      from: "#d27cff",
      to: "#3a1fff",
    },
    Bubbles: {
      mode: "loop",
      area: "bottom",
      angle: 270,
      spread: 10,
      speed: 70,
      wobble: 5,
      shape: "ring",
      size: 7,
      sizeEnd: 120,
      count: 30,
      from: "#ffffff",
      to: "#8fd8ff",
      y: 0.95,
    },
    "Magic sparkle": {
      mode: "loop",
      area: "disc",
      radius: 25,
      speed: 8,
      shape: "star",
      size: 9,
      sizeEnd: 0,
      fadeIn: 30,
      spin: 180,
      from: "#fff6b0",
      to: "#ff7ad9",
    },
    Dust: {
      area: "disc",
      radius: 8,
      angle: 270,
      spread: 180,
      speed: 30,
      drag: 3,
      size: 14,
      sizeEnd: 220,
      opacity: 40,
      from: "#bba98a",
      to: "#6e6252",
      blend: "normal",
      glow: 0,
      y: 0.8,
    },
    Leaves: {
      mode: "loop",
      area: "top",
      angle: 90,
      spread: 40,
      speed: 70,
      wobble: 10,
      spin: 300,
      shape: "square",
      count: 25,
      size: 5,
      from: "#9bd35a",
      to: "#c46a1c",
      blend: "normal",
      glow: 0,
      y: 0.05,
    },
    "Blood splatter": {
      spread: 140,
      speed: 70,
      gravity: 120,
      size: 6,
      random: 90,
      from: "#d1001f",
      to: "#4a0009",
      blend: "normal",
      glow: 0,
      fadeOut: 25,
    },
    Shockwave: {
      area: "ring",
      radius: 2,
      speed: 48,
      drag: 2,
      random: 0,
      count: 120,
      shape: "soft",
      spread: 0,
      from: "#ffffff",
      to: "#59c8ff",
    },
    Healing: {
      mode: "loop",
      area: "disc",
      radius: 20,
      spread: 0,
      speed: 35,
      shape: "star",
      count: 30,
      size: 7,
      fadeIn: 30,
      from: "#d9ffe0",
      to: "#21d663",
      y: 0.65,
    },
    Embers: {
      mode: "loop",
      area: "bottom",
      spread: 40,
      speed: 80,
      wobble: 6,
      size: 2.5,
      count: 80,
      y: 0.95,
    },
    "Poison cloud": {
      mode: "loop",
      area: "disc",
      radius: 15,
      speed: 12,
      size: 22,
      sizeEnd: 170,
      opacity: 40,
      fadeIn: 35,
      from: "#9cff57",
      to: "#31551f",
      blend: "normal",
    },
    "Muzzle flash": {
      angle: 0,
      spread: 35,
      speed: 70,
      drag: 6,
      size: 12,
      sizeEnd: 0,
      frames: 10,
      fps: 30,
      x: 0.2,
    },
    Fireflies: {
      mode: "loop",
      area: "box",
      radius: 40,
      speed: 4,
      wobble: 12,
      count: 25,
      size: 4,
      fadeIn: 40,
      from: "#f6ff8a",
      to: "#9fdc3a",
      glow: 80,
    },
  };

  const values = {},
    inputs = {},
    cache = new Map();
  let images = [],
    particles = [],
    origin = { x: 0.5, y: 0.5 },
    seed = 1,
    fit = 1,
    hq = false;
  let dirty = false,
    hover = null,
    cross = 0;

  const makeCanvas = (w, h) =>
    Object.assign(document.createElement("canvas"), {
      width: Math.max(1, Math.round(w)),
      height: Math.max(1, Math.round(h)),
    });

  // Seeded random: the same seed always gives the same effect, so export matches preview
  function generator(start) {
    let state = start;
    return () => {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shapeSprite(shape) {
    const canvas = makeCanvas(128, 128),
      ctx = canvas.getContext("2d");
    ctx.fillStyle = ctx.strokeStyle = "#fff";
    ctx.translate(64, 64);
    ctx.beginPath();
    if (shape === "soft") {
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 64);
      gradient.addColorStop(0.2, "#fff");
      gradient.addColorStop(1, "rgb(255 255 255 / 0)");
      ctx.fillStyle = gradient;
      ctx.arc(0, 0, 64, 0, 7);
    } else if (shape === "square") ctx.rect(-48, -48, 96, 96);
    else if (shape === "streak") ctx.ellipse(0, 0, 64, 7, 0, 0, 7);
    else if (shape === "star") {
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? 14 : 64,
          a = (i * Math.PI) / 4;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
    } else ctx.arc(0, 0, shape === "ring" ? 56 : 60, 0, 7);
    if (shape === "ring") {
      ctx.lineWidth = 10;
      ctx.stroke();
    } else ctx.fill();
    return canvas;
  }

  function colored(index, color) {
    const key = `${index}|${color}`;
    if (!cache.has(key)) {
      const source =
        index === "glow"
          ? shapeSprite("soft")
          : images[index] || shapeSprite($("shape").value);
      const scale = Math.min(1, 256 / Math.max(source.width, source.height));
      const canvas = makeCanvas(source.width * scale, source.height * scale),
        ctx = canvas.getContext("2d");
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      if (color) {
        ctx.globalCompositeOperation = "multiply";
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = "destination-in";
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      }
      cache.set(key, canvas);
    }
    return cache.get(key);
  }

  const mix = (a, b, t) =>
    "#" +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(a.slice(i, i + 2), 16) * (1 - t) +
            parseInt(b.slice(i, i + 2), 16) * t,
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("");

  // Where one particle is at a given age (0 to 1), in pixels relative to the origin
  function state(p, age) {
    const v = values,
      W = +v.width,
      H = +v.height,
      unit = Math.min(W, H) / 100;
    const jitter = v.random / 100;
    const radius = v.radius * unit,
      around = p.a * Math.PI * 2;
    let x = 0,
      y = 0;
    if (v.area === "ring" || v.area === "disc") {
      const r = v.area === "ring" ? radius : radius * Math.sqrt(p.b);
      x = Math.cos(around) * r;
      y = Math.sin(around) * r;
    } else if (v.area === "box") {
      x = (p.a - 0.5) * radius * 2;
      y = (p.b - 0.5) * radius * 2;
    } else if (v.area === "top" || v.area === "bottom")
      x = (p.a - 0.5) * W * 0.9;
    // With no spread on a ring or disc, particles move straight out from the centre (or in)
    const radial =
      v.spread === 0 && (x || y) && (v.area === "ring" || v.area === "disc");
    const direction = radial
      ? Math.atan2(y, x)
      : ((v.angle + (p.c - 0.5) * v.spread) * Math.PI) / 180;
    const speed = v.speed * unit * (1 - jitter * p.d * 0.8);
    const travel = v.drag ? (1 - Math.exp(-v.drag * age)) / v.drag : age;
    x += Math.cos(direction) * speed * travel + (v.wind * unit * age * age) / 2;
    y +=
      Math.sin(direction) * speed * travel + (v.gravity * unit * age * age) / 2;
    const turn = (v.swirl * age * Math.PI) / 180;
    [x, y] = [
      x * Math.cos(turn) - y * Math.sin(turn),
      x * Math.sin(turn) + y * Math.cos(turn),
    ];
    x += Math.sin(age * 12 + p.e * 6) * v.wobble * unit * 0.5;
    const size =
      v.size *
      unit *
      (1 - jitter * p.f * 0.7) *
      (1 + (v.sizeEnd / 100 - 1) * age);
    return { x, y, size };
  }

  // Phase goes from 0 to 1; returns the particle's age, or null when it is not alive
  function ageOf(p, phase) {
    if (values.mode === "loop") return (phase - p.birth + 1) % 1;
    const age = phase / (1 - p.g * 0.3 * (values.random / 100));
    return age <= 1 ? age : null;
  }

  const framePhase = (i) =>
    i / (values.mode === "loop" ? values.frames : values.frames - 1);

  // Shrinks the whole effect until no particle (or its glow) touches the frame edge
  function computeFit() {
    const W = +values.width,
      H = +values.height,
      ox = origin.x * W,
      oy = origin.y * H;
    fit = 1;
    for (let i = 0; i < values.frames; i++)
      for (const p of particles) {
        const age = ageOf(p, framePhase(i));
        if (age === null) continue;
        const s = state(p, age),
          r = s.size * Math.max(0.75, values.glow / 50);
        for (const [need, room] of [
          [s.x + r, W - ox],
          [r - s.x, ox],
          [s.y + r, H - oy],
          [r - s.y, oy],
        ]) {
          if (need * fit > room) fit = room / need;
        }
      }
  }

  function render(ctx, phase, scale) {
    const v = values,
      ox = origin.x * v.width,
      oy = origin.y * v.height;
    ctx.globalCompositeOperation =
      v.blend === "add" ? "lighter" : "source-over";
    for (const p of particles) {
      const age = ageOf(p, phase);
      if (age === null) continue;
      const s = state(p, age),
        size = s.size * fit * scale;
      const alpha =
        (v.opacity / 100) *
        Math.min(
          1,
          v.fadeIn ? (age * 100) / v.fadeIn : 1,
          v.fadeOut ? ((1 - age) * 100) / v.fadeOut : 1,
        );
      if (size <= 0 || alpha <= 0) continue;
      const color =
        v.tint === "image"
          ? ""
          : v.tint === "random"
            ? mix(
                ["#ff3b5c", "#ffb020", "#ffe94a", "#3ee67a"][p.h & 3],
                ["#27c4ff", "#8a5bff", "#ff5ec8", "#ffffff"][p.h >> 2],
                (p.h % 3) / 4,
              )
            : mix(v.from, v.to, Math.round(age * 15) / 15);
      const sprite = colored(images.length ? p.h % images.length : 0, color);
      let angle = ((v.spin * age * Math.PI) / 180) * (p.e > 0.5 ? 1 : -1);
      if (v.align === "yes") {
        const next = state(p, age + 0.01);
        angle = Math.atan2(next.y - s.y, next.x - s.x);
      }
      const unit = size / Math.max(sprite.width, sprite.height);
      ctx.save();
      ctx.translate((ox + s.x * fit) * scale, (oy + s.y * fit) * scale);
      if (v.glow) {
        const halo = size * (v.glow / 25);
        ctx.globalAlpha = alpha * 0.35;
        ctx.drawImage(
          colored("glow", color || v.from),
          -halo / 2,
          -halo / 2,
          halo,
          halo,
        );
      }
      ctx.globalAlpha = alpha;
      ctx.rotate(angle);
      ctx.drawImage(
        sprite,
        (-sprite.width * unit) / 2,
        (-sprite.height * unit) / 2,
        sprite.width * unit,
        sprite.height * unit,
      );
      ctx.restore();
    }
  }

  function frameCanvas(i, scale = 1) {
    const canvas = makeCanvas(values.width * scale, values.height * scale);
    render(
      canvas.getContext("2d", { willReadFrequently: true }),
      framePhase(i),
      scale,
    );
    return canvas;
  }

  function sheetCanvas(scale) {
    const cols = Math.ceil(Math.sqrt(values.frames)),
      rows = Math.ceil(values.frames / cols);
    const w = Math.max(1, Math.round(values.width * scale)),
      h = Math.max(1, Math.round(values.height * scale));
    const sheet = makeCanvas(cols * w, rows * h),
      ctx = sheet.getContext("2d");
    for (let i = 0; i < values.frames; i++)
      ctx.drawImage(
        frameCanvas(i, scale),
        (i % cols) * w,
        Math.floor(i / cols) * h,
      );
    return { sheet, cols, rows };
  }

  const previewScale = () =>
    hq ? 1 : Math.min(1, 256 / Math.max(values.width, values.height));

  function rebuild() {
    dirty = false;
    cache.clear();
    const random = generator(seed);
    particles = Array.from({ length: values.count }, (_, i) => {
      const p = { birth: i / values.count };
      for (const key of "abcdefg") p[key] = random();
      p.h = Math.floor(random() * 16);
      return p;
    });
    computeFit();
    const sheet = $("sheet"),
      source = sheetCanvas(
        Math.min(previewScale(), 160 / Math.max(values.width, values.height)),
      ).sheet;
    sheet.width = source.width;
    sheet.height = source.height;
    sheet.getContext("2d").drawImage(source, 0, 0);
    $("status").textContent =
      fit < 0.99
        ? `Scaled to ${Math.round(fit * 100)}% so nothing gets cut.`
        : "";
  }
  const update = () => {
    dirty = true;
  };

  function tick(time) {
    if (dirty) rebuild();
    const canvas = $("fx"),
      scale = previewScale();
    const w = Math.round(values.width * scale),
      h = Math.round(values.height * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);
    render(
      ctx,
      framePhase(Math.floor((time / 1000) * values.fps) % values.frames),
      scale,
    );
    // Crosshair fades in while the pointer is over the preview, and out after it leaves
    cross +=
      ((hover || document.activeElement === canvas ? 1 : 0) - cross) * 0.15;
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = cross;
    ctx.strokeStyle = getComputedStyle(document.body).color;
    ctx.lineWidth = Math.max(1, w / 300);
    for (const [point, alpha] of [
      [origin, 1],
      [hover, 0.4],
    ]) {
      if (!point) continue;
      const x = point.x * w,
        y = point.y * h,
        r = w / 14;
      ctx.globalAlpha = cross * alpha;
      ctx.beginPath();
      ctx.moveTo(x - r, y);
      ctx.lineTo(x + r, y);
      ctx.moveTo(x, y - r);
      ctx.lineTo(x, y + r);
      ctx.moveTo(x + r / 2, y);
      ctx.arc(x, y, r / 2, 0, 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(tick);
  }

  function setValue(key, value) {
    const [, , , def, min, max] = CONTROLS.find(
      (control) => control[1] === key,
    );
    if (typeof def === "number") value = Math.min(max, Math.max(min, value));
    values[key] = value;
    for (const input of inputs[key]) input.value = value;
    update();
  }

  for (const [panel, key, label, def, min, max] of CONTROLS) {
    const row = document.createElement(
      typeof def === "number" ? "div" : "label",
    );
    if (typeof def === "number") {
      row.className = "slider";
      const step = key === "size" || key === "drag" ? 0.5 : 1;
      row.innerHTML = `<span>${label}</span><input type="range" aria-label="${label}" min="${min}" max="${max}" step="${step}"><input type="number" aria-label="${label} value" min="${min}" max="${max}" step="${step}"><button type="button" aria-label="Reset ${label}">Reset</button>`;
      row.querySelector("button").onclick = () => setValue(key, def);
    } else if (Array.isArray(min)) {
      row.innerHTML = `${label} <select>${min.map((option) => `<option>${option}</option>`).join("")}</select>`;
    } else row.innerHTML = `${label} <input type="color">`;
    inputs[key] = [...row.querySelectorAll("input, select")];
    for (const input of inputs[key]) {
      input[input.type === "number" ? "onchange" : "oninput"] = () =>
        setValue(
          key,
          typeof def !== "number"
            ? input.value
            : input.value === ""
              ? def
              : +input.value,
        );
    }
    $(panel).append(row);
    setValue(key, def);
  }

  function applyPreset(name) {
    const preset = PRESETS[name];
    for (const control of CONTROLS)
      if (control[0] !== "output")
        setValue(control[1], preset[control[1]] ?? control[3]);
    for (const key of ["frames", "fps"])
      setValue(key, preset[key] ?? CONTROLS.find((c) => c[1] === key)[3]);
    $("shape").value = preset.shape ?? "soft";
    if (images.length) setValue("tint", "image");
    origin = { x: preset.x ?? 0.5, y: preset.y ?? 0.5 };
  }
  $("preset").append(...Object.keys(PRESETS).map((name) => new Option(name)));
  $("preset").onchange = () => applyPreset($("preset").value);
  $("shape").onchange = update;
  $("reseed").onclick = () => {
    seed = Math.floor(Math.random() * 1e9);
    update();
  };
  $("files").onchange = async (event) => {
    try {
      images = await Promise.all(
        [...event.target.files].map((file) => createImageBitmap(file)),
      );
      setValue("tint", "image");
    } catch {
      $("status").textContent = "One of the images could not be read.";
    }
  };
  $("clear").onclick = () => {
    images = [];
    $("files").value = "";
    setValue("tint", "gradient");
  };

  const fx = $("fx");
  const point = (event) => {
    const rect = fx.getBoundingClientRect();
    const clamp = (n) => Math.min(0.95, Math.max(0.05, n));
    return {
      x: clamp((event.clientX - rect.left) / rect.width),
      y: clamp((event.clientY - rect.top) / rect.height),
    };
  };
  fx.onpointermove = (event) => {
    hover = point(event);
  };
  fx.onpointerleave = () => {
    hover = null;
  };
  fx.onpointerdown = (event) => {
    origin = point(event);
    update();
  };
  fx.onkeydown = (event) => {
    const move = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key];
    if (!move) return;
    event.preventDefault();
    origin = {
      x: Math.min(0.95, Math.max(0.05, origin.x + move[0] / 50)),
      y: Math.min(0.95, Math.max(0.05, origin.y + move[1] / 50)),
    };
    update();
  };

  function setHq(on) {
    hq = on;
    $("hq").setAttribute("aria-pressed", on);
    $("hq").textContent = `HD preview: ${on ? "on" : "off"}`;
    update();
  }
  $("hq").onclick = () => {
    if (hq) return setHq(false);
    $("hqWarning").returnValue = "";
    $("hqWarning").showModal();
  };
  $("hqWarning").onclose = () => {
    if ($("hqWarning").returnValue === "ok") setHq(true);
  };

  function save(blob, name) {
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), {
      href: url,
      download: name,
    }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  const fileName = () => `LTC_${$("preset").value.replace(/ /g, "_")}`;

  $("sheetBtn").onclick = () => {
    if (dirty) rebuild();
    const { sheet, cols, rows } = sheetCanvas(1);
    sheet.toBlob((blob) => {
      if (!blob) {
        $("status").textContent =
          "Sheet too large. Use fewer frames or a smaller size.";
        return;
      }
      save(blob, `${fileName()}_${cols}x${rows}.png`);
      $("status").textContent =
        `Done: ${cols} columns, ${rows} rows, ${values.frames} frames.`;
    }, "image/png");
  };

  let worker;
  $("gifBtn").onclick = async () => {
    $("gifBtn").disabled = true;
    $("status").textContent = "Exporting...";
    try {
      if (dirty) rebuild();
      if (!worker) {
        const response = await fetch(
          "https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.worker.js",
        );
        if (!response.ok) throw new Error("GIF worker did not load");
        worker = URL.createObjectURL(await response.blob());
      }
      const black = values.gifBg === "black";
      const gif = new GIF({
        workers: 2,
        quality: 1,
        width: +values.width,
        height: +values.height,
        workerScript: worker,
        transparent: black ? null : 0x00ff00,
      });
      for (let i = 0; i < values.frames; i++) {
        const canvas = frameCanvas(i),
          ctx = canvas.getContext("2d");
        if (black) {
          ctx.globalCompositeOperation = "destination-over";
          ctx.fillStyle = "#000";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else {
          // GIF has no partial alpha: pure green marks the transparent pixels
          const image = ctx.getImageData(0, 0, canvas.width, canvas.height),
            data = image.data;
          for (let p = 0; p < data.length; p += 4) {
            if (data[p + 3] < 64) data.set([0, 255, 0], p);
            data[p + 3] = 255;
          }
          ctx.putImageData(image, 0, 0);
        }
        gif.addFrame(canvas, { delay: 1000 / values.fps });
      }
      gif.on("finished", (blob) => {
        save(blob, `${fileName()}.gif`);
        $("status").textContent = "Done.";
        $("gifBtn").disabled = false;
      });
      gif.render();
    } catch (error) {
      $("status").textContent = `Export failed: ${error.message}`;
      $("gifBtn").disabled = false;
    }
  };

  applyPreset("Explosion");
  requestAnimationFrame(tick);
})();
