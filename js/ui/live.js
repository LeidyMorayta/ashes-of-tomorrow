import { h } from './dom.js';
import { onChange, addCleanup } from '../state.js';

// Bloque que se redibuja solo cuando cambian los datos. Si estás escribiendo
// dentro de él, espera a que termines para no quitarte el cursor.
export function live(build, cls = '') {
  const box = h('div', { class: 'live ' + cls });
  let pending = false;
  const draw = () => {
    const a = document.activeElement;
    const typing = a && box.contains(a) && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/^(checkbox|radio|button|file)$/.test(a.type)));
    if (typing) { pending = true; return; }
    pending = false;
    const y = window.scrollY;
    box.replaceChildren(build());
    window.scrollTo(0, y);
  };
  draw();
  addCleanup(onChange(draw));
  box.addEventListener('focusout', () => { if (pending) setTimeout(draw, 50); });
  return box;
}
