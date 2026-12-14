import { APP_NAME } from './config.js';
import { initBackend, B } from './store/backend.js';
import { S, stopAll, startSession, isDM, isMaster, myChar, onChange, runCleanups, day } from './state.js';
import { h, icon, toast } from './ui/dom.js';
import { unlockAudio, chime } from './ui/audio.js';
import { themeButton } from './ui/theme.js';
import { showCannon, showDayEnd, showNight, hideNight } from './ui/overlay.js';
import { renderAuth, renderProfileSetup, renderPending, renderFatal } from './views/auth.js';
import { mySheetPage, storyPage, sessionPage, backpackPage, rulesPage, notesPage, tablePage, tableSheetPage } from './views/player.js';
import { dmCharactersPage, dmCharacterPage, dmSessionPage, dmAutomation } from './views/dm.js';
import { dmHistoryPage } from './views/history.js';
import { playerChatPage, dmChatPage, unreadCount, whoIs } from './views/chat.js';
import { dmCombatPage } from './views/combat.js';
import { dmNotesPage, dmRulesPage, dmSecretNotesPage, dmManualPage, dmUsersPage, dmLevelsPage } from './views/dm2.js';

const root = document.getElementById('app');
document.title = APP_NAME;
['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, unlockAudio));

let seq = 0;
let profileUnsub = null;

async function boot() {
  try { await initBackend(); } catch (e) { console.error(e); renderFatal(root, e); return; }
  B.auth.onAuth(onAuth);
}

async function onAuth(user) {
  const mine = ++seq;
  if (profileUnsub) { profileUnsub(); profileUnsub = null; }
  stopAll();
  S.user = user; S.profile = null;
  document.body.className = ''; document.body.removeAttribute('data-district');
  if (!user) { renderAuth(root); return; }
  root.replaceChildren(h('div', { class: 'loading' }, icon('hourglass', 32), h('p', null, 'Cargando…')));
  let profile;
  try { profile = await B.db.get('users/' + user.uid); } catch (e) { console.error(e); renderFatal(root, e); return; }
  if (mine !== seq) return;
  if (!profile) {
    let meta = null;
    try { meta = await B.db.get('meta/app'); } catch (e) { console.error(e); renderFatal(root, e); return; }
    if (mine !== seq) return;
    renderProfileSetup(root, user, meta, () => onAuth(user));
    return;
  }
  S.profile = profile;
  // Si el DM principal cambia mi rol o borra mi perfil, me entero en vivo.
  profileUnsub = B.db.watchDoc('users/' + user.uid, (v) => {
    if (mine !== seq) return;
    if (!v || v.role !== S.profile.role) onAuth(user);
  });
  if (profile.role === 'dm_pending') { renderPending(root); return; }
  enterApp();
}

// ---------- estructura de la página ----------
const PLAYER_NAV = [
  ['#/pj', 'Mi personaje', 'laurel', /^#\/pj$/],
  ['#/pj/historia', 'Historia secreta', 'lock', /^#\/pj\/historia/],
  ['#/sesion', 'Sesión', 'heart', /^#\/sesion/],
  ['#/mochila', 'Mochila', 'backpack', /^#\/mochila/],
  ['#/mesa', 'La mesa', 'users', /^#\/mesa/],
  ['#/reglas', 'Reglas', 'scroll', /^#\/reglas/],
  ['#/chat', 'Chat con el DM', 'send', /^#\/chat/, 'chat'],
  ['#/notas', 'Notas secretas', 'envelope', /^#\/notas/, 'notes'],
];
const DM_NAV = [
  ['#/dm/personajes', 'Personajes', 'users', /^#\/dm\/(personajes|p\/)/],
  ['#/dm/sesion', 'Sesión', 'heart', /^#\/dm\/sesion/],
  ['#/dm/chat', 'Chat', 'send', /^#\/dm\/chat/, 'chat'],
  ['#/dm/combate', 'Combate', 'swordx', /^#\/dm\/combate/],
  ['#/dm/historial', 'Historial', 'list', /^#\/dm\/historial/],
  ['#/dm/niveles', 'Niveles', 'star', /^#\/dm\/niveles/],
  ['#/dm/notas', 'Notas', 'note', /^#\/dm\/notas/],
  ['#/dm/reglas', 'Reglas', 'scroll', /^#\/dm\/reglas/],
  ['#/dm/secretas', 'Notas secretas', 'envelope', /^#\/dm\/secretas/],
  ['#/dm/manual', 'Manual', 'book', /^#\/dm\/manual/],
  ['#/dm/usuarios', 'Usuarios', 'key', /^#\/dm\/usuarios/],
];

let view = null;
let navEls = [];

function enterApp() {
  const dm = isDM();
  document.body.classList.add(dm ? 'dm' : 'player');
  const nav = (dm ? DM_NAV : PLAYER_NAV).filter((n) => dm ? (n[2] !== 'key' || isMaster()) : true);

  const dayChip = h('span', { class: 'chip day' });
  const userChip = h('span', { class: 'chip user' });
  const header = h('header', { class: 'app-header' },
    h('div', { class: 'brand' }, icon(dm ? 'crown' : 'laurel', 30), h('span', null, APP_NAME, h('small', null, dm ? 'Panel del DM' : 'Mesa de rol'))),
    h('div', { class: 'header-right' }, dayChip, userChip, themeButton(),
      h('button', { class: 'icon-btn light', type: 'button', title: 'Cerrar sesión', onclick: () => B.auth.signOut() }, icon('logout', 18))));
  navEls = nav.map(([href, label, ic, re, badge]) => {
    const a = h('a', { href, class: 'nav-item' }, icon(ic, 18), h('span', null, label), badge ? h('i', { class: 'nav-badge', hidden: true }) : null);
    a._re = re; a._badge = badge; a._ic = ic;
    return a;
  });
  const navBar = h('nav', { class: 'app-nav' }, navEls);
  view = h('main', { class: 'view', id: 'view' });
  const demo = B.mode === 'demo' ? h('div', { class: 'demo-ribbon' }, 'MODO DEMO · los datos solo están en este navegador') : null;
  root.replaceChildren(...[demo, header, navBar, view].filter(Boolean));

  const refresh = () => {
    dayChip.replaceChildren(icon('hourglass', 16), ` Día ${day()}`);
    userChip.replaceChildren(icon(dm ? 'crown' : 'user', 16), ` ${S.profile.name}`);
    const counts = { chat: unreadCount(), notes: dm ? 0 : S.notes.filter((n) => !n.readAt).length };
    navEls.forEach((a) => { if (a._badge) { const b = a.querySelector('.nav-badge'); const n = counts[a._badge] || 0; b.hidden = !n; b.textContent = n; } });
    if (!dm) {
      const c = myChar();
      const d = c && c.district ? String(c.district) : '';
      if (document.body.getAttribute('data-district') !== d) { if (d) document.body.setAttribute('data-district', d); else document.body.removeAttribute('data-district'); }
    }
  };
  onChange(refresh);
  // La noche ("algo pasa…") la dicta el estado de la partida: la ven los jugadores, no el DM.
  if (!dm) onChange(() => { if (S.game && S.game.night) showNight(); else hideNight(); });
  // Aviso cuando llega tu turno de combate.
  let lastTurn = '';
  if (!dm) {
    onChange(() => {
      const c = S.combat; const k = c && c.active ? `${c.round}:${c.turn}:${c.startedAt}` : '';
      if (k === lastTurn) return;
      lastTurn = k;
      const now = k && c.order[c.turn]; const me = myChar();
      if (now && me && now.charId === me.id) toast('¡Es tu turno!', { icon: 'swordx', ms: 6000 });
    });
  }
  refresh();

  startSession({
    onEvent: (e) => { if (e.type === 'cannon') showCannon(); else if (e.type === 'dayEnd') showDayEnd(e); },
    onChat: (m) => {
      if (/^#\/(dm\/)?chat/.test(location.hash)) return;   // ya estás en el chat
      try { chime(); } catch (e) { /* sin sonido */ }
      toast(m.text.length > 90 ? m.text.slice(0, 90) + '…' : m.text, {
        title: dm ? `${whoIs(m.ownerUid).name} te escribió` : 'El DM te escribió', icon: 'send', ms: 8000,
        onClick: () => { location.hash = dm ? '#/dm/chat/' + m.ownerUid : '#/chat'; },
      });
    },
    onNote: () => toast('Abre la pestaña Notas secretas cuando estés a solas.', {
      title: 'Has recibido una nota secreta', icon: 'envelope', kind: 'secret', ms: 9000, onClick: () => { location.hash = '#/notas'; },
    }),
  });
  if (dm) dmAutomation();
  window.removeEventListener('hashchange', route);
  window.addEventListener('hashchange', route);
  if (!location.hash || location.hash === '#') location.hash = dm ? '#/dm/personajes' : '#/pj';
  else route();
}

function route() {
  if (!view || !S.profile) return;
  runCleanups();
  const dm = isDM();
  const hash = location.hash || (dm ? '#/dm/personajes' : '#/pj');
  const p = hash.replace(/^#\//, '').split('/');
  let node;
  try {
    if (dm) {
      if (p[0] !== 'dm') { location.hash = '#/dm/personajes'; return; }
      if (p[1] === 'personajes') node = dmCharactersPage();
      else if (p[1] === 'p' && p[2]) node = dmCharacterPage(p[2], p[3] || 'hoja');
      else if (p[1] === 'sesion') node = dmSessionPage();
      else if (p[1] === 'notas') node = dmNotesPage(p[2]);
      else if (p[1] === 'niveles') node = dmLevelsPage();
      else if (p[1] === 'combate') node = dmCombatPage();
      else if (p[1] === 'chat') node = dmChatPage(p[2]);
      else if (p[1] === 'historial') node = dmHistoryPage(p[2]);
      else if (p[1] === 'reglas') node = dmRulesPage();
      else if (p[1] === 'secretas') node = dmSecretNotesPage();
      else if (p[1] === 'manual') node = dmManualPage();
      else if (p[1] === 'usuarios') node = dmUsersPage();
      else { location.hash = '#/dm/personajes'; return; }
    } else {
      if (p[0] === 'dm') { location.hash = '#/pj'; return; }
      if (p[0] === 'pj' && p[1] === 'historia') node = storyPage();
      else if (p[0] === 'pj') node = mySheetPage();
      else if (p[0] === 'sesion') node = sessionPage();
      else if (p[0] === 'mochila') node = backpackPage();
      else if (p[0] === 'chat') node = playerChatPage();
      else if (p[0] === 'mesa' && p[1]) node = tableSheetPage(p[1]);
      else if (p[0] === 'mesa') node = tablePage();
      else if (p[0] === 'reglas') node = rulesPage();
      else if (p[0] === 'notas') node = notesPage();
      else { location.hash = '#/pj'; return; }
    }
  } catch (e) {
    console.error(e);
    node = h('div', { class: 'notice' }, icon('x', 18), ' Error al abrir esta pantalla: ' + e.message);
  }
  view.replaceChildren(node);
  window.scrollTo(0, 0);
  navEls.forEach((a) => a.classList.toggle('on', a._re.test(hash)));
  // Medallón con el icono de la sección junto al título de cada página.
  const pt = view.querySelector('.page-title');
  const cur = navEls.find((a) => a._re.test(hash));
  if (pt && pt.firstElementChild && !pt.querySelector('.title-medal')) {
    const first = pt.firstElementChild;
    const wrap = h('div', { class: 'title-wrap' }, h('span', { class: 'title-medal' }, icon(cur ? cur._ic : 'star', 26)));
    pt.insertBefore(wrap, first); wrap.append(first);
  }
}

boot();
