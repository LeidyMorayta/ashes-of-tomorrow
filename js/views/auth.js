// Pantallas de entrada: iniciar sesión, crear cuenta, unirse a la mesa y espera de aprobación.
import { h, icon, field, toast } from '../ui/dom.js';
import { B } from '../store/backend.js';
import { themeButton } from '../ui/theme.js';
import { APP_NAME } from '../config.js';

const shell = (...kids) => h('div', { class: 'auth-wrap' },
  h('div', { class: 'auth-theme-wrap' }, themeButton('icon-btn auth-theme')),
  h('div', { class: 'auth-card' },
    h('div', { class: 'auth-logo' }, icon('laurel', 46)),
    h('h1', null, APP_NAME),
    h('p', { class: 'muted center-text' }, 'Mesa de rol'),
    ...kids,
    B.mode === 'demo' ? h('div', { class: 'notice soft demo-note' }, icon('list', 16), ' Modo demo: los datos solo existen en este navegador. Para jugar con otras personas, conecta Firebase (mira el README).') : null));

export function renderAuth(root) {
  let mode = 'in';
  const err = h('div', { class: 'form-error' });
  const name = h('input', { type: 'text', autocomplete: 'name', placeholder: 'Cómo te llaman en la mesa' });
  const email = h('input', { type: 'email', autocomplete: 'email', placeholder: 'tu@correo.com' });
  const pw = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'Mínimo 6 caracteres' });
  const nameField = field('Tu nombre', name);
  const submit = h('button', { class: 'btn primary block', type: 'submit' }, 'Entrar');
  const tabIn = h('button', { type: 'button', class: 'on', onclick: () => set('in') }, 'Entrar');
  const tabUp = h('button', { type: 'button', onclick: () => set('up') }, 'Crear cuenta');
  function set(m) {
    mode = m; err.textContent = '';
    tabIn.classList.toggle('on', m === 'in'); tabUp.classList.toggle('on', m === 'up');
    nameField.hidden = m === 'in';
    submit.textContent = m === 'in' ? 'Entrar' : 'Crear cuenta';
    pw.autocomplete = m === 'in' ? 'current-password' : 'new-password';
  }
  const form = h('form', {
    class: 'form-stack',
    onsubmit: async (e) => {
      e.preventDefault(); err.textContent = ''; submit.disabled = true;
      try {
        if (mode === 'up') {
          if (!name.value.trim()) throw new Error('Escribe tu nombre.');
          sessionStorage.setItem('mesa_pending_name', name.value.trim());
          await B.auth.signUp(email.value, pw.value);
        } else await B.auth.signIn(email.value, pw.value);
      } catch (ex) { err.textContent = ex.message; }
      submit.disabled = false;
    },
  }, nameField, field('Correo', email), field('Contraseña', pw), err, submit);
  root.replaceChildren(shell(h('div', { class: 'auth-tabs' }, tabIn, tabUp), form));
  set('in');
}

export function renderProfileSetup(root, user, meta, onDone) {
  const err = h('div', { class: 'form-error' });
  const name = h('input', { type: 'text', value: sessionStorage.getItem('mesa_pending_name') || '', placeholder: 'Cómo te llaman en la mesa' });
  const code = h('input', { type: 'text', placeholder: meta ? 'Te lo da el DM' : 'Invéntalo: tus jugadores lo pedirán', autocomplete: 'off' });
  const logout = h('button', { class: 'btn ghost block', type: 'button', onclick: () => B.auth.signOut() }, 'Cerrar sesión');

  if (!meta) {
    // Primera cuenta de toda la mesa: será el DM principal.
    const submit = h('button', { class: 'btn primary block', type: 'submit' }, icon('crown', 18), ' Crear la mesa y ser el DM principal');
    root.replaceChildren(shell(
      h('div', { class: 'notice' }, icon('crown', 18), ' Eres la primera cuenta: serás el DM principal. Los demás podrán entrar con el código de mesa que definas aquí.'),
      h('form', {
        class: 'form-stack',
        onsubmit: async (e) => {
          e.preventDefault(); err.textContent = ''; submit.disabled = true;
          try {
            if (!name.value.trim()) throw new Error('Escribe tu nombre.');
            if (code.value.trim().length < 4) throw new Error('El código de mesa debe tener al menos 4 caracteres.');
            const now = Date.now();
            await B.db.batch([
              { set: ['meta/app', { masterUid: user.uid, createdAt: now }] },
              { set: ['meta/secret', { tableCode: code.value.trim() }] },
              { set: ['users/' + user.uid, { uid: user.uid, name: name.value.trim(), email: user.email, role: 'dm', isMaster: true, createdAt: now }] },
            ]);
            onDone();
          } catch (ex) { err.textContent = ex.message; }
          submit.disabled = false;
        },
      }, field('Tu nombre', name), field('Código de mesa', code, 'Apúntalo: se lo darás a tus jugadores.'), err, submit),
      logout));
    return;
  }

  let role = 'player';
  const submit = h('button', { class: 'btn primary block', type: 'submit' }, 'Unirme a la mesa');
  const roleBox = h('div', { class: 'field' }, h('span', { class: 'lbl' }, 'Entro como'),
    h('div', { class: 'seg big' },
      h('label', null, h('input', { type: 'radio', name: 'role', checked: true, onchange: () => { role = 'player'; } }), icon('user', 18), ' Participante'),
      h('label', null, h('input', { type: 'radio', name: 'role', onchange: () => { role = 'dm'; } }), icon('crown', 18), ' DM')),
    h('small', { class: 'hint' }, 'Si eliges DM, el DM principal tendrá que aprobarte.'));
  root.replaceChildren(shell(
    h('form', {
      class: 'form-stack',
      onsubmit: async (e) => {
        e.preventDefault(); err.textContent = ''; submit.disabled = true;
        try {
          if (!name.value.trim()) throw new Error('Escribe tu nombre.');
          await B.joinTable(user.uid, {
            uid: user.uid, name: name.value.trim(), email: user.email,
            role: role === 'dm' ? 'dm_pending' : 'player', createdAt: Date.now(),
          }, code.value);
          onDone();
        } catch (ex) { err.textContent = ex.message; }
        submit.disabled = false;
      },
    }, field('Tu nombre', name), roleBox, field('Código de mesa', code), err, submit),
    logout));
}

export function renderPending(root) {
  root.replaceChildren(shell(
    h('div', { class: 'notice' }, icon('hourglass', 18), ' Tu cuenta de DM está esperando la aprobación del DM principal. Esta pantalla se actualizará sola.'),
    h('button', { class: 'btn ghost block', type: 'button', onclick: () => B.auth.signOut() }, 'Cerrar sesión')));
}

export function renderFatal(root, e) {
  root.replaceChildren(shell(h('div', { class: 'notice' }, icon('x', 18), ' No se pudo conectar con la base de datos: ' + (e && (e.message || e.code) || 'error desconocido')),
    h('button', { class: 'btn block', type: 'button', onclick: () => location.reload() }, 'Reintentar')));
}
