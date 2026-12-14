// Pantallas del DM: personajes, ficha completa y sesión.
import { h, icon, field, modal, toast, confirmBox, stepper, pips, avatar } from '../ui/dom.js';
import { live } from '../ui/live.js';
import { B } from '../store/backend.js';
import { S, charById, itemsOf, day, emit, onChange, addCleanup } from '../state.js';
import { stableSheet } from './player.js';
import { itemForm, itemRow, backpackSummary, vitals, woundsList, fmtKg } from './shared.js';
import {
  DISTRITOS, FACCIONES, HERIDAS, STATUS, PREGUNTAS, hpMaxOf, defaultState, capacityOf, weightOf,
  ATTRS, levelOf, trickProgress, attrBonusOf, MAX_TRICKS, gainsAt, rewardRow, rewardText, nextTrickLevel,
} from '../data/game.js';
import { addLog, logChange } from '../data/history.js';

const notice = (msg, ic = 'list') => h('div', { class: 'notice soft' }, icon(ic, 18), ' ', msg);
const pageTitle = (t, sub, ...extra) => h('div', { class: 'page-title' }, h('div', null, h('h1', null, t), sub ? h('p', { class: 'muted' }, sub) : null), h('div', { class: 'page-actions' }, extra));
const emptyChar = (kind) => ({
  kind, ownerUid: null, playerVisible: false, isTribute: false, faction: '', locked: false,
  name: '', alias: '', age: null, gender: '', district: 0, gamesYear: '', oficio: '', appearance: '', voice: '',
  photo: null, attrs: {}, skills: {}, saves: {}, tricks: [], history: '', relations: {}, familia: null,
  createdAt: Date.now(), updatedAt: Date.now(),
});

// ---------- automatismos del DM ----------
const creating = new Set();
export function dmAutomation() {
  const run = async () => {
    if (!S.ready) return;
    if (S.game && S.game.missing && !creating.has('game')) {
      creating.add('game');
      try { await B.db.set('game/state', { day: 1, updatedAt: Date.now() }); } catch (e) { console.warn(e); }
    }
    for (const c of S.chars) {
      if (c.isTribute && !S.states[c.id] && !creating.has(c.id)) {
        creating.add(c.id);
        try { await B.db.set('states/' + c.id, defaultState(c)); } catch (e) { console.warn(e); creating.delete(c.id); }
      }
    }
  };
  onChange(run); // dura toda la sesión del DM (stopAll lo limpia al salir)
  run();
}

// ---------- Personajes ----------
async function addNpcForm() {
  const name = h('input', { type: 'text', placeholder: 'Nombre' });
  const faction = h('input', { type: 'text', list: 'dl-faction', placeholder: 'Capitolio, Rebelde, Agente de la Paz…' });
  const tribute = h('input', { type: 'checkbox' });
  const visible = h('input', { type: 'checkbox' });
  const district = h('select', null, h('option', { value: '' }, 'Sin distrito'), DISTRITOS.slice(1).map((d) => h('option', { value: d.n }, `Distrito ${d.n} · ${d.name}`)));
  const body = h('div', { class: 'form-stack' },
    field('Nombre', name), field('Bando o tipo', faction, 'Sin límites: escribe lo que quieras.'),
    field('Distrito (opcional)', district),
    h('label', { class: 'check' }, tribute, 'Es tributo (tendrá vida, sed, heridas y mochila; sonará un cañón al caer)'),
    h('label', { class: 'check' }, visible, 'Mostrarlo ya a los jugadores en “La mesa”'));
  const id = await modal({
    title: 'Agregar NPC', body,
    buttons: [{ label: 'Cancelar', value: null }, {
      label: 'Crear', primary: true,
      onClick: async () => {
        if (!name.value.trim()) { toast('Ponle nombre.', { kind: 'error' }); return false; }
        const c = {
          ...emptyChar('npc'), name: name.value.trim(), faction: faction.value.trim() || (tribute.checked ? 'Tributo' : 'NPC'),
          isTribute: tribute.checked, playerVisible: visible.checked, district: Number(district.value) || 0,
        };
        const newId = await B.db.add('characters', c);
        if (c.isTribute) await B.db.set('states/' + newId, defaultState({ ...c, id: newId }));
        return newId;
      },
    }],
  });
  if (id) location.hash = '#/dm/p/' + id + '/hoja';
}

function charCard(c) {
  const d = DISTRITOS[Number(c.district)];
  const st = S.states[c.id];
  const dead = st && st.status === 'muerto';
  return h('a', { class: 'char-card' + (dead ? ' dead' : ''), href: `#/dm/p/${c.id}/hoja`, 'data-district': c.district || null },
    avatar(c, 64),
    h('div', null,
      h('b', null, c.name || 'Sin nombre'),
      h('small', null, [d ? `D${d.n}` : null, c.oficio, c.kind === 'npc' ? c.faction : null].filter(Boolean).join(' · ') || (c.kind === 'pj' ? 'Jugador' : 'NPC')),
      h('div', { class: 'tags' },
        h('span', { class: 'badge ' + (c.kind === 'pj' ? 'gold' : '') }, c.kind === 'pj' ? 'Jugador' : 'NPC'),
        h('span', { class: 'badge' }, `Nivel ${levelOf(c)}`),
        c.isTribute ? h('span', { class: 'badge' }, 'Tributo') : null,
        dead ? h('span', { class: 'badge warn' }, 'Caído') : null,
        c.kind === 'pj' && !familiaSet(c) ? h('span', { class: 'badge warn' }, 'Sin Familia') : null)),
    d ? icon(d.icon, 22) : null);
}
const familiaSet = (c) => !!c.familia;

export function dmCharactersPage() {
  return h('div', null,
    pageTitle('Personajes', 'Jugadores y NPC. Toca uno para abrir su ficha.',
      h('button', { class: 'btn primary', type: 'button', onclick: addNpcForm }, icon('plus', 18), ' Agregar NPC')),
    h('datalist', { id: 'dl-faction' }, FACCIONES.map((f) => h('option', { value: f }))),
    live(() => {
      if (!S.ready) return h('p', { class: 'muted' }, 'Cargando…');
      const pjs = S.chars.filter((c) => c.kind === 'pj');
      const npcs = S.chars.filter((c) => c.kind !== 'pj');
      return h('div', { class: 'stack' },
        h('section', null, h('h2', { class: 'sec-title' }, icon('crown', 20), ` Vencedores (${pjs.length})`),
          pjs.length ? h('div', { class: 'card-grid' }, pjs.map(charCard)) : notice('Cuando tus jugadores creen su personaje aparecerán aquí.', 'users')),
        h('section', null, h('h2', { class: 'sec-title' }, icon('mask', 20), ` NPC (${npcs.length})`),
          npcs.length ? h('div', { class: 'card-grid' }, npcs.map(charCard)) : notice('Aún no hay NPC. Usa “Agregar NPC”.', 'mask')));
    }));
}

// ---------- Ficha completa de un personaje ----------
const TABS = [['hoja', 'Hoja', 'note'], ['historia', 'Historia del jugador', 'book'], ['mio', 'Mío (secretos)', 'lock'], ['sesion', 'Sesión', 'heart']];

async function deleteChar(c) {
  if (!(await confirmBox(`¿Eliminar a ${c.name || 'este personaje'} y todos sus datos (estado, mochila, secretos)? No se puede deshacer.`, { ok: 'Eliminar', danger: true }))) return;
  const ops = [{ del: 'characters/' + c.id }, { del: 'states/' + c.id }, { del: 'secrets/' + c.id }, { del: 'dmsecrets/' + c.id }];
  itemsOf(c.id).forEach((i) => ops.push({ del: 'items/' + i.id }));
  try { await B.db.batch(ops); toast('Personaje eliminado.'); location.hash = '#/dm/personajes'; }
  catch (e) { toast('No se pudo eliminar: ' + e.message, { kind: 'error' }); }
}

export function dmCharacterPage(id, tab = 'hoja') {
  const wrap = h('div');
  const head = live(() => {
    const c = charById(id);
    if (!c) return S.ready ? notice('No se encontró el personaje.', 'x') : h('p', { class: 'muted' }, 'Cargando…');
    return h('div', { class: 'char-head', 'data-district': c.district || null },
      h('a', { class: 'btn small ghost', href: '#/dm/personajes' }, icon('swap', 14), ' Personajes'),
      avatar(c, 56),
      h('div', null, h('h1', null, c.name || 'Sin nombre'), h('small', { class: 'muted' }, c.kind === 'pj' ? 'Jugador' : `NPC · ${c.faction || ''}`)),
      h('button', { class: 'btn small danger', type: 'button', onclick: () => deleteChar(c) }, icon('trash', 14), ' Eliminar'));
  });
  const tabs = h('nav', { class: 'subtabs' }, TABS.map(([k, label, ic]) => h('a', { href: `#/dm/p/${id}/${k}`, class: k === tab ? 'on' : '' }, icon(ic, 16), ' ', label)));
  wrap.append(h('datalist', { id: 'dl-faction' }, FACCIONES.map((f) => h('option', { value: f }))), head, tabs);
  if (tab === 'hoja') wrap.append(stableSheet(() => charById(id), 'dm'));
  else if (tab === 'historia') wrap.append(storyReader(id));
  else if (tab === 'mio') wrap.append(dmSecretForm(id));
  else wrap.append(live(() => { const c = charById(id); return c ? sessionCard(c, { full: true }) : h('span'); }));
  return wrap;
}

function storyReader(id) {
  const box = h('div', null, h('p', { class: 'muted' }, 'Cargando…'));
  B.db.get('secrets/' + id).then((doc) => {
    const c = charById(id);
    if (!c || c.kind !== 'pj') { box.replaceChildren(notice('Los NPC no tienen historia secreta de jugador. Usa la pestaña “Mío” para tus notas.', 'mask')); return; }
    if (!doc) { box.replaceChildren(notice('Este jugador todavía no ha escrito su historia secreta.', 'hourglass')); return; }
    let last = '';
    const parts = [];
    PREGUNTAS.forEach((p, i) => {
      if (p.g !== last) { last = p.g; parts.push(h('h3', null, p.g)); }
      parts.push(h('div', { class: 'qa' }, h('b', null, `${i + 1}. ${p.q}`), h('p', null, (doc.answers && doc.answers[i]) || h('span', { class: 'muted' }, '(sin respuesta)'))));
    });
    parts.push(h('h3', null, 'Detalles finales'));
    parts.push(h('div', { class: 'qa' }, h('b', null, 'Gesto delatador'), h('p', null, doc.gesto || '—')));
    parts.push(h('div', { class: 'qa' }, h('b', null, 'Qué cree que pasará en la sesión 1'), h('p', null, doc.guess || '—')));
    box.replaceChildren(h('section', { class: 'card' }, parts));
  }).catch((e) => box.replaceChildren(notice('No se pudo cargar: ' + e.message, 'x')));
  return box;
}

// ---------- Mis secretos por personaje ----------
function dmSecretForm(id) {
  const src = S.dmsec[id] || {};
  const d = JSON.parse(JSON.stringify(src));
  d.scar = d.scar || {}; d.debt = d.debt || {}; d.anchor = d.anchor || { pressure: 0 }; d.opening = d.opening || {};
  const cat = S.catalog || {};
  const dl = (idn, arr) => h('datalist', { id: idn }, (arr || []).map((x) => h('option', { value: x })));
  const txt = (obj, k, label, { area = false, list = null, hint = null } = {}) => field(label, area
    ? h('textarea', { rows: 3, value: obj[k] ?? '', oninput: (e) => { obj[k] = e.target.value; } })
    : h('input', { type: 'text', value: obj[k] ?? '', list, oninput: (e) => { obj[k] = e.target.value; } }), hint);
  const sel = (obj, k, label, opts) => field(label, h('select', { onchange: (e) => { obj[k] = e.target.value; } },
    h('option', { value: '' }, '—'), opts.map((o) => h('option', { value: o, selected: obj[k] === o }, o))));
  const chk = (obj, k, label) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!obj[k], onchange: (e) => { obj[k] = e.target.checked; } }), label);

  const anchorPips = h('div');
  const drawAnchor = () => anchorPips.replaceChildren(pips(d.anchor.pressure || 0, 3, { onSet: (n) => { d.anchor.pressure = n; drawAnchor(); } }));
  drawAnchor();

  const save = h('button', {
    class: 'btn primary', type: 'button',
    onclick: async () => {
      save.disabled = true;
      try { await B.db.set('dmsecrets/' + id, { ...d, updatedAt: Date.now() }); toast('Secretos guardados.', { icon: 'lock' }); }
      catch (e) { toast('No se pudo guardar: ' + e.message, { kind: 'error' }); }
      save.disabled = false;
    },
  }, icon('check', 18), ' Guardar');

  return h('div', { class: 'stack' },
    dl('dl-det', cat.detonantes), dl('dl-efe', cat.efectos), dl('dl-lado', cat.ladosBuenos),
    notice('Todo lo de esta pestaña es solo tuyo: los jugadores no pueden leerlo.', 'lock'),
    h('section', { class: 'card' }, h('h2', null, icon('pulse', 20), ' Cicatriz oculta'),
      h('div', { class: 'form-grid' },
        txt(d.scar, 'origin', 'Origen (lo que el jugador contó)', { area: true }),
        txt(d.scar, 'trigger', 'Detonante', { list: 'dl-det', hint: 'Lo que la activa. El jugador no lo sabe.' }),
        sel(d.scar, 'intensity', 'Intensidad', ['Leve (CD 10)', 'Media (CD 12)', 'Grave (CD 14)']),
        txt(d.scar, 'effect', 'Efecto', { list: 'dl-efe' }),
        txt(d.scar, 'upside', 'Lado bueno', { list: 'dl-lado' }),
        txt(d.scar, 'overcome', 'Cómo se supera', { area: true }),
        chk(d.scar, 'revealed', 'Ya fue revelada'), chk(d.scar, 'overcame', 'Ya fue superada'),
        txt(d.scar, 'session', 'Sesión en que se reveló'))),
    h('section', { class: 'card' }, h('h2', null, icon('key', 20), ' Deuda con el Capitolio'),
      h('div', { class: 'form-grid' },
        txt(d.debt, 'asked', 'Qué pidió el Capitolio y qué dio el jugador', { area: true }),
        txt(d.debt, 'plan', 'Cómo la voy a usar', { area: true }),
        txt(d.debt, 'trigger', 'Se activa cuando…'),
        sel(d.debt, 'knows', '¿El jugador lo sabe?', ['Sí', 'Parcial', 'No']))),
    h('section', { class: 'card' }, h('h2', null, icon('heart', 20), ' Ancla'),
      h('div', { class: 'form-grid' },
        txt(d.anchor, 'name', 'Nombre y relación'), txt(d.anchor, 'where', 'Dónde está'),
        txt(d.anchor, 'atThree', 'Qué pasa si la presión llega a 3', { area: true }),
        h('div', { class: 'field' }, h('span', { class: 'lbl' }, 'Presión del Capitolio (0-3)'), anchorPips))),
    h('section', { class: 'card' }, h('h2', null, icon('envelope', 20), ' Nota secreta de apertura'),
      h('div', { class: 'form-grid' },
        txt(d.opening, 'offer', 'Oferta (del Capitolio o de La Chispa)', { area: true }), txt(d.opening, 'condition', 'Condición', { area: true }),
        txt(d.opening, 'ifAccept', 'Si acepta'), txt(d.opening, 'ifReject', 'Si rechaza'))),
    h('section', { class: 'card' }, h('h2', null, icon('eye', 20), ' Seguimiento'),
      h('div', { class: 'form-grid' },
        txt(d, 'loyalty', 'Lealtad (NPC, 0-3)'), txt(d, 'notes', 'Notas', { area: true }))),
    h('div', { class: 'savebar' }, h('span', { class: 'muted' }, 'La Atención se ajusta en la pestaña Sesión.'), save));
}

// ---------- Tarjeta de sesión (estado + mochila) ----------
// Qué marcadores se anotan solos en el historial (privado del jugador) cuando el DM los cambia.
const STAT_LOG = { hp: ['heart', 'PG'], hunger: ['apple', 'Hambre'], thirst: ['drop', 'Sed'], fatigue: ['moon', 'Fatiga'], stress: ['pulse', 'Estrés'] };
function logStateChange(id, st, patch) {
  if (!st || !charById(id)) return;
  Object.entries(STAT_LOG).forEach(([k, [ic, nm]]) => {
    if (!(k in patch) || (st[k] || 0) === (patch[k] || 0)) return;
    const text = k === 'hp'
      ? (f, t) => (t < f ? `Perdió ${f - t} PG (${f} → ${t})` : `Recuperó ${t - f} PG (${f} → ${t})`)
      : (f, t) => `${nm} ${t > f ? 'subió' : 'bajó'}: ${f} → ${t}`;
    logChange({ charId: id, key: k, from: st[k] || 0, to: patch[k] || 0, ic, text });
  });
  if ('status' in patch && patch.status !== st.status) {
    if (patch.status === 'muerto') addLog({ charId: id, scope: 'public', ic: 'star', text: 'Murió.' });
    else if (st.status === 'muerto') addLog({ charId: id, scope: 'public', ic: 'heart', text: 'Revivió.' });
    else addLog({ charId: id, scope: 'private', ic: 'moon', text: `Estado: ${(STATUS.find((s) => s.k === patch.status) || {}).n || patch.status}.` });
  }
  if ('wounds' in patch) {
    const before = st.wounds || []; const after = patch.wounds || [];
    after.filter((w) => !before.some((x) => x.id === w.id)).forEach((w) => addLog({ charId: id, scope: 'private', ic: 'pulse', text: `Nueva herida: ${w.name}.` }));
    before.filter((w) => !after.some((x) => x.id === w.id)).forEach((w) => addLog({ charId: id, scope: 'private', ic: 'pulse', text: `Herida curada: ${w.name}.` }));
  }
  if (patch.gloryUsed && !st.gloryUsed) addLog({ charId: id, scope: 'public', ic: 'star', text: 'Usó su Momento de Gloria.' });
}
const setState = async (id, patch, { silent = false } = {}) => {
  const before = S.states[id];
  try { await B.db.update('states/' + id, patch); } catch (e) { toast('No se pudo guardar: ' + e.message, { kind: 'error' }); return; }
  if (!silent) logStateChange(id, before, patch);
};

async function setStatus(c, st, status) {
  const patch = { status, diedDay: status === 'muerto' ? day() : null };
  await setState(c.id, patch);
  if (status === 'muerto' && st.status !== 'muerto') {
    try { await B.db.add('events', { type: 'cannon', ts: Date.now() }); } catch (e) { console.warn(e); }
  }
}

async function approveItem(it) {
  const c = charById(it.charId); const st = S.states[it.charId] || {};
  if (!c) return;
  const carried = weightOf(itemsOf(c.id).filter((i) => i.status === 'approved'));
  const cap = capacityOf(c, st);
  if (carried + (Number(it.weight) || 0) > cap && !(await confirmBox(`${c.name} llevaría ${fmtKg(carried + it.weight)} de ${fmtKg(cap)}. ¿Aprobar de todos modos?`))) return;
  await B.db.update('items/' + it.id, { status: 'approved' });
  addLog({ charId: c.id, scope: 'private', ic: 'backpack', text: `Obtuvo ${it.name}.` });
  toast(`${it.name} aprobado para ${c.name}.`, { icon: 'check' });
}

// Cambios directos sobre el personaje (llegan al instante a la hoja del jugador).
const setChar = async (id, patch) => {
  try { await B.db.update('characters/' + id, patch); }
  catch (e) { toast('No se pudo guardar: ' + e.message, { kind: 'error' }); }
};

function progressBlock(c, st) {
  const lvl = levelOf(c);
  const pr = trickProgress(c);
  const bonus = c.attrBonus || {};
  const extras = c.extraTricks || [];
  const nm = h('input', { type: 'text', placeholder: 'Nombre del truco' });
  const og = h('input', { type: 'text', placeholder: 'De quién viene (opcional)' });
  const ds = h('textarea', { rows: 2, placeholder: 'Qué hace' });
  const grant = () => {
    if (!nm.value.trim()) { toast('Ponle nombre al truco.', { kind: 'error' }); return; }
    const item = { id: Math.random().toString(36).slice(2, 8), name: nm.value.trim(), origin: og.value.trim(), desc: ds.value.trim() };
    setChar(c.id, { extraTricks: [...extras, item] });
    addLog({ charId: c.id, scope: 'private', ic: 'torch', text: `Aprendió un truco especial: ${item.name}${item.origin ? ' (de ' + item.origin + ')' : ''}.` });
    toast(`${item.name} concedido a ${c.name || 'este personaje'}.`, { icon: 'torch' });
    nm.value = ''; og.value = ''; ds.value = '';
  };
  return h('div', { class: 'progress-block' },
    h('h3', null, icon('crown', 16), ' Progreso del personaje'),
    h('div', { class: 'ctl-row' },
      h('span', { class: 'ctl-lbl' }, icon('crown', 16), ' Nivel'),
      stepper(lvl, {
        min: 1, max: 20,
        onChange: (v) => {
          // Si el nivel cambia los PG máximos, la vida actual sube o baja lo mismo.
          const oldMax = hpMaxOf(c); const newMax = hpMaxOf({ ...c, level: v });
          setChar(c.id, { level: v });
          logChange({ charId: c.id, key: 'level', from: lvl, to: v, scope: 'private', ic: 'crown', text: (f, t) => `Nivel ${f} → ${t}.` });
          if (st && oldMax != null && newMax != null && newMax !== oldMax) setState(c.id, { hp: Math.max(0, Math.min(newMax, (st.hp || 0) + (newMax - oldMax))) }, { silent: true });
        },
      })),
    h('small', { class: 'muted reward-line' }, h('b', null, `Nivel ${lvl} dio: `), rewardText(rewardRow(lvl))),
    rewardRow(lvl + 1) ? h('small', { class: 'muted reward-line' }, h('b', null, `Al nivel ${lvl + 1}: `), rewardText(rewardRow(lvl + 1))) : null,
    h('small', { class: 'muted' }, pr.picks
      ? `Trucos: ${pr.count} de ${MAX_TRICKS} · elecciones de nivel: ${pr.picks} (${pr.used} usadas, ${Math.max(0, pr.left)} libres).`
      : `Trucos: ${pr.count} de ${MAX_TRICKS}${nextTrickLevel(lvl) ? ` · al nivel ${nextTrickLevel(lvl)} gana su primera elección (truco nuevo o mejora).` : '.'}`),
    h('h4', null, 'Bono de características (se suma a lo que tiene)'),
    (() => {
      const earned = gainsAt(lvl).attr;
      const spent = ATTRS.reduce((n, a) => n + attrBonusOf(c, a.k), 0);
      const free = earned - spent;
      return h('small', { class: free > 0 ? 'warn-text' : 'muted' }, `Puntos ganados por nivel: ${earned} · repartidos: ${spent} · ${free > 0 ? `te faltan ${free} por repartir.` : free < 0 ? `repartiste ${-free} de más (está bien si fue a propósito).` : 'todo repartido.'}`);
    })(),
    h('div', { class: 'bonus-grid' }, ATTRS.map((a) => h('div', { class: 'bonus-cell' },
      h('b', null, a.k),
      stepper(attrBonusOf(c, a.k), { min: 0, max: 10, onChange: (v) => { setChar(c.id, { attrBonus: { ...bonus, [a.k]: v } }); logChange({ charId: c.id, key: 'bonus-' + a.k, from: attrBonusOf(c, a.k), to: v, scope: 'private', ic: 'fist', text: (f, t) => `Bono de ${a.k}: +${f} → +${t}.` }); } })))),
    h('h4', null, icon('lock', 16), ' Desaprender trucos'),
    h('label', { class: 'check swap-check' },
      h('input', {
        type: 'checkbox', checked: !!c.trickSwap,
        onchange: (e) => { setChar(c.id, { trickSwap: e.target.checked }); addLog({ charId: c.id, scope: 'private', ic: 'lock', text: e.target.checked ? 'El DM permitió que cambie sus trucos.' : 'Ya no puede cambiar sus trucos.' }); },
      }),
      ' Permitir que quite o cambie trucos ya aprendidos'),
    h('small', { class: 'muted' }, 'Normalmente lo aprendido no se puede desaprender. Márcalo solo cuando haya una razón en la historia y desmárcalo al terminar.'),
    h('h4', null, icon('torch', 16), ' Trucos especiales'),
    extras.length ? h('ul', { class: 'items' }, extras.map((x) => h('li', { class: 'item' },
      h('div', { class: 'item-main' }, h('b', null, x.name), x.origin ? h('small', null, `De: ${x.origin}`) : null, x.desc ? h('small', null, x.desc) : null),
      h('button', { class: 'icon-btn', type: 'button', title: 'Quitar', onclick: () => { setChar(c.id, { extraTricks: extras.filter((y) => y.id !== x.id) }); addLog({ charId: c.id, scope: 'private', ic: 'torch', text: `Perdió el truco especial: ${x.name}.` }); } }, icon('trash', 14)))))
      : h('p', { class: 'muted small' }, 'Ninguno todavía.'),
    h('div', { class: 'extra-form' }, nm, og, ds,
      h('button', { type: 'button', class: 'btn small', onclick: grant }, icon('plus', 14), ' Conceder truco especial')));
}

// Anotación rápida en el historial desde la tarjeta del personaje.
function quickNote(c) {
  const input = h('input', { type: 'text', placeholder: 'Anotar algo importante (habló con un NPC, entrenó…)' });
  const scope = h('select', { title: 'Quién lo verá' },
    h('option', { value: 'public' }, 'Público'), h('option', { value: 'private' }, c.ownerUid ? 'Solo el dueño' : 'Solo yo'));
  const add = async () => {
    const text = input.value.trim();
    if (!text) return;
    await addLog({ charId: c.id, scope: scope.value, kind: 'manual', ic: 'note', text });
    input.value = '';
    toast('Anotado en el historial.', { icon: 'note' });
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
  return h('div', { class: 'quick-note' },
    h('h3', null, icon('note', 16), ' Historial'),
    h('div', { class: 'quick-row' }, input, scope, h('button', { class: 'btn small', type: 'button', onclick: add }, icon('plus', 14), ' Anotar')),
    h('a', { class: 'link-small', href: '#/dm/historial/' + c.id }, 'Ver y editar su historial →'));
}

function sessionCard(c, { full = false } = {}) {
  const st = S.states[c.id];
  if (!st) {
    return h('section', { class: 'card' }, h('p', { class: 'muted' }, c.isTribute ? 'Creando el estado de este tributo…' : 'Este personaje no es tributo, por eso no tiene vida, sed, heridas ni mochila.'),
      c.isTribute ? null : h('p', { class: 'muted' }, 'Puedes marcarlo como tributo en su Hoja → Controles del DM.'));
  }
  const max = hpMaxOf(c);
  const dead = st.status === 'muerto';
  const sec = S.dmsec[c.id] || {};
  const items = itemsOf(c.id);
  const wSel = h('select', null, h('option', { value: '' }, 'Añadir herida…'), HERIDAS.map((x, i) => h('option', { value: i }, `${x.name} — ${x.effect}`)));
  const wCustom = h('input', { type: 'text', placeholder: 'Otra herida (nombre)' });
  const row = (label, ic, ctl) => h('div', { class: 'ctl-row' }, h('span', { class: 'ctl-lbl' }, icon(ic, 16), ' ', label), ctl);

  const rest = (frac) => {
    const gain = Math.ceil((max || 0) * frac);
    addLog({ charId: c.id, scope: 'public', ic: frac < 0.5 ? 'sun' : 'moon', text: frac < 0.5 ? 'Tomó un descanso corto: recargó sus trucos.' : 'Tomó un descanso largo: recargó sus trucos.' });
    return setState(c.id, { hp: Math.min(max || 9999, (st.hp || 0) + gain), tricksUsed: {} }, { silent: true });
  };

  return h('section', { class: 'card sess-card' + (dead ? ' dead' : ''), 'data-district': c.district || null },
    h('div', { class: 'sess-head' },
      avatar(c, 48),
      h('div', null, h('a', { href: `#/dm/p/${c.id}/hoja` }, h('b', null, c.name || 'Sin nombre')), h('small', null, c.kind === 'pj' ? 'Jugador' : c.faction)),
      h('select', { class: 'status-sel ' + st.status, onchange: (e) => setStatus(c, st, e.target.value) },
        STATUS.map((s) => h('option', { value: s.k, selected: st.status === s.k }, s.n)))),
    h('div', { class: 'ctl-grid' },
      row('PG', 'heart', h('span', { class: 'hp-ctl' },
        h('button', { class: 'btn tiny', type: 'button', onclick: () => setState(c.id, { hp: Math.max(0, (st.hp || 0) - 5) }) }, '−5'),
        stepper(st.hp, { min: 0, max: max || 999, onChange: (v) => setState(c.id, { hp: v }) }),
        h('button', { class: 'btn tiny', type: 'button', onclick: () => setState(c.id, { hp: Math.min(max || 999, (st.hp || 0) + 5) }) }, '+5'),
        max != null ? h('small', { class: 'muted' }, `/ ${max}`) : h('small', { class: 'warn-text' }, 'Asigna Familia'))),
      row('Hambre', 'apple', stepper(st.hunger, { max: 3, onChange: (v) => setState(c.id, { hunger: v }) })),
      row('Sed', 'drop', stepper(st.thirst, { max: 3, onChange: (v) => setState(c.id, { thirst: v }) })),
      row('Fatiga', 'moon', stepper(st.fatigue, { max: 3, onChange: (v) => setState(c.id, { fatigue: v }) })),
      row('Estrés', 'pulse', stepper(st.stress, { max: 5, onChange: (v) => setState(c.id, { stress: v }) })),
      c.kind === 'pj' ? row('Atención', 'eye', stepper(sec.attention || 0, { max: 10, onChange: (v) => B.db.set('dmsecrets/' + c.id, { attention: v }, true) })) : null),
    h('div', { class: 'rest-row' },
      h('button', { class: 'btn small', type: 'button', onclick: () => rest(0.25) }, icon('sun', 14), ' Descanso corto (+¼ PG, recarga trucos)'),
      h('button', { class: 'btn small', type: 'button', onclick: () => rest(0.5) }, icon('moon', 14), ' Descanso largo (+½ PG, recarga trucos)'),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!st.gloryUsed, onchange: (e) => setState(c.id, { gloryUsed: e.target.checked }) }), 'Momento de Gloria usado')),
    progressBlock(c, st),
    h('h3', null, icon('pulse', 16), ' Heridas graves'),
    woundsList(st, { onRemove: (wid) => setState(c.id, { wounds: (st.wounds || []).filter((w) => w.id !== wid) }) }),
    h('div', { class: 'add-wound' }, wSel, wCustom,
      h('button', {
        class: 'btn small', type: 'button',
        onclick: () => {
          let w = null;
          if (wSel.value !== '') w = { ...HERIDAS[Number(wSel.value)] };
          else if (wCustom.value.trim()) w = { name: wCustom.value.trim(), effect: '' };
          if (!w) return;
          setState(c.id, { wounds: [...(st.wounds || []), { id: Math.random().toString(36).slice(2, 8), ...w }] });
        },
      }, icon('plus', 14), ' Añadir')),
    full ? h('div', null, h('h3', null, 'Lo que ve el jugador'), vitals(c, st)) : null,
    quickNote(c),
    h('h3', null, icon('backpack', 16), ' Mochila'),
    backpackSummary(c, st),
    items.length ? h('ul', { class: 'items' }, items.map((it) => itemRow(it, {
      actions: it.status === 'pending'
        ? [h('button', { class: 'btn small primary', type: 'button', onclick: () => approveItem(it) }, 'Aprobar'),
          h('button', { class: 'btn small ghost', type: 'button', onclick: () => B.db.del('items/' + it.id) }, 'Rechazar')]
        : [it.kind === 'multi' ? stepper(it.uses, { min: 1, max: it.usesMax, onChange: (v) => B.db.update('items/' + it.id, { uses: v }) }) : null,
          h('button', { class: 'icon-btn', type: 'button', title: 'Quitar', onclick: () => { B.db.del('items/' + it.id); addLog({ charId: c.id, scope: 'private', ic: 'backpack', text: `Perdió: ${it.name}.` }); } }, icon('trash', 14))],
    }))) : h('p', { class: 'muted' }, 'Mochila vacía.'),
    h('div', { class: 'cap-edit' },
      h('button', { class: 'btn small', type: 'button', onclick: () => itemForm({ char: c, state: st, asDM: true }) }, icon('gift', 14), ' Dar objeto'),
      h('label', { class: 'inline' }, 'Límite de carga (kg) ',
        h('input', {
          type: 'number', class: 'num', min: 1, placeholder: String(capacityOf(c, { capacityOverride: null })), value: st.capacityOverride ?? '',
          onchange: (e) => setState(c.id, { capacityOverride: e.target.value === '' ? null : Number(e.target.value) }),
        }))));
}

// ---------- Sesión ----------
async function finishDay() {
  const d = day();
  const tributes = S.chars.filter((c) => S.states[c.id]);
  const fallen = tributes.filter((c) => S.states[c.id].status === 'muerto' && S.states[c.id].diedDay === d);
  const marks = { hunger: false, thirst: false, fatigue: false };
  const body = h('div', { class: 'form-stack' },
    h('p', null, fallen.length ? `Aparecerán en el cielo, con su música: ${fallen.map((c) => c.name).join(', ')}.` : 'Nadie cayó hoy: solo se mostrará “Y a la mañana siguiente…”, sin desfile de caídos.'),
    h('p', { class: 'muted' }, 'Opcional: sube estos marcadores +1 a todos los tributos vivos.'),
    h('div', { class: 'seg' }, [['hunger', 'Hambre'], ['thirst', 'Sed'], ['fatigue', 'Fatiga']].map(([k, l]) =>
      h('label', { class: 'check' }, h('input', { type: 'checkbox', onchange: (e) => { marks[k] = e.target.checked; } }), l))));
  const ok = await modal({
    title: `Finalizar el día ${d}`, body,
    buttons: [{ label: 'Cancelar', value: false }, { label: 'Finalizar día', value: true, primary: true }],
  });
  if (!ok) return;
  try {
    for (const c of tributes) {
      const st = S.states[c.id];
      if (st.status === 'muerto') continue;
      const patch = {};
      Object.keys(marks).forEach((k) => { if (marks[k]) patch[k] = Math.min(3, (st[k] || 0) + 1); });
      if (Object.keys(patch).length) await B.db.update('states/' + c.id, patch);
    }
    await B.db.set('game/state', { day: d + 1, night: false, updatedAt: Date.now() });
    await B.db.add('events', {
      type: 'dayEnd', ts: Date.now(), day: d,
      fallen: fallen.map((c) => ({ name: c.name, alias: c.alias || '', district: c.district || 0, photo: c.photo || null })),
    });
  } catch (e) { toast('No se pudo finalizar el día: ' + e.message, { kind: 'error' }); }
}

// ---------- acción nocturna ----------
async function startNight() {
  const ok = await confirmBox('Los jugadores verán una pantalla negra con la frase “Algo pasa…” y música tensa, como si fuera a cambiar de día pero sin cambiarlo.\n\nMientras tanto puedes meter la acción de la noche. Cuando termines pulsa “Amanecer”: ahí sí cambia el día y, si cayó alguien, verán a los caídos.', { ok: 'Empezar la noche', title: 'Acción nocturna' });
  if (!ok) return;
  try { await B.db.set('game/state', { day: day(), night: true, updatedAt: Date.now() }); }
  catch (e) { toast('No se pudo empezar la noche: ' + e.message, { kind: 'error' }); }
}
async function cancelNight() {
  try { await B.db.set('game/state', { day: day(), night: false, updatedAt: Date.now() }); }
  catch (e) { toast('No se pudo cancelar: ' + e.message, { kind: 'error' }); }
}

export function dmSessionPage() {
  return h('div', null,
    live(() => pageTitle(`Sesión · Día ${day()}`, 'Estado de todos los tributos. Los cambios llegan al instante a cada jugador.',
      h('button', { class: 'btn', type: 'button', onclick: startNight, disabled: !!S.game.night }, icon('moon', 18), ' Acción nocturna'),
      h('button', { class: 'btn primary', type: 'button', onclick: finishDay }, icon('hourglass', 18), S.game.night ? ' Amanecer (finalizar día)' : ' Finalizar día'))),
    live(() => S.game.night ? h('div', { class: 'night-banner' }, icon('moon', 28),
      h('div', null, h('b', null, 'Es de noche.'), h('p', { class: 'muted' }, 'Los jugadores ven “Algo pasa…” con música tensa. Mete la acción y, cuando acabes, pulsa Amanecer.')),
      h('button', { class: 'btn', type: 'button', onclick: cancelNight }, 'Cancelar noche')) : h('div')),
    live(() => {
      if (!S.ready) return h('p', { class: 'muted' }, 'Cargando…');
      const pending = S.items.filter((i) => i.status === 'pending');
      const tributes = S.chars.filter((c) => c.isTribute);
      const out = [];
      if (pending.length) {
        out.push(h('section', { class: 'card pending-box' }, h('h2', null, icon('hourglass', 20), ` Objetos por aprobar (${pending.length})`),
          h('ul', { class: 'items' }, pending.map((it) => {
            const c = charById(it.charId);
            return h('li', { class: 'item pending' }, h('div', { class: 'item-main' }, h('b', null, `${c ? c.name : '?'} recogió: ${it.name}`),
              h('small', null, `${it.kind === 'multi' ? it.usesMax + ' usos' : 'un uso'} · ${fmtKg(it.weight || 0)}`)),
              h('div', { class: 'item-actions' },
                h('button', { class: 'btn small primary', type: 'button', onclick: () => approveItem(it) }, 'Aprobar'),
                h('button', { class: 'btn small ghost', type: 'button', onclick: () => B.db.del('items/' + it.id) }, 'Rechazar')));
          }))));
      }
      if (!tributes.length) out.push(notice('Aún no hay tributos. Los jugadores lo son automáticamente; los NPC se marcan como tributo al crearlos.', 'users'));
      else {
        const alive = tributes.filter((c) => (S.states[c.id] || {}).status !== 'muerto');
        const fallen = tributes.filter((c) => (S.states[c.id] || {}).status === 'muerto');
        out.push(h('div', { class: 'sess-grid' }, alive.map((c) => sessionCard(c))));
        if (fallen.length) out.push(h('h2', { class: 'sec-title' }, icon('star', 20), ` Caídos (${fallen.length})`), h('div', { class: 'sess-grid' }, fallen.map((c) => sessionCard(c))));
      }
      return h('div', { class: 'stack' }, out);
    }));
}
