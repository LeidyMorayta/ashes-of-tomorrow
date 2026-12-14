// Sonidos y música sintetizados con Web Audio (no hay archivos de audio que descargar).
// Los navegadores solo permiten sonido después de que la persona toca la página.
let ctx = null;
let master = null;
let reverb = null;
let musicOn = 0; // cuántas músicas largas suenan ahora (si hay una, el cañón calla)
const waiting = [];

export function unlockAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp); comp.connect(ctx.destination);
      // reverberación generada con ruido que decae (larga: da sensación de espacio enorme)
      const len = Math.floor(ctx.sampleRate * 3.2);
      const imp = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = imp.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8);
      }
      reverb = ctx.createConvolver(); reverb.buffer = imp;
      const rg = ctx.createGain(); rg.gain.value = 0.4;
      reverb.connect(rg); rg.connect(master);
    } catch (e) { ctx = null; return; }
  }
  const flush = () => { while (waiting.length) { try { waiting.shift()(); } catch (e) { console.error(e); } } };
  if (ctx.state === 'suspended') ctx.resume().then(flush).catch(() => {}); else flush();
}

export const audioReady = () => !!ctx && ctx.state === 'running';
export const musicPlaying = () => musicOn > 0;
// Ejecuta algo cuando el sonido esté activo (ahora mismo, o cuando la persona toque la página).
export function whenAudioReady(fn) { if (audioReady()) fn(); else waiting.push(fn); }

function wet(node, bus) { node.connect(bus || master); if (reverb) node.connect(reverb); }

// ---------- cañonazo: grave y retumbante ----------
export function cannon() {
  if (!audioReady() || musicOn > 0) return false;
  const t = ctx.currentTime;
  const noise = (secs, power) => {
    const len = Math.floor(ctx.sampleRate * secs);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, power);
    return buf;
  };
  // 1) estampido: ruido apagado, sin agudos
  const boom = ctx.createBufferSource(); boom.buffer = noise(3.4, 2.4);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7;
  lp.frequency.setValueAtTime(520, t); lp.frequency.exponentialRampToValueAtTime(55, t + 2.6);
  const bg = ctx.createGain(); bg.gain.setValueAtTime(1.3, t); bg.gain.exponentialRampToValueAtTime(0.001, t + 3.2);
  boom.connect(lp); lp.connect(bg); wet(bg); boom.start(t);
  // 2) golpe sordo en el pecho: seno que cae de 85 a 24 Hz
  const o = ctx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(85, t); o.frequency.exponentialRampToValueAtTime(24, t + 1.1);
  const og = ctx.createGain(); og.gain.setValueAtTime(1.6, t); og.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
  o.connect(og); wet(og); o.start(t); o.stop(t + 1.9);
  // 3) retumbar que se aleja: ruido muy grave con pulsos lentos
  const rum = ctx.createBufferSource(); rum.buffer = noise(4.6, 1.6);
  const lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 130;
  const rg = ctx.createGain(); rg.gain.setValueAtTime(0.0001, t); rg.gain.linearRampToValueAtTime(0.9, t + 0.15); rg.gain.exponentialRampToValueAtTime(0.001, t + 4.4);
  const lfo = ctx.createOscillator(); lfo.frequency.value = 6;
  const lg = ctx.createGain(); lg.gain.value = 0.35; lfo.connect(lg); lg.connect(rg.gain);
  rum.connect(lp2); lp2.connect(rg); wet(rg); rum.start(t); lfo.start(t); lfo.stop(t + 4.6);
  // 4) eco lejano
  const e = ctx.createOscillator(); e.type = 'sine';
  e.frequency.setValueAtTime(60, t + 1.15); e.frequency.exponentialRampToValueAtTime(22, t + 2.2);
  const eg = ctx.createGain(); eg.gain.setValueAtTime(0.0001, t + 1.15); eg.gain.linearRampToValueAtTime(0.55, t + 1.2); eg.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
  e.connect(eg); wet(eg); e.start(t + 1.15); e.stop(t + 2.7);
  return true;
}

// ---------- voces para la música ----------
function voice(freq, start, dur, { type = 'sawtooth', gain = 0.1, cutoff = 1500, attack = 0.12, bus } = {}) {
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass';
  f.frequency.setValueAtTime(cutoff * 0.35, t); f.frequency.linearRampToValueAtTime(cutoff, t + attack + 0.15);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.setValueAtTime(gain, t + Math.max(attack, dur * 0.75)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); wet(g, bus); o.start(t); o.stop(t + dur + 0.05);
}
function thump(start, { gain = 0.7, f0 = 95, f1 = 38, dur = 0.5, bus } = {}) {
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
  const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); wet(g, bus); o.start(t); o.stop(t + dur + 0.05);
}
function makeBus(level = 1) {
  const bus = ctx.createGain(); bus.gain.value = 0.0001;
  bus.connect(master); if (reverb) bus.connect(reverb);
  bus.gain.linearRampToValueAtTime(level, ctx.currentTime + 1.2);
  return bus;
}
function fadeOut(bus, secs = 1.6) {
  try { bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setValueAtTime(bus.gain.value, ctx.currentTime); bus.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + secs); } catch (e) { /* ya cerrado */ }
}

// ---------- música de los caídos (original: solemne, en Re menor, con timbales) ----------
// Devuelve { stop() }. Se repite cada 18 s hasta que se detiene.
export function fallenTheme() {
  if (!audioReady()) return { stop() {} };
  musicOn++;
  const bus = makeBus(1);
  const D2 = 73.42, Bb1 = 58.27, A1 = 55;
  const play = () => {
    const o = { bus };
    // bajo
    voice(D2, 0, 8, { ...o, type: 'triangle', gain: 0.22, cutoff: 400, attack: 0.5 });
    voice(Bb1, 8, 4, { ...o, type: 'triangle', gain: 0.22, cutoff: 400, attack: 0.4 });
    voice(A1, 12, 2.4, { ...o, type: 'triangle', gain: 0.22, cutoff: 400, attack: 0.3 });
    voice(D2, 14.2, 4.6, { ...o, type: 'triangle', gain: 0.22, cutoff: 400, attack: 0.4 });
    // cuerdas (acordes)
    [[[146.83, 174.61, 220], 0, 8], [[116.54, 146.83, 174.61], 8, 4], [[110, 138.59, 164.81], 12, 2.4], [[146.83, 174.61, 220], 14.2, 4.6]]
      .forEach(([chord, st, du]) => chord.forEach((f) => voice(f, st, du, { ...o, type: 'triangle', gain: 0.05, cutoff: 1300, attack: 0.9 })));
    // metales: tema solemne
    const mel = [[440, 0, 1.5], [587.33, 1.5, 1.5], [523.25, 3, 1], [466.16, 4, 1.5], [440, 5.5, 2.5],
      [349.23, 8, 1.5], [440, 9.5, 1.5], [392, 11, 1], [349.23, 12, 1.5], [293.66, 13.5, 4.5]];
    mel.forEach(([f, st, du]) => {
      voice(f, st, du, { ...o, type: 'sawtooth', gain: 0.075, cutoff: 1500, attack: 0.28 });
      voice(f / 2, st, du, { ...o, type: 'sawtooth', gain: 0.04, cutoff: 900, attack: 0.3 });
    });
    // timbales
    [0, 4, 8, 12, 16].forEach((st) => thump(st, { gain: 0.8, bus }));
    [2, 6, 10, 14].forEach((st) => thump(st, { gain: 0.35, f0: 80, f1: 42, dur: 0.4, bus }));
  };
  play();
  const timer = setInterval(play, 18000);
  let stopped = false;
  return {
    stop() {
      if (stopped) return; stopped = true; clearInterval(timer);
      fadeOut(bus, 2.2); musicOn = Math.max(0, musicOn - 1);
    },
  };
}

// ---------- música tensa de la noche ----------
export function tensionTheme() {
  if (!audioReady()) return { stop() {} };
  musicOn++;
  const bus = makeBus(1);
  const stopables = [];
  const osc = (type, freq, gain, cutoff) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff;
    const g = ctx.createGain(); g.gain.value = gain;
    o.connect(f); f.connect(g); g.connect(bus); o.start(); stopables.push(o); return { o, g };
  };
  // zumbido grave disonante (tritono) que respira
  osc('sawtooth', 55, 0.13, 220); osc('sawtooth', 58.1, 0.11, 220); osc('sawtooth', 77.8, 0.05, 260);
  const hi = osc('triangle', 233.1, 0.03, 1200); osc('triangle', 329.6, 0.02, 1200);
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.18; const lg = ctx.createGain(); lg.gain.value = 0.025;
  lfo.connect(lg); lg.connect(hi.g.gain); lfo.start(); stopables.push(lfo);
  // viento que sube
  const len = ctx.sampleRate * 6; const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const ns = ctx.createBufferSource(); ns.buffer = buf; ns.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 4; bp.frequency.value = 400;
  const sweep = ctx.createOscillator(); sweep.frequency.value = 0.08; const sg = ctx.createGain(); sg.gain.value = 300; sweep.connect(sg); sg.connect(bp.frequency); sweep.start(); stopables.push(sweep);
  const ng = ctx.createGain(); ng.gain.value = 0.05; ns.connect(bp); bp.connect(ng); ng.connect(bus); ns.start(); stopables.push(ns);
  // latido que se acelera poco a poco
  let gap = 1.15; let alive = true; let timer = null;
  const beat = () => {
    if (!alive) return;
    thump(0, { gain: 0.9, f0: 70, f1: 36, dur: 0.35, bus });
    thump(0.22, { gain: 0.6, f0: 62, f1: 34, dur: 0.3, bus });
    gap = Math.max(0.62, gap - 0.012);
    timer = setTimeout(beat, gap * 1000);
  };
  beat();
  return {
    stop() {
      if (!alive) return; alive = false; clearTimeout(timer);
      fadeOut(bus, 1.4); musicOn = Math.max(0, musicOn - 1);
      setTimeout(() => stopables.forEach((o) => { try { o.stop(); } catch (e) { /* ya parado */ } }), 1800);
    },
  };
}

export function chime() {
  if (!audioReady()) return false;
  voice(659.25, 0, 1.6, { type: 'sine', gain: 0.1, cutoff: 6000, attack: 0.05 });
  voice(987.77, 0.08, 1.4, { type: 'sine', gain: 0.05, cutoff: 6000, attack: 0.05 });
  return true;
}

export function dawn() {
  if (!audioReady()) return false;
  [392, 523.25, 659.25].forEach((f, i) => voice(f, i * 0.18, 2.6, { type: 'triangle', gain: 0.09, cutoff: 4000, attack: 0.15 }));
  return true;
}
