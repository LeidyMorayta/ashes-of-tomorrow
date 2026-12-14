// Pantallas del jugador.
import { h, icon, toast, confirmBox, richText, avatar } from '../ui/dom.js';
import { live } from '../ui/live.js';
import { B } from '../store/backend.js';
import { S, myChar, charById, onChange, addCleanup, emit } from '../state.js';
import { sheetView } from './sheet.js';
import { addLog } from '../data/history.js';
import { playerHistoryCard } from './history.js';
import { playerCombatCard } from './combat.js';
import { itemForm, itemRow, backpackSummary, vitals, woundsList, baseAC } from './shared.js';
import { PREGUNTAS, TRUCOS, TRUCO_MEJORA, DISTRITOS, isUp, baseTrick, getRewardTable } from '../data/game.js';

const notice = (msg, ic = 'list') => h('div', { class: 'notice soft' }, icon(ic, 18), ' ', msg);
const pageTitle = (t, sub) => h('div', { class: 'page-title' }, h('h1', null, t), sub ? h('p', { class: 'muted' }, sub) : null);

// ---------- Mi personaje ----------
function createCard() {
  return h('section', { class: 'card center' },
    icon('laurel', 48), h('h2', null, 'Aún no tienes personaje'),
    h('p', { class: 'muted' }, 'Crea tu hoja de vencedor. Podrás guardarla a medias y seguir después.'),
    h('button', {
      class: 'btn primary', type: 'button',
      onclick: async () => {
        await B.db.add('characters', {
          kind: 'pj', ownerUid: S.user.uid, playerVisible: true, isTribute: true, faction: 'Tributo', locked: false,
          name: S.profile.name || '', alias: '', age: null, gender: '', district: 0, gamesYear: '', oficio: '',
          appearance: '', voice: '', photo: null, attrs: {}, skills: {}, tricks: [], history: '', relations: {},
          createdAt: Date.now(), updatedAt: Date.now(),
        });
      },
    }, icon('plus', 18), ' Crear mi personaje'));
}

// Monta una hoja que no se pisa mientras la estás editando.
export function stableSheet(getChar, mode) {
  const box = h('div');
  let el = null; let version = null; let none = false; let warned = false;
  const draw = () => {
    if (!S.ready) { box.replaceChildren(h('p', { class: 'muted' }, 'Cargando…')); return; }
    const c = getChar();
    if (!c) {
      if (!none) { box.replaceChildren(mode === 'player' ? createCard() : notice('No se encontró el personaje.')); none = true; el = null; version = null; }
      return;
    }
    none = false;
    const { photo, ...rest } = c;
    const ver = JSON.stringify(rest) + (photo ? photo.length : 0) + JSON.stringify(getRewardTable());
    if (el && el.isDirty && el.isDirty()) {
      if (ver !== version && !warned) { warned = true; toast('Tu DM cambió algo en tu hoja. Guarda lo tuyo y se actualizará.', { icon: 'crown', ms: 6000 }); }
      return;
    }
    warned = false;
    if (ver !== version) { version = ver; el = sheetView(c, mode); box.replaceChildren(el); }
  };
  draw();
  addCleanup(onChange(draw));
  return box;
}

export function mySheetPage() {
  return h('div', null, pageTitle('Mi personaje', 'Lo que no cambia durante la partida.'), stableSheet(myChar, 'player'));
}

// ---------- Historia secreta ----------
export function storyPage() {
  const wrap = h('div', null, pageTitle('Historia secreta', 'Solo tú y el DM pueden leer esto. Cuenta lo que de verdad pasó.'));
  const body = h('div');
  wrap.append(body);
  const c = myChar();
  if (!c) { body.append(notice('Primero crea tu personaje en la pestaña “Mi personaje”.')); return wrap; }
  body.append(h('p', { class: 'muted' }, 'Cargando…'));
  B.db.get('secrets/' + c.id).then((doc) => {
    const answers = (doc && doc.answers) || [];
    const data = { answers: PREGUNTAS.map((_, i) => answers[i] || ''), gesto: (doc && doc.gesto) || '', guess: (doc && doc.guess) || '' };
    let lastGroup = '';
    const fields = [];
    PREGUNTAS.forEach((p, i) => {
      if (p.g !== lastGroup) { lastGroup = p.g; fields.push(h('h3', null, p.g)); }
      fields.push(h('label', { class: 'field' }, h('span', { class: 'lbl' }, `${i + 1}. ${p.q}`),
        h('textarea', { rows: 3, value: data.answers[i], oninput: (e) => { data.answers[i] = e.target.value; } })));
    });
    fields.push(h('h3', null, 'Detalles finales'));
    fields.push(h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Gesto delatador: ¿qué haces cuando mientes o te asustas?'),
      h('textarea', { rows: 2, value: data.gesto, oninput: (e) => { data.gesto = e.target.value; } }), h('small', { class: 'hint' }, 'Solo lo sabrán los demás si leen bien tus intenciones durante la partida.')));
    fields.push(h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'En secreto: ¿qué crees que pasará en la primera sesión?'),
      h('textarea', { rows: 2, value: data.guess, oninput: (e) => { data.guess = e.target.value; } })));
    const btn = h('button', {
      class: 'btn primary', type: 'button',
      onclick: async () => {
        btn.disabled = true;
        try {
          await B.db.set('secrets/' + c.id, { ownerUid: S.user.uid, answers: data.answers, gesto: data.gesto, guess: data.guess, updatedAt: Date.now() });
          toast('Historia secreta guardada.', { icon: 'lock' });
        } catch (e) { toast('No se pudo guardar: ' + e.message, { kind: 'error' }); }
        btn.disabled = false;
      },
    }, icon('lock', 18), ' Guardar historia secreta');
    body.replaceChildren(h('section', { class: 'card' }, fields), h('div', { class: 'savebar' }, h('span', { class: 'muted' }, 'Nadie más la ve.'), btn));
  }).catch((e) => body.replaceChildren(notice('No se pudo cargar: ' + e.message, 'x')));
  return wrap;
}

// ---------- Sesión ----------
export function sessionPage() {
  return h('div', null, pageTitle('Sesión', 'Cómo está tu personaje ahora. Solo el DM cambia estos números.'),
    playerCombatCard(),
    live(() => {
      const c = myChar();
      if (!S.ready) return h('p', { class: 'muted' }, 'Cargando…');
      if (!c) return notice('Primero crea tu personaje.');
      const st = S.states[c.id];
      if (!st) return notice('El DM todavía no ha iniciado tu estado de partida. En cuanto lo haga aparecerá aquí.', 'hourglass');
      const dead = st.status === 'muerto';
      const out = [];
      if (dead) out.push(h('div', { class: 'banner fallen' }, icon('star', 22), h('div', null, h('b', null, 'Tu cañón sonó.'), h('span', null, ' Ahora eres una Voz de Distrito: sigues en la mesa, pero desde fuera de la arena.'))));
      else if (st.status === 'inconsciente') out.push(h('div', { class: 'banner warn' }, icon('moon', 22), h('div', null, h('b', null, 'Estás inconsciente.'))));
      out.push(h('section', { class: 'card' }, h('h2', null, icon('heart', 20), ' Estado'), vitals(c, st)));
      out.push(h('section', { class: 'card' }, h('h2', null, icon('shield', 20), ' Defensa'),
        h('p', null, h('b', null, 'Traje de arena: '), `CA ${baseAC(c)}`, h('span', { class: 'muted' }, '  (11 + DES, máx. +3). Igual para todos hasta que encuentres algo mejor.')),
        h('p', { class: 'muted' }, 'Si encuentras una protección, anótala en tu mochila y pregúntale al DM qué CA te da.')));
      out.push(h('section', { class: 'card' }, h('h2', null, icon('pulse', 20), ' Heridas graves'), woundsList(st)));
      const used = st.tricksUsed || {};
      const useBox = (key, name) => h('input', {
        type: 'checkbox', checked: !!used[key],
        onchange: async (e) => {
          const on = e.target.checked;
          try { await B.db.update('states/' + c.id, { tricksUsed: { ...used, [key]: on } }); }
          catch (err) { toast('No se pudo guardar: ' + err.message, { kind: 'error' }); return; }
          if (on) addLog({ charId: c.id, scope: 'public', ic: 'flame', text: `Usó el truco ${name}.`, by: 'player' });
        },
      });
      const trickRow = (key, name, desc, extra, up) => h('label', { class: 'trick' + (used[key] ? ' used' : '') + (up ? ' up' : '') }, useBox(key, name),
        h('div', null, h('b', null, name, up ? h('span', { class: 'up-mark' }, ' ★') : null), h('small', null, desc), extra,
          h('em', null, used[key] ? 'Usado: se recarga con un descanso corto.' : 'Disponible')));
      out.push(h('section', { class: 'card' }, h('h2', null, icon('flame', 20), ' Trucos de Arena'),
        (c.tricks || []).length ? h('div', { class: 'trick-grid' }, c.tricks.map((t) => {
          const name = baseTrick(t); const up = isUp(t);
          return trickRow(t, name, TRUCOS[name] || '', up ? h('small', { class: 'up-text' }, `★ ${TRUCO_MEJORA[name] || ''}`) : null, up);
        })) : h('p', { class: 'muted' }, 'Aún no elegiste trucos en tu hoja.')));
      if ((c.extraTricks || []).length) {
        out.push(h('section', { class: 'card' }, h('h2', null, icon('torch', 20), ' Trucos especiales'),
          h('div', { class: 'trick-grid' }, c.extraTricks.map((x) => trickRow('x:' + x.id, x.name, x.desc || '', x.origin ? h('small', { class: 'up-text' }, x.origin) : null)))));
      }
      const bag = S.items.filter((i) => i.charId === c.id);
      const approved = bag.filter((i) => i.status === 'approved');
      const waiting = bag.length - approved.length;
      out.push(h('section', { class: 'card' }, h('h2', null, icon('backpack', 20), ' Mochila'),
        backpackSummary(c, st),
        approved.length ? h('ul', { class: 'items' }, approved.map((it) => itemRow(it, {
          actions: [h('button', { class: 'btn small', type: 'button', onclick: () => useItem(it) }, 'Usar')],
        }))) : h('p', { class: 'muted' }, 'Tu mochila está vacía.'),
        waiting ? h('p', { class: 'muted small' }, `${waiting} objeto${waiting === 1 ? '' : 's'} esperando la aprobación del DM.`) : null,
        h('a', { class: 'link-small', href: '#/mochila' }, 'Abrir la mochila para agregar o soltar objetos →')));
      out.push(h('section', { class: 'card' }, h('h2', null, icon('star', 20), ' Momento de Gloria'),
        h('p', null, 'Una vez por sesión puedes convertir una tirada fallida en éxito. Pídeselo al DM en el momento justo.'),
        h('p', null, h('span', { class: 'badge ' + (st.gloryUsed ? 'warn' : 'ok') }, st.gloryUsed ? 'Ya usado esta sesión' : 'Disponible'))));
      return h('div', { class: 'stack' }, out);
    }),
    playerHistoryCard());
}

// ---------- Mochila ----------
export async function useItem(it) {
  try {
    if (it.kind === 'multi' && it.uses > 1) {
      await B.db.update('items/' + it.id, { uses: it.uses - 1 });
      toast(`Usaste ${it.name}. Quedan ${it.uses - 1}.`, { icon: 'backpack' });
      addLog({ charId: it.charId, scope: 'public', ic: 'backpack', text: `Usó ${it.name} (quedan ${it.uses - 1}).`, by: 'player' });
    } else {
      await B.db.del('items/' + it.id);
      toast(`${it.name} se agotó y desapareció de tu mochila.`, { icon: 'backpack' });
      addLog({ charId: it.charId, scope: 'public', ic: 'backpack', text: `Usó ${it.name} (se agotó).`, by: 'player' });
    }
  } catch (e) { toast('No se pudo usar: ' + e.message, { kind: 'error' }); }
}

export function backpackPage() {
  return h('div', null, pageTitle('Mochila', 'Lo que cargas. Los objetos nuevos los aprueba el DM.'),
    live(() => {
      const c = myChar();
      if (!S.ready) return h('p', { class: 'muted' }, 'Cargando…');
      if (!c) return notice('Primero crea tu personaje.');
      const st = S.states[c.id] || {};
      const items = S.items.filter((i) => i.charId === c.id);
      const approved = items.filter((i) => i.status === 'approved');
      const pending = items.filter((i) => i.status !== 'approved');
      return h('div', { class: 'stack' },
        h('section', { class: 'card' }, backpackSummary(c, st),
          h('button', { class: 'btn primary', type: 'button', onclick: () => itemForm({ char: c, state: st, asDM: false }) }, icon('plus', 18), ' Agregar objeto')),
        h('section', { class: 'card' }, h('h2', null, icon('backpack', 20), ' Objetos'),
          approved.length ? h('ul', { class: 'items' }, approved.map((it) => itemRow(it, {
            actions: [
              h('button', { class: 'btn small', type: 'button', onclick: () => useItem(it) }, 'Usar'),
              h('button', { class: 'btn small ghost', type: 'button', onclick: async () => { if (await confirmBox(`¿Soltar ${it.name}? Se quedará en la arena.`, { ok: 'Soltar' })) { B.db.del('items/' + it.id); addLog({ charId: it.charId, scope: 'private', ic: 'backpack', text: `Soltó ${it.name}.`, by: 'player' }); } } }, 'Soltar'),
            ],
          }))) : h('p', { class: 'muted' }, 'Tu mochila está vacía.')),
        pending.length ? h('section', { class: 'card' }, h('h2', null, icon('hourglass', 20), ' Esperando al DM'),
          h('ul', { class: 'items' }, pending.map((it) => itemRow(it, {
            actions: [h('button', { class: 'btn small ghost', type: 'button', onclick: () => B.db.del('items/' + it.id) }, 'Cancelar')],
          })))) : null);
    }));
}

// ---------- Reglas del mundo ----------
export function rulesPage() {
  return h('div', null, pageTitle('Reglas del mundo', 'Lo que el DM ha decidido compartir contigo.'),
    live(() => {
      const list = S.rules.filter((r) => r.public).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || String(a.title).localeCompare(String(b.title)));
      if (!list.length) return notice('El DM todavía no ha publicado reglas.', 'scroll');
      return h('div', { class: 'stack' }, list.map((r) => h('details', { class: 'card rule', open: false },
        h('summary', null, icon('scroll', 18), h('b', null, r.title)), richText(r.body))));
    }));
}

// ---------- Notas secretas ----------
export function notesPage() {
  const open = new Set();
  return h('div', null, pageTitle('Notas secretas', 'Mensajes que solo tú recibes. Léelos a solas.'),
    live(() => {
      const list = S.notes.slice().sort((a, b) => b.ts - a.ts);
      if (!list.length) return notice('No tienes notas por ahora.', 'envelope');
      return h('div', { class: 'stack' }, list.map((n) => {
        const isOpen = open.has(n.id);
        return h('section', { class: 'card note' + (n.readAt ? '' : ' unread') },
          h('div', { class: 'note-head' }, icon('envelope', 20), h('b', null, n.fromLabel || 'Nota secreta'), h('small', null, `Día ${n.day || '?'}`),
            n.readAt ? null : h('span', { class: 'badge warn' }, 'Nueva')),
          isOpen ? richText(n.text) : h('p', { class: 'muted' }, 'Toca para leerla. Asegúrate de que nadie mire tu pantalla.'),
          h('button', {
            class: 'btn small', type: 'button',
            onclick: async () => {
              if (isOpen) open.delete(n.id); else open.add(n.id);
              if (!n.readAt) { try { await B.db.update('secretnotes/' + n.id, { readAt: Date.now() }); } catch (e) { /* nada */ } }
              emit();
            },
          }, isOpen ? 'Ocultar' : 'Abrir nota'));
      }));
    }));
}

// ---------- La mesa (otros personajes visibles) ----------
export function tablePage() {
  return h('div', null, pageTitle('La mesa', 'Los demás vencedores y quienes el DM ha presentado.'),
    live(() => {
      const list = S.chars.filter((c) => c.playerVisible);
      if (!list.length) return notice('Todavía no hay nadie en la mesa.', 'users');
      return h('div', { class: 'card-grid' }, list.map((c) => {
        const d = DISTRITOS[Number(c.district)];
        return h('a', { class: 'char-card', href: '#/mesa/' + c.id, 'data-district': c.district || null },
          avatar(c, 64),
          h('div', null, h('b', null, c.name || 'Sin nombre'), h('small', null, [d ? `Distrito ${d.n}` : null, c.oficio].filter(Boolean).join(' · ') || (c.faction || ''))),
          d ? icon(d.icon, 22) : null);
      }));
    }));
}

export function tableSheetPage(id) {
  return h('div', null, h('a', { class: 'btn small ghost', href: '#/mesa' }, icon('swap', 14), ' Volver a la mesa'),
    stableSheet(() => charById(id), 'view'));
}
