// Minijuegos dentro de los edificios (en 3D)
import * as THREE from 'three';
import { G, addHook } from './G.js';
import { es } from '../core/i18n.js';
import { speak } from '../core/speech.js';
import { sfx } from '../core/audio.js';
import { state, save, reward, spend, learnWord } from '../core/save.js';
import { playerState as P, getHuman, placePlayer } from './player.js';
import { toast, bigToast, btn, h } from './ui.js';
import { talk } from './dialogue.js';
import { PLACES } from './content.js';
import { HIDDEN } from './learn.js';
import { mgHud, mgBar, onCanvasClick, fixedCamera, releaseCamera, M, wait } from './mgcommon.js';

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const roomPos = (R, x, y, z) => new THREE.Vector3(R.group.position.x + x, y, z);

// ================= DECORAR EL ÁRBOL =================
export function decorateTree() {
  return new Promise(resolve => {
    const R = G.rooms.casa; const tree = R.data.tree; G.busySoft = true;
    const tp = new THREE.Vector3(); tree.getWorldPosition(tp);
    fixedCamera(new THREE.Vector3(tp.x + 1.2, 2.2, tp.z + 4.6), new THREE.Vector3(tp.x, 1.6, tp.z));
    const COLS = [['rojas', 'կարմիր', '#e53935'], ['doradas', 'ոսկեգույն', '#ffd54f'], ['rosas', 'վարդագույն', '#ff6fae'], ['azules', 'կապույտ', '#42a5f5'], ['plateadas', 'արծաթագույն', '#e0e0e0'], ['moradas', 'մանուշակագույն', '#9c6bff']];
    const SHAPES = [['bolas', 'գնդեր', 'ball'], ['estrellas', 'աստղեր', 'star'], ['campanas', 'զանգակներ', 'bell']];
    // tareas en español: «Pon tres bolas rojas»
    const NUM = [['dos', 'երկու', 2], ['tres', 'երեք', 3], ['cuatro', 'չորս', 4]];
    const tasks = shuffle(COLS).slice(0, 4).map((c, i) => { const s = SHAPES[i % 3], n = NUM[Math.floor(Math.random() * 3)]; return { c, s, n, done: 0 }; });
    let ti = 0, cur = { c: COLS[0], s: SHAPES[0] }, mistakes = 0;
    const geos = { ball: new THREE.SphereGeometry(0.07, 14, 10), star: new THREE.OctahedronGeometry(0.09), bell: new THREE.ConeGeometry(0.07, 0.13, 10) };
    const placed = [];
    const say = () => { const T = tasks[ti]; speak(`Pon ${T.n[0]} ${T.s[0]} ${T.c[0]}.`); };
    const render = () => {
      const T = tasks[ti];
      mgHud(`<div class="big">🎄 ${es('Decora el árbol de Navidad', 'Զարդարիր տոնածառը')}</div>${T ? `<div style="font-size:18px">${es(`Pon ${T.n[0]} ${T.s[0]} ${T.c[0]}.`, `Դիր ${T.n[1]} ${T.c[1]} ${T.s[1]}։`)} (${T.done}/${T.n[2]})</div>` : ''}<small>${es('Elige el adorno y haz clic en el árbol.', 'Ընտրիր զարդը և սեղմիր տոնածառի վրա։')}</small>`);
      const row = [];
      for (const s of SHAPES) row.push(btn((cur.s === s ? '✔ ' : '') + s[0], s[1], () => { cur.s = s; render(); }, 'small ' + (cur.s === s ? '' : 'ghost')));
      for (const c of COLS) { const b = btn(c[0], c[1], () => { cur.c = c; render(); }, 'small swatch' + (cur.c === c ? ' sel' : '')); b.style.background = c[2]; b.style.color = c[2] === '#e0e0e0' || c[2] === '#ffd54f' ? '#333' : '#fff'; if (cur.c === c) b.style.outline = '3px solid #fff'; row.push(b); }
      row.push(btn('🔊', 'Լսել', say, 'small ghost')); row.push(btn('Salir', 'Դուրս գալ', () => finish(false), 'small bad'));
      mgBar(row);
    };
    say(); render();
    const off = onCanvasClick((ray) => {
      const hit = ray.intersectObjects(tree.userData.cones)[0]; if (!hit) return;
      const T = tasks[ti]; if (!T) return;
      if (cur.c !== T.c || cur.s !== T.s) {
        mistakes++; sfx('bad');
        toast(`No. Necesitas ${T.s[0]} ${T.c[0]}.`, `Ոչ։ Պետք են ${T.c[1]} ${T.s[1]}։`, '❌'); speak(`No. Necesitas ${T.s[0]} ${T.c[0]}.`); return;
      }
      const m = new THREE.Mesh(geos[cur.s[2]], M(cur.c[2], { metalness: 0.6, roughness: 0.25, emissive: cur.c[2], emissiveIntensity: 0.15 }));
      const lp = tree.worldToLocal(hit.point.clone().add(hit.face.normal.clone().multiplyScalar(0.03)));
      m.position.copy(lp); if (cur.s[2] === 'bell') m.rotation.x = Math.PI; tree.add(m); placed.push(m);
      sfx('magic'); T.done++;
      if (T.done >= T.n[2]) { ti++; learnWord(T.c[0]); learnWord(T.s[0]); if (ti < tasks.length) { speak('¡Muy bien!'); setTimeout(say, 900); } }
      if (ti >= tasks.length) finish(true); else render();
    });
    const finish = async (ok) => {
      off(); mgBar(null);
      if (ok) {
        // estrella en la punta
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: '#ffe27a', toneMapped: false })); star.position.set(0, 2.85, 0); tree.add(star);
        mgHud(`<div class="big">🌟 ${es('¡El árbol está precioso!', 'Տոնածառը հրաշալի է։')}</div>`); speak('¡El árbol está precioso! Feliz Navidad.');
        reward({ money: 15, xp: 50 - mistakes * 3, stars: mistakes < 3 ? 2 : 1, reason: 'Árbol de Navidad' });
        state.treeDone = true; save();
        await wait(2200);
      }
      mgHud(null); releaseCamera(); G.busySoft = false; resolve({ ok });
    };
  });
}

// ================= RECETAS =================
const RECIPES = {
  chocolate: {
    es: 'Chocolate caliente', hy: 'Տաք շոկոլադ', icon: '☕',
    steps: [
      { es: 'Echa la leche en el cazo.', hy: 'Կաթը լցրու կաթսայի մեջ։', item: ['leche', 'կաթ', '🥛'], fill: '#fafafa', lvl: 0.4 },
      { es: 'Calienta la leche a fuego lento.', hy: 'Տաքացրու կաթը դանդաղ կրակի վրա։', item: ['fuego', 'կրակ', '🔥'], heat: true },
      { es: 'Añade el chocolate negro.', hy: 'Ավելացրու մուգ շոկոլադը։', item: ['chocolate', 'շոկոլադ', '🍫'], fill: '#6d3b22', lvl: 0.55 },
      { es: 'Echa una cucharada de azúcar.', hy: 'Լցրու մեկ գդալ շաքար։', item: ['azúcar', 'շաքար', '🧂'] },
      { es: 'Remueve bien con la cuchara.', hy: 'Լավ խառնիր գդալով։', item: ['cuchara', 'գդալ', '🥄'], stir: true },
      { es: 'Pon un poco de canela por encima.', hy: 'Վրան մի քիչ դարչին ցանիր։', item: ['canela', 'դարչին', '🟤'] },
      { es: 'Sirve el chocolate en la taza con nata.', hy: 'Լցրու շոկոլադը բաժակի մեջ սերուցքով։', item: ['nata', 'սերուցք', '🍦'], fill: '#5a2e18', lvl: 0.7 },
    ],
    distract: [['sal', 'աղ', '🧂'], ['tomate', 'լոլիկ', '🍅'], ['pimienta', 'պղպեղ', '🌶️'], ['zanahoria', 'գազար', '🥕']],
  },
  desayuno: {
    es: 'Desayuno español', hy: 'Իսպանական նախաճաշ', icon: '🍳',
    steps: [
      { es: 'Corta el pan en rebanadas.', hy: 'Հացը կտրատիր շերտերով։', item: ['pan', 'հաց', '🍞'] },
      { es: 'Tuesta el pan en la sartén.', hy: 'Հացը տապակիր թավայի մեջ։', item: ['sartén', 'թավա', '🍳'], heat: true },
      { es: 'Ralla el tomate.', hy: 'Լոլիկը քերիր։', item: ['tomate', 'լոլիկ', '🍅'], fill: '#e53935', lvl: 0.3 },
      { es: 'Echa aceite de oliva por encima.', hy: 'Վրան ձիթապտղի յուղ լցրու։', item: ['aceite', 'յուղ', '🫒'] },
      { es: 'Pon un poco de sal.', hy: 'Մի քիչ աղ դիր։', item: ['sal', 'աղ', '🧂'] },
      { es: 'Sirve un zumo de naranja.', hy: 'Մատուցիր նարնջի հյութ։', item: ['zumo', 'հյութ', '🍊'] },
    ],
    distract: [['chocolate', 'շոկոլադ', '🍫'], ['leche', 'կաթ', '🥛'], ['pollo', 'հավ', '🍗'], ['arroz', 'բրինձ', '🍚']],
  },
  tortilla: {
    es: 'Tortilla de patatas (cena)', hy: 'Կարտոֆիլով ձվածեղ (ընթրիք)', icon: '🥘',
    steps: [
      { es: 'Pela las patatas.', hy: 'Մաքրիր կարտոֆիլը։', item: ['patatas', 'կարտոֆիլ', '🥔'] },
      { es: 'Corta la cebolla.', hy: 'Կտրատիր սոխը։', item: ['cebolla', 'սոխ', '🧅'] },
      { es: 'Fríe las patatas y la cebolla en la sartén.', hy: 'Տապակիր կարտոֆիլը և սոխը թավայի մեջ։', item: ['sartén', 'թավա', '🍳'], heat: true, fill: '#f3d27a', lvl: 0.35 },
      { es: 'Bate los huevos en un bol.', hy: 'Հարիր ձվերը ամանի մեջ։', item: ['huevos', 'ձվեր', '🥚'], stir: true },
      { es: 'Mezcla todo y pon sal.', hy: 'Խառնիր ամեն ինչ և աղ դիր։', item: ['sal', 'աղ', '🧂'], fill: '#f7c948', lvl: 0.45 },
      { es: 'Dale la vuelta a la tortilla con un plato.', hy: 'Շրջիր ձվածեղը ափսեով։', item: ['plato', 'ափսե', '🍽️'] },
    ],
    distract: [['chocolate', 'շոկոլադ', '🍫'], ['canela', 'դարչին', '🟤'], ['nata', 'սերուցք', '🍦'], ['plátano', 'բանան', '🍌']],
  },
};

export function cook(recipeId) {
  return new Promise(resolve => {
    const RC = RECIPES[recipeId]; const R = G.room; G.busySoft = true;
    const human = getHuman();
    // utensilio 3D delante de Gayane
    const pot = new THREE.Group();
    // buscar la encimera más cercana: Gayane se pone delante, mirándola, y la olla va encima
    let fx = Math.sin(P.rot), fz = Math.cos(P.rot), potX = P.x + fx * 0.9, potZ = P.z + fz * 0.9;
    if (R && R.data && R.data.stove) {
      const st = R.data.stove, gx = R.group.position.x;
      fx = 0; fz = -1; potX = gx + st.x; potZ = st.z; placePlayer(gx + st.standX, st.standZ, Math.PI);
    } else if (R && R.obstacles) {
      const gx = R.group.position.x; let bd = 2.6, bx = 0, bz = 0;
      for (const o of R.obstacles) { const nx = THREE.MathUtils.clamp(P.x, gx + o.xmin, gx + o.xmax), nz = THREE.MathUtils.clamp(P.z, o.zmin, o.zmax); const d = Math.hypot(nx - P.x, nz - P.z); if (d < bd && d > 0.01) { bd = d; bx = nx; bz = nz; } }
      if (bd < 2.6) { fx = (bx - P.x) / bd; fz = (bz - P.z) / bd; potX = bx + fx * 0.22; potZ = bz + fz * 0.22; placePlayer(bx - fx * 0.85, bz - fz * 0.85, Math.atan2(fx, fz)); }
    }
    pot.position.set(potX, R?.data?.stove ? R.data.stove.y : recipeId === 'chocolate' ? 1.12 : 0.97, potZ); G.scene.add(pot);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.2, 24, 1, true), M('#b0bec5', { metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide })); body.position.y = 0.1; pot.add(body);
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), M('#90a4ae', { metalness: 0.8 })); bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.005; pot.add(bottom);
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.01, 24), M('#fafafa', { roughness: 0.2 })); liquid.visible = false; pot.add(liquid);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.04), M('#333')); handle.position.set(0.33, 0.15, 0); pot.add(handle);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.12, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#4fa3ff', transparent: true, opacity: 0.7, toneMapped: false })); flame.position.y = -0.04; flame.rotation.x = Math.PI; flame.visible = false; pot.add(flame);
    const steam = []; for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0 })); pot.add(s); steam.push(s); }
    // cámara de lado: se ven Gayane y la olla sin que se tapen
    fixedCamera(new THREE.Vector3(pot.position.x + fz * 1.25 - fx * 1.0, pot.position.y + 0.8, pot.position.z - fx * 1.25 - fz * 1.0), new THREE.Vector3(pot.position.x - fx * 0.45, pot.position.y + 0.05, pot.position.z - fz * 0.45));
    let si = 0, errors = 0, stirT = 0, heat = false;
    const anim = addHook('onFrame', (dt, t) => {
      human.update(dt, { mode: stirT > 0 ? 'stir' : 'idle' }); if (stirT > 0) { stirT -= dt; liquid.rotation.y += dt * 6; }
      flame.visible = heat; flame.scale.y = 0.8 + Math.sin(t * 20) * 0.2;
      steam.forEach((s, i) => { const ph = (t * 0.5 + i / 6) % 1; s.position.set(Math.sin(i * 2 + t) * 0.06, 0.2 + ph * 0.5, Math.cos(i * 3) * 0.06); s.material.opacity = heat ? (1 - ph) * 0.35 : 0; s.scale.setScalar(1 + ph * 2); });
    });
    G.overrideAnim = true;
    const step = () => {
      const S = RC.steps[si];
      speak(S.es);
      mgHud(`<div class="big">${RC.icon} ${es(RC.es, RC.hy)}</div>${es('Paso', 'Քայլ')} ${si + 1}/${RC.steps.length}: <b style="font-size:18px">${es(S.es, S.hy)}</b>`);
      const opts = shuffle([S.item, ...shuffle([...RC.distract, ...RC.steps.filter((x, k) => k !== si).map(x => x.item)]).slice(0, 3)]);
      mgBar([...opts.map(o => btn(o[2] + ' ' + o[0], o[1], () => choose(o), 'small')), btn('🔊', 'Լսել', () => speak(S.es), 'small ghost')]);
    };
    const choose = async (o) => {
      const S = RC.steps[si];
      if (o[0] !== S.item[0]) { errors++; sfx('bad'); toast(`¡Uy! Eso no es «${S.item[0]}».`, `Վայ։ Դա «${S.item[1]}» չէ։`, '❌'); speak('¡Uy! Eso no.'); return; }
      sfx(S.fill ? 'pour' : 'ok'); learnWord(S.item[0]);
      if (S.fill) { liquid.visible = true; liquid.material.color.set(S.fill); liquid.position.y = 0.2 * S.lvl; }
      if (S.heat) heat = true;
      if (S.stir) stirT = 2;
      si++;
      if (si < RC.steps.length) { await wait(S.stir ? 1600 : 500); step(); }
      else {
        mgBar(null);
        mgHud(`<div class="big">${RC.icon} ${es('¡Qué rico! ¡Te ha salido perfecto!', 'Ինչ համեղ է։ Կատարյալ ստացվեց։')}</div>`);
        speak('¡Qué rico! ¡Te ha salido perfecto!');
        reward({ money: 10, xp: Math.max(15, 45 - errors * 5), stars: errors <= 1 ? 2 : 1, reason: RC.es });
        await wait(2300); anim(); G.scene.remove(pot); mgHud(null); releaseCamera(); G.overrideAnim = false; G.busySoft = false;
        resolve({ ok: true, errors });
      }
    };
    step();
  });
}

// ================= BUSCAR OBJETOS =================
function hiddenMesh(shape) {
  const g = new THREE.Group();
  if (shape === 'keys') { const r = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 16), M('#ffd54f', { metalness: 1, roughness: 0.3 })); r.rotation.x = Math.PI / 2; g.add(r); const k = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.008, 0.02), M('#bdbdbd', { metalness: 1 })); k.position.x = 0.08; g.add(k); }
  if (shape === 'glasses') for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.006, 6, 16), M('#222')); l.position.x = s * 0.045; g.add(l); }
  if (shape === 'book') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.26), M('#7b1fa2')); g.add(b); }
  if (shape === 'phone') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.012, 0.16), M('#f48fb1', { roughness: 0.2 })); g.add(b); }
  if (shape === 'glove') { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.08, 4, 8), M('#ec407a', { roughness: 1 })); b.rotation.z = Math.PI / 2; g.add(b); }
  if (shape === 'cup') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.09, 14), M('#fff')); b.position.y = 0.045; g.add(b); }
  if (shape === 'ball') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), M('#ff5252')); b.position.y = 0.05; g.add(b); }
  // zona de clic más grande e invisible
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); g.add(hit); g.userData.hit = hit;
  return g;
}
export function hiddenObjects() {
  return new Promise(resolve => {
    const R = G.rooms.casa; G.busySoft = true;
    const list = shuffle(HIDDEN).slice(0, 5); let i = 0, t0 = performance.now(), wrong = 0;
    const objs = list.map(o => { const m = hiddenMesh(o.shape); m.position.set(o.pos[0], o.pos[1], o.pos[2]); R.group.add(m); m.userData.item = o; return m; });
    const show = () => { const o = list[i]; speak(o.es); mgHud(`<div class="big">🔎 ${es('Busca los objetos', 'Գտիր առարկաները')} (${i + 1}/${list.length})</div><div style="font-size:18px">${es(o.es, o.hy)}</div><small>${es('Camina por la casa y haz clic en el objeto.', 'Քայլիր տանը և սեղմիր առարկայի վրա։')}</small>`); };
    show();
    mgBar([btn('🔊', 'Լսել', () => speak(list[i]?.es || ''), 'small ghost'), btn('Salir', 'Դուրս գալ', () => end(false), 'small bad')]);
    const off = onCanvasClick((ray) => {
      const hits = ray.intersectObjects(objs.map(o => o.userData.hit));
      if (!hits.length) return;
      const g = hits[0].object.parent;
      if (g.userData.item !== list[i]) { wrong++; sfx('bad'); toast('Eso no es. Lee otra vez la pista.', 'Դա չէ։ Կրկին կարդա հուշումը։', '❌'); return; }
      sfx('magic'); R.group.remove(g); i++;
      toast('¡Lo encontré!', 'Գտա՛', '✨', 1500);
      if (i >= list.length) end(true); else show();
    });
    const end = (ok) => {
      off(); mgBar(null); mgHud(null); objs.forEach(o => R.group.remove(o)); G.busySoft = false;
      if (ok) { const s = Math.round((performance.now() - t0) / 1000); bigToast('🔎 ' + es('¡Lo has encontrado todo!', 'Ամեն ինչ գտար։'), `⏱ ${s} s`); speak('¡Lo has encontrado todo! Las preposiciones son muy importantes.'); reward({ money: 12, xp: 45 - wrong * 3, stars: 2, reason: 'Buscar objetos' }); state.gamesBest.busca = Math.min(state.gamesBest.busca || 999, s); save(); }
      resolve({ ok });
    };
  });
}

// ================= SUPERMERCADO =================
let shopping = null;
export function shoppingList(items) {
  const R = G.rooms.super;
  const all = R.clickables.map(c => c.userData.click.product);
  const uniq = [...new Map(all.map(p => [p.id, p])).values()];
  const list = items ? uniq.filter(p => items.includes(p.id)) : shuffle(uniq).slice(0, 5);
  shopping = { list, cart: [], wrong: 0 };
  const txt = list.map(p => p.es).join(', ');
  speak('Mi lista de la compra: ' + txt);
  showShopHud();
  return shopping;
}
function showShopHud() {
  if (!shopping) { mgHud(null); return; }
  const rows = shopping.list.map(p => `<div>${shopping.cart.includes(p) ? '✅' : '⬜'} ${es(p.es, p.hy)}</div>`).join('');
  const total = shopping.cart.reduce((a, p) => a + p.price, 0);
  mgHud(`<div class="big">🛒 ${es('Lista de la compra', 'Գնումների ցուցակ')}</div>${rows}<div style="margin-top:6px">${es('Total', 'Ընդամենը')}: <b>${total.toFixed(2)} €</b></div><small>${es('Haz clic en los productos. Luego ve a la caja.', 'Սեղմիր ապրանքների վրա։ Հետո գնա դրամարկղ։')}</small>`);
}
export function initSupermarket() {
  let off = null;
  addHook('onEnterRoom', (R) => {
    if (off) { off(); off = null; }
    if (R && R.id === 'super') {
      off = onCanvasClick((ray) => {
        if (G.busy) return;
        const hit = ray.intersectObjects(R.clickables, true)[0]; if (!hit) return;
        let o = hit.object; while (o && !o.userData.click) o = o.parent; if (!o) return;
        const p = o.userData.click.product;
        if (Math.hypot(P.x - (R.group.position.x + o.position.x), P.z - o.position.z) > 3.5 && o.parent === R.group) { toast('Acércate a la estantería.', 'Մոտեցիր դարակին։', '👣'); return; }
        speak(p.es); learnWord(p.es);
        if (!shopping) { toast(`${p.es} — ${p.price.toFixed(2)} €`, p.hy, '🏷️'); return; }
        if (shopping.cart.includes(p)) { toast('Ya lo tienes en el carro.', 'Արդեն զամբյուղում է։', '🛒'); return; }
        if (!shopping.list.includes(p)) { shopping.wrong++; sfx('bad'); toast(`«${p.es}» no está en tu lista.`, `«${p.hy}» քո ցուցակում չէ։`, '❌'); return; }
        shopping.cart.push(p); sfx('coin'); toast(`Has cogido: ${p.es}`, `Վերցրիր․ ${p.hy}`, '🛒', 1600);
        showShopHud();
      });
      if (shopping) showShopHud();
    } else if (shopping) mgHud(null);
  });
}
export async function checkout() {
  const R = G.rooms.super;
  if (!shopping) { await talk([{ who: 'Marta', es: 'Hola. Primero coge tu lista de la compra, al lado de la entrada.', hy: 'Բարև։ Նախ վերցրու գնումների ցուցակդ մուտքի մոտ։', gender: 'f' }], { npc: R.data.cashier }); return { ok: false }; }
  const missing = shopping.list.filter(p => !shopping.cart.includes(p));
  if (missing.length) { await talk([{ who: 'Marta', es: `Te falta${missing.length > 1 ? 'n' : ''}: ${missing.map(p => p.es).join(', ')}.`, hy: `Պակասում է․ ${missing.map(p => p.hy).join(', ')}։`, gender: 'f' }], { npc: R.data.cashier }); return { ok: false }; }
  const total = shopping.cart.reduce((a, p) => a + p.price, 0);
  const tStr = total.toFixed(2).replace('.', ',');
  const r = await talk(PLACES.cashier(shopping.cart, tStr), { npc: R.data.cashier, name: 'Marta' });
  spend(total, 'Supermercado');
  reward({ xp: 30 + r.score * 5, stars: shopping.wrong === 0 ? 2 : 1, reason: 'Compra en el supermercado' });
  shopping = null; mgHud(null);
  return { ok: true };
}

// ================= MASCOTA =================
export function petCare() {
  return new Promise(resolve => {
    const R = G.rooms.casa; const cat = R.data.cat; const pet = state.pet; G.busySoft = true;
    const cp = new THREE.Vector3(); cat.getWorldPosition(cp);
    fixedCamera(new THREE.Vector3(cp.x + 1.5, 1.4, cp.z + 1.8), cp.clone().setY(0.3));
    const actions = [
      ['comida', 'Dar de comer a Nieve', 'Կերակրել Նիևեին', '🍲', 'food', '¡Ñam, ñam! A Nieve le encanta su comida.'],
      ['cepillo', 'Cepillar a Nieve', 'Սանրել Նիևեին', '🪮', 'clean', 'Nieve está muy suave y limpia.'],
      ['ovillo', 'Jugar con el ovillo de lana', 'Խաղալ բրդյա կծիկով', '🧶', 'love', '¡Nieve corre detrás del ovillo! ¡Qué divertido!'],
      ['caricia', 'Acariciar a Nieve', 'Շոյել Նիևեին', '🤍', 'love', 'Nieve ronronea. Está muy feliz.'],
    ];
    let animT = 0, kind = null; const base = cat.position.clone();
    const anim = addHook('onFrame', (dt, t) => {
      if (animT > 0) {
        animT -= dt;
        if (kind === 'love') { cat.position.x = base.x + Math.sin(t * 6) * 0.5; cat.rotation.y = Math.cos(t * 6) > 0 ? 0.6 : 0.6 + Math.PI; }
        else if (kind === 'food') { cat.rotation.z = Math.sin(t * 10) * 0.05; }
        else cat.scale.setScalar(1 + Math.sin(t * 12) * 0.03);
      } else { cat.position.copy(base); cat.rotation.z = 0; cat.scale.setScalar(1); }
      R.data.catTail.rotation.x = Math.sin(t * 3) * 0.4;
    });
    const bar = (v) => `<span style="display:inline-block;width:90px;height:8px;border-radius:4px;background:rgba(255,255,255,.2);vertical-align:middle"><i style="display:block;height:100%;width:${v}%;border-radius:4px;background:linear-gradient(90deg,#ff6fae,#a66bff)"></i></span>`;
    const render = () => {
      mgHud(`<div class="big">🐱 ${es('Cuidar a Nieve', 'Խնամել Նիևեին')}</div>${es('Comida', 'Կեր')} ${bar(pet.food)} · ${es('Cariño', 'Սեր')} ${bar(pet.love)} · ${es('Limpieza', 'Մաքրություն')} ${bar(pet.clean)}`);
      mgBar([...actions.map(([id, e, hy, ic, k, msg]) => btn(ic + ' ' + e, hy, () => {
        if (animT > 0) return;
        pet[k] = Math.min(100, pet[k] + 30); animT = 2.2; kind = k; sfx('meow'); speak(msg); toast(msg, '', ic, 2200); learnWord(id);
        if (pet.food >= 90 && pet.love >= 90 && pet.clean >= 90 && !pet.happyToday) { pet.happyToday = state.day; reward({ money: 10, xp: 35, stars: 1, reason: 'Nieve está feliz' }); bigToast('🐱 ' + es('¡Nieve está muy feliz!', 'Նիևեն շատ երջանիկ է։')); }
        save(); render();
      }, 'small')), btn('Terminar', 'Ավարտել', () => { anim(); mgBar(null); mgHud(null); releaseCamera(); G.busySoft = false; resolve({ ok: true }); }, 'small ghost')]);
    };
    speak('Nieve te mira con sus ojos verdes. ¿Qué quieres hacer?');
    render();
  });
}
