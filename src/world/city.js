// Construcción 3D de la ciudad: suelo, calles, edificios, árboles, farolas, luces navideñas
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as TX from './textures.js';
import { LINES, HALF, roadW, blockBounds, BLOCKS, SPECIAL_BLOCKS, LOCS, BUS_STOPS, addBox, addCircle, CIRCUIT } from './layout.js';
import { buildLandmark } from './landmarks.js';

export const MAT = {};
export function std(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o }); }

function seeded(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), (s >>>= 0) / 4294967296)); }

// Caja con UV escaladas (metros por módulo)
function boxUV(w, h, d, mu = 8, mv = 10.8) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  // caras: +x,-x,+y,-y,+z,-z (4 vértices cada una)
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / mu, uv.getY(i) * dims[f][1] / mv);
  }
  return g;
}

export const dyn = { windowMats: [], lampMats: [], xmasMats: [], pools: null, trafficMats: null, signs: [] };

export function buildCity(scene, Q) {
  const root = new THREE.Group(); scene.add(root);
  const rand = seeded(1234);

  // ---- Suelo nevado ----
  const snowT = TX.snowTex(); snowT.repeat.set(220, 220);
  MAT.snow = std('#f4f7fc', { map: snowT, roughness: 0.92 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), MAT.snow);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.position.set(0, -0.02, 200);
  root.add(ground);

  // ---- Calles ----
  const roadMat = std('#ffffff', { map: TX.roadTex(false), roughness: 0.55, metalness: 0.05 });
  const gvMat = std('#ffffff', { map: TX.roadTex(true), roughness: 0.5, metalness: 0.05 });
  const crossMat = std('#ffffff', { map: TX.crossingTex(), roughness: 0.55 });
  MAT.road = roadMat;
  const roadGeos = [], gvGeos = [], crossGeos = [];
  for (const L of LINES) {
    // calle vertical x=L, tramos entre cruces
    for (let k = 0; k < LINES.length - 1; k++) {
      const z0 = LINES[k], z1 = LINES[k + 1];
      const wz0 = roadW('z', z0) / 2, wz1 = roadW('z', z1) / 2; const w = roadW('x', L);
      const len = (z1 - wz1) - (z0 + wz0);
      const g = new THREE.PlaneGeometry(w, len); g.rotateX(-Math.PI / 2);
      g.translate(L, 0.01, (z0 + wz0 + z1 - wz1) / 2);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len / 16);
      roadGeos.push(g);
    }
    // calle horizontal z=L
    for (let k = 0; k < LINES.length - 1; k++) {
      const x0 = LINES[k], x1 = LINES[k + 1];
      const wx0 = roadW('x', x0) / 2, wx1 = roadW('x', x1) / 2; const w = roadW('z', L);
      const len = (x1 - wx1) - (x0 + wx0);
      const g = new THREE.PlaneGeometry(w, len); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2);
      g.translate((x0 + wx0 + x1 - wx1) / 2, 0.01, L);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len / 16);
      (L === -100 ? gvGeos : roadGeos).push(g);
    }
    // cruces
    for (const Z of LINES) {
      const g = new THREE.PlaneGeometry(roadW('x', L), roadW('z', Z)); g.rotateX(-Math.PI / 2); g.translate(L, 0.012, Z);
      crossGeos.push(g);
    }
  }
  // carretera al circuito
  { const len = CIRCUIT.entryZ - 408 + 30; const g = new THREE.PlaneGeometry(16, len); g.rotateX(-Math.PI / 2); g.translate(0, 0.01, 408 + len / 2);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len / 16); roadGeos.push(g); }
  const addMerged = (geos, mat, recv = true) => { if (!geos.length) return; const m = new THREE.Mesh(mergeGeometries(geos), mat); m.receiveShadow = recv; root.add(m); return m; };
  addMerged(roadGeos, roadMat); addMerged(gvGeos, gvMat); addMerged(crossGeos, crossMat);

  // ---- Aceras (manzanas) ----
  const paveT = TX.pavementTex(); paveT.repeat.set(1, 1);
  const paveMat = std('#ffffff', { map: paveT, roughness: 0.85 });
  const curbGeos = [];
  for (const B of BLOCKS) {
    const b = blockBounds(B.cx, B.cz);
    const w = b.xmax - b.xmin, d = b.zmax - b.zmin;
    const g = boxUV(w, 0.18, d, 6, 6); g.translate((b.xmin + b.xmax) / 2, 0.09, (b.zmin + b.zmax) / 2);
    curbGeos.push(g);
  }
  addMerged(curbGeos, paveMat);

  // ---- Edificios genéricos ----
  const facadeMats = [], shopMats = [];
  for (let s = 0; s < 8; s++) { const f = TX.facade(s); const m = std('#ffffff', { map: f.map, emissiveMap: f.emissive, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.85 }); facadeMats.push(m); dyn.windowMats.push(m); }
  for (let s = 0; s < 5; s++) { const f = TX.shopfront(s); const m = std('#ffffff', { map: f.map, emissiveMap: f.emissive, emissive: '#ffffff', emissiveIntensity: 0.15, roughness: 0.7 }); shopMats.push(m); dyn.windowMats.push(m); }
  const roofMat = std('#f6f8fc', { roughness: 0.95 }); MAT.roofSnow = roofMat;
  const corniceMat = std('#8e8478', { roughness: 0.7 });
  const facGeos = facadeMats.map(() => []), shopGeos = shopMats.map(() => []), roofGeos = [], cornGeos = [], domeGeos = [];
  const streetTrees = [], lamps = [], piles = [];

  const addBuilding = (x0, x1, z0, z1, h, gv) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const st = Math.floor(rand() * 8), sh = Math.floor(rand() * 5);
    const g0 = boxUV(w, 4.6, d, 8, 4.6); g0.translate(cx, 2.3, cz); shopGeos[sh].push(g0);
    const g = boxUV(w, h - 4.6, d); g.translate(cx, 4.6 + (h - 4.6) / 2, cz); facGeos[st].push(g);
    const c = new THREE.BoxGeometry(w + 0.8, 0.6, d + 0.8); c.translate(cx, h + 0.3, cz); cornGeos.push(c);
    const r = new THREE.BoxGeometry(w + 0.6, 0.5, d + 0.6); r.translate(cx, h + 0.85, cz); roofGeos.push(r);
    // tejado con buhardillas / cúpulas en Gran Vía
    if (gv && rand() < 0.35) {
      const dg = new THREE.SphereGeometry(Math.min(w, d) * 0.22, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); dg.translate(cx, h + 1.1, cz); domeGeos.push(dg);
    } else if (rand() < 0.5) {
      const ro = new THREE.CylinderGeometry(0.01, Math.min(w, d) * 0.5, 3, 4, 1); ro.rotateY(Math.PI / 4); ro.scale(w / Math.min(w, d), 1, d / Math.min(w, d)); ro.translate(cx, h + 2.6, cz); roofGeos.push(ro);
    }
    addBox(x0, x1, z0, z1, h);
  };

  for (const B of BLOCKS) {
    const key = B.cx + ',' + B.cz;
    const b = blockBounds(B.cx, B.cz);
    if (SPECIAL_BLOCKS[key]) continue;
    const gv = b.zmin < -90 && b.zmin > -110 || (b.zmax > -110 && b.zmax < -90);
    const X0 = b.xmin + 5, X1 = b.xmax - 5, Z0 = b.zmin + 5, Z1 = b.zmax - 5;
    const D = 17;
    const tallBase = gv ? 26 : 15, tallVar = gv ? 16 : 12;
    // filas norte y sur
    for (const [za, zb] of [[Z0, Z0 + D], [Z1 - D, Z1]]) {
      let x = X0;
      while (x < X1 - 1) {
        let w = 12 + rand() * 16; if (X1 - (x + w) < 12) w = X1 - x;
        addBuilding(x, x + w, za, zb, tallBase + rand() * tallVar, gv); x += w;
      }
    }
    for (const [xa, xb] of [[X0, X0 + D], [X1 - D, X1]]) {
      let z = Z0 + D;
      while (z < Z1 - D - 1) {
        let w = 12 + rand() * 14; if (Z1 - D - (z + w) < 12) w = Z1 - D - z;
        addBuilding(xa, xb, z, z + w, tallBase + rand() * tallVar, gv); z += w;
      }
    }
    // árboles de alineación y farolas en la acera
    for (const side of ['n', 's', 'w', 'e']) {
      for (let k = -2; k <= 2; k++) {
        const t = k * 16;
        let x, z;
        if (side === 'n') { x = B.cx + t; z = b.zmin + 1.2; } else if (side === 's') { x = B.cx + t; z = b.zmax - 1.2; }
        else if (side === 'w') { x = b.xmin + 1.2; z = B.cz + t; } else { x = b.xmax - 1.2; z = B.cz + t; }
        if (k % 2 === 0) lamps.push([x, z]); else streetTrees.push([x, z]);
        if (rand() < 0.4) piles.push([x + (side === 'n' || side === 's' ? 8 : 0), z + (side === 'w' || side === 'e' ? 8 : 0)]);
      }
    }
  }
  facGeos.forEach((gs, i) => { const m = addMerged(gs, facadeMats[i]); if (m) { m.castShadow = true; } });
  shopGeos.forEach((gs, i) => addMerged(gs, shopMats[i]));
  const roofs = addMerged(roofGeos, roofMat); if (roofs) roofs.castShadow = true;
  addMerged(cornGeos, corniceMat);
  if (domeGeos.length) addMerged(domeGeos, std('#3d4a5c', { metalness: 0.5, roughness: 0.4 }));

  // ---- Manzanas especiales ----
  const extraTrees = [];
  for (const B of BLOCKS) {
    const key = B.cx + ',' + B.cz; const type = SPECIAL_BLOCKS[key];
    if (type) buildLandmark(type, root, B, blockBounds(B.cx, B.cz), { extraTrees, lamps, Q, rand });
  }

  // ---- Fachadas de tiendas (letreros y puertas) ----
  for (const L of Object.values(LOCS)) {
    if (!L.shop) continue;
    const g = new THREE.Group(); g.position.set(L.faceX, 0, L.faceZ); g.rotation.y = L.rot; root.add(g);
    const doorM = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.4), std('#2a1f2e', { emissive: new THREE.Color(L.color), emissiveIntensity: 0.25 }));
    doorM.position.set(0, 1.7, -0.06); doorM.rotation.y = Math.PI; g.add(doorM);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4, 0.3), std('#f3efe8'));
    frame.position.set(0, 2, 0.05); g.add(frame);
    frame.scale.z = 0.5;
    const signT = TX.signTex(L.es, { bg: '#241730', fg: '#fff', border: L.color, font: 'bold 60px Georgia' });
    const sm = new THREE.MeshStandardMaterial({ map: signT, emissiveMap: signT, emissive: '#ffffff', emissiveIntensity: 0.6 });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(8, 2, 0.25), [std('#241730'), std('#241730'), std('#241730'), std('#241730'), std('#241730'), sm]);
    sign.position.set(0, 5.6, -0.4); sign.rotation.y = Math.PI; g.add(sign);
    dyn.signs.push(sm);
    // toldo
    const aw = new THREE.Mesh(new THREE.BoxGeometry(6, 0.15, 2), std(L.color, { roughness: 0.6 }));
    aw.position.set(0, 4.2, -1.0); aw.rotation.x = 0.2; g.add(aw);
    // macetas con abetos pequeños
    for (const s of [-2.4, 2.4]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.6, 12), std('#5d4037')); pot.position.set(s, 0.3, -0.8); g.add(pot);
      const fir = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.4, 10), std('#2e5a3c')); fir.position.set(s, 1.3, -0.8); g.add(fir);
    }
  }

  // ---- Paradas de autobús ----
  for (const S of BUS_STOPS) {
    const g = new THREE.Group(); g.position.set(S.x, 0.18, S.z); g.rotation.y = S.rot + Math.PI; root.add(g);
    const glass = new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.2 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 0.06), glass); back.position.set(0, 1.4, 1.1); g.add(back);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.15, 1.8), std('#c2185b')); roof.position.set(0, 2.7, 0.4); g.add(roof);
    const snowR = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.12, 1.7), MAT.snow); snowR.position.set(0, 2.84, 0.4); g.add(snowR);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3, 0.1, 0.5), std('#6d4c41')); bench.position.set(0, 0.5, 0.8); g.add(bench);
    for (const sx of [-2.1, 2.1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.7), std('#555', { metalness: 0.6 })); p.position.set(sx, 1.35, 0.2); g.add(p); }
    const sT = TX.signTex('🚌 ' + S.es, { bg: '#c2185b', fg: '#fff', border: '#fff', font: 'bold 44px sans-serif' });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.9), new THREE.MeshBasicMaterial({ map: sT })); sg.position.set(0, 3.25, 0.4); sg.rotation.y = Math.PI; g.add(sg);
  }

  // ---- Árboles (instanciados) ----
  const allTrees = streetTrees.concat(extraTrees.filter(t => t[2] !== 'pine').map(t => [t[0], t[1]]));
  const pines = extraTrees.filter(t => t[2] === 'pine');
  // árbol de hoja caduca: tronco + ramas, con nieve
  {
    const parts = [];
    const trunk = new THREE.CylinderGeometry(0.16, 0.28, 4, 7); trunk.translate(0, 2, 0); parts.push(trunk);
    const r2 = seeded(7);
    for (let i = 0; i < 7; i++) {
      const br = new THREE.CylinderGeometry(0.04, 0.11, 2.6, 5); br.translate(0, 1.3, 0);
      br.rotateZ(0.5 + r2() * 0.5); br.rotateY(i * 0.9); br.translate(0, 3 + r2() * 1.5, 0); parts.push(br);
    }
    const geo = mergeGeometries(parts.map(p => p.toNonIndexed()));
    const crownSnow = new THREE.IcosahedronGeometry(1.9, 1); crownSnow.scale(1, 0.75, 1); crownSnow.translate(0, 4.6, 0);
    const tm = new THREE.InstancedMesh(geo, std('#4e3b31', { roughness: 1 }), allTrees.length);
    const sm = new THREE.InstancedMesh(crownSnow, new THREE.MeshStandardMaterial({ color: '#eef3fb', roughness: 1, transparent: true, opacity: 0.55, flatShading: true }), allTrees.length);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    allTrees.forEach(([x, z], i) => {
      const sc = 0.85 + rand() * 0.4; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6); s.set(sc, sc, sc); p.set(x, 0.15, z);
      mtx.compose(p, q, s); tm.setMatrixAt(i, mtx); sm.setMatrixAt(i, mtx); addCircle(x, z, 0.4);
    });
    tm.castShadow = true; root.add(tm); root.add(sm);
  }
  // pinos nevados
  if (pines.length) {
    const g1 = [], g2 = [];
    for (let k = 0; k < 4; k++) {
      const r = 2.2 - k * 0.45, y = 1.6 + k * 1.3;
      const c = new THREE.ConeGeometry(r, 2.2, 9); c.translate(0, y, 0); g1.push(c.toNonIndexed());
      const sn = new THREE.ConeGeometry(r * 0.82, 0.9, 9); sn.translate(0, y + 0.55, 0); g2.push(sn.toNonIndexed());
    }
    const tr = new THREE.CylinderGeometry(0.2, 0.3, 1.4, 6); tr.translate(0, 0.7, 0); g1.push(tr.toNonIndexed());
    const pm = new THREE.InstancedMesh(mergeGeometries(g1), std('#244a35', { roughness: 0.9, flatShading: true }), pines.length);
    const ps = new THREE.InstancedMesh(mergeGeometries(g2), std('#f3f7fd', { roughness: 1, flatShading: true }), pines.length);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    pines.forEach(([x, z], i) => {
      const sc = 0.8 + rand() * 0.7; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6); s.set(sc, sc * (0.9 + rand() * 0.3), sc); p.set(x, 0.1, z);
      mtx.compose(p, q, s); pm.setMatrixAt(i, mtx); ps.setMatrixAt(i, mtx); addCircle(x, z, 0.6 * sc);
    });
    pm.castShadow = true; root.add(pm); root.add(ps);
  }

  // ---- Farolas fernandinas ----
  {
    const parts = [];
    const pole = new THREE.CylinderGeometry(0.07, 0.12, 4.2, 8); pole.translate(0, 2.1, 0); parts.push(pole.toNonIndexed());
    const base = new THREE.CylinderGeometry(0.22, 0.28, 0.6, 8); base.translate(0, 0.3, 0); parts.push(base.toNonIndexed());
    const cap = new THREE.ConeGeometry(0.38, 0.4, 6); cap.translate(0, 5.05, 0); parts.push(cap.toNonIndexed());
    const pm = new THREE.InstancedMesh(mergeGeometries(parts), std('#1f2d28', { metalness: 0.6, roughness: 0.4 }), lamps.length);
    const lampMat = new THREE.MeshStandardMaterial({ color: '#fff2d6', emissive: '#ffcf8a', emissiveIntensity: 0.1, roughness: 0.2 });
    dyn.lampMats.push(lampMat);
    const head = new THREE.CylinderGeometry(0.3, 0.18, 0.6, 6); head.translate(0, 4.55, 0);
    const hm = new THREE.InstancedMesh(head, lampMat, lamps.length);
    // charcos de luz
    const poolMat = new THREE.MeshBasicMaterial({ map: TX.radialTex('rgba(255,214,160,0.55)', 'rgba(255,200,140,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    const poolGeo = new THREE.PlaneGeometry(9, 9); poolGeo.rotateX(-Math.PI / 2); poolGeo.translate(0, 0.25, 0);
    const pl = new THREE.InstancedMesh(poolGeo, poolMat, lamps.length);
    dyn.pools = poolMat;
    const mtx = new THREE.Matrix4();
    lamps.forEach(([x, z], i) => { mtx.makeTranslation(x, 0.15, z); pm.setMatrixAt(i, mtx); hm.setMatrixAt(i, mtx); pl.setMatrixAt(i, mtx); addCircle(x, z, 0.25); });
    pm.castShadow = true; root.add(pm); root.add(hm); root.add(pl);
  }

  // ---- Montones de nieve ----
  {
    const geo = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    const im = new THREE.InstancedMesh(geo, MAT.snow, piles.length);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    piles.forEach(([x, z], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6); s.set(1 + rand() * 1.4, 0.4 + rand() * 0.4, 0.6 + rand() * 0.5); p.set(x, 0.12, z); mtx.compose(p, q, s); im.setMatrixAt(i, mtx); });
    im.receiveShadow = true; root.add(im);
  }

  // ---- Luces navideñas colgadas sobre las calles ----
  buildXmasLights(root, Q, rand);

  // ---- Semáforos ----
  buildTrafficLights(root);

  // ---- Montañas lejanas (Sierra de Guadarrama) ----
  {
    const mm = std('#dfe6f2', { roughness: 1, flatShading: true });
    const rr = seeded(99);
    for (let i = 0; i < 26; i++) {
      const a = -Math.PI * 0.95 + i * 0.075 + rr() * 0.03;
      const R = 1250 + rr() * 200;
      const h = 120 + rr() * 220;
      const c = new THREE.Mesh(new THREE.ConeGeometry(160 + rr() * 120, h, 7), mm);
      c.position.set(Math.cos(a) * R, h / 2 - 10, Math.sin(a) * R - 100); c.rotation.y = rr() * 3; root.add(c);
    }
    // colinas suaves alrededor
    const hillM = std('#eef2f8', { map: snowT, roughness: 1 });
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2; const R = 620 + rr() * 180;
      const x = Math.cos(a) * R, z = Math.sin(a) * R + 150;
      if (z > 450 && Math.abs(x) < 380) continue;
      const hgeo = new THREE.SphereGeometry(90 + rr() * 60, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      const h = new THREE.Mesh(hgeo, hillM); h.scale.y = 0.25 + rr() * 0.2; h.position.set(x, -2, z); root.add(h);
    }
  }

  return root;
}

function buildXmasLights(root, Q, rand) {
  const pts = [], cols = [];
  const palette = ['#ffd6f0', '#ffffff', '#c9a7ff', '#ff8fc8', '#ffe8a8', '#b8e2ff'];
  const addString = (ax, az, bx, bz, h, n, color) => {
    for (let i = 0; i <= n; i++) {
      const t = i / n; const sag = Math.sin(t * Math.PI) * 1.6;
      pts.push([ax + (bx - ax) * t, h - sag, az + (bz - az) * t]); cols.push(color || palette[Math.floor(rand() * palette.length)]);
    }
  };
  const density = Q.lights;
  // cruzando las calles cada 12-20 m en la zona central
  for (const L of LINES) {
    if (Math.abs(L) > 300) continue;
    const w = roadW('z', L) / 2 + 1.5;
    for (let x = -300; x <= 300; x += density) {
      if (LINES.some(l => Math.abs(l - x) < 10)) continue;
      const col = L === -100 ? (Math.floor(x / density) % 2 ? '#ff9ad5' : '#ffffff') : null;
      addString(x, L - w, x, L + w, L === -100 ? 10 : 8.5, L === -100 ? 18 : 12, col);
    }
    const wx = roadW('x', L) / 2 + 1.5;
    for (let z = -300; z <= 300; z += density) {
      if (LINES.some(l => Math.abs(l - z) < 10)) continue;
      addString(L - wx, z, L + wx, z, 8.5, 12, null);
    }
  }
  const geo = new THREE.SphereGeometry(0.11, 6, 4);
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const im = new THREE.InstancedMesh(geo, mat, pts.length);
  const mtx = new THREE.Matrix4(); const c = new THREE.Color();
  pts.forEach((p, i) => { mtx.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, mtx); c.set(cols[i]); im.setColorAt(i, c); });
  im.instanceColor.needsUpdate = true;
  root.add(im);
  dyn.xmas = { mesh: im, base: cols.map(x => new THREE.Color(x)), n: pts.length };
  // estrellas colgantes en Gran Vía
  const starGeo = new THREE.OctahedronGeometry(0.9, 0); starGeo.scale(1, 1.4, 0.3);
  const starMat = new THREE.MeshBasicMaterial({ color: '#ffe6f6', toneMapped: false });
  const stars = [];
  for (let x = -290; x <= 290; x += 24) if (!LINES.some(l => Math.abs(l - x) < 10)) stars.push(x);
  const sm = new THREE.InstancedMesh(starGeo, starMat, stars.length);
  stars.forEach((x, i) => { mtx.makeTranslation(x, 8.2, -100); sm.setMatrixAt(i, mtx); });
  root.add(sm); dyn.xmasStars = sm;
}

function buildTrafficLights(root) {
  // dos fases: eje X (calles que van por z=const, circulación a lo largo de x) y eje Z
  const mk = (c) => new THREE.MeshBasicMaterial({ color: c });
  const mats = { xr: mk('#300'), xy: mk('#330'), xg: mk('#030'), zr: mk('#300'), zy: mk('#330'), zg: mk('#030') };
  dyn.trafficMats = mats;
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.6, 6); poleGeo.translate(0, 1.8, 0);
  const boxGeo = new THREE.BoxGeometry(0.35, 1.0, 0.3);
  const lampGeo = new THREE.SphereGeometry(0.1, 8, 6);
  const poleMat = std('#2b2b2b', { metalness: 0.5 });
  const poles = [], boxes = [], lampsBy = { xr: [], xy: [], xg: [], zr: [], zy: [], zg: [] };
  for (const X of LINES) for (const Z of LINES) {
    if (Math.abs(X) > 300 || Math.abs(Z) > 300) continue;
    const wx = roadW('x', X) / 2 + 1, wz = roadW('z', Z) / 2 + 1;
    // 4 esquinas: cada una controla el tráfico que llega
    const corners = [
      { x: X + wx, z: Z + wz, axis: 'z', face: 0 },          // tráfico que viene hacia -z (desde +z) — lo ve desde z+
      { x: X - wx, z: Z - wz, axis: 'z', face: Math.PI },
      { x: X - wx, z: Z + wz, axis: 'x', face: -Math.PI / 2 },
      { x: X + wx, z: Z - wz, axis: 'x', face: Math.PI / 2 },
    ];
    for (const c of corners) {
      poles.push([c.x, c.z]);
      const fx = Math.sin(c.face) * 0.2, fz = Math.cos(c.face) * 0.2;
      boxes.push([c.x, 3.9, c.z, c.face]);
      ['r', 'y', 'g'].forEach((k, i) => lampsBy[c.axis + k].push([c.x + fx, 4.25 - i * 0.33, c.z + fz]));
      addCircle(c.x, c.z, 0.2);
    }
  }
  const mtx = new THREE.Matrix4();
  const pm = new THREE.InstancedMesh(poleGeo, poleMat, poles.length);
  poles.forEach(([x, z], i) => { mtx.makeTranslation(x, 0.15, z); pm.setMatrixAt(i, mtx); }); root.add(pm);
  const bm = new THREE.InstancedMesh(boxGeo, std('#1a1a1a'), boxes.length);
  const q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  boxes.forEach(([x, y, z, r], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r); p.set(x, y, z); mtx.compose(p, q, s); bm.setMatrixAt(i, mtx); }); root.add(bm);
  for (const k in lampsBy) {
    const im = new THREE.InstancedMesh(lampGeo, mats[k], lampsBy[k].length);
    lampsBy[k].forEach(([x, y, z], i) => { mtx.makeTranslation(x, y, z); im.setMatrixAt(i, mtx); }); root.add(im);
  }
}

// Fase de semáforos: devuelve {x:'g'|'y'|'r', z:...}
export function trafficPhase(t) {
  const cyc = 36; const p = t % cyc;
  if (p < 15) return { x: 'g', z: 'r' };
  if (p < 18) return { x: 'y', z: 'r' };
  if (p < 33) return { x: 'r', z: 'g' };
  return { x: 'r', z: 'y' };
}

const ON = { r: '#ff2a2a', y: '#ffc400', g: '#22ff77' }, OFF = { r: '#2a0505', y: '#2a2205', g: '#052a12' };
export function updateCity(t, night) {
  const ph = trafficPhase(t);
  const m = dyn.trafficMats;
  if (m) for (const ax of ['x', 'z']) for (const k of ['r', 'y', 'g']) m[ax + k].color.set(ph[ax] === k ? ON[k] : OFF[k]);
  for (const mt of dyn.windowMats) mt.emissiveIntensity = 0.05 + night * 1.1;
  for (const mt of dyn.lampMats) mt.emissiveIntensity = 0.2 + night * 3;
  for (const mt of dyn.signs) mt.emissiveIntensity = 0.4 + night * 1.2;
  if (dyn.pools) dyn.pools.opacity = night * 0.9;
  // parpadeo de luces navideñas
  if (dyn.xmas) {
    const { mesh, base, n } = dyn.xmas; const c = new THREE.Color();
    const k = 0.35 + night * 0.9;
    for (let i = 0; i < n; i += 1) {
      const tw = 0.75 + 0.25 * Math.sin(t * 2.2 + i * 1.7);
      c.copy(base[i]).multiplyScalar(k * tw * 1.6); mesh.setColorAt(i, c);
    }
    mesh.instanceColor.needsUpdate = true;
    dyn.xmasStars.material.color.setScalar(0.5 + night * 1.5);
  }
}
