// Combate por turnos: el DM arma el orden y apunta cada acción; los jugadores lo ven en su Sesión.
import { h, icon, toast, confirmBox } from '../ui/dom.js';
import { live } from '../ui/live.js';
import { B } from '../store/backend.js';
import { S, charById, myChar, onChange, addCleanup } from '../state.js';
import { addLog } from '../data/history.js';
import { entryRow } from './history.js';

const pageTitle = (t, sub) => h('div', { class: 'page-title' }, h('div', null, h('h1', null, t), sub ? h('p', { class: 'muted' }, sub) : null));
const uid = () => Math.random().toString(36).slice(2, 8);
const KIND = { pj: 'Jugador', npc: 'NPC', enemy: 'Enemigo' };

const cur = () => S.combat || { active: false, round: 1, turn: 0, order: [], startedAt: 0 };
const save = async (c) => {
  try { await B.db.set('game/combat', { ...c, updatedAt: Date.now() }); return true; }
  catch (e) { toast('No se pudo guardar el combate: ' + e.message, { kind: 'error' }); return false; }
};
const names = (order) => order.map((o) => o.name).join(' → ');
export const combatActions = (c) => S.hist.filter((e) => e.kind === 'combat' && (e.ts || 0) >= (c.startedAt || 0) && !e.system).sort((a, b) => (b.ts || 0) - (a.ts || 0));

// ---------- operaciones ----------
function withOrder(c, order) {
  // Mantiene el turno en la misma persona aunque cambie el orden.
  const id = c.order[c.turn] && c.order[c.turn].id;
  let turn = order.findIndex((o) => o.id === id);
  if (turn < 0) turn = Math.min(c.turn, Math.max(0, order.length - 1));
  return { ...c, order, turn };
}
const memberOf = (ch) => ({ id: 'c_' + ch.id, charId: ch.id, name: ch.name || 'Sin nombre', kind: ch.kind === 'pj' ? 'pj' : 'npc' });

async function start() {
  const c = cur();
  if (!c.order.length) { toast('Agrega a alguien al orden primero.', { kind: 'error' }); return; }
  if (await save({ ...c, active: true, round: 1, turn: 0, startedAt: Date.now() }))
    addLog({ scope: 'public', kind: 'combat', ic: 'swordx', text: `¡Comienza el combate! Orden: ${names(c.order)}.`, name: 'Combate', extra: { system: true } });
}
async function end() {
  const c = cur();
  if (!(await confirmBox('Se termina el combate. El orden se conserva por si quieres usarlo otra vez.', { ok: 'Terminar combate', title: 'Terminar' }))) return;
  if (await save({ ...c, active: false, turn: 0, round: 1 }))
    addLog({ scope: 'public', kind: 'combat', ic: 'swordx', text: `Termina el combate (duró ${c.round} ronda${c.round === 1 ? '' : 's'}).`, name: 'Combate', extra: { system: true } });
}
async function step(dir) {
  const c = cur();
  if (!c.active || !c.order.length) return;
  let turn = c.turn + dir; let round = c.round;
  if (turn >= c.order.length) { turn = 0; round += 1; }
  if (turn < 0) { if (round > 1) { turn = c.order.length - 1; round -= 1; } else turn = 0; }
  await save({ ...c, turn, round });
}

// ---------- página del DM ----------
export function dmCombatPage() {
  // Formulario de acción: vive fuera del bloque que se redibuja para no perder lo escrito.
  const who = h('select', null);
  const what = h('input', { type: 'text', placeholder: 'Qué hizo (ej. lanzó una daga: impacta, 6 de daño)' });
  let lastTurnId = null;
  const syncWho = () => {
    const c = cur();
    const key = c.order.map((o) => o.id).join('|');
    const curId = c.active && c.order[c.turn] ? c.order[c.turn].id : null;
    if (who.dataset.key !== key) {
      who.dataset.key = key;
      who.replaceChildren(...c.order.map((o) => h('option', { value: o.id }, `${o.name} (${KIND[o.kind]})`)),
        c.order.length ? null : h('option', { value: '' }, '— Agrega a alguien al orden —'));
    }
    if (curId && curId !== lastTurnId) who.value = curId;       // el selector sigue al turno actual
    lastTurnId = curId;
  };
  const addAction = async (andNext) => {
    const c = cur();
    const o = c.order.find((x) => x.id === who.value);
    const t = what.value.trim();
    if (!o) { toast('Elige quién actuó.', { kind: 'error' }); return; }
    if (!t) { toast('Escribe qué hizo.', { kind: 'error' }); return; }
    const id = await addLog({ charId: o.charId, name: o.name, scope: 'public', kind: 'combat', ic: 'swordx', text: t, extra: { round: c.active ? c.round : null } });
    if (!id) { toast('No se pudo anotar. ¿Publicaste las reglas nuevas de Firebase?', { kind: 'error', ms: 7000 }); return; }
    what.value = '';
    if (andNext) await step(1);
    what.focus();
  };
  what.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addAction(false); } });
  const actionForm = h('section', { class: 'card' },
    h('h2', null, icon('swordx', 20), ' Agregar acción'),
    h('p', { class: 'muted small' }, 'Para lo que no es un truco: un ataque, una defensa, mover, empujar… Todos pueden hacerlo. Se anota en el historial público con la ronda.'),
    h('div', { class: 'action-row' }, who, what),
    h('div', { class: 'action-btns' },
      h('button', { class: 'btn primary', type: 'button', onclick: () => addAction(false) }, icon('plus', 16), ' Agregar acción'),
      h('button', { class: 'btn', type: 'button', onclick: () => addAction(true) }, icon('swap', 16), ' Agregar y pasar turno')));
  addCleanup(onChange(syncWho));
  syncWho();

  // Añadir participantes
  const pick = h('select', null);
  const enemy = h('input', { type: 'text', placeholder: 'Nombre del enemigo (Orco 1, Perro mutante…)' });
  const addEnemy = async () => {
    const n = enemy.value.trim(); if (!n) return;
    const c = cur();
    if (await save(withOrder(c, [...c.order, { id: 'e_' + uid(), charId: null, name: n, kind: 'enemy' }]))) enemy.value = '';
  };
  enemy.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addEnemy(); } });

  const orderBlock = live(() => {
    const c = cur();
    const inOrder = new Set(c.order.map((o) => o.charId).filter(Boolean));
    const free = S.chars.filter((ch) => (ch.kind === 'pj' || ch.isTribute) && !inOrder.has(ch.id));
    pick.replaceChildren(h('option', { value: '' }, 'Añadir personaje…'), ...free.map((ch) => h('option', { value: ch.id }, ch.name || 'Sin nombre')));
    const move = (i, d) => { const o = c.order.slice(); const [x] = o.splice(i, 1); o.splice(i + d, 0, x); save(withOrder(c, o)); };
    const del = (i) => save(withOrder(c, c.order.filter((_, k) => k !== i)));
    return h('div', null,
      c.active ? h('div', { class: 'combat-bar' }, icon('swordx', 22), h('b', null, `Ronda ${c.round}`), h('span', null, c.order[c.turn] ? `Turno de ${c.order[c.turn].name}` : '')) : null,
      c.order.length ? h('ol', { class: 'turn-list' }, c.order.map((o, i) => h('li', { class: 'turn-item' + (c.active && i === c.turn ? ' now' : '') + ' ' + o.kind },
        h('span', { class: 'turn-n' }, String(i + 1)),
        h('div', { class: 'turn-name' }, h('b', null, o.name), h('small', null, KIND[o.kind])),
        c.active && i === c.turn ? h('span', { class: 'badge gold' }, 'Turno actual') : null,
        h('div', { class: 'item-actions' },
          h('button', { class: 'icon-btn', type: 'button', title: 'Subir', disabled: i === 0, onclick: () => move(i, -1) }, '▲'),
          h('button', { class: 'icon-btn', type: 'button', title: 'Bajar', disabled: i === c.order.length - 1, onclick: () => move(i, 1) }, '▼'),
          h('button', { class: 'icon-btn', type: 'button', title: 'Quitar del combate', onclick: () => del(i) }, icon('x', 14))))))
        : h('p', { class: 'muted' }, 'Aún no hay nadie en el orden. Agrega a los personajes y a los enemigos en el orden en que van a actuar.'),
      h('div', { class: 'combat-btns' },
        c.active
          ? [h('button', { class: 'btn', type: 'button', onclick: () => step(-1) }, 'Turno anterior'),
            h('button', { class: 'btn primary', type: 'button', onclick: () => step(1) }, icon('check', 16), ' Siguiente turno'),
            h('button', { class: 'btn danger', type: 'button', onclick: end }, 'Terminar combate')]
          : [h('button', { class: 'btn primary', type: 'button', onclick: start }, icon('swordx', 16), ' Iniciar combate'),
            c.order.length ? h('button', { class: 'btn ghost', type: 'button', onclick: () => save({ ...c, order: [], turn: 0 }) }, 'Vaciar la lista') : null]));
  });

  const log = live(() => {
    const c = cur();
    const list = c.active ? combatActions(c) : S.hist.filter((e) => e.kind === 'combat').sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 25);
    return list.length ? h('ul', { class: 'hist-list' }, list.map((e) => entryRow(e, { dm: true }))) : h('p', { class: 'muted' }, 'Todavía no hay acciones anotadas.');
  });

  return h('div', null,
    pageTitle('Combate', 'Arma el orden de turnos y anota lo que hace cada quien. Los jugadores lo ven en su Sesión.'),
    h('section', { class: 'card' },
      h('h2', null, icon('table', 20), ' Orden de turnos'),
      h('div', { class: 'add-row' },
        pick, h('button', { class: 'btn small', type: 'button', onclick: async () => { if (!pick.value) return; const ch = charById(pick.value); const c = cur(); await save(withOrder(c, [...c.order, memberOf(ch)])); } }, icon('plus', 14), ' Añadir'),
        h('button', { class: 'btn small ghost', type: 'button', onclick: async () => { const c = cur(); const have = new Set(c.order.map((o) => o.charId)); const add = S.chars.filter((ch) => ch.kind === 'pj' && !have.has(ch.id)).map(memberOf); if (add.length) await save(withOrder(c, [...c.order, ...add])); } }, 'Añadir a todos los jugadores')),
      h('div', { class: 'add-row' }, enemy, h('button', { class: 'btn small', type: 'button', onclick: addEnemy }, icon('plus', 14), ' Añadir enemigo')),
      orderBlock),
    actionForm,
    h('section', { class: 'card' }, h('h2', null, icon('scroll', 20), ' Acciones del combate'), log));
}

// ---------- tarjeta del jugador ----------
export function playerCombatCard() {
  return live(() => {
    const c = cur();
    if (!c.active || !c.order.length) return h('div');
    const me = myChar();
    const now = c.order[c.turn];
    const mine = !!(me && now && now.charId === me.id);
    const acts = combatActions(c).slice(0, 8);
    return h('section', { class: 'card combat-card' + (mine ? ' mine' : '') },
      h('h2', null, icon('swordx', 20), ` Combate · Ronda ${c.round}`),
      mine ? h('div', { class: 'banner turn-banner' }, icon('swordx', 24), h('div', null, h('b', null, '¡Es tu turno!'), h('span', null, ' Dile al DM qué haces: un truco o una acción normal.')))
        : h('p', { class: 'muted' }, now ? `Turno de ${now.name}.` : ''),
      h('ol', { class: 'turn-list compact' }, c.order.map((o, i) => h('li', { class: 'turn-item' + (i === c.turn ? ' now' : '') + (me && o.charId === me.id ? ' me' : '') },
        h('span', { class: 'turn-n' }, String(i + 1)),
        h('div', { class: 'turn-name' }, h('b', null, o.name), me && o.charId === me.id ? h('small', null, 'Tú') : null)))),
      acts.length ? h('div', null, h('h3', null, 'Lo último que pasó'), h('ul', { class: 'hist-list' }, acts.map((e) => entryRow(e, { forPlayer: true })))) : null);
  });
}
