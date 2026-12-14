// Historial de la partida: público (lo ve toda la mesa) y privado (solo su dueño y el DM).
// El privado que ve un jugador es: todo lo público + lo suyo privado.
import { B } from '../store/backend.js';
import { toast } from '../ui/dom.js';
import { S, day, charById } from '../state.js';

// Tipos de anotación manual que el DM puede elegir.
export const NOTE_KINDS = {
  note: { label: 'Nota libre', ic: 'note', prefix: '', ph: 'Lo que pasó…' },
  talk: { label: 'Habló con…', ic: 'users', prefix: 'Habló con ', ph: 'Cato, en el bosque, sobre la alianza' },
  train: { label: 'Entrenó', ic: 'fist', prefix: 'Entrenó ', ph: 'puntería durante la tarde' },
  find: { label: 'Encontró', ic: 'gem', prefix: 'Encontró ', ph: 'una cantimplora vacía bajo una roca' },
  event: { label: 'Suceso', ic: 'star', prefix: '', ph: 'Algo que cambió en la historia' },
};

// Campos que un jugador puede escribir en un registro automático (deben coincidir con firestore.rules).
const BASE = ['scope', 'charId', 'charName', 'ownerUid', 'text', 'kind', 'ic', 'day', 'ts', 'auto', 'by'];

function build({ charId = null, scope = 'public', kind = 'auto', ic = 'note', text, by = 'dm', name = null, extra = {} }) {
  const c = charId ? charById(charId) : null;
  return {
    scope, charId: charId || null,
    charName: c ? (c.name || 'Sin nombre') : (name || ''),
    ownerUid: c ? (c.ownerUid || null) : null,
    text, kind, ic, day: day(), ts: Date.now(), auto: kind === 'auto' || kind === 'combat', by, ...extra,
  };
}

// Anota algo. Nunca rompe la partida si falla (por ejemplo, si aún no se publicaron las reglas nuevas).
let warnedAt = 0;
export async function addLog(opts) {
  try { return await B.db.add('history', build(opts)); }
  catch (e) {
    console.warn('historial', e && e.message);
    // Aviso (una vez por minuto) para que no falle en silencio.
    if (Date.now() - warnedAt > 60000 && S.profile && S.profile.role === 'dm') {
      warnedAt = Date.now();
      toast('El historial no se pudo guardar. Falta publicar las reglas nuevas de Firebase (archivo firestore.rules).', { kind: 'error', ms: 9000 });
    }
    return null;
  }
}

export async function updateLog(id, patch) {
  try { await B.db.update('history/' + id, patch); return true; } catch (e) { console.warn('historial', e && e.message); return false; }
}
export async function deleteLog(id) {
  try { await B.db.del('history/' + id); return true; } catch (e) { console.warn('historial', e && e.message); return false; }
}

// Cambios de números (PG, estrés…): si el DM sube/baja el mismo marcador varias veces seguidas,
// se junta todo en UNA sola línea (de 1 a 4 en lugar de cuatro líneas), y si vuelve al inicio, se borra.
const recent = {};
const WINDOW = 25000;
export async function logChange({ charId, key, from, to, scope = 'private', ic = 'pulse', text }) {
  if (from === to) return;
  const k = charId + ':' + key;
  const r = recent[k];
  const now = Date.now();
  if (r && now - r.ts < WINDOW) {
    if (to === r.from) { await deleteLog(r.id); delete recent[k]; return; }
    r.ts = now;
    if (await updateLog(r.id, { text: text(r.from, to), to, ts: now })) return;
    delete recent[k];
  }
  const id = await addLog({ charId, scope, kind: 'auto', ic, text: text(from, to), extra: { key, from, to } });
  if (id) recent[k] = { id, from, ts: now };
}

// ---------- lectura ----------
export const histFor = (viewerChar) => S.hist.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));

export function fmtWhen(e) {
  const t = e.ts ? new Date(e.ts).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) : '';
  return `Día ${e.day || '?'}${t ? ' · ' + t : ''}`;
}
