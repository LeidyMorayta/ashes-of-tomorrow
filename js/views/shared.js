// Piezas que usan tanto el jugador como el DM: mochila, marcadores y heridas.
import { h, icon, pips, meter, modal, toast, field, confirmBox } from '../ui/dom.js';
import { B } from '../store/backend.js';
import { S, itemsOf } from '../state.js';
import { addLog } from '../data/history.js';
import { MARCADORES, weightOf, capacityOf, hpMaxOf, modOf, attrTotal } from '../data/game.js';

export const fmtKg = (n) => `${Math.round(n * 100) / 100} kg`;

// Ventana para registrar un objeto (jugador: pide aprobación; DM: lo da directo).
export async function itemForm({ char, state, asDM }) {
  const items = itemsOf(char.id);
  const cap = capacityOf(char, state);
  const carried = weightOf(items);
  let kind = 'single';
  const name = h('input', { type: 'text', placeholder: 'Piedra, vendas, cuchillo…' });
  const usesBox = h('div', { class: 'uses-panel', hidden: true },
    h('label', { class: 'lbl' }, 'Cuántos usos'), h('input', { type: 'number', min: 2, max: 99, value: 3, class: 'num', id: 'f-uses' }));
  const weight = h('input', { type: 'number', min: 0, step: '0.1', value: 0.5, class: 'num' });
  const info = h('small', { class: 'hint' });
  const setKind = (k) => { kind = k; usesBox.hidden = k !== 'multi'; };
  const refreshInfo = () => {
    const w = Number(weight.value) || 0;
    const after = carried + w;
    info.textContent = `Cargas ${fmtKg(carried)} de ${fmtKg(cap)}. Con esto: ${fmtKg(after)}.`;
    info.classList.toggle('bad', after > cap);
  };
  weight.addEventListener('input', refreshInfo); refreshInfo();

  const body = h('div', { class: 'form-stack' },
    field('Nombre del objeto', name),
    h('div', { class: 'field' }, h('span', { class: 'lbl' }, 'Usos'),
      h('div', { class: 'seg' },
        h('label', null, h('input', { type: 'radio', name: 'kind', checked: true, onchange: () => setKind('single') }), ' Único'),
        h('label', null, h('input', { type: 'radio', name: 'kind', onchange: () => setKind('multi') }), ' Varios')),
      usesBox),
    field('Peso (kg)', weight, 'Por la complexión de cada personaje hay un límite de carga.'), info);

  const res = await modal({
    title: asDM ? 'Dar objeto' : 'Agregar objeto a la mochila', body,
    buttons: [{ label: 'Cancelar', value: null }, {
      label: asDM ? 'Dar' : 'Pedir al DM', primary: true,
      onClick: async () => {
        const nm = name.value.trim();
        const w = Math.max(0, Number(weight.value) || 0);
        const uses = kind === 'multi' ? Math.max(2, Math.floor(Number(body.querySelector('#f-uses').value) || 2)) : 1;
        if (!nm) { toast('Ponle nombre al objeto.', { kind: 'error' }); return false; }
        if (carried + w > cap) {
          if (!asDM) { toast(`No puedes cargar tanto: llevas ${fmtKg(carried)} de ${fmtKg(cap)}.`, { kind: 'error', ms: 6000 }); return false; }
          if (!(await confirmBox(`Esto supera el límite de carga (${fmtKg(carried + w)} de ${fmtKg(cap)}). ¿Darlo de todos modos?`))) return false;
        }
        await B.db.add('items', {
          charId: char.id, ownerUid: char.ownerUid || null, name: nm, kind, uses, usesMax: uses, weight: w,
          status: asDM ? 'approved' : 'pending', by: asDM ? 'dm' : 'player', createdAt: Date.now(),
        });
        if (asDM) addLog({ charId: char.id, scope: 'private', ic: 'backpack', text: `Recibió ${nm} del DM.` });
        else addLog({ charId: char.id, scope: 'private', ic: 'backpack', text: `Pidió agregar ${nm} a su mochila (espera la aprobación del DM).`, by: 'player' });
        toast(asDM ? 'Objeto entregado.' : 'Enviado al DM para su aprobación.', { icon: 'backpack' });
        return true;
      },
    }],
  });
  return res;
}

export function itemRow(it, { actions }) {
  const usesTxt = it.kind === 'multi' ? `${it.uses} de ${it.usesMax} usos` : 'Un solo uso';
  return h('li', { class: 'item' + (it.status === 'pending' ? ' pending' : '') },
    h('div', { class: 'item-main' },
      h('b', null, it.name),
      h('small', null, `${usesTxt} · ${fmtKg(it.weight || 0)}`),
      it.status === 'pending' ? h('span', { class: 'badge warn' }, it.by === 'player' ? 'Esperando aprobación del DM' : 'Pendiente') : null),
    h('div', { class: 'item-actions' }, actions));
}

export function backpackSummary(char, state) {
  const items = itemsOf(char.id);
  const cap = capacityOf(char, state);
  const w = weightOf(items);
  return h('div', { class: 'cap' }, h('div', { class: 'cap-head' }, icon('backpack', 18), h('b', null, ' Capacidad de carga'), h('span', null, `${fmtKg(w)} / ${fmtKg(cap)}`)),
    h('div', { class: 'meter heavy' + (w > cap ? ' over' : ''), style: { '--p': Math.min(100, (w / cap) * 100) + '%' } }, h('div', { class: 'meter-fill', style: { width: Math.min(100, (w / cap) * 100) + '%' } })));
}

export function vitals(char, state, { editable = false, onSet = null } = {}) {
  const max = hpMaxOf(char);
  const box = h('div', { class: 'vitals' });
  const hp = state.hp ?? 0;
  box.append(h('div', { class: 'vital hp' },
    h('div', { class: 'vital-head' }, icon('heart', 18), h('b', null, 'Vida (PG)'), h('span', null, max != null ? `${hp} / ${max}` : String(hp))),
    max != null ? h('div', { class: 'meter hpbar' }, h('div', { class: 'meter-fill', style: { width: Math.max(0, Math.min(100, (hp / max) * 100)) + '%' } })) : null));
  Object.entries(MARCADORES).forEach(([k, m]) => {
    const v = state[k] || 0;
    box.append(h('div', { class: 'vital' },
      h('div', { class: 'vital-head' }, icon(m.icon, 18), h('b', null, m.n), h('span', null, `${v} / ${m.max}`)),
      pips(v, m.max, { onSet: editable ? (n) => onSet(k, n) : null, cls: k }),
      h('small', { class: 'legend' }, m.legend[v] || '')));
  });
  return box;
}

export function woundsList(state, { onRemove } = {}) {
  const w = state.wounds || [];
  if (!w.length) return h('p', { class: 'muted' }, 'Sin heridas graves.');
  return h('ul', { class: 'wounds' }, w.map((x) => h('li', null,
    icon('pulse', 16), h('div', null, h('b', null, x.name), h('small', null, x.effect || '')),
    onRemove ? h('button', { class: 'icon-btn', type: 'button', onclick: () => onRemove(x.id), title: 'Quitar herida' }, icon('x', 14)) : null)));
}

export const baseAC = (char) => 11 + Math.min(3, attrTotal(char, 'DES') != null ? modOf(attrTotal(char, 'DES')) : 0);
