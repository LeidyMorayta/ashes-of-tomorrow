// Modo claro / oscuro. Se recuerda en este navegador.
import { h, icon } from './dom.js';

const KEY = 'aot_theme';

export const currentTheme = () => document.documentElement.getAttribute('data-theme') || 'light';

export function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem(KEY, t); } catch { /* sin almacenamiento */ }
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', t === 'dark' ? '#0d0c0a' : '#b8912f');
}

// Botón que alterna entre claro y oscuro (muestra el modo al que se cambiará).
export function themeButton(cls = 'icon-btn light') {
  const b = h('button', { class: cls + ' theme-btn', type: 'button' });
  const draw = () => {
    const dark = currentTheme() === 'dark';
    b.title = dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
    b.setAttribute('aria-label', b.title);
    b.replaceChildren(icon(dark ? 'sun' : 'moon', 18));
  };
  b.addEventListener('click', () => { applyTheme(currentTheme() === 'dark' ? 'light' : 'dark'); draw(); });
  draw();
  return b;
}
