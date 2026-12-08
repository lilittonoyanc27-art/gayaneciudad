// Lugares emblemáticos de Madrid construidos con geometría procedural
import * as THREE from 'three';
import * as TX from './textures.js';
import { addBox, addCircle } from './layout.js';

export const LM = { stalls: [], photoSpots: [], rink: null, solTree: null, arena: null, snowField: null, giantField: null, igloo: null };

const S = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
let snowMat;
function snowM() { if (!snowMat) { const t = TX.snowTex(); snowMat = S('#f4f7fc', { map: t, roughness: 0.95 }); } return snowMat; }
function facadeMat(style, tint = '#ffffff', mu = 8, mv = 10.8) {
  const f = TX.facade(style);
  return S(tint, { map: f.map, emissiveMap: f.emissive, emissive: '#ffffff', emissiveIntensity: 0.2 });
}
function box(w, h, d, mat, x, y, z, parent, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
function uvScale(geo, su, sv) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; }
function texturedBox(w, h, d, mat, x, y, z, parent, mu = 8, mv = 10.8) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / mu, uv.getY(i) * dims[f][1] / mv); }
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function snowCover(parent, x0, x1, z0, z1) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, snowM()); m.position.set((x0 + x1) / 2, 0.2, (z0 + z1) / 2); m.receiveShadow = true; parent.add(m); return m;
}
function addLabel(parent, text, x, y, z, color = '#ffffff') {
  const t = TX.signTex(text, { bg: 'rgba(0,0,0,0)', fg: color, border: null, w: 512, h: 96, font: 'bold 54px Georgia' });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  sp.scale.set(14, 2.6, 1); sp.position.set(x, y, z); parent.add(sp); return sp;
}
function bench(parent, x, z, rot) {
  const g = new THREE.Group(); g.position.set(x, 0.2, z); g.rotation.y = rot;
  box(1.8, 0.08, 0.45, S('#6d4c41'), 0, 0.45, 0, g); box(1.8, 0.45, 0.06, S('#6d4c41'), 0, 0.75, 0.2, g);
  box(1.8, 0.06, 0.45, snowM(), 0, 0.52, 0, g);
  for (const sx of [-0.75, 0.75]) box(0.06, 0.45, 0.4, S('#222'), sx, 0.22, 0, g);
  parent.add(g);
}
function stoneFigure(parent, x, y, z, s = 1, mat) {
  mat = mat || S('#5f6b63', { metalness: 0.4, roughness: 0.5 });
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.2, 4, 8), mat); body.position.y = 1; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), mat); head.position.y = 2.05; g.add(head);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.8, 4, 6), mat); arm.position.set(0.4, 1.5, 0.2); arm.rotation.z = -0.9; g.add(arm);
  parent.add(g); return g;
}

export function buildLandmark(type, root, B, b, ctx) {
  const g = new THREE.Group(); root.add(g);
  const { extraTrees, lamps, rand } = ctx;
  const cx = B.cx, cz = B.cz;
  const W = b.xmax - b.xmin, D = b.zmax - b.zmin;
  switch (type) {
    case 'palacio': {
      const stone = facadeMat(0, '#fffdf8');
      const pw = 66, pd = 56, h = 24, wing = 14;
      const x0 = cx - pw / 2 - 2, z0 = cz - pd / 2;
      texturedBox(pw, h, wing, stone, cx - 2, h / 2, z0 + wing / 2, g);
      texturedBox(pw, h, wing, stone, cx - 2, h / 2, z0 + pd - wing / 2, g);
      texturedBox(wing, h, pd - 2 * wing, stone, x0 + wing / 2, h / 2, cz, g);
      texturedBox(wing, h, pd - 2 * wing, stone, x0 + pw - wing / 2, h / 2, cz, g);
      // zócalo de granito
      const gran = S('#a59f96');
      box(pw + 1.2, 4, pd + 1.2, gran, cx - 2, 2, cz, g);
      // pilastras
      const pil = S('#f4efe6'); const pilGeo = new THREE.BoxGeometry(0.9, h - 6, 0.6);
      const pils = [];
      for (let x = x0 + 2; x <= x0 + pw - 2; x += 4.2) { pils.push([x, z0 - 0.3]); pils.push([x, z0 + pd + 0.3]); }
      for (let z = z0 + 2; z <= z0 + pd - 2; z += 4.2) { pils.push([x0 - 0.3, z, 1]); pils.push([x0 + pw + 0.3, z, 1]); }
      const im = new THREE.InstancedMesh(pilGeo, pil, pils.length); const mtx = new THREE.Matrix4();
      pils.forEach(([x, z, r], i) => { mtx.makeRotationY(r ? Math.PI / 2 : 0); mtx.setPosition(x, 4 + (h - 6) / 2, z); im.setMatrixAt(i, mtx); }); g.add(im);
      // balaustrada y estatuas
      const bal = S('#efe9de');
      box(pw + 1, 1.4, 1, bal, cx - 2, h + 0.7, z0, g); box(pw + 1, 1.4, 1, bal, cx - 2, h + 0.7, z0 + pd, g);
      box(1, 1.4, pd, bal, x0, h + 0.7, cz, g); box(1, 1.4, pd, bal, x0 + pw, h + 0.7, cz, g);
      for (let x = x0; x <= x0 + pw; x += 8.25) { stoneFigure(g, x, h + 1.4, z0, 0.9, S('#e8e2d6')); stoneFigure(g, x, h + 1.4, z0 + pd, 0.9, S('#e8e2d6')); }
      // tejados nevados
      box(pw - 1, 0.6, wing - 1, snowM(), cx - 2, h + 0.3, z0 + wing / 2, g); box(pw - 1, 0.6, wing - 1, snowM(), cx - 2, h + 0.3, z0 + pd - wing / 2, g);
      // cúpula de la capilla
      const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), S('#4a5a6a', { metalness: 0.5, roughness: 0.35 }));
      dome.position.set(cx - 2, h + 4, cz); g.add(dome);
      box(10, 4, 10, stone, cx - 2, h + 2, cz, g);
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 3, 8), S('#e8e2d6')); lantern.position.set(cx - 2, h + 11, cz); g.add(lantern);
      // banderas
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), new THREE.MeshStandardMaterial({ color: '#c62828', side: THREE.DoubleSide }));
      flag.position.set(cx - 2, h + 15, z0 + pd / 2); g.add(flag);
      const fpole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6), S('#ddd')); fpole.position.set(cx - 3.5, h + 13, z0 + pd / 2); g.add(fpole);
      addBox(x0 - 1, x0 + pw + 1, z0 - 1, z0 + pd + 1, h);
      addLabel(g, 'PALACIO REAL', cx - 2, h + 20, cz);
      LM.photoSpots.push({ id: 'palacio', es: 'Palacio Real', hy: 'Թագավորական պալատ', x: cx, y: 14, z: cz });
      break;
    }
    case 'palacioJardin': {
      snowCover(g, b.xmin + 1, b.xmax - 1, b.zmin + 1, b.zmax - 1);
      const hedge = S('#2f5a3a', { roughness: 1 });
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        if (i === 0 && j === 0) continue;
        box(10, 1.2, 10, hedge, cx + i * 14, 0.8, cz + j * 14, g); box(10, 0.15, 10, snowM(), cx + i * 14, 1.47, cz + j * 14, g, false);
        addBox(cx + i * 14 - 5, cx + i * 14 + 5, cz + j * 14 - 5, cz + j * 14 + 5, 1.5);
      }
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.2, 0.8, 32), S('#cfc8bd')); basin.position.set(cx, 0.6, cz); g.add(basin);
      const ice = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.1, 32), S('#cfe6ff', { roughness: 0.1, metalness: 0.2, map: TX.iceTex() })); ice.position.set(cx, 0.95, cz); g.add(ice);
      addCircle(cx, cz, 4.2);
      for (let k = 0; k < 10; k++) extraTrees.push([b.xmin + 3 + rand() * (W - 6), k % 2 ? b.zmin + 2 : b.zmax - 2, 'pine']);
      break;
    }
    case 'plazaEspana': {
      snowCover(g, b.xmin + 1, b.xmax - 1, b.zmin + 1, b.zmax - 1);
      // estanque helado
      const pond = new THREE.Mesh(new THREE.BoxGeometry(34, 0.3, 10), S('#d8ecff', { roughness: 0.08, metalness: 0.25, map: TX.iceTex() }));
      pond.position.set(cx, 0.25, cz + 14); g.add(pond);
      box(36, 0.6, 1, S('#bdb5a8'), cx, 0.4, cz + 8.5, g); box(36, 0.6, 1, S('#bdb5a8'), cx, 0.4, cz + 19.5, g);
      addBox(cx - 18, cx + 18, cz + 8, cz + 20, 1);
      // monumento a Cervantes
      const st = S('#cbc2b2');
      box(10, 2, 8, st, cx, 1.2, cz - 6, g); box(7, 3, 5.5, st, cx, 3.6, cz - 6, g);
      const col = new THREE.Mesh(new THREE.BoxGeometry(3.4, 14, 3.4), st); col.position.set(cx, 12, cz - 6); col.castShadow = true; g.add(col);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 12), S('#8a9a8f', { metalness: 0.4 })); globe.position.set(cx, 20.5, cz - 6); g.add(globe);
      const bronze = S('#4d5a4f', { metalness: 0.5, roughness: 0.45 });
      stoneFigure(g, cx - 2, 0.2, cz - 1.5, 1.1, bronze); stoneFigure(g, cx + 2.4, 0.2, cz - 1.5, 1.0, bronze);
      // caballo de Don Quijote (simplificado)
      const horse = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1.6, 4, 8), bronze); horse.rotation.z = Math.PI / 2; horse.position.set(cx - 2, 1.6, cz - 0.5); g.add(horse);
      stoneFigure(g, cx, 5.1, cz - 6, 1.1, S('#e8e2d6'));
      addBox(cx - 5, cx + 5, cz - 10, cz - 2, 6);
      for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; extraTrees.push([cx + Math.cos(a) * 34, cz + Math.sin(a) * 34, k % 3 ? 'pine' : 'tree']); }
      for (let k = 0; k < 4; k++) bench(g, cx - 15 + k * 10, cz - 20, 0);
      LM.giantField = { x: cx + 18, z: cz - 18 };
      addLabel(g, 'PLAZA DE ESPAÑA', cx, 26, cz - 6);
      LM.photoSpots.push({ id: 'plazaEspana', es: 'Monumento a Cervantes', hy: 'Սերվանտեսի հուշարձանը', x: cx, y: 10, z: cz - 6 });
      break;
    }
    case 'torres': {
      const m1 = facadeMat(4, '#f0ece6'), m2 = facadeMat(7, '#ffffff');
      texturedBox(44, 60, 30, m1, cx - 12, 30, cz + 10, g);
      texturedBox(22, 26, 18, m1, cx - 12, 73, cz + 10, g);
      texturedBox(20, 110, 18, m2, cx + 24, 55, cz - 16, g);
      box(16, 4, 14, S('#ccd'), cx + 24, 112, cz - 16, g);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 14), S('#ccc', { metalness: 0.7 })); ant.position.set(cx + 24, 120, cz - 16); g.add(ant);
      addBox(cx - 34, cx + 10, cz - 5, cz + 25, 60); addBox(cx + 14, cx + 34, cz - 25, cz - 7, 110);
      break;
    }
    case 'sol': {
      // pavimento claro
      const pv = TX.pavementTex().clone(); pv.repeat.set(10, 10); pv.needsUpdate = true;
      const plaza = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, D - 2), S('#ffffff', { map: pv, roughness: 0.8 }));
      plaza.rotation.x = -Math.PI / 2; plaza.position.set(cx, 0.19, cz); plaza.receiveShadow = true; g.add(plaza);
      // Casa de Correos (ladrillo) con torre del reloj
      const brick = TX.brickTex().clone(); brick.repeat.set(8, 3); brick.needsUpdate = true;
      const bm = S('#ffffff', { map: brick });
      const hz = b.zmax - 12;
      box(54, 18, 18, bm, cx, 9, hz, g);
      box(54.6, 1, 18.6, S('#efe9de'), cx, 18.5, hz, g);
      box(54, 0.5, 18, snowM(), cx, 19.2, hz, g);
      for (let x = -24; x <= 24; x += 6) { box(1.6, 2.6, 0.4, S('#f3efe8'), cx + x, 13, hz - 9.1, g); box(1.2, 2.2, 0.3, S('#2e3a4c', { roughness: 0.2, metalness: 0.3 }), cx + x, 13, hz - 9.2, g); box(1.6, 2.6, 0.4, S('#f3efe8'), cx + x, 7, hz - 9.1, g); box(1.2, 2.2, 0.3, S('#2e3a4c', { roughness: 0.2 }), cx + x, 7, hz - 9.2, g); }
      box(5, 4.4, 0.4, S('#3a2a20'), cx, 2.2, hz - 9.1, g);
      box(8, 6, 6, S('#efe9de'), cx, 22, hz - 4, g);
      // reloj
      const cc = document.createElement('canvas'); cc.width = cc.height = 128; const c2 = cc.getContext('2d');
      c2.fillStyle = '#fff'; c2.beginPath(); c2.arc(64, 64, 60, 0, 7); c2.fill(); c2.strokeStyle = '#222'; c2.lineWidth = 4; c2.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c2.fillStyle = '#222'; c2.fillRect(64 + Math.cos(a) * 50 - 2, 64 + Math.sin(a) * 50 - 2, 4, 4); }
      const clockTex = new THREE.CanvasTexture(cc);
      const clock = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), new THREE.MeshStandardMaterial({ map: clockTex, emissive: '#fff8e0', emissiveMap: clockTex, emissiveIntensity: 0.4 }));
      clock.position.set(cx, 22.5, hz - 7.05); clock.rotation.y = Math.PI; g.add(clock);
      LM.clockHands = [];
      for (const [len, w] of [[1.3, 0.14], [1.9, 0.09]]) {
        const hand = new THREE.Mesh(new THREE.PlaneGeometry(w, len), new THREE.MeshBasicMaterial({ color: '#111' }));
        hand.geometry.translate(0, len / 2, 0); hand.position.set(cx, 22.5, hz - 7.1); hand.rotation.y = Math.PI; g.add(hand); LM.clockHands.push(hand);
      }
      const bell = new THREE.Mesh(new THREE.ConeGeometry(2, 3.5, 4), S('#384250', { metalness: 0.5 })); bell.position.set(cx, 26.7, hz - 4); bell.rotation.y = Math.PI / 4; g.add(bell);
      addBox(cx - 27, cx + 27, hz - 9, hz + 9, 18);
      // El Oso y el Madroño
      const bronze = S('#5b4a3a', { metalness: 0.55, roughness: 0.45 });
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 2, 8), S('#d8d0c4')); ped.position.set(cx + 18, 1.2, cz - 10); g.add(ped);
      const bear = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 1.0, 6, 10), bronze); bear.position.set(cx + 17.6, 3.2, cz - 10); bear.rotation.z = 0.35; g.add(bear);
      const bh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), bronze); bh.position.set(cx + 18.3, 4.4, cz - 10); g.add(bh);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 3.6, 8), bronze); trunk.position.set(cx + 18.8, 4, cz - 10); g.add(trunk);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), bronze); crown.position.set(cx + 18.8, 6.3, cz - 10); g.add(crown);
      addCircle(cx + 18, cz - 10, 1.8);
      // Kilómetro cero
      const kmT = TX.signTex('KM 0', { bg: '#d9cfc0', fg: '#3a3a3a', border: '#8d7b68', w: 256, h: 256, font: 'bold 70px Georgia', glow: false });
      const km = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshStandardMaterial({ map: kmT })); km.rotation.x = -Math.PI / 2; km.position.set(cx, 0.21, hz - 11); g.add(km);
      // Gran árbol de Navidad de luces
      const tx = cx - 6, tz = cz - 8;
      LM.solTree = { x: tx, z: tz, h: 20 };
      const cone = new THREE.Mesh(new THREE.ConeGeometry(6, 20, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#173826', transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 1 }));
      cone.position.set(tx, 10.2, tz); g.add(cone);
      const bulbs = []; const N = 700;
      for (let i = 0; i < N; i++) { const t = i / N; const a = t * Math.PI * 2 * 16; const r = 6 * (1 - t) + 0.1; bulbs.push([tx + Math.cos(a) * r, 0.2 + t * 20, tz + Math.sin(a) * r]); }
      const bg = new THREE.SphereGeometry(0.12, 6, 4); const bmat = new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false });
      const bi = new THREE.InstancedMesh(bg, bmat, N); const mtx = new THREE.Matrix4(); const col = new THREE.Color();
      bulbs.forEach((p, i) => { mtx.makeTranslation(...p); bi.setMatrixAt(i, mtx); col.set(['#ffe9a8', '#ffb3de', '#ffffff', '#d1b3ff'][i % 4]).multiplyScalar(1.6); bi.setColorAt(i, col); });
      g.add(bi);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(1.1), new THREE.MeshBasicMaterial({ color: '#fff2b0', toneMapped: false })); star.scale.set(1, 1.3, 0.4); star.position.set(tx, 21, tz); g.add(star);
      LM.solStar = star;
      addCircle(tx, tz, 6.2);
      // fuentes
      for (const fx of [-22, 22]) {
        const f = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.3, 0.9, 32), S('#d5cdbf')); f.position.set(cx + fx, 0.6, cz + 8); g.add(f);
        const ice = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.1, 32), S('#d6ecff', { roughness: 0.05, metalness: 0.3 })); ice.position.set(cx + fx, 1.0, cz + 8); g.add(ice);
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 3, 12), S('#d5cdbf')); p.position.set(cx + fx, 2, cz + 8); g.add(p);
        addCircle(cx + fx, cz + 8, 4.3);
      }
      for (const [x, z] of [[-30, -30], [30, -30], [-30, 0], [30, 0]]) lamps.push([cx + x, cz + z]);
      addLabel(g, 'PUERTA DEL SOL', cx, 30, hz - 4);
      LM.photoSpots.push({ id: 'sol', es: 'Árbol de Navidad de Sol', hy: 'Սոլի տոնածառը', x: tx, y: 10, z: tz });
      LM.photoSpots.push({ id: 'oso', es: 'El Oso y el Madroño', hy: 'Արջն ու ելակենին', x: cx + 18, y: 4, z: cz - 10 });
      break;
    }
    case 'plazaMayor': {
      const pv = TX.pavementTex().clone(); pv.repeat.set(10, 10); pv.needsUpdate = true;
      const plaza = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, D - 2), S('#ffffff', { map: pv }));
      plaza.rotation.x = -Math.PI / 2; plaza.position.set(cx, 0.19, cz); plaza.receiveShadow = true; g.add(plaza);
      const red = facadeMat(5, '#e9a08f');
      const arc = TX.shopfront(1);
      const arcM = S('#ffffff', { map: arc.map, emissiveMap: arc.emissive, emissive: '#ffffff', emissiveIntensity: 0.4 });
      const dep = 11, h = 17, gap = 7;
      const x0 = b.xmin + 2, x1 = b.xmax - 2, z0 = b.zmin + 2, z1 = b.zmax - 2;
      const wings = [
        [x0, cx - gap / 2, z0, z0 + dep], [cx + gap / 2, x1, z0, z0 + dep], // norte (con hueco)
        [x0, x1, z1 - dep, z1], // sur
        [x0, x0 + dep, z0 + dep, z1 - dep], // oeste
        [x1 - dep, x1, z0 + dep, cz - gap / 2], [x1 - dep, x1, cz + gap / 2, z1 - dep], // este (con hueco)
      ];
      for (const [a, bb, c, d] of wings) {
        const w = bb - a, dd = d - c;
        texturedBox(w, 4.5, dd, arcM, (a + bb) / 2, 2.25, (c + d) / 2, g, 8, 4.6);
        texturedBox(w, h - 4.5, dd, red, (a + bb) / 2, 4.5 + (h - 4.5) / 2, (c + d) / 2, g);
        box(w + 0.4, 0.8, dd + 0.4, S('#5b6470', { metalness: 0.3 }), (a + bb) / 2, h + 0.4, (c + d) / 2, g);
        box(w, 0.4, dd, snowM(), (a + bb) / 2, h + 1, (c + d) / 2, g);
        addBox(a, bb, c, d, h);
      }
      // torres de la Casa de la Panadería
      for (const tx of [x0 + 8, x1 - 8]) {
        box(6, 8, 6, red, tx, h + 4, z0 + dep / 2, g);
        const sp = new THREE.Mesh(new THREE.ConeGeometry(4.2, 9, 4), S('#3f4955', { metalness: 0.4, roughness: 0.4 })); sp.rotation.y = Math.PI / 4; sp.position.set(tx, h + 12.5, z0 + dep / 2); g.add(sp);
      }
      // estatua ecuestre de Felipe III
      const bronze = S('#3e4a42', { metalness: 0.55, roughness: 0.4 });
      box(4, 3.4, 6, S('#d5cdbf'), cx, 1.9, cz, g);
      const horse = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 2.0, 6, 10), bronze); horse.rotation.x = Math.PI / 2; horse.position.set(cx, 5, cz); g.add(horse);
      const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.2, 4, 8), bronze); neck.position.set(cx, 6, cz - 1.6); neck.rotation.x = -0.6; g.add(neck);
      for (const [lx, lz] of [[-0.4, -1], [0.4, -1], [-0.4, 1], [0.4, 1]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 1.6), bronze); l.position.set(cx + lx, 3.9, cz + lz); g.add(l); }
      stoneFigure(g, cx, 5, cz + 0.2, 0.9, bronze);
      addBox(cx - 2, cx + 2, cz - 3, cz + 3, 4);
      // Mercado navideño: casetas
      const goods = [
        { es: 'Figuras de belén', hy: 'Ծննդյան տեսարանի արձանիկներ', item: 'belen', price: 15, color: '#8d6e63' },
        { es: 'Bolas de Navidad', hy: 'Տոնածառի խաղալիքներ', item: 'bolas', price: 8, color: '#e53935' },
        { es: 'Turrón', hy: 'Տուռոն (քաղցրավենիք)', item: 'turron', price: 6, color: '#fbc02d' },
        { es: 'Gorros y bufandas', hy: 'Գլխարկներ և շարֆեր', item: 'gorro', price: 12, color: '#8e24aa' },
        { es: 'Velas aromáticas', hy: 'Բուրավետ մոմեր', item: 'vela', price: 9, color: '#ffb74d' },
        { es: 'Pelucas de colores', hy: 'Գունավոր կեղծամներ', item: 'peluca', price: 7, color: '#00acc1' },
        { es: 'Postales de Madrid', hy: 'Մադրիդի բացիկներ', item: 'postal', price: 3, color: '#5c6bc0' },
        { es: 'Muñecos de peluche', hy: 'Փափուկ խաղալիքներ', item: 'peluche', price: 14, color: '#f06292' },
      ];
      const roofA = S('#c62828'), roofB = S('#fafafa'), wood = S('#ffffff', { map: TX.woodTex('#8d6748') });
      let k = 0;
      for (const sx of [-16, -5.5, 5.5, 16]) for (const sz of [-9, 9]) {
        const G = goods[k++ % goods.length];
        const sg = new THREE.Group(); sg.position.set(cx + sx, 0.2, cz + sz + (sz > 0 ? 3 : -3)); sg.rotation.y = sz > 0 ? Math.PI : 0; g.add(sg);
        box(5, 2.6, 3, wood, 0, 1.3, 0.5, sg);
        box(5, 1.1, 0.8, wood, 0, 0.55, -1.3, sg);
        const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.4, 1.6, 4, 1), k % 2 ? roofA : roofB); roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 0.75); roof.position.set(0, 3.4, 0); sg.add(roof);
        const sn = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.2, 0.9, 4, 1), snowM()); sn.rotation.y = Math.PI / 4; sn.scale.set(1.1, 1, 0.7); sn.position.set(0, 3.95, 0); sg.add(sn);
        for (let i = 0; i < 7; i++) { const it = new THREE.Mesh(i % 2 ? new THREE.SphereGeometry(0.16, 8, 6) : new THREE.BoxGeometry(0.3, 0.3, 0.3), S(G.color, { roughness: 0.4, metalness: 0.2 })); it.position.set(-2 + i * 0.65, 1.25, -1.3); sg.add(it); }
        const st = TX.signTex(G.es, { bg: '#2e1b12', fg: '#ffe0b2', border: '#ffcc80', w: 512, h: 96, font: 'bold 44px Georgia' });
        const sgn = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.8), new THREE.MeshStandardMaterial({ map: st, emissiveMap: st, emissive: '#fff', emissiveIntensity: 0.5 }));
        sgn.position.set(0, 2.85, -1.02); sgn.rotation.y = Math.PI; sg.add(sgn);
        // guirnalda de bombillas
        const lb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 5, 4), new THREE.MeshBasicMaterial({ color: '#ffe8b0', toneMapped: false }), 14);
        const mm = new THREE.Matrix4(); for (let i = 0; i < 14; i++) { mm.makeTranslation(-2.4 + i * 0.37, 2.55 - Math.sin(i / 13 * Math.PI) * 0.2, -1.05); lb.setMatrixAt(i, mm); } sg.add(lb);
        const wp = new THREE.Vector3(0, 0, -2.4).applyEuler(sg.rotation).add(sg.position);
        const vp = new THREE.Vector3(0, 0, 0.6).applyEuler(sg.rotation).add(sg.position);
        LM.stalls.push({ ...G, x: wp.x, z: wp.z, vx: vp.x, vz: vp.z, rot: sg.rotation.y });
        const bx = new THREE.Vector3(0, 0, 0.3).applyEuler(sg.rotation).add(sg.position);
        addBox(bx.x - 2.6, bx.x + 2.6, bx.z - 1.9, bx.z + 1.9, 3);
      }
      addLabel(g, 'MERCADO NAVIDEÑO', cx, 24, z0 + dep / 2);
      LM.photoSpots.push({ id: 'plazaMayor', es: 'Plaza Mayor', hy: 'Մայոր հրապարակ', x: cx, y: 5, z: cz });
      break;
    }
    case 'retiro': case 'lago': case 'nieve': case 'bolas': {
      snowCover(g, b.xmin + 0.5, b.xmax - 0.5, b.zmin + 0.5, b.zmax - 0.5);
      // camino de tierra/pavimento
      const pathM = S('#cfc7bb', { roughness: 0.95 });
      const p1 = new THREE.Mesh(new THREE.PlaneGeometry(4, D - 2), pathM); p1.rotation.x = -Math.PI / 2; p1.position.set(cx, 0.21, cz); g.add(p1);
      const p2 = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, 4), pathM); p2.rotation.x = -Math.PI / 2; p2.position.set(cx, 0.21, cz); g.add(p2);
      // verja perimetral con huecos
      const fenceM = S('#1e2a24', { metalness: 0.5 });
      const nTrees = type === 'retiro' ? 26 : 16;
      for (let k = 0; k < nTrees; k++) {
        let x = b.xmin + 3 + rand() * (W - 6), z = b.zmin + 3 + rand() * (D - 6);
        if (Math.abs(x - cx) < 6 || Math.abs(z - cz) < 6) continue;
        if (type === 'lago' && Math.abs(x - cx) < 28 && Math.abs(z - cz) < 20) continue;
        if ((type === 'nieve' || type === 'bolas') && Math.abs(x - cx) < 30 && Math.abs(z - cz) < 30) continue;
        if (type === 'retiro' && Math.hypot(x - (cx + 18), z - (cz + 18)) < 16) continue;
        extraTrees.push([x, z, rand() < 0.6 ? 'pine' : 'tree']);
      }
      for (let k = 0; k < 4; k++) bench(g, cx + 4, cz - 30 + k * 18, -Math.PI / 2);
      lamps.push([cx + 3, cz - 20], [cx + 3, cz + 20], [cx - 20, cz + 3], [cx + 20, cz + 3]);
      if (type === 'retiro') {
        // Palacio de Cristal
        const glass = new THREE.MeshStandardMaterial({ color: '#dff1ff', transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.4 });
        const px = cx + 18, pz = cz + 18;
        box(22, 9, 14, glass, px, 4.7, pz, g, false);
        const vault = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 22, 24, 1, true, 0, Math.PI), glass); vault.rotation.z = Math.PI / 2; vault.rotation.y = 0; vault.position.set(px, 9.2, pz); g.add(vault);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass); dome.position.set(px, 14, pz); g.add(dome);
        const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(22, 9, 14, 8, 3, 5)), new THREE.LineBasicMaterial({ color: '#f5f5f5' })); frame.position.set(px, 4.7, pz); g.add(frame);
        box(24, 0.5, 16, S('#d6cfc3'), px, 0.25, pz, g);
        addBox(px - 11, px + 11, pz - 7, pz + 7, 9);
        LM.photoSpots.push({ id: 'cristal', es: 'Palacio de Cristal', hy: 'Բյուրեղյա պալատ', x: px, y: 6, z: pz });
        addLabel(g, 'PARQUE DEL RETIRO', cx, 16, cz - 30);
      }
      if (type === 'lago') {
        const lake = new THREE.Mesh(new THREE.PlaneGeometry(50, 30), S('#dbeeff', { map: TX.iceTex(), roughness: 0.06, metalness: 0.3 }));
        lake.rotation.x = -Math.PI / 2; lake.position.set(cx - 2, 0.24, cz + 2); g.add(lake);
        const edge = S('#bfb6a8');
        box(52, 0.6, 1, edge, cx - 2, 0.4, cz - 13.5, g); box(52, 0.6, 1, edge, cx - 2, 0.4, cz + 17.5, g);
        box(1, 0.6, 31, edge, cx - 28, 0.4, cz + 2, g);
        // monumento a Alfonso XII (columnata semicircular)
        const st = S('#d9d2c5'); const mx = cx + 30, mz = cz + 2;
        for (let k = 0; k <= 12; k++) { const a = -Math.PI / 2 + k / 12 * Math.PI; const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 9, 12), st); col.position.set(mx + Math.cos(a) * 10, 4.7, mz + Math.sin(a) * 10); g.add(col); }
        const ring = new THREE.Mesh(new THREE.TorusGeometry(10, 0.7, 6, 32, Math.PI), st); ring.rotation.x = Math.PI / 2; ring.rotation.z = -Math.PI / 2; ring.position.set(mx, 9.4, mz); g.add(ring);
        box(5, 4, 5, st, mx - 2, 2, mz, g);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 14, 16), st); col.position.set(mx - 2, 11, mz); g.add(col);
        stoneFigure(g, mx - 2, 18, mz, 1.3, S('#47534b', { metalness: 0.5 }));
        addBox(mx - 5, mx + 10, mz - 10, mz + 10, 9);
        addBox(cx - 28, cx + 24, cz - 13, cz + 17, 0.5);
        // barcas
        for (let k = 0; k < 4; k++) { const boat = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 2.2, 4, 8), S('#1565c0')); boat.rotation.z = Math.PI / 2; boat.scale.set(1, 1, 0.5); boat.position.set(cx - 20 + k * 3, 0.35, cz - 11); g.add(boat); }
        LM.photoSpots.push({ id: 'lago', es: 'Monumento a Alfonso XII', hy: 'Ալֆոնսո XII-ի հուշարձանը', x: mx, y: 8, z: mz });
      }
      if (type === 'nieve') { LM.snowField = { x: cx - 14, z: cz - 14 }; LM.igloo = { x: cx + 16, z: cz + 16 }; }
      if (type === 'bolas') {
        LM.arena = { x: cx, z: cz };
        const wm = snowM();
        for (const [x, z, r] of [[-10, -8, 0], [8, -12, 0.4], [12, 6, 1.2], [-8, 10, 0.6], [0, 0, 0.2], [-18, -2, 1.5], [18, -2, 1.5]]) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(5, 1.3, 1.2), wm); wall.position.set(cx + x, 0.8, cz + z); wall.rotation.y = r; wall.castShadow = true; g.add(wall);
          const c = Math.cos(r), s = Math.sin(r);
          addCircle(cx + x - c * 1.6, cz + z + s * 1.6, 0.8); addCircle(cx + x, cz + z, 0.8); addCircle(cx + x + c * 1.6, cz + z - s * 1.6, 0.8);
        }
      }
      break;
    }
    case 'pista': {
      const rw = 46, rd = 28;
      box(W - 1, 0.2, D - 1, S('#d0d6e0'), cx, 0.2, cz, g, false);
      const ice = new THREE.Mesh(new THREE.PlaneGeometry(rw, rd), S('#e6f3ff', { map: TX.iceTex(), roughness: 0.05, metalness: 0.35 }));
      ice.rotation.x = -Math.PI / 2; ice.position.set(cx, 0.32, cz); ice.receiveShadow = true; g.add(ice);
      const wall = S('#ffffff', { roughness: 0.4 }), rail = S('#ec407a');
      box(rw + 1, 1.1, 0.4, wall, cx, 0.75, cz - rd / 2 - 0.2, g); box(rw + 1, 1.1, 0.4, wall, cx, 0.75, cz + rd / 2 + 0.2, g);
      box(0.4, 1.1, rd, wall, cx - rw / 2 - 0.2, 0.75, cz, g); box(0.4, 1.1, rd / 2 - 3, wall, cx + rw / 2 + 0.2, 0.75, cz - rd / 4 - 1.5, g); box(0.4, 1.1, rd / 2 - 3, wall, cx + rw / 2 + 0.2, 0.75, cz + rd / 4 + 1.5, g);
      box(rw + 1, 0.1, 0.5, rail, cx, 1.35, cz - rd / 2 - 0.2, g); box(rw + 1, 0.1, 0.5, rail, cx, 1.35, cz + rd / 2 + 0.2, g);
      // entrada (oeste, hacia la acera de la puerta)
      LM.rink = { cx, cz, w: rw, d: rd, entry: { x: cx - rw / 2 - 3, z: cz } };
      // hueco en el lado oeste: reemplazar pared oeste por dos trozos
      g.children.filter(m => m.position.x === cx - rw / 2 - 0.2).forEach(m => g.remove(m));
      box(0.4, 1.1, rd / 2 - 2, wall, cx - rw / 2 - 0.2, 0.75, cz - rd / 4 - 1, g); box(0.4, 1.1, rd / 2 - 2, wall, cx - rw / 2 - 0.2, 0.75, cz + rd / 4 + 1, g);
      // árbol y caseta
      const hut = new THREE.Group(); hut.position.set(cx + rw / 2 + 6, 0.2, cz - 10); g.add(hut);
      box(5, 3, 4, S('#ffffff', { map: TX.woodTex('#a1887f') }), 0, 1.5, 0, hut);
      const hr = new THREE.Mesh(new THREE.ConeGeometry(4, 2, 4), S('#ad1457')); hr.rotation.y = Math.PI / 4; hr.position.y = 4; hut.add(hr);
      addBox(cx + rw / 2 + 3.5, cx + rw / 2 + 8.5, cz - 12, cz - 8, 3);
      const ht = TX.signTex('Alquiler de patines', { bg: '#ad1457', fg: '#fff', border: '#fff', w: 512, h: 96, font: 'bold 44px sans-serif' });
      const hs = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.8), new THREE.MeshBasicMaterial({ map: ht })); hs.position.set(-2.55, 2.6, 0); hs.rotation.y = -Math.PI / 2; hut.add(hs);
      // guirnaldas alrededor
      const N = 160; const lb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 4), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), N);
      const mm = new THREE.Matrix4(); const cc = new THREE.Color();
      for (let i = 0; i < N; i++) { const t = i / N; const per = 2 * (rw + rd); let d = t * per; let x, z; if (d < rw) { x = cx - rw / 2 + d; z = cz - rd / 2 - 1; } else if (d < rw + rd) { x = cx + rw / 2 + 1; z = cz - rd / 2 + d - rw; } else if (d < 2 * rw + rd) { x = cx + rw / 2 - (d - rw - rd); z = cz + rd / 2 + 1; } else { x = cx - rw / 2 - 1; z = cz + rd / 2 - (d - 2 * rw - rd); }
        mm.makeTranslation(x, 3.6 - Math.abs(Math.sin(i * 0.6)) * 0.5, z); lb.setMatrixAt(i, mm); cc.set(i % 3 ? '#ff9ad5' : '#ffffff').multiplyScalar(1.5); lb.setColorAt(i, cc); }
      g.add(lb);
      for (const [x, z] of [[-rw / 2 - 1, -rd / 2 - 1], [rw / 2 + 1, -rd / 2 - 1], [-rw / 2 - 1, rd / 2 + 1], [rw / 2 + 1, rd / 2 + 1]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4), S('#333')); p.position.set(cx + x, 2, cz + z); g.add(p); }
      for (let k = 0; k < 8; k++) extraTrees.push([b.xmin + 3 + k * 10, b.zmax - 3, 'pine']);
      addLabel(g, 'PISTA DE HIELO', cx, 9, cz);
      LM.photoSpots.push({ id: 'pista', es: 'Pista de hielo', hy: 'Սահադաշտ', x: cx, y: 1, z: cz });
      break;
    }
    case 'atocha': {
      const brick = TX.brickTex().clone(); brick.repeat.set(6, 3); brick.needsUpdate = true;
      const bm = S('#ffffff', { map: brick });
      const sw = 44, sl = 64, x = cx, z = cz + 4;
      box(sw + 10, 14, 8, bm, x, 7, z - sl / 2, g);
      for (const tx of [-sw / 2 - 2, sw / 2 + 2]) { box(8, 22, 8, bm, x + tx, 11, z - sl / 2, g); const r = new THREE.Mesh(new THREE.ConeGeometry(5.5, 4, 4), S('#5a3e36')); r.rotation.y = Math.PI / 4; r.position.set(x + tx, 24, z - sl / 2); g.add(r); }
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(sw / 2, sw / 2, sl, 32, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: '#b8c9d8', metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }));
      arch.rotation.x = Math.PI / 2; arch.rotation.z = 0; arch.scale.set(1, 1, 0.55); arch.position.set(x, 12, z); g.add(arch);
      const ribs = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(sw / 2, sw / 2, sl, 16, 8, true, -Math.PI / 2, Math.PI)), new THREE.LineBasicMaterial({ color: '#3a4652' }));
      ribs.rotation.x = Math.PI / 2; ribs.scale.set(1, 1, 0.55); ribs.position.set(x, 12, z); g.add(ribs);
      box(sw, 12, sl, bm, x, 6, z, g);
      box(sw + 0.5, 0.4, sl, snowM(), x, 12.2, z, g, false);
      const cc = document.createElement('canvas'); cc.width = cc.height = 128; const c2 = cc.getContext('2d'); c2.fillStyle = '#fff'; c2.beginPath(); c2.arc(64, 64, 60, 0, 7); c2.fill(); c2.strokeStyle = '#333'; c2.lineWidth = 5; c2.stroke();
      const clock = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cc), emissive: '#fff', emissiveIntensity: 0.3 }));
      clock.position.set(x, 10, z - sl / 2 - 4.05); clock.rotation.y = Math.PI; g.add(clock);
      box(6, 5, 0.4, S('#3a2a20'), x, 2.5, z - sl / 2 - 4.1, g);
      addBox(x - sw / 2 - 6, x + sw / 2 + 6, z - sl / 2 - 4, z + sl / 2, 14);
      addLabel(g, 'ESTACIÓN DE ATOCHA', x, 20, z - sl / 2 - 5);
      LM.photoSpots.push({ id: 'atocha', es: 'Estación de Atocha', hy: 'Ատոչա կայարան', x, y: 10, z: z - sl / 2 });
      break;
    }
    case 'centro': {
      const glass = new THREE.MeshStandardMaterial({ color: '#7fb6d9', metalness: 0.7, roughness: 0.1, emissive: '#2b4a66', emissiveIntensity: 0.3 });
      const w = W - 12, d = D - 14;
      box(w, 22, d, glass, cx, 11, cz - 2, g);
      const band = S('#f8f8f8'); for (let y = 5.5; y < 22; y += 5.5) box(w + 0.3, 0.6, d + 0.3, band, cx, y, cz - 2, g);
      box(w + 1, 0.6, d + 1, snowM(), cx, 22.3, cz - 2, g);
      const st = TX.signTex('CENTRO COMERCIAL LUNA', { bg: '#1a1030', fg: '#e1bee7', border: '#ce93d8', w: 1024, h: 128, font: 'bold 70px sans-serif' });
      const sm = new THREE.Mesh(new THREE.PlaneGeometry(30, 3.6), new THREE.MeshBasicMaterial({ map: st, toneMapped: false })); sm.position.set(cx, 17, cz - 2 + d / 2 + 0.2); g.add(sm);
      box(10, 4.4, 0.4, S('#1b2733', { emissive: '#8ecae6', emissiveIntensity: 0.5 }), cx, 2.2, cz - 2 + d / 2 + 0.1, g);
      addBox(cx - w / 2, cx + w / 2, cz - 2 - d / 2, cz - 2 + d / 2, 22);
      break;
    }
    case 'metropolis': {
      const m = facadeMat(0, '#fbf6ec');
      const rx = b.xmin + 13, rz = b.zmin + 13;
      const rot = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 30, 32), m); rot.position.set(rx, 15, rz); rot.castShadow = true; g.add(rot);
      uvScale(rot.geometry, 7, 2.8);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(8.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), S('#1d1f26', { metalness: 0.6, roughness: 0.3 })); dome.position.set(rx, 31, rz); g.add(dome);
      const gold = S('#d4a73a', { metalness: 0.9, roughness: 0.25, emissive: '#5a4210', emissiveIntensity: 0.3 });
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const rib = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.12, 4, 24, Math.PI / 2), gold); rib.position.set(rx, 31, rz); rib.rotation.set(0, a, Math.PI / 2); g.add(rib); }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(10.1, 0.4, 6, 40), gold); ring.rotation.x = Math.PI / 2; ring.position.set(rx, 30.2, rz); g.add(ring);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.4, 3, 12), S('#1d1f26')); ped.position.set(rx, 40, rz); g.add(ped);
      const vic = stoneFigure(g, rx, 41.5, rz, 1.3, gold);
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.6), new THREE.MeshStandardMaterial({ color: '#d4a73a', metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide })); wing.position.set(0, 1.8, -0.3); vic.add(wing);
      texturedBox(30, 30, 18, m, rx + 22, 15, rz - 4, g);
      texturedBox(18, 26, 30, facadeMat(2), b.xmax - 14, 13, b.zmax - 20, g);
      texturedBox(30, 22, 16, facadeMat(6), cx - 6, 11, b.zmax - 13, g);
      addCircle(rx, rz, 10); addBox(rx + 7, rx + 37, rz - 13, rz + 5, 30); addBox(b.xmax - 23, b.xmax - 5, b.zmax - 35, b.zmax - 5, 26); addBox(cx - 21, cx + 9, b.zmax - 21, b.zmax - 5, 22);
      LM.photoSpots.push({ id: 'metropolis', es: 'Edificio Metrópolis', hy: 'Մետրոպոլիս շենքը', x: rx, y: 25, z: rz });
      break;
    }
  }
  return g;
}
