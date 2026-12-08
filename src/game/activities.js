// Actividades de la vida diaria: tiendas, ropa, cine, correos, autobús, mercado, direcciones…
import * as THREE from 'three';
import { G, addHook } from './G.js';
import { es } from '../core/i18n.js';
import { speak } from '../core/speech.js';
import { sfx } from '../core/audio.js';
import { state, save, reward, spend, learnWord } from '../core/save.js';
import { LOCS, BUS_STOPS, route, turnInstructions, routeLength } from '../world/layout.js';
import { LM } from '../world/landmarks.js';
import { COLORS, OUTFIT_OPTIONS } from '../world/human.js';
import { CAR_TYPES } from '../world/car.js';
import { buildBus } from '../world/traffic.js';
import { playerState as P, getHuman, setOutfit, spawnCar, placePlayer, addInteraction, exitRoom } from './player.js';
import { toast, bigToast, btn, h, openModal, choose, updateStats } from './ui.js';
import { talk, R as OK, W as NO, N } from './dialogue.js';
import { PLACES, directionsText, pick } from './content.js';
import { registerApp, togglePhone, setGPS } from './phone.js';
import { addMarker } from './markers.js';
import { snowman, skating, snowballFight, igloo, race, photoMode } from './minigames.js';
import { decorateTree, cook, hiddenObjects, shoppingList, checkout, petCare, initSupermarket } from './indoor.js';
import { danceLesson, danceContest } from './dance.js';
import { openAcademyGame } from './academy.js';

const COL_ES = { coat: 'Abrigo', hair: 'Peinado', hairColor: 'Color de pelo', hat: 'Gorro', scarf: 'Bufanda', boots: 'Botas', acc: 'Accesorio', skirt: 'Vestido, pantalón o falda' };
const COL_HY = { coat: 'Վերարկու', hair: 'Սանրվածք', hairColor: 'Մազերի գույն', hat: 'Գլխարկ', scarf: 'Շարֆ', boots: 'Կոշիկներ', acc: 'Աքսեսուար', skirt: 'Զգեստ, տաբատ կամ կիսաշրջազգեստ' };
const VAL_HY = { rosa: 'վարդագույն', blanco: 'սպիտակ', lila: 'յասամանագույն', plata: 'արծաթագույն', negro: 'սև', burdeos: 'բորդո', azul: 'կապույտ', crema: 'կրեմագույն', 'castaño': 'շագանակագույն', rubio: 'շիկահեր', pelirrojo: 'կարմրահեր', plateado: 'արծաթագույն', blanca: 'սպիտակ', roja: 'կարմիր', gris: 'մոխրագույն', menta: 'անանուխագույն', blancas: 'սպիտակ', negras: 'սև', marrones: 'շագանակագույն', rosas: 'վարդագույն', plateadas: 'արծաթագույն', vaqueros: 'ջինս', falda: 'կիսաշրջազգեստ', leggings: 'լեգինսներ', blancos: 'սպիտակ', larga: 'երկար', coleta: 'պոչ', corta: 'կարճ', rizada: 'գանգուր', 'moño': 'փունջ', 'vestido rosa': 'վարդագույն զգեստ', 'vestido lila': 'յասամանագույն զգեստ', 'vestido blanco': 'սպիտակ զգեստ', 'vestido rojo': 'կարմիր զգեստ', 'vestido dorado': 'ոսկեգույն զգեստ', 'vestido azul noche': 'մուգ կապույտ զգեստ', ninguno: 'ոչինչ', gorro: 'գլխարկ', boina: 'բերետ', orejeras: 'ականջակալներ', corona: 'թագ', pendientes: 'ականջօղեր', gafas: 'ակնոց', bolso: 'պայուսակ' };
const PRICE = { coat: 60, hair: 0, hairColor: 0, hat: 18, scarf: 15, boots: 40, acc: 25, skirt: 30 };
const owned = (k, v) => state.owned.clothes.includes(k + ':' + v) || (k === 'hairColor' && v === 'castaño') || (k === 'scarf' && v === 'ninguna');
const swatch = (k, v) => (k === 'skirt' && COLORS.dress[v]) || (COLORS[k === 'hairColor' ? 'hair' : k] || {})[v];
const skirtPrice = v => COLORS.dress[v] ? 55 : 30;

// ============== ROPA ==============
function outfitShop({ cats, title, titleHy, buy = true, salon = false }) {
  return new Promise(res => {
    const before = { ...state.outfit }; const trial = { ...state.outfit };
    const m = openModal({ title, titleHy, cls: 'side', onClose: () => { setOutfit(state.outfit); G.cameraOverride = null; res(); } });
    G.busy = true; const hm = getHuman();
    G.cameraOverride = (cam) => { const p = hm.group.position; cam.position.lerp(new THREE.Vector3(p.x + Math.sin(P.rot) * 2.6 + Math.cos(P.rot) * 0.9, p.y + 1.35, p.z + Math.cos(P.rot) * 2.6 - Math.sin(P.rot) * 0.9), 0.1); cam.lookAt(p.x, p.y + 1.05, p.z); };
    const render = () => {
      m.el.innerHTML = '';
      for (const k of cats) {
        const row = h('div', { class: 'opt-row' }, `<div class="lbl">${es(COL_ES[k], COL_HY[k])}</div>`); const opts = h('div', { class: 'opts' });
        for (const v of OUTFIT_OPTIONS[k]) {
          const have = salon || owned(k, v); const price = salon ? (k === 'hair' ? 12 : 10) : k === 'skirt' ? skirtPrice(v) : PRICE[k];
          const o = h('button', { class: 'o' + (trial[k] === v ? ' sel' : '') + (!have && !buy ? ' lock' : '') }, `${swatch(k, v) ? `<i style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${swatch(k, v)};margin-right:5px;vertical-align:middle"></i>` : ''}${es(v, VAL_HY[v] || '')}${!have || (salon && before[k] !== v) ? ` · ${price}€` : ''}`);
          o.onclick = () => { if (!have && !buy) { toast('No lo tienes. Cómpralo en la Boutique Lila.', 'Չունես։ Գնիր Լիլա բուտիկում։', '🛍️'); return; } trial[k] = v; setOutfit(trial); speak(v); render(); };
          opts.appendChild(o);
        }
        row.appendChild(opts); m.el.appendChild(row);
      }
      // coste
      let cost = 0; const toBuy = [];
      for (const k of cats) { if (trial[k] === before[k]) continue; if (salon) { cost += k === 'hair' ? 12 : 10; } else if (!owned(k, trial[k])) { cost += k === 'skirt' ? skirtPrice(trial[k]) : PRICE[k]; toBuy.push(k + ':' + trial[k]); } }
      const foot = h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center' });
      foot.appendChild(h('b', {}, `${es('Total', 'Ընդամենը')}: ${cost} € · ${es('Tienes', 'Ունես')} ${Math.floor(state.money)} €`));
      foot.appendChild(btn(cost ? 'Comprar y ponérmelo' : 'Ponérmelo', cost ? 'Գնել և հագնել' : 'Հագնել', () => {
        if (cost > state.money) { sfx('bad'); toast('No tienes suficiente dinero.', 'Բավարար գումար չունես։', '💶'); return; }
        if (cost) spend(cost, salon ? 'Salón de belleza' : title);
        toBuy.forEach(t => state.owned.clothes.push(t));
        state.outfit = { ...trial }; save(); sfx('coin');
        const line = salon ? '¡Te queda genial este peinado!' : cost ? '¡Te queda muy bien! Gracias por tu compra.' : '¡Qué guapa!';
        speak(line); toast(line, salon ? 'Այս սանրվածքը հիանալի է քեզ սազում։' : 'Շատ է սազում։', '✨');
        if (cost) reward({ xp: 10, reason: 'Compra de ropa' });
        if (salon || cost) G.lastPurchase = { type: salon ? 'salon' : 'ropa', t: Date.now() };
        G.busy = false; m.close();
      }, 'ok'));
      foot.appendChild(btn('Cancelar', 'Չեղարկել', () => { setOutfit(before); G.busy = false; m.close(); }, 'ghost small'));
      m.el.appendChild(foot);
    };
    const oldClose = m.close; m.close = (v) => { G.busy = false; oldClose(v); };
    render();
  });
}

// ============== TIENDA GENÉRICA ==============
function shopModal({ title, titleHy, items, onBuy, intro }) {
  return new Promise(res => {
    G.busy = true;
    const m = openModal({ title, titleHy, cls: 'wide', onClose: () => { G.busy = false; res(); } });
    const render = () => {
      m.el.innerHTML = intro ? `<p class="muted">${intro}</p>` : '';
      m.el.appendChild(h('div', { style: 'margin-bottom:8px' }, `💶 ${es('Tienes', 'Ունես')} <b>${Math.floor(state.money)} €</b>`));
      const grid = h('div', { class: 'stat-grid' });
      for (const it of items) {
        const have = it.have && it.have();
        const card = h('div', { class: 'card', style: 'background:#ffffff12;border-radius:16px;padding:10px;text-align:center' }, `<div style="font-size:36px">${it.icon}</div><div>${es(it.es, it.hy)}</div><div class="muted">${it.price} €</div>`);
        const b = btn(have ? (it.useLabel || '✔ Lo tienes') : 'Comprar', have ? (it.useLabelHy || 'Ունես') : 'Գնել', async () => {
          if (have) { if (it.use) { it.use(); render(); } return; }
          if (state.money < it.price) { sfx('bad'); toast('No tienes suficiente dinero.', 'Բավարար գումար չունես։', '💶'); speak('Lo siento, no tienes suficiente dinero.'); return; }
          spend(it.price, it.es); sfx('coin'); learnWord(it.es.split(' ')[0]);
          await onBuy(it); render();
        }, 'small ' + (have ? 'ghost' : 'ok'));
        card.appendChild(b); grid.appendChild(card);
      }
      m.el.appendChild(grid);
    };
    render();
  });
}

// ============== MUEBLES ==============
const FURN = [
  { id: 'lampara', es: 'Lámpara de pie', hy: 'Հատակի լամպ', icon: '🛋️', price: 45 },
  { id: 'planta', es: 'Planta grande', hy: 'Մեծ բույս', icon: '🪴', price: 25 },
  { id: 'estanteria', es: 'Estantería con libros', hy: 'Գրադարակ գրքերով', icon: '📚', price: 80 },
  { id: 'piano', es: 'Piano blanco', hy: 'Սպիտակ դաշնամուր', icon: '🎹', price: 400 },
  { id: 'acuario', es: 'Acuario', hy: 'Ակվարիում', icon: '🐠', price: 150 },
  { id: 'cuadro', es: 'Cuadro de Madrid', hy: 'Մադրիդի նկար', icon: '🖼️', price: 60 },
  { id: 'alfombra', es: 'Alfombra lila', hy: 'Յասամանագույն գորգ', icon: '🟪', price: 35 },
  { id: 'sillon', es: 'Sillón rosa', hy: 'Վարդագույն բազկաթոռ', icon: '💺', price: 120 },
];
const Mt = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
function furnitureMesh(id) {
  const g = new THREE.Group(); const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  if (id === 'lampara') { add(new THREE.CylinderGeometry(0.03, 0.03, 1.6), Mt('#c0a060', { metalness: 0.8 }), 0, 0.8, 0); add(new THREE.CylinderGeometry(0.2, 0.3, 0.35, 16, 1, true), Mt('#fff3e0', { emissive: '#ffcc80', emissiveIntensity: 0.6, side: THREE.DoubleSide }), 0, 1.65, 0); const l = new THREE.PointLight('#ffd8a8', 4, 6); l.position.y = 1.6; g.add(l); }
  if (id === 'planta') { add(new THREE.CylinderGeometry(0.3, 0.22, 0.5, 14), Mt('#e0e0e0'), 0, 0.25, 0); for (let i = 0; i < 7; i++) { const lf = add(new THREE.SphereGeometry(0.28, 8, 6), Mt('#3c8d4f', { flatShading: true }), Math.sin(i) * 0.25, 0.8 + (i % 3) * 0.25, Math.cos(i) * 0.25); lf.scale.y = 1.4; } }
  if (id === 'estanteria') { add(new THREE.BoxGeometry(2, 2, 0.4), Mt('#f5f5f5'), 0, 1, 0); for (let s = 0; s < 3; s++) for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(0.12, 0.42, 0.28), Mt(['#e57373', '#64b5f6', '#ffd54f', '#ba68c8', '#81c784'][(i + s) % 5]), -0.8 + i * 0.2, 0.4 + s * 0.6, 0.08); }
  if (id === 'piano') { add(new THREE.BoxGeometry(1.5, 1.1, 0.6), Mt('#fafafa', { roughness: 0.15 }), 0, 0.55, 0); add(new THREE.BoxGeometry(1.4, 0.04, 0.25), Mt('#111'), 0, 0.78, 0.4); }
  if (id === 'acuario') { add(new THREE.BoxGeometry(0.6, 0.8, 0.6), Mt('#795548'), 0, 0.4, 0); add(new THREE.BoxGeometry(0.58, 0.5, 1.2), new THREE.MeshPhysicalMaterial({ color: '#80deea', transparent: true, opacity: 0.45, roughness: 0.05 }), 0, 1.05, 0); for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.04, 6, 4), Mt('#ff7043', { emissive: '#ff7043', emissiveIntensity: 0.4 }), (Math.random() - 0.5) * 0.4, 0.95 + Math.random() * 0.25, (Math.random() - 0.5) * 0.9); g.rotation.y = Math.PI / 2; }
  if (id === 'cuadro') { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, '#ff9ac9'); gr.addColorStop(1, '#5e35b1'); x.fillStyle = gr; x.fillRect(0, 0, 256, 160); x.fillStyle = '#2a1a3a'; [[20, 60, 30, 100], [60, 40, 40, 120], [110, 20, 30, 140], [150, 70, 50, 90], [210, 50, 30, 110]].forEach(r => x.fillRect(...r)); x.fillStyle = '#fff'; for (let i = 0; i < 40; i++) x.fillRect(Math.random() * 256, Math.random() * 100, 2, 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; add(new THREE.BoxGeometry(1.7, 1.1, 0.05), Mt('#c9a227', { metalness: 0.7 }), 0, 0, 0); add(new THREE.PlaneGeometry(1.55, 0.95), new THREE.MeshBasicMaterial({ map: t }), 0, 0, 0.03); }
  if (id === 'alfombra') { const r = add(new THREE.CircleGeometry(1.5, 32), Mt('#b39ddb', { roughness: 1 }), 0, 0, 0); r.rotation.x = -Math.PI / 2; r.castShadow = false; }
  if (id === 'sillon') { const pk = Mt('#f48fb1', { roughness: 0.9 }); add(new THREE.BoxGeometry(1, 0.45, 0.9), pk, 0, 0.25, 0); add(new THREE.BoxGeometry(1, 0.7, 0.2), pk, 0, 0.75, -0.35); add(new THREE.BoxGeometry(0.18, 0.4, 0.9), pk, -0.45, 0.55, 0); add(new THREE.BoxGeometry(0.18, 0.4, 0.9), pk, 0.45, 0.55, 0); g.rotation.y = Math.PI / 2; }
  return g;
}
export function placeFurniture() {
  const R = G.rooms.casa; R.data.furn = R.data.furn || {};
  for (const id of state.owned.furniture) {
    if (R.data.furn[id]) continue; const s = R.data.furnitureSlots[id]; if (!s) continue;
    const m = furnitureMesh(id); m.position.set(s[0], s[1], s[2]); R.group.add(m); R.data.furn[id] = m;
  }
}

// ============== CINE ==============
const FILMS = [
  { t: 'Amor bajo la nieve', hy: 'Սեր ձյան տակ', c1: '#ff6fae', c2: '#4a148c', lines: [
    ['Era la noche de Navidad y nevaba en Madrid.', 'Սուրբ Ծննդյան գիշեր էր, և Մադրիդում ձյուն էր գալիս։'], ['Elena esperaba a su amigo en la Puerta del Sol.', 'Ելենան սպասում էր ընկերոջը Պուերտա դել Սոլում։'],
    ['—¿Dónde estás? —preguntó por teléfono.', '—Որտե՞ղ ես, —հարցրեց հեռախոսով։'], ['—Estoy en el metro. ¡Llego en cinco minutos!', '—Մետրոյում եմ։ Հինգ րոպեից կհասնեմ։'],
    ['Por fin llegó con un regalo: una bufanda rosa.', 'Վերջապես եկավ նվերով՝ վարդագույն շարֆով։'], ['Y juntos miraron el gran árbol de luces.', 'Եվ միասին նայեցին լույսերի մեծ ծառին։']],
    q: { q: '¿Qué regalo le da su amigo a Elena?', hy: 'Ի՞նչ նվեր է տալիս ընկերը Ելենային։', a: ['Una bufanda rosa', 'Un libro', 'Un gato blanco', 'Un billete de tren'] } },
  { t: 'El gato detective', hy: 'Կատու խուզարկուն', c1: '#ffd54f', c2: '#263238', lines: [
    ['En el barrio de Lavapiés vive un gato muy listo.', 'Լավապիես թաղամասում մի շատ խելացի կատու է ապրում։'], ['Se llama Bigotes y es detective.', 'Նրա անունը Բիգոտես է, և նա խուզարկու է։'],
    ['Un día, desaparecen los churros de la chocolatería.', 'Մի օր շոկոլադատնից չուրոսները անհետանում են։'], ['Bigotes busca pistas: huellas pequeñas en la nieve.', 'Բիգոտեսը հետքեր է փնտրում՝ փոքր հետքեր ձյան վրա։'],
    ['¡El ladrón es un perrito con mucha hambre!', 'Գողը մի շատ քաղցած շնիկ է։'], ['Al final, todos comparten los churros.', 'Վերջում բոլորը կիսում են չուրոսները։']],
    q: { q: '¿Qué desaparece de la chocolatería?', hy: 'Ի՞նչ է անհետանում շոկոլադատնից։', a: ['Los churros', 'El chocolate', 'Las sillas', 'El dinero'] } },
  { t: 'Viaje a las estrellas', hy: 'Ճամփորդություն դեպի աստղեր', c1: '#4fc3ff', c2: '#0d0d2b', lines: [
    ['Año 2090. La nave Esperanza sale de la Tierra.', '2090 թվական։ «Հույս» նավը մեկնում է Երկրից։'], ['La capitana se llama Sofía y tiene veinte años.', 'Նավապետի անունը Սոֆիա է, և նա քսան տարեկան է։'],
    ['—Motores listos. ¡Despegamos!', '—Շարժիչները պատրաստ են։ Թռչում ենք։'], ['Ven un planeta azul cubierto de hielo.', 'Տեսնում են սառույցով ծածկված կապույտ մոլորակ։'],
    ['Allí viven unos seres que cantan.', 'Այնտեղ ապրում են երգող էակներ։'], ['Sofía aprende su idioma y se hacen amigos.', 'Սոֆիան սովորում է նրանց լեզուն, և նրանք ընկերանում են։']],
    q: { q: '¿Cómo es el planeta que ven?', hy: 'Ինչպիսի՞ն է մոլորակը, որ տեսնում են։', a: ['Azul y cubierto de hielo', 'Rojo y caliente', 'Verde con árboles', 'Pequeño y amarillo'] } },
];
async function cinema(filmIdx) {
  const R = G.rooms.cine;
  const film = filmIdx !== undefined ? FILMS[filmIdx] : await choose('Cartelera', 'Ցուցապաստառ', FILMS.map((f, i) => ({ es: `🎬 ${f.t}`, hy: f.hy, value: i })));
  if (film === null || film === undefined) return { ok: false };
  const F = typeof film === 'number' ? FILMS[film] : film;
  if (state.money < 7) { toast('No tienes suficiente dinero.', 'Բավարար գումար չունես։', '💶'); return { ok: false }; }
  await talk(PLACES.cinemaTicket(F.t), { npc: R.data.clerk, name: 'Pablo', gender: 'm' });
  spend(7, 'Cine'); state.cineTicket = F.t; save();
  toast('Ahora entra en la sala.', 'Հիմա մտիր դահլիճ։', '🎟️');
  return { ok: true };
}
async function watchFilm() {
  const F = FILMS.find(f => f.t === state.cineTicket);
  if (!F) { toast('Necesitas una entrada. Cómprala en la taquilla.', 'Տոմս է պետք։ Գնիր տոմսարկղից։', '🎟️'); speak('Necesitas una entrada.'); return { ok: false }; }
  state.cineTicket = null; save();
  return new Promise(res => {
    G.busy = true;
    const m = openModal({ title: '🎬 ' + F.t, titleHy: F.hy, cls: 'wide', closable: false });
    m.el.innerHTML = `<canvas class="film" width="640" height="360"></canvas><div class="sub"></div><div class="subhy muted" style="text-align:center"></div>`;
    const cv = m.el.querySelector('canvas'), c = cv.getContext('2d'); const sub = m.el.querySelector('.sub'), subhy = m.el.querySelector('.subhy');
    const parts = Array.from({ length: 70 }, () => ({ x: Math.random() * 640, y: Math.random() * 360, s: 0.5 + Math.random() * 2 }));
    let li = 0, raf, t0 = performance.now();
    const draw = () => {
      const t = (performance.now() - t0) / 1000;
      const g = c.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, F.c2); g.addColorStop(1, F.c1); c.fillStyle = g; c.fillRect(0, 0, 640, 360);
      c.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 9; i++) { const hgt = 80 + (i * 37 % 120); c.fillRect(i * 74 - 10, 360 - hgt, 60, hgt); }
      c.fillStyle = '#ffffffcc'; parts.forEach(p => { p.y += p.s; p.x += Math.sin(t + p.y * 0.02) * 0.4; if (p.y > 360) p.y = -5; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 7); c.fill(); });
      // personaje
      const px = 200 + Math.sin(t * 0.4) * 120; c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(px, 250, 16, 0, 7); c.fill(); c.fillRect(px - 14, 266, 28, 50); c.fillStyle = F.c1; c.fillRect(px - 16, 270, 32, 10);
      c.fillStyle = '#fff'; c.font = 'bold 22px Georgia'; c.textAlign = 'center'; if (t < 3) c.fillText(F.t.toUpperCase(), 320, 120);
      raf = requestAnimationFrame(draw);
    };
    draw();
    const nextLine = async () => {
      if (li >= F.lines.length) { cancelAnimationFrame(raf); return quiz(); }
      const [s, hy] = F.lines[li++]; sub.innerHTML = es(s, hy); subhy.textContent = hy;
      await speak(s, { gender: li % 2 ? 'f' : 'm' }); setTimeout(nextLine, 700);
    };
    setTimeout(nextLine, 2500);
    const quiz = () => {
      const opts = [...F.q.a].sort(() => Math.random() - 0.5);
      m.el.innerHTML = `<h3>${es(F.q.q, F.q.hy)}</h3><div class="choices"></div>`; speak(F.q.q);
      const C = m.el.querySelector('.choices');
      opts.forEach(o => C.appendChild(btn(o, '', () => {
        const ok = o === F.q.a[0]; sfx(ok ? 'ok' : 'bad');
        toast(ok ? '¡Correcto! Has entendido la película.' : `No. La respuesta es: ${F.q.a[0]}`, ok ? 'Ճիշտ է։ Հասկացար ֆիլմը։' : '', ok ? '🍿' : '❌');
        reward({ xp: ok ? 40 : 15, stars: ok ? 1 : 0, reason: 'Cine: ' + F.t });
        G.busy = false; m.close(); res({ ok });
      })));
    };
  });
}

// ============== AUTOBÚS ==============
let busRide = null;
async function takeBus(stop) {
  if (busRide) return;
  const dests = BUS_STOPS.filter(s => s !== stop);
  const to = await choose('¿Adónde quieres ir en autobús?', 'Ո՞ւր ես ուզում գնալ ավտոբուսով', dests.map(s => ({ es: '🚌 ' + s.es, hy: s.hy, value: s.id })));
  if (!to) return;
  const dest = BUS_STOPS.find(s => s.id === to);
  if (state.money < 1.5) { toast('Necesitas 1,50 € para el billete.', 'Տոմսի համար պետք է 1,50 եվրո։', '💶'); return; }
  toast('El autobús llega en unos segundos…', 'Ավտոբուսը կհասնի մի քանի վայրկյանից…', '🚌');
  speak('El autobús llega en unos segundos.');
  const bus = buildBus(); G.scene.add(bus);
  // llega desde atrás por la calle
  const pts0 = route(stop.stopX, stop.stopZ, dest.stopX, dest.stopZ);
  const pts = [{ x: stop.stopX, z: stop.stopZ }, ...pts0];
  const d0x = pts[1].x - pts[0].x, d0z = pts[1].z - pts[0].z, l0 = Math.hypot(d0x, d0z) || 1;
  const startX = stop.stopX - d0x / l0 * 60, startZ = stop.stopZ - d0z / l0 * 60;
  busRide = { bus, phase: 'arrive', pts, i: 0, x: startX, z: startZ, stop, dest, speed: 10 };
  bus.position.set(startX, 0, startZ); bus.rotation.y = Math.atan2(d0x, d0z);
}
function updateBus(dt) {
  const B = busRide; if (!B) return;
  const moveTo = (tx, tz, sp) => { const dx = tx - B.x, dz = tz - B.z, d = Math.hypot(dx, dz); if (d < 0.5) return true; const s = Math.min(d, sp * dt); B.x += dx / d * s; B.z += dz / d * s; const a = Math.atan2(dx, dz); let r = a - B.bus.rotation.y; while (r > Math.PI) r -= Math.PI * 2; while (r < -Math.PI) r += Math.PI * 2; B.bus.rotation.y += r * Math.min(1, dt * 4); return false; };
  if (B.phase === 'arrive') { if (moveTo(B.stop.stopX, B.stop.stopZ, 9)) { B.phase = 'board'; sfx('door');
      (async () => {
        await talk(PLACES.busTicket(B.dest), { name: 'Conductor', gender: 'm' });
        spend(1.5, 'Billete de autobús'); getHuman().group.visible = false; G.busy = true; G.onBus = true; B.phase = 'ride'; B.i = 1;
        G.cameraOverride = (cam, dt2) => { const bx = B.bus.position.x, bz = B.bus.position.z, r = B.bus.rotation.y; cam.position.lerp(new THREE.Vector3(bx - Math.sin(r) * 16, 7, bz - Math.cos(r) * 16), 1 - Math.pow(0.01, dt2)); cam.lookAt(bx, 2, bz); };
        toast(`Próxima parada: ${B.dest.es}`, `Հաջորդ կանգառ․ ${B.dest.hy}`, '🚌'); speak(`Próxima parada: ${B.dest.es}.`);
      })();
    } }
  else if (B.phase === 'ride') {
    const p = B.pts[B.i]; if (!p) { B.phase = 'exit'; return; }
    if (moveTo(p.x, p.z, 13)) B.i++;
    P.x = B.x; P.z = B.z;
  } else if (B.phase === 'exit') {
    sfx('door'); G.cameraOverride = null; G.busy = false; G.onBus = false; getHuman().group.visible = true;
    placePlayer(B.dest.x, B.dest.z, B.dest.rot + Math.PI);
    toast(`Has llegado a la ${B.dest.es}.`, `Հասար ${B.dest.hy}։`, '🚌'); speak(`Hemos llegado a la ${B.dest.es}. ¡Que tenga un buen día!`, { gender: 'm' });
    reward({ xp: 15, reason: 'Viaje en autobús' }); G.lastBus = B.dest.id;
    B.phase = 'leave'; B.leaveT = 6;
  } else if (B.phase === 'leave') { B.leaveT -= dt; const r = B.bus.rotation.y; B.x += Math.sin(r) * 10 * dt; B.z += Math.cos(r) * 10 * dt; if (B.leaveT <= 0) { G.scene.remove(B.bus); busRide = null; return; } }
  B.bus.position.set(B.x, 0, B.z);
}

// ============== PEDIR DIRECCIONES ==============
export async function askDirections(ped, targetId) {
  const places = Object.values(LOCS).filter(l => l.id !== 'circuito');
  const L = targetId ? LOCS[targetId] : await choose('¿Qué lugar buscas?', 'Ո՞ր վայրն ես փնտրում', places.map(l => ({ es: `${l.icon} ${l.es}`, hy: l.hy, value: l.id })));
  if (!L) return { ok: false };
  const D = typeof L === 'string' ? LOCS[L] : L;
  const tx = D.center ? D.center[0] : D.x, tz = D.center ? D.center[1] : D.z;
  const pts = route(P.x, P.z, tx, tz); const ins = turnInstructions(pts);
  let prev = pts[0]; for (const t of ins) { t.blocks = Math.max(0, Math.round(Math.hypot(t.x - prev.x, t.z - prev.z) / 100) - 1); prev = t; }
  const dir = directionsText(ins, D);
  const female = ped.h.female !== false;
  const r = await talk([
    { me: [OK(`Perdone, ¿dónde está ${D.es}?`, `Ներեցեք, որտե՞ղ է ${D.hy}։`), OK(`Disculpe, ¿cómo puedo llegar a ${D.es}?`, `Ներեցեք, ինչպե՞ս կարող եմ հասնել ${D.hy}։`), NO(`¡Oye! ¡Dame ${D.es}!`, `Է՜յ։ Տուր ինձ ${D.hy}։`, { hint: { es: 'Eso no es muy educado. Usa «perdone» o «disculpe».', hy: 'Դա այնքան էլ քաղաքավարի չէ։ Օգտագործիր «perdone» կամ «disculpe»։' } })] },
    N('', pick(['Sí, claro. Mira…', 'A ver… Sí, está cerca.', '¡Ah, sí! Es muy fácil.']), 'Այո, իհարկե։ Նայիր…'),
    ...dir.map(d => N('', d.es, d.hy)),
    { me: [OK('¡Muchas gracias! Muy amable.', 'Շատ շնորհակալություն։ Շատ բարի եք։'), NO('¿Y qué?', 'Հետո՞ ինչ։'), NO('No le entiendo nada, adiós.', 'Ոչինչ չեմ հասկանում, ցտեսություն։')] },
    N('', 'De nada. ¡Feliz Navidad!', 'Չարժե։ Շնորհավոր Սուրբ Ծնունդ։'),
  ], { npc: ped, gender: female ? 'f' : 'm', name: 'Peatón' });
  G.setGPS({ x: tx, z: tz, es: D.es, hy: D.hy });
  reward({ xp: 10 + r.score * 4, reason: 'Pedir direcciones' });
  G.lastAsked = D.id;
  return { ok: true, id: D.id };
}

// ============== MERCADO NAVIDEÑO ==============
async function marketStall(stall) {
  const r = await talk(PLACES.market(stall), { name: 'Vendedor', gender: 'm' });
  const buy = await choose(`${stall.es} · ${stall.price} €`, stall.hy, [{ es: 'Comprarlo', hy: 'Գնել', value: 'si' }, { es: 'No, gracias', hy: 'Ոչ, շնորհակալություն', value: 'no' }]);
  if (buy !== 'si') return { ok: false };
  if (state.money < stall.price) { await talk([N('Vendedor', 'Lo siento, no tienes suficiente dinero.', 'Ցավում եմ, բավարար գումար չունես։', 'm')]); return { ok: false }; }
  await talk(PLACES.marketBuy(stall), { name: 'Vendedor', gender: 'm' });
  spend(stall.price, 'Mercado: ' + stall.es); state.owned.gifts.push(stall.item); save();
  reward({ xp: 15 + r.score * 3, reason: 'Mercado navideño' }); G.lastPurchase = { type: 'mercado', item: stall.item, t: Date.now() };
  if (stall.item === 'peluca') { bigToast('🤡 ' + es('¡Te has puesto la peluca de colores!', 'Դրեցիր գունավոր կեղծամը։'), es('Todo el mundo te mira y se ríe.', 'Բոլորը նայում են քեզ և ծիծաղում։')); speak('¡Qué divertida estás con esa peluca!'); }
  return { ok: true };
}

// ============== CENTRO COMERCIAL ==============
const GIFTS = [
  { id: 'perfume', es: 'Perfume de rosas', hy: 'Վարդի օծանելիք', icon: '🌸', price: 35 }, { id: 'libro', es: 'Libro de cuentos', hy: 'Հեքիաթների գիրք', icon: '📕', price: 15 },
  { id: 'taza', es: 'Taza de Madrid', hy: 'Մադրիդի բաժակ', icon: '☕', price: 8 }, { id: 'osito', es: 'Osito de peluche', hy: 'Փափուկ արջուկ', icon: '🧸', price: 20 },
  { id: 'bombones', es: 'Caja de bombones', hy: 'Շոկոլադե կոնֆետների տուփ', icon: '🍫', price: 12 }, { id: 'auriculares', es: 'Auriculares', hy: 'Ականջակալներ', icon: '🎧', price: 45 },
];
const JEWEL = [
  { k: 'acc', v: 'pendientes', es: 'Pendientes de plata', hy: 'Արծաթե ականջօղեր', icon: '💎', price: 30 }, { k: 'acc', v: 'gafas', es: 'Gafas de moda', hy: 'Նորաձև ակնոց', icon: '👓', price: 25 },
  { k: 'acc', v: 'bolso', es: 'Bolso lila', hy: 'Յասամանագույն պայուսակ', icon: '👜', price: 55 }, { k: 'hat', v: 'corona', es: 'Corona de princesa', hy: 'Արքայադստեր թագ', icon: '👑', price: 90 },
  { k: 'hat', v: 'boina', es: 'Boina francesa', hy: 'Ֆրանսիական բերետ', icon: '🧢', price: 22 }, { k: 'hat', v: 'orejeras', es: 'Orejeras blancas', hy: 'Սպիտակ ականջակալներ', icon: '🎀', price: 18 },
];
async function dealership() {
  const items = Object.entries(CAR_TYPES).map(([id, c]) => ({ id, es: c.es, hy: c.hy, icon: id === 'deportivo' ? '🏎️' : id === 'suv' ? '🚙' : id === 'electrico' ? '⚡' : '🚗', price: c.price, have: () => state.owned.cars.includes(id), useLabel: state.car === id ? '✔ Es tu coche' : 'Usar este coche', useLabelHy: 'Օգտագործել', use: () => { useCar(id); } }));
  await shopModal({ title: 'Concesionario de coches', titleHy: 'Ավտոսրահ', items, intro: es('Elige tu coche nuevo. Te lo dejamos aparcado delante del centro comercial.', 'Ընտրիր նոր մեքենադ։ Կկայանենք այն առևտրի կենտրոնի առջև։'), onBuy: async (it) => { state.owned.cars.push(it.id); save(); useCar(it.id); bigToast('🚗 ' + es('¡Enhorabuena por tu coche nuevo!', 'Շնորհավորում ենք նոր մեքենայիդ համար։'), es(it.es, it.hy)); speak('¡Enhorabuena por tu coche nuevo!'); reward({ xp: 60, stars: 2, reason: 'Coche nuevo' }); } });
}
function useCar(id) { state.car = id; save(); const L = LOCS.centro; spawnCar(id, { x: L.stopX, z: L.stopZ, h: L.side === 's' ? Math.PI / 2 : 0 }); toast('Tu coche está aparcado en la puerta.', 'Մեքենադ կայանված է մուտքի մոտ։', '🅿️'); }

// ============== SPOTS ==============
export function handleSpot(id, roomId) {
  const R = G.room;
  const run = (p) => { G.spotPromise = Promise.resolve(p).catch(e => console.error(e)); return true; };
  if (id === 'bus') return run(takeBus(roomId));
  if (id === 'ped') return run(askDirections(roomId));
  if (!R) return false;
  switch (R.id + ':' + id) {
    case 'casa:arbol': return run(decorateTree());
    case 'casa:cocina': return run((async () => { const c = await choose('¿Qué vas a cocinar?', 'Ի՞նչ ես պատրաստելու', [{ es: '🍳 Desayuno: pan con tomate', hy: 'Նախաճաշ․ հաց լոլիկով', value: 'desayuno' }, { es: '🥘 Cena: tortilla de patatas', hy: 'Ընթրիք․ կարտոֆիլով ձվածեղ', value: 'tortilla' }, { es: '☕ Chocolate caliente', hy: 'Տաք շոկոլադ', value: 'chocolate' }]); if (c) { const r = await cook(c); G.lastCooked = c; return r; } })());
    case 'casa:armario': return run(outfitShop({ cats: ['coat', 'hat', 'scarf', 'boots', 'acc', 'skirt'], title: 'Mi armario', titleHy: 'Իմ զգեստապահարանը', buy: false }));
    case 'casa:gata': return run(petCare());
    case 'casa:buscar': return run(hiddenObjects());
    case 'cafe:barra': return run((async () => { if (state.money < 4.5) { toast('No tienes suficiente dinero.', 'Բավարար գումար չունես։', '💶'); return; } const r = await talk(PLACES.cafeOrder(G.hour), { npc: R.data.barista, name: 'Lucía' }); spend(4.5, 'Chocolate con churros'); reward({ xp: 15 + r.score * 5, reason: 'Chocolatería' }); G.lastCafe = Date.now(); })());
    case 'cafe:chocolate': return run(cook('chocolate'));
    case 'cafe:mesa': return run((async () => { const r = await talk(PLACES.friend('Sara'), { name: 'Sara', gender: 'f' }); reward({ xp: 20 + r.score * 5, stars: r.score === r.total ? 1 : 0, reason: 'Hablar con una amiga' }); })());
    case 'restaurante:mesa': return run((async () => { if (state.money < 18) { toast('Necesitas 18 € para comer aquí.', 'Այստեղ ուտելու համար պետք է 18 եվրո։', '💶'); return; } const r = await talk(PLACES.restaurant(), { npc: R.data.waiter, name: 'Javier', gender: 'm' }); spend(18, 'Restaurante'); reward({ xp: 25 + r.score * 5, stars: r.score === r.total ? 1 : 0, reason: 'Restaurante' }); G.lastRestaurant = Date.now(); })());
    case 'super:lista': return run((async () => { const L = shoppingList(); await talk([N('Gayane', 'Mi lista de la compra: ' + L.list.map(p => p.es).join(', ') + '.', 'Իմ գնումների ցուցակը․ ' + L.list.map(p => p.hy).join(', ') + '։', 'f')], { name: '📝' }); })());
    case 'super:caja': return run(checkout());
    case 'boutique:vendedora': return run((async () => { await talk(PLACES.boutique(), { npc: R.data.vendor, name: 'Sofía' }); await outfitShop({ cats: ['coat', 'scarf', 'boots', 'skirt', 'hat'], title: 'Boutique Lila', titleHy: 'Լիլա բուտիկ', buy: true }); })());
    case 'boutique:probador': return run(outfitShop({ cats: ['coat', 'hat', 'scarf', 'boots', 'acc', 'skirt'], title: 'Probador', titleHy: 'Հանդերձարան', buy: false }));
    case 'salon:peluquera': return run((async () => { await talk(PLACES.salon(), { npc: R.data.stylist, name: 'Carmen' }); await outfitShop({ cats: ['hair', 'hairColor'], title: 'Salón de belleza', titleHy: 'Գեղեցկության սրահ', salon: true }); })());
    case 'estudio:profesora': return run(danceLesson());
    case 'estudio:concurso': return run(danceContest());
    case 'cine:taquilla': return run(cinema());
    case 'cine:sala': return run(watchFilm());
    case 'academia:profesor': return run(talk(PLACES.teacher(), { npc: R.data.teacher, name: 'Don Alberto', gender: 'm' }));
    case 'mascotas:veterinaria': return run((async () => { const r = await talk(PLACES.vet(), { npc: R.data.vet, name: 'Dra. Elena' }); state.pet.love = Math.min(100, state.pet.love + 20); reward({ xp: 20 + r.score * 5, reason: 'Veterinaria' }); G.lastVet = Date.now(); })());
    case 'correos:ventanilla': return run((async () => { const r = await talk(PLACES.correos(), { npc: R.data.clerk, name: 'Luis', gender: 'm' }); const gift = pick(['bufanda de lana de la abuela', 'caja de dulces armenios (gata)', 'libro de español con dibujos']); bigToast('📦 ' + es('¡Has recibido un paquete!', 'Ծանրոց ստացար։'), es(`Dentro hay: ${gift}.`, 'Ներսում նվեր կա մայրիկից։')); speak(`¡Qué sorpresa! Dentro hay: ${gift}.`); reward({ money: 20, xp: 25 + r.score * 5, stars: 1, reason: 'Paquete' }); G.lastParcel = Date.now(); })());
    case 'estacion:taquilla': return run((async () => { const r = await talk(PLACES.station(), { npc: R.data.clerk, name: 'Ana' }); reward({ xp: 25 + r.score * 5, reason: 'Estación de tren' }); G.lastTrain = Date.now(); })());
    case 'estacion:panel': return run(departureBoard());
    case 'centro:regalos': return run(shopModal({ title: 'Tienda de regalos', titleHy: 'Նվերների խանութ', items: GIFTS.map(g => ({ ...g, have: () => state.owned.gifts.includes(g.id) })), onBuy: async (g) => { state.owned.gifts.push(g.id); save(); speak(`¿Me pone ${g.es.toLowerCase()} para regalo, por favor?`); reward({ xp: 15, reason: 'Regalo' }); G.lastPurchase = { type: 'regalo', item: g.id, t: Date.now() }; } }));
    case 'centro:muebles': return run(shopModal({ title: 'Muebles y decoración', titleHy: 'Կահույք և ձևավորում', items: FURN.map(f => ({ ...f, have: () => state.owned.furniture.includes(f.id) })), intro: es('Lo llevamos a tu casa hoy mismo.', 'Այսօր իսկ կտանենք քո տուն։'), onBuy: async (f) => { state.owned.furniture.push(f.id); save(); placeFurniture(); toast('Lo tienes ya en tu casa.', 'Արդեն քո տանն է։', '🏠'); reward({ xp: 20, stars: 1, reason: 'Muebles' }); G.lastPurchase = { type: 'mueble', item: f.id, t: Date.now() }; } }));
    case 'centro:joyeria': return run(shopModal({ title: 'Joyería y accesorios', titleHy: 'Զարդեր և աքսեսուարներ', items: JEWEL.map(j => ({ ...j, have: () => state.owned.clothes.includes(j.k + ':' + j.v), useLabel: 'Ponérmelo', useLabelHy: 'Կրել', use: () => { state.outfit[j.k] = j.v; setOutfit(state.outfit); save(); toast('¡Qué bonito!', 'Ինչ գեղեցիկ է։', '✨'); } })), onBuy: async (j) => { state.owned.clothes.push(j.k + ':' + j.v); state.outfit[j.k] = j.v; setOutfit(state.outfit); save(); reward({ xp: 15, reason: 'Joyería' }); G.lastPurchase = { type: 'joya', item: j.v, t: Date.now() }; } }));
    case 'centro:concesionario': return run(dealership());
  }
  if (R.id === 'academia') return run(Promise.resolve(openAcademyGame(id)));
  return false;
}

function departureBoard() {
  return new Promise(res => {
    const rows = [['10:30', 'Toledo', '3', 'A su hora', 'Ժամանակին'], ['11:05', 'Segovia', '5', 'Retrasado', 'Ուշանում է'], ['11:40', 'Barcelona', '8', 'A su hora', 'Ժամանակին'], ['12:15', 'Sevilla', '2', 'Embarcando', 'Նստեցում'], ['12:50', 'Valencia', '6', 'Cancelado', 'Չեղարկված']];
    G.busy = true;
    const m = openModal({ title: 'Salidas · Departures', titleHy: 'Մեկնումներ', cls: 'wide', onClose: () => { G.busy = false; res(); } });
    m.el.innerHTML = `<table style="width:100%;font-family:monospace;font-size:18px;background:#000;color:#ffd54f;border-radius:12px;padding:8px"><tr style="color:#fff"><th>${es('Hora', 'Ժամ')}</th><th>${es('Destino', 'Ուղղություն')}</th><th>${es('Vía', 'Գիծ')}</th><th>${es('Estado', 'Կարգավիճակ')}</th></tr>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${es(r[3], r[4])}</td></tr>`).join('')}</table><h3 style="margin-top:12px">${es('¿De qué vía sale el tren a Barcelona?', 'Ո՞ր գծից է մեկնում Բարսելոնայի գնացքը։')}</h3><div class="choices"></div>`;
    speak('¿De qué vía sale el tren a Barcelona?');
    const C = m.el.querySelector('.choices');
    ['De la vía ocho', 'De la vía tres', 'De la vía seis'].forEach((o, i) => C.appendChild(btn(o, '', () => { const ok = i === 0; sfx(ok ? 'ok' : 'bad'); toast(ok ? '¡Correcto!' : 'No. Mira otra vez el panel.', ok ? 'Ճիշտ է։' : 'Ոչ։ Կրկին նայիր ցուցատախտակին։', ok ? '✅' : '❌'); if (ok) { reward({ xp: 15, reason: 'Panel de salidas' }); m.close(); } })));
  });
}

// ============== ACTIVIDADES AL AIRE LIBRE ==============
function outdoor() {
  const busyFree = () => !G.busy && !G.busySoft;
  const add = (o) => addInteraction({ r: 4, ...o, when: () => busyFree() && (!o.when || o.when()) });
  add({ x: () => LM.snowField.x, z: () => LM.snowField.z, es: 'Hacer un muñeco de nieve', hy: 'Ձնեմարդ սարքել', action: () => { G.lastGame = 'snowman'; snowman().then(r => G.gameDone = { id: 'snowman', ...r }); } });
  add({ x: () => LM.giantField.x, z: () => LM.giantField.z, es: 'Construir el muñeco gigante', hy: 'Հսկա ձնեմարդ կառուցել', action: () => snowman({ giant: true }).then(r => G.gameDone = { id: 'giant', ...r }) });
  add({ x: () => LM.igloo.x, z: () => LM.igloo.z + 4, es: 'Construir una casa de nieve', hy: 'Ձյունե տուն կառուցել', action: () => igloo().then(r => G.gameDone = { id: 'igloo', ...r }) });
  add({ x: () => LM.arena.x, z: () => LM.arena.z + 20, es: 'Guerra de bolas de nieve con amigos', hy: 'Ձնագնդի կռիվ ընկերների հետ', action: () => snowballFight().then(r => G.gameDone = { id: 'snowball', ...r }) });
  add({ x: () => LM.rink.entry.x, z: () => LM.rink.entry.z, es: 'Patinar sobre hielo (3 €)', hy: 'Չմշկասահել (3 եվրո)', action: () => { if (state.money < 3) { toast('Necesitas 3 €.', 'Պետք է 3 եվրո։', '💶'); return; } spend(3, 'Pista de hielo'); speak('Una entrada para la pista, por favor.'); skating().then(r => G.gameDone = { id: 'skating', ...r }); } });
  add({ x: LOCS.circuito.x, z: LOCS.circuito.z, r: 9, mode: 'car', key: 'E', es: 'Empezar la carrera (2 vueltas)', hy: 'Սկսել մրցարշավը (2 շրջան)', action: () => race().then(r => G.gameDone = { id: 'race', ...r }) });
  // vendedores del mercado
  for (const s of LM.stalls) addInteraction({ x: s.vx, z: s.vz, r: 2.6, es: `Puesto: ${s.es}`, hy: `Կրպակ․ ${s.hy}`, when: busyFree, action: () => marketStall(s) });
  // marcadores permanentes en el mapa
  for (const [x, z, c, ic] of [[LM.snowField.x, LM.snowField.z, '#e1f5fe', '⛄'], [LM.arena.x, LM.arena.z + 20, '#b3e5fc', '❄️'], [LM.rink.entry.x, LM.rink.entry.z, '#81d4fa', '⛸️'], [LM.igloo.x, LM.igloo.z + 4, '#b2ebf2', '🧊']]) {
    const m = addMarker(x, z, { color: c, mapIcon: ic, radius: 1.6 }); m.permanent = true; m.beam.scale.y = 0.25; m.beam.position.y = 4;
  }
}

// ============== APPS ==============
function tiendasApp(c) {
  const list = ['boutique', 'peluqueria', 'centro', 'super', 'chocolateria', 'restaurante', 'cine', 'estudio', 'academia', 'mascotas', 'correos', 'mercado', 'atocha'];
  c.appendChild(h('div', { class: 'muted', style: 'margin-bottom:6px' }, es('Toca un lugar para poner el GPS.', 'Հպիր վայրին՝ GPS-ը միացնելու համար։')));
  for (const id of list) { const L = LOCS[id]; const it = h('div', { class: 'ph-item' }, `<b>${L.icon} ${es(L.es, L.hy)}</b>`); it.appendChild(btn('📍 Ir', 'Գնալ', () => { setGPS(L); togglePhone(false); }, 'small')); c.appendChild(it); }
  c.appendChild(h('div', { class: 'ph-item' }, `<b>🎁 ${es('Mis regalos', 'Իմ նվերները')}</b>${state.owned.gifts.length ? state.owned.gifts.join(', ') : '—'}<br><b>🛋️ ${es('Mis muebles', 'Իմ կահույքը')}</b>${state.owned.furniture.length ? state.owned.furniture.join(', ') : '—'}<br><b>🚗 ${es('Mis coches', 'Իմ մեքենաները')}</b>${state.owned.cars.join(', ')}`));
}
function camaraApp(c) {
  c.appendChild(h('div', { class: 'ph-item' }, es('Haz fotos de los lugares bonitos de Madrid: el Palacio Real, la Puerta del Sol, el Retiro…', 'Լուսանկարիր Մադրիդի գեղեցիկ վայրերը՝ Թագավորական պալատը, Պուերտա դել Սոլը, Ռետիրոն…')));
  c.appendChild(btn('📷 Abrir la cámara', 'Բացել տեսախցիկը', () => { togglePhone(false); if (G.room) { toast('Sal a la calle para hacer fotos de Madrid.', 'Դուրս արի փողոց՝ Մադրիդը լուսանկարելու համար։', '📷'); return; } photoMode().then(r => G.gameDone = { id: 'photo', ...r }); }, 'ok'));
  const done = new Set(state.photos.map(p => p.id).filter(Boolean));
  c.appendChild(h('div', { class: 'ph-item' }, `<b>${es('Lugares fotografiados', 'Լուսանկարված վայրեր')}: ${done.size}/${LM.photoSpots.length}</b>${LM.photoSpots.map(s => (done.has(s.id) ? '✅ ' : '⬜ ') + s.es).join('<br>')}`));
}

export function initActivities() {
  addHook('onSpot', handleSpot);
  initSupermarket();
  outdoor();
  placeFurniture();
  registerApp('tiendas', tiendasApp);
  registerApp('camara', camaraApp);
  addHook('onFrame', (dt) => updateBus(dt));
  // la mascota pierde energía poco a poco
  let acc = 0; addHook('onFrame', (dt) => { acc += dt; if (acc > 60) { acc = 0; const p = state.pet; p.food = Math.max(0, p.food - 2); p.love = Math.max(0, p.love - 1); p.clean = Math.max(0, p.clean - 1); } });
}
export { outfitShop, takeBus, cinema, watchFilm, marketStall, FILMS };
