// Hoja de personaje (jugador, DM y solo lectura). Una sola pieza para todos.
import { h, icon, field, toast } from '../ui/dom.js';
import { B } from '../store/backend.js';
import { S } from '../state.js';
import { resizePhoto } from '../ui/photo.js';
import {
  ATTRS, ARRAY_STD, modOf, fmtMod, PROF, SKILLS, FAMILIAS, FAMILIA_NAMES, TRUCOS, TRUCO_MEJORA, DISTRITOS,
  GENEROS, effSaves, hpMaxOf, familiaOf,
  BASE_TRICKS, MAX_TRICKS, levelOf, isUp, baseTrick, upTrick, trickLevel, trickPool, nextUnlock, trickProgress,
  attrTotal, attrBonusOf, profOf, skillPicksOf, gainsAt, nextTrickLevel, rewardRow, rewardText,
} from '../data/game.js';

const PLAYER_KEYS = ['name', 'alias', 'age', 'gender', 'district', 'gamesYear', 'oficio', 'appearance', 'voice',
  'photo', 'attrs', 'skills', 'tricks', 'history', 'relations', 'updatedAt'];
const DM_KEYS = [...PLAYER_KEYS, 'familia', 'hpMaxOverride', 'faction', 'isTribute', 'playerVisible', 'locked',
  'styleName', 'styleTrait', 'styleFlaw', 'saves'];

// replaceChildren escribe la palabra "null" si le llega un null: este ayudante los descarta.
const put = (el, ...kids) => el.replaceChildren(...kids.filter(Boolean));
const clone = (o) => JSON.parse(JSON.stringify(o));

/**
 * mode: 'player' (edita lo suyo), 'dm' (edita todo), 'view' (solo lectura)
 */
export function sheetView(char, mode, { onSaved } = {}) {
  const d = clone(char);
  d.attrs = d.attrs || {}; d.skills = d.skills || {}; d.saves = d.saves || {};
  d.tricks = d.tricks || []; d.relations = d.relations || {};
  d.attrBonus = d.attrBonus || {}; d.extraTricks = d.extraTricks || [];
  const dm = mode === 'dm';
  const me = mode === 'player'; // el jugador lee en segunda persona; el DM y los demás, en tercera
  const tx = (mine, other) => (me ? mine : other);
  const ro = mode === 'view' || (mode === 'player' && !!char.locked);
  let isDirty = false;

  const root = h('div', { class: 'sheet', 'data-district': d.district || null });
  const statusMsg = h('span', { class: 'save-status' });
  const markDirty = () => {
    isDirty = true;
    statusMsg.textContent = 'Cambios sin guardar';
    statusMsg.classList.add('warn');
    drawChecklist();
  };
  const setDistrictTheme = () => {
    root.setAttribute('data-district', d.district || '');
    if (mode === 'player') { if (d.district) document.body.setAttribute('data-district', d.district); else document.body.removeAttribute('data-district'); }
  };

  // ---------- cabecera ----------
  const photoImg = () => (d.photo ? h('img', { src: d.photo, alt: '' }) : icon('user', 56));
  const photoBox = h('div', { class: 'sheet-photo' }, photoImg());
  const fileIn = h('input', {
    type: 'file', accept: 'image/*', hidden: true,
    onchange: async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { d.photo = await resizePhoto(f); photoBox.replaceChildren(photoImg()); markDirty(); }
      catch (err) { toast(err.message, { kind: 'error' }); }
    },
  });
  const photoBtn = ro ? null : h('button', { type: 'button', class: 'btn small', onclick: () => fileIn.click() }, icon('camera', 16), ' Foto');

  const notices = h('div');
  if (mode === 'player' && char.locked) notices.append(h('div', { class: 'notice' }, icon('lock', 18), ' Tu DM bloqueó esta hoja. Si necesitas un cambio, pídeselo.'));

  // ---------- identidad ----------
  const bind = (key, type = 'text', extra = {}) => h('input', {
    type, value: d[key] ?? '', disabled: ro, ...extra,
    oninput: (e) => { d[key] = type === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value; markDirty(); },
  });
  const bindArea = (key, rows = 3, ph = '') => h('textarea', {
    rows, placeholder: ph, disabled: ro, value: d[key] ?? '',
    oninput: (e) => { d[key] = e.target.value; markDirty(); },
  });

  const districtSel = h('select', {
    disabled: ro, onchange: (e) => { d.district = Number(e.target.value) || 0; setDistrictTheme(); drawDerived(); markDirty(); },
  }, h('option', { value: '' }, '— elige —'),
    DISTRITOS.slice(1).map((x) => h('option', { value: x.n, selected: Number(d.district) === x.n }, `Distrito ${x.n} · ${x.name}`)));

  const genderList = h('datalist', { id: 'dl-gender' }, GENEROS.map((g) => h('option', { value: g })));

  let familiaCtl;
  if (dm) {
    familiaCtl = h('select', {
      onchange: (e) => { d.familia = e.target.value || null; drawStats(); drawTricks(); drawDerived(); markDirty(); },
    }, h('option', { value: '' }, '— sin familia —'),
      FAMILIA_NAMES.map((n) => h('option', { value: n, selected: d.familia === n }, `${n} (${FAMILIAS[n].ejemplos})`)));
  } else {
    familiaCtl = h('div', { class: 'readonly-box' }, d.familia ? d.familia : 'Pendiente: la dicta el DM');
  }

  const identity = h('section', { class: 'card' },
    h('h2', null, icon('laurel', 20), ' Identidad'),
    h('div', { class: 'identity-grid' },
      h('div', { class: 'photo-col' }, photoBox, photoBtn, fileIn),
      h('div', { class: 'form-grid' },
        field('Nombre', bind('name')),
        field('Apodo en la arena', bind('alias')),
        field('Edad', bind('age', 'number', { min: 12, max: 99 })),
        field('Género', bind('gender', 'text', { list: 'dl-gender', placeholder: 'Escríbelo como quieras' })),
        field('Distrito', districtSel),
        field(tx('Año de tus Juegos', 'Año de sus Juegos'), bind('gamesYear')),
        field('Oficio', bind('oficio', 'text', { placeholder: 'Minero, médica de barco, estilista…' }), tx('Qué hacías en tu distrito.', 'Qué hacía en su distrito.')),
        field('Familia de oficio', familiaCtl, dm ? 'La eliges tú. Define habilidades, salvaciones, vida y trucos.' : tx('Se usa para tus habilidades, vida y trucos.', 'Define sus habilidades, vida y trucos.')),
      ),
    ),
    genderList,
    h('div', { class: 'form-grid wide' },
      field('Apariencia', bindArea('appearance', 3, tx('Cuerpo, rostro, lo que siempre llevas', 'Cuerpo, rostro, lo que siempre lleva')), tx('Esto también decide qué tan fuerte o ágil te ve el DM.', 'Ayuda a decidir qué tan fuerte o ágil se ve.')),
      field('Voz y presencia', bindArea('voice', 3, tx('Cómo hablas, cómo te mueves', 'Cómo habla, cómo se mueve'))),
    ),
  );

  // ---------- características + salvaciones + habilidades ----------
  const statsBox = h('div', { class: 'attr-grid' });
  const statsHelp = h('div', { class: 'help-row' });
  function drawStats() {
    const f = familiaOf(d);
    const chosen = SKILLS.filter((s) => d.skills[s.n] && (dm || (f && f.skills.includes(s.n)))).length;
    const pickN = skillPicksOf(d); const prof = profOf(d);
    const saves = effSaves(d);
    put(statsHelp, 
      h('span', null, h('b', null, 'Bono de competencia: '), `+${prof}`),
      h('span', null, h('b', null, 'Habilidades elegidas: '), f && !dm ? `${chosen} de ${pickN}` : String(chosen)),
      mode === 'player' ? h('span', { class: 'muted' }, 'Reparte 15, 14, 13, 12, 10 y 8, uno en cada característica. Después elige tus habilidades: solo ves las de tu Familia.') : null,
      h('span', { class: 'mod-table muted' }, 'Valor → Mod:  8 = −1 · 10 = 0 · 12-13 = +1 · 14-15 = +2'),
    );
    statsBox.replaceChildren(...ATTRS.map((a) => {
      const val = d.attrs[a.k];
      const bonus = attrBonusOf(d, a.k);
      const total = attrTotal(d, a.k);
      const mod = total != null ? modOf(total) : null;
      const usedElsewhere = new Set(Object.entries(d.attrs).filter(([k, v]) => k !== a.k && v != null).map(([, v]) => v));
      let ctl;
      if (dm) {
        ctl = h('input', {
          type: 'number', min: 1, max: 30, class: 'num', value: val ?? '', disabled: ro,
          onchange: (e) => { d.attrs[a.k] = e.target.value === '' ? null : Number(e.target.value); drawStats(); drawDerived(); markDirty(); },
        });
      } else {
        ctl = h('select', {
          disabled: ro, class: 'num',
          onchange: (e) => { d.attrs[a.k] = e.target.value === '' ? null : Number(e.target.value); drawStats(); drawDerived(); markDirty(); },
        }, h('option', { value: '' }, '—'),
          ARRAY_STD.filter((v) => !usedElsewhere.has(v) || v === val).map((v) => h('option', { value: v, selected: v === val }, String(v))));
      }
      const saveBox = h('label', { class: 'check save-check', title: f && f.saves.includes(a.k) ? tx('Por tu Familia', 'Por su Familia') : '' },
        h('input', {
          type: 'checkbox', checked: !!saves[a.k], disabled: ro || !dm || (f && f.saves.includes(a.k)),
          onchange: (e) => { d.saves[a.k] = e.target.checked; drawStats(); markDirty(); },
        }), 'Salvación');
      const skills = SKILLS.filter((s) => s.a === a.k && (dm || (f && f.skills.includes(s.n)))).map((s) => {
        const on = !!d.skills[s.n];
        const allowed = dm || (f && f.skills.includes(s.n));
        const full = !dm && f && chosen >= pickN;
        const disabled = ro || (!on && (!allowed || full));
        return h('label', { class: 'check skill' + (on ? ' on' : '') + (!allowed && !dm ? ' off' : ''), title: s.d },
          h('input', {
            type: 'checkbox', checked: on, disabled,
            onchange: (e) => { d.skills[s.n] = e.target.checked; drawStats(); markDirty(); },
          }), h('span', null, s.n), on ? h('em', null, fmtMod((mod ?? 0) + prof)) : null);
      });
      const bonusCtl = bonus ? h('span', { class: 'bonus-chip', title: 'Mejora que da el DM' }, icon('star', 14), ` +${bonus} del DM${total != null ? ` · total ${total}` : ''}`) : null;
      return h('div', { class: 'attr-card' },
        h('div', { class: 'attr-head' },
          h('span', { class: 'attr-ico' }, icon(a.i || 'star', 22)),
          h('div', null, h('b', { class: 'sigla' }, a.k), h('small', null, a.n)),
          ctl, h('div', { class: 'mod' + (mod == null ? ' empty' : '') }, mod == null ? '—' : fmtMod(mod))),
        h('p', { class: 'attr-desc' }, a.d),
        bonusCtl,
        saveBox,
        skills.length ? h('div', { class: 'skills' }, skills) : h('p', { class: 'muted small' }, dm ? 'Sin habilidades propias.' : f ? tx('Tu Familia no usa habilidades de esta característica.', 'Su Familia no usa habilidades de esta característica.') : tx('Verás aquí tus habilidades cuando tengas Familia.', 'Aún sin Familia.')));
    }));
  }

  const stats = h('section', { class: 'card' },
    h('h2', null, icon('dice', 20), ' Características, salvaciones y habilidades'),
    h('p', { class: 'muted' }, me
      ? 'Las HABILIDADES son en qué eres bueno de forma permanente: si la tienes marcada, sumas +2 cada vez que la tiras (Sigilo, Medicina, Persuasión…). Eliges 4 de las que ofrece tu Familia (más una por cada premio de nivel). La SALVACIÓN de cada característica aparece siempre; las dos de tu Familia ya vienen marcadas.'
      : dm
        ? 'Aquí marcas sus habilidades y salvaciones. Cada habilidad marcada suma +2. El jugador solo ve las de su Familia y elige 4; tú puedes marcar las que quieras. Las dos salvaciones de su Familia vienen marcadas solas.'
        : 'Cada habilidad marcada suma +2. Las salvaciones de su Familia vienen marcadas.'),
    statsHelp, statsBox);

  // Si aún no tiene Familia, el jugador ve qué ofrece cada una.
  const famPreview = (!me || familiaOf(d)) ? null : h('section', { class: 'card' },
    h('h2', null, icon('list', 20), ' Las Familias de oficio'),
    h('p', { class: 'muted' }, 'Tu DM te asignará una Familia según tu oficio. Mientras tanto, esto es lo que ofrece cada una: 4 habilidades a elegir y 3 trucos a elegir.'),
    h('div', { class: 'fam-grid' }, FAMILIA_NAMES.map((n) => {
      const x = FAMILIAS[n];
      return h('details', { class: 'fam' },
        h('summary', null, h('b', null, n), h('small', null, ` · ${x.ejemplos}`)),
        h('p', null, h('b', null, 'Salvaciones: '), x.saves.join(', ')),
        h('p', null, h('b', null, `Habilidades (eliges ${x.pick}): `), x.skills.join(', ')),
        h('p', null, h('b', null, 'Trucos (eliges 3): '), x.tricks.join(', ')));
    })));

  const gainsLine = (c) => { const g = gainsAt(levelOf(c)); const p = []; if (g.hp) p.push(`+${g.hp} PG`); if (g.skills) p.push(`+${g.skills} habilidad`); if (g.attr) p.push(`+${g.attr} caract.`); if (g.prof) p.push(`comp. +${g.prof}`); return p.join(' · '); };

  // ---------- números fijos ----------
  const derivedBox = h('div', { class: 'derived' });
  function drawDerived() {
    const hp = hpMaxOf(d);
    const dist = DISTRITOS[Number(d.district)];
    put(derivedBox, 
      h('div', { class: 'stat' }, icon('heart', 26), h('small', null, 'PG máximos'), h('b', null, hp == null ? '—' : String(hp)), h('em', null, hp == null ? 'Cuando el DM te dé Familia' : '')),
      h('div', { class: 'stat' }, icon('star', 26), h('small', null, 'Bono de competencia'), h('b', null, `+${profOf(d)}`), profOf(d) > 2 ? h('em', null, 'Mejorado por nivel') : null),
      h('div', { class: 'stat' }, icon('crown', 26), h('small', null, 'Nivel'), h('b', null, String(levelOf(d))), h('em', null, dm ? 'Se cambia en Sesión' : 'Lo sube el DM'), levelOf(d) > 3 ? h('small', { class: 'gains' }, gainsLine(d)) : null),
      h('div', { class: 'stat wide' }, icon(dist ? dist.icon : 'laurel', 34), h('div', null, h('small', null, dist ? `Rasgo del Distrito ${dist.n} · ${dist.name}` : 'Rasgo de distrito'),
        h('b', { class: 'trait' }, dist ? dist.rasgo : tx('Elige tu distrito.', 'Sin distrito.')))),
    );
  }
  const fixed = h('section', { class: 'card' },
    h('h2', null, icon('shield', 20), ' Números fijos y distrito'), derivedBox);

  // ---------- trucos ----------
  const tricksBox = h('div', { class: 'tricks' });
  // Lo ya guardado no se puede desaprender, salvo que el DM lo permita (campo trickSwap en Sesión).
  const savedAll = new Set(char.tricks || []);
  const savedBase = new Set((char.tricks || []).map(baseTrick));
  const swapOk = dm || !!char.trickSwap;
  function trickCard(t, { learned, canLearn, canUp }) {
    const name = baseTrick(t); const up = isUp(t); const lv = trickLevel(name);
    const locked = !swapOk && savedBase.has(name);                // truco ya aprendido y guardado
    const upLocked = !swapOk && savedAll.has(upTrick(name));     // mejora ya guardada
    const toggle = (e) => {
      if (locked) { e.target.checked = true; return; }
      const on = e.target.checked;
      if (on) d.tricks = [...d.tricks, name];
      else d.tricks = d.tricks.filter((x) => baseTrick(x) !== name);
      drawTricks(); markDirty();
    };
    const setUp = (v) => { if (!v && upLocked) return; d.tricks = d.tricks.map((x) => (baseTrick(x) === name ? (v ? upTrick(name) : name) : x)); drawTricks(); markDirty(); };
    return h('label', { class: 'trick' + (learned ? ' on' : '') + (up ? ' up' : '') },
      h('input', { type: 'checkbox', checked: learned, disabled: ro || locked || (!learned && !canLearn), onchange: toggle, 'aria-label': name }),
      h('div', null,
        h('b', null, name, up ? h('span', { class: 'up-mark', title: 'Mejorado' }, ' ★') : null, lv > 3 ? h('span', { class: 'lv-tag' }, `Nivel ${lv}`) : null),
        h('small', null, TRUCOS[name] || ''),
        up ? h('em', { class: 'up-text' }, `★ Mejorado: ${TRUCO_MEJORA[name] || ''}`) : null,
        locked && me ? h('small', { class: 'lock-note' }, icon('lock', 12), ' Ya lo aprendiste. Solo el DM puede permitirte cambiarlo.') : null,
        learned && !ro ? h('div', { class: 'trick-actions' },
          up
            ? (upLocked ? null : h('button', { type: 'button', class: 'btn tiny ghost', onclick: () => setUp(false) }, 'Quitar mejora'))
            : h('button', { type: 'button', class: 'btn tiny', disabled: !canUp, title: canUp ? '' : 'No te queda una elección de nivel', onclick: () => setUp(true) }, icon('star', 12), ' Mejorar')) : null));
  }
  function drawTricks() {
    const f = familiaOf(d);
    const lvl = levelOf(d);
    const learnedBases = d.tricks.map(baseTrick);
    const pool = f ? trickPool(f, lvl) : (dm ? Object.keys(TRUCOS) : []);
    const list = [...pool, ...learnedBases.filter((n) => !pool.includes(n))];
    if (!list.length) {
      put(tricksBox, h('p', { class: 'muted' }, tx('Cuando el DM te asigne Familia verás aquí tus trucos para elegir (arriba tienes la lista de todas las Familias).', 'Aún sin Familia: asígnala arriba y aquí verás sus trucos.')));
      return;
    }
    const pr = trickProgress(d);
    const freeBase = d.tricks.length < BASE_TRICKS;
    const canLearn = dm || freeBase || (pr.left > 0 && d.tricks.length < MAX_TRICKS);
    const canUp = dm || pr.left > 0;
    const next = f ? nextUnlock(f, lvl) : null;
    const resumen = dm
      ? h('p', { class: 'muted' }, `Nivel ${lvl} (lo cambias en la pestaña Sesión) · Trucos: ${d.tricks.length}. Aquí puedes marcar los que quieras; el jugador llega a un máximo de ${MAX_TRICKS} y, en los niveles con elección de truco (tabla de la pestaña Niveles), elige entre uno nuevo o mejorar uno.`)
      : !me ? h('p', { class: 'muted' }, `Nivel ${lvl} · Trucos: ${d.tricks.length} de ${MAX_TRICKS}.`)
      : h('div', { class: 'trick-summary' },
        h('span', { class: 'badge gold' }, `Nivel ${lvl}`),
        h('span', null, freeBase ? ` Elige ${BASE_TRICKS - d.tricks.length} truco${BASE_TRICKS - d.tricks.length === 1 ? '' : 's'} para empezar.` : ` Trucos aprendidos: ${d.tricks.length} de ${MAX_TRICKS}.`),
        pr.picks > 0 ? h('span', { class: pr.left > 0 ? 'good' : 'muted' }, pr.left > 0 ? ` · Tienes ${pr.left} elección${pr.left === 1 ? '' : 'es'} de nivel: aprende un truco nuevo O mejora uno (no las dos).` : ` · Ya usaste tus ${pr.picks} elección${pr.picks === 1 ? '' : 'es'} de nivel.`) : h('span', { class: 'muted' }, ' · ' + (nextTrickLevel(lvl) ? `Al nivel ${nextTrickLevel(lvl)} podrás aprender uno nuevo o mejorar uno.` : 'Ya no hay más elecciones de truco.')));
    put(tricksBox, 
      resumen,
      h('div', { class: 'trick-grid' }, list.map((t) => {
        const entry = d.tricks.find((x) => baseTrick(x) === t);
        return trickCard(entry || t, { learned: !!entry, canLearn, canUp });
      })),
      next && !dm ? h('p', { class: 'muted small' }, icon('lock', 14), ` Se desbloquean más trucos al llegar al nivel ${next}.`) : null);
  }
  const extraBox = h('div', { class: 'extra-tricks' });
  function drawExtra() {
    const items = d.extraTricks;
    const rows = items.map((x) => h('div', { class: 'trick on extra' },
      h('span', { class: 'extra-ico' }, icon('torch', 20)),
      h('div', null, h('b', null, x.name), x.origin ? h('span', { class: 'lv-tag' }, x.origin) : null, h('small', null, x.desc || '')),
      null));
    put(extraBox, ...rows);
    extraSection.hidden = !items.length;
  }
  const tricks = h('section', { class: 'card' },
    h('h2', null, icon('flame', 20), ' Oficio y Trucos de Arena'),
    h('p', { class: 'muted' }, tx('Los TRUCOS son poderes activos, distintos de las habilidades: cada uno se usa una vez por descanso corto y lo que gastes se marca en la pestaña Sesión. Empiezas con 3 y, en ciertos niveles (el DM te avisa), eliges entre aprender uno nuevo (máximo 6) o mejorar uno que ya tienes. Lo que ya guardaste no se puede desaprender, salvo que el DM lo permita.', 'Los TRUCOS son poderes activos, distintos de las habilidades: cada uno se usa una vez por descanso corto. Empieza con 3 y, en ciertos niveles, elige entre aprender uno nuevo (máximo 6) o mejorar uno.')),
    tricksBox);
  const extraSection = h('section', { class: 'card' },
    h('h2', null, icon('torch', 20), ' Trucos especiales'),
    h('p', { class: 'muted' }, dm ? 'Trucos únicos que concedes tú (por ejemplo, enseñados por un NPC). No cuentan dentro de sus 6. Los concedes y quitas en la pestaña Sesión.' : tx('Cosas que aprendiste de alguien en la arena. No cuentan dentro de tus 6 trucos.', 'Cosas que aprendió de alguien en la arena. No cuentan dentro de sus 6 trucos.')),
    extraBox);

  // ---------- estilo de victoria ----------
  const styleBox = h('section', { class: 'card' },
    h('h2', null, icon('star', 20), ' Estilo de victoria'),
    d.styleName
      ? h('div', { class: 'style-box' }, h('b', null, d.styleName), h('p', null, h('span', { class: 'good' }, 'Rasgo: '), d.styleTrait || '—'), h('p', null, h('span', { class: 'bad' }, 'Defecto: '), d.styleFlaw || '—'))
      : h('p', { class: 'muted' }, dm ? 'Aún sin estilo: asígnalo más abajo, en Controles del DM.' : tx('Lo anota el DM después de leer tu historia. Tú solo cuentas cómo ganaste.', 'Aún sin definir.')));

  // ---------- historia y relaciones ----------
  const relInput = (k, label) => field(label, h('input', {
    type: 'text', value: d.relations[k] ?? '', disabled: ro,
    oninput: (e) => { d.relations[k] = e.target.value; markDirty(); },
  }));
  const story = h('section', { class: 'card' },
    h('h2', null, icon('book', 20), tx(' Tu historia oficial', ' Historia oficial')),
    h('p', { class: 'muted' }, tx('Lo que el Capitolio transmitió de tus Juegos. La verdad va en la pestaña “Historia secreta”.', 'Lo que el Capitolio transmitió de sus Juegos. La verdad está en la pestaña “Historia del jugador”.')),
    h('textarea', { rows: 6, disabled: ro, value: d.history ?? '', oninput: (e) => { d.history = e.target.value; markDirty(); } }),
    h('h3', null, 'Relaciones'),
    h('div', { class: 'form-grid' },
      relInput('admira', tx('Admiras a', 'Admira a')), relInput('odia', tx('Odias a', 'Odia a')),
      relInput('leDebe', tx('Le debes un favor a', 'Debe un favor a')), relInput('teDebe', tx('Te debe un favor', 'Le deben un favor'))));

  // ---------- controles del DM ----------
  let dmPanel = null;
  if (dm) {
    const cat = S.catalog;
    const estilos = (cat && cat.estilos) || [];
    const sName = h('input', { type: 'text', value: d.styleName ?? '', oninput: (e) => { d.styleName = e.target.value; markDirty(); } });
    const sTrait = h('input', { type: 'text', value: d.styleTrait ?? '', oninput: (e) => { d.styleTrait = e.target.value; markDirty(); } });
    const sFlaw = h('input', { type: 'text', value: d.styleFlaw ?? '', oninput: (e) => { d.styleFlaw = e.target.value; markDirty(); } });
    const styleSel = estilos.length ? h('select', {
      onchange: (e) => {
        const s = estilos[Number(e.target.value)]; if (!s) return;
        d.styleName = s.nombre; d.styleTrait = s.rasgo; d.styleFlaw = s.defecto;
        sName.value = s.nombre; sTrait.value = s.rasgo; sFlaw.value = s.defecto; markDirty();
      },
    }, h('option', { value: '' }, '— asignar desde la tabla —'), estilos.map((s, i) => h('option', { value: i }, s.nombre))) : h('small', { class: 'muted' }, 'Importa tu contenido privado (pestaña Manual) para tener la tabla de estilos.');

    dmPanel = h('section', { class: 'card dm-panel' },
      h('h2', null, icon('crown', 20), ' Controles del DM'),
      h('div', { class: 'form-grid' },
        field('Bando / tipo', h('input', { type: 'text', list: 'dl-faction', value: d.faction ?? '', oninput: (e) => { d.faction = e.target.value; markDirty(); } }), 'Escribe lo que quieras: Capitolio, Rebelde, Agente de la Paz…'),
        field('PG máximos (anular)', h('input', { type: 'number', value: d.hpMaxOverride ?? '', placeholder: 'Automático', onchange: (e) => { d.hpMaxOverride = e.target.value === '' ? null : Number(e.target.value); drawDerived(); markDirty(); } })),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!d.isTribute, onchange: (e) => { d.isTribute = e.target.checked; markDirty(); } }), 'Es tributo (tiene vida, sed, heridas y mochila; suena cañón al caer)'),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!d.playerVisible, disabled: d.kind === 'pj', onchange: (e) => { d.playerVisible = e.target.checked; markDirty(); } }), 'Visible para los jugadores en “La mesa”'),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!d.locked, onchange: (e) => { d.locked = e.target.checked; markDirty(); } }), 'Bloquear hoja (el jugador ya no puede editarla)'),
      ),
      h('h3', null, 'Estilo de victoria'),
      h('div', { class: 'form-grid' }, field('Tabla', styleSel), field('Estilo', sName), field('Rasgo', sTrait), field('Defecto', sFlaw)),
    );
  }

  // ---------- checklist ----------
  const checklist = h('div', { class: 'checklist' });
  function missing() {
    const m = [];
    const f = familiaOf(d);
    if (!d.name) m.push('nombre');
    if (!d.district) m.push('distrito');
    if (!d.oficio) m.push('oficio');
    if (ATTRS.some((a) => d.attrs[a.k] == null)) m.push('las 6 características');
    if (!d.history) m.push('historia oficial');
    if (!f) m.push('Familia (la dicta el DM)');
    else {
      if (SKILLS.filter((s) => d.skills[s.n] && f.skills.includes(s.n)).length !== skillPicksOf(d)) m.push(`${skillPicksOf(d)} habilidades`);
      if (d.tricks.length < BASE_TRICKS) m.push(`${BASE_TRICKS} trucos`);
    }
    return m;
  }
  function drawChecklist() {
    if (mode !== 'player') { checklist.replaceChildren(); return; }
    const m = missing();
    checklist.replaceChildren(m.length
      ? h('div', { class: 'notice soft' }, icon('list', 16), ' Falta: ' + m.join(', ') + '.')
      : h('div', { class: 'notice ok' }, icon('check', 16), ' Tu hoja está completa.'));
  }

  // ---------- guardar ----------
  async function save(btn) {
    if (!d.name || !String(d.name).trim()) { toast('Escribe el nombre del personaje.', { kind: 'error' }); return; }
    const vals = Object.values(d.attrs).filter((v) => v != null);
    if (!dm && new Set(vals).size !== vals.length) { toast('Los valores de características no pueden repetirse.', { kind: 'error' }); return; }
    const patch = {};
    (dm ? DM_KEYS : PLAYER_KEYS).forEach((k) => { patch[k] = d[k] === undefined ? null : d[k]; });
    patch.updatedAt = Date.now();
    if (btn) btn.disabled = true;
    try {
      await B.db.update('characters/' + char.id, patch);
      isDirty = false;
      statusMsg.textContent = 'Guardado ✓'; statusMsg.classList.remove('warn');
      toast('Hoja guardada.', { icon: 'check' });
      if (onSaved) onSaved();
    } catch (e) {
      console.error(e);
      toast('No se pudo guardar: ' + (e.message || e.code), { kind: 'error', ms: 7000 });
    } finally { if (btn) btn.disabled = false; }
  }
  const saveBtn = h('button', { type: 'button', class: 'btn primary', onclick: () => save(saveBtn) }, icon('check', 18), ' Guardar hoja');
  const bar = ro ? null : h('div', { class: 'savebar' }, statusMsg, saveBtn);

  root.append(...[notices, identity, famPreview, stats, fixed, tricks, extraSection, styleBox, story, dmPanel, checklist, bar].filter(Boolean));
  drawStats(); drawDerived(); drawTricks(); drawExtra(); drawChecklist();
  root.isDirty = () => isDirty;
  return root;
}
