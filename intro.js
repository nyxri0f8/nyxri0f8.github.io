/* =================================================================
   Intro film — a camera flight through an ink painting:
   mountains (山) → blossoms (花) → the gate (門) → the city (街) → hero
================================================================= */
import * as THREE from "three";
import { range, groveTree, torii, town, sky } from "./art.js";
import { petalTexture, petalGeometry } from "./petals.js";

const PAPER = 0xe7e3db;

function tex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createIntro(canvas) {
  const mobile = innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(PAPER, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(PAPER, 14, 105);
  const cam = new THREE.PerspectiveCamera(mobile ? 62 : 50, 1, 0.1, 400);

  const add = (canvasEl, w, h, x, y, z, opts = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
      map: tex(canvasEl), transparent: true, depthWrite: false, fog: opts.fog ?? true, side: THREE.DoubleSide,
    }));
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };

  // sky + sun (unaffected by fog)
  add(sky(1024, 590), 520, 300, 0, 40, -200, { fog: false });
  // far range across the whole horizon
  add(range({ w: 2048, h: 640, seed: 4, side: "both", peak: 0.75, alpha: 0.5, wash: 120 }), 420, 130, 0, -12, -150, { fog: false });
  // valley: ranges alternate left/right so the camera flies between them
  const ranges = [
    [-15, "left", 7, -14], [-30, "right", 9, 14], [-46, "left", 13, -12], [-62, "right", 17, 12], [-78, "left", 19, -16],
  ];
  ranges.forEach(([z, side, seed, x], i) => {
    add(range({ w: 2048, h: 900, seed, side, peak: 0.86, alpha: 1, wash: 120, pines: i % 2 === 0 }), 80, 36, x * 1.2, -7, z);
  });
  // sakura grove: whole trees rooted on misty hillsides either side of the path
  const trees = [[-8, "right", 11, 5.5], [-22, "left", 23, -5.5], [-38, "right", 31, 6], [-54, "left", 41, -6], [-70, "right", 53, 6.5], [-86, "left", 61, -6.5]];
  trees.forEach(([z, side, seed, x]) => add(groveTree(1050, 1200, seed, side), 14, 16, x, 4.2, z));
  // the gate, then the town
  add(torii(), 26, 21, 0, 4.0, -94);
  add(town(), 220, 110, 0, 18, -165);

  // 3D petals drifting through the whole flight
  const N = mobile ? 90 : 170;
  scene.add(new THREE.HemisphereLight(0xfff6ee, 0xc9b9b0, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(-3, 6, 5); scene.add(sun);
  const pm = new THREE.InstancedMesh(petalGeometry(), new THREE.MeshStandardMaterial({
    map: petalTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, emissive: 0x3a1c22, emissiveIntensity: 0.3,
  }), N);
  const P = Array.from({ length: N }, () => ({
    x: (Math.random() - 0.5) * 26, y: Math.random() * 12 - 2, z: 10 - Math.random() * 120,
    rx: Math.random() * 6, ry: Math.random() * 6, s: 0.12 + Math.random() * 0.14, w: 0.5 + Math.random(),
  }));
  scene.add(pm);
  const d = new THREE.Object3D();

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize", resize);

  const state = { p: 0 };
  let raf = 0, last = performance.now(), alive = true;
  const look = new THREE.Vector3();
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const t = now / 1000, p = state.p;
    const z = 12 - p * 118;                      // 12 → -106, the city still ahead
    const sway = Math.sin(p * Math.PI * 3) * 1.4 * (1 - p);
    const y = 2.2 - p * 0.6 + Math.sin(p * Math.PI) * 1.2 + (p > 0.8 ? (p - 0.8) * 14 : 0);
    cam.position.set(sway, y, z);
    look.set(sway * 0.4, y - 0.2 + (p > 0.8 ? (p - 0.8) * 26 : 0), z - 20);
    cam.lookAt(look);
    cam.rotation.z += Math.sin(t * 0.5) * 0.01 + sway * 0.008;
    P.forEach((q, i) => {
      q.x += (0.6 + Math.sin(t + i) * 0.4) * dt;
      q.y -= 0.35 * dt;
      q.rx += dt * q.w * 1.6; q.ry += dt * q.w;
      if (q.y < -3) q.y = 10;
      if (q.x > 14) q.x = -14;
      if (q.z > z + 2) q.z -= 120;         // keep petals ahead of the camera
      d.position.set(q.x, q.y, q.z);
      d.rotation.set(q.rx, q.ry, 0);
      d.scale.setScalar(q.s);
      d.updateMatrix();
      pm.setMatrixAt(i, d.matrix);
    });
    pm.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam);
  }
  raf = requestAnimationFrame(frame);

  return {
    state,
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.(); });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
