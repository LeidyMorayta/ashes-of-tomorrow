// Estado global de la sesión y suscripciones a la base de datos.
import { B } from './store/backend.js';
import { setRewardTable } from './data/game.js';

export const S = {
  user: null, profile: null, meta: null, game: { day: 1 },
  chars: [], states: {}, items: [], notes: [], rules: [],
  users: [], dmdocs: [], manual: [], catalog: null, dmsec: {},
  hist: [], chat: [], combat: null, ready: false,
};
const listeners = new Set();
let unsubs = [];
let queued = false;

export const isDM = () => !!S.profile && S.profile.role === 'dm';
export const isMaster = () => isDM() && S.profile.isMaster === true;
export const myChar = () => (S.user ? S.chars.find((c) => c.ownerUid === S.user.uid && c.kind === 'pj') || null : null);
export const charById = (id) => S.chars.find((c) => c.id === id) || null;
export const itemsOf = (charId) => S.items.filter((i) => i.charId === charId);
export const day = () => (S.game && S.game.day) || 1;

export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function emit() {
  if (queued) return;
  queued = true;
  // setTimeout (y no requestAnimationFrame) para que también refresque en pestañas ocultas.
  setTimeout(() => {
    queued = false;
    listeners.forEach((f) => { try { f(); } catch (e) { console.error(e); } });
  }, 16);
}

// Limpieza al cambiar de pantalla (suscripciones de cada vista).
let cleanups = [];
export const addCleanup = (fn) => { cleanups.push(fn); };
export function runCleanups() { cleanups.forEach((f) => { try { f(); } catch (e) { /* nada */ } }); cleanups = []; }

export function stopAll() {
  runCleanups();
  unsubs.forEach((u) => { try { u(); } catch (e) { /* nada */ } });
  unsubs = [];
  listeners.clear();
  Object.assign(S, {
    meta: null, game: { day: 1 }, chars: [], states: {}, items: [], notes: [], rules: [],
    users: [], dmdocs: [], manual: [], catalog: null, dmsec: {}, hist: [], chat: [], combat: null, ready: false,
  });
  setRewardTable(null);
}

// Detecta documentos nuevos (después de la primera carga) para disparar efectos.
function diffWatcher(onNew) {
  let first = true;
  const seen = new Set();
  return (list) => {
    if (first) { first = false; list.forEach((x) => seen.add(x.id)); return; }
    list.slice().sort((a, b) => (a.ts || 0) - (b.ts || 0)).forEach((x) => {
      if (!seen.has(x.id)) { seen.add(x.id); onNew(x); }
    });
  };
}

export function startSession({ onEvent, onNote, onChat }) {
  const w = (u) => unsubs.push(u);
  const dm = isDM();
  const uidv = S.user.uid;
  const col = (name, key, wheres, map) =>
    w(B.db.watchCol(name, (list) => { S[key] = map ? map(list) : list; emit(); }, wheres));

  w(B.db.watchDoc('meta/app', (v) => { S.meta = v; emit(); }));
  w(B.db.watchDoc('game/rewards', (v) => { setRewardTable(v && v.rows); emit(); }));
  w(B.db.watchDoc('game/combat', (v) => { S.combat = v; emit(); }));
  w(B.db.watchDoc('game/state', (v) => { S.game = v || { day: 1, missing: true }; emit(); }));
  w(B.db.watchCol('events', diffWatcher(onEvent)));
  col('rules', 'rules', dm ? null : [['public', '==', true]]);
  const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));

  if (dm) {
    w(B.db.watchCol('characters', (l) => { S.chars = l; S.ready = true; emit(); }));
    col('states', 'states', null, byId);
    col('dmsecrets', 'dmsec', null, byId);
    col('items', 'items');
    col('history', 'hist');
    const chatSeen = diffWatcher((m) => { if (m.from === 'player' && !m.readAt) onChat(m); });
    w(B.db.watchCol('chat', (l) => { S.chat = l; emit(); chatSeen(l); }));
    col('secretnotes', 'notes');
    col('users', 'users');
    col('dmdocs', 'dmdocs');
    col('manual', 'manual');
    w(B.db.watchDoc('dmcatalog/main', (v) => { S.catalog = v; emit(); }));
  } else {
    w(B.db.watchCol('characters', (l) => { S.chars = l; S.ready = true; emit(); }, [['playerVisible', '==', true]]));
    col('states', 'states', [['ownerUid', '==', uidv]], byId);
    col('items', 'items', [['ownerUid', '==', uidv]]);
    // El jugador lee lo público y lo suyo privado (dos consultas que se unen).
    let pub = []; let mine = [];
    const merge = () => { S.hist = [...new Map([...pub, ...mine].map((x) => [x.id, x])).values()]; emit(); };
    w(B.db.watchCol('history', (l) => { pub = l; merge(); }, [['scope', '==', 'public']]));
    w(B.db.watchCol('history', (l) => { mine = l; merge(); }, [['ownerUid', '==', uidv]]));
    const chatSeen = diffWatcher((m) => { if (m.from === 'dm' && !m.readAt) onChat(m); });
    w(B.db.watchCol('chat', (l) => { S.chat = l; emit(); chatSeen(l); }, [['ownerUid', '==', uidv]]));
    const watcher = diffWatcher((n) => { if (!n.readAt) onNote(n); });
    w(B.db.watchCol('secretnotes', (l) => { S.notes = l; emit(); watcher(l); }, [['toUid', '==', uidv]]));
  }
}
