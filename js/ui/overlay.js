// Efectos a pantalla completa: cañonazo y desfile de tributos caídos.
import { h, icon, toast } from './dom.js';
import { cannon, fanfare, chime, dawn, audioReady } from './audio.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function showCannon() {
  const played = cannon();
  const flash = h('div', { class: 'cannon-flash' });
  document.body.append(flash);
  document.body.classList.add('shake');
  setTimeout(() => document.body.classList.remove('shake'), 700);
  setTimeout(() => flash.remove(), 1400);
  toast(played ? '' : 'Toca la pantalla una vez para activar el sonido.', {
    title: 'Suena un cañón…', icon: 'cannon', kind: 'cannon', ms: 5200,
  });
}

let running = null;

export async function showDayEnd(ev) {
  if (running) running.abort();
  let aborted = false;
  const fallen = ev.fallen || [];
  const back = h('div', { class: 'fallen-overlay' });
  const stage = h('div', { class: 'fallen-stage' });
  const close = h('button', { class: 'btn ghost fallen-close', type: 'button' }, 'Cerrar');
  back.append(h('div', { class: 'sky' }), h('div', { class: 'sky sky2' }), stage, close);
  document.body.append(back);
  requestAnimationFrame(() => back.classList.add('in'));

  const abort = () => { aborted = true; back.classList.remove('in'); setTimeout(() => back.remove(), 700); running = null; };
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
    fanfare();
    await show(h('div', { class: 'fall-card title' }, emblem(),
      h('h2', null, 'Los caídos de hoy'), h('p', null, `Fin del día ${ev.day}`)), 3600);

    if (!fallen.length) {
      chime();
      await show(h('div', { class: 'fall-card title' }, emblem(),
        h('h2', null, 'Esta noche no sonó ningún cañón'), h('p', null, 'Nadie cayó hoy.')), 4200);
    }
    for (const f of fallen) {
      if (aborted) break;
      chime();
      await show(h('div', { class: 'fall-card tribute', 'data-district': f.district || null },
        h('div', { class: 'portrait' }, f.photo ? h('img', { src: f.photo, alt: f.name }) : icon('user', 80)),
        h('div', { class: 'dist' }, f.district ? `Distrito ${f.district}` : 'Sin distrito'),
        h('h2', null, f.name || 'Tributo'),
        f.alias ? h('p', null, `“${f.alias}”`) : null), 4600);
    }
    dawn();
    await show(h('div', { class: 'fall-card title' }, emblem(),
      h('h2', null, `Amanece el día ${ev.day + 1}`), h('p', null, 'La arena no espera.')), 3600);
  } finally {
    document.removeEventListener('keydown', onKey);
    if (!aborted) abort();
  }
}
