// Interiores: cada edificio con misión tiene una sala 3D propia
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import * as TX from './textures.js';
import { Human, randomNPC } from './human.js';
import { buildCar, CAR_TYPES } from './car.js';

const S = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
const BASE_X = 5000;

function box(w, h, d, mat, x, y, z, p) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; }
function cyl(rt, rb, h, mat, x, y, z, p, seg = 16) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; }
function label(text, p, x, y, z, rotY = 0, w = 3, color = '#3b1f4a', fg = '#fff') {
  const t = TX.signTex(text, { bg: color, fg, border: '#f8bbd0', w: 512, h: 112, font: 'bold 48px Georgia' });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 112 / 512), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); m.rotation.y = rotY; p.add(m); return m;
}
function windowPlane(p, x, y, z, rotY, w = 2.4, h = 2) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 128); grd.addColorStop(0, '#9fb7e0'); grd.addColorStop(0.7, '#dfe8f5'); grd.addColorStop(1, '#ffffff'); g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#c4cbd8'; for (let i = 0; i < 6; i++) g.fillRect(i * 24, 60 - (i % 3) * 14, 20, 70);
  g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, Math.random() * 1.6, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); m.rotation.y = rotY; p.add(m);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.05), S('#fff')); fr.position.copy(m.position); fr.rotation.y = rotY; fr.translateZ(-0.03); p.add(fr);
  return m;
}
function table(p, x, z, mat, r = 0.6, h = 0.76) { cyl(r, r, 0.05, mat || S('#ffffff', { map: TX.woodTex('#7a5236') }), x, h, z, p, 24); cyl(0.05, 0.08, h, S('#333', { metalness: 0.6 }), x, h / 2, z, p, 8); }
function chair(p, x, z, rot, col = '#d68fb3') {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; p.add(g);
  box(0.45, 0.06, 0.45, S(col), 0, 0.46, 0, g); box(0.45, 0.5, 0.05, S(col), 0, 0.72, -0.2, g);
  for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(0.04, 0.46, 0.04, S('#333'), a, 0.23, b, g);
}
function plant(p, x, z, s = 1) { cyl(0.22 * s, 0.17 * s, 0.4 * s, S('#b98a6a'), x, 0.2 * s, z, p, 12); const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 * s, 1), S('#3f7d4f', { flatShading: true })); l.position.set(x, 0.75 * s, z); p.add(l); }
function xmasTree(p, x, z, s = 1, lights = true) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g);
  cyl(0.12, 0.15, 0.4, S('#5d4037'), 0, 0.2, 0, g);
  const pot = cyl(0.35, 0.28, 0.35, S('#c62828'), 0, 0.17, 0, g);
  const cones = [];
  for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.9 - k * 0.18, 0.9, 14), S('#245a3a', { roughness: 0.9 })); c.position.y = 0.75 + k * 0.45; c.castShadow = true; g.add(c); cones.push(c); }
  if (lights) {
    const N = 60; const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 4), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), N); const m = new THREE.Matrix4(); const c = new THREE.Color();
    for (let i = 0; i < N; i++) { const t = i / N; const a = t * 40; const r = 0.85 * (1 - t) + 0.05; m.makeTranslation(Math.cos(a) * r, 0.4 + t * 1.95, Math.sin(a) * r); im.setMatrixAt(i, m); c.set(['#ffd27a', '#ff9ad5', '#fff'][i % 3]).multiplyScalar(1.5); im.setColorAt(i, c); }
    g.add(im);
  }
  g.userData.cones = cones;
  return g;
}

export function buildRoom(def, idx) {
  const group = new THREE.Group(); group.position.set(BASE_X + idx * 80, 0, 0); group.visible = false;
  const W = def.w || 16, D = def.d || 14, H = def.h || 4.2;
  const floorT = def.floor === 'tiles' ? TX.tilesTex(...(def.tileCols || [])) : TX.woodTex(def.wood || '#a87b55');
  const ft = floorT.clone(); ft.needsUpdate = true; ft.repeat.set(W / 3, D / 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), S('#ffffff', { map: ft, roughness: def.floor === 'tiles' ? 0.25 : 0.6 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);
  const wallM = S(def.wall || '#f6e9ef', { roughness: 0.9 });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), S('#fbf8f6')); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; group.add(ceil);
  const walls = [[W, 0, -D / 2, 0], [W, 0, D / 2, Math.PI], [D, -W / 2, 0, Math.PI / 2], [D, W / 2, 0, -Math.PI / 2]];
  for (const [w, x, z, r] of walls) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallM); m.position.set(x, H / 2, z); m.rotation.y = r; m.receiveShadow = true; group.add(m); }
  // zócalo
  const skirt = S(def.trim || '#ffffff');
  box(W, 0.15, 0.04, skirt, 0, 0.075, -D / 2 + 0.02, group); box(W, 0.15, 0.04, skirt, 0, 0.075, D / 2 - 0.02, group);
  box(0.04, 0.15, D, skirt, -W / 2 + 0.02, 0.075, 0, group); box(0.04, 0.15, D, skirt, W / 2 - 0.02, 0.075, 0, group);
  // puerta de salida (en la pared sur, z = D/2)
  const door = box(1.4, 2.4, 0.1, S('#5d3a4a'), 0, 1.2, D / 2 - 0.06, group);
  label('SALIDA', group, 0, 2.75, D / 2 - 0.08, Math.PI, 1.2, '#2e7d32');
  // luces
  const amb = new THREE.AmbientLight('#fff0f5', 0.55); group.add(amb);
  const hemi = new THREE.HemisphereLight('#fff6ee', '#b39ddb', 0.5); group.add(hemi);
  const nL = def.lights || 2;
  for (let i = 0; i < nL; i++) {
    const pl = new THREE.PointLight(def.lightColor || '#ffe2c4', 18, 18, 1.6); pl.position.set((i - (nL - 1) / 2) * (W / nL), H - 0.4, 0); group.add(pl);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 10), new THREE.MeshBasicMaterial({ color: '#fff2dc' })); lamp.position.copy(pl.position); lamp.position.y = H - 0.3; group.add(lamp);
  }
  windowPlane(group, -W / 4, 2, -D / 2 + 0.02, 0); windowPlane(group, W / 4, 2, -D / 2 + 0.02, 0);
  const room = { id: def.id, group, W, D, H, spots: [], npcs: [], clickables: [], obstacles: [], spawn: { x: 0, z: D / 2 - 1.4, rot: Math.PI }, data: {} };
  room.addSpot = (id, x, z, es, hy, r = 1.4) => { room.spots.push({ id, x, z, es, hy, r }); };
  room.addNPC = (h, x, z, rot, role, es, hy) => { h.group.position.set(x, 0, z); h.group.rotation.y = rot; group.add(h.group); const n = { h, x, z, rot, role, es, hy, mode: 'idle' }; room.npcs.push(n); return n; };
  room.block = (x0, x1, z0, z1) => room.obstacles.push({ xmin: x0, xmax: x1, zmin: z0, zmax: z1 });
  room.addSpot('salida', 0, D / 2 - 0.7, 'Salir a la calle', 'Դուրս գալ փողոց', 1.0);
  def.build(room, group);
  return room;
}

const DEFS = {
  casa: {
    w: 18, d: 14, wall: '#f7e6ee', wood: '#b48a64', lights: 3,
    build(R, g) {
      // salón
      const sofa = S('#b39ddb');
      box(3, 0.45, 1, sofa, -4, 0.25, -4.6, g); box(3, 0.6, 0.25, sofa, -4, 0.75, -5.05, g); box(0.25, 0.55, 1, sofa, -5.4, 0.6, -4.6, g); box(0.25, 0.55, 1, sofa, -2.6, 0.6, -4.6, g);
      R.block(-5.6, -2.4, -5.3, -4);
      const rug = new THREE.Mesh(new THREE.CircleGeometry(1.8, 32), S('#f8bbd0', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(-4, 0.01, -2.4); g.add(rug);
      box(1.2, 0.4, 0.6, S('#ffffff', { map: TX.woodTex('#e0c9b0') }), -4, 0.2, -2.6, g); R.block(-4.6, -3.4, -2.9, -2.3);
      // televisor
      box(2, 1.1, 0.06, S('#111', { roughness: 0.2 }), -4, 1.6, -6.95, g);
      // árbol de Navidad para decorar
      const tree = xmasTree(g, -7.4, -5.2, 1.25, true); R.data.tree = tree; R.block(-8.4, -6.4, -6.2, -4.2);
      R.addSpot('arbol', -7.4, -3.7, 'Decorar el árbol de Navidad', 'Զարդարել տոնածառը');
      // cocina
      const kit = S('#ffffff', { roughness: 0.3 });
      box(4.2, 0.9, 0.7, kit, 5.6, 0.45, -6.6, g); box(4.2, 0.05, 0.72, S('#d9cfd6', { roughness: 0.2 }), 5.6, 0.92, -6.6, g);
      box(0.8, 1.9, 0.7, S('#e8e8ee', { metalness: 0.4, roughness: 0.3 }), 8.2, 0.95, -6.6, g);
      cyl(0.18, 0.18, 0.02, S('#222'), 4.8, 0.95, -6.6, g); cyl(0.18, 0.18, 0.02, S('#222'), 5.4, 0.95, -6.6, g);
      R.block(3.4, 8.7, -7, -6.2);
      R.addSpot('cocina', 5.6, -5.4, 'Cocinar en la cocina', 'Եփել խոհանոցում');
      R.data.stove = { x: 5.4, z: -6.6, y: 0.97, standX: 5.25, standZ: -5.5 }; // fuego y sitio de Gayane para cocinar
      // mesa de comedor
      table(g, 5, -2.5, null, 0.8); chair(g, 4, -2.5, Math.PI / 2); chair(g, 6, -2.5, -Math.PI / 2); R.block(4.2, 5.8, -3.3, -1.7);
      // dormitorio
      box(2.2, 0.5, 3, S('#f3e5f5'), 7.4, 0.25, 3.8, g); box(2.2, 0.25, 3, S('#ffffff'), 7.4, 0.62, 3.8, g); box(2.2, 1.1, 0.15, S('#ce93d8'), 7.4, 0.8, 5.3, g);
      box(0.9, 0.2, 0.5, S('#fff'), 7.4, 0.82, 4.8, g);
      R.block(6.3, 8.5, 2.3, 5.4);
      box(1.6, 2.4, 0.6, S('#ffffff', { map: TX.woodTex('#d7b9a3') }), 8.6, 1.2, -0.5, g); R.block(7.8, 9, -0.9, -0.1);
      R.addSpot('armario', 7.6, -0.5, 'Abrir el armario (ropa)', 'Բացել զգեստապահարանը');
      // gata Nieve
      const cat = new THREE.Group(); cat.position.set(-3.2, 0, -1.2); g.add(cat);
      const fur = S('#fafafa', { roughness: 1 });
      const cb = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.28, 6, 10), fur); cb.rotation.z = Math.PI / 2; cb.position.y = 0.2; cat.add(cb);
      const ch = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), fur); ch.position.set(0.24, 0.32, 0); cat.add(ch);
      for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 4), fur); ear.position.set(0.26, 0.43, s * 0.05); cat.add(ear); const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), S('#4caf50')); eye.position.set(0.33, 0.34, s * 0.04); cat.add(eye); }
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.3, 4, 6), fur); tail.position.set(-0.3, 0.32, 0); tail.rotation.z = 0.8; cat.add(tail);
      for (const [x, z] of [[0.12, 0.07], [0.12, -0.07], [-0.12, 0.07], [-0.12, -0.07]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12), fur); l.position.set(x, 0.06, z); cat.add(l); }
      cat.rotation.y = 0.6; R.data.cat = cat; R.data.catTail = tail;
      R.addSpot('gata', -3.2, -0.2, 'Cuidar a Nieve (tu gata)', 'Խնամել Նիևեին (կատուդ)');
      R.addSpot('buscar', 0, 2, 'Juego: busca los objetos', 'Խաղ․ գտիր առարկաները');
      // huecos para muebles comprados
      R.data.furnitureSlots = { lampara: [-6.5, 0, -2], planta: [2, 0, -6.4], estanteria: [-1, 0, -6.7], piano: [1.5, 0, 5.5], acuario: [-8.3, 0, 2], cuadro: [0, 2.2, -6.95], alfombra: [3, 0.012, 3], sillon: [-6.5, 0, 3.5] };
      plant(g, 8.4, -4.2, 1.1);
      for (let i = 0; i < 5; i++) { const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.4), S(['#f48fb1', '#90caf9', '#ce93d8', '#ffcc80', '#a5d6a7'][i])); ph.position.set(-8.98, 1.8 + (i % 2) * 0.5, -1 + i * 0.7); ph.rotation.y = Math.PI / 2; g.add(ph); }
    },
  },
  cafe: {
    w: 16, d: 12, wall: '#f3e3d6', wood: '#6d4c41', lightColor: '#ffd9a8',
    build(R, g) {
      const counter = S('#ffffff', { map: TX.woodTex('#5d3a2a') });
      box(7, 1.05, 0.8, counter, 0, 0.53, -3.8, g); box(7.1, 0.06, 0.9, S('#e8dcd2', { roughness: 0.2 }), 0, 1.08, -3.8, g);
      R.block(-3.6, 3.6, -4.3, -3.3);
      box(16, 2.2, 0.4, S('#ffffff', { map: TX.woodTex('#4e342e') }), 0, 1.1, -5.8, g);
      for (let i = 0; i < 8; i++) { const jar = cyl(0.12, 0.12, 0.3, S(['#795548', '#d7ccc8', '#ffcc80', '#f8bbd0'][i % 4], { transparent: true, opacity: 0.85 }), -3.5 + i, 2.5, -5.55, g); }
      // máquina de chocolate
      box(0.8, 0.7, 0.5, S('#c0c4cc', { metalness: 0.8, roughness: 0.25 }), 2.4, 1.45, -4, g);
      R.data.barista = R.addNPC(new Human({ female: true, skin: '#e8b896', outfit: { coat: 'negro', hair: 'moño', hairColor: 'negro', hat: 'ninguno', scarf: 'ninguna', boots: 'negras', acc: 'ninguno', skirt: 'leggings' } }), 0, -4.8, 0, 'barista', 'Lucía, la camarera', 'Լուսիան՝ մատուցողուհին');
      R.addSpot('barra', 0, -2.7, 'Hablar con la camarera', 'Խոսել մատուցողուհու հետ');
      R.addSpot('chocolate', 2.4, -2.7, 'Preparar chocolate caliente', 'Պատրաստել տաք շոկոլադ');
      for (const [x, z] of [[-5, 0], [-2, 2.5], [2, 2.5], [5, 0], [-5, 3.8], [5, 3.8]]) { table(g, x, z); chair(g, x - 0.8, z, Math.PI / 2, '#a1887f'); chair(g, x + 0.8, z, -Math.PI / 2, '#a1887f'); R.block(x - 0.6, x + 0.6, z - 0.6, z + 0.6); }
      R.data.friendSeat = [2, 2.5];
      R.addSpot('mesa', 2, 1.4, 'Sentarse con una amiga', 'Նստել ընկերուհու հետ');
      xmasTree(g, -7, -4.5, 1.1); plant(g, 7.2, -4.6);
      label('CHOCOLATERÍA DE INVIERNO', g, 0, 3.4, -5.58, 0, 5, '#4e342e', '#ffe0b2');
      // tazas en la mesa
      cyl(0.05, 0.04, 0.09, S('#fff'), 2.1, 0.83, 2.4, g);
    },
  },
  restaurante: {
    w: 16, d: 13, wall: '#f1e0dc', wood: '#7b4f3a', lightColor: '#ffcf9e', lights: 3,
    build(R, g) {
      for (const [x, z] of [[-4.5, -3], [0, -3], [4.5, -3], [-4.5, 1], [4.5, 1]]) {
        table(g, x, z, S('#fff', { roughness: 0.9 }), 0.7); chair(g, x, z - 0.9, 0, '#8d1e3a'); chair(g, x, z + 0.9, Math.PI, '#8d1e3a'); R.block(x - 0.7, x + 0.7, z - 0.7, z + 0.7);
        const candle = cyl(0.03, 0.03, 0.15, S('#fff8e1', { emissive: '#ffcc80', emissiveIntensity: 0.6 }), x, 0.86, z, g);
      }
      R.data.waiter = R.addNPC(randomNPC(0.31, { female: false, lod: 0, outfit: { coat: '#1b1b1b', hat: 'ninguno', scarf: 'ninguna' } }), 6.5, -5.5, -0.6, 'camarero', 'Javier, el camarero', 'Խավիեր՝ մատուցողը');
      R.addSpot('mesa', 0, -1.8, 'Sentarse y pedir la comida', 'Նստել և պատվիրել ուտելիք');
      box(3, 1.1, 0.7, S('#5d4037'), 6.3, 0.55, -6, g); R.block(4.8, 7.8, -6.4, -5.6);
      label('CASA LUCÍA', g, 0, 3.2, -6.48, 0, 4, '#7b1e3a', '#ffe0b2');
      xmasTree(g, -7, -5.6, 1); plant(g, 7.2, 4.8);
      // pizarra con menú
      const mc = document.createElement('canvas'); mc.width = 256; mc.height = 320; const m = mc.getContext('2d'); m.fillStyle = '#263238'; m.fillRect(0, 0, 256, 320); m.fillStyle = '#fff'; m.font = 'bold 26px Georgia'; m.fillText('MENÚ DEL DÍA', 30, 40); m.font = '20px Georgia';
      ['Sopa castellana 6€', 'Tortilla española 7€', 'Paella 12€', 'Cocido madrileño 11€', 'Croquetas 6€', 'Flan 4€', 'Churros 4€'].forEach((s, i) => m.fillText(s, 20, 85 + i * 32));
      const mt = new THREE.CanvasTexture(mc); const menu = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshBasicMaterial({ map: mt })); menu.position.set(-7.95, 1.8, 2); menu.rotation.y = Math.PI / 2; g.add(menu);
    },
  },
  super: {
    w: 20, d: 16, wall: '#eef5ee', floor: 'tiles', tileCols: ['#f5f5f5', '#e0e7e0'], lights: 3, lightColor: '#ffffff',
    build(R, g) {
      const shelfM = S('#e0e0e0', { metalness: 0.3 });
      const products = [
        { id: 'leche', es: 'leche', hy: 'կաթ', color: '#ffffff', shape: 'box', price: 1.2 },
        { id: 'pan', es: 'pan', hy: 'հաց', color: '#d4a15a', shape: 'loaf', price: 1 },
        { id: 'huevos', es: 'huevos', hy: 'ձվեր', color: '#f3e0c0', shape: 'box', price: 2.5 },
        { id: 'manzanas', es: 'manzanas', hy: 'խնձորներ', color: '#d32f2f', shape: 'ball', price: 2 },
        { id: 'platanos', es: 'plátanos', hy: 'բանաններ', color: '#fdd835', shape: 'loaf', price: 1.8 },
        { id: 'queso', es: 'queso', hy: 'պանիր', color: '#ffca28', shape: 'wedge', price: 4 },
        { id: 'chocolate', es: 'chocolate', hy: 'շոկոլադ', color: '#5d4037', shape: 'bar', price: 1.5 },
        { id: 'zumo', es: 'zumo de naranja', hy: 'նարնջի հյութ', color: '#fb8c00', shape: 'box', price: 2.2 },
        { id: 'tomates', es: 'tomates', hy: 'լոլիկներ', color: '#e53935', shape: 'ball', price: 2.4 },
        { id: 'arroz', es: 'arroz', hy: 'բրինձ', color: '#f5f5f5', shape: 'bag', price: 1.6 },
        { id: 'galletas', es: 'galletas', hy: 'թխվածքաբլիթներ', color: '#bcaaa4', shape: 'bar', price: 2 },
        { id: 'agua', es: 'agua', hy: 'ջուր', color: '#90caf9', shape: 'bottle', price: 0.6 },
        { id: 'cereales', es: 'cereales', hy: 'փաթիլներ', color: '#ff7043', shape: 'tall', price: 3 },
        { id: 'pollo', es: 'pollo', hy: 'հավ', color: '#ffccbc', shape: 'wedge', price: 5 },
        { id: 'zanahorias', es: 'zanahorias', hy: 'գազարներ', color: '#ff9800', shape: 'loaf', price: 1.3 },
        { id: 'turron', es: 'turrón', hy: 'տուռոն', color: '#ffe082', shape: 'bar', price: 3.5 },
      ];
      R.data.products = products;
      const geo = { box: new THREE.BoxGeometry(0.22, 0.32, 0.14), loaf: new THREE.CapsuleGeometry(0.08, 0.22, 4, 8).rotateZ(Math.PI / 2), ball: new THREE.SphereGeometry(0.1, 12, 10), wedge: new THREE.CylinderGeometry(0.15, 0.15, 0.12, 3), bar: new THREE.BoxGeometry(0.28, 0.06, 0.14), bag: new THREE.BoxGeometry(0.22, 0.3, 0.1), bottle: new THREE.CylinderGeometry(0.06, 0.07, 0.34, 12), tall: new THREE.BoxGeometry(0.24, 0.38, 0.08) };
      let k = 0;
      for (const sx of [-6, -2, 2, 6]) {
        box(2.8, 2, 0.8, shelfM, sx, 1, -2, g); R.block(sx - 1.5, sx + 1.5, -2.5, -1.5);
        for (const lv of [0.45, 1.1, 1.75]) box(2.8, 0.04, 0.85, S('#bdbdbd'), sx, lv - 0.02, -2, g);
        for (let side = 0; side < 2; side++) for (let lv = 0; lv < 2; lv++) {
          const P = products[k % products.length]; k++;
          const mat = S(P.color, { roughness: 0.5 });
          for (let i = 0; i < 4; i++) {
            const m = new THREE.Mesh(geo[P.shape], mat); m.position.set(sx - 1 + i * 0.6, [0.45, 1.1][lv] + 0.18, -2 + (side ? 0.3 : -0.3)); m.castShadow = true; g.add(m);
            m.userData.click = { type: 'product', product: P }; R.clickables.push(m);
          }
          label(P.es, g, sx, [0.45, 1.1][lv] + 0.03, -2 + (side ? 0.43 : -0.43), side ? 0 : Math.PI, 0.8, '#1b5e20');
        }
      }
      // cajas
      box(2.5, 0.9, 0.8, S('#455a64'), -5, 0.45, 4, g); R.block(-6.3, -3.7, 3.6, 4.4);
      R.data.cashier = R.addNPC(randomNPC(0.77, { female: true, lod: 0, outfit: { coat: '#2e7d32', hat: 'ninguno', scarf: 'ninguna' } }), -5, 4.9, Math.PI, 'cajera', 'Marta, la cajera', 'Մարտա՝ գանձապահը');
      R.addSpot('caja', -5, 3.1, 'Pagar en la caja', 'Վճարել դրամարկղում');
      R.addSpot('lista', 0, 4.5, 'Lista de la compra', 'Գնումների ցուցակ');
      label('SUPERMERCADO', g, 0, 3.4, -7.98, 0, 4, '#1b5e20');
      // carrito
      box(0.6, 0.5, 0.9, S('#90a4ae', { metalness: 0.7, wireframe: false }), 3, 0.6, 4.5, g);
    },
  },
  boutique: {
    w: 16, d: 12, wall: '#f6eaf7', wood: '#e8dcd5', lights: 3, lightColor: '#fff0fa',
    build(R, g) {
      const rail = S('#d4af37', { metalness: 0.9, roughness: 0.2 });
      for (const sx of [-5, 0, 5]) {
        cyl(0.03, 0.03, 3, rail, sx, 1.7, -3.5, g).rotation.z = Math.PI / 2;
        for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.5), S(['#f3a6c8', '#b9a3e3', '#efe2cc', '#2a2a33', '#7b1e3a', '#6c8fd6', '#c9ced8', '#f4f2f2'][(i + sx) & 7])); c.position.set(sx - 1.3 + i * 0.37, 1.2, -3.5); g.add(c); }
        R.block(sx - 1.6, sx + 1.6, -3.8, -3.2);
      }
      const mirror = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.4), S('#dfe8f0', { metalness: 1, roughness: 0.05 })); mirror.position.set(7.95, 1.4, 1); mirror.rotation.y = -Math.PI / 2; g.add(mirror);
      R.data.vendor = R.addNPC(new Human({ female: true, skin: '#f6d7c3', outfit: { coat: 'lila', hair: 'corta', hairColor: 'rubio', hat: 'ninguno', scarf: 'rosa', boots: 'negras', acc: 'gafas', skirt: 'falda' } }), -6, 1, Math.PI / 2, 'vendedora', 'Sofía, la dependienta', 'Սոֆիա՝ վաճառողուհին');
      R.addSpot('vendedora', -4.6, 1, 'Comprar ropa', 'Գնել հագուստ');
      R.addSpot('probador', 6.6, 1, 'Probador (cambiarse)', 'Հանդերձարան (փոխվել)');
      label('BOUTIQUE LILA', g, 0, 3.3, -5.98, 0, 4, '#6a1b9a');
      plant(g, -7.2, -5); plant(g, 7.2, -5);
      for (const x of [-3, 3]) { const mq = new Human({ female: true, lod: 1, outfit: { coat: x < 0 ? 'burdeos' : 'plata', hair: 'corta', hat: x < 0 ? 'boina' : 'orejeras' } }); mq.mats.skin.color.set('#e8e8e8'); mq.group.position.set(x, 0, 2.5); mq.group.rotation.y = Math.PI; g.add(mq.group); R.block(x - 0.3, x + 0.3, 2.2, 2.8); }
    },
  },
  salon: {
    w: 14, d: 11, wall: '#fde4ef', floor: 'tiles', tileCols: ['#ffffff', '#f3d9e5'], lights: 2,
    build(R, g) {
      for (const x of [-3, 0, 3]) {
        const ch = new THREE.Group(); ch.position.set(x, 0, -3.6); g.add(ch);
        box(0.7, 0.12, 0.6, S('#ec407a'), 0, 0.55, 0, ch); box(0.7, 0.8, 0.12, S('#ec407a'), 0, 1.0, -0.28, ch); cyl(0.05, 0.3, 0.5, S('#ccc', { metalness: 0.8 }), 0, 0.25, 0, ch);
        const mir = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), S('#e3eef7', { metalness: 1, roughness: 0.05 })); mir.position.set(x, 1.6, -5.45); g.add(mir);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: '#ffe0f0' })); ring.position.set(x, 1.6, -5.43); g.add(ring);
        R.block(x - 0.4, x + 0.4, -4, -3.2);
      }
      R.data.stylist = R.addNPC(new Human({ female: true, skin: '#d29c78', outfit: { coat: 'negro', hair: 'rizada', hairColor: 'pelirrojo', hat: 'ninguno', scarf: 'ninguna', acc: 'pendientes', skirt: 'leggings' } }), 1.2, -2.6, Math.PI, 'peluquera', 'Carmen, la peluquera', 'Կարմեն՝ վարսահարդարը');
      R.addSpot('peluquera', 0, -2.2, 'Cambiar de peinado', 'Փոխել սանրվածքը');
      label('SALÓN DE BELLEZA', g, 0, 3.3, -5.48, 0, 4, '#ad1457');
      plant(g, 6, -4.6); box(1.5, 0.9, 0.6, S('#fff'), -5.5, 0.45, 3.5, g);
    },
  },
  estudio: {
    w: 22, d: 16, wall: '#2a2238', wood: '#c9a27e', h: 6, lights: 4, lightColor: '#f3e5ff',
    build(R, g) {
      // pared de espejo
      if (R.mirrorQuality) {
        const ref = new Reflector(new THREE.PlaneGeometry(20, 3.4), { textureWidth: 1024, textureHeight: 256, color: '#c8c8d0' });
        ref.position.set(0, 1.9, -7.95); g.add(ref); R.data.reflector = ref;
      } else {
        const mm = new THREE.Mesh(new THREE.PlaneGeometry(20, 3.4), S('#cfd8e3', { metalness: 1, roughness: 0.08 })); mm.position.set(0, 1.9, -7.95); g.add(mm);
      }
      // barra de ballet
      cyl(0.04, 0.04, 20, S('#d7ccc8'), 0, 1.05, -7.6, g).rotation.z = Math.PI / 2;
      // escenario
      box(10, 0.5, 4, S('#ffffff', { map: TX.woodTex('#3e2723') }), 0, 0.25, 5.6, g);
      R.data.stageY = 0.5;
      const curtain = S('#8e1b4f', { roughness: 1 });
      box(2, 5.5, 0.2, curtain, -5.5, 2.75, 7.6, g); box(2, 5.5, 0.2, curtain, 5.5, 2.75, 7.6, g); box(13, 1, 0.2, curtain, 0, 5.5, 7.6, g);
      // focos de colores
      R.data.spots = [];
      for (const [x, c] of [[-4, '#ff4fa3'], [0, '#a66bff'], [4, '#4fc3ff']]) {
        const sp = new THREE.SpotLight(c, 60, 20, 0.5, 0.5, 1.2); sp.position.set(x, 5.6, 0); sp.target.position.set(x * 0.5, 0, 1); g.add(sp); g.add(sp.target); R.data.spots.push(sp);
        const can = cyl(0.2, 0.3, 0.5, S('#222', { metalness: 0.7 }), x, 5.7, 0, g);
      }
      // bola de discoteca
      const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 2), S('#ddd', { metalness: 1, roughness: 0.1, flatShading: true })); ball.position.set(0, 5.2, 2); g.add(ball); R.data.disco = ball;
      R.data.teacher = R.addNPC(new Human({ female: true, skin: '#d29c78', outfit: { coat: 'negro', hair: 'moño', hairColor: 'negro', hat: 'ninguno', scarf: 'roja', boots: 'negras', acc: 'pendientes', skirt: 'falda' } }), 0, -5.5, 0, 'profesora', 'Carmen Vega, profesora de baile', 'Կարմեն Վեգա՝ պարուսույց');
      R.addSpot('profesora', 0, -4.2, 'Clase de baile con la profesora', 'Պարի դաս ուսուցչուհու հետ');
      R.addSpot('concurso', 0, 3.2, 'Concurso de baile (escenario)', 'Պարի մրցույթ (բեմ)');
      R.data.dancePos = [0, -2];
      // público
      for (let i = 0; i < 6; i++) { chair(g, -7 + i * 2.8, 1.2, Math.PI, '#6a1b9a'); }
      label('ESTUDIO DE BAILE GAYANE', g, 0, 4.4, -7.9, 0, 7, '#4a148c');
      R.data.audience = [];
      for (let i = 0; i < 4; i++) { const n = R.addNPC(randomNPC(0.11 + i * 0.13, { lod: 1 }), -8 + i * 1.4, -1, 0.3, 'público'); R.data.audience.push(n); }
    },
  },
  cine: {
    w: 18, d: 12, wall: '#2b1a2e', wood: '#4a2c3a', lights: 3, lightColor: '#ffcf9e',
    build(R, g) {
      box(4, 1.1, 0.8, S('#8e1b4f'), -5, 0.55, -3.5, g); R.block(-7.1, -2.9, -3.9, -3.1);
      R.data.clerk = R.addNPC(randomNPC(0.55, { female: false, lod: 0, outfit: { coat: '#8e1b4f', hat: 'ninguno' } }), -5, -4.4, 0, 'taquillero', 'Pablo, el taquillero', 'Պաբլո՝ տոմսավաճառը');
      R.addSpot('taquilla', -5, -2.4, 'Comprar entradas', 'Գնել տոմսեր');
      R.addSpot('sala', 6, -4.6, 'Entrar en la sala', 'Մտնել դահլիճ');
      box(2, 2.6, 0.1, S('#111'), 6, 1.3, -5.95, g); label('SALA 1', g, 6, 2.9, -5.9, 0, 1.6, '#000', '#ffd54f');
      const posters = [['Nieve en Madrid', 'Comedia romántica', '#f48fb1', '#4a148c'], ['La reina del hielo', 'Aventura', '#81d4fa', '#1a237e'], ['El último tren', 'Misterio', '#ffcc80', '#3e2723'], ['Baila conmigo', 'Musical', '#ce93d8', '#880e4f']];
      posters.forEach(([t, s, c1, c2], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.95), new THREE.MeshBasicMaterial({ map: TX.posterTex(t, s, c1, c2) })); m.position.set(-8.95, 1.8, -4 + i * 2.2); m.rotation.y = Math.PI / 2; g.add(m); });
      R.data.posters = posters;
      // palomitas
      box(1.4, 1.1, 0.6, S('#fdd835'), 2, 0.55, -5.4, g); label('PALOMITAS', g, 2, 1.5, -5.08, 0, 1.4, '#c62828');
      label('CINE CAPITOL', g, -1, 3.3, -5.98, 0, 4, '#b71c1c', '#ffd54f');
    },
  },
  academia: {
    w: 26, d: 18, wall: '#e8eef9', wood: '#b0896a', lights: 4, lightColor: '#ffffff',
    build(R, g) {
      const stations = [
        ['pasapalabra', 'Pasapalabra', 'Պասապալաբրա'], ['millonario', '¿Quién quiere ser millonario?', 'Ո՞վ է ուզում միլիոնատեր դառնալ'], ['quiz', 'Concurso de preguntas', 'Հարցերի մրցույթ'],
        ['crucigrama', 'Crucigrama', 'Խաչբառ'], ['escucha', 'Escucha y adivina', 'Լսիր և գուշակիր'], ['frases', 'Construye frases', 'Կազմիր նախադասություններ'],
        ['gramatica', 'Corrige los errores', 'Ուղղիր սխալները'], ['laberinto', 'El laberinto', 'Լաբիրինթոս'], ['logica', 'Problemas de lógica', 'Տրամաբանական խնդիրներ'],
        ['dialogos', 'Diálogos con voz', 'Ձայնային երկխոսություններ'], ['busca', 'Busca los objetos', 'Գտիր առարկաները'],
      ];
      const deskM = S('#ffffff', { map: TX.woodTex('#c49a74') });
      stations.forEach(([id, es, hy], i) => {
        const col = i % 4, row = Math.floor(i / 4);
        const x = -9 + col * 6, z = -5 + row * 4.6;
        box(2.4, 0.08, 1.1, deskM, x, 0.78, z, g);
        for (const [a, b] of [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]]) box(0.06, 0.78, 0.06, S('#555'), x + a, 0.39, z + b, g);
        const scr = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.05), S('#111', { emissive: '#3949ab', emissiveIntensity: 0.6 })); scr.position.set(x, 1.15, z - 0.35); g.add(scr);
        label(es, g, x, 2.05, z - 0.5, 0, 2.6, ['#6a1b9a', '#1565c0', '#00838f', '#2e7d32', '#ef6c00', '#ad1457'][i % 6]);
        chair(g, x, z + 0.8, Math.PI, '#90caf9');
        R.block(x - 1.25, x + 1.25, z - 0.6, z + 0.6);
        R.addSpot(id, x, z + 1.3, es, hy, 1.1);
      });
      // pizarra
      const bc = document.createElement('canvas'); bc.width = 512; bc.height = 256; const b = bc.getContext('2d');
      b.fillStyle = '#1e3b2f'; b.fillRect(0, 0, 512, 256); b.fillStyle = '#fff'; b.font = '30px Georgia';
      ['¡Bienvenida a la Academia!', 'Hoy: el pretérito indefinido', 'Ayer fui al cine. ¿Y tú?', 'A2 → B1'].forEach((s, i) => b.fillText(s, 24, 50 + i * 55));
      const board = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc) })); board.position.set(0, 2.2, -8.95); g.add(board);
      R.data.teacher = R.addNPC(new Human({ female: false, skin: '#e8b896', outfit: { coat: 'azul', hair: 'corta', hairColor: 'plateado', hat: 'ninguno', scarf: 'gris', acc: 'gafas', skirt: 'vaqueros' } }), 4, -7.6, 0, 'profesor', 'Don Alberto, el profesor', 'Դոն Ալբերտո՝ ուսուցիչը');
      R.addSpot('profesor', 4, -6.4, 'Hablar con el profesor', 'Խոսել ուսուցչի հետ');
      xmasTree(g, -11.5, -7.5, 1.2); plant(g, 11.6, -7.6);
    },
  },
  mascotas: {
    w: 14, d: 11, wall: '#e8f5e9', floor: 'tiles', tileCols: ['#ffffff', '#dcefdc'], lights: 2,
    build(R, g) {
      box(4, 1, 0.8, S('#81c784'), 0, 0.5, -3.5, g); R.block(-2.1, 2.1, -3.9, -3.1);
      R.data.vet = R.addNPC(new Human({ female: true, skin: '#a8775a', outfit: { coat: 'blanco', hair: 'coleta', hairColor: 'negro', hat: 'ninguno', scarf: 'menta', acc: 'gafas', skirt: 'blancos' } }), 0, -4.4, 0, 'veterinaria', 'Dra. Elena, la veterinaria', 'Դոկտոր Ելենա՝ անասնաբույժը');
      R.addSpot('veterinaria', 0, -2.4, 'Hablar con la veterinaria', 'Խոսել անասնաբույժի հետ');
      for (let i = 0; i < 3; i++) { box(2.5, 1.8, 0.5, S('#fff'), -5 + i * 0, 0.9, -1 + i * 2, g); }
      R.block(-6.3, -3.7, -1.3, 3.3);
      label('CLÍNICA DE MASCOTAS', g, 0, 3.2, -5.48, 0, 4, '#2e7d32');
      // perrito
      const dog = new THREE.Group(); dog.position.set(4, 0, 0); g.add(dog);
      const fur = S('#c19a6b', { roughness: 1 });
      const db = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.4, 6, 10), fur); db.rotation.z = Math.PI / 2; db.position.y = 0.32; dog.add(db);
      const dh = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), fur); dh.position.set(0.36, 0.48, 0); dog.add(dh);
      for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), S('#8d6e63')); e.scale.set(0.5, 1.2, 0.8); e.position.set(0.32, 0.5, s * 0.13); dog.add(e); }
      for (const [x, z] of [[0.18, 0.1], [0.18, -0.1], [-0.18, 0.1], [-0.18, -0.1]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22), fur); l.position.set(x, 0.11, z); dog.add(l); }
      R.data.dog = dog;
    },
  },
  centro: {
    w: 30, d: 20, wall: '#f4f1fa', floor: 'tiles', tileCols: ['#fafafa', '#ece7f4'], h: 6, lights: 4, lightColor: '#ffffff',
    build(R, g) {
      const shops = [['regalos', 'Tienda de regalos', 'Նվերների խանութ', '#e91e63', -10], ['muebles', 'Muebles y decoración', 'Կահույք և ձևավորում', '#8d6e63', -3.5], ['joyeria', 'Joyería y accesorios', 'Զարդեր և աքսեսուարներ', '#d4af37', 3], ['concesionario', 'Concesionario de coches', 'Ավտոսրահ', '#1565c0', 10.5]];
      for (const [id, es, hy, c, x] of shops) {
        box(6, 4, 0.3, S('#ffffff'), x, 2, -9.8, g);
        const win = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.6), S(c, { emissive: c, emissiveIntensity: 0.35, transparent: true, opacity: 0.8 })); win.position.set(x, 1.6, -9.6); g.add(win);
        label(es, g, x, 3.6, -9.6, 0, 5, c);
        R.addSpot(id, x, -8.2, es, hy, 1.4);
      }
      // coches en exposición
      ['deportivo', 'suv', 'electrico'].forEach((t, i) => { const c = buildCar(t, { lod: 0 }); c.position.set(6 + i * 5.2, 0, -3.5); c.rotation.y = 0.5; g.add(c); R.block(6 + i * 5.2 - 1.6, 6 + i * 5.2 + 1.6, -5.8, -1.2); });
      const plat = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 0.1, 40), S('#cfd8dc', { metalness: 0.6, roughness: 0.2 })); plat.scale.z = 0.4; plat.position.set(11, 0.05, -3.5); g.add(plat);
      // fuente central y árbol enorme
      xmasTree(g, -6, 1, 2.2); R.block(-8, -4, -1, 3);
      // vendedores
      R.addNPC(randomNPC(0.21, { female: true, lod: 0 }), -10, -9, 0, 'vendedora');
      R.addNPC(randomNPC(0.41, { female: false, lod: 0 }), 10.5, -9, 0, 'vendedor');
      for (let i = 0; i < 6; i++) { const n = R.addNPC(randomNPC(0.6 + i * 0.05, { lod: 1 }), -12 + i * 4.5, 5 + (i % 2) * 2, i, 'cliente'); n.wander = true; }
      label('CENTRO COMERCIAL LUNA', g, 0, 5, 9.9, Math.PI, 7, '#4a148c');
    },
  },
  correos: {
    w: 14, d: 11, wall: '#fff8e1', wood: '#a1887f', lights: 2,
    build(R, g) {
      box(6, 1.1, 0.8, S('#fbc02d'), 0, 0.55, -3.3, g); R.block(-3.1, 3.1, -3.7, -2.9);
      box(6, 1.2, 0.05, S('#bbdefb', { transparent: true, opacity: 0.4 }), 0, 1.7, -3.3, g);
      R.data.clerk = R.addNPC(randomNPC(0.83, { female: false, lod: 0, outfit: { coat: '#f9a825', hat: 'ninguno' } }), 0, -4.3, 0, 'cartero', 'Luis, el funcionario de Correos', 'Լուիս՝ փոստի աշխատակիցը');
      R.addSpot('ventanilla', 0, -2.2, 'Recoger o enviar un paquete', 'Ստանալ կամ ուղարկել ծանրոց');
      for (let i = 0; i < 12; i++) box(0.6, 0.4, 0.4, S('#c8a27a'), -5.5 + (i % 3) * 0.7, 0.2 + Math.floor(i / 3) * 0.42, -4.8, g);
      label('CORREOS', g, 0, 3.2, -5.48, 0, 3.5, '#f9a825', '#1a237e');
    },
  },
  estacion: {
    w: 30, d: 22, wall: '#efe6da', floor: 'tiles', tileCols: ['#e8e2d8', '#d7cfc3'], h: 9, lights: 4, lightColor: '#fff4e0',
    build(R, g) {
      // jardín tropical de Atocha
      const soil = new THREE.Mesh(new THREE.CircleGeometry(6, 32), S('#3e5b3a')); soil.rotation.x = -Math.PI / 2; soil.position.set(-5, 0.02, -2); g.add(soil);
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2, r = 2 + (i % 3) * 1.3; const x = -5 + Math.cos(a) * r, z = -2 + Math.sin(a) * r;
        cyl(0.15, 0.22, 5 + (i % 3), S('#7b6a4e'), x, 2.5 + (i % 3) / 2, z, g, 8);
        for (let k = 0; k < 6; k++) { const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.2, 4), S('#3a8a4a')); leaf.position.set(x, 5.2 + (i % 3), z); leaf.rotation.set(1.1, k, 0); leaf.translateY(1); g.add(leaf); }
      }
      R.block(-11, 1, -8, 4);
      box(5, 1.1, 0.8, S('#5d4037'), 9, 0.55, -6, g); R.block(6.4, 11.6, -6.4, -5.6);
      R.data.clerk = R.addNPC(randomNPC(0.92, { female: true, lod: 0, outfit: { coat: '#283593', hat: 'ninguno' } }), 9, -7, 0, 'taquillera', 'Ana, de la taquilla de Renfe', 'Աննա՝ տոմսարկղից');
      R.addSpot('taquilla', 9, -4.8, 'Comprar billete de tren', 'Գնել գնացքի տոմս');
      const bc = document.createElement('canvas'); bc.width = 512; bc.height = 256; const b = bc.getContext('2d');
      b.fillStyle = '#111'; b.fillRect(0, 0, 512, 256); b.font = 'bold 24px monospace'; b.fillStyle = '#ffb300';
      ['SALIDAS      HORA  VÍA', 'Toledo       10:30  3', 'Segovia      11:15  5', 'Barcelona    12:00  8', 'Sevilla      13:45  2', 'Valencia     14:20  6'].forEach((s, i) => b.fillText(s, 20, 40 + i * 40));
      const board = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc) })); board.position.set(8, 4.5, -10.9); g.add(board);
      R.addSpot('panel', 8, -9, 'Mirar el panel de salidas', 'Նայել մեկնումների ցուցատախտակը');
      label('ESTACIÓN DE ATOCHA', g, 0, 7, -10.95, 0, 8, '#5d4037');
      for (let i = 0; i < 5; i++) { const n = R.addNPC(randomNPC(0.3 + i * 0.11, { lod: 1 }), 2 + i * 2, 4 + (i % 2) * 2, i, 'viajero'); }
    },
  },
};

export function buildInteriors(scene, Q) {
  const rooms = {}; let idx = 0;
  for (const [id, def] of Object.entries(DEFS)) {
    def.id = id;
    const proto = { mirrorQuality: Q.mirrors };
    const R = buildRoom({ ...def, build: (room, g) => { room.mirrorQuality = Q.mirrors; def.build(room, g); } }, idx++);
    scene.add(R.group); rooms[id] = R;
  }
  return rooms;
}

export { xmasTree };
