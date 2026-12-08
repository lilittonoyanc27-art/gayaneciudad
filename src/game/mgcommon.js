// Utilidades comunes para minijuegos
import * as THREE from 'three';
import { G } from './G.js';
import { es } from '../core/i18n.js';
import { speak } from '../core/speech.js';
import { h, btn } from './ui.js';

let hudEl = null, barEl = null;
export function mgHud(html) {
  if (html === null) { if (hudEl) hudEl.remove(); hudEl = null; return; }
  if (!hudEl) { hudEl = h('div', { class: 'mg-hud' }); document.body.appendChild(hudEl); }
  hudEl.innerHTML = html; return hudEl;
}
export function mgBar(items) {
  if (items === null) { if (barEl) barEl.remove(); barEl = null; return; }
  if (!barEl) { barEl = h('div', { class: 'mg-bar' }); document.body.appendChild(barEl); }
  barEl.innerHTML = ''; items.forEach(i => barEl.appendChild(i)); return barEl;
}
export function instr(esTxt, hyTxt, say = true) { if (say) speak(esTxt); return es(esTxt, hyTxt); }

// clic sobre el lienzo sin arrastre → raycast
export function onCanvasClick(fn) {
  const cv = G.renderer.domElement; let sx = 0, sy = 0, t0 = 0;
  const down = e => { sx = e.clientX; sy = e.clientY; t0 = performance.now(); };
  const up = e => {
    if (Math.hypot(e.clientX - sx, e.clientY - sy) > 8 || performance.now() - t0 > 600) return;
    const r = cv.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, G.camera);
    fn(ray, e);
  };
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointerup', up);
  return () => { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointerup', up); };
}

// Cámara fija mirando un punto (con ligero movimiento)
export function fixedCamera(pos, look) {
  G.cameraOverride = (cam, dt) => { cam.position.lerp(pos, 1 - Math.pow(0.01, dt)); cam.lookAt(look); cam.fov += (50 - cam.fov) * 0.1; cam.updateProjectionMatrix(); };
}
export function releaseCamera() { G.cameraOverride = null; }

export const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
export function wait(ms) { return new Promise(r => setTimeout(r, ms)); }
export const NUMS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve', 'treinta', 'treinta y uno', 'treinta y dos', 'treinta y tres', 'treinta y cuatro', 'treinta y cinco', 'treinta y seis'];
export const NUMS_HY = ['զրո', 'մեկ', 'երկու', 'երեք', 'չորս', 'հինգ', 'վեց', 'յոթ', 'ութ', 'ինը', 'տաս', 'տասնմեկ', 'տասներկու', 'տասներեք', 'տասնչորս', 'տասնհինգ', 'տասնվեց', 'տասնյոթ', 'տասնութ', 'տասնինը', 'քսան', 'քսանմեկ', 'քսաներկու', 'քսաներեք', 'քսանչորս', 'քսանհինգ', 'քսանվեց', 'քսանյոթ', 'քսանութ', 'քսանինը', 'երեսուն', 'երեսունմեկ', 'երեսուներկու', 'երեսուներեք', 'երեսունչորս', 'երեսունհինգ', 'երեսունվեց'];
