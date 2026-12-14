// DM: notas privadas, reglas del mundo, notas secretas, manual y usuarios.
import { h, icon, field, modal, toast, confirmBox, richText } from '../ui/dom.js';
import { live } from '../ui/live.js';
import { B } from '../store/backend.js';
import { S, day, emit, isMaster, addCleanup, onChange } from '../state.js';
import { addLog } from '../data/history.js';
import { DEFAULT_REWARDS, getRewardTable, normalizeRewards, rewardText } from '../data/game.js';

const notice = (msg, ic = 'list') => h('div', { class: 'notice soft' }, icon(ic, 18), ' ', msg);
const pageTitle = (t, sub, ...extra) => h('div', { class: 'page-title' }, h('div', null, h('h1', null, t), sub ? h('p', { class: 'muted' }, sub) : null), h('div', { class: 'page-actions' }, extra));
const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'x';
const fmtDate = (ts) => (ts ? new Date(ts).toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' }) : '');

// ---------- Notas del DM (tipo documento) ----------
export function dmNotesPage(id) {
  const wrap = h('div', { class: 'docs-layout' });
  const list = live(() => {
    const docs = S.dmdocs.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    return h('div', { class: 'doc-list' },
      h('button', {
        class: 'btn primary block', type: 'button',
        onclick: async () => {
          const nid = await B.db.add('dmdocs', { title: 'Nota sin título', body: '', ownerUid: S.user.uid, updatedAt: Date.now() });
          location.hash = '#/dm/notas/' + nid;
        },
      }, icon('plus', 18), ' Nueva nota'),
      docs.length ? docs.map((d) => h('a', { href: '#/dm/notas/' + d.id, class: 'doc-item' + (d.id === id ? ' on' : '') },
        h('b', null, d.title || 'Sin título'), h('small', null, fmtDate(d.updatedAt)))) : h('p', { class: 'muted' }, 'Todavía no hay notas. Crea la primera para ir anotando ideas.'));
  });
  const editor = h('div', { class: 'doc-editor' });
  wrap.append(list, editor);

  let built = false;
  const buildEditor = () => {
    if (built) return;
    const doc = S.dmdocs.find((x) => x.id === id);
    if (!id) { built = true; editor.replaceChildren(notice('Elige una nota de la izquierda o crea una nueva. Aquí escribes tus ideas libremente: se guardan solo cuando pulsas “Guardar”.', 'note')); return; }
    if (!doc) { editor.replaceChildren(h('p', { class: 'muted' }, 'Cargando…')); return; }
    built = true;
    editor.replaceChildren();
    const d = { title: doc.title || '', body: doc.body || '' };
    const status = h('span', { class: 'save-status' }, doc.updatedAt ? 'Guardado ' + fmtDate(doc.updatedAt) : '');
    const mark = () => { status.textContent = 'Cambios sin guardar'; status.classList.add('warn'); };
    const title = h('input', { type: 'text', class: 'doc-title', value: d.title, placeholder: 'Título', oninput: (e) => { d.title = e.target.value; mark(); } });
    const body = h('textarea', { class: 'doc-body', value: d.body, placeholder: 'Escribe aquí tus ideas…', oninput: (e) => { d.body = e.target.value; mark(); } });
    const save = async () => {
      try {
        await B.db.update('dmdocs/' + id, { title: d.title || 'Sin título', body: d.body, updatedAt: Date.now() });
        status.textContent = 'Guardado ✓'; status.classList.remove('warn'); toast('Nota guardada.', { icon: 'check' });
      } catch (e) { toast('No se pudo guardar: ' + e.message, { kind: 'error' }); }
    };
    const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } };
    document.addEventListener('keydown', onKey);
    addCleanup(() => document.removeEventListener('keydown', onKey));
    editor.append(title, body, h('div', { class: 'savebar inline' }, status,
      h('button', {
        class: 'btn danger small', type: 'button',
        onclick: async () => { if (await confirmBox('¿Eliminar esta nota?', { ok: 'Eliminar', danger: true })) { await B.db.del('dmdocs/' + id); location.hash = '#/dm/notas'; } },
      }, icon('trash', 14), ' Eliminar'),
      h('button', { class: 'btn primary', type: 'button', onclick: save }, icon('check', 18), ' Guardar')));
  };
  buildEditor();
  addCleanup(onChange(buildEditor));
  return h('div', null, pageTitle('Notas', 'Tu cuaderno de ideas. Ctrl+S también guarda.'), wrap);
}

// ---------- Reglas del mundo ----------
async function ruleForm(rule) {
  const title = h('input', { type: 'text', value: rule ? rule.title : '' });
  const body = h('textarea', { rows: 12, value: rule ? rule.body : '' });
  const pub = h('input', { type: 'checkbox', checked: rule ? !!rule.public : false });
  const res = await modal({
    title: rule ? 'Editar regla' : 'Nueva regla', wide: true,
    body: h('div', { class: 'form-stack' }, field('Título', title),
      field('Texto', body, 'Formato: ## subtítulo, - lista, **negrita**.'),
      h('label', { class: 'check' }, pub, 'Publicar (los jugadores la verán)')),
    buttons: [{ label: 'Cancelar', value: null }, {
      label: 'Guardar', primary: true,
      onClick: async () => {
        if (!title.value.trim()) { toast('Pon un título.', { kind: 'error' }); return false; }
        const data = { title: title.value.trim(), body: body.value, public: pub.checked, updatedAt: Date.now() };
        if (rule) await B.db.update('rules/' + rule.id, data);
        else await B.db.add('rules', { ...data, order: S.rules.length });
        return true;
      },
    }],
  });
  return res;
}

export function dmRulesPage() {
  return h('div', null,
    pageTitle('Reglas del mundo', 'Las que publiques las verán tus jugadores; las demás son solo tuyas.',
      h('button', { class: 'btn primary', type: 'button', onclick: () => ruleForm(null) }, icon('plus', 18), ' Nueva regla')),
    live(() => {
      const rules = S.rules.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      if (!rules.length) return notice('Todavía no hay reglas. Crea una o importa tu contenido privado en la pestaña Manual.', 'scroll');
      const move = async (r, dir) => {
        const i = rules.indexOf(r); const o = rules[i + dir]; if (!o) return;
        const a = r.order ?? i; const b = o.order ?? i + dir;
        await B.db.update('rules/' + r.id, { order: b === a ? b + dir : b });
        await B.db.update('rules/' + o.id, { order: a });
      };
      return h('div', { class: 'stack' }, rules.map((r) => h('details', { class: 'card rule' },
        h('summary', null, icon('scroll', 18), h('b', null, r.title), h('span', { class: 'badge ' + (r.public ? 'ok' : '') }, r.public ? 'Pública' : 'Solo DM')),
        richText(r.body),
        h('div', { class: 'rule-actions' },
          h('button', { class: 'btn small', type: 'button', onclick: () => B.db.update('rules/' + r.id, { public: !r.public, updatedAt: Date.now() }) }, icon(r.public ? 'lock' : 'eye', 14), r.public ? ' Ocultar' : ' Publicar'),
          h('button', { class: 'btn small', type: 'button', onclick: () => ruleForm(r) }, icon('edit', 14), ' Editar'),
          h('button', { class: 'icon-btn', type: 'button', title: 'Subir', onclick: () => move(r, -1) }, '↑'),
          h('button', { class: 'icon-btn', type: 'button', title: 'Bajar', onclick: () => move(r, 1) }, '↓'),
          h('button', {
            class: 'btn small danger', type: 'button',
            onclick: async () => { if (await confirmBox(`¿Eliminar “${r.title}”?`, { ok: 'Eliminar', danger: true })) B.db.del('rules/' + r.id); },
          }, icon('trash', 14), ' Eliminar')))));
    }));
}

// ---------- Notas secretas a jugadores ----------
export function dmSecretNotesPage() {
  const pjs = () => S.chars.filter((c) => c.kind === 'pj' && c.ownerUid);
  const form = live(() => {
    const list = pjs();
    if (!list.length) return notice('Aún no hay jugadores con personaje a quienes escribir.', 'users');
    const to = h('select', { id: 'sn-to' }, h('option', { value: '*' }, 'Todos los jugadores (una nota para cada uno)'), list.map((c) => h('option', { value: c.id }, c.name || 'Sin nombre')));
    const from = h('input', { type: 'text', value: 'Nota secreta', id: 'sn-from' });
    const text = h('textarea', { rows: 5, id: 'sn-text', placeholder: 'Ofrece algo, advierte, tienta… Recuerda: los demás verán que alguien recibió una nota solo si tú lo cuentas.' });
    const send = h('button', {
      class: 'btn primary', type: 'button',
      onclick: async () => {
        if (!text.value.trim()) { toast('Escribe la nota.', { kind: 'error' }); return; }
        const targets = to.value === '*' ? list : list.filter((c) => c.id === to.value);
        send.disabled = true;
        try {
          for (const c of targets) {
            await B.db.add('secretnotes', { toUid: c.ownerUid, toCharId: c.id, toName: c.name, text: text.value.trim(), fromLabel: from.value.trim() || 'Nota secreta', ts: Date.now(), day: day(), readAt: null });
            addLog({ charId: c.id, scope: 'private', ic: 'envelope', text: `Recibió una nota secreta del DM (${from.value.trim() || 'Nota secreta'}).` });
          }
          toast(`Nota enviada a ${targets.length === 1 ? targets[0].name : targets.length + ' jugadores'}.`, { icon: 'envelope' });
          text.value = '';
        } catch (e) { toast('No se pudo enviar: ' + e.message, { kind: 'error' }); }
        send.disabled = false;
      },
    }, icon('send', 18), ' Enviar nota');
    return h('section', { class: 'card' }, h('div', { class: 'form-grid' }, field('Para', to), field('De (cómo firma)', from, 'Ej.: La Chispa, El Capitolio, un desconocido.')),
      field('Mensaje', text), h('div', { class: 'savebar inline' }, h('small', { class: 'muted' }, 'El jugador solo verá un aviso “Has recibido una nota secreta”, sin sonido.'), send));
  });
  const log = live(() => {
    const sent = S.notes.slice().sort((a, b) => b.ts - a.ts);
    if (!sent.length) return h('p', { class: 'muted' }, 'No has enviado notas.');
    return h('ul', { class: 'items' }, sent.map((n) => h('li', { class: 'item' },
      h('div', { class: 'item-main' }, h('b', null, `Para ${n.toName || '?'} · ${n.fromLabel}`), h('small', null, `Día ${n.day || '?'} · ${fmtDate(n.ts)}`),
        h('p', { class: 'note-text' }, n.text),
        h('span', { class: 'badge ' + (n.readAt ? 'ok' : 'warn') }, n.readAt ? 'Leída' : 'Sin leer')),
      h('div', { class: 'item-actions' }, h('button', { class: 'icon-btn', type: 'button', title: 'Borrar', onclick: () => B.db.del('secretnotes/' + n.id) }, icon('trash', 14))))));
  });
  return h('div', null, pageTitle('Notas secretas', 'Mensajes privados para tus jugadores.'), form, h('h2', { class: 'sec-title' }, icon('envelope', 20), ' Enviadas'), log);
}

// ---------- Manual del DM e importación de contenido privado ----------
async function importContent(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch (e) { toast('Ese archivo no es un JSON válido.', { kind: 'error' }); return; }
  const manual = data.manual || []; const rules = data.rules || []; const cat = data.catalog || null;
  const exists = manual.some((m) => S.manual.some((x) => x.id === slug(m.title))) || rules.some((r) => S.rules.some((x) => x.id === slug(r.title)));
  if (exists && !(await confirmBox('Algunas secciones ya existen y se sobrescribirán con el archivo (perderás cambios que les hayas hecho). ¿Continuar?', { ok: 'Sobrescribir' }))) return;
  try {
    if (cat) await B.db.set('dmcatalog/main', cat);
    for (const [i, m] of manual.entries()) await B.db.set('manual/' + slug(m.title), { title: m.title, body: m.body, order: i });
    for (const [i, r] of rules.entries()) await B.db.set('rules/' + slug(r.title), { title: r.title, body: r.body, public: !!r.public, order: i, updatedAt: Date.now() });
    toast(`Importado: ${manual.length} secciones de manual, ${rules.length} reglas${cat ? ' y las tablas' : ''}.`, { icon: 'check', ms: 6000 });
  } catch (e) { toast('No se pudo importar: ' + e.message, { kind: 'error', ms: 7000 }); }
}

export function dmManualPage() {
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: (e) => { if (e.target.files[0]) importContent(e.target.files[0]); e.target.value = ''; } });
  let q = '';
  const results = live(() => {
    const items = S.manual.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).filter((m) => !q || (m.title + ' ' + m.body).toLowerCase().includes(q));
    if (!S.manual.length) return h('section', { class: 'card center' }, icon('book', 44), h('h2', null, 'Tu manual está vacío'),
      h('p', { class: 'muted' }, 'Importa el archivo “contenido-dm.json” de la carpeta _privado: trae el manual, tus reglas y las tablas de cicatrices y estilos de victoria.'),
      h('button', { class: 'btn primary', type: 'button', onclick: () => file.click() }, icon('plus', 18), ' Importar contenido privado'));
    return h('div', { class: 'stack' }, items.length ? items.map((m) => h('details', { class: 'card rule' }, h('summary', null, icon('book', 18), h('b', null, m.title)), richText(m.body))) : h('p', { class: 'muted' }, 'Sin resultados.'));
  });
  const search = h('input', { type: 'search', placeholder: 'Buscar en el manual…', oninput: (e) => { q = e.target.value.toLowerCase(); emit(); } });
  return h('div', null, pageTitle('Manual del DM', 'Explicaciones, tablas y consejos. Solo lo ves tú.',
    h('button', { class: 'btn small', type: 'button', onclick: () => file.click() }, icon('plus', 14), ' Importar / actualizar')), file, search, results);
}

// ---------- Usuarios ----------
export function dmUsersPage() {
  const codeBox = h('div', { class: 'card' }, h('p', { class: 'muted' }, 'Cargando código de mesa…'));
  if (isMaster()) {
    B.db.get('meta/secret').then((s) => {
      const code = h('input', { type: 'text', value: (s && s.tableCode) || '' });
      codeBox.replaceChildren(h('h2', null, icon('key', 20), ' Código de mesa'),
        h('p', { class: 'muted' }, 'Tus jugadores lo necesitan para crear su cuenta. Compártelo solo con ellos.'),
        h('div', { class: 'inline-form' }, code, h('button', {
          class: 'btn primary', type: 'button',
          onclick: async () => {
            if (!code.value.trim()) return;
            try { await B.db.set('meta/secret', { tableCode: code.value.trim() }); toast('Código actualizado.', { icon: 'key' }); }
            catch (e) { toast('No se pudo guardar: ' + e.message, { kind: 'error' }); }
          },
        }, 'Cambiar')));
    }).catch(() => codeBox.replaceChildren(notice('No se pudo leer el código de mesa.', 'x')));
  } else codeBox.replaceChildren(notice('Solo el DM principal administra usuarios.', 'lock'));

  const roleLabel = { dm: 'DM', player: 'Jugador', dm_pending: 'DM por aprobar' };
  const list = live(() => {
    const users = S.users.slice().sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    return h('ul', { class: 'items' }, users.map((u) => {
      const me = u.id === S.user.uid;
      return h('li', { class: 'item' },
        h('div', { class: 'item-main' }, h('b', null, u.name || u.email), h('small', null, u.email),
          h('span', { class: 'badge ' + (u.role === 'dm_pending' ? 'warn' : u.role === 'dm' ? 'gold' : '') }, (u.isMaster ? 'DM principal' : roleLabel[u.role] || u.role))),
        isMaster() && !me ? h('div', { class: 'item-actions' },
          u.role === 'dm_pending' ? h('button', { class: 'btn small primary', type: 'button', onclick: () => B.db.update('users/' + u.id, { role: 'dm' }) }, 'Aprobar como DM') : null,
          u.role === 'dm' ? h('button', { class: 'btn small', type: 'button', onclick: () => B.db.update('users/' + u.id, { role: 'player' }) }, 'Pasar a jugador') : null,
          u.role === 'player' ? h('button', { class: 'btn small', type: 'button', onclick: () => B.db.update('users/' + u.id, { role: 'dm' }) }, 'Hacer DM') : null,
          h('button', {
            class: 'btn small danger', type: 'button',
            onclick: async () => {
              if (!(await confirmBox(`¿Eliminar el perfil de ${u.name || u.email}? Perderá el acceso a la mesa. (Sus personajes se conservan.)`, { ok: 'Eliminar perfil', danger: true }))) return;
              try { await B.db.del('users/' + u.id); toast('Perfil eliminado.'); } catch (e) { toast('No se pudo: ' + e.message, { kind: 'error' }); }
            },
          }, icon('trash', 14), ' Eliminar')) : null);
    }));
  });
  return h('div', null, pageTitle('Usuarios', 'Quién tiene acceso a la mesa.'), codeBox, h('h2', { class: 'sec-title' }, icon('users', 20), ' Perfiles'), list);
}

// ---------- Tabla de niveles (premios por nivel) ----------
export function dmLevelsPage() {
  let rows = getRewardTable().map((r) => ({ ...r }));
  let dirty = false;
  const status = h('span', { class: 'save-status' });
  const markDirty = () => { dirty = true; status.textContent = 'Cambios sin guardar'; status.classList.add('warn'); drawSums(); };
  function cumulative(upTo) {
    const g = { hp: 0, skills: 0, attr: 0, prof: 0, trick: 0 };
    rows.filter((r) => r.lvl <= upTo).forEach((r) => { g.hp += r.hp; g.skills += r.skills; g.attr += r.attr; g.prof += r.prof; if (r.trick) g.trick += 1; });
    return g;
  }
  const acc = (r) => {
    const g = cumulative(r.lvl); const p = [];
    if (g.hp) p.push(`+${g.hp} PG`); if (g.skills) p.push(`+${g.skills} hab.`); if (g.attr) p.push(`+${g.attr} caract.`);
    p.push(`comp. +${2 + g.prof}`); if (g.trick) p.push(`${g.trick} elec. truco`);
    return p.join(' · ');
  };
  const accCells = {};
  function drawSums() { rows.forEach((r) => { if (accCells[r.lvl]) accCells[r.lvl].textContent = acc(r); }); }

  const num = (r, key, max = 20) => h('input', {
    type: 'number', class: 'num', min: 0, max, value: r[key] || '', placeholder: '0',
    oninput: (e) => { r[key] = Math.max(0, Number(e.target.value) || 0); markDirty(); },
  });
  const holder = h('div', { class: 'levels-wrap' });
  function build() {
    Object.keys(accCells).forEach((k) => delete accCells[k]);
    const head = h('thead', null, h('tr', null, ['Nivel', 'PG máx.', 'Habilidad extra', '+Caract.', 'Competencia', 'Elección de truco', 'Nota (la ves tú)', 'Acumulado'].map((t) => h('th', null, t))));
    const body = h('tbody', null, rows.map((r) => {
      const cell = h('td', { class: 'acc' }, acc(r)); accCells[r.lvl] = cell;
      return h('tr', null,
        h('th', null, `Nivel ${r.lvl}`),
        h('td', null, num(r, 'hp')), h('td', null, num(r, 'skills', 3)), h('td', null, num(r, 'attr', 3)), h('td', null, num(r, 'prof', 3)),
        h('td', null, h('input', { type: 'checkbox', checked: r.trick, 'aria-label': `Elección de truco en el nivel ${r.lvl}`, onchange: (e) => { r.trick = e.target.checked; markDirty(); } })),
        h('td', null, h('input', { type: 'text', value: r.note, placeholder: 'Opcional', oninput: (e) => { r.note = e.target.value; markDirty(); } })),
        cell);
    }));
    holder.replaceChildren(h('table', { class: 'levels-table' }, head, body));
  }
  build();

  const save = h('button', {
    class: 'btn primary', type: 'button',
    onclick: async () => {
      save.disabled = true;
      try {
        await B.db.set('game/rewards', { rows: normalizeRewards(rows), updatedAt: Date.now() });
        dirty = false; status.textContent = 'Guardado ✓'; status.classList.remove('warn');
        toast('Tabla de niveles guardada. Ya aplica a todos los personajes.', { icon: 'check' });
      } catch (e) { toast('No se pudo guardar: ' + e.message, { kind: 'error' }); }
      save.disabled = false;
    },
  }, icon('check', 18), ' Guardar tabla');
  const reset = h('button', {
    class: 'btn', type: 'button',
    onclick: async () => {
      if (!(await confirmBox('Se vuelve a la tabla original que vino con la página. No se guarda hasta que pulses “Guardar tabla”.', { ok: 'Restaurar', title: 'Valores originales' }))) return;
      rows = DEFAULT_REWARDS.map((r) => ({ ...r }));
      build(); markDirty();
    },
  }, 'Restaurar valores originales');

  return h('div', null,
    pageTitle('Niveles', 'Qué gana cada personaje al subir de nivel. Edita lo que quieras: se aplica a todos al instante.'),
    h('section', { class: 'card' },
      h('h2', null, icon('star', 20), ' Cómo funciona'),
      h('ul', { class: 'help-list' },
        h('li', null, h('b', null, 'PG máx.: '), 'se suman a la vida máxima del personaje. Al subirle el nivel en Sesión, su vida actual sube lo mismo.'),
        h('li', null, h('b', null, 'Habilidad extra: '), 'le deja elegir una habilidad más (de las de su Familia).'),
        h('li', null, h('b', null, '+Característica: '), 'puntos que tú repartes en Sesión → Progreso del personaje → Bono de características.'),
        h('li', null, h('b', null, 'Competencia: '), 'sube el bono que suman sus habilidades (empieza en +2).'),
        h('li', null, h('b', null, 'Elección de truco: '), 'ese nivel gana una elección: aprender un truco nuevo (máximo 6) o mejorar uno que ya tiene.'),
        h('li', null, 'Los niveles 1 a 3 no dan premios: todos empiezan en el nivel 3.'))),
    h('section', { class: 'card' }, holder,
      h('div', { class: 'savebar inline' }, status, reset, save)));
}
