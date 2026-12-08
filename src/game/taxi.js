// Trabajo de taxista: pedidos, recogida real del pasajero, diálogos y situaciones
import * as THREE from 'three';
import { G } from './G.js';
import { LOCS, route, routeLength } from '../world/layout.js';
import { randomNPC } from '../world/human.js';
import { state, save, reward } from '../core/save.js';
import { sfx } from '../core/audio.js';
import { speak } from '../core/speech.js';
import { es } from '../core/i18n.js';
import { talk, N, R, W } from './dialogue.js';
import { toast, setObjective, btn, h, bigToast } from './ui.js';
import { addMarker, removeMarker } from './markers.js';
import { receiveMessage, registerApp, refreshApp, togglePhone } from './phone.js';
import { PASSENGERS, taxiPickupLines, taxiArrivalLines, SMALLTALK, TAXI_SITUATIONS, pick } from './content.js';

const SCENARIOS = ['normal', 'normal', 'charla', 'cambio', 'tienda', 'equivocada', 'tarde', 'bolso', 'urgente', 'urgente'];
const SC_LABEL = { normal: ['Viaje normal', 'Սովորական ուղևորություն'], charla: ['Pasajero hablador', 'Խոսկան ուղևոր'], cambio: ['Puede cambiar de destino', 'Կարող է փոխել ուղղությունը'], tienda: ['Quiere parar en una tienda', 'Ուզում է կանգնել խանութի մոտ'], equivocada: ['Dirección dudosa', 'Կասկածելի հասցե'], tarde: ['Pasajero con prisa… o tarde', 'Շտապող… կամ ուշացող ուղևոր'], bolso: ['Pasajero despistado', 'Ցրված ուղևոր'], urgente: ['⏱ ¡Con prisa! Llega a tiempo y gana +8 €', '⏱ Շտապում է։ Հասիր ժամանակին և ստացիր +8 €'] };
const locIds = () => Object.keys(LOCS).filter(k => k !== 'circuito' && k !== 'mercado');

export const taxi = { orders: [], active: null };

function newOrder() {
  const ids = locIds(); let a = pick(ids), b = pick(ids); while (b === a) b = pick(ids);
  const from = LOCS[a], to = LOCS[b]; const dist = Math.hypot(from.x - to.x, from.z - to.z);
  const p = { ...pick(PASSENGERS), seed: Math.random() };
  return { id: Math.random().toString(36).slice(2, 7), p, from, to, dist, scenario: pick(SCENARIOS), fare: Math.round(4 + dist / 55) };
}
export function refreshOrders() { while (taxi.orders.length < 3) taxi.orders.push(newOrder()); }

export function initTaxi() {
  refreshOrders();
  registerApp('taxi', renderApp);
  registerApp('taxiCount', () => taxi.active ? 0 : taxi.orders.length);
}

function renderApp(c) {
  if (taxi.active) {
    const A = taxi.active;
    c.appendChild(h('div', { class: 'ph-item dark' }, `<b>${es('Viaje en curso', 'Ընթացիկ ուղևորություն')}</b>${A.order.p.name} · ${es(A.order.from.es, A.order.from.hy)} → ${es(A.order.to.es, A.order.to.hy)}<br><small>${es(phaseText(A.phase)[0], phaseText(A.phase)[1])}</small>`));
    if (!A.special) c.appendChild(btn('Cancelar el viaje', 'Չեղարկել ուղևորությունը', () => { cancel(); refreshApp(); }, 'small bad'));
    return;
  }
  c.appendChild(h('div', { class: 'muted', style: 'margin-bottom:6px' }, es('Elige un pasajero. Ve en coche al punto de recogida y para al lado.', 'Ընտրիր ուղևոր։ Մեքենայով գնա վերցնելու կետ և կանգնիր կողքին։')));
  for (const o of taxi.orders) {
    const it = h('div', { class: 'ph-item' }, `<b>🧍 ${o.p.name} · ${o.fare} €</b>${es('Recoger en', 'Վերցնել')}: ${es(o.from.es, o.from.hy)}<br>${es('Destino', 'Նպատակակետ')}: ${es(o.to.es, o.to.hy)}<br><small>⚡ ${es(SC_LABEL[o.scenario][0], SC_LABEL[o.scenario][1])}</small>`);
    it.appendChild(btn('Aceptar', 'Ընդունել', () => { accept(o); togglePhone(false); }, 'small ok'));
    c.appendChild(it);
  }
  c.appendChild(h('div', { class: 'ph-item' }, `${es('Viajes completados', 'Ավարտված ուղևորություններ')}: <b style="display:inline">${state.taxiRides}</b>`));
}
function phaseText(p) { return { pickup: ['Ve a recoger al pasajero.', 'Գնա վերցնելու ուղևորին։'], boarding: ['El pasajero está subiendo.', 'Ուղևորը նստում է։'], ride: ['Lleva al pasajero a su destino.', 'Տար ուղևորին նպատակակետ։'], shop: ['Para en la tienda.', 'Կանգնիր խանութի մոտ։'], bag: ['Devuelve el bolso.', 'Վերադարձրու պայուսակը։'] }[p] || ['', '']; }

export function accept(o, special = null) {
  if (taxi.active) { toast('Ya tienes un pasajero.', 'Արդեն ուղևոր ունես։', '🚕'); return null; }
  taxi.orders = taxi.orders.filter(x => x !== o);
  const human = randomNPC(o.p.seed, { female: o.p.female, lod: 0 });
  human.group.position.set(o.from.x, 0.18, o.from.z); human.group.rotation.y = o.from.rot + Math.PI;
  G.scene.add(human.group);
  const A = { order: o, human, phase: 'pickup', t: 0, crashes: 0, reds: 0, score: 0, total: 0, special, events: {} };
  if (o.scenario === 'tarde') human.group.visible = false;
  A.marker = addMarker(o.from.stopX, o.from.stopZ, { color: '#ffb300', mapIcon: '🧍' });
  G.setGPS({ x: o.from.stopX, z: o.from.stopZ, es: o.from.es, hy: o.from.hy });
  setObjective(`Recoge a ${o.p.name} en ${o.from.es}`, `Վերցրու ${o.p.hyName}-ին ${o.from.hy}-ից`, es('Para el coche cerca del marcador amarillo.', 'Կանգնեցրու մեքենան դեղին նշանի մոտ։'));
  taxi.active = A;
  sfx('notify');
  if (G.mode !== 'car') toast('Sube a tu coche (F) para recoger al pasajero.', 'Նստիր մեքենադ (F)՝ ուղևորին վերցնելու համար։', '🚗');
  return A;
}

export function cancel() {
  const A = taxi.active; if (!A) return;
  G.scene.remove(A.human.group); if (A.seated) A.seated.group.removeFromParent();
  removeMarker(A.marker); G.setGPS(null); setObjective(null); taxi.active = null; refreshOrders();
  timerEl().classList.remove('show');
  if (A.resolve) A.resolve(false);
}

// Viaje especial (misiones): devuelve una promesa
export function startSpecialRide(spec) {
  return new Promise(resolve => {
    const o = { id: 'mision', p: spec.p, from: LOCS[spec.from], to: LOCS[spec.to], dist: 0, scenario: spec.scenario || 'normal', fare: spec.fare || 10 };
    o.dist = Math.hypot(o.from.x - o.to.x, o.from.z - o.to.z);
    if (taxi.active) cancel();
    const A = accept(o, spec); if (!A) return resolve(false);
    A.resolve = resolve;
  });
}

// ---------- Contrarreloj ----------
const fmtTime = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function timerEl() {
  let el = document.getElementById('taxiTimer');
  if (!el) { el = document.createElement('div'); el.id = 'taxiTimer'; document.getElementById('hud').appendChild(el); }
  return el;
}
function showTimer(A) {
  const el = timerEl();
  if (!A || A.timeLeft === undefined || A.late || !(A.phase === 'ride' || A.phase === 'shop')) { el.classList.remove('show'); return; }
  el.classList.add('show'); el.classList.toggle('hurry', A.timeLeft < 20);
  el.innerHTML = `<span>⏱</span><b>${fmtTime(A.timeLeft)}</b><small>${es('para llegar', 'հասնելու համար')}</small>`;
}
// tiempo: recorrido por las calles a ~9 m/s (≈32 km/h) + margen
function timeFor(fromX, fromZ, L, factor = 1) {
  const r = route(fromX, fromZ, L.stopX, L.stopZ);
  const len = routeLength([{ x: fromX, z: fromZ }, ...r]);
  return Math.round((len / 9 + 25) * factor);
}
function tickTimer(A, dt) {
  if (A.timeLeft === undefined || A.late || G.busy || G.paused) return;
  const prev = A.timeLeft; A.timeLeft -= dt;
  if (prev > 30 && A.timeLeft <= 30) { const l = ['¡Date prisa, por favor!', 'Աճապարիր, խնդրում եմ։']; toast(l[0], l[1], '⏱'); speak(l[0]); }
  if (prev > 10 && A.timeLeft <= 10) sfx('notify');
  if (A.timeLeft <= 0) timeUp(A);
}
async function timeUp(A) {
  A.late = true; showTimer(A);
  if (A.special && A.special.mustArrive) {
    busyEvent = true;
    await talk([N(A.order.p.name, A.special.lateLine || '¡Oh, no! Ya es demasiado tarde… No hemos llegado a tiempo.', A.special.lateLineHy || 'Օ, ոչ։ Արդեն շատ ուշ է… Ժամանակին չհասանք։', A.order.p.gender),
      { me: [R('Lo siento mucho. ¡La próxima vez llegaremos a tiempo!', 'Շատ ցավում եմ։ Հաջորդ անգամ ժամանակին կհասնենք։'), W('¡Qué bien! Me encanta llegar tarde.', 'Ինչ լավ է։ Սիրում եմ ուշանալ։')] }],
      { name: A.order.p.name, gender: A.order.p.gender });
    busyEvent = false;
    bigToast('⏱ ' + es('¡Se acabó el tiempo!', 'Ժամանակը սպառվեց։'), es('Inténtalo otra vez', 'Կրկին փորձիր'));
    const res = A.resolve; A.resolve = null; cancel(); if (res) res('late');
  } else {
    toast(`Se acabó el tiempo. ${A.order.p.name} no te dará propina.`, `Ժամանակը սպառվեց։ ${A.order.p.hyName}-ը թեյավճար չի տա։`, '⏱');
  }
}

function doorPos() {
  const ph = G.carPhys; const C = G.car.userData.car;
  const rx = -Math.cos(ph.heading), rz = Math.sin(ph.heading), fx = Math.sin(ph.heading), fz = Math.cos(ph.heading);
  return { x: ph.x + rx * (C.W / 2 + 0.7) - fx * 0.5, z: ph.z + rz * (C.W / 2 + 0.7) - fz * 0.5 };
}

function walkTo(A, tx, tz, dt, speed = 1.5) {
  const g = A.human.group; const dx = tx - g.position.x, dz = tz - g.position.z; const d = Math.hypot(dx, dz);
  if (d < 0.25) { A.human.update(dt, { mode: 'idle' }); return true; }
  const s = Math.min(d, speed * dt); g.position.x += dx / d * s; g.position.z += dz / d * s; g.position.y = 0.1;
  g.rotation.y = Math.atan2(dx, dz); A.human.update(dt, { mode: 'walk', speed });
  return false;
}

function setDoor(open) { const C = G.car.userData.car; C.doorTarget = open ? -1.1 : 0; sfx('door'); }

function seat(A, on) {
  const C = G.car.userData.car;
  if (on) {
    const s = randomNPC(A.order.p.seed, { female: A.order.p.female, lod: 0 });
    s.group.position.copy(C.rearSeat); s.group.position.y -= 0.05;
    s.update(1, { mode: 'sit' }); s.update(1, { mode: 'sit' });
    G.car.add(s.group); A.seated = s;
  } else if (A.seated) { A.seated.group.removeFromParent(); A.seated = null; }
}

async function boardDialog(A) {
  G.carFrozen = true;
  const mins = Math.max(2, Math.round(A.order.dist / 120));
  const lines = A.special?.pickupLines ? [...A.special.pickupLines] : taxiPickupLines(A.order.p, A.order.to, mins, G.hour);
  if (A.order.scenario === 'urgente' && !A.special) lines.splice(1, 0, N(A.order.p.name, '¡Por favor, rápido! Tengo mucha prisa. ¿Llegaremos a tiempo?', 'Խնդրում եմ, արագ։ Շատ եմ շտապում։ Ժամանակին կհասնե՞նք։', A.order.p.gender), { me: [R('Sí, no se preocupe. ¡Vamos rápido pero con cuidado!', 'Այո, մի անհանգստացեք։ Արագ, բայց զգույշ կգնանք։'), W('No, vamos a ir muy despacio.', 'Ոչ, շատ դանդաղ ենք գնալու։')] });
  const r = await talk(lines, { name: A.order.p.name, gender: A.order.p.gender });
  A.score += r.score; A.total += r.total;
  if (!G.belt) toast('Recuerda: ¡abróchate tú también el cinturón! (B)', 'Հիշիր․ դու էլ ամրացրու գոտիդ (B)', '🔒');
  G.carFrozen = false;
}

function startRide(A) {
  removeMarker(A.marker);
  A.phase = 'ride'; A.startDist = Math.hypot(G.carPhys.x - A.order.to.stopX, G.carPhys.z - A.order.to.stopZ);
  const tl = A.special ? A.special.timeLimit : (A.order.scenario === 'urgente' ? 'auto' : undefined);
  if (tl !== undefined && A.timeLeft === undefined) {
    A.timeLeft = tl === 'auto' ? timeFor(G.carPhys.x, G.carPhys.z, A.order.to, A.special?.timeFactor || 1) : tl; A.timeTotal = A.timeLeft;
    toast(`Tienes ${fmtTime(A.timeLeft)} minutos para llegar.`, `Հասնելու համար ունես ${fmtTime(A.timeLeft)} րոպե։`, '⏱');
    speak(`Tienes ${Math.max(1, Math.round(A.timeLeft / 60))} ${Math.round(A.timeLeft / 60) > 1 ? 'minutos' : 'minuto'}.`);
  }
  A.marker = addMarker(A.order.to.stopX, A.order.to.stopZ, { color: '#43c59e', mapIcon: '🏁' });
  G.setGPS({ x: A.order.to.stopX, z: A.order.to.stopZ, es: A.order.to.es, hy: A.order.to.hy });
  setObjective(`Lleva a ${A.order.p.name} a ${A.order.to.es}`, `Տար ${A.order.p.hyName}-ին ${A.order.to.hy}`, es('Conduce con cuidado y para en el marcador verde.', 'Վարիր զգույշ և կանգնիր կանաչ նշանի մոտ։'));
  if (G.car.userData.taxiLamp) G.car.userData.taxiLamp.material.color.set('#ff3333');
}

function changeDest(A, newId) {
  const L = LOCS[newId]; A.order.to = L; removeMarker(A.marker);
  A.marker = addMarker(L.stopX, L.stopZ, { color: '#43c59e', mapIcon: '🏁' });
  G.setGPS({ x: L.stopX, z: L.stopZ, es: L.es, hy: L.hy });
  setObjective(`Nuevo destino: ${L.es}`, `Նոր նպատակակետ՝ ${L.hy}`);
  A.order.fare += 3;
}

let busyEvent = false;

// ---------- Pasajeros en la calle que levantan la mano (🙋) ----------
const street = []; let streetT = 3;
function spawnStreet() {
  const used = new Set(street.map(s => s.order.from));
  let o = newOrder(), tries = 0;
  while ((used.has(o.from) || o.from === LOCS.casa) && tries++ < 10) o = newOrder();
  const human = randomNPC(o.p.seed, { female: o.p.female, lod: 0 });
  human.group.position.set(o.from.x, 0.18, o.from.z); human.group.rotation.y = o.from.rot + Math.PI; G.scene.add(human.group);
  const marker = addMarker(o.from.stopX, o.from.stopZ, { color: '#ffd54f', mapIcon: '🙋', radius: 1.6 });
  street.push({ order: o, human, marker, told: false });
}
function clearStreet(s) { G.scene.remove(s.human.group); removeMarker(s.marker); street.splice(street.indexOf(s), 1); }
function updateStreet(dt) {
  if (G.busy || G.paused) return;
  streetT -= dt;
  if (streetT <= 0 && street.length < 3) { streetT = 25; spawnStreet(); }
  const ph = G.carPhys, inCar = G.mode === 'car';
  for (const s of [...street]) {
    const L = s.order.from; const d = Math.hypot(ph.x - L.stopX, ph.z - L.stopZ);
    const hd = Math.hypot(ph.x - s.human.group.position.x, ph.z - s.human.group.position.z);
    if (hd < 70) { s.human.group.lookAt(ph.x, 0.18, ph.z); s.human.update(dt, { mode: inCar && hd < 50 ? 'wave' : 'idle' }); }
    if (!inCar) continue;
    if (d < 45 && !s.told) {
      s.told = true; toast(`¡${s.order.p.name} te pide un taxi! Para a su lado.`, `${s.order.p.hyName}-ը տաքսի է կանչում։ Կանգնիր նրա կողքին։`, '🙋');
      speak('¡Taxi! ¡Taxi!', { gender: s.order.p.gender });
    }
    if (d < 14 && ph.speed < 1) {
      clearStreet(s);
      sfx('notify');
      accept(s.order);
      return;
    }
  }
}
export function streetPassengers() { return street.length; }
export function updateTaxi(dt, t) {
  const A = taxi.active; G.taxiBusy = !!A;
  const C = G.car.userData.car;
  if (G.car.userData.taxiSign) G.car.userData.taxiSign.forEach(m => m.visible = !!A);
  if (C.doorTarget !== undefined && !A) C.doorPivot.rotation.y += (C.doorTarget - C.doorPivot.rotation.y) * Math.min(1, dt * 6);
  C.doorPivot.visible = Math.abs(C.doorPivot.rotation.y) > 0.03 || C.doorTarget < 0;
  if (!A) { const el = document.getElementById('taxiTimer'); if (el) el.classList.remove('show'); updateStreet(dt); return; }
  // animación de la puerta
  if (C.doorTarget !== undefined) C.doorPivot.rotation.y += (C.doorTarget - C.doorPivot.rotation.y) * Math.min(1, dt * 6);
  showTimer(A);
  if (busyEvent) return;
  if (A.phase === 'ride' || A.phase === 'shop') { tickTimer(A, dt); if (!taxi.active) return; }
  const ph = G.carPhys; const inCar = G.mode === 'car';
  const stopped = inCar && ph.speed < 1.0;
  A.t += dt;
  if (A.phase === 'pickup') {
    const d = Math.hypot(ph.x - A.order.from.stopX, ph.z - A.order.from.stopZ);
    if (A.human.group.visible) { A.human.group.lookAt(ph.x, 0.18, ph.z); A.human.update(dt, { mode: d < 40 ? 'wave' : 'idle' }); }
    if (inCar && d < 16 && stopped) {
      if (A.order.scenario === 'tarde' && !A.events.late) {
        A.events.late = true; busyEvent = true;
        receiveMessage(A.order.p.name, 'Perdone, llego tarde. Bajo en un minuto.', 'Ներեցեք, ուշանում եմ։ Մեկ րոպեից կիջնեմ։');
        setObjective('Espera al pasajero…', 'Սպասիր ուղևորին…');
        setTimeout(() => { A.human.group.visible = true; A.human.group.position.set(A.order.from.faceX, 0.1, A.order.from.faceZ); busyEvent = false; A.lateTalk = true; }, 9000);
        return;
      }
      A.phase = 'boarding'; A.sub = 'walk';
    }
  } else if (A.phase === 'boarding') {
    if (!inCar) return;
    const dp = doorPos();
    if (A.sub === 'walk') { if (walkTo(A, dp.x, dp.z, dt, A.lateTalk ? 2.6 : 1.5)) { A.sub = 'open'; setDoor(true); A.timer = 0.7; } }
    else if (A.sub === 'open') { A.timer -= dt; if (A.timer <= 0) { A.human.group.visible = false; seat(A, true); setDoor(false); A.sub = 'talk'; } }
    else if (A.sub === 'talk') {
      A.sub = 'wait'; busyEvent = true;
      (async () => {
        if (A.lateTalk) { const r = await talk(TAXI_SITUATIONS.tarde(A.order.p), { name: A.order.p.name, gender: A.order.p.gender }); A.score += r.score; A.total += r.total; }
        await boardDialog(A); startRide(A); busyEvent = false;
      })();
    }
  } else if (A.phase === 'ride' || A.phase === 'shop') {
    const tgt = A.phase === 'shop' ? A.shop : { x: A.order.to.stopX, z: A.order.to.stopZ };
    const d = Math.hypot(ph.x - tgt.x, ph.z - tgt.z);
    const prog = 1 - d / Math.max(1, A.startDist);
    if (A.seated) A.seated.update(dt, { mode: 'sit' });
    // conversación y situaciones
    if (A.phase === 'ride' && prog > 0.25 && !A.events.talk && (A.order.scenario === 'charla' || Math.random() < 0.004)) {
      A.events.talk = true; busyEvent = true;
      const st = pick(SMALLTALK);
      talk([{ ...st.q, who: A.order.p.name, gender: A.order.p.gender }, { me: st.me }, st.after ? { ...st.after, who: A.order.p.name } : null], { name: A.order.p.name, gender: A.order.p.gender })
        .then(r => { A.score += r.score; A.total += r.total; if (st.action === 'radio') import('../core/audio.js').then(m => m.playStation('flamenco')); busyEvent = false; });
      return;
    }
    if (A.phase === 'ride' && A.order.scenario === 'cambio' && prog > 0.35 && !A.events.cambio) {
      A.events.cambio = true; busyEvent = true;
      let nid = pick(locIds()); while (LOCS[nid] === A.order.to) nid = pick(locIds());
      talk(TAXI_SITUATIONS.cambio(A.order.p, LOCS[nid]), { name: A.order.p.name, gender: A.order.p.gender }).then(r => { A.score += r.score; A.total += r.total; changeDest(A, nid); A.startDist = Math.hypot(ph.x - A.order.to.stopX, ph.z - A.order.to.stopZ); busyEvent = false; });
      return;
    }
    if (A.phase === 'ride' && A.order.scenario === 'tienda' && prog > 0.2 && !A.events.tienda) {
      A.events.tienda = true; busyEvent = true;
      const shops = Object.values(LOCS).filter(l => l.shop || l.id === 'centro'); let best = shops[0], bd = 1e9;
      for (const s of shops) { const dd = Math.hypot(s.stopX - ph.x, s.stopZ - ph.z); if (dd > 40 && dd < bd) { bd = dd; best = s; } }
      talk(TAXI_SITUATIONS.tienda(A.order.p), { name: A.order.p.name, gender: A.order.p.gender }).then(r => {
        A.score += r.score; A.total += r.total; A.phase = 'shop'; A.shop = { x: best.stopX, z: best.stopZ, L: best }; removeMarker(A.marker);
        A.marker = addMarker(best.stopX, best.stopZ, { color: '#ce93d8', mapIcon: '🛍️' }); G.setGPS({ x: best.stopX, z: best.stopZ, es: best.es, hy: best.hy });
        setObjective(`Para en ${best.es}`, `Կանգնիր ${best.hy}-ի մոտ`); A.startDist = bd; busyEvent = false;
      });
      return;
    }
    if (d < 16 && stopped) {
      if (A.phase === 'shop') {
        busyEvent = true; seat(A, false); setDoor(true); setTimeout(() => setDoor(false), 800);
        setObjective('Espera unos segundos…', 'Սպասիր մի քանի վայրկյան…');
        setTimeout(async () => { setDoor(true); setTimeout(() => setDoor(false), 800); seat(A, true); const r = await talk(TAXI_SITUATIONS.tiendaVuelta(A.order.p), { name: A.order.p.name, gender: A.order.p.gender }); A.score += r.score; A.total += r.total; A.order.fare += 2; startRide(A); A.startDist = Math.hypot(ph.x - A.order.to.stopX, ph.z - A.order.to.stopZ); busyEvent = false; }, 7000);
        return;
      }
      if (A.order.scenario === 'equivocada' && !A.events.wrong) {
        A.events.wrong = true; busyEvent = true;
        let nid = pick(locIds()); while (LOCS[nid] === A.order.to) nid = pick(locIds());
        talk(TAXI_SITUATIONS.equivocada(A.order.p, LOCS[nid]), { name: A.order.p.name, gender: A.order.p.gender }).then(r => { A.score += r.score; A.total += r.total; changeDest(A, nid); A.startDist = Math.hypot(ph.x - A.order.to.stopX, ph.z - A.order.to.stopZ); busyEvent = false; });
        return;
      }
      arrive(A);
    }
  } else if (A.phase === 'exit') {
    const L = A.order.to;
    if (walkTo(A, L.x, L.z, dt)) { A.human.group.visible = false; finish(A); }
  } else if (A.phase === 'bagwait') {
    A.timer -= dt;
    if (A.timer <= 0 && !A.events.bagcall) {
      A.events.bagcall = true; busyEvent = true;
      sfx('notify');
      talk(TAXI_SITUATIONS.bolso(A.order.p), { name: A.order.p.name, gender: A.order.p.gender }).then(() => {
        busyEvent = false; A.phase = 'bag';
        A.human.group.visible = true; A.human.group.position.set(A.order.to.x, 0.18, A.order.to.z);
        A.marker = addMarker(A.order.to.stopX, A.order.to.stopZ, { color: '#ff7043', mapIcon: '👜' });
        G.setGPS({ x: A.order.to.stopX, z: A.order.to.stopZ, es: A.order.to.es, hy: A.order.to.hy });
        setObjective(`Devuelve el bolso a ${A.order.p.name}`, `Վերադարձրու պայուսակը ${A.order.p.hyName}-ին`);
      });
    }
  } else if (A.phase === 'bag') {
    const d = Math.hypot(ph.x - A.order.to.stopX, ph.z - A.order.to.stopZ);
    A.human.group.lookAt(ph.x, 0.18, ph.z); A.human.update(dt, { mode: d < 40 ? 'wave' : 'idle' });
    if (inCar && d < 16 && stopped) {
      busyEvent = true;
      talk(TAXI_SITUATIONS.bolsoEntrega(A.order.p), { name: A.order.p.name, gender: A.order.p.gender }).then(r => {
        if (A.bag) A.bag.removeFromParent();
        reward({ money: 15, xp: 25, stars: 1, reason: 'Propina: bolso devuelto' });
        busyEvent = false; A.phase = 'exit2'; removeMarker(A.marker); G.setGPS(null); setObjective(null);
        A.human.group.visible = false; G.scene.remove(A.human.group); taxi.active = null; refreshOrders();
      });
    }
  }
}

async function arrive(A) {
  busyEvent = true; G.carFrozen = true;
  const lines = A.special?.arrivalLines || taxiArrivalLines(A.order.p, A.order.fare, G.hour);
  const r = await talk(lines, { name: A.order.p.name, gender: A.order.p.gender });
  A.score += r.score; A.total += r.total;
  G.carFrozen = false;
  seat(A, false); setDoor(true); setTimeout(() => setDoor(false), 900);
  const dp = doorPos(); A.human.group.position.set(dp.x, 0.1, dp.z); A.human.group.visible = true;
  A.phase = 'exit'; removeMarker(A.marker); G.setGPS(null); setObjective(null);
  if (G.car.userData.taxiLamp) G.car.userData.taxiLamp.material.color.set('#22ff66');
  busyEvent = false;
}

function finish(A) {
  const pct = A.total ? A.score / A.total : 1;
  const starsN = Math.max(1, Math.min(5, Math.round(1 + pct * 4)));
  let tip = Math.round(pct * 4);
  if (A.timeLeft !== undefined) {
    if (A.late) tip = 0;
    else { tip += A.special?.timeBonus ?? 8; toast(`¡Has llegado a tiempo! Te sobraban ${fmtTime(A.timeLeft)}.`, `Ժամանակին հասար։ Մնացել էր ${fmtTime(A.timeLeft)}։`, '⏱'); }
  }
  state.taxiRides++;
  reward({ money: A.order.fare + tip, xp: 20 + A.score * 5, stars: starsN >= 5 ? 1 : 0, reason: 'Taxi: ' + A.order.p.name });
  bigToast('🚕 ' + es('¡Viaje completado!', 'Ուղևորությունն ավարտված է։'), '★'.repeat(starsN) + '☆'.repeat(5 - starsN) + ` · ${A.order.fare + tip} €`);
  receiveMessage('Taxi Madrid', `${A.order.p.name} te ha valorado con ${starsN} estrellas.`, `${A.order.p.hyName}-ը քեզ գնահատել է ${starsN} աստղով։`);
  G.scene.remove(A.human.group);
  if (A.order.scenario === 'bolso' && !A.special) {
    // se olvida el bolso en el asiento trasero
    const C = G.car.userData.car;
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.12), new THREE.MeshStandardMaterial({ color: '#8e2b55' }));
    bag.position.copy(C.rearSeat); bag.position.y += 0.15; G.car.add(bag); A.bag = bag;
    A.phase = 'bagwait'; A.timer = 14; G.scene.add(A.human.group); A.human.group.visible = false;
    return;
  }
  taxi.active = null; refreshOrders(); save();
  if (A.resolve) A.resolve(true);
}
