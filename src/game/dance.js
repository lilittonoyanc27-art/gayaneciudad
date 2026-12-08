// Estudio de baile: clases con la profesora, juego de ritmo y concurso en el escenario
import * as THREE from 'three';
import { G, addHook } from './G.js';
import { es } from '../core/i18n.js';
import { speak } from '../core/speech.js';
import { sfx, playStation, currentStation } from '../core/audio.js';
import { state, save, reward } from '../core/save.js';
import { setBlocked } from '../core/input.js';
import { playerState as P, getHuman, placePlayer } from './player.js';
import { toast, bigToast, btn, h, choose } from './ui.js';
import { talk, R as OK, W as NO, N } from './dialogue.js';
import { DANCE_MOVES, DANCE_STYLES } from './learn.js';
import { mgHud, mgBar, fixedCamera, releaseCamera, wait } from './mgcommon.js';

const LANES = ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'];
const LANE_ICON = ['⬅', '⬇', '⬆', '➡'];
const LANE_COL = ['#ff6fae', '#a66bff', '#4fc3ff', '#5ef0a8'];

// Juego de ritmo genérico. Devuelve {score, perfect, good, miss, accuracy}
function rhythm({ style, beats = 32, onMove, level = 1 }) {
  return new Promise(resolve => {
    const S = DANCE_STYLES[style];
    const spb = 60 / S.bpm * (S.div >= 4 ? 2 : S.div === 3 ? 1.5 : 1) * (level >= 2 ? 0.85 : 1); // segundos entre notas
    const notes = []; let t = 2.5;
    for (let i = 0; i < beats; i++) {
      const mv = S.moves[Math.floor(i / 4) % S.moves.length];
      const key = DANCE_MOVES[mv].key; let lane = LANES.indexOf(key);
      if (i % 4 === 3 && level >= 2) lane = Math.floor(Math.random() * 4);
      notes.push({ t, lane, move: mv, hit: null }); t += spb * (i % 8 === 7 ? 2 : 1);
    }
    const endT = t + 1.5;
    const wrap = h('div', { class: 'lane-wrap' }); const cv = document.createElement('canvas'); wrap.appendChild(cv); document.body.appendChild(wrap);
    const ctx = cv.getContext('2d');
    const resize = () => { cv.width = wrap.clientWidth * devicePixelRatio; cv.height = wrap.clientHeight * devicePixelRatio; };
    resize(); window.addEventListener('resize', resize);
    const t0 = performance.now() / 1000; const now = () => performance.now() / 1000 - t0;
    let score = 0, combo = 0, perfect = 0, good = 0, miss = 0, lastMsg = '', msgT = 0, flash = [0, 0, 0, 0];
    let curMove = S.moves[0], announced = -1;
    const judge = (lane) => {
      const tn = now(); flash[lane] = 0.15;
      let best = null, bd = 1;
      for (const n of notes) if (!n.hit && n.lane === lane) { const d = Math.abs(n.t - tn); if (d < bd) { bd = d; best = n; } }
      if (!best || bd > 0.28) { combo = 0; return; }
      if (bd < 0.09) { best.hit = 'p'; perfect++; combo++; score += 100 + combo * 5; lastMsg = '¡Perfecto!'; }
      else { best.hit = 'g'; good++; combo++; score += 50 + combo * 2; lastMsg = '¡Bien!'; }
      msgT = 0.6; curMove = best.move; onMove && onMove(best.move, true);
    };
    const kd = (e) => { const i = LANES.indexOf(e.code); if (i >= 0) { e.preventDefault(); judge(i); } };
    const pd = (e) => { const r = cv.getBoundingClientRect(); const i = Math.floor((e.clientX - r.left) / r.width * 4); if (i >= 0 && i < 4) judge(i); };
    window.addEventListener('keydown', kd); cv.addEventListener('pointerdown', pd);
    let raf;
    const draw = () => {
      const tn = now(); const W = cv.width, H = cv.height, lw = W / 4, hitY = H - 90 * devicePixelRatio, speed = H * 0.45;
      ctx.clearRect(0, 0, W, H);
      const grd = ctx.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, 'rgba(30,10,50,0)'); grd.addColorStop(1, 'rgba(30,10,50,.55)'); ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.04 + flash[i] * 2})`; ctx.fillRect(i * lw + 4, 0, lw - 8, H); flash[i] = Math.max(0, flash[i] - 0.016);
        ctx.strokeStyle = LANE_COL[i]; ctx.lineWidth = 4 * devicePixelRatio; ctx.beginPath(); ctx.arc(i * lw + lw / 2, hitY, lw * 0.32, 0, 7); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `${lw * 0.3}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(LANE_ICON[i], i * lw + lw / 2, hitY);
      }
      for (const n of notes) {
        if (n.hit === 'p' || n.hit === 'g') continue;
        const y = hitY - (n.t - tn) * speed; if (y < -50 || y > H + 50) continue;
        if (!n.hit && tn - n.t > 0.28) { n.hit = 'm'; miss++; combo = 0; lastMsg = '¡Fallo!'; msgT = 0.5; }
        ctx.globalAlpha = n.hit === 'm' ? 0.25 : 1;
        ctx.fillStyle = LANE_COL[n.lane]; ctx.beginPath(); ctx.arc(n.lane * lw + lw / 2, y, lw * 0.27, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = `bold ${lw * 0.28}px sans-serif`; ctx.fillText(LANE_ICON[n.lane], n.lane * lw + lw / 2, y + 2);
        ctx.globalAlpha = 1;
      }
      // instrucción de la profesora (cada 4 notas)
      const idx = notes.findIndex(n => n.t > tn - 0.2);
      const grp = Math.floor(Math.max(0, idx) / 4);
      if (grp !== announced && idx >= 0) { announced = grp; const mv = notes[Math.min(notes.length - 1, grp * 4)].move; G.danceInstr = mv; onMove && onMove(mv, false); }
      ctx.fillStyle = '#fff'; ctx.font = `bold ${22 * devicePixelRatio}px Montserrat, sans-serif`; ctx.textAlign = 'left';
      ctx.fillText(`${score}`, 14 * devicePixelRatio, 28 * devicePixelRatio);
      if (combo > 2) { ctx.textAlign = 'right'; ctx.fillText(`x${combo}`, W - 14 * devicePixelRatio, 28 * devicePixelRatio); }
      if (msgT > 0) { msgT -= 0.016; ctx.textAlign = 'center'; ctx.font = `bold ${30 * devicePixelRatio}px Montserrat, sans-serif`; ctx.fillStyle = lastMsg === '¡Fallo!' ? '#ff8a8a' : '#ffe27a'; ctx.fillText(lastMsg, W / 2, hitY - 120 * devicePixelRatio); }
      if (tn > endT) return finish();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const finish = () => {
      cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('resize', resize); wrap.remove();
      const accuracy = (perfect + good * 0.6) / notes.length;
      resolve({ score, perfect, good, miss, accuracy });
    };
  });
}

function danceScene(contest) {
  const R = G.rooms.estudio; const gx = R.group.position.x; const human = getHuman();
  const pos = contest ? [gx, 5.2] : [gx + R.data.dancePos[0], R.data.dancePos[1]];
  placePlayer(pos[0], pos[1], contest ? Math.PI : Math.PI);
  if (contest) fixedCamera(new THREE.Vector3(gx + 1.5, 2.3, -1.5), new THREE.Vector3(gx, 1.5, 5.4));
  else fixedCamera(new THREE.Vector3(gx + 2.6, 2.4, 1.8), new THREE.Vector3(gx, 1.1, -3.5));
  G.overrideAnim = true; G.freezePlayer = true;
  const st = { move: 'brazos', phase: 0, hitT: 0 };
  const teacher = R.data.teacher;
  if (teacher) teacher.danceCtl = true; R.data.audience.forEach(a => a.danceCtl = true);
  const off = addHook('onFrame', (dt, t) => {
    st.phase = (st.phase + dt * 0.9) % 1;
    human.group.position.set(pos[0], contest ? 0.5 : 0, pos[1]); human.group.rotation.y = Math.PI;
    if (st.hitT > 0) st.hitT -= dt;
    human.update(dt, { mode: st.hitT > 0 ? 'dance' : 'dance', move: st.hitT > 0 ? st.move : 'basico', phase: st.phase });
    if (!contest && teacher) { teacher.h.update(dt, { mode: 'dance', move: G.danceInstr || 'basico', phase: st.phase }); }
    if (R.data.disco) R.data.disco.rotation.y += dt;
    if (R.data.spots) R.data.spots.forEach((s, i) => { s.target.position.x = Math.sin(t * 1.3 + i * 2) * 3; s.target.position.z = (contest ? 4.5 : -2) + Math.cos(t + i) * 1.5; });
    for (const a of R.data.audience) a.h.update(dt, { mode: contest ? 'clap' : 'idle' });
  });
  return { st, end: () => { off(); if (teacher) teacher.danceCtl = false; R.data.audience.forEach(a => a.danceCtl = false); G.overrideAnim = false; G.freezePlayer = false; releaseCamera(); G.danceInstr = null; if (teacher) teacher.h.update(0.016, { mode: 'idle' }); } };
}

export async function danceLesson() {
  const R = G.rooms.estudio;
  const styles = Object.entries(DANCE_STYLES).map(([id, s]) => ({ es: s.es + (state.danceMedals[id] ? ' ' + '🏅'.repeat(Math.min(3, state.danceMedals[id])) : ''), hy: s.hy, value: id }));
  const r0 = await talk([
    N('Carmen', '¡Hola, Gayane! Bienvenida al estudio. Hoy vamos a bailar. ¿Estás lista?', 'Բարև, Գայանե։ Բարի գալուստ ստուդիա։ Այսօր պարելու ենք։ Պատրա՞ստ ես։', 'f'),
    { me: [OK('¡Sí, estoy lista! ¿Qué bailamos hoy?', 'Այո, պատրաստ եմ։ Ի՞նչ ենք պարում այսօր։'), NO('No, estoy en el supermercado.', 'Ոչ, սուպերմարկետում եմ։'), NO('Sí, tengo un taxi amarillo.', 'Այո, դեղին տաքսի ունեմ։')] },
  ], { npc: R.data.teacher, name: 'Carmen' });
  const style = await choose('¿Qué estilo quieres bailar?', 'Ո՞ր ոճն ես ուզում պարել', styles);
  if (!style) return { ok: false };
  const S = DANCE_STYLES[style];
  G.busySoft = true;
  const prev = currentStation();
  const scene = danceScene(false);
  // presentación de los movimientos
  mgHud(`<div class="big">💃 ${es('Clase de ' + S.es, S.hy + 'ի դաս')}</div>${es('Escucha a la profesora y mira sus movimientos.', 'Լսիր ուսուցչուհուն և նայիր նրա շարժումներին։')}`);
  speak(`Hoy bailamos ${S.es}. Mira bien.`, { gender: 'f' }); await wait(2200);
  for (const mv of S.moves.slice(0, 4)) {
    const M_ = DANCE_MOVES[mv]; G.danceInstr = mv; scene.st.move = mv; scene.st.hitT = 1.8;
    mgHud(`<div class="big">${M_.icon} ${es(M_.es, M_.hy)}</div><small>${es('Tecla', 'Ստեղն')}: ${M_.icon}</small>`);
    await speak(M_.es, { gender: 'f' }); await wait(700);
  }
  mgHud(`<div class="big">🎵 ${es('¡Ahora tú! Pulsa las flechas al ritmo.', 'Հիմա դու։ Սեղմիր սլաքները ռիթմով։')}</div><small>${es('En el móvil, toca las columnas.', 'Հեռախոսում հպիր սյունակներին։')}</small>`);
  speak('¡Ahora tú! Cinco, seis, siete, ocho.', { gender: 'f' });
  playStation(S.station);
  let lastSaid = 0;
  const lvl = 1 + Math.min(2, state.danceMedals[style] || 0);
  const res = await rhythm({ style, beats: 24 + lvl * 4, level: lvl, onMove: (mv, hit) => {
    if (hit) { scene.st.move = mv; scene.st.hitT = 0.6; return; }
    const now = performance.now(); if (now - lastSaid > 2500) { lastSaid = now; const M_ = DANCE_MOVES[mv]; speak(M_.es, { gender: 'f' }); mgHud(`<div class="big">${M_.icon} ${es(M_.es, M_.hy)}</div>`); }
  } });
  playStation(prev || 'invierno');
  scene.end(); mgHud(null); G.busySoft = false;
  const pct = Math.round(res.accuracy * 100);
  const msg = pct >= 85 ? ['¡Increíble! Bailas como una profesional.', 'Անհավատալի է։ Պարում ես պրոֆեսիոնալի պես։'] : pct >= 60 ? ['¡Muy bien! Tienes mucho ritmo.', 'Շատ լավ է։ Շատ ռիթմ ունես։'] : ['No está mal. Hay que practicar más.', 'Վատ չէ։ Պետք է ավելի շատ պարապել։'];
  await talk([N('Carmen', msg[0] + ` Has acertado el ${pct} por ciento.`, msg[1] + ` Ճիշտ ես կատարել ${pct} տոկոսը։`, 'f')], { npc: R.data.teacher, name: 'Carmen' });
  reward({ money: Math.round(pct / 5), xp: 20 + Math.round(pct / 2), stars: pct >= 85 ? 2 : pct >= 60 ? 1 : 0, reason: 'Clase de ' + S.es });
  if (pct >= 60) { state.danceMedals[style] = (state.danceMedals[style] || 0) + 1; save(); }
  state.gamesBest['baile_' + style] = Math.max(state.gamesBest['baile_' + style] || 0, res.score); save();
  return { ok: pct >= 60, pct, style };
}

export async function danceContest(styleFixed) {
  const R = G.rooms.estudio;
  const style = styleFixed || await choose('Concurso: elige tu estilo', 'Մրցույթ․ ընտրիր ոճդ', Object.entries(DANCE_STYLES).map(([id, s]) => ({ es: s.es, hy: s.hy, value: id })));
  if (!style) return { ok: false };
  const S = DANCE_STYLES[style];
  G.busySoft = true;
  const scene = danceScene(true);
  const rivals = [['Marina', 0.62 + Math.random() * 0.25], ['Lola', 0.55 + Math.random() * 0.3], ['Irene', 0.5 + Math.random() * 0.3]];
  mgHud(`<div class="big">🏆 ${es('Gran Concurso de Baile de Invierno', 'Ձմեռային պարի մեծ մրցույթ')}</div>${es('Participantes', 'Մասնակիցներ')}: ${rivals.map(r => r[0]).join(', ')}, Gayane`);
  await speak(`Señoras y señores, bienvenidos al gran concurso de baile de invierno. Ahora baila Gayane. ¡Un aplauso!`, { gender: 'm' });
  sfx('ok');
  const prev = currentStation(); playStation(S.station);
  const res = await rhythm({ style, beats: 40, level: 2, onMove: (mv, hit) => { if (hit) { scene.st.move = mv; scene.st.hitT = 0.6; } } });
  playStation(prev || 'invierno');
  const mine = res.accuracy;
  const table = [...rivals.map(([n, a]) => ({ n, a })), { n: 'Gayane', a: mine }].sort((a, b) => b.a - a.a);
  const pos = table.findIndex(x => x.n === 'Gayane') + 1;
  const scores = table.map((x, i) => `${i + 1}. ${x.n} — ${(x.a * 10).toFixed(1)}`).join('<br>');
  mgHud(`<div class="big">🏆 ${es('Resultados del jurado', 'Ժյուրիի արդյունքները')}</div>${scores}`);
  const ord = ['primer', 'segundo', 'tercer', 'cuarto'];
  await speak(`Y el ${ord[pos - 1]} puesto es para… ¡Gayane!`, { gender: 'm' });
  await wait(1500);
  scene.end(); mgHud(null); G.busySoft = false;
  const medal = ['🥇', '🥈', '🥉', '🎗️'][pos - 1];
  bigToast(medal + ' ' + es(`¡${['Primer', 'Segundo', 'Tercer', 'Cuarto'][pos - 1]} puesto!`, `${['Առաջին', 'Երկրորդ', 'Երրորդ', 'Չորրորդ'][pos - 1]} տեղ։`), es('Concurso de baile', 'Պարի մրցույթ'));
  reward({ money: [150, 80, 40, 15][pos - 1], xp: [150, 90, 60, 30][pos - 1], stars: [3, 2, 1, 0][pos - 1], reason: 'Concurso de baile' });
  if (pos === 1) { state.danceMedals.trofeo = (state.danceMedals.trofeo || 0) + 1; save(); }
  return { ok: pos <= 3, pos };
}
