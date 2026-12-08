// Sistema de diálogos con elección de respuestas en español y respuesta por voz
import { es, T } from '../core/i18n.js';
import { speak, listen, canRecognize, bestScore, stopSpeaking, speechSettings } from '../core/speech.js';
import { sfx } from '../core/audio.js';
import { markCorrect, reward } from '../core/save.js';
import { setBlocked } from '../core/input.js';
import { G } from './G.js';

const box = () => document.getElementById('dialog');
let keyHandler = null;

function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function show(html) { const b = box(); b.innerHTML = html; b.classList.add('show'); return b; }
export function hideDialog() { const b = box(); b.classList.remove('show'); if (keyHandler) { window.removeEventListener('keydown', keyHandler); keyHandler = null; } }

function npcLine(step, name) {
  return new Promise(resolve => {
    const who = step.who || name || '';
    const b = show(`<div class="dl-who">${who ? `🗨️ ${who}` : ''}<button class="say">🔊</button><button class="tr">Ա</button></div>
      <div class="dl-text">${es(step.es, step.hy)}</div><div class="dl-hy">${step.hy || ''}</div>
      <div class="dl-next"><button class="btn small nx">${es('Continuar', 'Շարունակել')} ➜</button></div>`);
    const say = () => speak(step.es, { gender: step.gender || G.talkGender });
    if (speechSettings.autoSpeak) say();
    b.querySelector('.say').onclick = say;
    b.querySelector('.tr').onclick = () => b.querySelector('.dl-hy').classList.toggle('show');
    const done = () => { window.removeEventListener('keydown', kh); resolve(); };
    b.querySelector('.nx').onclick = () => { sfx('click'); done(); };
    const kh = (e) => { if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); done(); } };
    setTimeout(() => window.addEventListener('keydown', kh), 250);
    if (G.talkNPC) G.talkNPC.talking = true;
  });
}

function choiceStep(step) {
  return new Promise(resolve => {
    const opts = step.shuffle === false ? step.me : shuffle(step.me);
    let firstTry = true;
    const b = show(`<div class="dl-who">💬 Gayane ${step.q ? '' : ''}<button class="tr">Ա</button></div>
      ${step.q ? `<div class="dl-text" style="font-size:16px">${es(step.q, step.qhy)}</div>` : ''}
      <div class="dl-opts"></div>
      <div class="dl-next">${canRecognize ? `<button class="btn small ghost mic">🎤 ${es('Responder con la voz', 'Պատասխանել ձայնով')}</button>` : ''}</div>
      <div class="dl-tip">${es('Elige la respuesta correcta. Pulsa una palabra para traducirla.', 'Ընտրիր ճիշտ պատասխանը։ Սեղմիր բառի վրա՝ թարգմանելու համար։')}</div>`);
    const list = b.querySelector('.dl-opts');
    const rows = [];
    let locked = false;
    const pick = async (i) => {
      if (locked) return;
      const o = opts[i]; const row = rows[i];
      if (o.ok !== false) {
        locked = true; row.classList.add('right'); sfx('ok');
        if (firstTry) { markCorrect(); }
        window.removeEventListener('keydown', kh);
        await speak(o.es, { gender: 'f' });
        resolve({ choice: o, firstTry });
      } else {
        firstTry = false; row.classList.remove('wrong'); void row.offsetWidth; row.classList.add('wrong'); sfx('bad');
        const hint = o.hint || { es: '¿Perdón? No te entiendo. Inténtalo otra vez.', hy: 'Ներողություն, չեմ հասկանում։ Փորձիր նորից։' };
        const tip = b.querySelector('.dl-tip'); tip.innerHTML = '❌ ' + es(hint.es, hint.hy); tip.style.opacity = 1;
        speak(hint.es, { gender: G.talkGender });
      }
    };
    opts.forEach((o, i) => {
      const row = document.createElement('div'); row.className = 'dl-opt';
      row.innerHTML = `<span class="num">${i + 1}</span><span class="txt">${es(o.es, o.hy)}</span><button class="ghost sayo">🔊</button><button class="sel">${es('Decir', 'Ասել')}</button>`;
      row.querySelector('.sel').onclick = () => pick(i);
      row.querySelector('.sayo').onclick = () => speak(o.es, { gender: 'f' });
      list.appendChild(row); rows.push(row);
    });
    b.querySelector('.tr').onclick = () => rows.forEach((r, i) => { let hy = r.querySelector('.hyline'); if (hy) hy.remove(); else { hy = document.createElement('div'); hy.className = 'hyline muted'; hy.textContent = opts[i].hy || ''; r.querySelector('.txt').appendChild(hy); } });
    const mic = b.querySelector('.mic');
    if (mic) mic.onclick = async () => {
      mic.innerHTML = '🎙️ ' + es('Escuchando…', 'Լսում եմ…');
      const alts = await listen();
      if (!alts) { mic.innerHTML = '🎤 ' + es('No te he oído. Otra vez', 'Չլսեցի։ Կրկին'); return; }
      let bi = -1, bs = 0; opts.forEach((o, i) => { const s = bestScore(alts, o.es); if (s > bs) { bs = s; bi = i; } });
      mic.innerHTML = `🎤 «${alts[0]}» · ${Math.round(bs * 100)}%`;
      if (bs >= 0.55) { if (opts[bi].ok !== false) reward({ xp: 5, reason: 'voz' }); pick(bi); }
      else { const tip = b.querySelector('.dl-tip'); tip.innerHTML = '🔁 ' + es('No se entiende bien. Repite más despacio.', 'Լավ չի հասկացվում։ Կրկնիր ավելի դանդաղ։'); }
    };
    const kh = (e) => { const n = parseInt(e.key); if (n >= 1 && n <= opts.length) pick(n - 1); };
    keyHandler = kh; window.addEventListener('keydown', kh);
  });
}

// lines: pasos del diálogo; opts: {name, npc (Human o registro), gender}
export async function talk(lines, opts = {}) {
  G.busy = true; setBlocked(true);
  G.talkGender = opts.gender || 'f';
  G.talkNPC = opts.npc || null;
  let score = 0, total = 0; const picks = [];
  try {
    for (const step of lines) {
      if (!step) continue;
      if (step.fn) { const r = await step.fn(); if (r === 'stop') break; continue; }
      if (step.me) {
        total++;
        const r = await choiceStep(step);
        if (r.firstTry) score++;
        picks.push(r.choice);
        if (r.choice.reply) await npcLine({ ...r.choice.reply, who: step.who || opts.name }, opts.name);
        if (r.choice.then) { const extra = r.choice.then; for (const s of extra) if (s.me) { total++; const rr = await choiceStep(s); if (rr.firstTry) score++; } else await npcLine(s, opts.name); }
        continue;
      }
      await npcLine(step, opts.name);
    }
  } finally {
    stopSpeaking();
    if (G.talkNPC) G.talkNPC.talking = false;
    G.talkNPC = null;
    hideDialog(); G.busy = false; setBlocked(false);
  }
  return { score, total, picks };
}

// Atajo para construir opciones: R('correcta','hy') y W('incorrecta','hy')
export const R = (es_, hy, extra = {}) => ({ es: es_, hy, ok: true, ...extra });
export const W = (es_, hy, extra = {}) => ({ es: es_, hy, ok: false, ...extra });
export const N = (who, es_, hy, gender) => ({ who, es: es_, hy, gender });
