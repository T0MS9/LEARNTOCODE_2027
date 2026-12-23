(() => {
  const canvas = document.querySelector(".dust");
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lowPower = navigator.hardwareConcurrency <= 4;
  let width, height, color, particles;

  const createParticle = () => ({
    x: Math.random() * width,
    // Squaring the random value packs more dust near the bottom
    y: height - Math.random() ** 2 * height,
    radius: 0.5 + Math.random() * 1.5,
    speed: 0.05 + Math.random() * 0.15,
    drift: (Math.random() - 0.5) * 0.1,
  });

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    for (const p of particles) {
      // Opacity falls to zero towards the top of the canvas
      ctx.globalAlpha = 0.6 * (p.y / height);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function animate() {
    for (const p of particles) {
      p.y -= p.speed;
      p.x += p.drift;
      if (p.y < 0) Object.assign(p, createParticle(), { y: height });
    }
    draw();
    requestAnimationFrame(animate); // browsers pause this in hidden tabs
  }

  const readColor = () => {
    color = getComputedStyle(document.documentElement).getPropertyValue("--color-particle").trim();
  };

  function resize() {
    const ratio = Math.min(devicePixelRatio, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.scale(ratio, ratio);
    const count = Math.min(120, Math.round(width / 12)) / (lowPower ? 2 : 1);
    particles = Array.from({ length: Math.round(count) }, createParticle);
    draw();
  }

  readColor();
  resize();
  addEventListener("resize", resize);
  document.addEventListener("themechange", () => { readColor(); draw(); });
  if (!reducedMotion) animate();
})();
