import { FIREBASE_CONFIG } from '../config.js';

// B se rellena con el adaptador elegido: Firebase (real) o local (demo).
export const B = {};

export async function initBackend() {
  let impl;
  if (FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey && !new URLSearchParams(location.search).has('demo')) {
    const m = await import('./firebase.js');
    impl = await m.createFirebase(FIREBASE_CONFIG);
  } else {
    const m = await import('./local.js');
    impl = m.createLocal();
  }
  Object.assign(B, impl);
  return B;
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const clean = (o) => JSON.parse(JSON.stringify(o));
