// Adaptador real: Firebase Authentication + Cloud Firestore.
// Se carga desde el CDN oficial de Google, no hace falta instalar nada.
import { clean } from './backend.js';

const V = '10.12.2';
const base = `https://www.gstatic.com/firebasejs/${V}/`;

const AUTH_ERRORS = {
  'auth/email-already-in-use': 'Ese correo ya tiene cuenta. Prueba a entrar.',
  'auth/invalid-email': 'El correo no es válido.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/wrong-password': 'Correo o contraseña incorrectos.',
  'auth/user-not-found': 'Correo o contraseña incorrectos.',
  'auth/too-many-requests': 'Demasiados intentos. Espera un momento.',
  'auth/network-request-failed': 'Sin conexión a internet.',
};
const wrapAuth = async (fn) => {
  try { return await fn(); } catch (e) { throw new Error(AUTH_ERRORS[e.code] || e.message); }
};

export async function createFirebase(cfg) {
  const [appM, authM, fsM] = await Promise.all([
    import(base + 'firebase-app.js'),
    import(base + 'firebase-auth.js'),
    import(base + 'firebase-firestore.js'),
  ]);
  const app = appM.initializeApp(cfg);
  const fa = authM.getAuth(app);
  const fs = fsM.getFirestore(app);
  const ref = (path) => fsM.doc(fs, path);

  const db = {
    async get(path) { const s = await fsM.getDoc(ref(path)); return s.exists() ? { id: s.id, ...s.data() } : null; },
    async set(path, obj, merge = false) { await fsM.setDoc(ref(path), clean(obj), { merge }); },
    async update(path, patch) { await fsM.updateDoc(ref(path), clean(patch)); },
    async del(path) { await fsM.deleteDoc(ref(path)); },
    async add(col, obj) { const r = await fsM.addDoc(fsM.collection(fs, col), clean(obj)); return r.id; },
    async batch(ops) {
      const b = fsM.writeBatch(fs);
      for (const op of ops) {
        if (op.set) b.set(ref(op.set[0]), clean(op.set[1]));
        if (op.del) b.delete(ref(op.del));
      }
      await b.commit();
    },
    watchDoc(path, cb) {
      return fsM.onSnapshot(ref(path), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null),
        (e) => console.warn('watchDoc', path, e.code));
    },
    watchCol(col, cb, wheres) {
      let q = fsM.collection(fs, col);
      if (wheres && wheres.length) q = fsM.query(q, ...wheres.map(([f, op, v]) => fsM.where(f, op, v)));
      return fsM.onSnapshot(q, (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (e) => console.warn('watchCol', col, e.code));
    },
  };

  const auth = {
    onAuth(cb) { return authM.onAuthStateChanged(fa, (u) => cb(u ? { uid: u.uid, email: u.email } : null)); },
    signUp: (email, pw) => wrapAuth(() => authM.createUserWithEmailAndPassword(fa, email, pw)),
    signIn: (email, pw) => wrapAuth(() => authM.signInWithEmailAndPassword(fa, email, pw)),
    signOut: () => authM.signOut(fa),
  };

  // El código de mesa lo valida la regla de seguridad del servidor.
  async function joinTable(userUid, profile, code) {
    try {
      await db.set('users/' + userUid, { ...profile, joinCode: String(code).trim() });
    } catch (e) {
      if (e.code === 'permission-denied') throw new Error('El código de mesa no es correcto.');
      throw e;
    }
  }

  return { mode: 'firebase', auth, db, joinTable };
}
