// Academia: juegos de aprendizaje de español (A2–B1)
import { es } from '../core/i18n.js';
import { speak, listen, canRecognize, bestScore, normalize } from '../core/speech.js';
import { sfx } from '../core/audio.js';
import { state, save, reward, level, learnWord, markCorrect } from '../core/save.js';
import { openModal, btn, h, toast, choose } from './ui.js';
import { talk } from './dialogue.js';
import { PLACES } from './content.js';
import { PASAPALABRA, QUIZ, LISTEN, SENTENCES, GRAMMAR, LOGIC, CROSSWORD_SETS } from './learn.js';
import { G } from './G.js';

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lvl = () => Math.min(3, 1 + Math.floor((level() - 1) / 3));
const best = (id, v, higher = true) => { const o = state.gamesBest[id]; if (o === undefined || (higher ? v > o : v < o)) { state.gamesBest[id] = v; save(); return true; } return false; };
const noAcc = s => normalize(s).replace(/ñ/g, 'n');

function gameModal(title, hy, cls = 'wide') { G.busy = true; return openModal({ title, titleHy: hy, cls, onClose: () => { G.busy = false; } }); }
function endScreen(m, { score, total, id, extra = '' }) {
  const pct = total ? Math.round(score / total * 100) : 0;
  const rec = best(id, score);
  m.el.innerHTML = `<div style="text-align:center"><div style="font-size:54px">${pct >= 80 ? '🏆' : pct >= 50 ? '⭐' : '💪'}</div>
    <h2>${es(pct >= 80 ? '¡Excelente!' : pct >= 50 ? '¡Muy bien!' : '¡Sigue practicando!', pct >= 80 ? 'Գերազանց է։' : pct >= 50 ? 'Շատ լավ է։' : 'Շարունակիր պարապել։')}</h2>
    <p style="font-size:20px">${score} / ${total}${rec ? ' · ' + es('¡Nuevo récord!', 'Նոր ռեկորդ։') : ''}</p>${extra}</div>`;
  const row = h('div', { style: 'display:flex;gap:8px;justify-content:center;margin-top:10px' });
  row.appendChild(btn('Otra vez', 'Կրկին', () => { m.close(); setTimeout(() => GAMES[id](), 300); }));
  row.appendChild(btn('Salir', 'Դուրս գալ', () => m.close(), 'ghost'));
  m.el.appendChild(row);
  speak(pct >= 80 ? '¡Excelente!' : pct >= 50 ? '¡Muy bien!' : '¡Sigue practicando!');
  reward({ money: Math.round(score * 2), xp: score * 6, stars: pct >= 80 ? 2 : pct >= 50 ? 1 : 0, reason: 'Academia: ' + id });
}
function optionButtons(container, opts, correctIdx, onDone) {
  let locked = false; const btns = [];
  opts.forEach((o, i) => {
    const b = btn(o, '', () => {
      if (locked) return; locked = true;
      if (i === correctIdx) { b.classList.add('ok'); sfx('ok'); markCorrect(); }
      else { b.classList.add('bad'); btns[correctIdx].classList.add('ok'); sfx('bad'); }
      setTimeout(() => onDone(i === correctIdx), 1100);
    });
    b.style.textAlign = 'left'; btns.push(b); container.appendChild(b);
  });
  return btns;
}

// ---------- PASAPALABRA ----------
function pasapalabra() {
  const m = gameModal('Pasapalabra', 'Պասապալաբրա');
  const rows = PASAPALABRA.map(v => { const r = v[Math.floor(Math.random() * v.length)]; const L = r[0], ans = r[4]; const starts = noAcc(ans).startsWith(noAcc(L)) || (L === 'Ñ' && ans.startsWith('ñ')); return { L, es: r[2], hy: r[3], ans, type: starts ? 'empieza' : 'contiene', st: null }; });
  let i = 0, time = 200 + (3 - lvl()) * 40, timer;
  m.el.innerHTML = `<div class="pp-ring"></div><div style="text-align:center;margin-top:8px"><input class="ppin" placeholder="Escribe la respuesta…" style="width:min(320px,80%);font-size:18px" autocomplete="off"></div><div class="pp-btns" style="display:flex;gap:8px;justify-content:center;margin-top:8px;flex-wrap:wrap"></div>`;
  const ring = m.el.querySelector('.pp-ring'); const inp = m.el.querySelector('.ppin');
  rows.forEach((r, k) => { const a = k / rows.length * Math.PI * 2 - Math.PI / 2; const d = h('div', { class: 'pp-l' }, r.L); d.style.left = (50 + Math.cos(a) * 46) + '%'; d.style.top = (50 + Math.sin(a) * 46) + '%'; ring.appendChild(d); r.el = d; });
  const center = h('div', { class: 'pp-center' }); ring.appendChild(center);
  const B = m.el.querySelector('.pp-btns');
  const next = () => {
    if (rows.every(r => r.st === 'ok' || r.st === 'bad') || time <= 0) return end();
    do { i = (i + 1) % rows.length; } while (rows[i].st === 'ok' || rows[i].st === 'bad');
    show();
  };
  const show = () => {
    rows.forEach(r => r.el.classList.toggle('cur', r === rows[i]));
    const r = rows[i]; const head = r.type === 'empieza' ? `Empieza por la ${r.L}` : `Contiene la ${r.L}`; const headHy = r.type === 'empieza' ? `Սկսվում է ${r.L} տառով` : `Պարունակում է ${r.L} տառը`;
    center.innerHTML = `<div style="font-size:28px;font-weight:700">⏱ ${time}</div><div style="color:#ffd54f;font-weight:700">${es(head, headHy)}</div><div style="font-size:16px;margin-top:6px">${es(r.es, r.hy)}</div>`;
    speak(`${head}. ${r.es}`); inp.value = ''; inp.focus();
  };
  const answer = (txt) => {
    const r = rows[i]; if (!txt.trim()) return;
    if (noAcc(txt) === noAcc(r.ans)) { r.st = 'ok'; r.el.className = 'pp-l ok'; sfx('ok'); markCorrect(); learnWord(r.ans); }
    else { r.st = 'bad'; r.el.className = 'pp-l bad'; sfx('bad'); toast(`La respuesta era: ${r.ans}`, '', '❌', 2500); speak(`No. Era ${r.ans}.`); }
    next();
  };
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') answer(inp.value); });
  B.appendChild(btn('Responder', 'Պատասխանել', () => answer(inp.value), 'ok'));
  B.appendChild(btn('¡Pasapalabra!', 'Անցնել', () => { rows[i].st = 'skip'; rows[i].el.className = 'pp-l skip'; sfx('click'); speak('Pasapalabra'); next(); }, ''));
  if (canRecognize) B.appendChild(btn('🎤 Decir', 'Ասել', async () => { const a = await listen(); if (a) { inp.value = a[0]; answer(a.find(x => noAcc(x) === noAcc(rows[i].ans)) || a[0]); } }, 'ghost'));
  B.appendChild(btn('🔊', 'Լսել', () => speak(rows[i].es), 'ghost small'));
  timer = setInterval(() => { if (m.closed) return clearInterval(timer); time--; const t = center.querySelector('div'); if (t) t.textContent = '⏱ ' + time; if (time <= 0) end(); }, 1000);
  let ended = false;
  const end = () => { if (ended) return; ended = true; clearInterval(timer); const ok = rows.filter(r => r.st === 'ok').length; endScreen(m, { score: ok, total: rows.length, id: 'pasapalabra', extra: `<p class="muted">${rows.filter(r => r.st !== 'ok').map(r => `${r.L}: ${r.ans}`).join(' · ')}</p>` }); };
  show();
}

// ---------- MILLONARIO ----------
function millonario() {
  const m = gameModal('¿Quién quiere ser millonario?', 'Ո՞վ է ուզում միլիոնատեր դառնալ');
  const PR = [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 125000, 1000000];
  const qs = [...shuffle(QUIZ.filter(q => q.l === 1)).slice(0, 4), ...shuffle(QUIZ.filter(q => q.l === 2)).slice(0, 4), ...shuffle(QUIZ.filter(q => q.l === 3)).slice(0, 4)];
  let k = 0; const life = { fifty: true, publico: true, llamada: true };
  const show = () => {
    const q = qs[k]; const order = shuffle(q.a.map((a, i) => ({ a, ok: i === q.c })));
    m.el.innerHTML = `<div style="display:flex;gap:16px;flex-wrap:wrap"><div style="flex:1;min-width:260px"><div class="muted">${es('Pregunta', 'Հարց')} ${k + 1} · ${PR[k].toLocaleString('es')} €</div><h3 style="font-size:20px">${es(q.q, q.qhy)}</h3><div class="choices opts"></div><div class="lifes" style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap"></div><div class="hint muted" style="margin-top:8px"></div></div><div class="ladder">${PR.map((p, i) => `<div class="${i === k ? 'cur' : ''}">${i + 1}. ${p.toLocaleString('es')} €</div>`).join('')}</div></div>`;
    speak(q.q);
    const O = m.el.querySelector('.opts'); const letters = ['A', 'B', 'C', 'D'];
    const bs = optionButtons(O, order.map((o, i) => `${letters[i]}: ${o.a}`), order.findIndex(o => o.ok), (ok) => {
      if (ok) { k++; if (k >= qs.length) { endScreen(m, { score: k, total: qs.length, id: 'millonario', extra: `<h3>💰 ${es('¡Eres millonaria!', 'Դու միլիոնատեր ես։')}</h3>` }); } else { speak('¡Correcto!'); show(); } }
      else { const safe = k >= 8 ? PR[7] : k >= 4 ? PR[3] : 0; endScreen(m, { score: k, total: qs.length, id: 'millonario', extra: `<p>${es(`Te llevas ${safe} € del juego.`, `Խաղից տանում ես ${safe} եվրո։`)}</p>` }); }
    });
    const L = m.el.querySelector('.lifes'), hint = m.el.querySelector('.hint');
    if (life.fifty) L.appendChild(btn('50:50', '50:50', () => { life.fifty = false; let n = 0; order.forEach((o, i) => { if (!o.ok && n < 2) { bs[i].disabled = true; bs[i].style.opacity = 0.3; n++; } }); }, 'small ghost'));
    if (life.publico) L.appendChild(btn('👥 Público', 'Հանդիսատես', () => { life.publico = false; const ci = order.findIndex(o => o.ok); const pc = order.map((o, i) => i === ci ? 50 + Math.floor(Math.random() * 30) : 0); let rest = 100 - pc[ci]; order.forEach((o, i) => { if (i !== ci) { const v = Math.floor(Math.random() * rest * 0.7); pc[i] = v; rest -= v; } }); pc[(ci + 1) % 4] += rest; hint.innerHTML = '👥 ' + order.map((o, i) => `${letters[i]}: ${pc[i]}%`).join(' · '); }, 'small ghost'));
    if (life.llamada) L.appendChild(btn('📞 Llamada', 'Զանգ', () => { life.llamada = false; const ci = order.findIndex(o => o.ok); const txt = `Hola, Gayane. Creo que es la ${letters[ci]}: «${order[ci].a}». Estoy casi segura.`; hint.innerHTML = '📞 ' + es(txt, `Բարև, Գայանե։ Կարծում եմ՝ ${letters[ci]}-ն է։ Գրեթե վստահ եմ։`); speak(txt, { gender: 'f' }); }, 'small ghost'));
  };
  show();
}

// ---------- QUIZ ----------
function quiz(source = QUIZ, id = 'quiz', title = ['Concurso de preguntas', 'Հարցերի մրցույթ']) {
  const m = gameModal(title[0], title[1]);
  const L = lvl(); const qs = shuffle(source.filter(q => !q.l || q.l <= L)).slice(0, 10);
  let k = 0, score = 0;
  const show = () => {
    const q = qs[k]; const order = shuffle(q.a.map((a, i) => ({ a, ok: i === q.c })));
    m.el.innerHTML = `<div class="muted">${k + 1} / ${qs.length} · ⭐ ${score}</div><h3 style="font-size:20px">${es(q.q, q.qhy || q.hy)}</h3><div class="choices"></div>`;
    speak(q.q);
    optionButtons(m.el.querySelector('.choices'), order.map(o => o.a), order.findIndex(o => o.ok), ok => { if (ok) score++; k++; if (k >= qs.length) endScreen(m, { score, total: qs.length, id }); else show(); });
  };
  show();
}

// ---------- CRUCIGRAMA ----------
function makeCrossword(words) {
  const grid = new Map(); const placed = [];
  const key = (x, y) => x + ',' + y;
  const can = (w, x, y, dir) => {
    let cross = 0;
    for (let i = 0; i < w.length; i++) {
      const cx = x + (dir ? 0 : i), cy = y + (dir ? i : 0); const c = grid.get(key(cx, cy));
      if (c && c !== w[i]) return -1;
      if (c) cross++;
      else { // vecinos laterales vacíos
        const n1 = dir ? key(cx - 1, cy) : key(cx, cy - 1), n2 = dir ? key(cx + 1, cy) : key(cx, cy + 1);
        if (grid.has(n1) || grid.has(n2)) return -1;
      }
    }
    const b = dir ? key(x, y - 1) : key(x - 1, y), a = dir ? key(x, y + w.length) : key(x + w.length, y);
    if (grid.has(b) || grid.has(a)) return -1;
    return cross;
  };
  const put = (w, x, y, dir, clue) => { for (let i = 0; i < w.length; i++) grid.set(key(x + (dir ? 0 : i), y + (dir ? i : 0)), w[i]); placed.push({ w, x, y, dir, clue }); };
  const sorted = [...words].sort((a, b) => b[0].length - a[0].length);
  put(sorted[0][0], 0, 0, 0, sorted[0]);
  for (const wd of sorted.slice(1)) {
    const w = wd[0]; let done = false;
    for (const p of shuffle(placed)) {
      for (let i = 0; i < p.w.length && !done; i++) for (let j = 0; j < w.length && !done; j++) {
        if (p.w[i] !== w[j]) continue;
        const dir = 1 - p.dir; const px = p.x + (p.dir ? 0 : i), py = p.y + (p.dir ? i : 0);
        const x = dir ? px : px - j, y = dir ? py - j : py;
        if (can(w, x, y, dir) > 0) { put(w, x, y, dir, wd); done = true; }
      }
      if (done) break;
    }
  }
  return { grid, placed };
}
function crucigrama() {
  const m = gameModal('Crucigrama de invierno', 'Ձմեռային խաչբառ');
  const set = CROSSWORD_SETS[Math.floor(Math.random() * CROSSWORD_SETS.length)];
  const { grid, placed } = makeCrossword(set);
  const xs = [...grid.keys()].map(k => +k.split(',')[0]), ys = [...grid.keys()].map(k => +k.split(',')[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), W = Math.max(...xs) - x0 + 1, H = Math.max(...ys) - y0 + 1;
  const nums = new Map(); placed.forEach((p, i) => { p.n = i + 1; nums.set(p.x + ',' + p.y, (nums.get(p.x + ',' + p.y) ? nums.get(p.x + ',' + p.y) + '/' : '') + (i + 1)); });
  const cw = h('div', { class: 'cw' }); cw.style.gridTemplateColumns = `repeat(${W}, 34px)`;
  const inputs = new Map();
  for (let y = y0; y < y0 + H; y++) for (let x = x0; x < x0 + W; x++) {
    const k = x + ',' + y;
    if (grid.has(k)) { const c = h('div', { class: 'cell' }); const inp = h('input', { maxlength: '1', autocomplete: 'off' }); inp.addEventListener('keydown', e => e.stopPropagation()); inp.addEventListener('input', () => { inp.value = inp.value.toUpperCase(); }); c.appendChild(inp); if (nums.has(k)) c.appendChild(h('small', {}, nums.get(k))); cw.appendChild(c); inputs.set(k, inp); }
    else cw.appendChild(h('div', { class: 'blk' }));
  }
  m.el.appendChild(cw);
  const clues = h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:12px' });
  for (const dir of [0, 1]) {
    const col = h('div', {}, `<b>${es(dir ? 'Vertical' : 'Horizontal', dir ? 'Ուղղահայաց' : 'Հորիզոնական')}</b>`);
    placed.filter(p => p.dir === dir).forEach(p => { const d = h('div', { style: 'margin:4px 0' }, `${p.n}. ${es(p.clue[1], p.clue[2])} <span class="muted">(${p.w.length})</span>`); col.appendChild(d); });
    clues.appendChild(col);
  }
  m.el.appendChild(clues);
  const row = h('div', { style: 'display:flex;gap:8px;justify-content:center;margin-top:10px' });
  row.appendChild(btn('Comprobar', 'Ստուգել', () => {
    let ok = 0;
    placed.forEach(p => { let good = true; for (let i = 0; i < p.w.length; i++) { const k = (p.x + (p.dir ? 0 : i)) + ',' + (p.y + (p.dir ? i : 0)); if (noAcc(inputs.get(k).value) !== noAcc(p.w[i])) good = false; } if (good) ok++; for (let i = 0; i < p.w.length; i++) { const k = (p.x + (p.dir ? 0 : i)) + ',' + (p.y + (p.dir ? i : 0)); const inp = inputs.get(k); if (good) inp.style.background = '#2e9d7f'; } });
    if (ok === placed.length) { placed.forEach(p => learnWord(p.w.toLowerCase())); endScreen(m, { score: ok, total: placed.length, id: 'crucigrama' }); }
    else { sfx('bad'); toast(`Tienes ${ok} de ${placed.length} palabras bien.`, `${placed.length}-ից ${ok} բառը ճիշտ է։`, '✏️'); }
  }, 'ok'));
  row.appendChild(btn('Pista', 'Հուշում', () => { const empty = [...inputs.entries()].filter(([k, i]) => noAcc(i.value) !== noAcc(grid.get(k))); if (!empty.length) return; const [k, inp] = empty[Math.floor(Math.random() * empty.length)]; inp.value = grid.get(k); inp.style.background = '#8e24aa'; }, 'ghost'));
  row.appendChild(btn('Rendirse', 'Հանձնվել', () => endScreen(m, { score: 0, total: placed.length, id: 'crucigrama', extra: `<p>${placed.map(p => p.w).join(', ')}</p>` }), 'ghost small'));
  m.el.appendChild(row);
}

// ---------- ESCUCHA ----------
function escucha() {
  const m = gameModal('Escucha y adivina', 'Լսիր և գուշակիր');
  const items = shuffle(LISTEN).slice(0, 8); let k = 0, score = 0;
  const show = () => {
    const [w, ...rest] = items[k]; const hy = rest.pop(); const opts = shuffle([w, ...rest]);
    m.el.innerHTML = `<div class="muted">${k + 1} / ${items.length}</div><div style="text-align:center;margin:14px"><button class="btn play" style="font-size:28px">🔊 ${es('Escuchar', 'Լսել')}</button><div class="muted" style="margin-top:6px">${es('¿Qué palabra has oído?', 'Ո՞ր բառը լսեցիր։')}</div></div><div class="choices"></div>`;
    const play = () => speak(w, { rate: 0.8 }); play(); m.el.querySelector('.play').onclick = play;
    optionButtons(m.el.querySelector('.choices'), opts, opts.indexOf(w), ok => { if (ok) { score++; learnWord(w); } toast(`${w} = ${hy}`, '', ok ? '✅' : '❌', 1800); k++; if (k >= items.length) endScreen(m, { score, total: items.length, id: 'escucha' }); else setTimeout(show, 300); });
  };
  show();
}

// ---------- CONSTRUYE FRASES ----------
function frases() {
  const m = gameModal('Construye frases', 'Կազմիր նախադասություններ');
  const L = lvl(); const pool = SENTENCES.filter((s, i) => L >= 3 || i < 14 + L * 2);
  const items = shuffle(pool).slice(0, 6); let k = 0, score = 0;
  const show = () => {
    const [sent, hy] = items[k]; const words = sent.split(' '); const shuffled = shuffle(words.map((w, i) => ({ w, i }))); let built = []; let errors = 0;
    m.el.innerHTML = `<div class="muted">${k + 1} / ${items.length}</div><p>🇦🇲 <b>${hy}</b></p><div class="words built"></div><div class="words pool"></div><div class="bt" style="display:flex;gap:8px;justify-content:center"></div>`;
    const B = m.el.querySelector('.built'), Pl = m.el.querySelector('.pool');
    const render = () => {
      B.innerHTML = ''; Pl.innerHTML = '';
      built.forEach((o, j) => { const c = h('button', { class: 'chip' }, o.w); c.onclick = () => { built.splice(j, 1); render(); }; B.appendChild(c); });
      shuffled.filter(o => !built.includes(o)).forEach(o => { const c = h('button', { class: 'chip' }, o.w); c.onclick = () => { built.push(o); sfx('click'); render(); if (built.length === words.length) check(); }; Pl.appendChild(c); });
    };
    const check = () => {
      const txt = built.map(o => o.w).join(' ');
      if (txt === sent) { sfx('ok'); markCorrect(); if (!errors) score++; speak(sent); B.style.background = '#2e9d7f55'; setTimeout(() => { k++; if (k >= items.length) endScreen(m, { score, total: items.length, id: 'frases' }); else show(); }, 1600); }
      else { errors++; sfx('bad'); B.style.background = '#c6282855'; toast('El orden no es correcto. Inténtalo otra vez.', 'Հերթականությունը ճիշտ չէ։ Կրկին փորձիր։', '🔁'); }
    };
    const bt = m.el.querySelector('.bt');
    bt.appendChild(btn('🔊 Escuchar la frase', 'Լսել նախադասությունը', () => speak(sent), 'ghost small'));
    bt.appendChild(btn('Borrar', 'Ջնջել', () => { built = []; B.style.background = ''; render(); }, 'ghost small'));
    render();
  };
  show();
}

// ---------- GRAMÁTICA ----------
function gramatica() {
  const m = gameModal('Corrige los errores', 'Ուղղիր սխալները');
  const L = lvl(); const items = shuffle(GRAMMAR.filter((g, i) => L >= 3 || i < 8 + L * 2)).slice(0, 8); let k = 0, score = 0;
  const show = () => {
    const g = items[k]; const opts = shuffle([g.ok, ...g.alt]);
    m.el.innerHTML = `<div class="muted">${k + 1} / ${items.length}</div><p>${es('Esta frase tiene un error:', 'Այս նախադասությունը սխալ ունի․')}</p><h3 style="text-decoration:line-through wavy #ff6b6b">${g.bad}</h3><p>${es('¿Cuál es la frase correcta?', 'Ո՞րն է ճիշտ նախադասությունը։')}</p><div class="choices"></div><p class="why muted"></p>`;
    optionButtons(m.el.querySelector('.choices'), opts, opts.indexOf(g.ok), ok => {
      if (ok) score++;
      m.el.querySelector('.why').innerHTML = '💡 ' + g.why; speak(g.ok);
      setTimeout(() => { k++; if (k >= items.length) endScreen(m, { score, total: items.length, id: 'gramatica' }); else show(); }, 2200);
    });
  };
  show();
}

// ---------- LABERINTO ----------
function laberinto() {
  const m = gameModal('El laberinto de las palabras', 'Բառերի լաբիրինթոս');
  const N = 7 + lvl() * 2; const cells = []; for (let i = 0; i < N * N; i++) cells.push({ v: false, w: [1, 1, 1, 1] }); // N E S O
  const idx = (x, y) => y * N + x;
  const stack = [[0, 0]]; cells[0].v = true;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const nb = [[0, -1, 0, 2], [1, 0, 1, 3], [0, 1, 2, 0], [-1, 0, 3, 1]].filter(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < N && ny < N && !cells[idx(nx, ny)].v; });
    if (!nb.length) { stack.pop(); continue; }
    const [dx, dy, a, b] = nb[Math.floor(Math.random() * nb.length)];
    cells[idx(x, y)].w[a] = 0; cells[idx(x + dx, y + dy)].w[b] = 0; cells[idx(x + dx, y + dy)].v = true; stack.push([x + dx, y + dy]);
  }
  // palabras escondidas en el laberinto
  const WORDS = shuffle([['🧣', 'bufanda', 'շարֆ'], ['🧤', 'guantes', 'ձեռնոցներ'], ['⛄', 'muñeco', 'ձնեմարդ'], ['🎁', 'regalo', 'նվեր'], ['☕', 'chocolate', 'շոկոլադ'], ['⭐', 'estrella', 'աստղ'], ['🔑', 'llave', 'բանալի']]).slice(0, 3);
  const items = WORDS.map(w => ({ w, x: 1 + Math.floor(Math.random() * (N - 2)), y: 1 + Math.floor(Math.random() * (N - 2)), got: false }));
  let px = 0, py = 0, moves = 0;
  m.el.innerHTML = `<p>${es('Llega a la salida 🚪 y recoge las cosas por el camino. Usa los botones en español o las flechas.', 'Հասիր ելքին 🚪 և ճանապարհին հավաքիր իրերը։ Օգտագործիր իսպաներեն կոճակները կամ սլաքները։')}</p><canvas class="mz" width="420" height="420"></canvas><div class="got" style="text-align:center;margin:6px"></div><div class="dirs" style="display:grid;grid-template-columns:repeat(3,auto);gap:6px;justify-content:center"></div>`;
  const cv = m.el.querySelector('canvas'), c = cv.getContext('2d'), S = 420 / N;
  const draw = () => {
    c.fillStyle = '#1d1328'; c.fillRect(0, 0, 420, 420); c.strokeStyle = '#c9b6ff'; c.lineWidth = 3; c.lineCap = 'round';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const w = cells[idx(x, y)].w; const X = x * S, Y = y * S; c.beginPath(); if (w[0]) { c.moveTo(X, Y); c.lineTo(X + S, Y); } if (w[1]) { c.moveTo(X + S, Y); c.lineTo(X + S, Y + S); } if (w[2]) { c.moveTo(X, Y + S); c.lineTo(X + S, Y + S); } if (w[3]) { c.moveTo(X, Y); c.lineTo(X, Y + S); } c.stroke(); }
    c.font = `${S * 0.6}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('🚪', (N - 0.5) * S, (N - 0.5) * S);
    items.forEach(it => { if (!it.got) c.fillText(it.w[0], (it.x + 0.5) * S, (it.y + 0.5) * S); });
    c.fillText('💃', (px + 0.5) * S, (py + 0.5) * S);
    m.el.querySelector('.got').innerHTML = items.map(it => it.got ? `✅ ${es(it.w[1], it.w[2])}` : `⬜ ${it.w[0]}`).join(' · ');
  };
  const move = (d) => {
    const dd = { arriba: [0, -1, 0], derecha: [1, 0, 1], abajo: [0, 1, 2], izquierda: [-1, 0, 3] }[d];
    if (cells[idx(px, py)].w[dd[2]]) { sfx('bad'); return; }
    px += dd[0]; py += dd[1]; moves++; sfx('step');
    items.forEach(it => { if (!it.got && it.x === px && it.y === py) { it.got = true; sfx('coin'); speak(`¡Has encontrado ${it.w[1] === 'guantes' ? 'los' : it.w[1] === 'llave' || it.w[1] === 'bufanda' || it.w[1] === 'estrella' ? 'la' : 'el'} ${it.w[1]}!`); learnWord(it.w[1]); } });
    draw();
    if (px === N - 1 && py === N - 1) { const got = items.filter(i => i.got).length; window.removeEventListener('keydown', kd); endScreen(m, { score: got + 1, total: items.length + 1, id: 'laberinto', extra: `<p class="muted">${moves} ${es('pasos', 'քայլ')}</p>` }); }
  };
  const D = m.el.querySelector('.dirs');
  [['', ''], ['arriba', '⬆'], ['', ''], ['izquierda', '⬅'], ['abajo', '⬇'], ['derecha', '➡']].forEach(([d, ic]) => { if (!d) return D.appendChild(h('span')); D.appendChild(btn(`${ic} ${d}`, { arriba: 'վերև', abajo: 'ներքև', izquierda: 'ձախ', derecha: 'աջ' }[d], () => move(d), 'small')); });
  const kd = (e) => { const d = { ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izquierda', ArrowRight: 'derecha' }[e.code]; if (d && !m.closed) { e.preventDefault(); move(d); } if (m.closed) window.removeEventListener('keydown', kd); };
  window.addEventListener('keydown', kd);
  draw();
}

// ---------- DIÁLOGOS CON VOZ / PRONUNCIACIÓN ----------
async function dialogos() {
  const pick = await choose('Diálogos con voz', 'Ձայնային երկխոսություններ', [
    { es: '🎤 Practicar la pronunciación', hy: 'Արտասանության պարապմունք', value: 'pron' },
    { es: '☕ En la cafetería', hy: 'Սրճարանում', value: 'cafe' },
    { es: '🍽️ En el restaurante', hy: 'Ռեստորանում', value: 'rest' },
    { es: '🚆 En la estación de tren', hy: 'Երկաթուղային կայարանում', value: 'tren' },
    { es: '🐾 En el veterinario', hy: 'Անասնաբույժի մոտ', value: 'vet' },
  ]);
  if (!pick) return;
  if (pick !== 'pron') {
    const lines = { cafe: () => PLACES.cafeOrder(G.hour), rest: PLACES.restaurant, tren: PLACES.station, vet: PLACES.vet }[pick]();
    const r = await talk(lines, {});
    reward({ xp: 10 + r.score * 5, stars: r.score === r.total ? 1 : 0, reason: 'Diálogo' });
    return;
  }
  const m = gameModal('Practicar la pronunciación', 'Արտասանության պարապմունք');
  const items = shuffle(SENTENCES).slice(0, 5); let k = 0, total = 0;
  const show = () => {
    const [s, hy] = items[k];
    m.el.innerHTML = `<div class="muted">${k + 1} / ${items.length}</div><h3 style="font-size:22px">${es(s, hy)}</h3><p class="muted">${hy}</p><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap" class="bt"></div><div class="res sub"></div>`;
    const bt = m.el.querySelector('.bt'), res = m.el.querySelector('.res');
    bt.appendChild(btn('🔊 Escuchar', 'Լսել', () => speak(s, { rate: 0.85 }), 'ghost'));
    if (canRecognize) bt.appendChild(btn('🎤 Repetir', 'Կրկնել', async () => {
      res.innerHTML = '🎙️ ' + es('Escuchando…', 'Լսում եմ…');
      const alts = await listen(); if (!alts) { res.innerHTML = es('No te he oído.', 'Չլսեցի։'); return; }
      const sc = Math.round(bestScore(alts, s) * 100); total += sc;
      res.innerHTML = `«${alts[0]}»<br><b style="font-size:30px;color:${sc >= 80 ? '#5ef0a8' : sc >= 55 ? '#ffd54f' : '#ff8a8a'}">${sc}%</b> ${sc >= 80 ? '🌟' : ''}`;
      sfx(sc >= 55 ? 'ok' : 'bad');
      if (sc >= 55) setTimeout(() => { k++; if (k >= items.length) endScreen(m, { score: Math.round(total / items.length / 10), total: 10, id: 'dialogos' }); else show(); }, 1700);
    }, 'ok'));
    else res.innerHTML = es('Tu navegador no permite reconocer la voz. Escucha y repite en voz alta.', 'Քո դիտարկիչը չի ճանաչում ձայնը։ Լսիր և կրկնիր բարձրաձայն։');
    bt.appendChild(btn('Siguiente', 'Հաջորդը', () => { k++; if (k >= items.length) endScreen(m, { score: Math.round(total / items.length / 10), total: 10, id: 'dialogos' }); else show(); }, 'ghost small'));
    speak(s, { rate: 0.85 });
  };
  show();
}

// ---------- BUSCA POR PISTAS ----------
const OBJ = [
  ['🍎', 'manzana', 'Es una fruta redonda y roja.'], ['🧣', 'bufanda', 'Se pone alrededor del cuello cuando hace frío.'], ['🔑', 'llave', 'Sirve para abrir la puerta.'], ['☂️', 'paraguas', 'Lo usas cuando llueve.'],
  ['🕶️', 'gafas de sol', 'Las llevas en los ojos cuando hace sol.'], ['📚', 'libros', 'Los lees en la biblioteca.'], ['⏰', 'despertador', 'Suena por la mañana para despertarte.'], ['🎸', 'guitarra', 'Instrumento con seis cuerdas, típico del flamenco.'],
  ['🧤', 'guantes', 'Los llevas en las manos en invierno.'], ['🕯️', 'vela', 'Da luz y tiene fuego.'], ['🥛', 'leche', 'Bebida blanca que dan las vacas.'], ['🎄', 'árbol de Navidad', 'Lo decoras en diciembre con luces.'],
  ['⛸️', 'patines', 'Los usas en la pista de hielo.'], ['🧸', 'osito de peluche', 'Juguete suave con forma de animal.'], ['🍞', 'pan', 'Lo compras en la panadería.'], ['🚲', 'bicicleta', 'Tiene dos ruedas y pedales.'],
  ['📷', 'cámara', 'Sirve para hacer fotos.'], ['🎂', 'tarta', 'La comes en tu cumpleaños.'], ['🪑', 'silla', 'Sirve para sentarse.'], ['🛏️', 'cama', 'Duermes en ella.'],
];
function busca() {
  const m = gameModal('Busca por pistas', 'Գտիր հուշումներով');
  const items = shuffle(OBJ).slice(0, 12); const targets = shuffle(items).slice(0, 6); let k = 0, score = 0, tries = 0;
  const show = () => {
    const t = targets[k];
    m.el.innerHTML = `<div class="muted">${k + 1} / ${targets.length}</div><h3>🔎 ${es(t[2], '')}</h3><div class="grid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px"></div>`;
    speak(t[2]); tries = 0;
    const G2 = m.el.querySelector('.grid');
    items.forEach(it => {
      const b = h('button', { class: 'chip', style: 'font-size:38px;padding:10px' }, it[0]);
      b.onclick = () => {
        if (it === t) { sfx('ok'); if (!tries) score++; speak(`¡Sí! ${it[1]}.`); learnWord(it[1].split(' ')[0]); b.style.background = '#2e9d7f'; b.innerHTML += `<div style="font-size:13px">${it[1]}</div>`; setTimeout(() => { k++; if (k >= targets.length) endScreen(m, { score, total: targets.length, id: 'busca' }); else show(); }, 1300); }
        else { tries++; sfx('bad'); b.style.opacity = 0.35; toast(`Eso es: ${it[1]}`, '', '❌', 1500); speak(`No, eso es ${it[1]}.`); }
      };
      G2.appendChild(b);
    });
  };
  show();
}

function logica() { quiz(LOGIC, 'logica', ['Problemas de lógica', 'Տրամաբանական խնդիրներ']); }

export const GAMES = { pasapalabra, millonario, quiz: () => quiz(), crucigrama, escucha, frases, gramatica, laberinto, logica, dialogos, busca };
export function openAcademyGame(id) { if (GAMES[id]) GAMES[id](); }
