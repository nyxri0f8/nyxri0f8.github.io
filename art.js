/* =================================================================
   Procedural ink paintings drawn on canvas: mountain ranges,
   sakura branches and trees, a torii gate, and a town with a pagoda.
   Everything is seeded, so it draws the same every visit.
================================================================= */
export function rng(seed) {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
function noise1(r) {
  const N = 512, v = Array.from({ length: N }, r);
  return (x) => {
    const i = Math.floor(x), f = x - i, a = v[((i % N) + N) % N], b = v[(((i + 1) % N) + N) % N];
    const u = f * f * (3 - 2 * f);
    return a + (b - a) * u;
  };
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const INK = "22,19,16";


/* fade every edge of a texture so planes never show a hard border */
export function edgeFade(g, w, h, m = 0.12) {
  g.save();
  g.globalCompositeOperation = "destination-out";
  const side = (x0, y0, x1, y1, rx, ry, rw, rh) => {
    const grd = g.createLinearGradient(x0, y0, x1, y1);
    grd.addColorStop(0, "rgba(0,0,0,1)"); grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd; g.fillRect(rx, ry, rw, rh);
  };
  const mx = w * m, my = h * m;
  side(0, 0, mx, 0, 0, 0, mx, h); side(w, 0, w - mx, 0, w - mx, 0, mx, h);
  side(0, 0, 0, my, 0, 0, w, my); side(0, h, 0, h - my, 0, h - my, w, my);
  g.restore();
}
/* brush texture over painted areas: streaks, grain and weathering, only where paint exists */
export function inkify(g, w, h, seed = 1, amt = 1) {
  const r = rng(seed);
  g.save();
  g.globalCompositeOperation = "source-atop";
  for (let i = 0; i < (w * h) / 900 * amt; i++) {
    const x = r() * w, y = r() * h, len = 10 + r() * 60, light = r() < 0.55;
    g.strokeStyle = light ? `rgba(240,232,220,${0.05 + r() * 0.12})` : `rgba(${INK},${0.04 + r() * 0.1})`;
    g.lineWidth = 0.6 + r() * 2.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 8, y + len); g.stroke();
  }
  for (let i = 0; i < (w * h) / 220 * amt; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(${INK},${r() * 0.12})` : `rgba(250,244,234,${r() * 0.12})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
  // soft wash blotches
  for (let i = 0; i < 26 * amt; i++) {
    const x = r() * w, y = r() * h, R = 40 + r() * 160;
    const grd = g.createRadialGradient(x, y, 0, x, y, R);
    grd.addColorStop(0, `rgba(${INK},${0.05 + r() * 0.07})`); grd.addColorStop(1, `rgba(${INK},0)`);
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
  }
  g.restore();
}

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")];
}

/* a tapering brush stroke along a quadratic curve, with dry-brush streaks */
export function brush(g, x0, y0, cx, cy, x1, y1, w0, w1, col = INK, a = 0.92, r = Math.random) {
  const N = Math.max(8, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4));
  const P = (t) => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1];
  g.lineCap = "round";
  let [px, py] = P(0);
  for (let i = 1; i <= N; i++) {
    const t = i / N, [x, y] = P(t);
    const w = w0 + (w1 - w0) * t;
    g.strokeStyle = `rgba(${col},${a * (0.85 + 0.15 * r())})`;
    g.lineWidth = w * (0.9 + 0.2 * r());
    g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
    px = x; py = y;
  }
  // dry streaks
  if (w0 > 5) {
    for (let s = 0; s < 3; s++) {
      const off = (r() - 0.5) * w0 * 0.7;
      g.strokeStyle = `rgba(255,248,240,${0.1 + r() * 0.12})`;
      g.lineWidth = 0.6 + r() * 1.2;
      g.beginPath();
      const t0 = r() * 0.5, t1 = t0 + 0.2 + r() * 0.3;
      for (let k = 0; k <= 10; k++) {
        const t = t0 + (t1 - t0) * (k / 10), [x, y] = P(t);
        const ang = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
        const xx = x + Math.cos(ang) * off * (1 - t * 0.6), yy = y + Math.sin(ang) * off * (1 - t * 0.6);
        k ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
      }
      g.stroke();
    }
  }
}

/* one sakura flower (five notched petals) */
export function flower(g, x, y, R, rot, r = Math.random, alpha = 1) {
  g.save();
  g.translate(x, y); g.rotate(rot);
  g.globalAlpha = alpha;
  const deep = r() < 0.3;
  for (let k = 0; k < 5; k++) {
    g.save();
    g.rotate((k * Math.PI * 2) / 5);
    const grd = g.createLinearGradient(0, 0, 0, -R);
    grd.addColorStop(0, deep ? "#d9627f" : "#e88aa1");
    grd.addColorStop(0.45, deep ? "#f2b2c1" : "#f8cdd7");
    grd.addColorStop(1, "#fff3f5");
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(R * 0.55, -R * 0.25, R * 0.5, -R * 0.95, R * 0.14, -R);
    g.lineTo(0, -R * 0.86);
    g.lineTo(-R * 0.14, -R);
    g.bezierCurveTo(-R * 0.5, -R * 0.95, -R * 0.55, -R * 0.25, 0, 0);
    g.fill();
    g.strokeStyle = "rgba(214,120,145,.35)"; g.lineWidth = 0.6; g.stroke();
    g.restore();
  }
  // stamens
  g.strokeStyle = "#b8405f"; g.fillStyle = "#e6b04a"; g.lineWidth = Math.max(0.6, R * 0.05);
  for (let k = 0; k < 9; k++) {
    const a = r() * Math.PI * 2, l = R * (0.25 + r() * 0.18);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.stroke();
    g.beginPath(); g.arc(Math.cos(a) * l, Math.sin(a) * l, Math.max(0.8, R * 0.05), 0, 7); g.fill();
  }
  g.fillStyle = "#a8304f"; g.beginPath(); g.arc(0, 0, R * 0.12, 0, 7); g.fill();
  g.restore();
}
function bud(g, x, y, R, rot) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = "#d4607e";
  g.beginPath(); g.ellipse(0, 0, R * 0.32, R * 0.5, 0, 0, 7); g.fill();
  g.fillStyle = "rgba(60,40,30,.8)";
  g.beginPath(); g.ellipse(0, R * 0.45, R * 0.18, R * 0.16, 0, 0, 7); g.fill();
  g.restore();
}

/* recursive branching with blossom clusters at the tips */
function growTree(g, r, x, y, ang, len, wid, depth, tips, opts) {
  const x1 = x + Math.cos(ang) * len, y1 = y + Math.sin(ang) * len;
  const bend = (r() - 0.5) * 0.7;
  const cx = (x + x1) / 2 + Math.cos(ang + Math.PI / 2) * len * bend * 0.35;
  const cy = (y + y1) / 2 + Math.sin(ang + Math.PI / 2) * len * bend * 0.35 + len * 0.06 * opts.droop;
  brush(g, x, y, cx, cy, x1, y1, wid, wid * 0.64, opts.ink, 0.95, r);
  if (depth <= opts.flowerDepth) tips.push([x1, y1, depth]);
  if (depth <= opts.flowerDepth + 1) tips.push([(x + x1) / 2, (y + y1) / 2, depth + 1]);
  if (depth > 0) {
    const n = depth > opts.depth - 2 ? 2 : r() < 0.55 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const spread = (i - (n - 1) / 2) * (0.42 + r() * 0.38);
      const nAng = ang + spread + (r() - 0.5) * 0.35 + opts.bias;
      growTree(g, r, x1, y1, nAng, len * (0.66 + r() * 0.2), wid * 0.64, depth - 1, tips, opts);
    }
  }
}
function blossoms(g, r, tips, scale, density = 1, haze = 0.32) {
  // soft haze first (a painted wash of colour behind the flowers)
  tips.forEach(([x, y]) => {
    const R = (40 + r() * 60) * scale;
    const grd = g.createRadialGradient(x, y, 0, x, y, R);
    grd.addColorStop(0, `rgba(244,178,196,${haze})`);
    grd.addColorStop(1, "rgba(244,178,196,0)");
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
  });
  const pts = [];
  tips.forEach(([x, y, d]) => {
    const n = Math.round((6 + r() * 9) * (d <= 1 ? 1 : 0.6) * density);
    for (let k = 0; k < n; k++) {
      const a = r() * Math.PI * 2, dist = r() * 38 * scale;
      pts.push([x + Math.cos(a) * dist, y + Math.sin(a) * dist * 0.8]);
    }
  });
  pts.sort((a, b) => a[1] - b[1]);
  pts.forEach(([x, y]) => {
    const R = (7 + r() * 9) * scale;
    if (r() < 0.12) bud(g, x, y, R, r() * 6.28);
    else flower(g, x, y, R, r() * 6.28, r, 0.82 + r() * 0.18);
  });
}

/* hero tree: trunk rising from the lower right, reaching left over the title */
export function sakuraTree(w = 1400, h = 1600, seed = 11) {
  const [c, g] = canvas(w, h);
  const r = rng(seed);
  const tips = [];
  const opts = { depth: 6, flowerDepth: 1, ink: "28,21,17", bias: -0.04, droop: 1 };
  // trunk: a few heavy strokes
  brush(g, w * 0.86, h * 1.02, w * 0.9, h * 0.8, w * 0.74, h * 0.6, 92, 60, opts.ink, 0.97, r);
  brush(g, w * 0.83, h * 1.02, w * 0.8, h * 0.82, w * 0.76, h * 0.62, 50, 34, "40,30,24", 0.6, r);
  growTree(g, r, w * 0.74, h * 0.6, -Math.PI / 2 - 0.55, h * 0.2, 54, 5, tips, opts);
  growTree(g, r, w * 0.76, h * 0.62, -Math.PI / 2 + 0.3, h * 0.15, 38, 4, tips, { ...opts, bias: 0.02 });
  growTree(g, r, w * 0.75, h * 0.66, -Math.PI + 0.45, h * 0.17, 30, 4, tips, { ...opts, bias: 0.06 });
  blossoms(g, r, tips.filter(([x, y]) => x > 0 && x < w && y > 0 && y < h), 1.15, 0.55, 0.12);
  // fallen petals on the ground mist
  for (let i = 0; i < 26; i++) {
    g.save(); g.translate(w * (0.4 + r() * 0.6), h * (0.82 + r() * 0.16)); g.rotate(r() * 6.28);
    g.fillStyle = `rgba(240,170,188,${0.5 + r() * 0.4})`;
    g.beginPath(); g.ellipse(0, 0, 5 + r() * 4, 3 + r() * 2, 0, 0, 7); g.fill(); g.restore();
  }
  return c;
}

/* a whole tree standing on a small inked hillside, for the intro grove.
   side "right" leans in from the right; "left" is the mirror image. */
export function groveTree(w = 1400, h = 1600, seed = 11, side = "right") {
  const [c, g] = canvas(w, h);
  const r = rng(seed + 100);
  const tree = sakuraTree(w, h, seed);
  g.save();
  if (side === "left") { g.translate(w, 0); g.scale(-1, 1); }
  // the hillside the tree grows from: an ink-wash slope with a contour line and grass
  const base = h * 0.9;
  const hill = new Path2D();
  hill.moveTo(w * 0.28, h);
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, x = w * (0.28 + t * 0.78);
    const y = base - Math.sin(t * Math.PI * 0.9) * h * 0.06 - (r() - 0.5) * 6;
    hill.lineTo(x, y);
  }
  hill.lineTo(w * 1.06, h); hill.closePath();
  const hg = g.createLinearGradient(0, base - h * 0.07, 0, h);
  hg.addColorStop(0, `rgba(${INK},.34)`); hg.addColorStop(1, `rgba(${INK},.02)`);
  g.fillStyle = hg; g.fill(hill);
  g.drawImage(tree, 0, 0);
  // roots meeting the ground, then grass tufts over them
  g.strokeStyle = `rgba(${INK},.85)`; g.lineCap = "round";
  for (let k = 0; k < 5; k++) {
    const x0 = w * (0.82 + (r() - 0.5) * 0.06);
    g.lineWidth = 10 - k * 1.5;
    g.beginPath(); g.moveTo(x0, base - h * 0.05); g.quadraticCurveTo(x0 + (r() - 0.5) * 120, base - h * 0.02, x0 + (r() - 0.5) * 220, base + 10); g.stroke();
  }
  for (let i = 0; i < 140; i++) {
    const x = w * (0.35 + r() * 0.68), y = base - Math.sin(((x / w - 0.28) / 0.78) * Math.PI * 0.9) * h * 0.06 + r() * 30;
    g.strokeStyle = `rgba(${INK},${0.25 + r() * 0.45})`; g.lineWidth = 1 + r() * 1.6;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 10, y - 12, x + (r() - 0.5) * 18, y - 18 - r() * 22); g.stroke();
  }
  g.restore();
  inkify(g, w, h, seed, 0.25);
  // mist swallows the foot of the hill and the outer edges
  edgeFade(g, w, h, 0.05);
  g.globalCompositeOperation = "destination-out";
  const m = g.createLinearGradient(0, h * 0.9, 0, h);
  m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(1, "rgba(0,0,0,1)");
  g.fillStyle = m; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "source-over";
  return c;
}

/* a branch entering from one side, for the intro grove */
export function sakuraBranch(w = 1024, h = 1024, seed = 3, side = "left") {
  const [c, g] = canvas(w, h);
  const r = rng(seed);
  const tips = [];
  const opts = { depth: 5, flowerDepth: 1, ink: "30,22,18", bias: side === "left" ? 0.08 : -0.08, droop: 1.6 };
  const x0 = side === "left" ? -10 : w + 10;
  const a0 = side === "left" ? -0.2 : Math.PI + 0.2;
  growTree(g, r, x0, h * (0.45 + r() * 0.15), a0, w * 0.26, 30, 5, tips, opts);
  blossoms(g, r, tips.filter(([x, y]) => x > w * 0.08 && x < w * 0.92 && y > h * 0.08 && y < h * 0.92), 1.2, 0.5, 0.1);
  edgeFade(g, w, h, 0.1);
  return c;
}

/* a mountain range: inked contour, wash that bleeds down into mist, cun strokes, tiny pines */
export function range({ w = 2048, h = 720, seed = 1, side = "both", peak = 0.7, alpha = 0.9, wash = 90, pines = false } = {}) {
  const [c, g] = canvas(w, h);
  const r = rng(seed);
  const n = noise1(r), n2 = noise1(r);
  const ys = [];
  for (let x = 0; x <= w; x += 2) {
    const t = x / w;
    let v = 0, a = 1, f = 3;
    for (let o = 0; o < 5; o++) { const q = 1 - Math.abs(n(t * f + o * 31) * 2 - 1); v += q * q * a; a *= 0.5; f *= 2.1; }
    v /= 1.9;
    let env = 1;
    if (side === "left") env = 1 - smooth(0.32, 0.62, t);
    if (side === "right") env = smooth(0.38, 0.68, t);
    if (side === "both") env = 0.55 + 0.45 * Math.sin(t * Math.PI);
    ys.push(h * (1 - (0.05 + v * peak * env + 0.04 * env)));
  }
  const path = new Path2D();
  path.moveTo(0, h);
  ys.forEach((y, i) => path.lineTo(i * 2, y));
  path.lineTo(w, h); path.closePath();
  g.save();
  g.clip(path);
  g.fillStyle = `rgba(${INK},${0.05 * alpha})`;
  g.fillRect(0, 0, w, h);
  // wash: ridge copies stepping downward, fading — ink bleeding into wet paper
  const ridge = new Path2D();
  ys.forEach((y, i) => (i ? ridge.lineTo(i * 2, y) : ridge.moveTo(0, y)));
  const K = 34;
  for (let k = 0; k < K; k++) {
    g.save();
    g.translate(0, (k / K) * wash * 1.6);
    g.strokeStyle = `rgba(${INK},${alpha * 0.075 * Math.pow(1 - k / K, 1.6)})`;
    g.lineWidth = 6 + k * 1.2;
    g.stroke(ridge);
    g.restore();
  }
  // cun: short slanting strokes following the slope
  for (let i = 0; i < w * 0.22; i++) {
    const xi = Math.floor(r() * (ys.length - 2));
    const x = xi * 2, y = ys[xi] + r() * wash * 0.8;
    const slope = (ys[xi + 1] - ys[xi]) / 2;
    const len = 6 + r() * 26;
    g.strokeStyle = `rgba(${INK},${alpha * (0.06 + r() * 0.16)})`;
    g.lineWidth = 0.8 + r() * 2.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len * Math.sign(slope || 1) * 0.4, y + len * (0.6 + Math.abs(slope) * 0.4)); g.stroke();
  }
  g.restore();
  // contour with varying brush pressure
  g.lineCap = "round";
  for (let i = 1; i < ys.length; i++) {
    const p = n2(i * 0.02);
    if (p < 0.22) continue;
    g.strokeStyle = `rgba(${INK},${alpha * (0.45 + p * 0.55)})`;
    g.lineWidth = 1.2 + p * 4.5;
    g.beginPath(); g.moveTo((i - 1) * 2, ys[i - 1]); g.lineTo(i * 2, ys[i]); g.stroke();
  }
  // bleed specks above the contour
  for (let i = 0; i < w * 0.05; i++) {
    const xi = Math.floor(r() * ys.length);
    g.fillStyle = `rgba(${INK},${alpha * r() * 0.25})`;
    g.beginPath(); g.arc(xi * 2, ys[xi] - r() * 3, r() * 1.6, 0, 7); g.fill();
  }
  if (pines) {
    for (let i = 0; i < 60; i++) {
      const xi = Math.floor(r() * ys.length);
      if (ys[xi] > h * 0.92) continue;
      const x = xi * 2, y = ys[xi], th = 12 + r() * 26;
      g.strokeStyle = `rgba(${INK},${alpha * 0.85})`;
      g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x, y - th); g.stroke();
      for (let k = 0; k < 5; k++) {
        const yy = y - th * (0.3 + k * 0.15), ww = (th * 0.38) * (1 - k * 0.17);
        g.lineWidth = 2.2 - k * 0.25;
        g.beginPath(); g.moveTo(x - ww, yy + 2); g.quadraticCurveTo(x, yy - 3, x + ww, yy + 2); g.stroke();
      }
    }
  }
  edgeFade(g, w, h, 0.04);
  // mist eats the base
  g.globalCompositeOperation = "destination-out";
  const m = g.createLinearGradient(0, h * 0.45, 0, h);
  m.addColorStop(0, "rgba(0,0,0,0)");
  m.addColorStop(1, "rgba(0,0,0,1)");
  g.fillStyle = m; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "source-over";
  return c;
}

/* vermilion torii gate */
export function torii(w = 1600, h = 1300) {
  const [c, g] = canvas(w, h);
  const red = "#c2361f", redD = "#8e2315";
  const pill = (x) => {
    const grd = g.createLinearGradient(x - 40, 0, x + 40, 0);
    grd.addColorStop(0, redD); grd.addColorStop(0.35, red); grd.addColorStop(0.7, "#d4492f"); grd.addColorStop(1, redD);
    g.fillStyle = grd;
    g.beginPath(); g.moveTo(x - 34, h * 0.22); g.lineTo(x + 34, h * 0.22); g.lineTo(x + 42, h); g.lineTo(x - 42, h); g.fill();
    g.fillStyle = "#1a1410"; g.fillRect(x - 46, h * 0.93, 92, h * 0.07);
  };
  pill(w * 0.22); pill(w * 0.78);
  // nuki (tie beam)
  g.fillStyle = red; g.fillRect(w * 0.12, h * 0.33, w * 0.76, 46);
  g.fillStyle = redD; g.fillRect(w * 0.12, h * 0.33 + 38, w * 0.76, 8);
  // gakuzuka + plaque
  g.fillStyle = red; g.fillRect(w * 0.5 - 22, h * 0.19, 44, h * 0.14);
  g.fillStyle = "#1a1410"; g.fillRect(w * 0.5 - 62, h * 0.17, 124, 150);
  g.strokeStyle = "#c9a45c"; g.lineWidth = 4; g.strokeRect(w * 0.5 - 54, h * 0.17 + 8, 108, 134);
  g.fillStyle = "#d7b46a"; g.font = "700 76px 'Shippori Mincho', serif"; g.textAlign = "center"; g.fillText("道", w * 0.5, h * 0.17 + 104);
  g.save(); g.globalCompositeOperation = "source-atop";
  const sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(0.75, "rgba(20,10,5,.12)"); sh.addColorStop(1, "rgba(20,10,5,.35)");
  g.fillStyle = sh; g.fillRect(0, 0, w, h); g.restore();
  // shimaki (red) under kasagi (black, curved)
  g.fillStyle = red;
  g.beginPath(); g.moveTo(w * 0.04, h * 0.12); g.quadraticCurveTo(w * 0.5, h * 0.155, w * 0.96, h * 0.12); g.lineTo(w * 0.96, h * 0.17); g.quadraticCurveTo(w * 0.5, h * 0.2, w * 0.04, h * 0.17); g.fill();
  g.fillStyle = "#16110e";
  g.beginPath(); g.moveTo(0, h * 0.03); g.quadraticCurveTo(w * 0.5, h * 0.12, w, h * 0.03); g.lineTo(w * 0.98, h * 0.11); g.quadraticCurveTo(w * 0.5, h * 0.165, w * 0.02, h * 0.11); g.fill();
  inkify(g, w, h, 5, 0.9);
  // mist at the feet
  g.globalCompositeOperation = "destination-out";
  const m = g.createLinearGradient(0, h * 0.7, 0, h); m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(1, "rgba(0,0,0,.9)");
  g.fillStyle = m; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "source-over";
  return c;
}

/* a town at dusk: rooftops, lanterns, sakura, and a five-storey pagoda */
export function town(w = 2600, h = 1300, seed = 21) {
  const [c, g] = canvas(w, h);
  const r = rng(seed);
  const roof = (x, y, ww, hh, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x - ww * 0.62, y + hh * 0.08);
    g.quadraticCurveTo(x - ww * 0.5, y + hh * 0.02, x - ww * 0.4, y - hh * 0.55);
    g.lineTo(x + ww * 0.4, y - hh * 0.55);
    g.quadraticCurveTo(x + ww * 0.5, y + hh * 0.02, x + ww * 0.62, y + hh * 0.08);
    g.quadraticCurveTo(x, y - hh * 0.06, x - ww * 0.62, y + hh * 0.08);
    g.fill();
  };
  const house = (x, base, ww, hh, depth) => {
    const a = 0.35 + depth * 0.65;
    g.fillStyle = `rgba(226,218,204,${a})`; g.fillRect(x - ww / 2, base - hh, ww, hh);
    g.strokeStyle = `rgba(${INK},${a * 0.6})`; g.lineWidth = 1.5; g.strokeRect(x - ww / 2, base - hh, ww, hh);
    for (let k = 0; k < Math.floor(ww / 34); k++) {
      if (r() < 0.45) {
        g.fillStyle = `rgba(242,183,98,${a * (0.55 + r() * 0.4)})`;
        g.fillRect(x - ww / 2 + 10 + k * 34, base - hh * 0.72, 18, hh * 0.38);
      }
    }
    roof(x, base - hh, ww * 1.15, hh * 0.9, `rgba(${INK},${a * 0.95})`);
  };
  const sakuraPuff = (x, y, R, a) => {
    for (let k = 0; k < 14; k++) {
      const xx = x + (r() - 0.5) * R * 1.6, yy = y + (r() - 0.5) * R;
      const grd = g.createRadialGradient(xx, yy, 0, xx, yy, R * 0.6);
      grd.addColorStop(0, `rgba(240,165,186,${a})`); grd.addColorStop(1, "rgba(240,165,186,0)");
      g.fillStyle = grd; g.beginPath(); g.arc(xx, yy, R * 0.6, 0, 7); g.fill();
    }
  };
  // three rows of houses, back to front
  const rows = [[h * 0.66, 0.55, 0.15], [h * 0.76, 0.8, 0.5], [h * 0.88, 1.05, 1]];
  rows.forEach(([base, s, depth], ri) => {
    let x = -60;
    while (x < w + 80) {
      const ww = (90 + r() * 110) * s, hh = (50 + r() * 60) * s;
      if (Math.abs(x - w * 0.5) > 170 * s || ri === 0) house(x + ww / 2, base, ww, hh, depth);
      if (r() < 0.28) sakuraPuff(x + ww, base - hh * 1.2, 70 * s, 0.25 + depth * 0.25);
      x += ww + 8 * s;
    }
    if (ri === 1) {
      // pagoda rises between the rows
      const px = w * 0.5, base2 = base + 6;
      const tiers = 5;
      let y = base2;
      g.fillStyle = "rgba(110,36,26,.95)";
      for (let t = 0; t < tiers; t++) {
        const bw = 170 - t * 22, bh = 74 - t * 4;
        g.fillStyle = `rgba(${t % 2 ? "92,38,30" : "80,32,26"},.95)`;
        g.fillRect(px - bw / 2, y - bh, bw, bh);
        g.fillStyle = "rgba(242,183,98,.8)";
        g.fillRect(px - 12, y - bh * 0.7, 24, bh * 0.45);
        roof(px, y - bh, bw * 1.75, 70 - t * 5, `rgba(${INK},.97)`);
        y -= bh + 26 - t * 2;
      }
      g.strokeStyle = `rgba(${INK},.97)`; g.lineWidth = 7;
      g.beginPath(); g.moveTo(px, y + 10); g.lineTo(px, y - 150); g.stroke();
      for (let k = 0; k < 9; k++) { g.lineWidth = 3; g.beginPath(); g.moveTo(px - 16, y - 20 - k * 12); g.lineTo(px + 16, y - 20 - k * 12); g.stroke(); }
      g.fillStyle = "#c2361f"; g.beginPath(); g.arc(px, y - 160, 10, 0, 7); g.fill();
    }
  });
  // lantern strings
  for (let s = 0; s < 4; s++) {
    const y0 = h * (0.7 + s * 0.05), x0 = r() * w * 0.2 + (s % 2 ? w * 0.55 : 0), x1 = x0 + w * 0.35;
    g.strokeStyle = `rgba(${INK},.5)`; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, y0 + 50, x1, y0); g.stroke();
    for (let k = 1; k < 12; k++) {
      const t = k / 12, x = x0 + (x1 - x0) * t, y = y0 + 4 * t * (1 - t) * 50 + 14;
      const grd = g.createRadialGradient(x, y, 0, x, y, 26);
      grd.addColorStop(0, "rgba(255,190,110,.6)"); grd.addColorStop(1, "rgba(255,190,110,0)");
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill();
      g.fillStyle = "#c2361f"; g.beginPath(); g.ellipse(x, y, 8, 11, 0, 0, 7); g.fill();
    }
  }
  inkify(g, w, h, 9, 1.1);
  edgeFade(g, w, h, 0.06);
  // ground mist
  g.globalCompositeOperation = "destination-out";
  const m = g.createLinearGradient(0, h * 0.8, 0, h);
  m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(1, "rgba(0,0,0,1)");
  g.fillStyle = m; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "source-over";
  return c;
}

/* sky with a red sun, used behind the intro */
export function sky(w = 1024, h = 1024) {
  const [c, g] = canvas(w, h);
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, "#ece8e1"); grd.addColorStop(0.6, "#e7e1d6"); grd.addColorStop(1, "#efe3d6");
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = "#b8321f";
  g.beginPath(); g.arc(w * 0.5, h * 0.5, w * 0.045, 0, 7); g.fill();
  return c;
}
