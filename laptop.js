/* =================================================================
   Laptop — modelled in three.js: aluminium unibody, instanced keys,
   trackpad, hinged lid that opens on scroll, screen that changes
   project with an ink-wash wipe.
================================================================= */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const SCREEN_FRAG = /* glsl */`
varying vec2 vUv;
uniform sampler2D uA, uB;
uniform float uMix, uOn, uTime;
vec2 h2(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3))); return -1.0 + 2.0*fract(sin(p)*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(dot(h2(i),f),dot(h2(i+vec2(1,0)),f-vec2(1,0)),u.x), mix(dot(h2(i+vec2(0,1)),f-vec2(0,1)),dot(h2(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n2(p); p*=2.1; a*=.5; } return s; }
void main(){
  vec3 a = texture2D(uA, vUv).rgb;
  vec3 b = texture2D(uB, vUv).rgb;
  float n = fbm(vUv * vec2(4.0, 2.6)) * 0.55 + (1.0 - vUv.x) * 0.25 + vUv.y * 0.2;
  float t = uMix * 1.5 - 0.25;
  float k = smoothstep(t + 0.05, t - 0.05, n);
  float ink = smoothstep(0.09, 0.0, abs(n - t)) * step(0.001, uMix) * step(uMix, 0.999);
  vec3 col = mix(a, b, k);
  col = mix(col, vec3(0.03, 0.028, 0.025), ink * 0.9);
  // panel: slight vignette + glass sheen
  float vig = smoothstep(1.2, 0.45, length((vUv - 0.5) * vec2(1.1, 1.3)));
  col *= mix(0.86, 1.0, vig);
  col += vec3(0.05) * smoothstep(0.55, 1.0, vUv.y + vUv.x * 0.25) * 0.6;
  col *= uOn;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const SCREEN_VERT = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

function radialShadow() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, "rgba(20,16,12,.55)");
  grd.addColorStop(0.5, "rgba(20,16,12,.22)");
  grd.addColorStop(1, "rgba(20,16,12,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function sealTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#b3261e";
  g.beginPath(); g.roundRect(10, 10, 236, 236, 18); g.fill();
  g.strokeStyle = "#f1eadf"; g.lineWidth = 6;
  g.beginPath(); g.roundRect(30, 30, 196, 196, 8); g.stroke();
  g.fillStyle = "#f1eadf";
  g.font = "800 78px 'Shippori Mincho', serif";
  g.textAlign = "center";
  g.fillText("ヴァ", 128, 116);
  g.fillText("ルン", 128, 206);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createLaptop(canvas, screens) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;

  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

  const key = new THREE.DirectionalLight(0xfff3e6, 1.6);
  key.position.set(-3, 6, 4);
  scene.add(key);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));

  const W = 3.04, D = 2.12, BH = 0.085, LT = 0.055;
  const alu = new THREE.MeshPhysicalMaterial({ color: 0x55585e, metalness: 0.92, roughness: 0.36, clearcoat: 0.15, clearcoatRoughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.7, metalness: 0.2 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.08, metalness: 0.0, clearcoat: 1 });

  const root = new THREE.Group();
  scene.add(root);
  const body = new THREE.Group();
  root.add(body);

  // base
  const base = new THREE.Mesh(new RoundedBoxGeometry(W, BH, D, 4, 0.05), alu);
  body.add(base);
  const top = BH / 2;

  // keyboard well
  const well = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.88, D * 0.5), dark);
  well.rotation.x = -Math.PI / 2;
  well.position.set(0, top + 0.0012, -D * 0.17);
  body.add(well);

  // keys (instanced)
  const keyGeo = new RoundedBoxGeometry(0.156, 0.022, 0.15, 2, 0.02);
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.5, metalness: 0.1 });
  const rows = [14, 14, 14, 13, 12, 10];
  const total = rows.reduce((a, b) => a + b, 0);
  const keys = new THREE.InstancedMesh(keyGeo, keyMat, total);
  const kd = new THREE.Object3D();
  let k = 0;
  const pitch = 0.181, rowPitch = 0.172;
  rows.forEach((n, r) => {
    const z = -D * 0.17 - (2.5 - r) * rowPitch;
    if (r === 5) { // bottom row: modifiers + space bar
      const widths = [1, 1, 1, 1.3, 5.2, 1.3, 1, 1, 1, 1];
      let x = -(widths.reduce((a, b) => a + b, 0) * pitch) / 2;
      widths.forEach((w) => {
        kd.position.set(x + (w * pitch) / 2, top + 0.011, z);
        kd.scale.set((w * pitch - 0.025) / 0.156, 1, 1);
        kd.updateMatrix(); keys.setMatrixAt(k++, kd.matrix);
        x += w * pitch;
      });
      return;
    }
    const wide = 14 - n; // stretch edge keys to fill the row
    const unit = (14 * pitch) / (n + wide);
    let x = -(14 * pitch) / 2;
    for (let i = 0; i < n; i++) {
      const w = (i === 0 || i === n - 1) && wide ? unit * (1 + wide / 2) : unit;
      kd.position.set(x + w / 2, top + 0.011, z);
      kd.scale.set((w - 0.025) / 0.156, 1, 1);
      kd.updateMatrix(); keys.setMatrixAt(k++, kd.matrix);
      x += w;
    }
  });
  keys.count = k;
  body.add(keys);

  // trackpad
  const pad = new THREE.Mesh(new RoundedBoxGeometry(1.22, 0.006, 0.76, 2, 0.003),
    new THREE.MeshPhysicalMaterial({ color: 0x5e6167, metalness: 0.7, roughness: 0.22 }));
  pad.position.set(0, top + 0.001, D * 0.27);
  body.add(pad);

  // front lip notch
  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.02), dark);
  lip.position.set(0, top - 0.01, D / 2 - 0.005);
  body.add(lip);

  // hinge
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, W * 0.8, 24), dark);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, top, -D / 2 + 0.02);
  body.add(hinge);

  // lid
  const pivot = new THREE.Group();
  pivot.position.set(0, top + 0.004, -D / 2 + 0.02);
  body.add(pivot);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(W, LT, D, 4, 0.045), alu);
  lid.position.set(0, LT / 2, D / 2 - 0.02);
  pivot.add(lid);

  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.975, D * 0.965), glass);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, -0.0015, D / 2 - 0.02);
  pivot.add(bezel);

  const SU = {
    uA: { value: screens[0] }, uB: { value: screens[0] },
    uMix: { value: 0 }, uOn: { value: 0 }, uTime: { value: 0 },
  };
  const screenMat = new THREE.ShaderMaterial({ vertexShader: SCREEN_VERT, fragmentShader: SCREEN_FRAG, uniforms: SU, toneMapped: false });
  const SW = W * 0.92, SH = SW / 1.6;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screenMat);
  screen.rotation.x = Math.PI / 2;
  screen.position.set(0, -0.003, D / 2 - 0.02 + 0.035);
  pivot.add(screen);

  // camera notch dot
  const camDot = new THREE.Mesh(new THREE.CircleGeometry(0.014, 16), new THREE.MeshBasicMaterial({ color: 0x1d2430 }));
  camDot.rotation.x = Math.PI / 2;
  camDot.position.set(0, -0.003, D - 0.07);
  pivot.add(camDot);

  // seal on the lid's back
  const seal = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36),
    new THREE.MeshStandardMaterial({ map: sealTexture(), roughness: 0.45, metalness: 0.1, transparent: true }));
  seal.rotation.x = -Math.PI / 2;
  seal.position.set(0, LT + 0.0015, D / 2 - 0.02);
  pivot.add(seal);

  // contact shadow
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.9, D * 1.9),
    new THREE.MeshBasicMaterial({ map: radialShadow(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -BH / 2 - 0.01;
  body.add(shadow);

  // ------------------------------------------------------------------
  let open = 0, cur = 0, wantIdx = 0, shownIdx = 0, mixing = null, visible = false;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener("pointermove", (e) => {
    ptr.tx = (e.clientX / innerWidth - 0.5) * 2;
    ptr.ty = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  let mobile = false;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    mobile = w < 1000;
    cam.fov = mobile ? 38 : 28;
    cam.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize", resize);

  function swapTo(i) {
    if (i === shownIdx && !mixing) return;
    wantIdx = i;
    if (mixing) return;
    SU.uB.value = screens[i];
    mixing = { t: 0, to: i };
  }

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: "100px" });
  io.observe(canvas);

  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!visible || document.hidden) return;
    cur += (open - cur) * Math.min(1, dt * 6);
    ptr.x += (ptr.tx - ptr.x) * 0.05;
    ptr.y += (ptr.ty - ptr.y) * 0.05;

    const e = cur * cur * (3 - 2 * cur);
    pivot.rotation.x = -e * 1.88;
    SU.uOn.value = THREE.MathUtils.smoothstep(e, 0.55, 0.95);
    shadow.scale.set(1, 1, 1 + e * 0.25);
    shadow.position.z = -e * 0.35;

    const t = now / 1000;
    root.position.set(mobile ? 0 : 1.3, Math.sin(t * 0.8) * 0.035, 0);
    root.rotation.y = THREE.MathUtils.lerp(-0.75, -0.32, e) + ptr.x * 0.14;
    root.rotation.x = THREE.MathUtils.lerp(0.35, 0.0, e) + ptr.y * 0.05;
    root.rotation.z = Math.sin(t * 0.6) * 0.008;

    cam.position.set(0, THREE.MathUtils.lerp(4.4, 2.7, e), THREE.MathUtils.lerp(6.8, 9.3, e) + (mobile ? 5.5 : 0));
    cam.lookAt(mobile ? 0 : 0.35, THREE.MathUtils.lerp(0.1, 0.95, e) + (mobile ? -1.1 : 0), 0);

    if (mixing) {
      mixing.t += dt / 0.9;
      SU.uMix.value = Math.min(mixing.t, 1);
      if (mixing.t >= 1) {
        SU.uA.value = screens[mixing.to];
        SU.uMix.value = 0;
        shownIdx = mixing.to;
        mixing = null;
        if (wantIdx !== shownIdx) swapTo(wantIdx);
      }
    }
    SU.uTime.value = t;
    renderer.render(scene, cam);
  }
  requestAnimationFrame(tick);

  return {
    setOpen(v) { open = THREE.MathUtils.clamp(v, 0, 1); },
    show: swapTo,
    resize,
  };
}
