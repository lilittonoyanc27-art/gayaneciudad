// Tráfico: coches IA que respetan semáforos, peatones y autobús
import * as THREE from 'three';
import { NAV, roadW, blockBounds, BLOCKS, SPECIAL_BLOCKS, HALF } from './layout.js';
import { buildCar, CAR_TYPES } from './car.js';
import { trafficPhase } from './city.js';
import { randomNPC } from './human.js';

const AI_COLORS = ['#f4f4f6', '#1f2a44', '#b8c0cc', '#9b1b30', '#2f5d50', '#e8d8c4', '#2b2b2b', '#4b6aa8', '#c46a3a', '#7d5ba6', '#e7a3c1', '#5aa9c9', '#f2d16b', '#e9eef5'];

export class Traffic {
  constructor(scene, count, rand = Math.random) {
    this.scene = scene; this.cars = []; this.rand = rand;
    const ids = [...NAV.keys()].filter(id => { const n = NAV.get(id); return Math.abs(n.x) <= HALF && Math.abs(n.z) <= HALF; });
    const types = Object.keys(CAR_TYPES);
    for (let i = 0; i < count; i++) {
      const isTaxi = i % 6 === 0;
      const g = buildCar(types[i % 3 === 0 ? 1 : i % 5 === 0 ? 2 : 0], { color: isTaxi ? '#ffffff' : AI_COLORS[i % AI_COLORS.length], taxi: isTaxi, lod: 1 });
      g.traverse(o => { if (o.isMesh) o.castShadow = false; });
      scene.add(g);
      const from = ids[Math.floor(rand() * ids.length)];
      const nb = NAV.get(from).n; const to = nb[Math.floor(rand() * nb.length)];
      const c = { g, from, to, s: rand() * 60, speed: 8, heading: 0, cruise: 9 + rand() * 4, honk: 0, len: (CAR_TYPES[g.userData.car.type] || {}).L || 4.2 };
      this.cars.push(c);
    }
  }
  segInfo(c) {
    const A = NAV.get(c.from), B = NAV.get(c.to);
    const dx = B.x - A.x, dz = B.z - A.z; const len = Math.hypot(dx, dz);
    const fx = dx / len, fz = dz / len;
    // carril derecho (en España se circula por la derecha): derecha = (-fz, fx)
    return { A, B, len, fx, fz, rx: -fz, rz: fx, axis: dx !== 0 ? 'x' : 'z' };
  }
  update(dt, t, player, playerSpeed) {
    const ph = trafficPhase(t);
    for (const c of this.cars) {
      const S = this.segInfo(c);
      const lane = (S.axis === 'x' && S.A.z === -100) ? 5.5 : 3.6;
      const B = S.B;
      let target = c.cruise;
      // semáforo en el nodo de destino
      const remaining = S.len - c.s;
      const crossHalf = (S.axis === 'x' ? roadW('x', B.x) : roadW('z', B.z)) / 2;
      if (Math.abs(B.x) <= 300 && Math.abs(B.z) <= 300) {
        const light = ph[S.axis];
        const stopDist = remaining - crossHalf - 2.5;
        if (light !== 'g' && stopDist > -1 && stopDist < 30) target = Math.min(target, Math.max(0, stopDist * 0.6 - 0.5));
      }
      // coche de delante
      for (const o of this.cars) {
        if (o === c) continue;
        if (o.from === c.from && o.to === c.to && o.s > c.s) { const gap = o.s - c.s - 6; if (gap < 14) target = Math.min(target, Math.max(0, gap * 0.8)); }
      }
      // jugadora delante
      const px = c.g.position.x, pz = c.g.position.z;
      if (player) {
        const dx = player.x - px, dz = player.z - pz;
        const along = dx * S.fx + dz * S.fz, lat = dx * S.rx + dz * S.rz;
        if (along > 0 && along < 16 && Math.abs(lat) < 2.6) { target = Math.min(target, Math.max(0, (along - 6) * 0.7)); if (along < 9 && playerSpeed < 1) c.honk += dt; }
        else c.honk = Math.max(0, c.honk - dt);
      }
      const acc = target > c.speed ? 2.5 : 7;
      c.speed += Math.sign(target - c.speed) * Math.min(Math.abs(target - c.speed), acc * dt);
      c.s += c.speed * dt;
      if (c.s >= S.len) {
        const nb = NAV.get(c.to).n.filter(id => id !== c.from && Math.abs(NAV.get(id).x) <= HALF + 1 && Math.abs(NAV.get(id).z) <= HALF + 1);
        const next = nb.length ? nb[Math.floor(this.rand() * nb.length)] : c.from;
        c.s -= S.len; c.from = c.to; c.to = next;
      }
      const S2 = this.segInfo(c);
      const lane2 = (S2.axis === 'x' && S2.A.z === -100) ? 5.5 : 3.6;
      const x = S2.A.x + S2.fx * c.s + S2.rx * lane2, z = S2.A.z + S2.fz * c.s + S2.rz * lane2;
      const h = Math.atan2(S2.fx, S2.fz);
      let dh = h - c.heading; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2;
      c.heading += dh * Math.min(1, dt * 5);
      c.g.position.x += (x - c.g.position.x) * Math.min(1, dt * 6);
      c.g.position.z += (z - c.g.position.z) * Math.min(1, dt * 6);
      c.g.rotation.y = c.heading;
      const P = c.g.userData.car;
      for (const w of P.wheels) w.spin.rotation.x += c.speed * dt / 0.34;
      P.tailMat.emissiveIntensity = c.speed < target - 0.2 || target < 1 ? 2.5 : 0.6;
      c.x = c.g.position.x; c.z = c.g.position.z;
    }
  }
  setNight(n) { for (const c of this.cars) c.g.userData.car.headMat.emissiveIntensity = 0.3 + n * 2.5; }
}

// ---- Peatones ----
export class Pedestrians {
  constructor(scene, count, rand = Math.random) {
    this.list = [];
    const blocks = BLOCKS.filter(b => !['retiro', 'lago', 'nieve', 'bolas', 'pista'].includes(SPECIAL_BLOCKS[b.cx + ',' + b.cz]) && Math.abs(b.cx) < 300 && Math.abs(b.cz) < 300);
    for (let i = 0; i < count; i++) {
      const B = blocks[Math.floor(rand() * blocks.length)];
      const b = blockBounds(B.cx, B.cz);
      const inset = 3.2;
      const rect = [[b.xmin + inset, b.zmin + inset], [b.xmax - inset, b.zmin + inset], [b.xmax - inset, b.zmax - inset], [b.xmin + inset, b.zmax - inset]];
      const h = randomNPC(rand(), { lod: 1 });
      h.group.traverse(o => { if (o.isMesh) o.castShadow = false; });
      scene.add(h.group);
      const dir = rand() < 0.5 ? 1 : -1;
      const p = { h, rect, seg: Math.floor(rand() * 4), s: rand(), dir, speed: 1.1 + rand() * 0.5, pause: 0, talking: false, id: i };
      this.list.push(p);
    }
  }
  update(dt, cam) {
    for (const p of this.list) {
      const near = Math.hypot(p.h.group.position.x - cam.x, p.h.group.position.z - cam.z);
      p.h.group.visible = near < 160;
      if (p.talking) { if (near < 60) p.h.update(dt, { mode: 'talk' }); continue; }
      if (p.pause > 0) { p.pause -= dt; if (near < 60) p.h.update(dt, { mode: 'idle' }); continue; }
      const a = p.rect[p.seg], b = p.rect[(p.seg + (p.dir > 0 ? 1 : 3)) % 4];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      p.s += p.speed * dt / len;
      if (p.s >= 1) { p.s = 0; p.seg = (p.seg + (p.dir > 0 ? 1 : 3)) % 4; if (Math.random() < 0.15) p.pause = 2 + Math.random() * 4; }
      const x = a[0] + (b[0] - a[0]) * p.s, z = a[1] + (b[1] - a[1]) * p.s;
      p.h.group.position.set(x, 0.18, z);
      p.h.group.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
      if (near < 60) p.h.update(dt, { mode: 'walk', speed: p.speed });
    }
  }
  nearest(x, z, max = 2.5) {
    let best = null, bd = max;
    for (const p of this.list) { const d = Math.hypot(p.h.group.position.x - x, p.h.group.position.z - z); if (d < bd) { bd = d; best = p; } }
    return best;
  }
}

// ---- Autobús ----
export function buildBus() {
  const g = new THREE.Group();
  const red = new THREE.MeshPhysicalMaterial({ color: '#c2185b', metalness: 0.4, roughness: 0.35, clearcoat: 1 });
  const white = new THREE.MeshStandardMaterial({ color: '#f5f5f5' });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#1d2633', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.8 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.4, 12), red); b.position.y = 1.65; b.castShadow = true; g.add(b);
  const w = new THREE.Mesh(new THREE.BoxGeometry(2.57, 1.0, 11), glass); w.position.set(0, 2.15, -0.2); g.add(w);
  const fw = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.4, 0.05), glass); fw.position.set(0, 2.0, 6.01); g.add(fw);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 11.5), white); roof.position.y = 2.95; g.add(roof);
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 48; const sg = sc.getContext('2d'); sg.fillStyle = '#111'; sg.fillRect(0, 0, 256, 48); sg.fillStyle = '#ffb300'; sg.font = 'bold 30px monospace'; sg.fillText('27 SOL-RETIRO', 8, 35);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.35), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc) })); sign.position.set(0, 2.7, 6.03); g.add(sign);
  const tireM = new THREE.MeshStandardMaterial({ color: '#111' });
  for (const [x, z] of [[1.2, 4], [-1.2, 4], [1.2, -3.8], [-1.2, -3.8]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16), tireM); t.rotation.z = Math.PI / 2; t.position.set(x, 0.5, z); g.add(t); }
  const hl = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: 1.5 });
  for (const sx of [-0.9, 0.9]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.05), hl); l.position.set(sx, 0.8, 6.02); g.add(l); }
  return g;
}
