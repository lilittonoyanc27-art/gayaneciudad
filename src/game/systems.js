// Pegamento: inicializa todos los sistemas del juego, GPS, ajustes y actualización por fotograma
import * as THREE from 'three';
import { G, addHook, runHooks } from './G.js';
import { es } from '../core/i18n.js';
import { speak, speechSettings } from '../core/speech.js';
import { sfx, setVolumes, playStation, currentStation, STATIONS } from '../core/audio.js';
import { state, save, saveNow, reset } from '../core/save.js';
import { pressed } from '../core/input.js';
import { route, turnInstructions } from '../world/layout.js';
import { playerPos, playerState as P, CAM_VIEWS, setCamView } from './player.js';
import { toast, btn, h, openModal, modalOpen, closeAllModals, askConfirm, setCircuitPath, drawStaticMap, MAP } from './ui.js';
import { initPhone, openApp, togglePhone, phoneOpen, registerApp } from './phone.js';
import { initTaxi, updateTaxi } from './taxi.js';
import { animateMarkers } from './markers.js';
import { buildCircuit } from './minigames.js';
import { initActivities } from './activities.js';
import { initMissions } from './missions.js';

// ---------- GPS ----------
let gpsT = 0, lastInstrI = -1;
function setGPS(target) {
  if (!target) { G.gps = null; G.gpsInstr = null; return; }
  G.gps = { ...target, route: [] }; lastInstrI = -1; gpsT = 0; recalcGPS();
}
function recalcGPS() {
  if (!G.gps) return;
  const p = playerPos();
  const r = route(p.x, p.z, G.gps.x, G.gps.z);
  G.gps.route = [{ x: p.x, z: p.z }, ...r];
  G.gps.instr = turnInstructions(G.gps.route);
}
function updateGPS(dt) {
  if (!G.gps || G.room) return;
  gpsT += dt; if (gpsT > 1.5) { gpsT = 0; recalcGPS(); }
  const p = playerPos(); const d = Math.hypot(p.x - G.gps.x, p.z - G.gps.z);
  const next = (G.gps.instr || [])[0];
  if (d < 25) { G.gpsInstr = `${G.gps.es}: ${Math.round(d)} m`; if (G.mode === 'car' && lastInstrI !== 'llegada' && d < 18) { lastInstrI = 'llegada'; if (state.settings.voice) speak('Ha llegado a su destino.'); } return; }
  if (next) {
    const dn = Math.hypot(p.x - next.x, p.z - next.z);
    G.gpsInstr = `${next.dir === 'derecha' ? '➡ Gira a la derecha' : '⬅ Gira a la izquierda'} · ${Math.round(dn)} m`;
    const key = Math.round(next.x) + ',' + Math.round(next.z) + next.dir;
    if (G.mode === 'car' && dn < 60 && dn > 15 && lastInstrI !== key) { lastInstrI = key; speak(`En ${Math.round(dn / 10) * 10} metros, gire a la ${next.dir}.`, { gender: 'f' }); toast(`Gira a la ${next.dir}`, next.dir === 'derecha' ? 'Թեքվիր աջ' : 'Թեքվիր ձախ', next.dir === 'derecha' ? '➡️' : '⬅️', 2500); }
  } else G.gpsInstr = `⬆ Sigue recto · ${Math.round(d)} m`;
}

// ---------- Ajustes ----------
// Elegir el lado de la cámara
export function openCamPicker() {
  const m = openModal({ title: 'Cámara', titleHy: 'Տեսախցիկ', cls: 'side', onClose: () => { G.busy = false; } });
  G.busy = true;
  m.el.appendChild(h('div', { class: 'muted', style: 'margin-bottom:8px' }, es('Elige desde qué lado quieres mirar. También puedes pulsar V para cambiar.', 'Ընտրիր, թե որ կողմից ես ուզում նայել։ Կարող ես նաև սեղմել V՝ փոխելու համար։')));
  const grid = h('div', { class: 'cam-grid' });
  const views = [...CAM_VIEWS]; if (G.mode === 'car') views.push({ id: 'interior', es: 'Desde dentro', hy: 'Ներսից', icon: '🚘' });
  const cur = G.mode === 'car' && G.camMode === 'interior' ? 'interior' : (G.camView || 'atras');
  for (const V of views) {
    const b = h('button', { class: 'cam-opt' + (V.id === cur ? ' sel' : '') }, `<span>${V.icon}</span>${es(V.es, V.hy)}`);
    b.onclick = () => { setCamView(V.id); state.settings.camView = V.id === 'interior' ? (G.camView || 'atras') : V.id; save(); m.close(); };
    grid.appendChild(b);
  }
  m.el.appendChild(grid);
}

// Volver al menú principal: guarda la partida y recarga en la pantalla de título
export async function exitToMenu() {
  closeAllModals();
  if (!(await askConfirm('¿Volver al menú principal? Tu partida se guardará.', 'Վերադառնա՞լ գլխավոր մենյու։ Խաղը կպահպանվի։'))) return;
  const p = playerPos();
  state.pos = { x: p.x, z: p.z }; state.roomId = G.room ? G.room.id : null;
  saveNow(); location.reload();
}

export function openSettings() {
  const m = openModal({ title: 'Ajustes', titleHy: 'Կարգավորումներ', onClose: () => { G.busy = false; } });
  G.busy = !G.paused;
  const S = state.settings;
  const row = (labelEs, labelHy, opts, cur, onPick) => {
    const r = h('div', { class: 'opt-row' }, `<div class="lbl">${es(labelEs, labelHy)}</div>`); const o = h('div', { class: 'opts' });
    for (const [v, e, hy] of opts) { const b = h('button', { class: 'o' + (cur === v ? ' sel' : '') }, es(e, hy)); b.onclick = () => { onPick(v); o.querySelectorAll('.o').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sfx('click'); save(); }; o.appendChild(b); }
    r.appendChild(o); return r;
  };
  m.el.appendChild(row('Calidad gráfica', 'Գրաֆիկայի որակ', [['auto', 'Automática', 'Ավտոմատ'], ['low', 'Baja', 'Ցածր'], ['medium', 'Media', 'Միջին'], ['high', 'Alta', 'Բարձր']], S.quality, v => { S.quality = v; saveNow(); toast('Se aplicará al recargar.', 'Կկիրառվի վերաբեռնելիս։', '🔄'); m.el.querySelector('.reload').style.display = ''; }));
  const rl = btn('🔄 Recargar ahora', 'Վերաբեռնել հիմա', () => { saveNow(); location.reload(); }, 'small reload'); rl.style.display = 'none'; m.el.appendChild(rl);
  const vol = (k, e, hy) => { const r = h('div', { class: 'opt-row' }, `<div class="lbl">${es(e, hy)}: <b>${Math.round(S[k] * 100)}%</b></div>`); const i = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: S[k], style: 'width:100%' }); i.oninput = () => { S[k] = +i.value; r.querySelector('b').textContent = Math.round(S[k] * 100) + '%'; setVolumes(S.music, S.sfx); save(); }; r.appendChild(i); return r; };
  m.el.appendChild(vol('music', 'Música', 'Երաժշտություն'));
  m.el.appendChild(vol('sfx', 'Efectos de sonido', 'Ձայնային էֆեկտներ'));
  m.el.appendChild(row('Voz en español', 'Իսպաներեն ձայն', [[true, 'Sí', 'Այո'], [false, 'No', 'Ոչ']], S.voice, v => { S.voice = v; speechSettings.enabled = v; }));
  m.el.appendChild(row('Leer los diálogos en voz alta', 'Կարդալ երկխոսությունները բարձրաձայն', [[true, 'Sí', 'Այո'], [false, 'No', 'Ոչ']], S.autoSpeak, v => { S.autoSpeak = v; speechSettings.autoSpeak = v; }));
  m.el.appendChild(row('Velocidad del tiempo', 'Ժամանակի արագություն', [[0.5, 'Lenta', 'Դանդաղ'], [1, 'Normal', 'Նորմալ'], [2, 'Rápida', 'Արագ']], S.timeSpeed, v => { S.timeSpeed = v; }));
  m.el.appendChild(row('Nieve', 'Ձյուն', [[0, 'Sin nieve', 'Առանց ձյան'], [0.35, 'Poca', 'Քիչ'], [0.6, 'Normal', 'Նորմալ'], [1, 'Tormenta', 'Բուք']], G.env ? G.env.intensity : 0.6, v => { if (G.env) G.env.intensity = v; }));
  const help = h('div', { class: 'opt-row' }, `<div class="lbl">${es('Controles', 'Կառավարում')}</div><div class="muted" style="line-height:1.7">
    <b>WASD / ←↑↓→</b> ${es('caminar, conducir', 'քայլել, վարել')} · <b>Shift</b> ${es('correr', 'վազել')} · <b>E</b> ${es('acción', 'գործողություն')} · <b>F</b> ${es('subir / bajar del coche', 'նստել / իջնել մեքենայից')}<br>
    <b>B</b> ${es('cinturón', 'գոտի')} · <b>L</b> ${es('luces', 'լույսեր')} · <b>Q/E</b> ${es('intermitentes', 'ցուցիչներ')} · <b>Z</b> ${es('emergencia', 'վթարային')} · <b>H</b> ${es('claxon', 'ազդանշան')} · <b>C</b> ${es('cámara interior', 'ներքին տեսախցիկ')} · <b>V</b> ${es('lado de la cámara', 'տեսախցիկի կողմը')} · <b>R</b> ${es('radio', 'ռադիո')} · <b>Espacio</b> ${es('freno de mano', 'ձեռքի արգելակ')}<br>
    <b>P / Tab</b> ${es('móvil', 'հեռախոս')} · <b>M</b> ${es('mapa', 'քարտեզ')} · <b>Esc</b> ${es('menú', 'մենյու')} · ${es('Arrastra el ratón para mirar', 'Քաշիր մկնիկը՝ նայելու համար')}</div>`);
  m.el.appendChild(help);
  const foot = h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px' });
  if (!G.paused) foot.appendChild(btn('🏠 Menú principal', 'Գլխավոր մենյու', exitToMenu, 'small'));
  foot.appendChild(btn('⛶ Pantalla completa', 'Լիաէկրան', toggleFull, 'small ghost'));
  foot.appendChild(btn('🗑️ Borrar la partida', 'Ջնջել խաղը', async () => { if (await askConfirm('Se borrará todo tu progreso.', 'Ամբողջ առաջընթացը կջնջվի։', { danger: true })) { reset(); location.reload(); } }, 'small bad'));
  foot.appendChild(btn('Cerrar', 'Փակել', () => m.close(), 'small'));
  m.el.appendChild(foot);
}
function toggleFull() {
  const d = document;
  if (!d.fullscreenElement && !d.webkitFullscreenElement) { const el = d.documentElement; (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {}); }
  else (d.exitFullscreen || d.webkitExitFullscreen)?.call(d);
}

// ---------- Radio ----------
const RADIO = Object.keys(STATIONS);
function nextStation() {
  const cur = currentStation(); const i = (RADIO.indexOf(cur) + 1) % RADIO.length; const id = RADIO[i];
  playStation(id); toast(`Radio: ${STATIONS[id].name || id}`, 'Ռադիո', '📻', 1800);
}

// ---------- init ----------
export async function initSystems() {
  G.setGPS = setGPS;
  G.playerPos = playerPos;
  initPhone();
  initTaxi();
  const T = buildCircuit();
  setCircuitPath(T.samples.filter((p, i) => i % 6 === 0)); drawStaticMap();
  initMissions();      // primero: las misiones pueden interceptar los lugares
  initActivities();
  registerApp('ajustes', () => { togglePhone(false); openSettings(); });
  document.getElementById('btnMenu').onclick = () => openSettings();
  document.getElementById('btnFull').onclick = toggleFull;
  document.getElementById('btnHome').onclick = exitToMenu;
  document.getElementById('btnCam').onclick = openCamPicker;
  if (state.settings.camView) setCamView(state.settings.camView, true);
  const mm = document.getElementById('minimap'); if (mm) { mm.style.cursor = 'pointer'; mm.onclick = () => openApp('mapas'); }
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'Escape' && !G.paused) { if (modalOpen()) return; if (phoneOpen()) { togglePhone(false); return; } openSettings(); }
    if (e.code === 'KeyR' && G.mode === 'car' && !G.busy && !modalOpen()) nextStation();
  });
  addHook('onEnterRoom', (R) => {
    const out = !R;
    if (G.cityRoot) G.cityRoot.visible = out;
    for (const c of G.traffic?.cars || []) if (c.g) c.g.visible = out;
    if (G.traffic?.group) G.traffic.group.visible = out;
    for (const p of G.peds?.list || []) p.h.group.visible = out;
    if (G.car) G.car.visible = out && !G.carHidden;
    G.env.sky && (G.env.sky.visible = out);
    for (const m of G.markers) m.g.visible = out;
  });
  // NPC de interiores que hablan
}

// ---------- por fotograma ----------
export function updateSystems(dt, t, env) {
  updateGPS(dt);
  updateTaxi(dt, t);
  animateMarkers(t);
  // NPC de las salas
  if (G.room) {
    const R = G.room;
    for (const n of R.npcs) {
      if (n.wander) { n.wt = (n.wt || 0) + dt; const g = n.h.group; g.position.x = n.x + Math.sin(n.wt * 0.2 + n.rot) * 3; g.position.z = n.z + Math.cos(n.wt * 0.15) * 1.5; g.rotation.y = Math.atan2(Math.cos(n.wt * 0.2 + n.rot) * 0.6, -Math.sin(n.wt * 0.15) * 0.22); n.h.update(dt, { mode: 'walk', speed: 0.7 }); continue; }
      if (n.danceCtl) continue;
      n.h.update(dt, { mode: n.talking ? 'talk' : 'idle' });
      // mirar a Gayane si está cerca
      const gx = R.group.position.x + n.x; if (Math.hypot(P.x - gx, P.z - n.z) < 4 && !G.busySoft) { const a = Math.atan2(P.x - gx, P.z - n.z); let d = a - n.h.group.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; n.h.group.rotation.y += d * Math.min(1, dt * 3); }
    }
    if (R.data.catTail) R.data.catTail.rotation.x = Math.sin(t * 2.5) * 0.4;
    if (R.data.disco) R.data.disco.rotation.y += dt * 0.5;
    if (R.data.dog) R.data.dog.rotation.y = Math.sin(t * 0.4) * 0.6;
  }
  for (const f of G.hooks.onFrame.slice()) { try { f(dt, t); } catch (e) { console.error(e); } }
}
