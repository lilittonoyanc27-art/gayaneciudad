// Coches: modelo 3D procedural, interior, luces y física de conducción sobre nieve
import * as THREE from 'three';

export const CAR_TYPES = {
  compacto: { es: 'Compacto Perla', hy: 'Կոմպակտ Մարգարիտ', price: 0, color: '#f2b8d2', L: 4.0, W: 1.8, H: 1.48, power: 7800, vmax: 46, grip: 1, profile: 'hatch' },
  berlina: { es: 'Berlina Nieve', hy: 'Սեդան Ձյուն', price: 900, color: '#f5f5f7', L: 4.6, W: 1.84, H: 1.45, power: 9000, vmax: 52, grip: 1.05, profile: 'sedan' },
  suv: { es: 'SUV Violeta 4x4', hy: 'Մանուշակագույն ամենագնաց', price: 1500, color: '#8e6bc9', L: 4.5, W: 1.92, H: 1.7, power: 9500, vmax: 50, grip: 1.3, profile: 'suv' },
  electrico: { es: 'Eléctrico Lila', hy: 'Էլեկտրական Լիլա', price: 2000, color: '#c7b3f0', L: 4.3, W: 1.85, H: 1.5, power: 11000, vmax: 55, grip: 1.1, profile: 'sedan', electric: true },
  deportivo: { es: 'Deportivo Plata', hy: 'Արծաթե սպորտային', price: 3000, color: '#c9ced8', L: 4.4, W: 1.92, H: 1.25, power: 15000, vmax: 68, grip: 1.15, profile: 'sport' },
};

function profile(type, L, H) {
  const h = L / 2;
  const P = {
    hatch: [[-h, 0.32], [h - 0.15, 0.32], [h + 0.02, 0.5], [h, 0.8], [h - 0.85, 0.95], [h - 1.75, H], [-h + 0.45, H - 0.02], [-h + 0.05, 1.05], [-h - 0.02, 0.55]],
    sedan: [[-h, 0.32], [h - 0.15, 0.32], [h + 0.02, 0.5], [h, 0.76], [h - 1.0, 0.92], [h - 1.9, H], [-h + 1.3, H], [-h + 0.5, 0.98], [-h, 0.92], [-h - 0.02, 0.55]],
    suv: [[-h, 0.42], [h - 0.15, 0.42], [h + 0.02, 0.65], [h, 0.98], [h - 0.85, 1.1], [h - 1.65, H], [-h + 0.3, H], [-h + 0.02, 1.2], [-h - 0.02, 0.65]],
    sport: [[-h, 0.28], [h - 0.15, 0.28], [h + 0.04, 0.44], [h, 0.66], [h - 1.25, 0.86], [h - 2.1, H], [-h + 1.2, H - 0.05], [-h + 0.25, 0.86], [-h - 0.02, 0.5]],
  }[type];
  const s = new THREE.Shape(); P.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
  return { shape: s, pts: P };
}

// Perfil con pasos de rueda recortados (las ruedas se ven bajo arcos redondeados)
function archedProfile(type, L, H, wr, axF, axR) {
  const { pts } = profile(type, L, H);
  const base = pts[0][1], R = wr + (type === 'sport' ? 0.04 : 0.07);
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], base);
  for (const ax of [axR, axF]) {
    s.lineTo(ax - R, base);
    const e = Math.asin(Math.min(1, Math.max(0, wr - base) / R));
    s.absarc(ax, wr, R, Math.PI + e, -e, true);
    s.lineTo(ax + R, base);
  }
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  return { shape: s, R };
}

// Da volumen a la carrocería: lados que se inclinan hacia el techo, bajos redondeados y morro/cola curvos
function sculpt(g, W, H, L, belt) {
  const pos = g.attributes.position, hl = L / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    let k = 1;
    if (y > belt) k *= 1 - 0.13 * Math.min(1, (y - belt) / Math.max(0.1, H - belt));
    if (y < 0.5) k *= 1 - 0.05 * Math.min(1, (0.5 - y) / 0.22);
    const t = Math.min(1, Math.abs(z) / hl); k *= 1 - 0.11 * Math.pow(t, 6);
    pos.setX(i, x * k);
  }
  g.computeVertexNormals();
  return g;
}

function greenhouse(type, L, H) {
  const h = L / 2;
  const P = {
    hatch: [[h - 0.9, 0.96], [h - 1.73, H - 0.05], [-h + 0.48, H - 0.07], [-h + 0.1, 1.04], [-h + 0.15, 0.96]],
    sedan: [[h - 1.05, 0.93], [h - 1.88, H - 0.05], [-h + 1.32, H - 0.05], [-h + 0.55, 0.99], [-h + 0.6, 0.93]],
    suv: [[h - 0.9, 1.11], [h - 1.63, H - 0.06], [-h + 0.33, H - 0.06], [-h + 0.06, 1.21], [-h + 0.1, 1.11]],
    sport: [[h - 1.3, 0.83], [h - 2.08, H - 0.05], [-h + 1.22, H - 0.09], [-h + 0.3, 0.87], [-h + 0.35, 0.83]],
  }[type];
  const s = new THREE.Shape(); P.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
  return s;
}

function extrude(shape, width, bevel = 0.07) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 3, curveSegments: 6 });
  g.rotateY(-Math.PI / 2); g.translate((width - bevel * 2) / 2, 0, 0);
  g.computeVertexNormals();
  return g;
}

export function buildCar(typeId = 'compacto', { color, interior = false, taxi = false, lod = 0 } = {}) {
  const T = CAR_TYPES[typeId] || CAR_TYPES.compacto;
  const L = T.L, W = T.W, H = T.H;
  const group = new THREE.Group();
  const body = new THREE.Group(); group.add(body);
  const paint = new THREE.MeshPhysicalMaterial({ color: color || T.color, metalness: 0.5, roughness: 0.24, clearcoat: lod ? 0.4 : 1, clearcoatRoughness: 0.05, ...(lod ? {} : { iridescence: 0.18, iridescenceIOR: 1.4 }) });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#141c28', metalness: 0.3, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.9 }); // solo caras exteriores: desde dentro no se ve
  const dark = new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.6 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#dfe3ea', metalness: 1, roughness: 0.15 });
  const wr = T.profile === 'suv' ? 0.38 : 0.34;
  const axF = L / 2 - 0.8, axR = -L / 2 + 0.75;
  const belt = { hatch: 0.96, sedan: 0.93, suv: 1.11, sport: 0.83 }[T.profile];
  const { shape, R: archR } = archedProfile(T.profile, L, H, wr, axF, axR);
  const shell = new THREE.Mesh(sculpt(extrude(shape, W), W, H, L, belt), paint); shell.castShadow = true; shell.receiveShadow = true; body.add(shell);
  const gh = new THREE.Mesh(sculpt(extrude(greenhouse(T.profile, L, H), W + 0.02, 0.05), W, H, L, belt), glass); body.add(gh);
  gh.position.y = 0.03; gh.scale.z = 1.015; // el cristal asoma sobre la chapa (parabrisas visible)
  { // luneta trasera: panel propio sobre la chapa
    const gp = greenhouse(T.profile, L, H).getPoints(); const A = gp[2], B = gp[3];
    const dz = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dz, dy); let nz = dy / len, ny = -dz / len; if (nz > 0) { nz = -nz; ny = -ny; }
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.74, len * 0.92), glass);
    rw.rotation.x = Math.atan2(-ny, nz); rw.position.set(0, (A.y + B.y) / 2 + ny * 0.165, (A.x + B.x) / 2 + nz * 0.165); body.add(rw);
  }
  // pasos de rueda oscuros (para no ver a través del arco)
  const wellM = new THREE.MeshStandardMaterial({ color: '#0d0e11', roughness: 1 });
  for (const ax of [axF, axR]) {
    const well = new THREE.Mesh(new THREE.BoxGeometry(W - 0.62, archR * 1.05, archR * 2), wellM); well.position.set(0, wr + archR * 0.45, ax); body.add(well);
    // molduras negras de los arcos
    for (const sx of [-1, 1]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(archR + 0.015, 0.035, 6, lod ? 10 : 18, Math.PI), dark);
      arch.rotation.y = Math.PI / 2; arch.position.set(sx * (W / 2 - 0.035), wr, ax); body.add(arch);
    }
  }
  // faldones laterales y línea cromada bajo las ventanillas
  for (const sx of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, (axF - axR) - archR * 2 - 0.06), dark);
    skirt.position.set(sx * (W / 2 * 0.95 - 0.005), (T.profile === 'suv' ? 0.47 : T.profile === 'sport' ? 0.33 : 0.37), (axF + axR) / 2); body.add(skirt);
    if (!lod) {
      const gpts = greenhouse(T.profile, L, H).getPoints(); const z0 = Math.min(...gpts.map(p => p.x)), z1 = Math.max(...gpts.map(p => p.x));
      const trimC = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, z1 - z0), chrome); trimC.position.set(sx * (W / 2 - 0.01), belt - 0.005, (z0 + z1) / 2); body.add(trimC);
    }
  }
  // techo nevado ligero
  if (!interior) { const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(W * 0.7, 0.04, L * 0.25), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1 })); roofSnow.position.set(0, H + 0.02, -L * 0.1); body.add(roofSnow); group.userData.roofSnow = roofSnow; }
  // parachoques y bajos
  const bump = new THREE.Mesh(new THREE.BoxGeometry(W - 0.05, 0.18, 0.15), dark); bump.position.set(0, 0.4, L / 2 + 0.06); body.add(bump);
  const bumpR = bump.clone(); bumpR.position.z = -L / 2 - 0.06; body.add(bumpR);
  const yG = T.profile === 'suv' ? 0.72 : T.profile === 'sport' ? 0.46 : 0.58;
  const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.42, 0.16, 0.05), dark); grille.position.set(0, yG, L / 2 + 0.07); body.add(grille);
  if (!lod) {
    const gf = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 24), chrome); gf.scale.set(W * 0.22, 0.09 / 0.9 * 1.0, 1); gf.position.set(0, yG, L / 2 + 0.095); body.add(gf);
    for (let k = -2; k <= 2; k++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.38, 0.012, 0.02), chrome); bar.position.set(0, yG + k * 0.03, L / 2 + 0.1); body.add(bar); }
    // emblema: corazón
    const hs = new THREE.Shape(); hs.moveTo(0, -0.05); hs.bezierCurveTo(-0.07, 0, -0.05, 0.05, 0, 0.025); hs.bezierCurveTo(0.05, 0.05, 0.07, 0, 0, -0.05);
    const heart = new THREE.Mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.015, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#ff6fae', metalness: 0.6, roughness: 0.25 }));
    heart.position.set(0, yG + 0.005, L / 2 + 0.11); body.add(heart);
  }
  // luces
  const headMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: 0.3, roughness: 0.1 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#7a0010', emissive: '#ff1030', emissiveIntensity: 0.4 });
  const indMat = { L: new THREE.MeshStandardMaterial({ color: '#f0a040', emissive: '#ff9900', emissiveIntensity: 0, roughness: 0.2 }), R: new THREE.MeshStandardMaterial({ color: '#f0a040', emissive: '#ff9900', emissiveIntensity: 0, roughness: 0.2 }) };
  const yF = T.profile === 'suv' ? 0.85 : T.profile === 'sport' ? 0.52 : 0.68;
  for (const sx of [-1, 1]) {
    // faros ovalados con marco y luz diurna
    const hl = new THREE.Mesh(new THREE.SphereGeometry(1, lod ? 8 : 16, lod ? 6 : 10), headMat); hl.scale.set(0.22, 0.075, 0.06); hl.position.set(sx * (W / 2 - 0.33), yF, L / 2 + 0.05); hl.rotation.y = sx * 0.15; body.add(hl);
    if (!lod) {
      const rimL = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 20), chrome); rimL.scale.set(0.22, 0.075, 0.3); rimL.position.copy(hl.position); rimL.position.z += 0.02; rimL.rotation.y = hl.rotation.y; body.add(rimL);
      const drl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.018, 0.03), new THREE.MeshBasicMaterial({ color: '#dff4ff' })); drl.position.set(sx * (W / 2 - 0.33), yF - 0.1, L / 2 + 0.08); drl.rotation.y = sx * 0.15; body.add(drl);
    }
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.06), tailMat); tl.position.set(sx * (W / 2 - 0.3), yF + 0.15, -L / 2 - 0.06); body.add(tl);
    const side = sx > 0 ? 'L' : 'R';
    const fi = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.05), indMat[side]); fi.position.set(sx * (W / 2 - 0.16), yF - 0.02, L / 2 + 0.04); body.add(fi);
    const ri = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.06), indMat[side]); ri.position.set(sx * (W / 2 - 0.12), yF + 0.15, -L / 2 - 0.05); body.add(ri);
    // retrovisores exteriores
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.1), paint); mir.position.set(sx * (W / 2 + 0.08), (T.profile === 'suv' ? 1.15 : 0.98), L / 2 - (T.profile === 'sport' ? 1.4 : 1.0)); body.add(mir);
    const mg = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.09), chrome); mg.position.set(sx * (W / 2 + 0.08), mir.position.y, mir.position.z - 0.051); mg.rotation.y = Math.PI; body.add(mg);
    // manillas
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.16), chrome); hd.position.set(sx * (W / 2 + 0.005), yF + 0.25, 0.25); body.add(hd);
  }
  // barra de luz trasera de lado a lado
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(W - 0.9, 0.025, 0.04), tailMat); tailBar.position.set(0, yF + 0.15, -L / 2 - 0.06); body.add(tailBar);
  // matrícula
  const pc = document.createElement('canvas'); pc.width = 256; pc.height = 56; const pg = pc.getContext('2d');
  pg.fillStyle = '#fff'; pg.fillRect(0, 0, 256, 56); pg.fillStyle = '#1e3a9e'; pg.fillRect(0, 0, 30, 56); pg.fillStyle = '#ffd700'; pg.font = 'bold 14px sans-serif'; pg.fillText('E', 9, 46);
  pg.fillStyle = '#111'; pg.font = 'bold 36px monospace'; pg.fillText(taxi ? '2024 TXI' : '1527 GYN', 40, 42);
  const plateT = new THREE.CanvasTexture(pc);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.12), new THREE.MeshBasicMaterial({ map: plateT })); plate.position.set(0, 0.45, -L / 2 - 0.1); plate.rotation.y = Math.PI; body.add(plate);
  // ruedas
  const wheels = [];
  const tireG = new THREE.CylinderGeometry(wr, wr, 0.24, lod ? 10 : 20); tireG.rotateZ(Math.PI / 2);
  const rimG = new THREE.CylinderGeometry(wr * 0.62, wr * 0.62, 0.25, lod ? 8 : 14); rimG.rotateZ(Math.PI / 2);
  const tireM = new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.9 });
  const rimM = new THREE.MeshStandardMaterial({ color: '#cfd4dc', metalness: 0.9, roughness: 0.22 });
  const discG = new THREE.CylinderGeometry(wr * 0.5, wr * 0.5, 0.05, 16); discG.rotateZ(Math.PI / 2);
  const discM = new THREE.MeshStandardMaterial({ color: '#6d6f75', metalness: 0.8, roughness: 0.4 });
  const capG = new THREE.CylinderGeometry(0.05, 0.05, 0.27, 12); capG.rotateZ(Math.PI / 2);
  const capM = new THREE.MeshStandardMaterial({ color: '#ff6fae', metalness: 0.6, roughness: 0.3 });
  for (const [x, z, front] of [[W / 2 - 0.15, axF, 1], [-W / 2 + 0.15, axF, 1], [W / 2 - 0.15, axR, 0], [-W / 2 + 0.15, axR, 0]]) {
    const steerG = new THREE.Group(); steerG.position.set(x, wr, z); group.add(steerG);
    const spin = new THREE.Group(); steerG.add(spin);
    const t = new THREE.Mesh(tireG, tireM); t.castShadow = true; spin.add(t);
    const r = new THREE.Mesh(rimG, lod ? chrome : discM); spin.add(r);
    if (!lod) {
      const disc = new THREE.Mesh(discG, discM); spin.add(disc);
      for (let k = 0; k < 10; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.262, 0.035, wr * 0.6), rimM); sp.geometry.translate(0, 0, wr * 0.3); sp.rotation.x = k / 10 * Math.PI * 2; spin.add(sp); }
      const lip = new THREE.Mesh(new THREE.TorusGeometry(wr * 0.62, 0.018, 6, 24), rimM); lip.rotation.y = Math.PI / 2; lip.position.x = 0.12; spin.add(lip);
      const lip2 = lip.clone(); lip2.position.x = -0.12; spin.add(lip2);
      spin.add(new THREE.Mesh(capG, capM));
    }
    wheels.push({ steerG, spin, front });
  }
  // puerta trasera derecha (de pasajero) — panel que se abre
  const doorPivot = new THREE.Group(); doorPivot.position.set(-W / 2 - 0.005, 0, -0.05); body.add(doorPivot);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.95), paint); doorPanel.position.set(-0.02, yF + 0.12, -0.48); doorPivot.add(doorPanel);
  const doorWin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.38, 0.85), glass); doorWin.position.set(-0.02, yF + 0.62, -0.5); doorPivot.add(doorWin);
  doorPivot.visible = false; // solo se ve cuando se abre
  // señal de taxi
  if (taxi) {
    const tc = document.createElement('canvas'); tc.width = 256; tc.height = 64; const tg = tc.getContext('2d');
    tg.fillStyle = '#fff'; tg.fillRect(0, 0, 256, 64); tg.fillStyle = '#c2185b'; tg.font = 'bold 44px sans-serif'; tg.textAlign = 'center'; tg.fillText('TAXI', 128, 48);
    const tt = new THREE.CanvasTexture(tc);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 0.2), [dark, dark, dark, dark, new THREE.MeshBasicMaterial({ map: tt }), new THREE.MeshBasicMaterial({ map: tt })]);
    sign.position.set(0, H + 0.1, -L * 0.1); body.add(sign);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#22ff66' })); lamp.position.set(0.22, H + 0.2, -L * 0.1); body.add(lamp);
    group.userData.taxiLamp = lamp; group.userData.taxiSign = [sign, lamp];
  }
  // franja decorativa (taxi de Madrid: franja roja diagonal)
  if (taxi) { const stripe = new THREE.Mesh(new THREE.BoxGeometry(W + 0.03, 0.05, 1.1), new THREE.MeshStandardMaterial({ color: '#c2185b' })); stripe.position.set(0, yF + 0.2, 0.3); stripe.rotation.x = 0.15; body.add(stripe); }

  const parts = { body, wheels, headMat, tailMat, indMat, doorPivot, paint, glass, L, W, H, wr, type: typeId };
  if (interior) buildInterior(group, parts, T);
  group.userData.car = parts;
  return group;
}

function buildInterior(group, parts, T) {
  const { L, W, H } = parts;
  const I = new THREE.Group(); group.add(I); parts.interior = I;
  const leather = new THREE.MeshStandardMaterial({ color: '#efe4ea', roughness: 0.7 });
  const dash = new THREE.MeshStandardMaterial({ color: '#2a2530', roughness: 0.6 });
  const trim = new THREE.MeshStandardMaterial({ color: '#d8a7c3', roughness: 0.4, metalness: 0.3 });
  const yS = T.profile === 'suv' ? 0.55 : 0.42;
  const dashZ = L / 2 - (T.profile === 'sport' ? 1.5 : 1.15);
  // salpicadero
  const d = new THREE.Mesh(new THREE.BoxGeometry(W - 0.2, 0.3, 0.55), dash); d.position.set(0, yS + 0.58, dashZ); I.add(d);
  const dtop = new THREE.Mesh(new THREE.BoxGeometry(W - 0.2, 0.04, 0.6), trim); dtop.position.set(0, yS + 0.74, dashZ + 0.02); I.add(dtop);
  // asientos
  for (const sx of [0.42, -0.42]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.5), leather); s.position.set(sx, yS + 0.1, dashZ - 1.0); I.add(s);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.65, 0.12), leather); b.position.set(sx, yS + 0.45, dashZ - 1.28); b.rotation.x = -0.15; I.add(b);
    const hr = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.1), leather); hr.position.set(sx, yS + 0.88, dashZ - 1.34); I.add(hr);
  }
  const rear = new THREE.Mesh(new THREE.BoxGeometry(W - 0.35, 0.14, 0.5), leather); rear.position.set(0, yS + 0.1, dashZ - 1.9); I.add(rear);
  const rearB = new THREE.Mesh(new THREE.BoxGeometry(W - 0.35, 0.6, 0.12), leather); rearB.position.set(0, yS + 0.42, dashZ - 2.17); I.add(rearB);
  parts.rearSeat = new THREE.Vector3(-0.42, yS + 0.05, dashZ - 1.85);
  parts.driverSeat = new THREE.Vector3(0.42, yS + 0.05, dashZ - 0.95);
  // volante (conductor a la izquierda = +x)
  const sw = new THREE.Group(); sw.position.set(0.42, yS + 0.68, dashZ - 0.38); sw.rotation.x = -0.35; I.add(sw);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 10, 32), new THREE.MeshStandardMaterial({ color: '#1b1b1f', roughness: 0.5 })); sw.add(rim);
  for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.03, 0.02), trim); sp.rotation.z = Math.PI / 2 + k * (Math.PI * 2 / 3) + Math.PI / 6; sp.position.set(Math.cos(sp.rotation.z - Math.PI / 2) * 0.0, 0, 0); sp.geometry.translate(0.09, 0, 0); sw.add(sp); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), trim); hub.rotation.x = Math.PI / 2; sw.add(hub);
  parts.steeringWheel = sw;
  // cuadro de instrumentos (canvas)
  const cc = document.createElement('canvas'); cc.width = 512; cc.height = 192;
  const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
  const cluster = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.17), new THREE.MeshBasicMaterial({ map: ct, toneMapped: false }));
  cluster.position.set(0.42, yS + 0.75, dashZ - 0.18); cluster.rotation.x = -0.25; cluster.rotation.y = Math.PI; I.add(cluster);
  cluster.rotation.set(-0.25, 0, 0); cluster.rotateY(0);
  cluster.lookAt(new THREE.Vector3(0.42, yS + 0.95, dashZ - 1.5).add(group.position));
  parts.clusterCanvas = cc; parts.clusterTex = ct; parts.cluster = cluster;
  // pantalla GPS central
  const gc = document.createElement('canvas'); gc.width = 256; gc.height = 192;
  const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.22), new THREE.MeshBasicMaterial({ map: gt, toneMapped: false }));
  screen.position.set(0, yS + 0.86, dashZ - 0.05); I.add(screen);
  parts.gpsCanvas = gc; parts.gpsTex = gt; parts.gpsScreen = screen;
  // espejo retrovisor (marco) — la imagen se renderiza aparte
  const mf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.03), dash); mf.position.set(0, H - 0.12, dashZ + 0.1); I.add(mf);
  // pilares A y techo interior
  const pil = new THREE.MeshStandardMaterial({ color: '#d9cfd6', roughness: 0.8, side: THREE.DoubleSide });
  for (const sx of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.75, 0.07), pil); p.position.set(sx * (W / 2 - 0.1), yS + 1.0, dashZ + 0.2); p.rotation.x = -0.75; I.add(p);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 2.2), pil); door.position.set(sx * (W / 2 - 0.08), yS + 0.45, dashZ - 1.1); I.add(door);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.6), trim); arm.position.set(sx * (W / 2 - 0.12), yS + 0.62, dashZ - 1.0); I.add(arm);
  }
  const liner = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.15, 2.4), pil); liner.rotation.x = Math.PI / 2; liner.position.set(0, H - 0.06, dashZ - 1.2); I.add(liner);
  // palanca y consola
  const cons = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.7), dash); cons.position.set(0, yS + 0.22, dashZ - 0.65); I.add(cons);
  const gear = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), trim); gear.position.set(0, yS + 0.38, dashZ - 0.6); I.add(gear);
  // pedales (visibles al mirar abajo)
  parts.pedals = {};
  for (const [name, x] of [['brake', 0.38], ['gas', 0.52]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(name === 'gas' ? 0.06 : 0.09, 0.14, 0.02), new THREE.MeshStandardMaterial({ color: '#555', metalness: 0.7 })); p.position.set(x, yS + 0.05, dashZ - 0.3); p.rotation.x = -0.5; I.add(p); parts.pedals[name] = p;
  }
  // ambientador de corazón rosa
  const charm = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshStandardMaterial({ color: '#ff6fae' })); charm.position.set(0, H - 0.25, dashZ + 0.1); I.add(charm); parts.charm = charm;
  I.visible = false;
}

// ---- Física del coche ----
export class CarPhysics {
  constructor(typeId) { this.setType(typeId); this.reset(0, 0, 0); }
  setType(typeId) {
    const T = CAR_TYPES[typeId] || CAR_TYPES.compacto; this.T = T;
    this.mass = 1250; this.wheelBase = T.L * 0.62; this.maxSteer = 0.6;
  }
  reset(x, z, heading) {
    this.x = x; this.z = z; this.heading = heading; this.vx = 0; this.vz = 0; this.yawRate = 0;
    this.steer = 0; this.rpm = 900; this.gear = 1; this.speed = 0; this.vF = 0; this.slip = 0; this.wheelRot = 0; this.braking = false; this.reverse = false;
  }
  // inp: {throttle 0..1, brake 0..1, steer -1..1, handbrake bool}; surf: {grip, drag}
  step(dt, inp, surf) {
    const sinH = Math.sin(this.heading), cosH = Math.cos(this.heading);
    const fx = sinH, fz = cosH;          // adelante
    const rx = -cosH, rz = sinH;         // derecha (x hacia -x cuando mira +z)
    let vF = this.vx * fx + this.vz * fz;
    let vL = this.vx * rx + this.vz * rz;
    const T = this.T; const grip = surf.grip * T.grip;
    // dirección: más suave a alta velocidad
    const speedK = 1 / (1 + Math.abs(vF) * 0.06);
    const targetSteer = inp.steer * this.maxSteer * speedK;
    this.steer += (targetSteer - this.steer) * Math.min(1, dt * 6);
    // motor / freno / marcha atrás
    let force = 0; this.braking = false;
    const thr = inp.throttle, brk = inp.brake;
    if (thr > 0) {
      if (vF < -0.5) { force += 9000 * thr; this.braking = true; }
      else force += T.power * thr * Math.max(0.15, 1 - Math.max(0, vF) / T.vmax);
      this.reverse = false;
    }
    if (brk > 0) {
      if (vF > 0.5) { force -= 11000 * brk; this.braking = true; }
      else { force -= 4200 * brk * Math.max(0, 1 + vF / 9); this.reverse = true; }
    }
    // tracción limitada por agarre (nieve)
    const maxTraction = grip * 9.81 * this.mass * 0.85;
    let tractionLoss = 0;
    if (Math.abs(force) > maxTraction) { tractionLoss = (Math.abs(force) - maxTraction) / maxTraction; force = Math.sign(force) * maxTraction; }
    const drag = 0.42 * vF * Math.abs(vF) + 14 * vF * surf.drag;
    let aF = (force - drag) / this.mass;
    if (inp.handbrake) aF -= Math.sign(vF) * 3.5 * grip;
    const newVF = vF + aF * dt;
    if (Math.sign(newVF) !== Math.sign(vF) && Math.abs(vF) > 0.01 && thr === 0 && brk > 0 && vF > 0) vF = 0; else vF = newVF;
    if (thr === 0 && brk === 0 && Math.abs(vF) < 0.15) vF = 0;
    // giro (modelo bicicleta) con derrape
    const targetYaw = vF * Math.tan(this.steer) / this.wheelBase;
    const yawGrip = inp.handbrake ? 0.35 : 1;
    const maxYawAccel = grip * 9.81 / Math.max(2, Math.abs(vF)) * 1.6;
    let dyaw = (targetYaw - this.yawRate) * Math.min(1, dt * 8 * grip * yawGrip);
    if (inp.handbrake) dyaw += targetYaw * dt * 2.5;
    this.yawRate += THREE.MathUtils.clamp(dyaw, -maxYawAccel * dt * 6, maxYawAccel * dt * 6);
    if (Math.abs(vF) < 0.2) this.yawRate *= 0.8;
    // fricción lateral (las ruedas resisten el deslizamiento)
    const latFriction = grip * 9.81 * (inp.handbrake ? 0.35 : 1.15);
    const latChange = -vL * Math.min(1, dt * 10);
    const maxLat = latFriction * dt;
    const appliedLat = THREE.MathUtils.clamp(latChange, -maxLat, maxLat);
    vL += appliedLat;
    this.slip = Math.abs(vL) + tractionLoss * 2;
    this.heading += this.yawRate * dt;
    const s2 = Math.sin(this.heading), c2 = Math.cos(this.heading);
    this.vx = s2 * vF + (-c2) * vL; this.vz = c2 * vF + s2 * vL;
    this.x += this.vx * dt; this.z += this.vz * dt;
    this.vF = vF; this.speed = Math.hypot(this.vx, this.vz);
    // marchas automáticas y rpm
    const kmh = Math.abs(vF) * 3.6;
    const shifts = [0, 20, 40, 65, 95, 130];
    let g = 1; for (let i = 1; i < shifts.length; i++) if (kmh > shifts[i]) g = i + 1;
    this.gear = this.reverse && vF < -0.1 ? -1 : g;
    const lo = shifts[Math.min(g - 1, shifts.length - 1)], hi = shifts[Math.min(g, shifts.length - 1)] || 170;
    const targetRpm = 900 + (kmh - lo) / Math.max(1, hi - lo) * 4800 * (0.6 + thr * 0.4) + tractionLoss * 1500;
    this.rpm += (Math.min(6800, targetRpm) - this.rpm) * Math.min(1, dt * 6);
    this.wheelRot += vF * dt / 0.34;
  }
  hit(nx, nz, restitution = 0.25) {
    const vn = this.vx * nx + this.vz * nz;
    if (vn < 0) { this.vx -= (1 + restitution) * vn * nx; this.vz -= (1 + restitution) * vn * nz; this.vx *= 0.8; this.vz *= 0.8; this.yawRate *= 0.5; }
    return Math.abs(vn);
  }
}

// Sincroniza el modelo con la física
export function syncCar(group, ph, dt, lightsOn, indicator, t) {
  const P = group.userData.car;
  group.position.set(ph.x, 0, ph.z);
  group.rotation.y = ph.heading;
  // balanceo de la carrocería
  const acc = (ph.vF - (ph._lastVF ?? ph.vF)) / Math.max(dt, 1e-3); ph._lastVF = ph.vF;
  P.body.rotation.x += ((-THREE.MathUtils.clamp(acc, -8, 8) * 0.004) - P.body.rotation.x) * 0.1;
  P.body.rotation.z += ((THREE.MathUtils.clamp(ph.yawRate * ph.vF, -20, 20) * 0.0035) - P.body.rotation.z) * 0.1;
  for (const w of P.wheels) { w.spin.rotation.x = ph.wheelRot; if (w.front) w.steerG.rotation.y = ph.steer; }
  P.headMat.emissiveIntensity = lightsOn ? 3.0 : 0.25;
  P.tailMat.emissiveIntensity = ph.braking ? 3.5 : lightsOn ? 1.4 : 0.3;
  const blink = Math.floor(t * 2.6) % 2 === 0;
  P.indMat.L.emissiveIntensity = (indicator === 'L' || indicator === 'H') && blink ? 3 : 0;
  P.indMat.R.emissiveIntensity = (indicator === 'R' || indicator === 'H') && blink ? 3 : 0;
  if (P.steeringWheel) P.steeringWheel.rotation.z = -ph.steer * 2.6;
}

export function drawCluster(P, ph, info) {
  const c = P.clusterCanvas; if (!c) return; const g = c.getContext('2d');
  g.fillStyle = '#120f18'; g.fillRect(0, 0, 512, 192);
  const gauge = (cx, val, max, label, col) => {
    g.strokeStyle = '#3a3346'; g.lineWidth = 10; g.beginPath(); g.arc(cx, 110, 70, Math.PI * 0.8, Math.PI * 2.2); g.stroke();
    g.strokeStyle = col; g.beginPath(); g.arc(cx, 110, 70, Math.PI * 0.8, Math.PI * 0.8 + Math.PI * 1.4 * Math.min(1, val / max)); g.stroke();
    g.fillStyle = '#fff'; g.font = 'bold 36px sans-serif'; g.textAlign = 'center'; g.fillText(Math.round(val), cx, 118);
    g.font = '16px sans-serif'; g.fillStyle = '#c9b8d8'; g.fillText(label, cx, 145);
  };
  gauge(110, Math.abs(ph.vF) * 3.6, 200, 'km/h', '#ff8fc8');
  gauge(400, ph.rpm / 1000, 7, 'rpm x1000', '#b39dff');
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = 'bold 40px sans-serif'; g.fillText(ph.gear === -1 ? 'R' : ph.gear, 256, 80);
  g.font = '18px sans-serif';
  if (info.indicator === 'L' || info.indicator === 'H') { g.fillStyle = Math.floor(info.t * 2.6) % 2 ? '#3f3' : '#141'; g.fillText('◀', 215, 40); }
  if (info.indicator === 'R' || info.indicator === 'H') { g.fillStyle = Math.floor(info.t * 2.6) % 2 ? '#3f3' : '#141'; g.fillText('▶', 297, 40); }
  if (info.lights) { g.fillStyle = '#6cf'; g.fillText('💡', 256, 125); }
  if (!info.belt) { g.fillStyle = Math.floor(info.t * 2) % 2 ? '#f44' : '#822'; g.fillText('⚠ cinturón', 256, 170); }
  else { g.fillStyle = '#9c9'; g.fillText('🌡 ' + info.temp + '°C', 256, 170); }
  P.clusterTex.needsUpdate = true;
}
