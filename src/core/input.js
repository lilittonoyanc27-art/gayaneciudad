// Teclado, ratón y controles táctiles
const held = new Set();
const just = new Set();
export const pointer = { dx: 0, dy: 0, wheel: 0, dragging: false };
export const joy = { x: 0, y: 0, active: false };
export let isTouch = ('ontouchstart' in window) || matchMedia('(pointer: coarse)').matches;
let blocked = false; // cuando hay UI modal

export function setBlocked(b) { blocked = b; if (b) { held.clear(); joy.x = joy.y = 0; } }
export function isBlocked() { return blocked; }

export function down(code) { return !blocked && held.has(code); }
export function pressed(code) { return !blocked && just.has(code); }
export function anyDown(...codes) { return codes.some(c => down(c)); }
export function endFrame() { just.clear(); pointer.dx = pointer.dy = 0; pointer.wheel = 0; }
export function virtualPress(code) { just.add(code); }

window.addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (!held.has(e.code)) just.add(e.code);
  held.add(e.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', e => held.delete(e.code));
window.addEventListener('blur', () => held.clear());

export function bindCanvas(canvas) {
  let lastX = 0, lastY = 0, id = null;
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') { isTouch = true; document.body.classList.add('touch'); }
    if (id !== null) return;
    id = e.pointerId; lastX = e.clientX; lastY = e.clientY; pointer.dragging = true;
  });
  window.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    pointer.dx += e.clientX - lastX; pointer.dy += e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
  });
  const up = e => { if (e.pointerId === id) { id = null; pointer.dragging = false; } };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { pointer.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
}

// ---- Joystick táctil ----
export function initTouch(root) {
  if (isTouch) document.body.classList.add('touch');
  const base = document.createElement('div'); base.id = 'joy';
  const knob = document.createElement('div'); knob.className = 'knob'; base.appendChild(knob);
  root.appendChild(base);
  let jid = null, cx = 0, cy = 0;
  base.addEventListener('pointerdown', e => {
    jid = e.pointerId; const r = base.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    base.setPointerCapture(e.pointerId); move(e); e.stopPropagation();
  });
  const move = e => {
    if (e.pointerId !== jid) return;
    let dx = e.clientX - cx, dy = e.clientY - cy; const R = 50; const l = Math.hypot(dx, dy);
    if (l > R) { dx *= R / l; dy *= R / l; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    joy.x = dx / R; joy.y = dy / R; joy.active = true;
  };
  base.addEventListener('pointermove', move);
  const end = e => { if (e.pointerId !== jid) return; jid = null; joy.x = joy.y = 0; joy.active = false; knob.style.transform = ''; };
  base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);

  const btns = document.createElement('div'); btns.id = 'tbtns'; root.appendChild(btns);
  return btns;
}

// botones: [{code, label, hold}]
export function setTouchButtons(list) {
  const box = document.getElementById('tbtns'); if (!box) return;
  const sig = list.map(b => b.code + b.label).join('|');
  if (box.dataset.sig === sig) return;
  box.dataset.sig = sig; box.innerHTML = '';
  for (const b of list) {
    const el = document.createElement('button'); el.className = 'tbtn ' + (b.cls || ''); el.innerHTML = b.label;
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); just.add(b.code); held.add(b.code); el.classList.add('on'); });
    const up = () => { held.delete(b.code); el.classList.remove('on'); };
    el.addEventListener('pointerup', up); el.addEventListener('pointerleave', up); el.addEventListener('pointercancel', up);
    box.appendChild(el);
  }
}
