import { ICONS } from './icons.js';

const DEFERRED = ['value', 'checked', 'disabled', 'selected', 'readOnly', 'indeterminate'];

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  const deferred = [];
  if (attrs) {
    for (const k of Object.keys(attrs)) {
      const v = attrs[k];
      if (v === undefined || v === null) continue;
      if (DEFERRED.includes(k)) { deferred.push([k, v]); continue; }
      if (v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') { if (typeof v === 'string') el.style.cssText = v; else Object.assign(el.style, v); }
      else if (k === 'html') el.innerHTML = v;
      else if (k.length > 2 && k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  append(el, kids);
  deferred.forEach(([k, v]) => { el[k] = v; });
  return el;
}

function append(el, kids) {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) append(el, k);
    else el.append(k.nodeType ? k : document.createTextNode(String(k)));
  }
}

export function icon(name, size = 20) {
  size = Math.round(size * 1.22); // iconos más grandes en toda la página
  const s = h('span', { class: 'ico', style: { width: size + 'px', height: size + 'px' } });
  s.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.star}</svg>`;
  return s;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };

// Texto sencillo con formato: ## subtítulo, - lista, **negrita**, líneas en blanco = párrafos.
export function richText(str) {
  const box = h('div', { class: 'rich' });
  const inline = (t) => {
    const frag = document.createDocumentFragment();
    t.split(/(\*\*[^*]+\*\*)/g).forEach((p) => {
      if (/^\*\*[^*]+\*\*$/.test(p)) frag.append(h('strong', null, p.slice(2, -2)));
      else if (p) frag.append(document.createTextNode(p));
    });
    return frag;
  };
  let list = null;
  String(str || '').split('\n').forEach((line) => {
    const t = line.trimEnd();
    if (/^\s*[-•]\s+/.test(t)) {
      if (!list) { list = h('ul'); box.append(list); }
      list.append(h('li', null, inline(t.replace(/^\s*[-•]\s+/, ''))));
      return;
    }
    list = null;
    if (!t.trim()) return;
    if (t.startsWith('## ')) box.append(h('h4', null, t.slice(3)));
    else if (t.startsWith('# ')) box.append(h('h3', null, t.slice(2)));
    else if (t.startsWith('| ')) {
      let tbl = box.lastChild && box.lastChild.classList && box.lastChild.classList.contains('rt') ? box.lastChild : null;
      if (!tbl) { tbl = h('table', { class: 'rt' }); box.append(tbl); }
      const cells = t.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.every((c) => /^-+$/.test(c))) return;
      const first = !tbl.firstChild;
      tbl.append(h('tr', null, cells.map((c) => h(first ? 'th' : 'td', null, inline(c)))));
    } else box.append(h('p', null, inline(t)));
  });
  return box;
}

// ---------- toasts ----------
export function toast(msg, opts = {}) {
  let root = document.getElementById('toasts');
  if (!root) { root = h('div', { id: 'toasts' }); document.body.append(root); }
  const t = h('div', { class: 'toast ' + (opts.kind || '') },
    opts.icon ? icon(opts.icon, 22) : null,
    h('div', { class: 'toast-body' }, opts.title ? h('strong', null, opts.title) : null, msg ? h('span', null, msg) : null),
    opts.onClick ? null : null);
  if (opts.onClick) { t.classList.add('clickable'); t.addEventListener('click', () => { opts.onClick(); t.remove(); }); }
  root.append(t);
  requestAnimationFrame(() => t.classList.add('in'));
  const ms = opts.ms === undefined ? 4500 : opts.ms;
  if (ms) setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 400); }, ms);
  return t;
}

// ---------- modal ----------
export function modal({ title, body, buttons, wide }) {
  return new Promise((resolve) => {
    const close = (v) => { back.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') close(null); };
    const btns = (buttons || [{ label: 'Cerrar', value: true, primary: true }]).map((b) =>
      h('button', {
        class: 'btn ' + (b.primary ? 'primary' : '') + (b.danger ? ' danger' : ''), type: 'button',
        onclick: async () => {
          if (b.onClick) { const r = await b.onClick(); if (r === false) return; close(r === undefined ? b.value : r); }
          else close(b.value);
        },
      }, b.label));
    const back = h('div', { class: 'modal-back', onclick: (e) => { if (e.target === back) close(null); } },
      h('div', { class: 'modal' + (wide ? ' wide' : ''), role: 'dialog' },
        h('div', { class: 'modal-head' }, h('h3', null, title || ''), h('button', { class: 'icon-btn', type: 'button', onclick: () => close(null), 'aria-label': 'Cerrar' }, icon('x', 18))),
        h('div', { class: 'modal-body' }, body),
        h('div', { class: 'modal-foot' }, btns)));
    document.body.append(back);
    document.addEventListener('keydown', onKey);
    const first = back.querySelector('input,select,textarea');
    if (first) first.focus();
  });
}

export async function confirmBox(msg, { ok = 'Aceptar', danger = false, title = 'Confirmar' } = {}) {
  const r = await modal({
    title, body: h('p', { style: 'white-space:pre-line' }, msg),
    buttons: [{ label: 'Cancelar', value: false }, { label: ok, value: true, primary: !danger, danger }],
  });
  return r === true;
}

// ---------- componentes pequeños ----------
export function field(label, input, hint) {
  return h('label', { class: 'field' }, h('span', { class: 'lbl' }, label), input, hint ? h('small', { class: 'hint' }, hint) : null);
}

export function stepper(value, { min = 0, max = 99, onChange, step = 1, disabled = false }) {
  const v = Number(value) || 0;
  return h('span', { class: 'stepper' },
    h('button', { type: 'button', class: 'icon-btn', disabled: disabled || v <= min, onclick: () => onChange(Math.max(min, v - step)), 'aria-label': 'Menos' }, icon('minus', 14)),
    h('b', null, String(v)),
    h('button', { type: 'button', class: 'icon-btn', disabled: disabled || v >= max, onclick: () => onChange(Math.min(max, v + step)), 'aria-label': 'Más' }, icon('plus', 14)));
}

export function pips(value, max, { onSet, cls = '' } = {}) {
  const box = h('span', { class: 'pips ' + cls });
  for (let i = 1; i <= max; i++) {
    const on = i <= value;
    const el = h(onSet ? 'button' : 'span', { class: 'pip' + (on ? ' on' : ''), type: onSet ? 'button' : null, onclick: onSet ? () => onSet(i === value ? i - 1 : i) : null, 'aria-label': 'Nivel ' + i });
    box.append(el);
  }
  return box;
}

export function meter(value, max, label) {
  const pct = max ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return h('div', { class: 'meter', title: label || '' },
    h('div', { class: 'meter-fill', style: { width: pct + '%' } }),
    h('span', { class: 'meter-txt' }, label || `${value}/${max}`));
}

export function avatar(c, size = 56) {
  size = Math.round(size * 1.18);
  const d = Number(c && c.district) || 0;
  const el = h('div', { class: 'avatar', 'data-district': d || null, style: { width: size + 'px', height: size + 'px' } });
  if (c && c.photo) el.append(h('img', { src: c.photo, alt: c.name || '' }));
  else el.append(icon('user', Math.round(size * 0.55)));
  return el;
}
