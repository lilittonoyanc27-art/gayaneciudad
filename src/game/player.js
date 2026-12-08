// Control de Gayane (a pie, en coche, en interiores) y cámaras
import * as THREE from 'three';
import { G, runHooks } from './G.js';
import { down, pressed, pointer, joy, isTouch, setTouchButtons, isBlocked } from '../core/input.js';
import { collide, onRoad, LOCS, BUS_STOPS, route, roadW, LINES, CIRCUIT } from '../world/layout.js';
import { LM } from '../world/landmarks.js';
import { Human } from '../world/human.js';
import { buildCar, CarPhysics, syncCar, drawCluster, CAR_TYPES } from '../world/car.js';
import { trafficPhase } from '../world/city.js';
import { state, save, reward } from '../core/save.js';
import { sfx, engine, setAmbience } from '../core/audio.js';
import { speak } from '../core/speech.js';
import { setPrompt, toast, speedo, drawGPSScreen } from './ui.js';

const P = { x: 0, z: 0, y: 0, vy: 0, rot: 0, camYaw: Math.PI, camPitch: 0.28, camDist: 3.6, speed: 0 };
export const playerState = P;
let human, carGroup, mirrorCam;
const v3 = new THREE.Vector3();
let stepAcc = 0, beltWarn = 0, redCooldown = 0, lastIntersection = null;
let interactList = [];

export function initPlayer() {
  human = new Human({ female: true, outfit: state.outfit });
  G.player = human; G.scene.add(human.group);
  spawnCar(state.car, null, state.carColor);
  initParked();
  mirrorCam = new THREE.PerspectiveCamera(50, 3, 0.5, 400);
  G.mirrorCam = mirrorCam;
}

export function spawnCar(type, pos, color) {
  const old = carGroup ? { x: G.carPhys.x, z: G.carPhys.z, h: G.carPhys.heading } : null;
  if (carGroup) G.scene.remove(carGroup);
  carGroup = buildCar(type, { interior: true, taxi: true, color: color || undefined });
  carGroup.userData.type = type; carGroup.userData.color = color || CAR_TYPES[type]?.color;
  carGroup.traverse(o => { if (o.isMesh) o.castShadow = true; });
  G.scene.add(carGroup); G.car = carGroup;
  G.carPhys = new CarPhysics(type);
  const p = pos || old || { x: -103.6, z: 262, h: 0 };
  G.carPhys.reset(p.x, p.z, p.h);
  syncCar(carGroup, G.carPhys, 0.016, false, null, 0);
  // luces delanteras reales
  const P2 = carGroup.userData.car;
  P2.spots = [];
  for (const sx of [-0.6, 0.6]) {
    const sp = new THREE.SpotLight('#fff4e0', 0, 60, 0.45, 0.5, 1.4); sp.position.set(sx, 0.7, P2.L / 2); sp.target.position.set(sx * 2, 0, P2.L / 2 + 20);
    carGroup.add(sp); carGroup.add(sp.target); P2.spots.push(sp);
  }
}

// ---------- Coches aparcados por la ciudad: se puede subir a cualquiera (F) ----------
const PARK_COLORS = ['#ff8fc0', '#b48cff', '#7fd3ff', '#ffffff', '#ffd36e', '#ff6b81', '#8de0b8', '#c9ced8', '#3a3f94', '#f2b8d2', '#e7a3c1', '#5aa9c9'];
const PARK_TYPES = ['compacto', 'compacto', 'berlina', 'berlina', 'electrico', 'suv'];
G.parked = [];
function parkedSpot(L, k) {
  const o = 13 + k * 7;
  const S = { n: [L.stopX - o, L.stopZ, Math.PI / 2], s: [L.stopX + o, L.stopZ, -Math.PI / 2], w: [L.stopX, L.stopZ + o, 0], e: [L.stopX, L.stopZ - o, Math.PI] }[L.side];
  return S ? { x: S[0], z: S[1], h: S[2] } : null;
}
function addParked(type, color, x, z, h) {
  const g = buildCar(type, { color, lod: 1 });
  g.position.set(x, 0, z); g.rotation.y = h; g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  G.scene.add(g);
  const p = { g, type, color, x, z, h, cols: [] };
  const fx = Math.sin(h), fz = Math.cos(h), L = CAR_TYPES[type].L;
  for (const off of [L * 0.28, -L * 0.28]) p.cols.push({ x: x + fx * off, z: z + fz * off, r: 1.05 });
  G.parked.push(p); return p;
}
function removeParked(p) { G.scene.remove(p.g); const i = G.parked.indexOf(p); if (i >= 0) G.parked.splice(i, 1); }
function initParked() {
  let n = 0;
  for (const [id, L] of Object.entries(LOCS)) {
    if (id === 'circuito' || !L.side) continue;
    const count = id === 'casa' ? 2 : 1;
    for (let k = 0; k < count; k++) {
      const sp = parkedSpot(L, k); if (!sp) continue;
      if (collide(sp.x, sp.z, 1.2).hit) continue;
      if (Math.hypot(sp.x - G.carPhys.x, sp.z - G.carPhys.z) < 7) continue;
      addParked(PARK_TYPES[n % PARK_TYPES.length], PARK_COLORS[n % PARK_COLORS.length], sp.x, sp.z, sp.h); n++;
    }
  }
}
function nearestParked(x, z, r = 4.5) { let best = null, bd = r; for (const p of G.parked) { const d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; best = p; } } return best ? { p: best, d: bd } : null; }
// Cambiar de coche: el coche anterior se queda aparcado donde estaba
function takeParked(p) {
  const ph = G.carPhys;
  const old = { type: carGroup.userData.type, color: carGroup.userData.color, x: ph.x, z: ph.z, h: ph.heading };
  removeParked(p);
  spawnCar(p.type, { x: p.x, z: p.z, h: p.h }, p.color);
  addParked(old.type, old.color, old.x, old.z, old.h);
  enterCar();
  toast(`Has subido a un ${CAR_TYPES[p.type].es}.`, `Նստեցիր ${CAR_TYPES[p.type].hy}։`, '🚗');
}

export function setOutfit(o) { human.setOutfit(o); }
export function playerPos() { return G.mode === 'car' ? { x: G.carPhys.x, z: G.carPhys.z } : { x: P.x, z: P.z }; }
export function getHuman() { return human; }

export function placePlayer(x, z, rot = 0) { P.x = x; P.z = z; P.rot = rot; P.camYaw = rot + Math.PI; human.group.position.set(x, groundY(x, z), z); human.group.rotation.y = rot; }

function groundY(x, z) {
  if (G.room) return 0;
  // aceras elevadas (0.18) si no estamos en calle
  if (onRoad(x, z)) return 0;
  if (Math.abs(x) < 400 && Math.abs(z) < 400) return 0.18;
  return 0;
}

// ---------- Coche ----------
export function enterCar() {
  if (G.mode !== 'foot') return;
  G.mode = 'car'; human.group.visible = false;
  sfx('door'); engine(true, 900, 0);
  G.belt = false;
  toast('Abróchate el cinturón.', 'Ամրացրու անվտանգության գոտին։', '🔒');
  if (!G._hailHint) { G._hailHint = true; setTimeout(() => toast('Busca personas con 🙋 en el mapa: ¡quieren un taxi! Para a su lado.', 'Քարտեզում փնտրիր 🙋 նշանով մարդկանց․ նրանք տաքսի են ուզում։ Կանգնիր նրանց կողքին։', '🙋'), 4000); }
  speak('Abróchate el cinturón.');
  setAmbience(0.25);
}
export function exitCar() {
  if (G.mode !== 'car') return;
  if (G.carPhys.speed > 2) { toast('Primero para el coche.', 'Նախ կանգնեցրու մեքենան։', '✋'); return; }
  G.mode = 'foot'; human.group.visible = true;
  const ph = G.carPhys; const rx = Math.cos(ph.heading), rz = -Math.sin(ph.heading);
  let x = ph.x + rx * 1.8, z = ph.z + rz * 1.8;
  const c = collide(x, z, 0.35); placePlayer(c.x, c.z, ph.heading);
  speedo(false); sfx('door'); engine(false); G.camMode = 'third'; carGroup.userData.car.interior.visible = false; carGroup.userData.car.body.visible = true;
  setAmbience(0.35);
}

// ---------- Interiores ----------
export function enterRoom(id, from) {
  const R = G.rooms[id]; if (!R) return;
  if (G.room) G.room.group.visible = false;
  G.room = R; R.group.visible = true; R.returnTo = from || R.returnTo;
  G.mode = 'interior';
  const gx = R.group.position.x;
  placePlayer(gx + R.spawn.x, R.spawn.z, R.spawn.rot);
  P.camYaw = R.spawn.rot + Math.PI; P.camPitch = 0.34; P.camDist = 3.2;
  human.group.visible = true;
  G.env.snow.visible = false; G.scene.fog.near = 200; setAmbience(0.05);
  sfx('door');
  runHooks('onEnterRoom', id);
}
export function exitRoom() {
  const R = G.room; if (!R) return;
  R.group.visible = false; G.room = null; G.mode = 'foot';
  const L = R.returnTo || Object.values(LOCS).find(l => l.interior === R.id);
  G.env.snow.visible = true;
  if (L) placePlayer(L.x + Math.sin(L.rot + Math.PI) * 1.2, L.z + Math.cos(L.rot + Math.PI) * 1.2, L.rot + Math.PI);
  sfx('door'); setAmbience(0.35);
  runHooks('onEnterRoom', null);
}

// ---------- Actualización ----------
export function updatePlayer(dt, t) {
  if (G.mode === 'car') updateCar(dt, t); else updateFoot(dt, t);
  updateCamera(dt);
  updateInteractions();
}

function updateFoot(dt, t) {
  const blocked = G.busy || isBlocked();
  let mx = 0, mz = 0;
  if (!blocked) {
    if (down('KeyW') || down('ArrowUp')) mz += 1; if (down('KeyS') || down('ArrowDown')) mz -= 1;
    if (down('KeyA') || down('ArrowLeft')) mx += 1; if (down('KeyD') || down('ArrowRight')) mx -= 1;
    if (joy.active) { mx = -joy.x; mz = -joy.y; }
  }
  const len = Math.hypot(mx, mz);
  const run = down('ShiftLeft') || down('ShiftRight') || (joy.active && len > 0.9);
  const sp = (G.skating ? 0 : 1) * (run ? (G.room ? 6 : 9.5) : 2.3) * Math.min(1, len); // Shift: carrera rápida
  let moving = false;
  if (len > 0.1 && !G.skating && !G.freezePlayer) {
    // dirección relativa a la cámara
    const yaw = P.camYaw + Math.PI;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
    const dx = (fx * mz - rx * mx) / len, dz = (fz * mz - rz * mx) / len;
    const target = Math.atan2(dx, dz);
    let d = target - P.rot; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    P.rot += d * Math.min(1, dt * 10);
    let nx = P.x + dx * sp * dt, nz = P.z + dz * sp * dt;
    if (G.room) {
      const R = G.room; const gx = R.group.position.x;
      nx = THREE.MathUtils.clamp(nx, gx - R.W / 2 + 0.35, gx + R.W / 2 - 0.35); nz = THREE.MathUtils.clamp(nz, -R.D / 2 + 0.35, R.D / 2 - 0.35);
      for (const o of R.obstacles) {
        const x0 = gx + o.xmin - 0.3, x1 = gx + o.xmax + 0.3, z0 = o.zmin - 0.3, z1 = o.zmax + 0.3;
        if (nx > x0 && nx < x1 && nz > z0 && nz < z1) {
          const pen = [nx - x0, x1 - nx, nz - z0, z1 - nz]; const m = Math.min(...pen);
          if (m === pen[0]) nx = x0; else if (m === pen[1]) nx = x1; else if (m === pen[2]) nz = z0; else nz = z1;
        }
      }
    } else {
      const c = collide(nx, nz, 0.35); nx = c.x; nz = c.z;
      // coche propio como obstáculo
      const dxc = nx - G.carPhys.x, dzc = nz - G.carPhys.z; const dc = Math.hypot(dxc, dzc);
      if (dc < 1.9) { nx = G.carPhys.x + dxc / dc * 1.9; nz = G.carPhys.z + dzc / dc * 1.9; }
      for (const pk of G.parked) for (const o of pk.cols) { const ddx = nx - o.x, ddz = nz - o.z, dd = Math.hypot(ddx, ddz); if (dd < o.r + 0.35 && dd > 0.01) { nx = o.x + ddx / dd * (o.r + 0.35); nz = o.z + ddz / dd * (o.r + 0.35); } }
      if (G.traffic) for (const c2 of G.traffic.cars) { const ex = nx - c2.x, ez = nz - c2.z; const dd = Math.hypot(ex, ez); if (dd < 1.6) { nx = c2.x + ex / dd * 1.6; nz = c2.z + ez / dd * 1.6; } }
    }
    P.x = nx; P.z = nz; moving = true;
    stepAcc += sp * dt; if (stepAcc > (run ? 0.9 : 0.7)) { stepAcc = 0; sfx('step'); }
  }
  // salto
  if (!blocked && pressed('Space') && P.y <= 0.001 && !G.skating) P.vy = 3.8;
  if (!blocked && pressed('KeyV')) nextCamView();
  P.vy -= 9.8 * dt; P.y = Math.max(0, P.y + P.vy * dt); if (P.y === 0) P.vy = 0;
  P.speed = moving ? sp : 0;
  human.group.position.set(P.x, groundY(P.x, P.z) + P.y, P.z);
  human.group.rotation.y = P.rot;
  if (!G.overrideAnim) human.update(dt, { mode: moving ? (run ? 'run' : 'walk') : 'idle', speed: sp });
  // coche aparcado
  syncCar(carGroup, G.carPhys, dt, G.lights, G.indicator, t);
  carGroup.userData.car.spots.forEach(s => s.intensity = 0);
  if (!blocked && pressed('KeyF') && !G.room) {
    const d = Math.hypot(P.x - G.carPhys.x, P.z - G.carPhys.z);
    const np = nearestParked(P.x, P.z);
    if (np && np.d < d) takeParked(np.p); else if (d < 4.5) enterCar();
  }
  if (isTouch) {
    const near = !G.room && (Math.hypot(P.x - G.carPhys.x, P.z - G.carPhys.z) < 4.5 || !!nearestParked(P.x, P.z));
    setTouchButtons([
      { code: 'KeyE', label: 'E<br><small>acción</small>' },
      ...(near ? [{ code: 'KeyF', label: '🚗' }] : []),
      { code: 'ShiftLeft', label: '🏃' }, { code: 'Space', label: '⤒' },
    ]);
  }
}

function surfaceAt(x, z) {
  if (LM.rink && Math.abs(x - LM.rink.cx) < LM.rink.w / 2 && Math.abs(z - LM.rink.cz) < LM.rink.d / 2) return { grip: 0.25, drag: 0.5, name: 'hielo' };
  if (G.onTrack && G.onTrack(x, z)) return { grip: 0.72, drag: 1, name: 'circuito' };
  if (onRoad(x, z)) return { grip: 0.78, drag: 1, name: 'calle' };
  return { grip: 0.5, drag: 3.2, name: 'nieve' };
}

function updateCar(dt, t) {
  const ph = G.carPhys; const blocked = G.busy || isBlocked() || G.carFrozen;
  let thr = 0, brk = 0, steer = 0, hb = false;
  if (!blocked) {
    if (down('KeyW') || down('ArrowUp')) thr = 1;
    if (down('KeyS') || down('ArrowDown')) brk = 1;
    if (down('KeyA') || down('ArrowLeft')) steer += 1;
    if (down('KeyD') || down('ArrowRight')) steer -= 1;
    hb = down('Space');
    if (joy.active) { steer = -joy.x * 1.2; if (joy.y < -0.15) thr = Math.min(1, -joy.y * 1.3); if (joy.y > 0.15) brk = Math.min(1, joy.y * 1.3); }
    if (down('TouchGas')) thr = 1; if (down('TouchBrake')) brk = 1;
    updateInteractions();
    if (G.mode !== 'car') return; // ha bajado del coche para entrar en un edificio
    if (pressed('KeyL')) { G.lights = !G.lights; sfx('click'); toast(G.lights ? 'Enciende las luces.' : 'Apaga las luces.', G.lights ? 'Միացրու լույսերը։' : 'Անջատիր լույսերը։', '💡', 2000); }
    if (pressed('KeyQ')) { G.indicator = G.indicator === 'L' ? null : 'L'; sfx('click'); if (G.indicator) toast('Intermitente izquierdo', 'Ձախ ցուցիչ', '⬅️', 1500); }
    if (pressed('KeyE') && !G._carDoor) { G.indicator = G.indicator === 'R' ? null : 'R'; sfx('click'); if (G.indicator) toast('Intermitente derecho', 'Աջ ցուցիչ', '➡️', 1500); }
    if (pressed('KeyZ')) { G.indicator = G.indicator === 'H' ? null : 'H'; sfx('click'); }
    if (pressed('KeyH')) sfx('horn');
    if (pressed('KeyB')) { G.belt = !G.belt; sfx('click'); toast(G.belt ? 'Cinturón abrochado. ¡Bien!' : 'Te has quitado el cinturón.', G.belt ? 'Գոտին ամրացված է։ Լավ է։' : 'Դու հանեցիր գոտին։', '🔒', 2000); if (G.belt) runHooks('onSpot', 'belt'); }
    if (pressed('KeyC')) toggleCam();
    if (pressed('KeyV')) nextCamView();
    if (pressed('KeyF')) { exitCar(); return; }
  }
  const surf = surfaceAt(ph.x, ph.z);
  const prevX = ph.x, prevZ = ph.z;
  ph.step(dt, { throttle: thr, brake: brk, steer, handbrake: hb }, surf);
  // colisiones con edificios (dos círculos: delante y detrás)
  const L = carGroup.userData.car.L; const fx = Math.sin(ph.heading), fz = Math.cos(ph.heading);
  let impact = 0;
  for (const off of [L * 0.3, -L * 0.3]) {
    const cx = ph.x + fx * off, cz = ph.z + fz * off;
    const c = collide(cx, cz, 1.0);
    if (c.hit) { ph.x += c.x - cx; ph.z += c.z - cz; impact = Math.max(impact, ph.hit(c.nx, c.nz)); }
  }
  // coches IA
  if (G.traffic) for (const c of G.traffic.cars) {
    const dx = ph.x - c.x, dz = ph.z - c.z; const d = Math.hypot(dx, dz);
    if (d < 2.6 && d > 0.01) { const nx = dx / d, nz = dz / d; ph.x = c.x + nx * 2.6; ph.z = c.z + nz * 2.6; impact = Math.max(impact, ph.hit(nx, nz, 0.3)); c.speed = 0; }
  }
  if (G.extraColliders) for (const o of G.extraColliders) { const dx = ph.x - o.x, dz = ph.z - o.z; const d = Math.hypot(dx, dz); if (d < o.r + 1.1 && d > 0.01) { const nx = dx / d, nz = dz / d; ph.x = o.x + nx * (o.r + 1.1); ph.z = o.z + nz * (o.r + 1.1); impact = Math.max(impact, ph.hit(nx, nz, 0.4)); } }
  for (const pk of G.parked) { if (Math.abs(pk.x - ph.x) > 8 || Math.abs(pk.z - ph.z) > 8) continue; for (const o of pk.cols) for (const off of [L * 0.3, -L * 0.3]) {
    const cx = ph.x + fx * off, cz = ph.z + fz * off; const dx = cx - o.x, dz = cz - o.z, d = Math.hypot(dx, dz);
    if (d < o.r + 1.0 && d > 0.01) { const nx = dx / d, nz = dz / d, push = o.r + 1.0 - d; ph.x += nx * push; ph.z += nz * push; impact = Math.max(impact, ph.hit(nx, nz, 0.3)); }
  } }
  if (impact > 4) { sfx('crash'); if (impact > 9) toast('¡Cuidado! Conduce con más cuidado.', 'Զգո՜ւյշ։ Վարիր ավելի զգույշ։', '💥', 2000); runHooks('onSpot', 'crash'); }
  syncCar(carGroup, ph, dt, G.lights, G.indicator, t);
  const C = carGroup.userData.car;
  C.spots.forEach(s => s.intensity = G.lights ? 40 : 0);
  if (C.pedals) { C.pedals.gas.rotation.x = -0.5 + thr * 0.35; C.pedals.brake.rotation.x = -0.5 + brk * 0.35; }
  if (C.charm) C.charm.position.x = Math.sin(t * 3) * 0.02 * Math.min(1, ph.speed / 5) - ph.yawRate * 0.05;
  engine(true, ph.rpm, thr);
  if (Math.floor(t * 2.6) % 2 !== Math.floor((t - dt) * 2.6) % 2 && G.indicator) sfx(Math.floor(t * 2.6) % 2 ? 'tick' : 'tock');
  // cinturón
  if (!G.belt && ph.speed > 3) { beltWarn -= dt; if (beltWarn <= 0) { beltWarn = 6; sfx('beep'); toast('¡Abróchate el cinturón! Pulsa B.', 'Ամրացրու գոտին։ Սեղմիր B։', '⚠️', 2500); } }
  // semáforos en rojo
  redCooldown -= dt;
  const inter = intersectionAt(ph.x, ph.z);
  if (inter && inter !== lastIntersection) {
    const axis = Math.abs(ph.vx) > Math.abs(ph.vz) ? 'x' : 'z';
    const phs = trafficPhase(t);
    if (Math.abs(inter.x) <= 300 && Math.abs(inter.z) <= 300 && phs[axis] === 'r' && ph.speed > 4 && redCooldown <= 0) {
      redCooldown = 5; state.money = Math.max(0, state.money - 10); save();
      toast('¡Semáforo en rojo! Multa de 10 €.', 'Կարմիր լուսացույց։ 10 եվրո տուգանք։', '🚦', 3500); speak('¡Cuidado! El semáforo está en rojo.');
      runHooks('onSpot', 'redlight');
    }
  }
  lastIntersection = inter;
  if (isTouch) setTouchButtons([{ code: 'TouchGas', label: '⬆<br><small>gas</small>', cls: 'big' }, { code: 'TouchBrake', label: '⬇<br><small>freno</small>', cls: 'big' }, { code: 'Space', label: '🅿' }, { code: 'KeyB', label: '🔒' }, { code: 'KeyC', label: '🎥' }, { code: 'KeyL', label: '💡' }, { code: 'KeyQ', label: '◀' }, { code: 'KeyE', label: '▶' }, { code: 'KeyH', label: '📯' }, { code: 'KeyF', label: '🚪' }]);
  speedo(G.camMode !== 'interior' || true, ph);
  if (G.camMode === 'interior') drawCluster(C, ph, { indicator: G.indicator, lights: G.lights, belt: G.belt, t, temp: -2 });
  P.x = ph.x; P.z = ph.z;
}

function intersectionAt(x, z) {
  for (const X of LINES) if (Math.abs(x - X) < roadW('x', X) / 2) for (const Z of LINES) if (Math.abs(z - Z) < roadW('z', Z) / 2) return { x: X, z: Z, id: X + ',' + Z };
  return null;
}

export function toggleCam() {
  G.camMode = G.camMode === 'third' ? 'interior' : 'third';
  const C = carGroup.userData.car; C.interior.visible = G.camMode === 'interior';
  C.body.children.forEach(m => { if (m === C.doorPivot) return; });
  C.gpsScreen.visible = true;
  sfx('click');
  toast(G.camMode === 'interior' ? 'Vista desde el interior' : 'Vista exterior', G.camMode === 'interior' ? 'Տեսք սրահից' : 'Արտաքին տեսք', '🎥', 1500);
}

let camLook = { yaw: 0, pitch: 0 };

// ---------- Vistas de cámara (elegir el lado) ----------
// ang: ángulo respecto a la dirección del coche / de Gayane (0 = delante, PI = detrás)
export const CAM_VIEWS = [
  { id: 'atras', es: 'Detrás', hy: 'Հետևից', icon: '⬆️', ang: Math.PI, dist: 5.6, h: 2.3, ahead: 3, foot: { dist: 3.6, pitch: 0.28 } },
  { id: 'lejos', es: 'Lejos', hy: 'Հեռվից', icon: '🔭', ang: Math.PI, dist: 10, h: 4.8, ahead: 4, foot: { dist: 7, pitch: 0.5 } },
  { id: 'izquierda', es: 'Lado izquierdo', hy: 'Ձախ կողմից', icon: '⬅️', ang: Math.PI / 2, dist: 5, h: 1.6, ahead: 0.6, foot: { dist: 3.2, pitch: 0.18 } },
  { id: 'derecha', es: 'Lado derecho', hy: 'Աջ կողմից', icon: '➡️', ang: -Math.PI / 2, dist: 5, h: 1.6, ahead: 0.6, foot: { dist: 3.2, pitch: 0.18 } },
  { id: 'delante', es: 'Delante', hy: 'Առջևից', icon: '⬇️', ang: 0, dist: 5.4, h: 1.8, ahead: 0, foot: { dist: 3, pitch: 0.15 } },
  { id: 'arriba', es: 'Desde arriba', hy: 'Վերևից', icon: '🛰️', ang: Math.PI, dist: 2.5, h: 18, ahead: 0, foot: { dist: 8, pitch: 1.2 } },
];
export function camView() { return CAM_VIEWS.find(v => v.id === (G.camView || 'atras')) || CAM_VIEWS[0]; }
export function setCamView(id, silent = false) {
  if (id === 'interior') { if (G.mode === 'car' && G.camMode !== 'interior') toggleCam(); return; }
  const V = CAM_VIEWS.find(v => v.id === id); if (!V) return;
  G.camView = id; camLook.yaw = 0;
  if (G.mode === 'car' && G.camMode === 'interior') toggleCam();
  if (G.mode !== 'car') { P.camYaw = P.rot + V.ang; P.camDist = V.foot.dist; P.camPitch = V.foot.pitch; }
  if (!silent) { sfx('click'); toast('Cámara: ' + V.es, 'Տեսախցիկ․ ' + V.hy, '🎥', 1400); }
}
export function nextCamView() {
  const ids = CAM_VIEWS.map(v => v.id); if (G.mode === 'car') ids.push('interior');
  const cur = G.mode === 'car' && G.camMode === 'interior' ? 'interior' : (G.camView || 'atras');
  setCamView(ids[(ids.indexOf(cur) + 1) % ids.length]);
}
function updateCamera(dt) {
  const cam = G.camera;
  if (G.cameraOverride) { G.cameraOverride(cam, dt); return; }
  const drag = pointer.dragging && !isBlocked();
  if (G.mode === 'car') {
    const ph = G.carPhys; const C = carGroup.userData.car;
    if (G.camMode === 'interior') {
      if (drag) { camLook.yaw -= pointer.dx * 0.004; camLook.pitch -= pointer.dy * 0.003; }
      else { camLook.yaw *= 0.92; camLook.pitch *= 0.92; }
      camLook.yaw = THREE.MathUtils.clamp(camLook.yaw, -1.6, 1.6); camLook.pitch = THREE.MathUtils.clamp(camLook.pitch, -0.6, 0.4);
      const seat = C.driverSeat.clone(); seat.y += 0.72; seat.z += 0.05;
      carGroup.updateMatrixWorld();
      const pos = seat.clone().applyMatrix4(carGroup.matrixWorld);
      cam.position.copy(pos);
      const yaw = ph.heading + camLook.yaw;
      const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(camLook.pitch - 0.08), Math.sin(camLook.pitch - 0.08), Math.cos(yaw) * Math.cos(camLook.pitch - 0.08));
      cam.lookAt(pos.clone().add(dir));
      cam.fov += (68 - cam.fov) * 0.1; cam.near = 0.05; cam.updateProjectionMatrix();
      C.body.visible = false; C.interior.visible = true;
      // retrovisor
      const mpos = new THREE.Vector3(0, C.H - 0.05, C.L / 2 - 1.5).applyMatrix4(carGroup.matrixWorld);
      mirrorCam.position.copy(mpos);
      mirrorCam.lookAt(mpos.clone().add(new THREE.Vector3(-Math.sin(ph.heading), -0.03, -Math.cos(ph.heading))));
      // pantalla GPS
      if (Math.floor(G.t * 10) % 2 === 0) { drawGPSScreen(C.gpsCanvas, ph.x, ph.z, ph.heading, G.gpsInstr); C.gpsTex.needsUpdate = true; }
    } else {
      C.body.visible = true; C.interior.visible = false;
      if (drag) camLook.yaw -= pointer.dx * 0.005; else camLook.yaw *= 0.95;
      const V = camView();
      const back = ph.heading + V.ang + camLook.yaw;
      const dist = V.dist + (V.id === 'atras' || V.id === 'lejos' ? Math.min(2.5, ph.speed * 0.06) : 0);
      const target = new THREE.Vector3(ph.x, V.id === 'arriba' ? 0.5 : 1.1, ph.z);
      const desired = new THREE.Vector3(ph.x + Math.sin(back) * dist, V.h + (V.id === 'arriba' ? ph.speed * 0.25 : ph.speed * 0.02), ph.z + Math.cos(back) * dist);
      cam.position.lerp(desired, 1 - Math.pow(V.id === 'atras' ? 0.002 : 0.0005, dt));
      cam.lookAt(target.x + Math.sin(ph.heading) * V.ahead, target.y, target.z + Math.cos(ph.heading) * V.ahead);
      cam.fov += ((62 + Math.min(14, ph.speed * 0.35)) - cam.fov) * 0.08; cam.near = 0.1; cam.updateProjectionMatrix();
    }
    return;
  }
  // a pie / interior
  if (drag) { P.camYaw -= pointer.dx * 0.006; P.camPitch = THREE.MathUtils.clamp(P.camPitch + pointer.dy * 0.004, -0.1, 1.2); }
  if (pointer.wheel) P.camDist = THREE.MathUtils.clamp(P.camDist + pointer.wheel * 0.5, 2, G.room ? 6 : 12);
  const FV = camView();
  // la cámara sigue a Gayane (detrás, lejos o arriba); en las vistas laterales y frontal queda fija para que el control sea cómodo
  if (!drag && P.speed > 0.1 && FV.ang === Math.PI) {
    let d = (P.rot + Math.PI) - P.camYaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    P.camYaw += d * Math.min(1, dt * 0.8);
  }
  const ty = human.group.position.y + 1.45;
  let dist = P.camDist;
  // evitar paredes
  if (G.room) {
    const R = G.room; const gx = R.group.position.x;
    for (let k = 0; k < 10; k++) {
      const cx = P.x + Math.sin(P.camYaw) * Math.cos(P.camPitch) * dist, cz = P.z + Math.cos(P.camYaw) * Math.cos(P.camPitch) * dist;
      if (cx > gx - R.W / 2 + 0.3 && cx < gx + R.W / 2 - 0.3 && cz > -R.D / 2 + 0.3 && cz < R.D / 2 - 0.3) break; dist *= 0.85;
    }
  } else {
    for (let k = 0; k < 8; k++) {
      const cx = P.x + Math.sin(P.camYaw) * Math.cos(P.camPitch) * dist, cz = P.z + Math.cos(P.camYaw) * Math.cos(P.camPitch) * dist;
      const c = collide(cx, cz, 0.3); if (!c.hit) break; dist *= 0.8;
    }
  }
  const desired = new THREE.Vector3(P.x + Math.sin(P.camYaw) * Math.cos(P.camPitch) * dist, ty + Math.sin(P.camPitch) * dist, P.z + Math.cos(P.camYaw) * Math.cos(P.camPitch) * dist);
  if (G.room) desired.y = Math.min(desired.y, G.room.H - 0.3);
  cam.position.lerp(desired, 1 - Math.pow(0.0001, dt));
  cam.lookAt(P.x, ty - 0.1, P.z);
  cam.fov += ((P.speed > 6 ? 70 : 60) - cam.fov) * 0.08; cam.near = 0.1; cam.updateProjectionMatrix(); // al correr, la cámara se abre: sensación de velocidad
}

// ---------- Interacciones ----------
// Se registran acciones dinámicas: {x,z,r,es,hy,key,action,room?}
export const dynamicInteractions = [];
export function addInteraction(o) { dynamicInteractions.push(o); return () => { const i = dynamicInteractions.indexOf(o); if (i >= 0) dynamicInteractions.splice(i, 1); }; }

function updateInteractions() {
  if (G.busy || G.busySoft || isBlocked()) { setPrompt(null); return; }
  const pp = playerPos(); const x = pp.x, z = pp.z;
  let best = null, bd = 1e9;
  const consider = (o, d) => { if (d < (o.r || 2.5) && d < bd) { bd = d; best = o; } };
  if (G.mode === 'interior' && G.room) {
    const gx = G.room.group.position.x;
    for (const s of G.room.spots) consider({ ...s, kind: 'spot' }, Math.hypot(x - (gx + s.x), z - s.z));
  } else if (G.mode === 'foot') {
    for (const L of Object.values(LOCS)) if (L.interior) consider({ kind: 'door', loc: L, es: 'Entrar: ' + L.es, hy: 'Մտնել՝ ' + L.hy, r: 3 }, Math.hypot(x - L.x, z - L.z));
    for (const s of BUS_STOPS) consider({ kind: 'bus', stop: s, es: 'Esperar el autobús', hy: 'Սպասել ավտոբուսին', r: 3 }, Math.hypot(x - s.x, z - s.z));
    if (G.peds) { const p = G.peds.nearest(x, z, 2.2); if (p) consider({ kind: 'ped', ped: p, es: 'Hablar con esta persona', hy: 'Խոսել այս մարդու հետ', r: 2.2 }, 1.5); }
    const dc = Math.hypot(x - G.carPhys.x, z - G.carPhys.z); if (dc < 4.5) consider({ kind: 'car', es: 'Subir al coche', hy: 'Նստել մեքենան', key: 'F', r: 4.5 }, dc + 1);
    const np = nearestParked(x, z); if (np) consider({ kind: 'car', es: 'Subir a este coche', hy: 'Նստել այս մեքենան', key: 'F', r: 4.5 }, np.d + 1);
  } else if (G.mode === 'car' && G.carPhys.speed < 1.5 && !G.taxiBusy) {
    // en coche, parada delante de un edificio: E para bajar y entrar directamente
    const cx = G.carPhys.x, cz = G.carPhys.z;
    for (const L of Object.values(LOCS)) if (L.interior) consider({ kind: 'cardoor', loc: L, es: 'Bajar y entrar: ' + L.es, hy: 'Իջնել և մտնել՝ ' + L.hy, r: 12 }, Math.min(Math.hypot(cx - L.x, cz - L.z), Math.hypot(cx - L.stopX, cz - L.stopZ)));
  }
  for (const o of dynamicInteractions) {
    if (o.when && !o.when()) continue;
    if ((o.mode || 'foot') !== G.mode && !(o.mode === 'any')) continue;
    if (o.room !== undefined && o.room !== (G.room ? G.room.id : null)) continue;
    const ox = typeof o.x === 'function' ? o.x() : o.x, oz = typeof o.z === 'function' ? o.z() : o.z;
    consider({ ...o, kind: 'dyn' }, Math.hypot(x - ox, z - oz) - 0.3);
  }
  interactList = best ? [best] : [];
  G._carDoor = !!best && best.kind === 'cardoor';
  if (!best) { setPrompt(null); return; }
  setPrompt(best.es, best.hy, best.key || 'E');
  const key = best.key === 'F' ? 'KeyF' : 'KeyE';
  if (pressed(key)) {
    if (best.kind === 'car') return; // gestionado en updateFoot
    if (best.kind === 'door') { enterRoom(best.loc.interior, best.loc); return; }
    if (best.kind === 'cardoor') { G.carPhys.speed = 0; G.carPhys.vx = G.carPhys.vz = 0; exitCar(); if (G.mode === 'foot') enterRoom(best.loc.interior, best.loc); return; }
    if (best.kind === 'spot') { if (best.id === 'salida') { exitRoom(); return; } runHooks('onSpot', best.id, G.room.id); return; }
    if (best.kind === 'bus') { runHooks('onSpot', 'bus', best.stop); return; }
    if (best.kind === 'ped') { runHooks('onSpot', 'ped', best.ped); return; }
    if (best.kind === 'dyn') { best.action(); return; }
  }
}

export function renderMirror(renderer) {
  if (G.mode !== 'car' || G.camMode !== 'interior' || !G.Q.mirrors || G.cameraOverride) return;
  const W = renderer.domElement.clientWidth, H = renderer.domElement.clientHeight;
  const mw = Math.min(260, W * 0.28), mh = mw * 0.28;
  const x = (W - mw) / 2, y = H - mh - 14;
  mirrorCam.aspect = mw / mh; mirrorCam.updateProjectionMatrix();
  carGroup.userData.car.interior.visible = false;
  renderer.setScissorTest(true); renderer.setScissor(x, y, mw, mh); renderer.setViewport(x, y, mw, mh);
  renderer.render(G.scene, mirrorCam);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  carGroup.userData.car.interior.visible = true;
  const el = document.getElementById('mirror'); el.style.display = 'block'; el.style.width = mw + 'px'; el.style.height = mh + 'px'; el.style.left = x + 'px'; el.style.top = (14) + 'px';
}
