// GAYANE — Vida de invierno en Madrid · punto de entrada
import './styles.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { G } from './game/G.js';
import { state, load, saveNow, save, hasSave, reset } from './core/save.js';
import { initTranslations, es } from './core/i18n.js';
import { initAudio, setVolumes, playStation } from './core/audio.js';
import { speechSettings } from './core/speech.js';
import { bindCanvas, initTouch, endFrame, pressed, isTouch } from './core/input.js';
import { setAniso } from './world/textures.js';
import { buildCity, updateCity } from './world/city.js';
import { LM } from './world/landmarks.js';
import { Environment } from './world/sky.js';
import { Traffic, Pedestrians } from './world/traffic.js';
import { buildInteriors } from './world/interiors.js';
import { initUI, drawMinimap, clockText, $, btn, openModal } from './game/ui.js';
import { initPlayer, updatePlayer, renderMirror, playerState, enterRoom } from './game/player.js';
import { initSystems, updateSystems, openSettings } from './game/systems.js';

const QUALITY = {
  low: { pr: 0.8, shadows: 0, snow: 1500, far: 380, traffic: 10, peds: 10, lights: 30, bloom: false, mirrors: false, aa: false },
  medium: { pr: 1.25, shadows: 1024, snow: 4000, far: 560, traffic: 20, peds: 22, lights: 20, bloom: true, mirrors: true, aa: true },
  high: { pr: 2, shadows: 2048, snow: 7000, far: 820, traffic: 30, peds: 34, lights: 14, bloom: true, mirrors: true, aa: true },
};

function pickQuality() {
  const q = state.settings.quality;
  if (q !== 'auto') return q;
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (isTouch && Math.min(screen.width, screen.height) < 900);
  return mobile ? 'low' : 'medium';
}

const loadBar = (p) => { const i = document.querySelector('.ld-bar i'); if (i) i.style.width = p + '%'; };
const tick = () => new Promise(r => setTimeout(r, 0));

async function boot() {
  load();
  initTranslations();
  const qName = pickQuality();
  const Q = { ...QUALITY[qName], name: qName };
  G.Q = Q;
  speechSettings.enabled = state.settings.voice; speechSettings.autoSpeak = state.settings.autoSpeak;

  const renderer = new THREE.WebGLRenderer({ antialias: Q.aa, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, Q.pr));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = Q.shadows > 0; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('app').appendChild(renderer.domElement);
  setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 5000);
  G.renderer = renderer; G.scene = scene; G.camera = camera;
  loadBar(10); await tick();

  G.env = new Environment(scene, renderer, Q);
  loadBar(20); await tick();
  G.cityRoot = buildCity(scene, Q);
  loadBar(55); await tick();
  G.rooms = buildInteriors(scene, Q);
  loadBar(70); await tick();
  G.traffic = new Traffic(scene, Q.traffic);
  G.peds = new Pedestrians(scene, Q.peds);
  loadBar(80); await tick();
  initPlayer();
  initUI();
  bindCanvas(renderer.domElement);
  initTouch(document.getElementById('touch'));
  await initSystems();
  loadBar(100); await tick();

  let composer = null;
  if (Q.bloom) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    G.bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.45, 0.6, 0.82);
    composer.addPass(G.bloom);
    composer.addPass(new OutputPass());
  }
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight); if (composer) composer.setSize(window.innerWidth, window.innerHeight);
  });

  document.getElementById('loading').classList.add('hidden');
  G.hour = state.hour;
  showTitle();

  // ---- Bucle principal ----
  const clock = new THREE.Clock();
  let titleT = 0;
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    G.dt = dt; G.t += dt;
    if (G.paused) {
      // cámara de título: vuelo lento sobre Sol y Gran Vía al atardecer
      titleT += dt * 0.04;
      const a = titleT;
      camera.position.set(-50 + Math.cos(a) * 70, 22 + Math.sin(a * 0.7) * 6, 20 + Math.sin(a) * 70);
      camera.lookAt(-50, 10, 40);
      G.env.update(17.6, dt, camera.position, G.t);
      updateCity(G.t, 0.55);
      G.traffic.update(dt, G.t, null, 0);
      G.peds.update(dt, camera.position);
    } else {
      G.hour += dt * (1 / 120) * state.settings.timeSpeed; // 1 hora de juego = 2 minutos
      if (G.hour >= 24) { G.hour -= 24; state.day++; }
      state.hour = G.hour;
      updatePlayer(dt, G.t);
      const pp = G.mode === 'car' ? { x: G.carPhys.x, z: G.carPhys.z } : { x: playerState.x, z: playerState.z };
      const center = new THREE.Vector3(pp.x, 0, pp.z);
      const env = G.env.update(G.hour, dt, G.room ? new THREE.Vector3(0, -100, 0) : camera.position, G.t);
      if (!G.room) {
        updateCity(G.t, env.night);
        G.traffic.update(dt, G.t, G.mode === 'car' ? { x: G.carPhys.x, z: G.carPhys.z } : null, G.mode === 'car' ? G.carPhys.speed : 0);
        G.traffic.setNight(env.night);
        G.peds.update(dt, camera.position);
        if (env.night > 0.5 && !G.autoLightsShown && G.mode === 'car' && !G.lights) { G.autoLightsShown = true; }
      }
      G.env.sun.position.copy(center).add(G.env.sun.position.clone().sub(G.env.sun.target.position));
      G.env.sun.target.position.copy(center);
      if (LM.clockHands) { const hr = G.hour % 12; LM.clockHands[0].rotation.z = -hr / 12 * Math.PI * 2; LM.clockHands[1].rotation.z = -(G.hour % 1) * Math.PI * 2; }
      if (LM.solStar) LM.solStar.rotation.y += dt;
      updateSystems(dt, G.t, env);
      // HUD
      const heading = G.mode === 'car' ? G.carPhys.heading : playerState.rot;
      if (!G.room) drawMinimap(pp.x, pp.z, heading);
      $('#clock').innerHTML = `<b>${clockText(G.hour)}</b>${es('Día', 'Օր')} ${state.day} · ❄ -2°C`;
      document.getElementById('mirror').style.display = 'none';
      if (Math.floor(G.t) % 10 === 0 && Math.floor(G.t - dt) % 10 !== 0) { state.pos = pp; state.roomId = G.room ? G.room.id : null; saveNow(); }
    }
    if (G.bloom) G.bloom.strength = 0.3 + G.env.night * 0.55;
    if (composer) composer.render(); else renderer.render(scene, camera);
    if (G.captureCb) { const cb = G.captureCb; G.captureCb = null; try { cb(renderer.domElement.toDataURL('image/jpeg', 0.8)); } catch (e) { console.warn(e); } }
    if (!G.paused) renderMirror(renderer);
    endFrame();
  }
  frame();
}

function showTitle() {
  const t = document.getElementById('title');
  t.classList.remove('hidden');
  t.querySelector('.t-sub').innerHTML = es('Vida de invierno en Madrid', 'Ձմեռային կյանք Մադրիդում');
  t.querySelector('.t-motto').innerHTML = es('Tu ciudad. Tu aventura. Tu historia.', 'Քո քաղաքը։ Քո արկածը։ Քո պատմությունը։');
  const b = t.querySelector('.t-buttons'); b.innerHTML = '';
  const start = (fresh) => {
    initAudio(); setVolumes(state.settings.music, state.settings.sfx);
    if (fresh) { reset(); load(); }
    state.started = true; saveNow();
    t.classList.add('hidden'); document.getElementById('hud').classList.remove('hidden');
    G.paused = false;
    playStation('invierno');
    if (fresh || !state.pos) { enterRoom('casa', null); G.hooks._firstStart = true; }
    else if (state.roomId || state.pos.x > 1000) { enterRoom(state.roomId || 'casa', null); }
    else { import('./game/player.js').then(m => m.placePlayer(state.pos.x, state.pos.z, 0)); }
    document.dispatchEvent(new CustomEvent('game-start', { detail: { fresh: fresh || !hasSave() } }));
  };
  if (hasSave()) {
    b.appendChild(btn('▶ Continuar', 'Շարունակել', () => start(false)));
    b.appendChild(btn('✨ Nueva partida', 'Նոր խաղ', async () => { const { askConfirm } = await import('./game/ui.js'); if (await askConfirm('¿Empezar de nuevo? Se borrará la partida actual.', 'Սկսե՞լ նորից։ Ընթացիկ խաղը կջնջվի։', { danger: true })) start(true); }, 'ghost'));
  } else {
    b.appendChild(btn('▶ Jugar', 'Խաղալ', () => start(true)));
  }
  b.appendChild(btn('⚙️ Ajustes', 'Կարգավորումներ', () => { initAudio(); openSettings(); }, 'ghost'));
  t.querySelector('.t-foot').innerHTML = es('Haz clic en cualquier palabra española para ver la traducción al armenio.', 'Սեղմիր ցանկացած իսպաներեն բառի վրա՝ հայերեն թարգմանությունը տեսնելու համար։');
}

boot().catch(e => { console.error(e); document.querySelector('.ld-text').innerHTML = 'Error: ' + e.message; });
