/* =================================================================
   Soundscape — generated live with Web Audio (no recordings):
   koto-like plucks in the miyako-bushi scale, a soft wind bed,
   a low drone and the occasional fūrin (wind chime). Everything
   runs through a hall reverb so it sits far away and calm.
================================================================= */
const SCALE = [146.83, 220.0, 293.66, 311.13, 392.0, 440.0, 466.16, 587.33, 622.25, 783.99, 880.0];

export function createSound() {
  let ctx = null, master, dry, on = false, timer = 0, chimeTimer = 0, idx = 4;

  function impulse(sec, decay) {
    const len = ctx.sampleRate * sec, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);

    const rev = ctx.createConvolver();
    rev.buffer = impulse(4.5, 2.6);
    const revGain = ctx.createGain(); revGain.gain.value = 0.7;
    rev.connect(revGain).connect(master);
    dry = ctx.createGain(); dry.gain.value = 0.55;
    dry.connect(master); dry.connect(rev);

    // wind: filtered noise, slowly breathing
    const nb = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), nd = nb.getChannelData(0);
    let last = 0;
    for (let i = 0; i < nd.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; nd[i] = last * 3.5; }
    const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 500; bp.Q.value = 0.6;
    const wg = ctx.createGain(); wg.gain.value = 0.09;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.06;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.06;
    lfo.connect(lfoG).connect(wg.gain);
    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.035;
    const lfo2G = ctx.createGain(); lfo2G.gain.value = 260;
    lfo2.connect(lfo2G).connect(bp.frequency);
    noise.connect(bp).connect(wg).connect(master);
    noise.start(); lfo.start(); lfo2.start();

    // drone: D and A, very quiet, slow tremolo
    [73.42, 110.0].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = 0.022 - i * 0.006;
      const t = ctx.createOscillator(); t.frequency.value = 0.09 + i * 0.05;
      const tg = ctx.createGain(); tg.gain.value = 0.008;
      t.connect(tg).connect(g.gain);
      o.connect(g).connect(dry);
      o.start(); t.start();
    });
  }

  function pluck(freq, when, vel = 0.22) {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator();
    o1.type = "triangle"; o2.type = "sine"; o3.type = "sine";
    o1.frequency.value = freq; o2.frequency.value = freq * 2.005; o3.frequency.value = freq * 3.01;
    // koto-style pitch settle after the pluck
    o1.frequency.setValueAtTime(freq * 1.012, when);
    o1.frequency.exponentialRampToValueAtTime(freq, when + 0.08);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(4200, when);
    lp.frequency.exponentialRampToValueAtTime(700, when + 1.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(vel, when + 0.006);
    g.gain.exponentialRampToValueAtTime(vel * 0.35, when + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 3.6);
    const g2 = ctx.createGain(); g2.gain.value = 0.35;
    const g3 = ctx.createGain(); g3.gain.value = 0.12;
    o1.connect(g); o2.connect(g2).connect(g); o3.connect(g3).connect(g);
    const pan = ctx.createStereoPanner(); pan.pan.value = (Math.random() - 0.5) * 0.7;
    g.connect(lp).connect(pan).connect(dry);
    [o1, o2, o3].forEach((o) => { o.start(when); o.stop(when + 3.8); });
  }

  function chime(when) {
    const base = 1800 + Math.random() * 900;
    [1, 2.76, 5.4].forEach((m, i) => {
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = base * m;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(0.03 / (i + 1), when + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 4 - i);
      o.connect(g).connect(dry);
      o.start(when); o.stop(when + 4.2);
    });
  }

  function phrase() {
    if (!on) return;
    const now = ctx.currentTime + 0.05;
    const notes = 2 + Math.floor(Math.random() * 4);
    let t = now;
    for (let i = 0; i < notes; i++) {
      idx = Math.max(0, Math.min(SCALE.length - 1, idx + Math.round((Math.random() - 0.5) * 3.2)));
      pluck(SCALE[idx], t, 0.12 + Math.random() * 0.12);
      if (Math.random() < 0.2) pluck(SCALE[Math.max(0, idx - 2)], t + 0.02, 0.08);
      t += 0.45 + Math.random() * 0.9;
    }
    timer = setTimeout(phrase, (t - now) * 1000 + 1800 + Math.random() * 3800);
  }
  function chimes() {
    if (!on) return;
    chime(ctx.currentTime + 0.05);
    if (Math.random() < 0.5) chime(ctx.currentTime + 0.25 + Math.random() * 0.3);
    chimeTimer = setTimeout(chimes, 7000 + Math.random() * 9000);
  }

  return {
    get on() { return on; },
    async set(v) {
      if (v && !ctx) init();
      if (!ctx) return;
      on = v;
      if (v) {
        await ctx.resume();
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.8);
        clearTimeout(timer); clearTimeout(chimeTimer);
        timer = setTimeout(phrase, 600);
        chimeTimer = setTimeout(chimes, 2500);
      } else {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
        clearTimeout(timer); clearTimeout(chimeTimer);
      }
    },
  };
}
