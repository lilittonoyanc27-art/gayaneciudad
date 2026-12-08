// Trazado de la ciudad: calles, manzanas, ubicaciones, navegación y colisiones
export const LINES = [-400, -300, -200, -100, 0, 100, 200, 300, 400];
export const HALF = 400;
export const GRANVIA_Z = -100;
export function roadW(axis, c) { return axis === 'z' && c === GRANVIA_Z ? 22 : 16; }

// Extensión al circuito
export const CIRCUIT = { cx: 0, cz: 650, entryZ: 470 };

export function blockBounds(cx, cz) {
  const x0 = cx - 50, x1 = cx + 50, z0 = cz - 50, z1 = cz + 50;
  return {
    xmin: x0 + roadW('x', x0) / 2, xmax: x1 - roadW('x', x1) / 2,
    zmin: z0 + roadW('z', z0) / 2, zmax: z1 - roadW('z', z1) / 2,
  };
}

export const BLOCKS = [];
for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) BLOCKS.push({ cx: -350 + i * 100, cz: -350 + j * 100 });

// Puertas en un lado de una manzana
function door(cx, cz, side) {
  const b = blockBounds(cx, cz);
  const p = { n: [cx, b.zmin + 2.5], s: [cx, b.zmax - 2.5], w: [b.xmin + 2.5, cz], e: [b.xmax - 2.5, cz] }[side];
  const stop = { n: [cx + 6, b.zmin - 3.6], s: [cx - 6, b.zmax + 3.6], w: [b.xmin - 3.6, cz - 6], e: [b.xmax + 3.6, cz + 6] }[side];
  const face = { n: [cx, b.zmin + 5], s: [cx, b.zmax - 5], w: [b.xmin + 5, cz], e: [b.xmax - 5, cz] }[side];
  const rot = { n: Math.PI, s: 0, w: -Math.PI / 2, e: Math.PI / 2 }[side];
  return { x: p[0], z: p[1], stopX: stop[0], stopZ: stop[1], faceX: face[0], faceZ: face[1], rot, side, block: [cx, cz] };
}

// Ubicaciones del juego
export const LOCS = {
  casa: { es: 'Casa de Gayane', hy: 'Գայանեի տունը', icon: '🏠', ...door(-150, 250, 'e'), interior: 'casa', shop: true, color: '#f48fb1' },
  chocolateria: { es: 'Chocolatería de Invierno', hy: 'Ձմեռային շոկոլադատուն', icon: '☕', ...door(50, 50, 'n'), interior: 'cafe', shop: true, color: '#a1887f' },
  restaurante: { es: 'Restaurante Casa Lucía', hy: 'Լուսիայի տուն ռեստորան', icon: '🍽️', ...door(-50, 250, 'n'), interior: 'restaurante', shop: true, color: '#ef9a9a' },
  super: { es: 'Supermercado', hy: 'Սուպերմարկետ', icon: '🛒', ...door(50, 150, 'n'), interior: 'super', shop: true, color: '#81c784' },
  boutique: { es: 'Boutique Lila', hy: 'Լիլա բուտիկ', icon: '👗', ...door(150, -50, 's'), interior: 'boutique', shop: true, color: '#ce93d8' },
  peluqueria: { es: 'Salón de belleza', hy: 'Գեղեցկության սրահ', icon: '💇‍♀️', ...door(150, 50, 'n'), interior: 'salon', shop: true, color: '#f8bbd0' },
  estudio: { es: 'Estudio de Baile', hy: 'Պարի ստուդիա', icon: '💃', ...door(-50, -150, 's'), interior: 'estudio', shop: true, color: '#b39ddb' },
  cine: { es: 'Cine Capitol', hy: 'Կապիտոլ կինոթատրոն', icon: '🎬', ...door(50, -150, 's'), interior: 'cine', shop: true, color: '#ffcc80' },
  academia: { es: 'Academia de Español', hy: 'Իսպաներենի ակադեմիա', icon: '🎓', ...door(-150, -50, 'n'), interior: 'academia', shop: true, color: '#90caf9' },
  mascotas: { es: 'Clínica de mascotas', hy: 'Կենդանիների կլինիկա', icon: '🐾', ...door(-250, 150, 'e'), interior: 'mascotas', shop: true, color: '#a5d6a7' },
  centro: { es: 'Centro Comercial Luna', hy: 'Լուսին առևտրի կենտրոն', icon: '🛍️', ...door(150, -250, 's'), interior: 'centro', color: '#80deea' },
  correos: { es: 'Correos', hy: 'Փոստատուն', icon: '📦', ...door(-50, 50, 's'), interior: 'correos', color: '#fff176' },
  sol: { es: 'Puerta del Sol', hy: 'Պուերտա դել Սոլ', icon: '☀️', ...door(-50, 50, 'n'), color: '#ffd54f' },
  plazaMayor: { es: 'Plaza Mayor', hy: 'Մայոր հրապարակ', icon: '🏛️', ...door(-150, 150, 'n'), color: '#ff8a65' },
  mercado: { es: 'Mercado navideño', hy: 'Սուրբ Ծննդյան տոնավաճառ', icon: '🎄', ...door(-150, 150, 'e'), color: '#e57373' },
  palacio: { es: 'Palacio Real', hy: 'Թագավորական պալատ', icon: '👑', ...door(-350, 50, 'e'), color: '#fff59d' },
  plazaEspana: { es: 'Plaza de España', hy: 'Իսպանիայի հրապարակ', icon: '⛲', ...door(-250, -150, 's'), color: '#80cbc4' },
  granVia: { es: 'Gran Vía', hy: 'Գրան Վիա', icon: '✨', ...door(150, -150, 's'), color: '#f06292' },
  retiro: { es: 'Parque del Retiro', hy: 'Ռետիրո այգի', icon: '🌲', ...door(250, 50, 'w'), color: '#66bb6a' },
  lago: { es: 'Lago del Retiro', hy: 'Ռետիրոյի լիճը', icon: '🦢', ...door(350, 50, 'n'), color: '#4fc3f7' },
  nieve: { es: 'Campo de nieve', hy: 'Ձնե դաշտ', icon: '⛄', ...door(250, 150, 'w'), color: '#e1f5fe' },
  bolas: { es: 'Zona de juegos de nieve', hy: 'Ձնագնդի խաղերի գոտի', icon: '❄️', ...door(350, 150, 's'), color: '#b3e5fc' },
  pista: { es: 'Pista de hielo', hy: 'Սահադաշտ', icon: '⛸️', ...door(250, -50, 'w'), color: '#81d4fa' },
  atocha: { es: 'Estación de Atocha', hy: 'Ատոչա կայարան', icon: '🚆', ...door(150, 350, 'n'), interior: 'estacion', color: '#bcaaa4' },
  circuito: { es: 'Circuito de Invierno', hy: 'Ձմեռային մրցուղի', icon: '🏁', x: 12, z: 490, stopX: 4, stopZ: 485, faceX: 0, faceZ: 500, rot: 0, side: 'n', color: '#e0e0e0' },
};
for (const [k, v] of Object.entries(LOCS)) v.id = k;
// Posiciones especiales (centros de plazas, parques)
LOCS.sol.center = [-50, 50];
LOCS.plazaMayor.center = [-150, 150];
LOCS.mercado.center = [-150, 150];
LOCS.retiro.center = [250, 50];
LOCS.nieve.center = [250, 150];
LOCS.bolas.center = [350, 150];
LOCS.lago.center = [350, 50];
LOCS.pista.center = [250, -50];
LOCS.plazaEspana.center = [-250, -150];
LOCS.palacio.center = [-350, 50];

// Paradas de autobús
export const BUS_STOPS = [
  { id: 'p1', es: 'Parada Gran Vía', hy: 'Գրան Վիա կանգառ', ...door(-150, -150, 's') },
  { id: 'p2', es: 'Parada Sol', hy: 'Սոլ կանգառ', ...door(50, 50, 'w') },
  { id: 'p3', es: 'Parada Retiro', hy: 'Ռետիրո կանգառ', ...door(250, -50, 's') },
  { id: 'p4', es: 'Parada Atocha', hy: 'Ատոչա կանգառ', ...door(50, 350, 'n') },
  { id: 'p5', es: 'Parada Plaza de España', hy: 'Իսպանիայի հրապարակի կանգառ', ...door(-250, -50, 'n') },
  { id: 'p6', es: 'Parada Casa', hy: 'Տան կանգառ', ...door(-150, 350, 'n') },
];

// Manzanas especiales (no genéricas)
export const SPECIAL_BLOCKS = {
  '-350,50': 'palacio', '-350,-50': 'palacioJardin', '-250,-150': 'plazaEspana', '-50,50': 'sol', '-150,150': 'plazaMayor',
  '250,50': 'retiro', '350,50': 'lago', '250,150': 'nieve', '350,150': 'bolas', '250,-50': 'pista',
  '150,350': 'atocha', '150,-250': 'centro', '250,-150': 'metropolis', '-250,-250': 'torres',
};

// ---------- Navegación ----------
const nodes = new Map();
function nid(x, z) { return x + ',' + z; }
function addEdge(a, b) {
  const A = nodes.get(a), B = nodes.get(b);
  if (!A.n.includes(b)) A.n.push(b); if (!B.n.includes(a)) B.n.push(a);
}
for (const x of LINES) for (const z of LINES) nodes.set(nid(x, z), { x, z, n: [] });
for (const x of LINES) for (const z of LINES) {
  if (x < HALF) addEdge(nid(x, z), nid(x + 100, z));
  if (z < HALF) addEdge(nid(x, z), nid(x, z + 100));
}
nodes.set(nid(0, CIRCUIT.entryZ), { x: 0, z: CIRCUIT.entryZ, n: [] });
addEdge(nid(0, 400), nid(0, CIRCUIT.entryZ));
export const NAV = nodes;

// segmentos de calle: {ax,az,bx,bz,a,b,w}
export const SEGMENTS = [];
for (const [id, n] of nodes) for (const m of n.n) if (id < m) {
  const o = nodes.get(m);
  const axis = n.x === o.x ? 'x' : 'z';
  SEGMENTS.push({ ax: n.x, az: n.z, bx: o.x, bz: o.z, a: id, b: m, w: roadW(axis, axis === 'x' ? n.x : n.z), axis });
}

export function nearestRoad(x, z) {
  let best = null, bd = 1e9;
  for (const s of SEGMENTS) {
    const dx = s.bx - s.ax, dz = s.bz - s.az; const L2 = dx * dx + dz * dz;
    let t = ((x - s.ax) * dx + (z - s.az) * dz) / L2; t = Math.max(0, Math.min(1, t));
    const px = s.ax + dx * t, pz = s.az + dz * t; const d = (px - x) ** 2 + (pz - z) ** 2;
    if (d < bd) { bd = d; best = { x: px, z: pz, seg: s, t, d: Math.sqrt(d) }; }
  }
  return best;
}

export function onRoad(x, z) {
  if (z > HALF + 10) {
    if (Math.abs(x) < 8 && z < CIRCUIT.entryZ + 12) return true;
    return false;
  }
  if (Math.abs(x) > HALF + 8 || Math.abs(z) > HALF + 8) return false;
  for (const L of LINES) {
    if (Math.abs(x - L) < roadW('x', L) / 2) return true;
    if (Math.abs(z - L) < roadW('z', L) / 2) return true;
  }
  return false;
}

// Dijkstra entre dos posiciones; devuelve lista de puntos [{x,z}]
export function route(fx, fz, tx, tz) {
  const A = nearestRoad(fx, fz), B = nearestRoad(tx, tz);
  if (!A || !B) return [];
  if (A.seg === B.seg) return [{ x: A.x, z: A.z }, { x: B.x, z: B.z }, { x: tx, z: tz }];
  const dist = new Map(), prev = new Map(), open = new Set();
  const d0 = (id) => Math.hypot(nodes.get(id).x - A.x, nodes.get(id).z - A.z);
  for (const id of nodes.keys()) dist.set(id, Infinity);
  dist.set(A.seg.a, d0(A.seg.a)); dist.set(A.seg.b, d0(A.seg.b)); open.add(A.seg.a); open.add(A.seg.b);
  const done = new Set();
  while (open.size) {
    let u = null, ud = Infinity; for (const id of open) if (dist.get(id) < ud) { ud = dist.get(id); u = id; }
    open.delete(u); done.add(u);
    const U = nodes.get(u);
    for (const v of U.n) {
      if (done.has(v)) continue; const V = nodes.get(v);
      const nd = ud + Math.hypot(V.x - U.x, V.z - U.z);
      if (nd < dist.get(v)) { dist.set(v, nd); prev.set(v, u); open.add(v); }
    }
  }
  const eB = (id) => dist.get(id) + Math.hypot(nodes.get(id).x - B.x, nodes.get(id).z - B.z);
  let end = eB(B.seg.a) < eB(B.seg.b) ? B.seg.a : B.seg.b;
  const pathIds = []; let c = end; while (c) { pathIds.unshift(c); c = prev.get(c); }
  const pts = [{ x: A.x, z: A.z }, ...pathIds.map(id => ({ x: nodes.get(id).x, z: nodes.get(id).z })), { x: B.x, z: B.z }, { x: tx, z: tz }];
  // eliminar duplicados
  return pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) > 0.5);
}

export function routeLength(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); return L; }

// Instrucciones de giro en español
export function turnInstructions(pts) {
  const out = [];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const d1x = b.x - a.x, d1z = b.z - a.z, d2x = c.x - b.x, d2z = c.z - b.z;
    const cross = d1x * d2z - d1z * d2x; const dot = d1x * d2x + d1z * d2z;
    const ang = Math.atan2(cross, dot);
    if (Math.abs(ang) < 0.5) continue;
    // y hacia abajo en pantalla: cross > 0 → derecha (sistema x→, z↓)
    out.push({ i, x: b.x, z: b.z, dir: ang > 0 ? 'derecha' : 'izquierda' });
  }
  return out;
}

// ---------- Colisiones ----------
export const boxes = []; // {xmin,xmax,zmin,zmax, h}
export const circles = []; // {x,z,r}
const CELL = 40; const hash = new Map();
function hkey(i, j) { return i * 10007 + j; }
function addToHash(obj, xmin, xmax, zmin, zmax) {
  for (let i = Math.floor(xmin / CELL); i <= Math.floor(xmax / CELL); i++)
    for (let j = Math.floor(zmin / CELL); j <= Math.floor(zmax / CELL); j++) {
      const k = hkey(i, j); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(obj);
    }
}
export function addBox(xmin, xmax, zmin, zmax, h = 10) { const b = { xmin, xmax, zmin, zmax, h, type: 'b' }; boxes.push(b); addToHash(b, xmin, xmax, zmin, zmax); return b; }
export function addCircle(x, z, r) { const c = { x, z, r, type: 'c' }; circles.push(c); addToHash(c, x - r, x + r, z - r, z + r); return c; }
export function clearColliders() { boxes.length = 0; circles.length = 0; hash.clear(); }

// Resuelve colisión de un círculo; devuelve {x,z,nx,nz,hit}
export function collide(x, z, r) {
  let hit = false, nx = 0, nz = 0;
  const seen = new Set();
  for (let pass = 0; pass < 2; pass++) {
    const i0 = Math.floor((x - r) / CELL), i1 = Math.floor((x + r) / CELL), j0 = Math.floor((z - r) / CELL), j1 = Math.floor((z + r) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const list = hash.get(hkey(i, j)); if (!list) continue;
      for (const o of list) {
        if (pass === 0 && seen.has(o)) continue; seen.add(o);
        if (o.type === 'b') {
          const cx = Math.max(o.xmin, Math.min(x, o.xmax)), cz = Math.max(o.zmin, Math.min(z, o.zmax));
          let dx = x - cx, dz = z - cz; const d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            if (d2 < 1e-6) { // dentro: empujar al lado más cercano
              const l = x - o.xmin, rr = o.xmax - x, t = z - o.zmin, b = o.zmax - z; const m = Math.min(l, rr, t, b);
              if (m === l) { x = o.xmin - r; dx = -1; dz = 0; } else if (m === rr) { x = o.xmax + r; dx = 1; dz = 0; } else if (m === t) { z = o.zmin - r; dx = 0; dz = -1; } else { z = o.zmax + r; dx = 0; dz = 1; }
              nx += dx; nz += dz;
            } else {
              const d = Math.sqrt(d2); const p = r - d; dx /= d; dz /= d; x += dx * p; z += dz * p; nx += dx; nz += dz;
            }
            hit = true;
          }
        } else {
          let dx = x - o.x, dz = z - o.z; const d = Math.hypot(dx, dz); const R = r + o.r;
          if (d < R && d > 1e-4) { dx /= d; dz /= d; x = o.x + dx * R; z = o.z + dz * R; nx += dx; nz += dz; hit = true; }
        }
      }
    }
  }
  const l = Math.hypot(nx, nz) || 1;
  return { x, z, hit, nx: nx / l, nz: nz / l };
}

export function inBox(x, z, b, pad = 0) { return x > b.xmin - pad && x < b.xmax + pad && z > b.zmin - pad && z < b.zmax + pad; }
