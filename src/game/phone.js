// Smartphone virtual de Gayane
import { es } from '../core/i18n.js';
import { state, save, level, ACHIEVEMENTS, emit } from '../core/save.js';
import { WORDS, lookupWord } from '../core/dict.js';
import { speak } from '../core/speech.js';
import { sfx, STATIONS, playStation, currentStation } from '../core/audio.js';
import { LOCS, route, BUS_STOPS } from '../world/layout.js';
import { G } from './G.js';
import { MAP, toast, h, btn, clockText } from './ui.js';
import { talk } from './dialogue.js';
import { CALLS } from './content.js';

const APPS = [
  { id: 'mensajes', es: 'Mensajes', hy: 'Հաղորդագրություններ', icon: '💬', bg: '#43c59e' },
  { id: 'llamadas', es: 'Llamadas', hy: 'Զանգեր', icon: '📞', bg: '#4caf50' },
  { id: 'mapas', es: 'Mapas', hy: 'Քարտեզներ', icon: '🗺️', bg: '#42a5f5' },
  { id: 'musica', es: 'Música', hy: 'Երաժշտություն', icon: '🎵', bg: '#ec407a' },
  { id: 'camara', es: 'Cámara', hy: 'Տեսախցիկ', icon: '📷', bg: '#546e7a' },
  { id: 'taxi', es: 'Taxi', hy: 'Տաքսի', icon: '🚕', bg: '#ffb300' },
  { id: 'misiones', es: 'Misiones', hy: 'Առաքելություններ', icon: '⭐', bg: '#8f6bff' },
  { id: 'tiendas', es: 'Tiendas', hy: 'Խանութներ', icon: '🛍️', bg: '#ab47bc' },
  { id: 'tiempo', es: 'El tiempo', hy: 'Եղանակ', icon: '❄️', bg: '#29b6f6' },
  { id: 'banco', es: 'Banco', hy: 'Բանկ', icon: '💶', bg: '#26a69a' },
  { id: 'diccionario', es: 'Diccionario', hy: 'Բառարան', icon: '📖', bg: '#ef5350' },
  { id: 'perfil', es: 'Perfil', hy: 'Պրոֆիլ', icon: '👤', bg: '#7e57c2' },
  { id: 'agenda', es: 'Agenda', hy: 'Օրացույց', icon: '🗓️', bg: '#ff7043' },
  { id: 'galeria', es: 'Galería', hy: 'Պատկերասրահ', icon: '🖼️', bg: '#5c6bc0' },
  { id: 'ajustes', es: 'Ajustes', hy: 'Կարգավորումներ', icon: '⚙️', bg: '#78909c' },
];

const ext = {}; // apps externas (taxi, misiones, tiendas, cámara, ajustes) registradas por otros módulos
export function registerApp(id, fn) { ext[id] = fn; }

let el, screen, body, open = false, current = null;
export function initPhone() {
  el = document.getElementById('phone');
  el.innerHTML = `<div class="ph-screen"><div class="ph-notch"></div><div class="ph-status"><span class="ph-time"></span><span>📶 🔋</span></div><div class="ph-body"></div><div class="ph-home"><i></i></div></div>`;
  screen = el.querySelector('.ph-screen'); body = el.querySelector('.ph-body');
  el.querySelector('.ph-home i').onclick = () => { if (current) home(); else togglePhone(false); };
  document.getElementById('btnPhone').onclick = () => togglePhone();
  window.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.code === 'KeyP' || e.code === 'Tab') { e.preventDefault(); togglePhone(); } if (e.code === 'KeyM') { togglePhone(true); openApp('mapas'); } });
  el.addEventListener('pointerdown', e => e.stopPropagation());
  setInterval(() => { const t = el.querySelector('.ph-time'); if (t) t.textContent = clockText(G.hour); }, 1000);
  home();
}
export function phoneOpen() { return open; }
export function togglePhone(v) {
  open = v === undefined ? !open : v;
  el.classList.toggle('show', open);
  if (open) { sfx('click'); if (!current) home(); }
}

function unread() { return state.messages.filter(m => !m.read).length; }
export function home() {
  current = null;
  body.innerHTML = `<div class="center" style="margin-top:8px;font-size:44px;font-weight:700">${clockText(G.hour)}</div><div class="center muted">${es('Día', 'Օր')} ${state.day} · ${es('Madrid', 'Մադրիդ')} ❄️ -2°C</div><div class="ph-apps"></div>`;
  const grid = body.querySelector('.ph-apps');
  for (const a of APPS) {
    const b = h('button', { class: 'ph-app' }, `<span class="ai" style="background:${a.bg}">${a.icon}</span>${es(a.es, a.hy)}`);
    if (a.id === 'mensajes' && unread()) b.appendChild(h('span', { class: 'badge' }, unread()));
    if (a.id === 'taxi' && ext.taxiCount && ext.taxiCount()) b.appendChild(h('span', { class: 'badge' }, ext.taxiCount()));
    b.onclick = () => openApp(a.id);
    grid.appendChild(b);
  }
}

function header(a) {
  const hd = h('div', { class: 'ph-head' }, `<button>‹</button><span>${a.icon} ${es(a.es, a.hy)}</span>`);
  hd.querySelector('button').onclick = home; return hd;
}

export function openApp(id) {
  const a = APPS.find(x => x.id === id); if (!a) return;
  togglePhone(true);
  current = id; body.innerHTML = ''; body.appendChild(header(a));
  const c = h('div'); body.appendChild(c);
  sfx('click');
  const fn = APP_FNS[id] || ext[id];
  if (fn) fn(c); else c.innerHTML = '…';
}
export function refreshApp() { if (current) openApp(current); else home(); }

// ---- Mensajes ----
export function receiveMessage(from, esTxt, hyTxt, opts = {}) {
  state.messages.unshift({ from, es: esTxt, hy: hyTxt, h: G.hour, d: state.day, read: false, ...opts });
  state.messages.length = Math.min(state.messages.length, 50);
  save(); sfx('notify');
  toast(`${from}: ${esTxt}`, hyTxt, '💬', 5000);
  if (!open) document.getElementById('btnPhone').classList.add('blink');
  if (current === 'mensajes') openApp('mensajes'); else if (!current && open) home();
}

const APP_FNS = {
  mensajes(c) {
    document.getElementById('btnPhone').classList.remove('blink');
    if (!state.messages.length) c.innerHTML = `<div class="ph-item">${es('No tienes mensajes.', 'Հաղորդագրություններ չունես։')}</div>`;
    for (const m of state.messages) {
      m.read = true;
      const it = h('div', { class: 'ph-item' }, `<b>${m.from} <span class="muted">· ${clockText(m.h)}</span></b>${es(m.es, m.hy)}`);
      const say = h('button', { class: 'btn small ghost' }, '🔊'); say.onclick = () => speak(m.es); it.appendChild(say);
      c.appendChild(it);
    }
    save();
  },
  llamadas(c) {
    const contacts = [['Mamá', 'mama', '👩'], ['Lucía (Chocolatería)', 'lucia', '☕'], ['Central de Taxis', 'taxi', '🚕'], ['Carmen Vega (Baile)', 'carmen', '💃'], ['Don Alberto (Academia)', 'alberto', '🎓']];
    for (const [name, id, ic] of contacts) {
      const it = h('div', { class: 'ph-item row' }, `<span style="font-size:26px">${ic}</span><b style="flex:1">${name}</b>`);
      const b = btn('Llamar', 'Զանգել', () => call(id, name), 'small ok'); it.appendChild(b); c.appendChild(it);
    }
  },
  mapas(c) {
    const cv = h('canvas', { class: 'ph-map', width: 300, height: 400 }); c.appendChild(cv);
    const g = cv.getContext('2d'); const W = MAP.x1 - MAP.x0, H = MAP.z1 - MAP.z0; const sc = Math.min(300 / W, 400 / H);
    g.drawImage(MAP.canvas, 0, 0, W * sc, H * sc);
    g.font = '15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const locs = Object.values(LOCS);
    for (const L of locs) { const [x, z] = L.center || [L.x, L.z]; g.fillText(L.icon, (x - MAP.x0) * sc, (z - MAP.z0) * sc); }
    const pp = G.mode === 'car' ? { x: G.carPhys.x, z: G.carPhys.z } : G.playerPos();
    g.fillStyle = '#ff2d8a'; g.beginPath(); g.arc((pp.x - MAP.x0) * sc, (pp.z - MAP.z0) * sc, 6, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    cv.onclick = (e) => {
      const r = cv.getBoundingClientRect(); const x = (e.clientX - r.left) * (300 / r.width) / sc + MAP.x0, z = (e.clientY - r.top) * (400 / r.height) / sc + MAP.z0;
      let best = null, bd = 60; for (const L of locs) { const [lx, lz] = L.center || [L.x, L.z]; const d = Math.hypot(lx - x, lz - z); if (d < bd) { bd = d; best = L; } }
      if (best) { setGPS(best); }
    };
    c.appendChild(h('div', { class: 'muted', style: 'margin:6px 0' }, es('Toca un lugar para poner el GPS.', 'Հպիր վայրին՝ GPS-ը միացնելու համար։')));
    for (const L of locs) { const it = h('div', { class: 'ph-item row' }, `<span>${L.icon}</span><span style="flex:1">${es(L.es, L.hy)}</span>`); it.appendChild(btn('GPS', 'GPS', () => setGPS(L), 'small')); c.appendChild(it); }
    if (G.gps) c.prepend(btn('✕ Quitar el GPS', 'Անջատել GPS-ը', () => { G.setGPS(null); refreshApp(); }, 'small bad'));
  },
  musica(c) {
    const cur = currentStation();
    for (const [id, st] of Object.entries(STATIONS)) {
      const it = h('div', { class: 'ph-item row' + (cur === id ? ' dark' : '') }, `<span style="font-size:22px">${cur === id ? '🔊' : '🎶'}</span><span style="flex:1">${es(st.name, st.hy)}<br><small>${st.bpm} BPM</small></span>`);
      it.appendChild(btn(cur === id ? 'Parar' : 'Escuchar', cur === id ? 'Կանգնեցնել' : 'Լսել', () => { playStation(cur === id ? null : id); refreshApp(); }, 'small'));
      c.appendChild(it);
    }
    c.appendChild(h('div', { class: 'muted' }, es('En el coche, pulsa R para cambiar de emisora.', 'Մեքենայում սեղմիր R՝ ռադիոկայանը փոխելու համար։')));
  },
  tiempo(c) {
    const now = G.env.intensity;
    const days = [['Hoy', 'Այսօր', '🌨️', 'Nieve', 'Ձյուն', -2, 3], ['Mañana', 'Վաղը', '❄️', 'Mucha nieve', 'Շատ ձյուն', -4, 1], ['Pasado mañana', 'Վաղը չէ մյուս օրը', '🌤️', 'Sol y nubes', 'Արև և ամպեր', -1, 6], ['Jueves', 'Հինգշաբթի', '☁️', 'Nublado', 'Ամպամած', 0, 5], ['Viernes', 'Ուրբաթ', '🌨️', 'Nieve débil', 'Թույլ ձյուն', -3, 2]];
    c.appendChild(h('div', { class: 'ph-item dark center' }, `<div style="font-size:54px">🌨️</div><div class="big">-2°C</div>${es('Madrid: está nevando.', 'Մադրիդ․ ձյուն է գալիս։')}<br><small>${es('Sensación térmica: -6°C. Viento: 12 km/h.', 'Զգացվում է՝ -6°C։ Քամի՝ 12 կմ/ժ։')}</small>`));
    for (const d of days) c.appendChild(h('div', { class: 'ph-item row' }, `<b style="flex:1">${es(d[0], d[1])}</b><span>${d[2]} ${es(d[3], d[4])}</span><span>${d[5]}° / ${d[6]}°</span>`));
    const row = h('div', { class: 'row' });
    row.appendChild(btn('Menos nieve', 'Ավելի քիչ ձյուն', () => { G.env.intensity = Math.max(0, G.env.intensity - 0.25); toast('La nieve cae más despacio.', 'Ձյունն ավելի քիչ է գալիս։', '🌤️'); }, 'small ghost'));
    row.appendChild(btn('Más nieve', 'Ավելի շատ ձյուն', () => { G.env.intensity = Math.min(1, G.env.intensity + 0.25); toast('¡Está nevando mucho!', 'Շատ ձյուն է գալիս։', '🌨️'); }, 'small'));
    c.appendChild(row);
    c.appendChild(h('div', { class: 'ph-item' }, es('Consejo: con nieve, conduce despacio y frena con tiempo.', 'Խորհուրդ․ ձյան ժամանակ վարիր դանդաղ և արգելակիր ժամանակին։')));
  },
  banco(c) {
    c.appendChild(h('div', { class: 'ph-item dark center' }, `${es('Saldo disponible', 'Հասանելի մնացորդ')}<div style="font-size:40px;font-weight:700">${state.money.toFixed(2)} €</div>${es('Banco de Madrid · Cuenta de Gayane', 'Մադրիդի բանկ · Գայանեի հաշիվ')}`));
    c.appendChild(h('div', { class: 'muted', style: 'margin:8px 0' }, es('Últimos movimientos', 'Վերջին գործարքները')));
    if (!state.tx.length) c.appendChild(h('div', { class: 'ph-item' }, es('Todavía no hay movimientos.', 'Դեռ գործարքներ չկան։')));
    for (const t of state.tx) c.appendChild(h('div', { class: 'ph-item row' }, `<span style="flex:1">${t.es}<br><small>${es('Día', 'Օր')} ${t.d} · ${clockText(t.h)}</small></span><b style="color:${t.amount > 0 ? '#b9ffd9' : '#ffc1c1'}">${t.amount > 0 ? '+' : ''}${t.amount.toFixed(2)} €</b>`));
  },
  diccionario(c) {
    const inp = h('input', { type: 'text', placeholder: 'Buscar palabra… / Որոնել բառ…' }); c.appendChild(inp);
    const list = h('div', { style: 'margin-top:8px' }); c.appendChild(list);
    const render = () => {
      const q = inp.value.trim().toLowerCase(); list.innerHTML = '';
      let entries;
      if (!q) { entries = Object.keys(state.learned).sort().map(w => [w, lookupWord(w) || '—']); list.appendChild(h('div', { class: 'muted' }, es(`Has aprendido ${entries.length} palabras.`, `Սովորել ես ${entries.length} բառ։`))); }
      else entries = [...WORDS].filter(([k, v]) => k.includes(q) || v.toLowerCase().includes(q)).slice(0, 60);
      for (const [k, v] of entries.slice(0, 120)) {
        const it = h('div', { class: 'ph-item row' }, `<b style="flex:1;margin:0">${k}</b><span>${v}</span>`);
        const s = h('button', { class: 'btn small ghost' }, '🔊'); s.onclick = () => speak(k); it.appendChild(s); list.appendChild(it);
      }
    };
    inp.oninput = render; render();
  },
  perfil(c) {
    const words = Object.keys(state.learned).length;
    c.appendChild(h('div', { class: 'ph-item dark center' }, `<div style="font-size:48px">👩🏻‍🦰</div><div class="big">Gayane</div>${es('Nivel', 'Մակարդակ')} ${level()} · ${state.xp} XP`));
    const grid = h('div', { class: 'stat-grid' });
    [[words, 'Palabras aprendidas', 'Սովորած բառեր'], [state.missionsDone.length, 'Misiones', 'Առաքելություններ'], [state.taxiRides, 'Viajes en taxi', 'Տաքսու ուղևորություններ'], [state.stars, 'Estrellas', 'Աստղեր'], [state.correct, 'Respuestas correctas', 'Ճիշտ պատասխաններ'], [state.photos.length, 'Fotos', 'Լուսանկարներ']].forEach(([n, e, hy]) => grid.appendChild(h('div', { class: 'card' }, `<b>${n}</b>${es(e, hy)}`)));
    c.appendChild(grid);
    c.appendChild(h('div', { class: 'muted', style: 'margin:10px 0 6px' }, es('Logros', 'Նվաճումներ')));
    for (const a of ACHIEVEMENTS) { const got = state.achievements.includes(a.id); c.appendChild(h('div', { class: 'ph-item row' + (got ? ' dark' : '') }, `<span style="font-size:22px">${got ? '🏆' : '🔒'}</span><span style="flex:1">${es(a.es, a.hy)}<br><small>${es(a.desc[0], a.desc[1])}</small></span>`)); }
  },
  agenda(c) {
    c.appendChild(h('div', { class: 'muted' }, es('Planifica tu día: elige qué vas a hacer y a qué hora.', 'Պլանավորիր օրդ․ ընտրիր ինչ ես անելու և ժամը քանիսին։')));
    const plan = state.plan || (state.plan = []);
    const acts = [['Desayunar en casa', 'Նախաճաշել տանը', 'casa'], ['Trabajar con el taxi', 'Աշխատել տաքսիով', null], ['Ir a clase de baile', 'Գնալ պարի դասի', 'estudio'], ['Estudiar en la Academia', 'Սովորել Ակադեմիայում', 'academia'], ['Patinar sobre hielo', 'Չմշկասահել', 'pista'], ['Tomar chocolate con una amiga', 'Շոկոլադ խմել ընկերուհու հետ', 'chocolateria'], ['Hacer la compra', 'Գնումներ անել', 'super'], ['Ir al cine', 'Գնալ կինո', 'cine'], ['Pasear por el Retiro', 'Զբոսնել Ռետիրոյում', 'retiro']];
    const hours = ['09:00', '11:00', '13:00', '16:00', '18:00', '20:00'];
    const sel = h('select'); acts.forEach((a, i) => sel.appendChild(h('option', { value: i }, a[0])));
    const hs = h('select'); hours.forEach(x => hs.appendChild(h('option', { value: x }, x)));
    const row = h('div', { class: 'row', style: 'margin:8px 0' }); row.appendChild(hs); row.appendChild(sel);
    row.appendChild(btn('Añadir', 'Ավելացնել', () => { plan.push({ h: hs.value, i: +sel.value }); plan.sort((a, b) => a.h.localeCompare(b.h)); save(); refreshApp(); }, 'small'));
    c.appendChild(row);
    plan.forEach((p, k) => {
      const a = acts[p.i]; const it = h('div', { class: 'ph-item row' }, `<b style="margin:0">${p.h}</b><span style="flex:1">${es((k === 0 ? 'Primero, ' : k === plan.length - 1 ? 'Al final, ' : 'Después, ') + a[0].toLowerCase() + '.', a[1])}</span>`);
      if (a[2]) it.appendChild(btn('GPS', 'GPS', () => setGPS(LOCS[a[2]]), 'small'));
      it.appendChild(btn('✕', 'Ջնջել', () => { plan.splice(k, 1); save(); refreshApp(); }, 'small ghost'));
      c.appendChild(it);
    });
    if (plan.length >= 3 && !state.planRewarded) { c.appendChild(btn('✔ Mi plan está listo', 'Իմ պլանը պատրաստ է', () => { state.planRewarded = true; import('../core/save.js').then(m => m.reward({ xp: 30, stars: 1, reason: 'Agenda' })); refreshApp(); }, 'ok')); }
  },
  galeria(c) {
    if (!state.photos.length) c.appendChild(h('div', { class: 'ph-item' }, es('Todavía no tienes fotos. Usa la Cámara.', 'Դեռ լուսանկարներ չունես։ Օգտագործիր Տեսախցիկը։')));
    for (const p of state.photos.slice().reverse()) { const it = h('div', { class: 'ph-item' }, `<img src="${p.img}" style="width:100%;border-radius:12px"><div>${es(p.es || 'Foto', p.hy || 'Լուսանկար')}</div>`); c.appendChild(it); }
  },
};

export function setGPS(L) {
  if (!L) { G.setGPS(null); return; }
  const [x, z] = L.center ? [L.x, L.z] : [L.x, L.z];
  G.setGPS({ x, z, es: L.es, hy: L.hy });
  toast('GPS: ' + L.es, 'GPS․ ' + L.hy, '📍', 2500);
  refreshApp();
}

export async function call(id, name) {
  togglePhone(false);
  sfx('notify');
  if (CALLS[id]) { const r = await talk(CALLS[id], { name, gender: 'f' }); if (r.score === r.total) import('../core/save.js').then(m => m.reward({ xp: 15, reason: 'Llamada' })); }
  else if (id === 'taxi') await talk([{ who: 'Central', es: 'Central de Taxis, ¿dígame?', hy: 'Տաքսիների կենտրոն, լսում եմ։', gender: 'm' }, { me: [{ es: '¿Hay pasajeros esperando?', hy: 'Ուղևորներ սպասո՞ւմ են։', ok: true }, { es: 'Quiero una pizza.', hy: 'Պիցցա եմ ուզում։', ok: false }] }, { who: 'Central', es: 'Sí, mira la aplicación Taxi de tu móvil. ¡Buen trabajo!', hy: 'Այո, նայիր հեռախոսիդ Տաքսի հավելվածը։ Լավ աշխատանք։', gender: 'm' }], { name: 'Central', gender: 'm' });
  else if (id === 'carmen') await talk([{ who: 'Carmen', es: '¡Hola, Gayane! ¿Vienes hoy al estudio? Tenemos clase de flamenco.', hy: 'Բարև, Գայանե։ Այսօր գալի՞ս ես ստուդիա։ Ֆլամենկոյի դաս ունենք։' }, { me: [{ es: '¡Sí! Voy ahora mismo.', hy: 'Այո։ Հենց հիմա գալիս եմ։', ok: true }, { es: 'No, estoy nadando en el hielo.', hy: 'Ոչ, սառույցի վրա լողում եմ։', ok: false }] }, { who: 'Carmen', es: '¡Genial! El estudio está en la Gran Vía.', hy: 'Հիանալի։ Ստուդիան Գրան Վիայում է։' }], { name: 'Carmen', gender: 'f' });
  else if (id === 'alberto') await talk([{ who: 'Don Alberto', es: 'Hola, Gayane. ¿Cómo van tus estudios de español?', hy: 'Բարև, Գայանե։ Ինչպե՞ս են ընթանում իսպաներենի ուսումդ։', gender: 'm' }, { me: [{ es: 'Muy bien, cada día aprendo palabras nuevas.', hy: 'Շատ լավ, ամեն օր նոր բառեր եմ սովորում։', ok: true }, { es: 'Muy bien, cada día como palabras.', hy: 'Շատ լավ, ամեն օր բառեր եմ ուտում։', ok: false }] }, { who: 'Don Alberto', es: '¡Estupendo! Ven a la Academia cuando quieras.', hy: 'Հրաշալի է։ Արի Ակադեմիա, երբ ուզես։', gender: 'm' }], { name: 'Don Alberto', gender: 'm' });
}
