/* =================================================================
   Varun S — portfolio v4 (墨 Sumi)
================================================================= */
import * as THREE from "three";
import { createInk } from "./ink.js";
import { createPetals } from "./petals.js";
import { createLaptop } from "./laptop.js";
import { createIntro } from "./intro.js";
import { createSound } from "./sound.js";
import { createBrush } from "./brush.js";

/* ---------------- content ---------------- */
const PROJECTS = [
  {
    name: "MSS", kind: "MSME Schemes Search", role: "Co-Lead · Head of Engineering", shot: "assets/shots/mss.webp",
    desc: "A Flutter app that matches small-business owners, women and students to the government schemes they qualify for. Matching runs offline on the phone, explains every result and answers in under a second.",
    stats: [["406", "schemes"], ["4", "languages"], ["1,551", "tests"]],
    tags: ["Flutter", "Dart", "Supabase", "Offline matching", "Voice"],
    link: ["msmeschemes.org", "https://msmeschemes.org"],
  },
  {
    name: "Stark", kind: "A fully local multimodal assistant", role: "Solo build", gen: "stark",
    desc: "Sees, hears, speaks, remembers and acts with no cloud model. A fine-tuned Qwen3.5-4B vision-language model runs on a Jetson Orin Nano with a depth camera and a servo-driven head.",
    stats: [["32/33", "behaviour exam"], ["~15", "tok/s"], ["25 W", "power"]],
    tags: ["LoRA + DPO", "llama.cpp", "GGUF", "ONNX", "40+ MCP tools"],
  },
  {
    name: "RIT IPR", kind: "AI patent filing system", role: "Built for RIT", shot: "assets/shots/ritipr.webp",
    desc: "In use by RIT faculty and the Centre for Innovation: OCR of drafts, AI novelty analysis, and Indian Patent Office forms 1, 2, 3, 5 and 26 filled in automatically.",
    stats: [["5", "IPO forms"], ["OCR", "drafts"], ["Live", "at RIT"]],
    tags: ["React", "Node.js", "Gemini", "Tesseract.js"],
    link: ["rit-ipr.vercel.app", "https://rit-ipr.vercel.app"],
  },
  {
    name: "Prazer", kind: "Patent prior-art and novelty engine", role: "Solo build", gen: "prazer",
    desc: "Semantic patent search on PaECTER embeddings in pgvector, reranked by a cross-encoder, with novelty scores and claim heatmaps. Llama 3.3 70B explains each match and drafts claims.",
    stats: [["PaECTER", "embeddings"], ["pgvector", "search"], ["70B", "explainer"]],
    tags: ["Python", "FastAPI", "pgvector", "Groq", "Flutter"],
  },
  {
    name: "Pathways", kind: "School of Electronics skill tree", role: "Built at the HOD's request", shot: "assets/shots/pathways.webp",
    desc: "The ECE and VLSI curricula in one interactive skill tree, with 28 career pathways that show students what to learn and in which order.",
    stats: [["28", "pathways"], ["2", "curricula"], ["Live", "on Vercel"]],
    tags: ["Next.js", "Interactive graph", "Vercel"],
    link: ["rit-pathways.vercel.app", "https://rit-pathways.vercel.app"],
  },
  {
    name: "Cine", kind: "Computational camera for Pixel 7", role: "Solo build", gen: "cine",
    desc: "Burst HDR merge, 10-bit HLG video, live LUTs, night stacking, portrait depth from MiDaS, a C++ Bayer denoiser and C2PA signing of every shot.",
    stats: [["10-bit", "HLG video"], ["HDR+", "burst merge"], ["C2PA", "signed"]],
    tags: ["Kotlin", "Camera2", "OpenGL ES", "C++/NDK", "LiteRT"],
  },
];

const STEPS = [
  ["2024 – 2028", "B.E. Electronics and Communication Engineering", "Rajalakshmi Institute of Technology, Chennai",
    "Pre-final year. Everything below was built alongside my coursework."],
  ["2026 – Present", "Co-Lead and Head of Engineering", "MSS – MSME Schemes Search · RIT × Swadeshi Shodh Sansthan",
    "Lead engineering for a ten-student team: offline, explainable eligibility matching over 406 verified schemes in four languages, guarded by 1,551 automated tests."],
  ["Nov 2026 – Present", "Superadmin", "RIT-HPC · C-DAC PARAM Shavak",
    "Run the institute's supercomputer for nine departments: SLURM queues, accounts, key-only access and the user policy."],
  ["Oct – Dec 2026", "Digital Marketing Intern", "INS Adyar · Indian Navy, Ministry of Defence",
    "Filmed and edited videos of the Navy's school outreach visits."],
  ["Aug – Oct 2026", "Design Intern", "Brahmam Innovation",
    "Product visuals and presentation material in a four-person design team."],
  ["Aug 2026 – Present", "Campus Technical Ambassador", "Rajalakshmi Institute of Technology",
    "Built the School of Electronics Pathways portal at the HOD's request: 28 career pathways across the ECE and VLSI curricula."],
  ["Jun 2025 – Aug 2026", "Associate, Centre for Innovation", "Rajalakshmi Institute of Technology",
    "Built prototypes for five innovation projects and ran eight hands-on technical workshops."],
  ["Jun 2025", "AI and IoT Intern", "Engine Factory Avadi · Ministry of Defence",
    "Set up switches, proxy, DNS and BOSS Linux servers in the data centre. On the tank-engine line, programmed Siemens PLCs with SCADA, HMI and Modbus for CNC machines, including an HMT machine that is the only one of its kind in Asia."],
];

const SKILLS = ["Python", "C / C++", "Dart · Flutter", "Kotlin", "TypeScript · React", "FastAPI", "PyTorch", "LoRA · DPO",
  "llama.cpp · GGUF", "ONNX", "MCP agents", "Jetson · CUDA", "ESP32", "Siemens PLC · SCADA", "Modbus", "KiCad",
  "Linux · systemd", "SLURM", "Docker", "PostgreSQL · pgvector", "Supabase", "Tailscale", "Git · Forgejo"];

/* ---------------- helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.decoding = "async"; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

/* ---------------- loader ---------------- */
const loadNum = $("#loadNum"), loadBar = $("#loadBar");
let shown = 0, target = 0;
(function counter() {
  shown += (target - shown) * 0.12;
  loadNum.textContent = Math.round(shown);
  loadBar.style.transform = `scaleX(${shown / 100})`;
  if (shown < 99.5) requestAnimationFrame(counter);
})();

const SRC = {
  pines: "assets/art/pines.webp",
  mss: "assets/shots/mss.webp", ritipr: "assets/shots/ritipr.webp", pathways: "assets/shots/pathways.webp",
};
const IMG = {};
let done = 0;
const tasks = [
  ...Object.entries(SRC).map(([k, s]) => loadImg(s).then((i) => { IMG[k] = i; })),
  document.fonts.load("300 100px Archivo"),
  document.fonts.load("400 40px 'Yuji Boku'"),
  document.fonts.load("800 40px 'Shippori Mincho'"),
  document.fonts.load("500 20px 'Inter Tight'"),
  document.fonts.load("400 20px 'JetBrains Mono'"),
].map((p) => Promise.resolve(p).catch(() => {}).then(() => { done++; target = (done / 9.5) * 100; }));

await Promise.all(tasks);
await document.fonts.ready;

/* ---------------- WebGL layers, sound, brush ---------------- */
let ink = null, petals = null, brushFx = null;
try { ink = createInk($("#ink")); } catch (e) { console.warn("ink", e); }
if (!reduced) {
  try { petals = createPetals($("#petals")); } catch (e) { console.warn("petals", e); }
  if (matchMedia("(pointer:fine)").matches) brushFx = createBrush($("#brushfx"));
}
const sound = createSound();
const sndBtn = $("#snd");
const setSound = (v) => { sound.set(v); sndBtn.setAttribute("aria-pressed", String(v)); };
sndBtn.addEventListener("click", () => setSound(!sound.on));
target = 100;

/* ---------------- smooth scroll ---------------- */
gsap.registerPlugin(ScrollTrigger);
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new Lenis({ lerp: 0.075, smoothWheel: true, wheelMultiplier: 0.9 });
  lenis.on("scroll", (e) => { ScrollTrigger.update(); petals?.scrollVelocity(e.velocity); });
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
  window.__lenis = lenis;
}
$$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
  const id = a.getAttribute("href");
  const el = id === "#top" ? document.body : $(id);
  if (!el) return;
  e.preventDefault();
  lenis ? lenis.scrollTo(el, { duration: 1.8 }) : el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
}));

/* ---------------- hero: the painting paints itself ---------------- */
const U = ink?.uniforms;
const tl = gsap.timeline({ paused: true, defaults: { ease: "power2.inOut" } });
if (U) {
  tl.to(U.uMist, { value: 1, duration: 2.6 }, 0)
    .to(U.uFar, { value: 1, duration: 2.8 }, 0)
    .to(U.uSun, { value: 1, duration: 1.4, ease: "power3.out" }, 0.6)
    .to(U.uMid, { value: 1, duration: 2.6 }, 0.4)
    .to(U.uNear, { value: 1, duration: 2.4 }, 0.9)
    .to(U.uTitleR, { value: 1, duration: 4.6, ease: "none" }, 0.9)        // the brush writes V-A-R-U-N-S, slowly
    .to(U.uFigR, { value: 1, duration: 3.6, ease: "power1.inOut" }, 1.4); // the sakura tree grows out from its trunk
}
tl.to(".hero__mark", { opacity: 1, duration: 1.4, ease: "power2.out" }, 2.2)
  .fromTo("#seals li", { "--sc": 1.9, "--op": 0 }, { "--sc": 1, "--op": 1, duration: 0.55, ease: "back.out(2.4)", stagger: 0.22 }, 3.2)
  .to(".hero__in", { opacity: 1, y: 0, duration: 1.2, ease: "power3.out", stagger: 0.12 }, 4.0)
  .fromTo(".nav", { autoAlpha: 0, y: -24 }, { autoAlpha: 1, y: 0, duration: 1.1, ease: "power3.out", clearProps: "transform" }, 4.0)
  .add(() => { $("#skip").classList.add("is-gone"); lenis?.start(); }, 4.6);

/* ---------------- intro film: 山 → 花 → 門 → 街 → hero ---------------- */
const introEl = $("#intro"), cap = $("#introCap");
let film = null, filmTl = null, introDone = false;
function endIntro() {
  if (introDone) return;
  introDone = true;
  filmTl?.kill();
  film?.destroy();
  film = null;
  gsap.to(introEl, { opacity: 0, duration: 0.6, onComplete: () => introEl.classList.remove("is-on") });
  document.body.classList.remove("is-intro");
  if (tl.progress() === 0 && !tl.isActive()) tl.play();
}
function runIntro(withSound) {
  document.body.classList.remove("is-loading");
  if (withSound) setSound(true);
  if (reduced) { introDone = true; tl.progress(1); return; }
  try { film = createIntro($("#introGl")); } catch (e) { console.warn("intro", e); }
  if (!film) { endIntro(); return; }
  document.body.classList.add("is-intro");
  introEl.classList.add("is-on");
  gsap.set(introEl, { opacity: 1 });
  const caps = [["山", "Mountains"], ["花", "Blossoms"], ["門", "The gate"], ["街", "The city"]];
  filmTl = gsap.timeline({ onComplete: endIntro });
  filmTl.fromTo(".intro__bars i:first-child", { yPercent: -100 }, { yPercent: 0, duration: 1.2, ease: "power3.out" }, 0)
    .fromTo(".intro__bars i:last-child", { yPercent: 100 }, { yPercent: 0, duration: 1.2, ease: "power3.out" }, 0)
    .to(film.state, { p: 1, duration: 11.5, ease: "power1.inOut" }, 0.2);
  [0.9, 3.5, 6.3, 8.6].forEach((t, i) => {
    filmTl.call(() => { cap.querySelector("b").textContent = caps[i][0]; cap.querySelector("span").textContent = caps[i][1]; }, null, t)
      .fromTo(cap, { opacity: 0, x: -24, filter: "blur(10px)" }, { opacity: 1, x: 0, filter: "blur(0px)", duration: 1.1, ease: "power3.out" }, t)
      .to(cap, { opacity: 0, x: 18, filter: "blur(8px)", duration: 0.9, ease: "power2.in" }, t + 1.9);
  });
  filmTl.to(".intro__bars i:first-child", { yPercent: -100, duration: 1, ease: "power2.in" }, 10.6)
    .to(".intro__bars i:last-child", { yPercent: 100, duration: 1, ease: "power2.in" }, 10.6)
    .add(() => { document.body.classList.remove("is-intro"); tl.play(); }, 10.9)
    .to(introEl, { opacity: 0, duration: 1.5, ease: "power2.inOut" }, 10.9);
}
const enter = $("#enter");
enter.classList.add("is-ready");
$$(".enter__btn", enter).forEach((b) => b.addEventListener("click", () => runIntro(b.dataset.sound === "1"), { once: true }));
if (reduced) runIntro(false);

function skipAll() {
  if (document.body.classList.contains("is-loading")) runIntro(false);
  endIntro();
  tl.progress(1);
}
$("#skip").addEventListener("click", skipAll);
addEventListener("keydown", (e) => { if (e.key === "Escape" && tl.progress() < 1) skipAll(); });

/* ---------------- buttons: ink fill follows pointer ---------------- */
$$(".btn").forEach((b) => b.addEventListener("pointermove", (e) => {
  const r = b.getBoundingClientRect();
  b.style.setProperty("--mx", `${e.clientX - r.left}px`);
  b.style.setProperty("--my", `${e.clientY - r.top}px`);
}));

/* ---------------- manifesto ---------------- */
const man = $("#manifesto");
man.innerHTML = man.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
if (!reduced) {
  gsap.to("#manifesto .w", {
    opacity: 1, stagger: 0.05, ease: "none",
    scrollTrigger: { trigger: man, start: "top 80%", end: "bottom 45%", scrub: true },
  });
  gsap.to("#habokuWrap", {
    "--r": "160%", ease: "none",
    scrollTrigger: { trigger: "#habokuWrap", start: "top 90%", end: "center 40%", scrub: true },
  });
}
$$("[data-count]").forEach((el) => {
  const n = +el.dataset.count, suf = el.dataset.suffix || "";
  ScrollTrigger.create({
    trigger: el, start: "top 88%", once: true,
    onEnter: () => gsap.to({ v: 0 }, { v: n, duration: 1.6, ease: "power2.out", onUpdate() { el.textContent = Math.round(this.targets()[0].v) + suf; } }),
  });
  if (reduced) el.textContent = n + suf;
});

/* ---------------- kakejiku unroll ---------------- */
const clip = $("#scrollClip"), rodB = $("#rodBottom");
function setScroll(p) {
  const h = clip.offsetHeight;
  clip.style.setProperty("--hide", `${(1 - p) * 100}%`);
  rodB.style.transform = `translateY(${-(1 - p) * h}px)`;
}
if (reduced) setScroll(1);
else {
  setScroll(0);
  ScrollTrigger.create({
    trigger: "#kakejiku", start: "top 75%", end: "bottom 70%", scrub: 0.6,
    onUpdate: (s) => setScroll(gsap.parseEase("power2.out")(s.progress)),
    onRefresh: (s) => setScroll(gsap.parseEase("power2.out")(s.progress)),
  });
  gsap.from(".honour, .honour__stats, .honour__list li", {
    opacity: 0, y: 24, stagger: 0.08, duration: 0.9, ease: "power3.out",
    scrollTrigger: { trigger: "#kakejiku", start: "top 55%" },
  });
}

/* ---------------- work: laptop ---------------- */
function screenCanvas(kind) {
  const c = document.createElement("canvas");
  c.width = 1440; c.height = 900;
  const g = c.getContext("2d");
  const W = 1440, H = 900;
  if (kind === "stark") {
    g.fillStyle = "#0b0c0b"; g.fillRect(0, 0, W, H);
    // sidebar
    g.fillStyle = "#121412"; g.fillRect(0, 0, 300, H);
    g.fillStyle = "#e8e2d6"; g.font = "600 34px 'Archivo'"; g.fillText("STARK", 40, 70);
    g.fillStyle = "#7d8a7f"; g.font = "400 16px 'JetBrains Mono'"; g.fillText("jetson-orin · online", 40, 100);
    [["Vision", "RealSense D435"], ["Model", "stark-v5 Q4_K_M"], ["Speed", "15.2 tok/s"], ["Power", "24.6 W"], ["Memory", "Postgres · 1.2k facts"], ["Tools", "43 MCP"]].forEach(([k, v], i) => {
      g.fillStyle = "#59645b"; g.font = "400 14px 'JetBrains Mono'"; g.fillText(k.toUpperCase(), 40, 170 + i * 70);
      g.fillStyle = "#e8e2d6"; g.font = "500 20px 'Inter Tight'"; g.fillText(v, 40, 196 + i * 70);
    });
    // waveform orb
    g.save(); g.translate(150, 730);
    for (let r = 0; r < 4; r++) { g.strokeStyle = `rgba(179,38,30,${0.8 - r * 0.18})`; g.lineWidth = 2; g.beginPath(); for (let a = 0; a <= 64; a++) { const t = (a / 64) * Math.PI * 2, rr = 52 + r * 10 + Math.sin(t * 6 + r) * 6; g.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); } g.closePath(); g.stroke(); }
    g.restore();
    // chat
    const bub = (x, y, w, lines, me) => {
      g.fillStyle = me ? "#b3261e" : "#1b1e1b"; g.beginPath(); g.roundRect(x, y, w, 30 + lines.length * 30, 16); g.fill();
      g.fillStyle = "#efe9de"; g.font = "400 21px 'Inter Tight'"; lines.forEach((l, i) => g.fillText(l, x + 22, y + 40 + i * 30));
    };
    bub(820, 60, 560, ["What's on my desk, and is the 3D print done?"], true);
    bub(360, 160, 620, ["I can see the Jetson dev kit, a multimeter and", "the servo bracket. The printer finished 4 min ago;", "the bracket is on the bed."], false);
    // tool trace
    g.fillStyle = "#151815"; g.beginPath(); g.roundRect(360, 330, 1020, 250, 14); g.fill();
    g.font = "400 18px 'JetBrains Mono'";
    [["#7d8a7f", "▸ plan    look → printer.status → answer"], ["#c9b27c", "▸ tool    vision.describe(frame=1932)    212 ms"], ["#c9b27c", "▸ tool    printer.status()                 48 ms"], ["#7fae8a", "✓ done    first word 0.31 s · 15.2 tok/s"]].forEach(([c2, l], i) => { g.fillStyle = c2; g.fillText(l, 390, 380 + i * 50); });
    bub(860, 620, 520, ["Turn the head toward me."], true);
    bub(360, 720, 560, ["Done — tracking your face. Neck at +18°."], false);
  } else if (kind === "prazer") {
    g.fillStyle = "#f6f3ee"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#161412"; g.font = "600 30px 'Archivo'"; g.fillText("PRAZER", 60, 66);
    g.fillStyle = "#8a847a"; g.font = "400 15px 'JetBrains Mono'"; g.fillText("prior-art · novelty", 60, 92);
    g.fillStyle = "#fff"; g.strokeStyle = "#d8d2c6"; g.lineWidth = 2; g.beginPath(); g.roundRect(330, 38, 780, 60, 30); g.fill(); g.stroke();
    g.fillStyle = "#2b2723"; g.font = "400 21px 'Inter Tight'"; g.fillText("Low-power wake-word detection on a microcontroller", 362, 76);
    const res = [["US 11,322,151 B2", "Always-on keyword spotting with a low-power DSP", 0.91], ["EP 3 754 653 A1", "Voice activity gating for battery-powered sensors", 0.86], ["IN 2021410334", "Edge inference of acoustic events on MCUs", 0.79], ["US 2020/0090643", "Two-stage wake word cascade with neural verifier", 0.74], ["CN 112185352 A", "Microphone array trigger with sub-mW standby", 0.66]];
    res.forEach(([id, t, s], i) => {
      const y = 150 + i * 132;
      g.fillStyle = "#fff"; g.beginPath(); g.roundRect(60, y, 900, 112, 12); g.fill();
      g.fillStyle = "#8a847a"; g.font = "400 15px 'JetBrains Mono'"; g.fillText(id, 88, y + 34);
      g.fillStyle = "#161412"; g.font = "600 22px 'Inter Tight'"; g.fillText(t, 88, y + 66);
      g.fillStyle = "#e7e1d6"; g.fillRect(88, y + 84, 600, 8);
      g.fillStyle = s > 0.8 ? "#b3261e" : "#2b2723"; g.fillRect(88, y + 84, 600 * s, 8);
      g.fillStyle = "#161412"; g.font = "500 20px 'JetBrains Mono'"; g.fillText(s.toFixed(2), 860, y + 66);
    });
    // novelty gauge
    g.fillStyle = "#fff"; g.beginPath(); g.roundRect(1000, 150, 380, 380, 14); g.fill();
    g.fillStyle = "#8a847a"; g.font = "400 15px 'JetBrains Mono'"; g.fillText("NOVELTY SCORE", 1032, 190);
    g.lineWidth = 26; g.strokeStyle = "#ece6db"; g.beginPath(); g.arc(1190, 360, 110, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
    g.strokeStyle = "#b3261e"; g.beginPath(); g.arc(1190, 360, 110, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * 0.38)); g.stroke();
    g.fillStyle = "#161412"; g.font = "300 64px 'Archivo'"; g.textAlign = "center"; g.fillText("38", 1190, 380); g.textAlign = "left";
    g.fillStyle = "#fff"; g.beginPath(); g.roundRect(1000, 560, 380, 280, 14); g.fill();
    g.fillStyle = "#8a847a"; g.font = "400 15px 'JetBrains Mono'"; g.fillText("CLAIM HEATMAP", 1032, 600);
    for (let r = 0; r < 6; r++) for (let q = 0; q < 10; q++) { const v = Math.abs(Math.sin(r * 3.1 + q * 1.7)); g.fillStyle = `rgba(179,38,30,${0.12 + v * 0.8})`; g.fillRect(1032 + q * 32, 630 + r * 32, 28, 28); }
  } else if (kind === "cine") {
    const img = IMG.pines;
    if (img) {
      g.filter = "sepia(.55) saturate(1.4) contrast(1.15) brightness(.92) hue-rotate(-12deg)";
      const sh = img.naturalHeight, sw = sh * 1.6;
      g.drawImage(img, img.naturalWidth * 0.06, 0, sw, sh, 0, 0, W, H);
      g.filter = "none";
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(255,160,90,.28)"); gr.addColorStop(1, "rgba(20,30,50,.3)");
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, W, 64); g.fillRect(0, H - 120, W, 120);
    g.fillStyle = "#fff"; g.font = "500 20px 'JetBrains Mono'";
    g.fillText("HDR+   HLG 10-bit   24 fps   LUT: Kodak 2383", 40, 40);
    g.textAlign = "right"; g.fillText("ISO 64  ·  1/48  ·  f/1.85", W - 40, 40); g.textAlign = "left";
    g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 1.5;
    for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo((W / 3) * i, 64); g.lineTo((W / 3) * i, H - 120); g.stroke(); g.beginPath(); g.moveTo(0, 64 + ((H - 184) / 3) * i); g.lineTo(W, 64 + ((H - 184) / 3) * i); g.stroke(); }
    g.strokeStyle = "#ffd46b"; g.lineWidth = 3; g.strokeRect(W * 0.46, H * 0.36, 130, 130);
    g.fillStyle = "#fff"; g.beginPath(); g.arc(W / 2, H - 60, 38, 0, 7); g.fill();
    g.fillStyle = "#b3261e"; g.beginPath(); g.arc(W / 2, H - 60, 30, 0, 7); g.fill();
    ["NIGHT", "PORTRAIT", "VIDEO", "PHOTO", "CINEMATIC"].forEach((m, i) => { g.fillStyle = i === 2 ? "#ffd46b" : "rgba(255,255,255,.7)"; g.font = "500 17px 'JetBrains Mono'"; g.fillText(m, 120 + i * 130, H - 52); });
    // histogram
    g.fillStyle = "rgba(255,255,255,.75)";
    for (let i = 0; i < 64; i++) { const v = Math.exp(-((i - 26) ** 2) / 120) * 46 + Math.exp(-((i - 50) ** 2) / 30) * 20; g.fillRect(W - 340 + i * 4.5, H - 30 - v, 3.5, v); }
  }
  return c;
}

const work = $("#work");
let laptop = null;
const screenTex = PROJECTS.map((p) => {
  const src = p.shot ? IMG[{ "assets/shots/mss.webp": "mss", "assets/shots/ritipr.webp": "ritipr", "assets/shots/pathways.webp": "pathways" }[p.shot]] : screenCanvas(p.gen);
  const t = src instanceof HTMLCanvasElement ? new THREE.CanvasTexture(src) : new THREE.Texture(src);
  t.needsUpdate = true;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
});
try { laptop = createLaptop($("#laptop"), screenTex); } catch (e) { console.warn("laptop", e); }

const info = $("#workInfo"), idx = $("#workIndex");
idx.innerHTML = PROJECTS.map((p, i) => `<li data-i="${i}">0${i + 1}<b>${p.name}</b></li>`).join("");
function renderInfo(i) {
  const p = PROJECTS[i];
  return `<p class="wi__role">0${i + 1} / 0${PROJECTS.length} · ${p.role}</p>
    <h3 class="wi__name">${p.name}</h3>
    <p class="wi__kind">${p.kind}</p>
    <p class="wi__desc">${p.desc}</p>
    <div class="wi__stats">${p.stats.map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join("")}</div>
    <ul class="wi__tags">${p.tags.map((t) => `<li>${t}</li>`).join("")}</ul>
    ${p.link ? `<a class="wi__link" href="${p.link[1]}" target="_blank" rel="noopener">${p.link[0]} ↗</a>` : ""}`;
}
let curIdx = -1;
function setProject(i) {
  if (i === curIdx) return;
  curIdx = i;
  $$("li", idx).forEach((li, k) => li.classList.toggle("is-on", k === i));
  laptop?.show(i);
  if (reduced) { info.innerHTML = renderInfo(i); return; }
  gsap.killTweensOf(info);
  gsap.to(info, {
    opacity: 0, y: -10, duration: 0.25, ease: "power2.in", onComplete() {
      info.innerHTML = renderInfo(i);
      gsap.fromTo(info, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" });
      gsap.from($$(".wi__tags li, .wi__stats > div", info), { opacity: 0, y: 8, stagger: 0.04, duration: 0.5, delay: 0.1 });
    },
  });
}
setProject(0);

const stage = $("#workStage"), pines = $("#workPines"), bar = $("#workBar");
const N = PROJECTS.length;
stage.style.setProperty("--steps", N + 1.5);
ScrollTrigger.create({
  trigger: stage, start: "top top", end: "bottom bottom",
  onUpdate(s) {
    const p = s.progress;
    const seg = 1 / (N + 0.5);
    laptop?.setOpen(Math.min(1, p / (seg * 0.5) - 0.15));
    const k = Math.max(0, Math.min(N - 1, Math.floor((p - seg * 0.5) / seg)));
    setProject(k);
    bar.style.transform = `scaleX(${p})`;
    const travel = Math.max(0, pines.offsetWidth - innerWidth);
    pines.style.transform = `translate3d(${-travel * p}px,-50%,0)`;
  },
});
$$("li", idx).forEach((li) => li.addEventListener("click", () => {
  const i = +li.dataset.i, seg = 1 / (N + 0.5);
  const st = stage.offsetTop, len = stage.offsetHeight - innerHeight;
  const y = st + len * (seg * 0.5 + seg * (i + 0.5));
  lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: "smooth" });
}));

/* ---------------- systems ridge ---------------- */
(function ridgeSvg() {
  const svg = $("#ridgeSvg");
  const W = 1600, H = 420;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pts = [];
  const oct = [[0.004, 70], [0.011, 34], [0.03, 12], [0.08, 4]];
  const ph = oct.map(() => rnd() * 100);
  for (let x = 0; x <= W; x += 8) {
    let y = 150;
    oct.forEach(([f, a], i) => { y -= Math.abs(Math.sin(x * f + ph[i])) * a - a / 2; });
    y += Math.sin(x / W * Math.PI) * -40;
    pts.push([x, y]);
  }
  const line = "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join("L");
  const area = line + `L${W},${H}L0,${H}Z`;
  // circuit traces descend from ridge peaks
  const peaks = pts.filter((p, i) => i > 2 && i < pts.length - 3 && p[1] < pts[i - 2][1] && p[1] < pts[i + 2][1]).filter((_, i) => i % 2 === 0).slice(0, 14);
  let traces = "", vias = "";
  peaks.forEach(([x, y], i) => {
    let cx = x, cy = y + 6;
    let d = `M${cx.toFixed(1)},${cy.toFixed(1)}`;
    const segs = 3 + (i % 3);
    for (let s = 0; s < segs; s++) {
      cy += 30 + rnd() * 50;
      d += `L${cx.toFixed(1)},${cy.toFixed(1)}`;
      const dx = (rnd() - 0.5) * 120;
      cx += dx; cy += Math.abs(dx);  // 45° jog
      d += `L${cx.toFixed(1)},${cy.toFixed(1)}`;
    }
    cy = Math.min(cy + 40, H - 8);
    d += `L${cx.toFixed(1)},${cy.toFixed(1)}`;
    traces += `<path class="trace${i % 4 === 1 ? " trace--red" : ""}" d="${d}"/>`;
    vias += `<circle class="via" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4"/>`;
  });
  svg.innerHTML = `<defs><linearGradient id="ridgeGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#161412" stop-opacity=".34"/><stop offset=".35" stop-color="#161412" stop-opacity=".08"/><stop offset="1" stop-color="#161412" stop-opacity="0"/></linearGradient></defs>
    <path class="r-fill" d="${area}"/>${traces}<path class="r-line" d="${line}" filter="url(#inkEdge)"/>${vias}`;
  const paths = $$("path.trace, path.r-line", svg);
  paths.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = reduced ? 0 : L; });
  if (!reduced) {
    gsap.to(paths, { strokeDashoffset: 0, ease: "none", stagger: 0.02, scrollTrigger: { trigger: "#ridge", start: "top 85%", end: "top 25%", scrub: 0.8 } });
    gsap.from(".via", { scale: 0, transformOrigin: "center", stagger: 0.03, scrollTrigger: { trigger: "#ridge", start: "top 40%" } });
    gsap.from(".sys", { y: 60, opacity: 0, stagger: 0.12, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".ridge__cards", start: "top 80%" } });
  }
})();

/* ---------------- path ---------------- */
$("#steps").innerHTML = STEPS.map(([w, r, o, n]) => `<li class="step"><span class="step__when">${w}</span><div><p class="step__role">${r}</p><p class="step__org">${o}</p><p class="step__note">${n}</p></div></li>`).join("");
$("#skills").innerHTML = SKILLS.map((s) => `<span>${s}</span>`).join("");
if (!reduced) {
  $$(".step").forEach((s) => gsap.from(s, { opacity: 0, y: 30, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: s, start: "top 88%" } }));
  gsap.from("#armor", { opacity: 0, scale: 1.06, filter: "blur(8px) grayscale(1)", duration: 1.6, ease: "power2.out", scrollTrigger: { trigger: ".path", start: "top 70%" } });
  gsap.from(".contact__kanji", { opacity: 0, scale: 1.1, duration: 2, ease: "power2.out", scrollTrigger: { trigger: ".contact", start: "top 70%" } });
  gsap.from(".contact__h, .contact__p, .sealbtn, .contact__links", { opacity: 0, y: 40, stagger: 0.1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".contact", start: "top 60%" } });
  gsap.from("#armor", { yPercent: 6, ease: "none", scrollTrigger: { trigger: ".path", start: "top bottom", end: "bottom top", scrub: true } });
}

/* ---------------- nav state ---------------- */
const nav = $("#nav");
ScrollTrigger.create({ trigger: ".contact", start: "top 40px", end: "bottom top", toggleClass: { targets: nav, className: "is-dark" } });
ScrollTrigger.create({ trigger: ".contact", start: "top 50%", end: "bottom top", onToggle: (st) => { brushFx?.setDark(st.isActive); $("#brushfx").style.mixBlendMode = st.isActive ? "normal" : "multiply"; } });
const links = $$(".nav__links a");
["#honours", "#work", "#systems", "#path"].forEach((id, i) => ScrollTrigger.create({
  trigger: id, start: "top 50%", end: "bottom 50%",
  onToggle: (s) => links[i].classList.toggle("is-on", s.isActive),
}));
ScrollTrigger.create({
  trigger: "#work", start: "top 60%", end: "bottom 40%",
  onToggle: (s) => petals?.pause(s.isActive),
});

/* ---------------- text: words rise out of masks, headings get a brush underline ---------------- */
function splitWords(el) {
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(" "); return; }
          const o = document.createElement("span"); o.className = "wl";
          const i = document.createElement("span"); i.className = "wi"; i.textContent = w;
          o.append(i); frag.append(o);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== "BR" && !n.classList.contains("wl")) walk(n);
    });
  };
  walk(el);
  return $$(".wi", el);
}
function scramble(el) {
  const txt = el.textContent, chars = "墨山花門街道電子ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const o = { p: 0 };
  gsap.to(o, {
    p: 1, duration: 1.1, ease: "none",
    onUpdate() {
      const n = Math.floor(o.p * txt.length);
      el.textContent = txt.slice(0, n) + [...txt.slice(n)].map((c) => (c === " " ? " " : chars[(Math.random() * chars.length) | 0])).join("");
    },
    onComplete() { el.textContent = txt; },
  });
}
if (!reduced) {
  $$(".h2, .contact__h, .honour h3, .sys h3, .honours__sub, .contact__p").forEach((el) => {
    const words = splitWords(el);
    gsap.from(words, {
      yPercent: 115, rotate: 5, opacity: 0, duration: 1.25, ease: "power4.out", stagger: 0.045,
      scrollTrigger: { trigger: el, start: "top 88%" },
    });
  });
  $$("section .eyebrow").forEach((el) => ScrollTrigger.create({ trigger: el, start: "top 90%", once: true, onEnter: () => scramble(el) }));
  $$(".h2").forEach((h) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "stroke");
    svg.setAttribute("viewBox", "0 0 420 26");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.innerHTML = '<path d="M6 17 C 70 7, 150 22, 230 13 S 360 8, 414 15"/>';
    h.after(svg);
    const path = svg.querySelector("path"), L = path.getTotalLength();
    gsap.fromTo(path, { strokeDasharray: L, strokeDashoffset: L, strokeWidth: 2 }, {
      strokeDashoffset: 0, strokeWidth: 7, duration: 1.6, ease: "power2.inOut", delay: 0.35,
      scrollTrigger: { trigger: h, start: "top 80%" },
    });
  });
  gsap.to(".manifesto__art", { yPercent: -8, ease: "none", scrollTrigger: { trigger: ".manifesto", start: "top bottom", end: "bottom top", scrub: true } });
  gsap.to(".honours__pine", { yPercent: -12, ease: "none", scrollTrigger: { trigger: ".honours", start: "top bottom", end: "bottom top", scrub: true } });
}

addEventListener("load", () => ScrollTrigger.refresh());
setTimeout(() => ScrollTrigger.refresh(), 800);
