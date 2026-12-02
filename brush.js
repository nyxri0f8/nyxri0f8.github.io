/* =================================================================
   Brush trail — the pointer (and scrolling) paints sumi strokes
   with bristles; strokes stick to the page as it scrolls and fade
   away smoothly.
================================================================= */
export function createBrush(canvas) {
  const g = canvas.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  const BR = 14; // bristles
  const bristles = Array.from({ length: BR }, (_, i) => ({ o: (i / (BR - 1) - 0.5), a: 0.25 + Math.random() * 0.5, w: 0.6 + Math.random() * 1.6, j: Math.random() }));
  // each live stroke point: x, y (screen), born time
  let pts = [];
  let ptr = null, lastScroll = scrollY, dark = false;

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  addEventListener("resize", resize);

  function push(x, y) {
    const now = performance.now();
    const prev = pts[pts.length - 1];
    if (prev && Math.hypot(prev.x - x, prev.y - y) < 2) return;
    const speed = prev ? Math.hypot(prev.x - x, prev.y - y) / Math.max(16, now - prev.t) : 0;
    pts.push({ x, y, t: now, s: speed, gap: !prev || now - prev.t > 140 });
    if (pts.length > 260) pts.shift();
  }
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    ptr = { x: e.clientX, y: e.clientY };
    push(ptr.x, ptr.y);
  }, { passive: true });
  addEventListener("pointerleave", () => { ptr = null; });

  const LIFE = 1400;
  function frame(now) {
    requestAnimationFrame(frame);
    const dy = scrollY - lastScroll;
    lastScroll = scrollY;
    if (dy) {
      pts.forEach((p) => { p.y -= dy; });        // ink stays on the paper
      if (ptr) push(ptr.x + Math.sin(now / 160) * 6, ptr.y);   // scrolling drags the brush
    }
    pts = pts.filter((p) => now - p.t < LIFE);
    g.clearRect(0, 0, W, H);
    if (pts.length < 2) return;
    const col = dark ? "241,236,226" : "22,19,16";
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (b.gap) continue;
      const age = (now - b.t) / LIFE;
      const fade = Math.pow(1 - age, 1.8);
      const dx = b.x - a.x, dyy = b.y - a.y, len = Math.hypot(dx, dyy) || 1;
      const nx = -dyy / len, ny = dx / len;
      // fast strokes are thin and dry, slow strokes are heavy
      const width = Math.max(9, 34 - b.s * 7) * (0.5 + 0.5 * fade);
      for (const br of bristles) {
        // dry brush: bristles drop out as the stroke speeds up or ages
        if (br.j < age * 0.8 + b.s * 0.06) continue;
        const off = br.o * width;
        g.strokeStyle = `rgba(${col},${br.a * fade * 0.55})`;
        g.lineWidth = br.w;
        g.beginPath();
        g.moveTo(a.x + nx * off, a.y + ny * off);
        g.lineTo(b.x + nx * off, b.y + ny * off);
        g.stroke();
      }
    }
  }
  requestAnimationFrame(frame);
  return { setDark(v) { dark = v; } };
}
