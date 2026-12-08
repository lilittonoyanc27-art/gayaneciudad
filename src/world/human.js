// Personajes humanos procedurales (Gayane y NPCs) con animación por articulaciones
import * as THREE from 'three';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });

export const COLORS = {
  coat: { rosa: '#f3a6c8', blanco: '#f4f2f2', lila: '#b9a3e3', plata: '#c9ced8', negro: '#2a2a33', burdeos: '#7b1e3a', azul: '#6c8fd6', crema: '#efe2cc' },
  hair: { 'castaño': '#5a3825', negro: '#1d1716', rubio: '#d9b77a', pelirrojo: '#a5482a', rosa: '#e98bbd', 'plateado': '#cfd3dc' },
  scarf: { blanca: '#fbfbfb', lila: '#c7a7ff', rosa: '#ff8fc0', roja: '#c62828', gris: '#9e9e9e', menta: '#9fe0c9' },
  boots: { blancas: '#f1eeee', negras: '#222', marrones: '#6b4a34', rosas: '#f5b5cf', plateadas: '#c8ccd4' },
  skirt: { vaqueros: '#3c4f78', falda: '#3a2f45', leggings: '#222228', blancos: '#e8e6e6' },
  dress: { 'vestido rosa': '#ff8fc0', 'vestido lila': '#b48cff', 'vestido blanco': '#fbf6fa', 'vestido rojo': '#d81b60', 'vestido dorado': '#e6c46a', 'vestido azul noche': '#3a3f94' },
};

export const OUTFIT_OPTIONS = {
  coat: Object.keys(COLORS.coat), hair: ['larga', 'coleta', 'corta', 'rizada', 'moño'], hairColor: Object.keys(COLORS.hair),
  hat: ['ninguno', 'gorro', 'boina', 'orejeras', 'corona'], scarf: Object.keys(COLORS.scarf), boots: Object.keys(COLORS.boots),
  acc: ['ninguno', 'pendientes', 'gafas', 'bolso'], skirt: [...Object.keys(COLORS.dress), ...Object.keys(COLORS.skirt)],
};

function seg(r1, r2, len, mat, segs = 10) {
  // miembro que cuelga hacia -y desde el pivote
  const g = new THREE.CylinderGeometry(r1, r2, len, segs, 1);
  g.translate(0, -len / 2, 0);
  const m = new THREE.Mesh(g, mat); m.castShadow = true;
  const capB = new THREE.Mesh(new THREE.SphereGeometry(r2, segs, 6), mat); capB.position.y = -len; m.add(capB);
  return m;
}

export class Human {
  constructor({ female = true, skin = '#f2c9ad', outfit = {}, lod = 0, height = 1 } = {}) {
    this.female = female; this.lod = lod;
    const S = lod ? 7 : 14;
    this.group = new THREE.Group();
    this.mats = {
      skin: M(skin, { roughness: 0.55 }), coat: M('#f3a6c8', { roughness: 0.85 }), legs: M('#3c4f78', { roughness: 0.9 }),
      boots: M('#f1eeee', { roughness: 0.5 }), hair: M('#5a3825', { roughness: 0.45, metalness: 0.05 }), scarf: M('#fff', { roughness: 1 }),
      hat: M('#fff', { roughness: 1 }), dark: M('#1b1b22', { roughness: 0.3 }), white: M('#ffffff', { roughness: 0.2 }), lips: M('#d9737f', { roughness: 0.4 }),
      gold: M('#e6c15a', { metalness: 0.9, roughness: 0.2 }),
    };
    const m = this.mats;
    const root = new THREE.Group(); root.scale.setScalar(height); this.group.add(root); this.root = root;
    const hips = new THREE.Group(); hips.position.y = 0.93; root.add(hips); this.hips = hips;
    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.15, S, 8), m.legs); pelvis.scale.set(1.05, 0.7, 0.75); pelvis.castShadow = true; hips.add(pelvis);
    this.pelvis = pelvis;
    const spine = new THREE.Group(); spine.position.y = 0.05; hips.add(spine); this.spine = spine;
    // torso / abrigo
    const pts = female
      ? [[0.0, 0.42], [0.12, 0.42], [0.17, 0.38], [0.16, 0.28], [0.135, 0.18], [0.15, 0.06], [0.19, -0.1], [0.23, -0.3], [0.0, -0.3]]
      : [[0.0, 0.43], [0.14, 0.43], [0.2, 0.38], [0.19, 0.25], [0.17, 0.1], [0.17, -0.05], [0.19, -0.25], [0.0, -0.25]];
    const coatGeo = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), S + 4);
    const coat = new THREE.Mesh(coatGeo, m.coat); coat.scale.z = 0.78; coat.castShadow = true; spine.add(coat); this.coat = coat;
    // botones y cinturón
    if (!lod) {
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), m.gold); b.position.set(0, 0.28 - i * 0.12, 0.135 - (i === 0 ? 0.01 : 0) + (i === 2 ? 0.01 : 0)); spine.add(b); }
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.014, 6, 20), m.dark); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.78; belt.position.y = 0.09; spine.add(belt);
      this.belt = belt;
    }
    // cuello y cabeza
    const neck = new THREE.Group(); neck.position.y = 0.42; spine.add(neck); this.neck = neck;
    const neckM = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 10), m.skin); neckM.position.y = 0.04; neck.add(neckM);
    const head = new THREE.Group(); head.position.y = 0.17; neck.add(head); this.head = head;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.105, S + 6, S), m.skin); skull.scale.set(0.92, 1.12, 1.0); skull.castShadow = true; head.add(skull);
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.08, S, 8), m.skin); jaw.position.set(0, -0.055, 0.025); jaw.scale.set(0.9, 0.8, 0.95); head.add(jaw);
    // cara
    if (!lod) {
      for (const sx of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 8), m.white); eye.scale.set(1.25, 0.85, 0.6); eye.position.set(sx * 0.036, 0.012, 0.092); head.add(eye);
        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 10, 8), M(female ? '#5b3a29' : '#3b4a5a', { roughness: 0.2 })); iris.position.set(sx * 0.036, 0.011, 0.1); iris.scale.z = 0.5; head.add(iris);
        const pup = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), m.dark); pup.position.set(sx * 0.036, 0.011, 0.1045); head.add(pup);
        const hl = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 4, 4), new THREE.MeshBasicMaterial({ color: '#fff' })); hl.position.set(sx * 0.036 + 0.004, 0.016, 0.106); head.add(hl);
        const lid = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0035, 4, 10, Math.PI), m.dark); lid.position.set(sx * 0.036, 0.014, 0.096); lid.scale.set(1.2, 0.7, 1); head.add(lid);
        const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.03, 2, 4), M(female ? '#4a3020' : '#2a2018')); brow.rotation.z = Math.PI / 2 + sx * 0.12; brow.position.set(sx * 0.038, 0.045, 0.094); head.add(brow);
        if (female) { const blush = new THREE.Mesh(new THREE.CircleGeometry(0.018, 12), new THREE.MeshBasicMaterial({ color: '#ff8fa8', transparent: true, opacity: 0.25, depthWrite: false })); blush.position.set(sx * 0.055, -0.025, 0.085); blush.rotation.y = sx * 0.5; head.add(blush); }
      }
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.04, 8), m.skin); nose.position.set(0, -0.012, 0.107); nose.rotation.x = 0.35; head.add(nose);
      const lip = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.026, 2, 6), m.lips); lip.rotation.z = Math.PI / 2; lip.position.set(0, -0.055, 0.094); lip.scale.set(1, 1, 0.6); head.add(lip);
      this.mouth = lip;
      for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), m.skin); ear.scale.set(0.5, 1, 0.8); ear.position.set(sx * 0.097, 0, 0); head.add(ear); }
    } else {
      for (const sx of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), m.dark); eye.position.set(sx * 0.036, 0.01, 0.095); head.add(eye); }
    }
    this.hairGroup = new THREE.Group(); head.add(this.hairGroup);
    this.hatGroup = new THREE.Group(); head.add(this.hatGroup);
    this.accGroup = new THREE.Group(); head.add(this.accGroup);
    // bufanda
    this.scarfGroup = new THREE.Group(); neck.add(this.scarfGroup);
    const sc = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.035, 8, 18), m.scarf); sc.rotation.x = Math.PI / 2; sc.position.y = 0.03; this.scarfGroup.add(sc);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.025), m.scarf); tail.position.set(0.05, -0.1, 0.1); tail.rotation.z = 0.1; this.scarfGroup.add(tail);
    this.scarfTail = tail;
    // brazos
    this.arm = {};
    for (const side of ['L', 'R']) {
      const sx = side === 'L' ? 1 : -1;
      const sh = new THREE.Group(); sh.position.set(sx * 0.175, 0.37, 0); spine.add(sh);
      const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.058, S, 8), m.coat); sh.add(shoulderBall);
      const up = seg(0.052, 0.045, 0.28, m.coat, S); sh.add(up);
      const el = new THREE.Group(); el.position.y = -0.28; up.add(el);
      const fo = seg(0.044, 0.036, 0.25, m.coat, S); el.add(fo);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.012, 6, 12), m.coat); cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.24; fo.add(cuff);
      const wr = new THREE.Group(); wr.position.y = -0.26; fo.add(wr);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), m.skin); hand.scale.set(0.7, 1.3, 0.45); hand.position.y = -0.04; wr.add(hand);
      sh.rotation.z = sx * 0.08;
      this.arm[side] = { sh, up, el, fo, wr, hand };
    }
    // piernas
    this.leg = {};
    for (const side of ['L', 'R']) {
      const sx = side === 'L' ? 1 : -1;
      const hp = new THREE.Group(); hp.position.set(sx * 0.085, -0.03, 0); hips.add(hp);
      const th = seg(0.075, 0.055, 0.44, m.legs, S); hp.add(th);
      const kn = new THREE.Group(); kn.position.y = -0.44; th.add(kn);
      const sh = seg(0.055, 0.042, 0.42, m.legs, S); kn.add(sh);
      const boot = seg(0.062, 0.052, 0.26, m.boots, S); boot.position.y = -0.16; sh.add(boot);
      const an = new THREE.Group(); an.position.y = -0.42; sh.add(an);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.07, 0.22), m.boots); foot.position.set(0, -0.035, 0.05); foot.castShadow = true; an.add(foot);
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 6), m.boots); toe.scale.set(1, 0.8, 1); toe.position.set(0, -0.04, 0.155); an.add(toe);
      this.leg[side] = { hp, th, kn, sh, an, boot };
    }
    // bolso
    this.bag = new THREE.Group();
    const bagM = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.07), M('#8e2b55', { roughness: 0.4 })); bagM.position.set(0, -0.12, 0); this.bag.add(bagM);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.008, 4, 12, Math.PI), m.gold); strap.position.y = -0.045; this.bag.add(strap);
    this.arm.L.wr.add(this.bag); this.bag.visible = false;
    // objeto en la mano derecha (cámara, bola de nieve, taza...)
    this.handItem = new THREE.Group(); this.arm.R.wr.add(this.handItem); this.handItem.position.y = -0.07;

    this.anim = { t: 0, mode: 'idle', speed: 0, blend: {} };
    this.setOutfit(Object.assign({ coat: 'rosa', hair: 'larga', hairColor: 'castaño', hat: 'gorro', scarf: 'blanca', boots: 'blancas', acc: 'pendientes', skirt: female ? 'vestido rosa' : 'vaqueros' }, outfit));
  }

  setOutfit(o) {
    this.outfit = { ...(this.outfit || {}), ...o };
    const f = this.outfit, m = this.mats;
    const dressCol = COLORS.dress[f.skirt];
    m.coat.color.set(dressCol || COLORS.coat[f.coat] || f.coat || '#f3a6c8');
    this.buildDress(dressCol);
    m.hair.color.set(COLORS.hair[f.hairColor] || f.hairColor || '#5a3825');
    m.scarf.color.set(COLORS.scarf[f.scarf] || f.scarf || '#fff');
    m.boots.color.set(COLORS.boots[f.boots] || f.boots || '#eee');
    m.legs.color.set(dressCol ? '#e9c3b0' : (COLORS.skirt[f.skirt] || f.skirt || '#3c4f78'));
    this.scarfGroup.visible = f.scarf !== 'ninguna';
    this.buildHair(f.hair); this.buildHat(f.hat); this.buildAcc(f.acc);
    // falda: ensanchar pelvis
    this.pelvis.scale.set(f.skirt === 'falda' ? 1.5 : 1.05, f.skirt === 'falda' ? 1.1 : 0.7, f.skirt === 'falda' ? 1.2 : 0.75);
  }

  // Vestido largo con vuelo, cinta en la cintura, volante y brillos
  buildDress(color) {
    if (!this.dressGroup) { this.dressGroup = new THREE.Group(); this.hips.add(this.dressGroup); }
    const g = this.dressGroup; g.clear();
    if (this.belt) this.belt.material = color ? this.mats.gold : this.mats.dark;
    if (!color) { this.coat.scale.set(1, 1, 0.78); return; }
    const S = this.lod ? 10 : 28;
    const dm = this.dressMat || (this.dressMat = M(color, { roughness: 0.45, metalness: 0.08 }));
    dm.color.set(color); if (!this.lod) { dm.sheen = 1; }
    // falda acampanada con pliegues
    const prof = [[0.16, 0.0], [0.19, -0.08], [0.25, -0.2], [0.32, -0.34], [0.38, -0.46], [0.41, -0.53], [0.4, -0.555]].map(([r, y]) => new THREE.Vector2(r, y));
    const geo = new THREE.LatheGeometry(prof, S * 2); const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i); const a = Math.atan2(z, x); const k = 1 + Math.sin(a * 14) * 0.035 * Math.min(1, -y / 0.3); pos.setX(i, x * k); pos.setZ(i, z * k); }
    geo.computeVertexNormals();
    const skirt = new THREE.Mesh(geo, dm); skirt.scale.z = 0.85; skirt.position.y = -0.02; skirt.castShadow = true; g.add(skirt);
    const inner = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.7), side: THREE.BackSide, roughness: 0.8 })); inner.scale.copy(skirt.scale); inner.position.copy(skirt.position); g.add(inner);
    // volante blanco en el bajo
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.405, 0.022, 6, S * 2), M('#ffffff', { roughness: 0.7 })); hem.rotation.x = Math.PI / 2; hem.scale.y = 0.85; hem.position.y = -0.565; g.add(hem);
    // cinta en la cintura con lazo
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.02, 6, 24), M('#ffffff', { roughness: 0.5 })); sash.rotation.x = Math.PI / 2; sash.scale.y = 0.8; sash.position.y = 0.02; g.add(sash);
    if (!this.lod) {
      for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), M('#ffffff', { roughness: 0.5 })); l.scale.set(1.3, 0.8, 0.5); l.position.set(sx * 0.045, 0.02, -0.135); l.rotation.z = sx * 0.4; g.add(l); }
      // brillos (pequeñas lentejuelas)
      const sp = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.008), new THREE.MeshStandardMaterial({ color: '#fff7e0', emissive: '#ffe9b0', emissiveIntensity: 0.6, metalness: 1, roughness: 0.2 }), 70);
      const mtx = new THREE.Matrix4();
      for (let i = 0; i < 70; i++) { const t = Math.random(), a = Math.random() * Math.PI * 2; const y = -0.02 - t * 0.5, r = (0.17 + t * 0.235) * 1.01; mtx.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r * 0.85); sp.setMatrixAt(i, mtx); }
      g.add(sp);
    }
    // corpiño más ajustado
    this.coat.scale.set(0.95, 1, 0.74);
  }

  buildHair(style) {
    const g = this.hairGroup; g.clear(); const m = this.mats.hair; const S = this.lod ? 8 : 18;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.113, S, S, 0, Math.PI * 2, 0, Math.PI * 0.55), m); cap.scale.set(0.97, 1.15, 1.06); cap.position.set(0, 0.008, -0.006); cap.rotation.x = -0.25; g.add(cap);
    if (!this.female) { cap.scale.y = 1.05; return; }
    const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.11, S, 8, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.18, Math.PI * 0.2), m); fringe.position.set(0, 0.03, 0.012); fringe.rotation.x = -0.12; fringe.scale.set(1, 1.05, 1.0); g.add(fringe);
    const side = (h, back) => { for (const sx of [-1, 1]) { const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, h, 4, 8), m); s.position.set(sx * 0.085, -h / 2 + 0.02, back); s.scale.z = 0.8; g.add(s); } };
    if (style === 'larga') {
      const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.32, 6, 12), m); back.scale.set(1.1, 1, 0.45); back.position.set(0, -0.17, -0.07); g.add(back);
      side(0.24, -0.01); this.longHair = back;
    } else if (style === 'coleta') {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.008, 6, 10), M('#e91e63')); tie.position.set(0, 0.05, -0.11); g.add(tie);
      const pony = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.26, 4, 8), m); pony.position.set(0, -0.08, -0.13); pony.rotation.x = 0.25; g.add(pony); this.longHair = pony;
    } else if (style === 'corta') {
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.125, S, 10, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.45), m); bob.position.y = -0.01; bob.scale.set(1, 1.1, 1.05); bob.rotation.x = -0.25; g.add(bob);
      side(0.08, -0.01);
    } else if (style === 'rizada') {
      for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, y = Math.random() * 0.3 - 0.22; const r = 0.11 + (y < -0.02 ? 0.02 : 0);
        if (Math.cos(a) > 0.55 && y > -0.08) continue;
        const c = new THREE.Mesh(new THREE.SphereGeometry(0.04, 7, 5), m); c.position.set(Math.sin(a) * r, y + 0.08, Math.cos(a) * r - 0.02); g.add(c); }
    } else if (style === 'moño') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), m); bun.position.set(0, 0.12, -0.06); g.add(bun);
    }
  }

  buildHat(type) {
    const g = this.hatGroup; g.clear(); const m = this.mats.hat;
    m.color.set(this.outfit.scarf && COLORS.scarf[this.outfit.scarf] ? COLORS.scarf[this.outfit.scarf] : '#fff');
    if (type === 'gorro') {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.122, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), m); b.scale.set(1, 1.15, 1.05); b.position.y = 0.025; g.add(b);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 8, 22), m); rim.rotation.x = Math.PI / 2; rim.position.y = 0.03; rim.scale.y = 1.06; g.add(rim);
      const pom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 1), m); pom.position.y = 0.17; g.add(pom);
    } else if (type === 'boina') {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.04, 20), M('#7b1e3a')); b.position.set(0.02, 0.1, -0.01); b.rotation.z = -0.2; g.add(b);
    } else if (type === 'orejeras') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.01, 6, 20, Math.PI), M('#ddd', { metalness: 0.5 })); band.position.y = 0.01; band.rotation.y = Math.PI / 2; band.rotation.x = 0; g.add(band);
      for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), m); e.position.set(sx * 0.11, -0.005, 0); e.scale.x = 0.7; g.add(e); }
    } else if (type === 'corona') {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.075, 0.05, 10, 1, true), this.mats.gold); c.position.y = 0.13; g.add(c);
      for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.05, 4), this.mats.gold); const a = i / 6 * Math.PI * 2; t.position.set(Math.cos(a) * 0.078, 0.17, Math.sin(a) * 0.078); g.add(t); }
    }
  }

  buildAcc(type) {
    const g = this.accGroup; g.clear();
    this.bag.visible = type === 'bolso';
    if (type === 'pendientes') { for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), this.mats.gold); e.position.set(sx * 0.1, -0.03, 0.005); g.add(e); } }
    if (type === 'gafas') {
      const fm = M('#2a2a2a', { metalness: 0.6 });
      for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.003, 6, 16), fm); r.position.set(sx * 0.036, 0.012, 0.108); g.add(r); }
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.004, 0.004), fm); br.position.set(0, 0.016, 0.11); g.add(br);
    }
  }

  setItem(kind) {
    this.handItem.clear(); this.itemKind = kind;
    if (!kind) return;
    if (kind === 'snowball') { this.handItem.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), M('#fff', { roughness: 1 }))); }
    if (kind === 'camera') { const c = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.05), M('#222')); c.position.z = 0.05; this.handItem.add(c); }
    if (kind === 'phone') { const c = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.01), M('#111', { metalness: 0.5 })); c.position.z = 0.03; this.handItem.add(c); }
    if (kind === 'cup') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.09, 12), M('#fff')); c.position.z = 0.04; this.handItem.add(c); }
    if (kind === 'bag') { const c = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.25, 0.1), M('#c2185b')); c.position.y = -0.13; this.handItem.add(c); }
    if (kind === 'gift') { const c = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), M('#e53935')); c.position.y = -0.1; this.handItem.add(c); }
  }

  // anim: {mode, speed, t, move, phase}
  update(dt, a = {}) {
    const A = this.anim; A.t += dt;
    const mode = a.mode || 'idle';
    const t = A.t;
    const L = this.leg.L, R = this.leg.R, aL = this.arm.L, aR = this.arm.R;
    const tgt = {}; // nombre → [x,y,z]
    const set = (k, x = 0, y = 0, z = 0) => { tgt[k] = [x, y, z]; };
    let hipsY = 0.93, hipsRotY = 0, hipsRotZ = 0, spineX = 0, spineY = 0, spineZ = 0, headX = 0, headY = 0;
    if (mode === 'walk' || mode === 'run') {
      const run = mode === 'run';
      const f = (a.speed || 1.4) * (run ? 1.25 : 2.6);
      A.cyc = (A.cyc || 0) + dt * f; const c = A.cyc;
      const amp = run ? 0.85 : 0.5;
      set('thL', -Math.sin(c) * amp); set('thR', Math.sin(c) * amp);
      set('knL', Math.max(0, Math.sin(c + 1.6)) * (run ? 1.5 : 0.75)); set('knR', Math.max(0, Math.sin(c + 1.6 + Math.PI)) * (run ? 1.5 : 0.75));
      set('anL', Math.sin(c) * 0.2); set('anR', -Math.sin(c) * 0.2);
      set('upL', Math.sin(c) * (run ? 0.8 : 0.4), 0, 0.12); set('upR', -Math.sin(c) * (run ? 0.8 : 0.4), 0, -0.12);
      set('elL', -0.25 - (run ? 1.0 : 0.2)); set('elR', -0.25 - (run ? 1.0 : 0.2));
      hipsY = 0.93 - Math.abs(Math.sin(c)) * (run ? 0.05 : 0.025) + (run ? -0.03 : 0);
      hipsRotY = Math.sin(c) * 0.12; spineY = -Math.sin(c) * 0.15; spineX = run ? 0.18 : 0.04;
      if (this.longHair) this.longHair.rotation.x = 0.15 + Math.abs(Math.sin(c)) * 0.1;
      A.stepPhase = Math.sin(c);
    } else if (mode === 'sit') {
      hipsY = 0.48;
      set('thL', -1.45, 0, 0.05); set('thR', -1.45, 0, -0.05); set('knL', 1.35); set('knR', 1.35);
      set('upL', -0.55, 0, 0.1); set('upR', -0.55, 0, -0.1); set('elL', -0.7); set('elR', -0.7);
      if (a.steer !== undefined) { set('upL', -0.75 - a.steer * 0.2, 0, 0.25); set('upR', -0.75 + a.steer * 0.2, 0, -0.25); set('elL', -0.6); set('elR', -0.6); }
    } else if (mode === 'skate') {
      const c = (A.cyc = (A.cyc || 0) + dt * (1.5 + (a.speed || 0) * 0.5));
      const push = Math.sin(c);
      hipsY = 0.85; spineX = 0.35; hipsRotY = push * 0.15;
      set('thL', -0.4 + Math.max(0, push) * 0.2, 0, 0.05 + Math.max(0, -push) * 0.5); set('thR', -0.4 + Math.max(0, -push) * 0.2, 0, -0.05 - Math.max(0, push) * 0.5);
      set('knL', 0.6); set('knR', 0.6);
      set('upL', 0.3 - push * 0.6, 0, 0.35); set('upR', 0.3 + push * 0.6, 0, -0.35); set('elL', -0.3); set('elR', -0.3);
    } else if (mode === 'push') { // empujar bola de nieve
      const c = (A.cyc = (A.cyc || 0) + dt * (a.speed || 1) * 2.4);
      spineX = 0.45; hipsY = 0.88;
      set('thL', -Math.sin(c) * 0.5 - 0.2); set('thR', Math.sin(c) * 0.5 - 0.2); set('knL', Math.max(0, Math.sin(c + 1.6)) * 0.8 + 0.2); set('knR', Math.max(0, Math.sin(c + 1.6 + Math.PI)) * 0.8 + 0.2);
      set('upL', -1.4, 0, 0.2); set('upR', -1.4, 0, -0.2); set('elL', -0.2); set('elR', -0.2);
    } else if (mode === 'throw') {
      const p = Math.min(1, (a.phase || 0));
      const wind = p < 0.4 ? p / 0.4 : 1 - (p - 0.4) / 0.6;
      set('upR', 0.5 - (1 - wind) * 2.4 + wind * 2.2 - 2.0, 0, -0.3); set('elR', -0.6 - wind * 0.9);
      set('upL', -0.8, 0, 0.3); spineY = wind * 0.5 - (1 - wind) * 0.3;
      set('thL', -0.3); set('thR', 0.2);
    } else if (mode === 'wave') {
      set('upR', 0, 0, -2.6); set('elR', -0.2 + Math.sin(t * 8) * 0.3); set('upL', 0, 0, 0.1); headY = 0.1;
    } else if (mode === 'photo') {
      set('upR', -1.3, 0, -0.1); set('elR', -1.4); set('upL', -1.3, 0, 0.1); set('elL', -1.4); headX = 0.05;
    } else if (mode === 'stir') {
      set('upR', -0.6 + Math.sin(t * 6) * 0.15, 0, -0.1 + Math.cos(t * 6) * 0.15); set('elR', -1.1); set('upL', -0.5, 0, 0.1); set('elL', -1.2); headX = 0.35; spineX = 0.1;
    } else if (mode === 'talk') {
      set('upR', -0.3 + Math.sin(t * 2.2) * 0.15, 0, -0.15); set('elR', -0.9 + Math.sin(t * 3) * 0.2); set('upL', 0.05, 0, 0.1); headY = Math.sin(t * 0.9) * 0.15; headX = Math.sin(t * 1.7) * 0.05;
      if (this.mouth) this.mouth.scale.y = 1 + Math.abs(Math.sin(t * 12)) * 1.6;
    } else if (mode === 'clap') {
      const c = Math.abs(Math.sin(t * 6)); set('upL', -1.2, 0.4, 0.2); set('upR', -1.2, -0.4, -0.2); set('elL', -0.6 - c * 0.3, 0); set('elR', -0.6 - c * 0.3); hipsY = 0.93 + c * 0.02;
    } else if (mode === 'dance') {
      this.dancePose(a.move || 'basico', a.phase || 0, set, (k, v) => { if (k === 'hipsY') hipsY = v; if (k === 'hipsRotY') hipsRotY = v; if (k === 'hipsRotZ') hipsRotZ = v; if (k === 'spineX') spineX = v; if (k === 'spineZ') spineZ = v; if (k === 'headY') headY = v; if (k === 'headX') headX = v; if (k === 'spineY') spineY = v; });
    } else { // idle: respiración suave
      const br = Math.sin(t * 1.6);
      spineX = br * 0.015; set('upL', 0.02, 0, 0.08 + br * 0.01); set('upR', 0.02, 0, -0.08 - br * 0.01); set('elL', -0.12); set('elR', -0.12);
      headY = Math.sin(t * 0.37) * 0.18; headX = Math.sin(t * 0.53) * 0.05;
      set('thL', 0, 0, 0.03); set('thR', 0, 0, -0.03);
      if (this.longHair) this.longHair.rotation.x = 0.1;
    }
    if (mode !== 'talk' && this.mouth) this.mouth.scale.y = 1;
    // aplicar con suavizado
    const k = 1 - Math.pow(0.0005, dt);
    const map = { thL: L.th, thR: R.th, knL: L.kn, knR: R.kn, anL: L.an, anR: R.an, upL: aL.up, upR: aR.up, elL: aL.el, elR: aR.el };
    for (const [name, obj] of Object.entries(map)) {
      const v = tgt[name] || [0, 0, 0];
      obj.rotation.x += (v[0] - obj.rotation.x) * k; obj.rotation.y += (v[1] - obj.rotation.y) * k; obj.rotation.z += (v[2] - obj.rotation.z) * k;
    }
    this.hips.position.y += (hipsY - this.hips.position.y) * k;
    this.hips.rotation.y += (hipsRotY - this.hips.rotation.y) * k;
    this.hips.rotation.z += (hipsRotZ - this.hips.rotation.z) * k;
    this.spine.rotation.x += (spineX - this.spine.rotation.x) * k;
    this.spine.rotation.y += (spineY - this.spine.rotation.y) * k;
    this.spine.rotation.z += (spineZ - this.spine.rotation.z) * k;
    this.head.rotation.x += (headX - this.head.rotation.x) * k;
    this.head.rotation.y += (headY - this.head.rotation.y) * k;
    if (this.scarfTail) this.scarfTail.rotation.x = -this.spine.rotation.x * 0.8 + (mode === 'run' ? -0.4 : 0);
  }

  // Poses de baile. p: fase 0..1 dentro del tiempo
  dancePose(move, p, set, v) {
    const s = Math.sin(p * Math.PI * 2), c = Math.cos(p * Math.PI * 2), b = Math.abs(s);
    switch (move) {
      case 'brazos': // Levanta los brazos
        set('upL', 0, 0, 2.7 + s * 0.15); set('upR', 0, 0, -2.7 - s * 0.15); set('elL', -0.2); set('elR', -0.2); v('hipsY', 0.93 + b * 0.04); v('headX', -0.2); break;
      case 'atras': // Paso hacia atrás
        set('thR', 0.5 * b); set('knR', 0.3 * b); set('thL', -0.1); set('upL', -0.4, 0, 0.4); set('upR', -0.4, 0, -0.4); set('elL', -1); set('elR', -1); v('spineX', -0.1); break;
      case 'adelante':
        set('thL', -0.6 * b); set('knL', 0.3 * b); set('upL', -0.8, 0, 0.3); set('upR', 0.3, 0, -0.3); v('spineX', 0.1); break;
      case 'girar': // Gira lentamente
        v('hipsRotY', p * Math.PI * 2); set('upL', 0, 0, 1.4); set('upR', 0, 0, -1.4); set('elL', -0.3); set('elR', -0.3); set('thR', -0.2); set('knR', 0.6); break;
      case 'piernaDer': // Mueve la pierna derecha
        set('thR', -0.9 * b, 0, -0.3 * b); set('knR', 0.2); set('upL', 0, 0, 1.2); set('upR', 0, 0, -1.2); v('hipsRotZ', 0.08 * b); break;
      case 'piernaIzq':
        set('thL', -0.9 * b, 0, 0.3 * b); set('knL', 0.2); set('upL', 0, 0, 1.2); set('upR', 0, 0, -1.2); v('hipsRotZ', -0.08 * b); break;
      case 'derecha': // paso a la derecha
        set('thR', 0, 0, -0.35 * b); set('thL', 0, 0, 0.1); set('upR', 0, 0, -1.5 * b); set('upL', -0.3, 0, 0.3); v('hipsRotZ', -0.1 * b); v('headY', -0.4); break;
      case 'izquierda':
        set('thL', 0, 0, 0.35 * b); set('thR', 0, 0, -0.1); set('upL', 0, 0, 1.5 * b); set('upR', -0.3, 0, -0.3); v('hipsRotZ', 0.1 * b); v('headY', 0.4); break;
      case 'palmas': // flamenco: palmas por encima de la cabeza
        set('upL', -2.6, 0.3, 0.4); set('upR', -2.6, -0.3, -0.4); set('elL', -0.6 - b * 0.5); set('elR', -0.6 - b * 0.5); v('spineX', -0.15); v('headX', -0.15); set('thR', -0.2 * b); set('knR', 0.4 * b); break;
      case 'zapateado': // flamenco: taconeo
        set('thL', -0.4 * Math.max(0, s), 0, 0); set('knL', 0.8 * Math.max(0, s)); set('thR', -0.4 * Math.max(0, -s)); set('knR', 0.8 * Math.max(0, -s));
        set('upL', 0, 0.5, 1.9); set('upR', -0.3, 0, -0.5); set('elR', -1.6); set('elL', -0.8); v('spineX', -0.12); v('hipsY', 0.9); break;
      case 'cadera': // bachata/salsa: movimiento de cadera
        v('hipsRotZ', s * 0.12); v('hipsY', 0.91); set('thL', -0.1, 0, 0.05 + Math.max(0, s) * 0.1); set('thR', -0.1, 0, -0.05 - Math.max(0, -s) * 0.1); set('knL', 0.2 + Math.max(0, s) * 0.3); set('knR', 0.2 + Math.max(0, -s) * 0.3);
        set('upL', -0.4, 0, 0.6); set('upR', -0.4, 0, -0.6); set('elL', -1.4); set('elR', -1.4); v('spineZ', -s * 0.06); break;
      case 'salto': // salta
        v('hipsY', 0.93 + b * 0.35); set('thL', -0.4 * b); set('thR', -0.4 * b); set('knL', 0.8 * b); set('knR', 0.8 * b); set('upL', 0, 0, 2.4 * b); set('upR', 0, 0, -2.4 * b); break;
      case 'robot': // hip-hop
        set('upL', -1.57 * (s > 0 ? 1 : 0), 0, 0.2); set('upR', -1.57 * (s < 0 ? 1 : 0), 0, -0.2); set('elL', -1.57 * (s > 0 ? 1 : 0.3)); set('elR', -1.57 * (s < 0 ? 1 : 0.3)); v('headY', s > 0 ? 0.5 : -0.5); v('hipsY', 0.88); set('knL', 0.3); set('knR', 0.3); set('thL', -0.15); set('thR', -0.15); break;
      case 'ola': // baile moderno: ola con los brazos
        set('upL', 0, 0, 1.5 + Math.sin(p * 12.56) * 0.3); set('elL', Math.sin(p * 12.56 + 1) * 0.6); set('upR', 0, 0, -1.5 + Math.sin(p * 12.56 + 2) * 0.3); set('elR', Math.sin(p * 12.56 + 3) * 0.6); v('spineZ', s * 0.1); v('hipsY', 0.91); break;
      default: // básico: balanceo con el ritmo
        v('hipsY', 0.91 + b * 0.03); v('hipsRotZ', s * 0.05); set('upL', -0.3, 0, 0.3 + b * 0.1); set('upR', -0.3, 0, -0.3 - b * 0.1); set('elL', -1); set('elR', -1); set('knL', b * 0.25); set('knR', (1 - b) * 0.25); v('headY', s * 0.15);
    }
  }
}

// NPC aleatorio
const NPC_COATS = ['#3b4a6b', '#7b1e3a', '#2f4f4f', '#8d6e63', '#455a64', '#6a1b9a', '#c62828', '#1565c0', '#f9a825', '#ad1457', '#37474f', '#efebe9', '#5d4037'];
const SKINS = ['#f2c9ad', '#e8b896', '#d29c78', '#a8775a', '#f6d7c3', '#7a5038'];
export function randomNPC(seed = Math.random(), opts = {}) {
  const r = (n) => { seed = (seed * 9301 + 49297) % 233280; return Math.floor(seed / 233280 * n); };
  seed = Math.floor(seed * 233280);
  const female = opts.female !== undefined ? opts.female : r(2) === 0;
  const h = new Human({
    female, lod: opts.lod ?? 1, skin: SKINS[r(SKINS.length)], height: female ? 0.97 + r(6) * 0.01 : 1.03 + r(8) * 0.01,
    outfit: {
      coat: NPC_COATS[r(NPC_COATS.length)], hair: female ? ['larga', 'coleta', 'corta', 'moño', 'rizada'][r(5)] : 'corta',
      hairColor: ['castaño', 'negro', 'rubio', 'pelirrojo', 'castaño', 'negro', 'plateado'][r(7)], hat: ['ninguno', 'gorro', 'ninguno', 'boina'][r(4)],
      scarf: ['blanca', 'roja', 'gris', 'lila', 'ninguna', 'menta'][r(6)], boots: ['negras', 'marrones', 'negras', 'blancas'][r(4)],
      acc: 'ninguno', skirt: ['vaqueros', 'leggings', 'falda', 'vaqueros'][female ? r(4) : 0], ...(opts.outfit || {}),
    },
  });
  return h;
}
