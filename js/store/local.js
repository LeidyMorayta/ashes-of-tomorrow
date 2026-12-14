// MODO DEMO: guarda todo en localStorage de este navegador.
// Sirve para probar la interfaz sin base de datos. NO aplica las reglas de
// seguridad (eso solo lo hace Firebase). Cada pestaña tiene su propia sesión
// (sessionStorage), así puedes abrir dos pestañas como dos usuarios distintos.
import { uid, clean } from './backend.js';

const KEY = 'mesa_demo_db_v1';
const AUTHKEY = 'mesa_demo_auth_v1';
const SESS = 'mesa_demo_uid';

export function createLocal() {
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  let data = read(KEY);
  const subs = new Set();
  const persist = () => { localStorage.setItem(KEY, JSON.stringify(data)); };
  const notify = () => subs.forEach((f) => f());
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) { data = read(KEY); notify(); }
    if (e.key === AUTHKEY) authNotify();
  });

  const colOf = (path) => path.split('/').slice(0, -1).join('/');
  const idOf = (path) => path.split('/').pop();
  const docsOf = (col) => Object.keys(data)
    .filter((p) => colOf(p) === col)
    .map((p) => ({ id: idOf(p), ...clean(data[p]) }));

  const match = (doc, wheres) => (wheres || []).every(([f, op, v]) => {
    if (op === '==') return doc[f] === v;
    if (op === 'in') return v.includes(doc[f]);
    return true;
  });

  const db = {
    async get(path) { return data[path] ? { id: idOf(path), ...clean(data[path]) } : null; },
    async set(path, obj, merge = false) {
      data[path] = merge && data[path] ? { ...data[path], ...clean(obj) } : clean(obj);
      persist(); notify();
    },
    async update(path, patch) {
      if (!data[path]) throw new Error('El documento no existe: ' + path);
      data[path] = { ...data[path], ...clean(patch) };
      persist(); notify();
    },
    async del(path) { delete data[path]; persist(); notify(); },
    async add(col, obj) { const id = uid(); data[col + '/' + id] = clean(obj); persist(); notify(); return id; },
    async batch(ops) {
      for (const op of ops) {
        if (op.set) data[op.set[0]] = clean(op.set[1]);
        if (op.del) delete data[op.del];
      }
      persist(); notify();
    },
    watchDoc(path, cb) {
      let last;
      const run = () => {
        const v = data[path] ? { id: idOf(path), ...clean(data[path]) } : null;
        const s = JSON.stringify(v);
        if (s !== last) { last = s; cb(v); }
      };
      subs.add(run); setTimeout(run, 0);
      return () => subs.delete(run);
    },
    watchCol(col, cb, wheres) {
      let last;
      const run = () => {
        const list = docsOf(col).filter((d) => match(d, wheres));
        const s = JSON.stringify(list);
        if (s !== last) { last = s; cb(list); }
      };
      subs.add(run); setTimeout(run, 0);
      return () => subs.delete(run);
    },
  };

  // ----- cuentas de demostración -----
  const authSubs = new Set();
  const accounts = () => read(AUTHKEY);
  const current = () => {
    const id = sessionStorage.getItem(SESS);
    if (!id) return null;
    const acc = Object.values(accounts()).find((a) => a.uid === id);
    return acc ? { uid: acc.uid, email: acc.email } : null;
  };
  const authNotify = () => authSubs.forEach((f) => f(current()));

  const auth = {
    onAuth(cb) { authSubs.add(cb); setTimeout(() => cb(current()), 0); return () => authSubs.delete(cb); },
    async signUp(email, pw) {
      const accs = accounts(); const key = email.trim().toLowerCase();
      if (accs[key]) throw new Error('Ese correo ya tiene cuenta.');
      if (pw.length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres.');
      accs[key] = { uid: 'u_' + uid(), email: key, pw };
      localStorage.setItem(AUTHKEY, JSON.stringify(accs));
      sessionStorage.setItem(SESS, accs[key].uid); authNotify();
    },
    async signIn(email, pw) {
      const a = accounts()[email.trim().toLowerCase()];
      if (!a || a.pw !== pw) throw new Error('Correo o contraseña incorrectos.');
      sessionStorage.setItem(SESS, a.uid); authNotify();
    },
    async signOut() { sessionStorage.removeItem(SESS); authNotify(); },
  };

  // Crea el perfil de un usuario que entra a la mesa (valida el código de mesa).
  async function joinTable(userUid, profile, code) {
    const sec = data['meta/secret'];
    if (!sec || String(sec.tableCode) !== String(code).trim()) throw new Error('El código de mesa no es correcto.');
    await db.set('users/' + userUid, { ...profile, joinCode: String(code).trim() });
  }

  return { mode: 'demo', auth, db, joinTable };
}
