// Chat privado entre el DM y cada jugador (para hablar en privado con un NPC, confabular, etc.).
import { h, icon, toast, confirmBox } from '../ui/dom.js';
import { live } from '../ui/live.js';
import { B } from '../store/backend.js';
import { S, day, isDM } from '../state.js';

const pageTitle = (t, sub) => h('div', { class: 'page-title' }, h('div', null, h('h1', null, t), sub ? h('p', { class: 'muted' }, sub) : null));

const mine = (m) => (isDM() ? m.from === 'dm' : m.from === 'player');
const msgsOf = (uid) => S.chat.filter((m) => m.ownerUid === uid).sort((a, b) => (a.ts || 0) - (b.ts || 0));
export const unreadCount = () => S.chat.filter((m) => !m.readAt && !mine(m)).length;
const unreadOf = (uid) => S.chat.filter((m) => m.ownerUid === uid && !m.readAt && !mine(m)).length;

// Nombre de la persona detrás de una cuenta de jugador.
export function whoIs(uid) {
  const c = S.chars.find((x) => x.ownerUid === uid && x.kind === 'pj');
  const u = S.users.find((x) => x.id === uid);
  return { name: c && c.name ? c.name : (u && u.name) || 'Jugador', real: u ? u.name : '' };
}

const fmtTime = (m) => {
  if (!m.ts) return '';
  const d = new Date(m.ts);
  return `Día ${m.day || '?'} · ${d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}`;
};

const QUICK = [
  ['Hablar en privado con un NPC', 'Quiero hablar en privado con el NPC: '],
  ['Confabular', 'Quiero confabular en secreto con: '],
  ['Hacer algo en secreto', 'Quiero hacer algo sin que los demás lo sepan: '],
];

// Una conversación (la usan el jugador y el DM).
function thread(uid, { quick = false } = {}) {
  const input = h('textarea', { rows: 2, placeholder: 'Escribe un mensaje… (Enter envía, Shift+Enter hace un salto de línea)' });
  const send = async () => {
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    try {
      await B.db.add('chat', { ownerUid: uid, from: isDM() ? 'dm' : 'player', text, ts: Date.now(), day: day(), readAt: null });
    } catch (e) {
      input.value = text;
      toast('No se pudo enviar. ¿Publicaste las reglas nuevas de Firebase? ' + (e.message || ''), { kind: 'error', ms: 7000 });
    }
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });

  let stick = true; let lastTop = 0;
  const marking = new Set();
  const list = live(() => {
    const ms = msgsOf(uid);
    const unread = ms.filter((m) => !m.readAt && !mine(m) && !marking.has(m.id));
    if (unread.length && document.visibilityState === 'visible') {
      unread.forEach((m) => marking.add(m.id));
      setTimeout(() => unread.forEach((m) => B.db.update('chat/' + m.id, { readAt: Date.now() }).catch(() => marking.delete(m.id))), 500);
    }
    const box = h('div', { class: 'chat-msgs' },
      ms.length ? ms.map((m) => h('div', { class: 'bubble-row ' + (mine(m) ? 'me' : 'them') },
        h('div', { class: 'bubble' },
          h('div', { class: 'bubble-text' }, m.text),
          h('small', { class: 'bubble-meta' }, fmtTime(m), mine(m) ? (m.readAt ? ' · Leído' : ' · Enviado') : '',
            isDM() ? h('button', { class: 'bubble-del', type: 'button', title: 'Borrar mensaje', onclick: async () => { if (await confirmBox('Se borra este mensaje para los dos.', { ok: 'Borrar', danger: true, title: 'Borrar mensaje' })) B.db.del('chat/' + m.id); } }, icon('trash', 12)) : null))))
        : h('p', { class: 'muted chat-empty' }, isDM() ? 'Todavía no hay mensajes con esta persona.' : 'Aquí puedes escribirle al DM en privado. Nadie más ve esta conversación.'));
    box.addEventListener('scroll', () => { stick = box.scrollTop + box.clientHeight >= box.scrollHeight - 30; lastTop = box.scrollTop; });
    setTimeout(() => { box.scrollTop = stick ? box.scrollHeight : lastTop; }, 0);
    return box;
  }, 'chat-live');

  return h('div', { class: 'chat-thread' },
    list,
    quick ? h('div', { class: 'chips chat-quick' }, QUICK.map(([label, tpl]) => h('button', { type: 'button', class: 'tab-chip', onclick: () => { input.value = tpl; input.focus(); input.setSelectionRange(tpl.length, tpl.length); } }, label))) : null,
    h('div', { class: 'chat-input' }, input, h('button', { class: 'btn primary', type: 'button', onclick: send }, icon('send', 18), ' Enviar')));
}

// ---------- jugador ----------
export function playerChatPage() {
  return h('div', null,
    pageTitle('Chat con el DM', 'Un canal privado solo entre tú y el DM. Úsalo para pedir hablar a solas con un NPC, confabular o hacer algo en secreto.'),
    h('section', { class: 'card chat-card' }, thread(S.user.uid, { quick: true })));
}

// ---------- DM ----------
export function dmChatPage(uid) {
  const aside = live(() => {
    const players = S.users.filter((u) => u.role === 'player');
    const rows = players.map((u) => {
      const ms = msgsOf(u.id);
      return { u, last: ms[ms.length - 1], unread: unreadOf(u.id) };
    }).sort((a, b) => (b.last ? b.last.ts : 0) - (a.last ? a.last.ts : 0));
    if (!rows.length) return h('p', { class: 'muted' }, 'Aún no hay jugadores.');
    return h('ul', { class: 'chat-people' }, rows.map(({ u, last, unread }) => {
      const w = whoIs(u.id);
      return h('li', null, h('a', { href: '#/dm/chat/' + u.id, class: 'chat-person' + (u.id === uid ? ' on' : '') },
        h('div', null, h('b', null, w.name), w.real && w.real !== w.name ? h('small', null, w.real) : null,
          last ? h('small', { class: 'chat-last' }, (last.from === 'dm' ? 'Tú: ' : '') + last.text.slice(0, 60)) : h('small', { class: 'chat-last' }, 'Sin mensajes')),
        unread ? h('span', { class: 'nav-badge' }, String(unread)) : null));
    }));
  });
  const person = uid ? whoIs(uid) : null;
  return h('div', null,
    pageTitle('Chat', 'Conversaciones privadas con cada jugador. Te avisa cuando alguien te escribe.'),
    h('div', { class: 'chat-layout' },
      h('section', { class: 'card chat-side' }, h('h2', null, icon('users', 20), ' Jugadores'), aside),
      h('section', { class: 'card chat-card' },
        uid ? [h('h2', null, icon('send', 20), ` ${person.name}`), thread(uid)]
          : h('p', { class: 'muted' }, 'Elige a un jugador de la lista para ver o empezar una conversación.'))));
}
