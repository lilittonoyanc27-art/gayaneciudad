// Interfaz: HUD, avisos, ventanas modales, minimapa, velocímetro
import { es, T } from '../core/i18n.js';
import { state, level, on } from '../core/save.js';
import { sfx } from '../core/audio.js';
import { setBlocked } from '../core/input.js';
import { LINES, roadW, BLOCKS, blockBounds, SPECIAL_BLOCKS, LOCS, HALF, CIRCUIT, BUS_STOPS } from '../world/layout.js';
import { G } from './G.js';

export const $ = (s, r = document) => r.querySelector(s);
export function h(tag, attrs = {}, html = '') { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); } if (html) e.innerHTML = html; return e; }

export function initUI() {
  updateStats();
  on('stats', updateStats);
  on('reward', r => {
    const parts = [];
    if (r.money) parts.push(`<b class="money">+${r.money} €</b>`); if (r.xp) parts.push(`<b class="xp">+${r.xp} XP</b>`); if (r.stars) parts.push(`<b class="star">+${r.stars} ★</b>`);
    if (parts.length) floatMsg(parts.join(' '));
    sfx('coin');
  });
  on('achievement', a => { bigToast('🏆 ' + es('¡Logro desbloqueado!', 'Նվաճում բացվեց։'), es(a.es, a.hy)); sfx('magic'); });
  drawStaticMap();
}

export function updateStats() {
  const el = $('#stats'); if (!el) return;
  const words = Object.keys(state.learned).length;
  el.innerHTML = `<div class="st-money">💶 ${state.money.toFixed(0)} €</div><div class="st-xp">⭐ ${state.stars} · ${es('Nivel', 'Մակարդակ')} ${level()}</div><div class="st-words">📚 ${words} ${es('palabras', 'բառեր')}</div>`;
}

let toastBox;
export function toast(esTxt, hyTxt, icon = '💬', ms = 4200) {
  toastBox = toastBox || $('#toasts');
  const t = h('div', { class: 'toast' }, `<span class="ti">${icon}</span><div>${es(esTxt, hyTxt)}</div>`);
  toastBox.appendChild(t); setTimeout(() => t.classList.add('out'), ms); setTimeout(() => t.remove(), ms + 600);
}
export function bigToast(htmlTop, htmlBottom = '') {
  const t = h('div', { class: 'bigtoast' }, `<div class="bt1">${htmlTop}</div><div class="bt2">${htmlBottom}</div>`);
  document.body.appendChild(t); setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 4000);
}
export function floatMsg(html) {
  const t = h('div', { class: 'floatmsg' }, html); document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
}

export function setPrompt(esTxt, hyTxt, key = 'E') {
  const p = $('#prompt');
  if (!esTxt) { p.classList.remove('show'); p.dataset.k = ''; return; }
  const k = key + esTxt;
  if (p.dataset.k === k) return;
  p.dataset.k = k;
  p.innerHTML = `<span class="key">${key}</span> ${es(esTxt, hyTxt)}`; p.classList.add('show');
}

export function setObjective(esTxt, hyTxt, sub = '') {
  const o = $('#objective');
  if (!esTxt) { o.classList.remove('show'); return; }
  o.innerHTML = `<div class="ob-t">${es(esTxt, hyTxt)}</div>${sub ? `<div class="ob-s">${sub}</div>` : ''}`; o.classList.add('show');
}

// ---- Modales ----
const stack = [];
export function openModal({ title, titleHy, cls = '', closable = true, onClose } = {}) {
  const wrap = h('div', { class: 'modal ' + cls });
  const box = h('div', { class: 'mbox' });
  if (title) box.appendChild(h('div', { class: 'mtitle' }, es(title, titleHy)));
  const body = h('div', { class: 'mbody' }); box.appendChild(body);
  let closed = false;
  const close = (v) => { if (closed) return; closed = true; wrap.classList.add('out'); setTimeout(() => wrap.remove(), 250); stack.splice(stack.indexOf(api), 1); if (!stack.length && !G.busy) setBlocked(false); onClose && onClose(v); };
  if (closable) { const x = h('button', { class: 'mclose', 'aria-label': 'cerrar' }, '✕'); x.onclick = () => close(); box.appendChild(x); }
  wrap.appendChild(box); document.body.appendChild(wrap);
  setBlocked(true);
  const api = { el: body, box, wrap, close, get closed() { return closed; } };
  stack.push(api);
  return api;
}
// Pregunta Sí/No dentro del juego (los diálogos del navegador pueden estar bloqueados)
export function askConfirm(esTxt, hyTxt, { yes = ['Sí', 'Այո'], no = ['No', 'Ոչ'], danger = false } = {}) {
  return new Promise(resolve => {
    let answered = false;
    const m = openModal({ title: '¿Seguro?', titleHy: 'Վստա՞հ ես', onClose: () => { if (!answered) resolve(false); } });
    m.el.appendChild(h('div', { style: 'margin:4px 0 14px;font-size:16px' }, es(esTxt, hyTxt)));
    const row = h('div', { style: 'display:flex;gap:10px;justify-content:flex-end' });
    row.appendChild(btn(no[0], no[1], () => { answered = true; resolve(false); m.close(); }, 'ghost'));
    row.appendChild(btn(yes[0], yes[1], () => { answered = true; resolve(true); m.close(); }, danger ? 'bad' : 'ok'));
    m.el.appendChild(row);
  });
}
export function modalOpen() { return stack.length > 0; }
export function closeAllModals() { [...stack].forEach(m => m.close()); }

// Botón con texto español (traducible)
export function btn(esTxt, hyTxt, onclick, cls = '') {
  const b = h('button', { class: 'btn ' + cls }, es(esTxt, hyTxt));
  b.addEventListener('click', e => { sfx('click'); onclick && onclick(e); });
  return b;
}

// Elegir una opción en un modal → Promise
export function choose(title, titleHy, options, { cls = '' } = {}) {
  return new Promise(res => {
    const m = openModal({ title, titleHy, cls, onClose: () => res(null) });
    const list = h('div', { class: 'choices' });
    options.forEach((o, i) => {
      const b = btn(o.es, o.hy, () => { res(o.value ?? i); m.close(o.value ?? i); }, o.cls || '');
      if (o.icon) b.prepend(h('span', { class: 'ic' }, o.icon));
      if (o.disabled) b.disabled = true;
      list.appendChild(b);
    });
    m.el.appendChild(list);
  });
}

// ---- Mapa estático ----
export const MAP = { x0: -480, z0: -480, x1: 480, z1: 900, canvas: null };
export function drawStaticMap() {
  const W = MAP.x1 - MAP.x0, H = MAP.z1 - MAP.z0;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#e8ecf4'; g.fillRect(0, 0, W, H);
  const X = x => x - MAP.x0, Z = z => z - MAP.z0;
  for (const B of BLOCKS) {
    const b = blockBounds(B.cx, B.cz); const t = SPECIAL_BLOCKS[B.cx + ',' + B.cz];
    g.fillStyle = ['retiro', 'lago', 'nieve', 'bolas', 'palacioJardin', 'plazaEspana'].includes(t) ? '#bfe3c8' : t === 'pista' ? '#c9e6ff' : t ? '#f6d9e6' : '#fbf6fa';
    g.fillRect(X(b.xmin), Z(b.zmin), b.xmax - b.xmin, b.zmax - b.zmin);
    if (!t || t === 'metropolis' || t === 'torres') { g.fillStyle = '#e3d5e6'; g.fillRect(X(b.xmin + 5), Z(b.zmin + 5), b.xmax - b.xmin - 10, b.zmax - b.zmin - 10); }
  }
  if (true) { const lx = X(350 - 2), lz = Z(52); g.fillStyle = '#a8d4f5'; g.fillRect(lx - 25, lz - 15, 50, 30); }
  g.fillStyle = '#8f8a9c';
  for (const L of LINES) {
    g.fillRect(X(L) - roadW('x', L) / 2, Z(-HALF) - 8, roadW('x', L), 2 * HALF + 16);
    g.fillRect(X(-HALF) - 8, Z(L) - roadW('z', L) / 2, 2 * HALF + 16, roadW('z', L));
  }
  g.fillRect(X(0) - 8, Z(HALF), 16, CIRCUIT.entryZ - HALF + 10);
  g.fillStyle = '#c2185b'; g.fillRect(X(-HALF), Z(-100) - 2, 2 * HALF, 4); // Gran Vía
  // circuito
  g.strokeStyle = '#8f8a9c'; g.lineWidth = 14; g.beginPath();
  const CP = CIRCUIT_PATH; CP.forEach((p, i) => i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z))); g.closePath(); g.stroke();
  g.font = 'bold 16px sans-serif'; g.fillStyle = '#5a4a6a'; g.textAlign = 'center';
  g.fillText('GRAN VÍA', X(-250), Z(-100) - 12);
  MAP.canvas = c;
}
export let CIRCUIT_PATH = [];
export function setCircuitPath(p) { CIRCUIT_PATH = p; }

export function drawMinimap(px, pz, heading) {
  const cv = $('#minimap'); if (!cv || !MAP.canvas) return;
  const g = cv.getContext('2d'); const S = cv.width; const R = S / 2;
  const zoom = G.mode === 'car' ? 0.9 + Math.min(0.6, (G.carPhys?.speed || 0) / 40) : 0.6;
  g.save(); g.clearRect(0, 0, S, S);
  g.beginPath(); g.arc(R, R, R - 2, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#e8ecf4'; g.fillRect(0, 0, S, S);
  g.translate(R, R);
  const scale = S / (160 * zoom);
  g.scale(scale, scale);
  g.rotate(heading - Math.PI);
  g.translate(-(px - MAP.x0), -(pz - MAP.z0));
  g.drawImage(MAP.canvas, 0, 0);
  // ruta GPS
  if (G.gps && G.gps.route && G.gps.route.length > 1) {
    g.strokeStyle = '#d81b80'; g.lineWidth = 5 / scale * 1.6; g.lineJoin = 'round'; g.beginPath();
    G.gps.route.forEach((p, i) => i ? g.lineTo(p.x - MAP.x0, p.z - MAP.z0) : g.moveTo(p.x - MAP.x0, p.z - MAP.z0)); g.stroke();
  }
  // iconos
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const icon = (x, z, ic, sz = 16) => { g.save(); g.translate(x - MAP.x0, z - MAP.z0); g.rotate(-(heading - Math.PI)); g.font = `${sz / scale * 1.4}px sans-serif`; g.fillText(ic, 0, 0); g.restore(); };
  for (const L of Object.values(LOCS)) icon(L.center ? L.center[0] : L.x, L.center ? L.center[1] : L.z, L.icon, 14);
  for (const s of BUS_STOPS) icon(s.x, s.z, '🚏', 10);
  for (const m of G.markers) if (m.mapIcon) icon(m.x, m.z, m.mapIcon, 16);
  if (G.gps) icon(G.gps.x, G.gps.z, '📍', 20);
  g.restore();
  // flecha jugadora
  g.save(); g.translate(R, R); g.fillStyle = '#ff3d9a'; g.strokeStyle = '#fff'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath(); g.fill(); g.stroke(); g.restore();
  // norte
  g.save(); g.translate(R, R); g.rotate(heading - Math.PI); g.fillStyle = '#5e35b1'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('N', 0, -R + 14); g.restore();
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4; g.beginPath(); g.arc(R, R, R - 2, 0, Math.PI * 2); g.stroke();
}

// Dibuja el mapa en la pantalla GPS del coche
export function drawGPSScreen(canvas, px, pz, heading, instr) {
  const g = canvas.getContext('2d'); const W = canvas.width, H = canvas.height;
  g.fillStyle = '#1a1424'; g.fillRect(0, 0, W, H);
  g.save(); g.beginPath(); g.rect(0, 0, W, H - 40); g.clip();
  g.translate(W / 2, (H - 40) * 0.7); const sc = 1.6; g.scale(sc, sc); g.rotate(heading - Math.PI); g.translate(-(px - MAP.x0), -(pz - MAP.z0));
  g.globalAlpha = 0.9; g.drawImage(MAP.canvas, 0, 0); g.globalAlpha = 1;
  if (G.gps && G.gps.route) { g.strokeStyle = '#ff4fa3'; g.lineWidth = 4; g.beginPath(); G.gps.route.forEach((p, i) => i ? g.lineTo(p.x - MAP.x0, p.z - MAP.z0) : g.moveTo(p.x - MAP.x0, p.z - MAP.z0)); g.stroke(); }
  g.restore();
  g.fillStyle = '#ff3d9a'; g.beginPath(); g.moveTo(W / 2, (H - 40) * 0.7 - 8); g.lineTo(W / 2 + 6, (H - 40) * 0.7 + 7); g.lineTo(W / 2 - 6, (H - 40) * 0.7 + 7); g.fill();
  g.fillStyle = '#2b2238'; g.fillRect(0, H - 40, W, 40);
  g.fillStyle = '#fff'; g.font = 'bold 18px sans-serif'; g.textAlign = 'left';
  g.fillText(instr || (G.gps ? G.gps.es : 'GPS'), 8, H - 14);
}

export function speedo(show, ph) {
  const el = $('#speedo');
  if (!show) { el.classList.remove('show'); return; }
  el.classList.add('show');
  const kmh = Math.round(Math.abs(ph.vF) * 3.6);
  const rpmPct = Math.min(1, ph.rpm / 7000);
  el.innerHTML = `<div class="sp-kmh">${kmh}<small>km/h</small></div>
    <div class="sp-bar"><i style="width:${rpmPct * 100}%"></i></div>
    <div class="sp-row"><span class="sp-gear">${ph.gear === -1 ? 'R' : ph.gear}</span>
    <span class="${G.indicator === 'L' || G.indicator === 'H' ? 'on blink' : ''}">◀</span>
    <span class="${G.lights ? 'on' : ''}">💡</span>
    <span class="${G.belt ? 'on' : 'warn'}">${G.belt ? '🔒' : '⚠️'}</span>
    <span class="${G.indicator === 'R' || G.indicator === 'H' ? 'on blink' : ''}">▶</span></div>`;
}

export function clockText(hour) {
  const hh = Math.floor(hour) % 24, mm = Math.floor((hour % 1) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
