/* =================================================================
   Ink world — fullscreen sumi-e landscape (WebGL)
   Layers back→front: paper · sun · far ridge · TITLE · mid ridge ·
   figure (Beato photograph, ink-toned) · mist · near ridge + pines
================================================================= */
import * as THREE from "three";
import { sakuraTree } from "./art.js";

const VERT = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec2  uRes;
uniform float uTime, uScroll;
uniform vec2  uMouse;
uniform float uFar, uMid, uNear, uTitleR, uFigR, uSun, uMist;
uniform sampler2D uTitle, uFig;
uniform vec4  uFigRect;      // x0,y0,w,h in uv space
uniform float uMobile;
uniform vec4  uLetters[8];
uniform float uLetterN;

const vec3 PAPER = vec3(0.906, 0.890, 0.859);
const vec3 INK   = vec3(0.075, 0.068, 0.062);
const vec3 RED   = vec3(0.70, 0.15, 0.11);

vec2 hash2(vec2 p){
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(dot(hash2(i), f), dot(hash2(i + vec2(1,0)), f - vec2(1,0)), u.x),
             mix(dot(hash2(i + vec2(0,1)), f - vec2(0,1)), dot(hash2(i + vec2(1,1)), f - vec2(1,1)), u.x), u.y);
}
float fbm(vec2 p){
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++){ s += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return s;
}
float hash1(float n){ return fract(sin(n) * 43758.5453); }

// ridged multifractal profile -> mountain silhouette height
float ridge(float x, float seed, float freq, float amp, float base){
  float h = 0.0, a = 0.55, f = freq, w = 1.0;
  for (int i = 0; i < 6; i++){
    float n = 1.0 - abs(noise(vec2(x * f, seed + float(i) * 13.1)));
    n = n * n;
    h += n * a * w;
    w = clamp(n * 1.4, 0.0, 1.0);
    f *= 2.07; a *= 0.5;
  }
  return base + h * amp;
}

// one sumi-e mountain layer: returns (occlusion, ink)
// ink concentrates at the contour, washes down into mist; dry-brush streaks; cun texture
vec2 mountain(vec2 p, float h, float slope, float strength, float washLen, float reveal, float seed){
  float wob = noise(p * vec2(55.0, 30.0) + seed) * 0.003 + noise(p * 180.0 + seed) * 0.0012;
  float d = h - p.y + wob;                       // >0 inside the mountain
  float dd = max(d, 0.0);
  float inside = smoothstep(-0.0012, 0.002, d);

  // painted-in from left with a ragged brush front
  float front = reveal * 1.45 - 0.2 + fbm(p * 3.0 + seed) * 0.35;
  float rv = smoothstep(front, front - 0.12, p.x / (uRes.x / uRes.y) );

  // contour: pressure of the brush varies along the stroke, sometimes lifting off
  float press = smoothstep(-0.35, 0.45, noise(vec2(p.x * 4.5, seed)) + 0.25 * noise(vec2(p.x * 17.0, seed + 3.0)));
  float thick = mix(150.0, 38.0, press);
  float edge = exp(-dd * thick) * mix(0.25, 1.0, press);

  // wash: ink diluted with water, pooling unevenly, fading into mist
  float pool = fbm(vec2(p.x * 2.2, p.y * 3.0) + seed * 3.1);
  float wash = exp(-dd / (washLen * (0.6 + 0.9 * (pool + 0.5))));
  wash *= 0.45 + 0.8 * (pool + 0.5);

  // texture strokes follow the slope (hemp-fibre cun), only where the brush ran dry
  vec2 dir = normalize(vec2(1.0, slope * 1.6));
  vec2 q = vec2(dot(p, vec2(dir.y, -dir.x)), dot(p, dir));
  float fibre = noise(vec2(q.x * 120.0, q.y * 9.0) + seed) * 0.6 + noise(vec2(q.x * 260.0, q.y * 20.0) + seed) * 0.4;
  float dryMask = smoothstep(0.0, 0.35, noise(p * 3.5 + seed * 2.0));
  float dry = mix(1.0, smoothstep(-0.35, 0.35, fibre), dryMask * 0.75);
  float cun = smoothstep(0.18, 0.5, fibre) * exp(-dd * 22.0) * dryMask * press;

  float ink = (edge * 0.95 + wash * 0.5) * dry + cun * 0.28;
  // speckled bleed just above the contour (wet ink feathering into paper fibres)
  float bleed = smoothstep(0.0035, 0.0, -d) * (1.0 - inside) * smoothstep(0.25, 0.6, noise(p * 220.0 + seed)) * 0.4 * press;
  ink = (ink * inside + bleed) * strength * rv;
  float occ = inside * rv;
  return vec2(occ, clamp(ink, 0.0, 1.0));
}

// stands of tiny pines along a ridge (near layer)
float pines(vec2 p, float h, float seed){
  float cell = floor(p.x * 120.0);
  float has = step(0.55, hash1(cell + seed)) * step(0.0, noise(vec2(p.x * 3.0, seed)));
  float th = (0.012 + 0.03 * hash1(cell * 1.7 + seed)) * has;
  float y = p.y - h;                                  // height above ridge
  float fx = fract(p.x * 120.0) - 0.5;
  float width = (1.0 - clamp(y / max(th, 1e-4), 0.0, 1.0)) * 0.42;
  float tiers = 0.65 + 0.35 * sin(y * 1400.0 + cell);
  float tree = step(abs(fx), width * tiers) * step(0.0, y) * step(y, th);
  float trunk = step(abs(fx), 0.05) * step(0.0, y) * step(y, th * 0.4) * has;
  return clamp(tree + trunk, 0.0, 1.0) * (0.75 + 0.25 * noise(p * 400.0));
}

void main(){
  float aspect = uRes.x / uRes.y;
  vec2 uv = vUv;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 m = uMouse;

  // ---- paper
  float fib = noise(vec2(p.x * 600.0, p.y * 90.0)) * 0.5 + noise(p * 220.0) * 0.5;
  float blot = fbm(p * 2.2);
  vec3 col = PAPER * (0.985 + fib * 0.035 + blot * 0.03);
  float vig = smoothstep(1.25, 0.35, length((uv - 0.5) * vec2(1.0, 1.25)));
  col *= mix(0.88, 1.0, vig);

  float s = uScroll;

  // ---- sun
  vec2 sc = vec2(aspect * mix(0.47, 0.72, uMobile) + m.x * 0.006, mix(0.79, 0.74, uMobile) + s * 0.18 + m.y * 0.006);
  float sr = mix(0.072, 0.095, uMobile);
  float sd = length(p - sc) + noise(p * 40.0) * 0.004;
  float sun = smoothstep(sr, sr - 0.004, sd) * uSun;
  col = mix(col, mix(RED, RED * 1.15, fbm(p * 18.0)), sun * 0.88);

  // ---- far range
  vec2 pf = p + vec2(m.x * 0.010, s * 0.10 + m.y * 0.006);
  float hf = ridge(pf.x + 3.0, 1.0, 0.8, 0.44, 0.33);
  float sf = (ridge(pf.x + 3.004, 1.0, 0.8, 0.44, 0.33) - hf) / 0.004;
  vec2 L = mountain(pf, hf, sf, 0.36, 0.1, uFar, 1.0);
  col = mix(col, PAPER * 0.99, L.x * 0.7);
  col = mix(col, INK, L.y);

  // high mist band
  float mist1 = smoothstep(0.35, 0.75, fbm(vec2(p.x * 1.3 - uTime * 0.012, p.y * 5.0)) + 0.5) *
                smoothstep(0.30, 0.42, p.y + s * 0.1) * smoothstep(0.62, 0.48, p.y + s * 0.1);
  col = mix(col, PAPER * 1.01, mist1 * 0.55 * uMist);

  // ---- title (sandwiched between ranges)
  vec2 tuv = uv + vec2(m.x * 0.012 / aspect, -s * 0.32 + m.y * 0.008);
  // ragged, dry-brush letter edges
  vec2 jit = vec2(noise(p * vec2(90.0, 40.0)), noise(p * vec2(40.0, 90.0) + 3.0)) * 0.0018;
  float ta = texture2D(uTitle, tuv + jit).a;
  // each letter is painted by a brush travelling top-left → bottom-right, one after another
  float wr = 0.0, wet = 0.0;
  for (int i = 0; i < 8; i++){
    if (float(i) >= uLetterN) break;
    vec4 L4 = uLetters[i];
    if (tuv.x > L4.x - 0.012 && tuv.x < L4.z + 0.012 && tuv.y > L4.y - 0.03 && tuv.y < L4.w + 0.03){
      vec2 lc = (tuv - L4.xy) / max(L4.zw - L4.xy, vec2(1e-4));
      float start = float(i) / uLetterN * 0.8;
      float lp = clamp((uTitleR - start) / 0.26, 0.0, 1.0);
      float along = lc.x * 0.5 + (1.0 - lc.y) * 0.5;
      float bristle = noise(vec2(dot(lc, vec2(0.7, 0.7)) * 70.0, along * 2.0 + float(i) * 7.0)) * 0.14
                    + noise(vec2(dot(lc, vec2(0.7, 0.7)) * 210.0, float(i))) * 0.05;
      float front = lp * 1.3 - 0.12;
      wr = max(wr, smoothstep(front, front - 0.05, along + bristle));
      wet = max(wet, smoothstep(0.07, 0.0, abs(along + bristle - front + 0.035)) * step(0.001, lp) * step(lp, 0.999));
    }
  }
  float dryTex = 0.82 + 0.18 * smoothstep(-0.3, 0.4, noise(vec2(p.x * 9.0, p.y * 140.0)));
  float titleInk = ta * wr * dryTex;
  float titleA = clamp(titleInk * 0.93 + wet * ta * 0.5, 0.0, 1.0);
  col = mix(col, INK, titleA);

  // ---- mid range
  vec2 pm = p + vec2(m.x * 0.02, s * 0.22 + m.y * 0.01);
  float hm = ridge(pm.x * 0.9 + 11.0, 5.0, 0.95, 0.34, 0.12);
  float sm = (ridge((pm.x + 0.004) * 0.9 + 11.0, 5.0, 0.95, 0.34, 0.12) - hm) / 0.004;
  // keep a shoulder under the tree's trunk
  float fx0 = uFigRect.x + uFigRect.z * 0.8;
  hm = mix(hm, max(hm, uFigRect.y + 0.05), smoothstep(0.22, 0.0, abs(pm.x / aspect - fx0)) * 0.85);
  L = mountain(pm, hm, sm, 0.72, 0.075, uMid, 5.0);
  col = mix(col, PAPER, L.x * 0.94);
  col = mix(col, INK, L.y);

  // ---- sakura tree (painted on canvas, grows out from the trunk, sways in the wind)
  vec2 fuv = (uv + vec2(m.x * 0.03 / aspect, -s * 0.42 + m.y * 0.012) - uFigRect.xy) / uFigRect.zw;
  fuv.x += (sin(uTime * 0.6 + fuv.y * 2.5) * 0.005 + sin(uTime * 1.4 + fuv.x * 8.0) * 0.0015) * fuv.y * fuv.y;
  if (fuv.x > 0.0 && fuv.x < 1.0 && fuv.y > 0.0 && fuv.y < 1.0){
    vec4 f = texture2D(uFig, fuv);
    float rn = fbm(fuv * 6.0 + 4.0);
    float grow = length((fuv - vec2(0.82, 0.0)) * vec2(1.0, 0.85)) + rn * 0.3;
    float front = uFigR * 1.55 - 0.12;
    float rev = smoothstep(front, front - 0.12, grow);
    float base = smoothstep(0.0, 0.1, fuv.y);
    float a = f.a * rev * base;
    vec3 fc = mix(f.rgb, PAPER, 0.05);
    col = mix(col, fc, a);
    // the name stays in front of the blossoms
    col = mix(col, INK, titleA * a);
  }

  // ---- low mist
  float mist2 = smoothstep(0.3, 0.8, fbm(vec2(p.x * 1.6 + uTime * 0.018, p.y * 4.0 + 7.0)) + 0.55) *
                smoothstep(0.05, 0.2, p.y + s * 0.3) * smoothstep(0.34, 0.18, p.y + s * 0.3);
  col = mix(col, PAPER * 1.01, mist2 * 0.75 * uMist);

  // ---- near range + pines
  vec2 pn = p + vec2(m.x * 0.04, s * 0.5 + m.y * 0.016);
  float hn = ridge(pn.x * 0.8 + 27.0, 9.0, 1.3, 0.2, mix(0.0, 0.03, uMobile));
  float sn = (ridge((pn.x + 0.004) * 0.8 + 27.0, 9.0, 1.3, 0.2, mix(0.0, 0.03, uMobile)) - hn) / 0.004;
  L = mountain(pn, hn, sn, 1.0, 0.055, uNear, 9.0);
  float pin = pines(pn, hn, 3.0) * smoothstep(uNear * 1.45 - 0.2, uNear * 1.45 - 0.32, pn.x / aspect + fbm(pn * 3.0) * 0.3);
  col = mix(col, PAPER, L.x * 0.97);
  col = mix(col, INK, max(L.y, pin * 0.85));

  // fade the world out as the hero scrolls away
  col = mix(col, PAPER, smoothstep(0.55, 1.05, s));

  // grain
  col += (fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.018;
  gl_FragColor = vec4(col, 1.0);
}`;

function titleTexture(w, h, mobile) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  const W8 = 300;
  try { g.fontStretch = "expanded"; } catch (_) {}
  g.fillStyle = "#000";
  g.textAlign = "left";
  g.textBaseline = "middle";
  const rects = [];
  const line = (txt, size, yc, cx = w / 2) => {
    g.font = `${W8} ${size}px Archivo`;
    try { g.letterSpacing = `${size * -0.02}px`; } catch (_) {}
    const total = g.measureText(txt).width;
    let x = cx - total / 2;
    for (const ch of txt) {
      const cw = g.measureText(ch).width;
      if (ch !== " ") {
        g.fillText(ch, x, yc);
        rects.push([x / w, 1 - (yc + size * 0.38) / h, (x + cw) / w, 1 - (yc - size * 0.38) / h]);
      }
      x += cw + size * -0.02 + (ch === " " ? size * 0.22 : 0);
    }
  };
  const fit = (txt, size, maxW) => { g.font = `${W8} ${size}px Archivo`; const m = g.measureText(txt).width; return m > maxW ? size * maxW / m : size; };
  if (mobile) {
    const size = fit("VARUN", w * 0.3, w * 0.9);
    line("VARUN", size, h * 0.42);
    line("S", size, h * 0.42 + size * 0.95);
  } else {
    const size = fit("VARUN S", w * 0.15, w * 0.7);
    line("VARUN S", size, h * 0.47, w * 0.39);
  }
  const t = new THREE.CanvasTexture(c);
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  return { t, rects };
}

export function createInk(canvas) {
  const figImg = sakuraTree(1400, 1600, 11);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  const scene = new THREE.Scene();
  const cam = new THREE.Camera();

  const figTex = new THREE.CanvasTexture(figImg);
  figTex.minFilter = THREE.LinearMipmapLinearFilter;
  figTex.anisotropy = 4;

  const U = {
    uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uScroll: { value: 0 },
    uMouse: { value: new THREE.Vector2() },
    uFar: { value: 0 }, uMid: { value: 0 }, uNear: { value: 0 },
    uTitleR: { value: 0 }, uFigR: { value: 0 }, uSun: { value: 0 }, uMist: { value: 0 },
    uTitle: { value: null }, uFig: { value: figTex },
    uFigRect: { value: new THREE.Vector4() }, uMobile: { value: 0 },
    uLetters: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uLetterN: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, depthTest: false });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener("pointermove", (e) => {
    mouse.tx = (e.clientX / innerWidth - 0.5) * 2;
    mouse.ty = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  function layout() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    U.uRes.value.set(w, h);
    const mobile = w < 760;
    U.uMobile.value = mobile ? 1 : 0;
    // figure rect (uv units)
    const fh = mobile ? 0.4 : 0.86;
    const fw = fh * (figImg.width / figImg.height) * (h / w);
    const x0 = 1.0 - fw * (mobile ? 0.7 : 0.84);
    const y0 = mobile ? 0.03 : 0.02;
    U.uFigRect.value.set(x0, y0, fw, fh);
    if (U.uTitle.value) U.uTitle.value.dispose();
    const tw = Math.min(2048, Math.round(w * dpr)), th = Math.round(tw * h / w);
    const tt = titleTexture(tw, th, mobile);
    U.uTitle.value = tt.t;
    tt.rects.slice(0, 8).forEach((r, i) => U.uLetters.value[i].set(...r));
    U.uLetterN.value = Math.min(8, tt.rects.length);
  }
  layout();
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(layout, 120); });

  let active = true;
  const t0 = performance.now();
  function frame() {
    const sy = window.scrollY / innerHeight;
    U.uScroll.value = sy;
    active = sy < 1.15;
    canvas.style.visibility = active ? "visible" : "hidden";
    if (active) {
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      U.uMouse.value.set(mouse.x, -mouse.y);
      U.uTime.value = (performance.now() - t0) / 1000;
      renderer.render(scene, cam);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return { uniforms: U };
}
