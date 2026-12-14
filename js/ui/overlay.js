// Efectos a pantalla completa: cañonazo, noche con algo que pasa y desfile de tributos caídos.
import { h, icon, toast } from './dom.js';
import { cannon, fallenTheme, tensionTheme, chime, dawn, audioReady, musicPlaying, whenAudioReady } from './audio.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function showCannon() {
  // Mientras suena la música de los caídos o la de la noche, el cañón calla.
  if (musicPlaying() || document.querySelector('.fallen-overlay, .night-overlay')) return;
  const played = cannon();
  const flash = h('div', { class: 'cannon-flash' });
  document.body.append(flash);
  document.body.classList.add('shake');
  setTimeout(() => document.body.classList.remove('shake'), 900);
  setTimeout(() => flash.remove(), 1600);
  toast(played ? '' : 'Toca la pantalla una vez para activar el sonido.', {
    title: 'Suena un cañón…', icon: 'cannon', kind: 'cannon', ms: 5200,
  });
}

// ---------- la noche: "algo pasa…" (lo ven los jugadores mientras el DM mete acción) ----------
let night = null;
let nightDismissed = false;

export function showNight() {
  if (night || nightDismissed) return;
  const back = h('div', { class: 'night-overlay' });
  const close = h('button', { class: 'btn ghost night-close', type: 'button' }, 'Cerrar');
  back.append(h('div', { class: 'sky' }), h('div', { class: 'sky sky2' }), h('div', { class: 'night-pulse' }),
    h('div', { class: 'night-stage' },
      h('div', { class: 'night-eye' }, icon('eye', 54)),
      h('h2', { class: 'night-title' }, 'Algo pasa…'),
      h('p', null, 'Silencio. No te muevas.')),
    close);
  document.body.append(back);
  requestAnimationFrame(() => back.classList.add('in'));
  let theme = null; let dead = false;
  whenAudioReady(() => { if (!dead) theme = tensionTheme(); });
  if (!audioReady()) toast('Toca la pantalla una vez para activar el sonido.', { icon: 'moon', ms: 4500 });
  const end = () => { dead = true; if (theme) theme.stop(); back.classList.remove('in'); setTimeout(() => back.remove(), 900); night = null; };
  night = { end };
  close.addEventListener('click', () => { nightDismissed = true; end(); });
}

export function hideNight() {
  nightDismissed = false;
  if (night) night.end();
}

// ---------- fin del día ----------
let running = null;

export async function showDayEnd(ev) {
  hideNight();
  if (running) running.abort();
  let aborted = false;
  const fallen = ev.fallen || [];
  const back = h('div', { class: 'fallen-overlay' });
  const stage = h('div', { class: 'fallen-stage' });
  const close = h('button', { class: 'btn ghost fallen-close', type: 'button' }, 'Cerrar');
  back.append(h('div', { class: 'sky' }), h('div', { class: 'sky sky2' }), stage, close);
  document.body.append(back);
  requestAnimationFrame(() => back.classList.add('in'));

  let theme = null;
  const stopMusic = () => { if (theme) { theme.stop(); theme = null; } };
  const abort = () => { aborted = true; stopMusic(); back.classList.remove('in'); setTimeout(() => back.remove(), 900); running = null; };
  running = { abort };
  close.addEventListener('click', abort);
  const onKey = (e) => { if (e.key === 'Escape') abort(); };
  document.addEventListener('keydown', onKey);

  const emblem = () => h('div', { class: 'emblem' }, icon('laurel', 64), h('span', { class: 'emblem-star' }, icon('star', 26)));
  const show = async (node, ms) => {
    if (aborted) return;
    stage.replaceChildren(node);
    requestAnimationFrame(() => node.classList.add('in'));
    await sleep(ms);
    if (aborted) return;
    node.classList.remove('in'); node.classList.add('out');
    await sleep(700);
  };

  try {
    // Solo hay desfile de caídos si alguien cayó.
    if (fallen.length) {
      whenAudioReady(() => { if (!aborted) theme = fallenTheme(); });
      if (!audioReady()) toast('Toca la pantalla una vez para activar el sonido.', { icon: 'star', ms: 4500 });
      await show(h('div', { class: 'fall-card title holo' }, emblem(),
        h('h2', null, 'Los caídos de hoy'), h('p', null, `Fin del día ${ev.day}`)), 4200);
      for (const f of fallen) {
        if (aborted) break;
        await show(h('div', { class: 'fall-card tribute holo', 'data-district': f.district || null },
          h('div', { class: 'portrait' }, f.photo ? h('img', { src: f.photo, alt: f.name }) : icon('user', 80)),
          h('div', { class: 'dist' }, f.district ? `Distrito ${f.district}` : 'Sin distrito'),
          h('h2', null, f.name || 'Tributo'),
          f.alias ? h('p', null, `“${f.alias}”`) : null), 5200);
      }
      stopMusic();
      await sleep(600);
    }
    if (!aborted) {
      whenAudioReady(() => { if (!aborted) dawn(); });
      await show(h('div', { class: 'fall-card title dawn-card' }, icon('sunrise', 64),
        h('h2', null, 'Y a la mañana siguiente…'), h('p', null, `Día ${ev.day + 1}`)), 4200);
    }
  } finally {
    document.removeEventListener('keydown', onKey);
    if (!aborted) abort();
  }
}
