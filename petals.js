/* =================================================================
   Sakura — instanced, curved, lit 3D petals drifting on the wind
================================================================= */
import * as THREE from "three";

export function petalTexture() {
  const S = 256, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  // petal outline: rounded teardrop with the notch at the tip (y = top)
  const path = new Path2D();
  path.moveTo(S * 0.5, S * 0.97);
  path.bezierCurveTo(S * 0.1, S * 0.78, S * 0.02, S * 0.36, S * 0.2, S * 0.12);
  path.quadraticCurveTo(S * 0.34, S * 0.02, S * 0.44, S * 0.1);
  path.lineTo(S * 0.5, S * 0.2);
  path.lineTo(S * 0.56, S * 0.1);
  path.quadraticCurveTo(S * 0.66, S * 0.02, S * 0.8, S * 0.12);
  path.bezierCurveTo(S * 0.98, S * 0.36, S * 0.9, S * 0.78, S * 0.5, S * 0.97);
  g.save();
  g.clip(path);
  const grd = g.createRadialGradient(S * 0.5, S * 0.98, 4, S * 0.5, S * 0.55, S * 0.6);
  grd.addColorStop(0, "#d9687f");
  grd.addColorStop(0.28, "#f0a9b7");
  grd.addColorStop(0.7, "#fbe0e5");
  grd.addColorStop(1, "#fff5f6");
  g.fillStyle = grd;
  g.fillRect(0, 0, S, S);
  // veins
  g.strokeStyle = "rgba(200,90,115,.22)";
  g.lineWidth = 1.4;
  for (let i = -3; i <= 3; i++) {
    g.beginPath();
    g.moveTo(S * 0.5, S * 0.95);
    g.quadraticCurveTo(S * (0.5 + i * 0.05), S * 0.55, S * (0.5 + i * 0.09), S * 0.18);
    g.stroke();
  }
  // edge translucency
  g.strokeStyle = "rgba(255,255,255,.55)";
  g.lineWidth = 6;
  g.stroke(path);
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function petalGeometry() {
  const geo = new THREE.PlaneGeometry(1, 1.15, 6, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    // cupped across, curled at the tip
    pos.setZ(i, 0.32 * x * x - 0.18 * (y + 0.2) * (y + 0.2) + 0.08 * Math.sin(y * 3.0));
  }
  geo.computeVertexNormals();
  return geo;
}

export function createPetals(canvas, opts = {}) {
  const mobile = innerWidth < 760;
  const COUNT = opts.count ?? (mobile ? 26 : 64);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  cam.position.set(0, 0, 14);

  scene.add(new THREE.HemisphereLight(0xfff6ee, 0xc9b9b0, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-4, 6, 8);
  scene.add(sun);

  const mat = new THREE.MeshStandardMaterial({
    map: petalTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.62, metalness: 0,
    emissive: 0x3a1c22, emissiveIntensity: 0.25,
  });
  const mesh = new THREE.InstancedMesh(petalGeometry(), mat, COUNT);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);

  let VW = 10, VH = 10;
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    VH = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z;
    VW = VH * cam.aspect;
  }
  resize();
  addEventListener("resize", resize);

  const P = [];
  const tint = new THREE.Color();
  function spawn(p, initial) {
    p.z = THREE.MathUtils.randFloat(-4, 4);
    const spread = 1 + (-p.z) / 14;
    p.x = initial ? THREE.MathUtils.randFloatSpread(VW * spread) : -VW * 0.55 * spread - Math.random() * 2;
    p.y = initial ? THREE.MathUtils.randFloatSpread(VH * spread) : THREE.MathUtils.randFloat(-0.2, 0.65) * VH * spread;
    if (!initial && Math.random() < 0.45) { p.x = THREE.MathUtils.randFloatSpread(VW * spread); p.y = VH * 0.55 * spread + Math.random(); }
    p.vx = 0; p.vy = 0;
    p.s = THREE.MathUtils.randFloat(0.16, 0.3) * (1 + p.z * 0.04);
    p.rx = Math.random() * 6.28; p.ry = Math.random() * 6.28; p.rz = Math.random() * 6.28;
    p.wx = THREE.MathUtils.randFloat(0.6, 1.8); p.wy = THREE.MathUtils.randFloat(0.4, 1.4); p.wz = THREE.MathUtils.randFloat(-1, 1);
    p.ph = Math.random() * 100;
    p.fall = THREE.MathUtils.randFloat(0.35, 0.7);
  }
  for (let i = 0; i < COUNT; i++) {
    const p = {};
    spawn(p, true);
    P.push(p);
    tint.setHSL(0.97 + Math.random() * 0.03, 0.5, 0.86 + Math.random() * 0.1);
    mesh.setColorAt(i, tint);
  }

  const ptr = new THREE.Vector2(9999, 9999), pv = new THREE.Vector2();
  let lastX = 0, lastY = 0;
  addEventListener("pointermove", (e) => {
    const x = (e.clientX / innerWidth - 0.5) * VW, y = -(e.clientY / innerHeight - 0.5) * VH;
    pv.set(x - lastX, y - lastY);
    lastX = x; lastY = y;
    ptr.set(x, y);
  }, { passive: true });

  const dummy = new THREE.Object3D();
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  let last = performance.now(), scrollV = 0, running = true, gust = 0;

  const api = {
    scrollVelocity(v) { scrollV = v; },
    gust(v = 1) { gust = v; },
    pause(b) { running = !b; canvas.style.opacity = b ? "0" : ""; },
  };

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!running || document.hidden) return;
    const t = now / 1000;
    const wind = 0.55 + 0.35 * Math.sin(t * 0.21) + 0.2 * Math.sin(t * 0.67) + gust * 3;
    gust *= 0.96;
    pv.multiplyScalar(0.9);
    for (let i = 0; i < COUNT; i++) {
      const p = P[i];
      const depth = 1 + p.z * 0.06;
      // pointer gust
      const dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy;
      if (d2 < 3.2) {
        const f = (1 - d2 / 3.2) * 0.9;
        p.vx += (pv.x * 2.2 + dx * 0.4) * f;
        p.vy += (pv.y * 2.2 + dy * 0.4) * f;
      }
      p.vx *= 0.96; p.vy *= 0.96;
      const flutter = Math.sin(t * p.wx + p.ph) * 0.45;
      p.x += (wind * 0.9 * depth + p.vx + flutter * 0.4) * dt;
      p.y += (-p.fall * depth + p.vy + Math.cos(t * p.wy + p.ph) * 0.25 + scrollV * 0.012) * dt;
      p.rx += dt * (p.wx * 1.3 + Math.abs(p.vx) * 2);
      p.ry += dt * p.wy * 0.9;
      p.rz += dt * p.wz * 0.6;
      const spread = 1 + (-p.z) / 14;
      if (p.x > VW * 0.6 * spread || p.y < -VH * 0.62 * spread || p.y > VH * 0.75 * spread) spawn(p, false);
      e.set(p.rx, p.ry, p.rz);
      q.setFromEuler(e);
      dummy.position.set(p.x, p.y, p.z);
      dummy.quaternion.copy(q);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    scrollV *= 0.9;
    mesh.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam);
  }
  requestAnimationFrame(tick);
  return api;
}
