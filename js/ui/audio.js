// Sonidos sintetizados con Web Audio (no hay archivos de audio que descargar).
// Los navegadores solo permiten sonido después de que la persona toca la página.
let ctx = null;
let master = null;
let reverb = null;

export function unlockAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp); comp.connect(ctx.destination);
      // reverberación sencilla generada con ruido que decae
      const len = Math.floor(ctx.sampleRate * 2.4);
      const imp = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = imp.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
      }
      reverb = ctx.createConvolver(); reverb.buffer = imp;
      const rg = ctx.createGain(); rg.gain.value = 0.35;
      reverb.connect(rg); rg.connect(master);
    } catch (e) { ctx = null; return; }
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export const audioReady = () => !!ctx && ctx.state === 'running';

function wet(node) { node.connect(master); if (reverb) node.connect(reverb); }

export function cannon() {
  if (!audioReady()) return false;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 2.4);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
  lp.frequency.setValueAtTime(2200, t); lp.frequency.exponentialRampToValueAtTime(110, t + 1.8);
  const g = ctx.createGain(); g.gain.setValueAtTime(1.0, t); g.gain.exponentialRampToValueAtTime(0.001, t + 2.3);
  src.connect(lp); lp.connect(g); wet(g); src.start(t);

  const o = ctx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.6);
  const og = ctx.createGain(); og.gain.setValueAtTime(1.2, t); og.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
  o.connect(og); wet(og); o.start(t); o.stop(t + 1.2);
  return true;
}

function note(freq, start, dur, { type = 'sawtooth', gain = 0.12, cutoff = 1800 } = {}) {
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass';
  f.frequency.setValueAtTime(cutoff * 0.4, t); f.frequency.linearRampToValueAtTime(cutoff, t + 0.12);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.06);
  g.gain.setValueAtTime(gain, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); wet(g); o.start(t); o.stop(t + dur + 0.05);
}

// Fanfarria original (acorde de Re mayor ascendente).
export function fanfare() {
  if (!audioReady()) return false;
  const seq = [[293.66, 0, 0.4], [440, 0.45, 0.4], [587.33, 0.9, 0.4], [739.99, 1.35, 0.4]];
  seq.forEach(([f, s, d]) => note(f, s, d));
  [587.33, 739.99, 880, 293.66].forEach((f) => note(f, 1.85, 1.8, { gain: 0.1 }));
  return true;
}

export function chime() {
  if (!audioReady()) return false;
  note(659.25, 0, 1.6, { type: 'sine', gain: 0.1, cutoff: 6000 });
  note(987.77, 0.08, 1.4, { type: 'sine', gain: 0.05, cutoff: 6000 });
  return true;
}

export function dawn() {
  if (!audioReady()) return false;
  [392, 523.25, 659.25].forEach((f, i) => note(f, i * 0.18, 2.2, { type: 'triangle', gain: 0.09, cutoff: 4000 }));
  return true;
}
