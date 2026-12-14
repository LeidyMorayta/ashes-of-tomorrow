// Historial: página del DM (anotar, editar, borrar) y tarjeta del jugador (solo lectura).
import { h, icon, modal, toast, confirmBox } from '../ui/dom.js';
import { live } from '../ui/live.js';
import { B } from '../store/backend.js';
import { S, charById, emit, myChar } from '../state.js';
import { ATTRS, attrBonusOf } from '../data/game.js';
import { addLog, updateLog, deleteLog, fmtWhen, NOTE_KINDS } from '../data/history.js';

const pageTitle = (t, sub) => h('div', { class: 'page-title' }, h('div', null, h('h1', null, t), sub ? h('p', { class: 'muted' }, sub) : null));
const byTime = (a, b) => (b.ts || 0) - (a.ts || 0);

function scopeBadge(e, forPlayer) {
  return e.scope === 'private'
    ? h('span', { class: 'badge hist-priv' }, icon('lock', 11), forPlayer ? ' Solo tú' : ' Privado')
    : h('span', { class: 'badge' }, icon('eye', 11), ' Público');
}

function entryRow(e, { dm = false, forPlayer = false } = {}) {
  return h('li', { class: `hist-item ${e.scope}${e.kind === 'combat' ? ' combat' : ''}` },
    h('span', { class: 'hist-ic' }, icon(e.ic || 'note', 18)),
    h('div', { class: 'hist-main' },
      h('div', { class: 'hist-text' }, e.charName ? h('b', null, e.charName + ' · ') : null, e.text),
      h('small', { class: 'hist-meta' },
        fmtWhen(e), e.round ? ` · Ronda ${e.round}` : '', ' ', scopeBadge(e, forPlayer),
        dm && e.auto && e.kind === 'auto' ? h('span', { class: 'badge soft' }, 'Automático') : null,
        dm && e.by === 'player' ? h('span', { class: 'badge soft' }, 'Del jugador') : null)),
    dm ? h('div', { class: 'item-actions' },
      h('button', { class: 'icon-btn', type: 'button', title: 'Editar', onclick: () => editEntry(e) }, icon('edit', 14)),
      h('button', { class: 'icon-btn', type: 'button', title: 'Borrar', onclick: () => removeEntry(e) }, icon('trash', 14))) : null);
}

async function editEntry(e) {
  const text = h('textarea', { rows: 3 }); text.value = e.text;
  const scope = h('select', null,
    h('option', { value: 'public', selected: e.scope === 'public' }, 'Público: lo ve toda la mesa'),
    h('option', { value: 'private', selected: e.scope === 'private', disabled: !e.ownerUid }, e.ownerUid ? 'Privado: solo su dueño' : 'Privado (solo para personajes con jugador)'));
  const dayIn = h('input', { type: 'number', class: 'num', min: 1, value: e.day || 1 });
  const body = h('div', { class: 'form-stack' },
    h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Qué pasó'), text),
    h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Quién lo ve'), scope),
    h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Día'), dayIn));
  await modal({
    title: 'Editar anotación', body,
    buttons: [{ label: 'Cancelar', value: null }, {
      label: 'Guardar', primary: true,
      onClick: async () => {
        if (!text.value.trim()) { toast('El texto no puede quedar vacío.', { kind: 'error' }); return false; }
        const ok = await updateLog(e.id, { text: text.value.trim(), scope: scope.value, day: Math.max(1, Number(dayIn.value) || 1) });
        if (!ok) { toast('No se pudo guardar. ¿Publicaste las reglas nuevas de Firebase?', { kind: 'error' }); return false; }
        return true;
      },
    }],
  });
}

async function removeEntry(e) {
  if (!(await confirmBox(`Se borrará esta anotación para todos:\n“${e.text}”`, { ok: 'Borrar', danger: true, title: 'Borrar del historial' }))) return;
  if (!(await deleteLog(e.id))) toast('No se pudo borrar.', { kind: 'error' });
}

// ---------- panel del DM (vive dentro de Sesión) ----------
export function historyPanel(presetChar) {
  let fChar = presetChar || '';
  let fScope = '';
  const people = () => S.chars.filter((c) => c.kind === 'pj' || c.isTribute).sort((a, b) => String(a.name).localeCompare(String(b.name)));

  // Formulario (fuera del bloque que se redibuja, para no perder lo que escribes)
  const charSel = h('select', null);
  const kindSel = h('select', null, Object.entries(NOTE_KINDS).map(([k, v]) => h('option', { value: k }, v.label)));
  const scopeSel = h('select', null, h('option', { value: 'public' }, 'Público: lo ve toda la mesa'), h('option', { value: 'private' }, 'Privado: solo su dueño (y tú)'));
  const text = h('input', { type: 'text', placeholder: NOTE_KINDS.note.ph });
  const attrSel = h('select', null, h('option', { value: '' }, '— no sube nada —'), ATTRS.map((a) => h('option', { value: a.k }, `+1 de bono a ${a.k}`)));
  const attrRow = h('label', { class: 'field', hidden: true }, h('span', { class: 'lbl' }, 'Al entrenar, ¿sube alguna característica?'), attrSel);
  let peopleKey = null;
  const fillChars = () => {
    const key = people().map((c) => c.id + c.name).join('|');
    if (key === peopleKey) return;
    const first = peopleKey === null;
    const keep = charSel.value;
    peopleKey = key;
    charSel.replaceChildren(h('option', { value: '' }, '— La mesa en general —'), ...people().map((c) => h('option', { value: c.id }, c.name || 'Sin nombre')));
    charSel.value = first ? (fChar || '') : keep;
  };
  const sync = () => {
    const k = NOTE_KINDS[kindSel.value];
    text.placeholder = k.ph;
    attrRow.hidden = kindSel.value !== 'train' || !charSel.value;
    scopeSel.querySelector('option[value=private]').disabled = !charSel.value;
    if (!charSel.value) scopeSel.value = 'public';
  };
  kindSel.onchange = sync; charSel.onchange = sync;
  fillChars(); sync();

  const add = async () => {
    const k = NOTE_KINDS[kindSel.value];
    const t = text.value.trim();
    if (!t) { toast('Escribe qué pasó.', { kind: 'error' }); return; }
    const cid = charSel.value || null;
    let msg = k.prefix + t;
    if (kindSel.value === 'train' && attrSel.value && cid) {
      const c = charById(cid);
      msg += ` (+1 de bono a ${attrSel.value})`;
      try { await B.db.update('characters/' + cid, { attrBonus: { ...(c.attrBonus || {}), [attrSel.value]: attrBonusOf(c, attrSel.value) + 1 } }); }
      catch (e) { toast('No se pudo subir el bono: ' + e.message, { kind: 'error' }); }
    }
    const id = await addLog({ charId: cid, scope: cid ? scopeSel.value : 'public', kind: 'manual', ic: k.ic, text: msg });
    if (!id) { toast('No se pudo anotar. ¿Publicaste las reglas nuevas de Firebase?', { kind: 'error', ms: 7000 }); return; }
    text.value = ''; attrSel.value = '';
    toast('Anotado en el historial.', { icon: 'note' });
  };
  text.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });

  const filters = h('div', { class: 'hist-filters' },
    h('select', { onchange: (e) => { fChar = e.target.value; emit(); } }),
    h('select', { onchange: (e) => { fScope = e.target.value; emit(); } },
      h('option', { value: '' }, 'Público y privado'), h('option', { value: 'public' }, 'Solo público'), h('option', { value: 'private' }, 'Solo privado')));
  let filterKey = null;
  const fillFilter = () => {
    const key = people().map((c) => c.id + c.name).join('|');
    if (key === filterKey) return;
    filterKey = key;
    const sel = filters.querySelector('select');
    sel.replaceChildren(h('option', { value: '' }, 'Todos los personajes'), ...people().map((c) => h('option', { value: c.id, selected: c.id === fChar }, c.name || 'Sin nombre')));
    sel.value = fChar;
  };
  fillFilter();

  return h('div', { class: 'stack hist-panel' },
    h('section', { class: 'card' },
      h('h2', null, icon('scroll', 20), ' Historial: anotar algo'),
      h('p', { class: 'muted small' }, 'Los cambios de números, el uso de trucos y objetos, las notas y los objetos pedidos se anotan solos; lo importante lo anotas tú.'),
      h('div', { class: 'form-grid' },
        h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Personaje'), charSel),
        h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Tipo'), kindSel),
        h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Quién lo ve'), scopeSel),
        h('label', { class: 'field wide' }, h('span', { class: 'lbl' }, 'Qué pasó'), text),
        attrRow),
      h('button', { class: 'btn primary', type: 'button', onclick: add }, icon('plus', 18), ' Anotar'),
      h('p', { class: 'muted small' }, 'Público: lo ven todos los jugadores. Privado: solo lo ve su dueño (además de lo público) y tú. Después puedes editar o borrar cualquier anotación.')),
    h('section', { class: 'card' },
      h('h2', null, icon('list', 20), presetChar ? ' Historial de este personaje' : ' Historial de la partida'), filters,
      live(() => {
        fillChars(); fillFilter();
        const list = S.hist.filter((e) => (!fChar || e.charId === fChar) && (!fScope || e.scope === fScope)).sort(byTime);
        if (!list.length) return h('p', { class: 'muted' }, 'Aún no hay anotaciones' + (fChar || fScope ? ' con ese filtro.' : '. Cuando pase algo importante, anótalo arriba.'));
        return h('ul', { class: 'hist-list' }, list.slice(0, 200).map((e) => entryRow(e, { dm: true })));
      })));
}

// ---------- página completa del DM (sección aparte) ----------
export function dmHistoryPage(presetChar) {
  return h('div', null,
    pageTitle('Historial', 'Todo lo que ha pasado en la partida. Aquí lo anotas, lo editas y lo borras.'),
    historyPanel(presetChar || ''));
}

// ---------- resumen corto (para la Sesión del DM) ----------
export function historySummary({ charId = '', limit = 8 } = {}) {
  return live(() => {
    const list = S.hist.filter((e) => !charId || e.charId === charId).sort(byTime).slice(0, limit);
    const href = '#/dm/historial' + (charId ? '/' + charId : '');
    return h('section', { class: 'card hist-summary' },
      h('h2', null, icon('scroll', 20), charId ? ' Historial reciente' : ' Últimos sucesos'),
      list.length
        ? h('ul', { class: 'hist-list compact' }, list.map((e) => entryRow(e, { dm: false })))
        : h('p', { class: 'muted' }, 'Todavía no hay nada anotado.'),
      h('a', { class: 'btn small block', href }, icon('list', 14), ' Ver todo y editar'));
  });
}

// ---------- tarjeta del jugador ----------
export function playerHistoryCard() {
  let mode = 'all';
  let limit = 30;
  return live(() => {
    const c = myChar();
    if (!c) return h('div');
    const all = S.hist.slice().sort(byTime);
    const list = all.filter((e) => (mode === 'all') || (mode === 'public' && e.scope === 'public') || (mode === 'mine' && e.scope === 'private'));
    const tab = (k, label) => h('button', { type: 'button', class: 'tab-chip' + (mode === k ? ' on' : ''), onclick: () => { mode = k; emit(); } }, label);
    return h('section', { class: 'card' },
      h('h2', null, icon('scroll', 20), ' Historial'),
      h('p', { class: 'muted small' }, 'Lo que ha pasado en la partida. Lo público lo ve toda la mesa; lo que lleva el candado es solo tuyo. Lo anota el DM, y tus trucos y objetos se anotan solos.'),
      h('div', { class: 'chips' }, tab('all', 'Todo'), tab('public', 'Público'), tab('mine', 'Solo mío')),
      list.length ? h('ul', { class: 'hist-list' }, list.slice(0, limit).map((e) => entryRow(e, { forPlayer: true }))) : h('p', { class: 'muted' }, 'Todavía no hay nada anotado.'),
      list.length > limit ? h('button', { class: 'btn small', type: 'button', onclick: () => { limit += 30; emit(); } }, 'Ver más antiguas') : null);
  });
}

// Página completa del jugador (sección aparte).
export function playerHistoryPage() {
  return h('div', null,
    pageTitle('Historial', 'Lo que ha pasado en la partida. Lo público lo ve toda la mesa; lo que lleva candado es solo tuyo.'),
    playerHistoryCard());
}

// Resumen corto para la Sesión del jugador.
export function playerHistorySummary({ limit = 8 } = {}) {
  return live(() => {
    if (!myChar()) return h('div');
    const list = S.hist.slice().sort(byTime).slice(0, limit);
    return h('section', { class: 'card hist-summary' },
      h('h2', null, icon('scroll', 20), ' Últimos sucesos'),
      list.length
        ? h('ul', { class: 'hist-list compact' }, list.map((e) => entryRow(e, { forPlayer: true })))
        : h('p', { class: 'muted' }, 'Todavía no hay nada anotado.'),
      h('a', { class: 'btn small block', href: '#/historial' }, icon('list', 14), ' Ver todo el historial'));
  });
}

export { entryRow };
