// Música procedural de invierno, emisoras de radio, motor y efectos de sonido (Web Audio)
let ctx, master, musicGain, sfxGain, reverb, ambGain;
let started = false;
const vol = { music: 0.5, sfx: 0.8 };

export function initAudio() {
  if (started) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
  musicGain = ctx.createGain(); musicGain.gain.value = vol.music * 0.5; musicGain.connect(master);
  sfxGain = ctx.createGain(); sfxGain.gain.value = vol.sfx; sfxGain.connect(master);
  ambGain = ctx.createGain(); ambGain.gain.value = 0.0; ambGain.connect(sfxGain);
  reverb = ctx.createConvolver();
  reverb.buffer = impulse(2.8, 2.5);
  const rvg = ctx.createGain(); rvg.gain.value = 0.45;
  reverb.connect(rvg); rvg.connect(musicGain);
  started = true;
  startAmbience();
  setInterval(scheduler, 40);
}

export function setVolumes(music, sfx) {
  vol.music = music; vol.sfx = sfx;
  if (!started) return;
  musicGain.gain.setTargetAtTime(music * 0.5, ctx.currentTime, 0.1);
  sfxGain.gain.setTargetAtTime(sfx, ctx.currentTime, 0.1);
}

function impulse(sec, decay) {
  const len = ctx.sampleRate * sec;
  const b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return b;
}

let noiseBuf;
function noise() {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; return s;
}

const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

function tone(t, midi, dur, { type = 'sine', gain = 0.2, attack = 0.005, release = 0.3, dest, rev = 0.5, detune = 0, filter } = {}) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = mtof(midi); o.detune.value = detune;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.setTargetAtTime(0, t + dur, release / 3);
  let node = o;
  if (filter) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter; o.connect(f); node = f; }
  node.connect(g);
  g.connect(dest || musicGain);
  if (rev) { const rg = ctx.createGain(); rg.gain.value = rev; g.connect(rg); rg.connect(reverb); }
  o.start(t); o.stop(t + dur + release + 0.1);
}

function drum(t, kind, gain = 0.5, dest) {
  dest = dest || musicGain;
  if (kind === 'kick') {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.32);
  } else {
    const n = noise(); const f = ctx.createBiquadFilter(); const g = ctx.createGain();
    f.type = kind === 'hat' ? 'highpass' : 'bandpass';
    f.frequency.value = kind === 'hat' ? 7000 : kind === 'clap' ? 1500 : 1800;
    const dur = kind === 'hat' ? 0.05 : kind === 'clap' ? 0.12 : 0.18;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    n.connect(f); f.connect(g); g.connect(dest); n.start(t); n.stop(t + dur + 0.02);
    if (kind === 'clap') { const rg = ctx.createGain(); rg.gain.value = 0.3; g.connect(rg); rg.connect(reverb); }
  }
}

function pluck(t, midi, gain = 0.25, dur = 0.6) {
  // guitarra: dos osciladores con decaimiento rápido y filtro
  tone(t, midi, 0.02, { type: 'sawtooth', gain, attack: 0.002, release: dur, filter: 2200, rev: 0.35 });
  tone(t, midi + 12, 0.01, { type: 'triangle', gain: gain * 0.4, attack: 0.002, release: dur * 0.6, rev: 0.3 });
}

// ---- Emisoras / estilos ----
const C_PROG = [[48, 55, 64, 71], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 59, 65]];
const MELODY = [76, 79, 81, 79, 76, 74, 72, 74, 76, 0, 72, 0, 69, 72, 74, 0];
export const STATIONS = {
  invierno: { name: 'Radio Nieve', hy: 'Ռադիո Ձյուն', bpm: 76, step(s, t, sp) {
    const bar = Math.floor(s / 16) % 4, i = s % 16; const ch = C_PROG[bar];
    if (i === 0) ch.forEach(n => tone(t, n, sp * 15, { type: 'sine', gain: 0.05, attack: 0.8, release: 1.5, rev: 0.8 }));
    if (i % 2 === 0) { const m = MELODY[(i + bar * 3) % 16]; if (m) tone(t, m + 12, sp, { type: 'triangle', gain: 0.07, release: 1.2, rev: 0.9 }); }
    if (i % 4 === 0) tone(t, ch[0] - 12, sp * 3, { type: 'sine', gain: 0.08, attack: 0.02, release: 0.5, rev: 0.1 });
  } },
  flamenco: { name: 'Radio Flamenca', hy: 'Ֆլամենկո ռադիո', bpm: 112, step(s, t, sp) {
    const i = s % 12; const bar = Math.floor(s / 12) % 4;
    const chords = [[52, 59, 64, 67, 71], [53, 60, 65, 69], [55, 62, 67, 71], [53, 60, 65, 69]];
    if ([0, 3, 6, 8, 10].includes(i)) drum(t, 'clap', 0.25);
    if (i === 0 || i === 6) chords[bar].forEach((n, k) => pluck(t + k * 0.018, n, 0.08));
    if (i % 2 === 1) pluck(t, [64, 65, 67, 65, 64, 62][(i + bar) % 6] + 12, 0.07, 0.35);
    if (i === 0) tone(t, chords[bar][0] - 12, sp * 6, { type: 'sine', gain: 0.1, release: 0.4, rev: 0 });
  } },
  pop: { name: 'Los 40 de Invierno', hy: 'Ձմեռային փոփ', bpm: 100, step(s, t, sp) {
    const i = s % 16, bar = Math.floor(s / 16) % 4; const ch = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]][bar];
    if (i % 4 === 0) drum(t, 'kick', 0.5); if (i % 8 === 4) drum(t, 'snare', 0.25); if (i % 2 === 0) drum(t, 'hat', 0.08);
    if (i % 4 === 2) ch.forEach(n => tone(t, n + 12, sp, { type: 'square', gain: 0.025, release: 0.2, filter: 1800 }));
    if (i % 2 === 0) tone(t, ch[0] - 12 + (i % 8 === 6 ? 7 : 0), sp, { type: 'sawtooth', gain: 0.05, filter: 500, release: 0.1, rev: 0 });
    if ([0, 3, 6, 10, 12].includes(i)) tone(t, ch[(i / 3 | 0) % 3] + 24, sp * 1.5, { type: 'triangle', gain: 0.05, release: 0.3 });
  } },
  lofi: { name: 'Lo-fi Madrid', hy: 'Լո-ֆայ Մադրիդ', bpm: 80, step(s, t, sp) {
    const i = s % 16, bar = Math.floor(s / 16) % 2; const ch = bar ? [50, 53, 57, 60, 64] : [55, 59, 62, 65, 69];
    if (i === 0 || i === 10) drum(t, 'kick', 0.4); if (i === 4 || i === 12) drum(t, 'snare', 0.15); if (i % 2 === 0) drum(t, 'hat', 0.05);
    if (i === 0) ch.forEach((n, k) => tone(t + k * 0.03, n, sp * 12, { type: 'sine', gain: 0.04, attack: 0.05, release: 0.8, rev: 0.6 }));
  } },
  bachata: { name: 'Bachata', hy: 'Բաչատա', bpm: 128, step(s, t, sp) {
    const i = s % 8, bar = Math.floor(s / 8) % 4; const root = [57, 50, 52, 57][bar];
    if (i % 2 === 0) drum(t, 'hat', 0.08); if (i === 0 || i === 4) drum(t, 'kick', 0.35); if (i === 6) drum(t, 'snare', 0.2);
    if (i === 6) drum(t + sp * 0.5, 'hat', 0.15);
    pluck(t, root + 12 + [0, 7, 12, 7, 3, 7, 12, 7][i], 0.06, 0.3);
    if (i === 0) tone(t, root - 12, sp * 3, { type: 'sine', gain: 0.12, release: 0.2, rev: 0 });
  } },
  salsa: { name: 'Salsa', hy: 'Սալսա', bpm: 180, step(s, t, sp) {
    const i = s % 16, bar = Math.floor(s / 16) % 2; const r = bar ? 55 : 60;
    if ([0, 3, 6, 10, 12].includes(i)) drum(t, 'clap', 0.18);
    if (i % 2 === 0) drum(t, 'hat', 0.06);
    if ([0, 6, 8, 14].includes(i)) tone(t, r - 12 + (i > 7 ? 7 : 0), sp * 2, { type: 'sine', gain: 0.12, release: 0.15, rev: 0 });
    if ([0, 2, 5, 7, 8, 10, 13, 15].includes(i)) tone(t, r + 12 + [0, 4, 7, 12][(i + bar) % 4], sp, { type: 'square', gain: 0.02, release: 0.1, filter: 2500 });
  } },
  hiphop: { name: 'Hip-hop', hy: 'Հիփ-հոփ', bpm: 92, step(s, t, sp) {
    const i = s % 16;
    if (i === 0 || i === 7 || i === 10) drum(t, 'kick', 0.55); if (i === 4 || i === 12) drum(t, 'clap', 0.3);
    drum(t, 'hat', i % 2 ? 0.03 : 0.07);
    if (i === 0) [45, 48, 52, 55].forEach(n => tone(t, n + 12, sp * 14, { type: 'sine', gain: 0.035, attack: 0.1, release: 0.5, rev: 0.6 }));
    if (i === 0 || i === 7) tone(t, 33, sp * 3, { type: 'sine', gain: 0.18, release: 0.3, rev: 0 });
  } },
  moderno: { name: 'Moderno', hy: 'Ժամանակակից', bpm: 118, step(s, t, sp) {
    const i = s % 16, bar = Math.floor(s / 16) % 4; const ch = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]][bar];
    if (i % 4 === 0) drum(t, 'kick', 0.5); if (i % 8 === 4) drum(t, 'clap', 0.25); if (i % 4 === 2) drum(t, 'hat', 0.1);
    if (i % 2 === 0) ch.forEach(n => tone(t, n + 12, sp * 0.8, { type: 'sawtooth', gain: 0.012, release: 0.1, filter: 3000 }));
    if (i % 4 === 0) tone(t, ch[0] - 24, sp * 2, { type: 'sawtooth', gain: 0.06, filter: 400, release: 0.1, rev: 0 });
  } },
};

let current = null, stepN = 0, nextT = 0;
export function playStation(id) {
  if (!started) return;
  current = id && STATIONS[id] ? id : null;
  stepN = 0; nextT = ctx.currentTime + 0.1;
}
export function currentStation() { return current; }
export function stationBeat() { // segundos por paso y tiempo de audio
  if (!current) return null;
  return { bpm: STATIONS[current].bpm, time: ctx.currentTime };
}
export function audioTime() { return ctx ? ctx.currentTime : performance.now() / 1000; }

function scheduler() {
  if (!current || !ctx) return;
  const st = STATIONS[current];
  const sp = 60 / st.bpm / (current === 'flamenco' ? 3 : current === 'bachata' ? 2 : 4);
  while (nextT < ctx.currentTime + 0.2) {
    try { st.step(stepN, nextT, sp); } catch (e) {}
    nextT += sp; stepN++;
  }
}

// ---- Ambiente urbano ----
let windNode, cityFilter;
function startAmbience() {
  const n = noise(); n.loop = true;
  cityFilter = ctx.createBiquadFilter(); cityFilter.type = 'lowpass'; cityFilter.frequency.value = 300;
  const g = ctx.createGain(); g.gain.value = 0.35;
  n.connect(cityFilter); cityFilter.connect(g); g.connect(ambGain); n.start();
  const w = noise(); w.loop = true;
  const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 600; wf.Q.value = 0.7;
  windNode = ctx.createGain(); windNode.gain.value = 0.08;
  w.connect(wf); wf.connect(windNode); windNode.connect(ambGain); w.start();
  setInterval(() => { if (ctx) wf.frequency.setTargetAtTime(400 + Math.random() * 600, ctx.currentTime, 1.5); }, 2000);
}
export function setAmbience(level) { if (started) ambGain.gain.setTargetAtTime(level, ctx.currentTime, 0.5); }

// ---- Motor ----
let eng;
export function engine(on, rpm = 900, throttle = 0) {
  if (!started) return;
  if (on && !eng) {
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth';
    const o2 = ctx.createOscillator(); o2.type = 'square';
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
    const g = ctx.createGain(); g.gain.value = 0;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(sfxGain);
    o1.start(); o2.start();
    eng = { o1, o2, f, g };
  }
  if (!on && eng) { eng.g.gain.setTargetAtTime(0, ctx.currentTime, 0.1); const e = eng; setTimeout(() => { e.o1.stop(); e.o2.stop(); }, 400); eng = null; return; }
  if (eng) {
    const f0 = rpm / 60 * 2;
    eng.o1.frequency.setTargetAtTime(f0, ctx.currentTime, 0.05);
    eng.o2.frequency.setTargetAtTime(f0 * 0.5, ctx.currentTime, 0.05);
    eng.f.frequency.setTargetAtTime(250 + throttle * 900 + rpm * 0.1, ctx.currentTime, 0.05);
    eng.g.gain.setTargetAtTime(0.05 + throttle * 0.06, ctx.currentTime, 0.08);
  }
}

// ---- Efectos ----
export function sfx(name) {
  if (!started) return;
  const t = ctx.currentTime;
  const d = sfxGain;
  switch (name) {
    case 'click': tone(t, 96, 0.01, { type: 'square', gain: 0.08, release: 0.02, dest: d, rev: 0 }); break;
    case 'tick': tone(t, 84, 0.005, { type: 'square', gain: 0.06, release: 0.03, dest: d, rev: 0 }); break;
    case 'tock': tone(t, 79, 0.005, { type: 'square', gain: 0.05, release: 0.03, dest: d, rev: 0 }); break;
    case 'coin': tone(t, 88, 0.06, { type: 'square', gain: 0.06, dest: d, rev: 0.2 }); tone(t + 0.07, 93, 0.15, { type: 'square', gain: 0.06, dest: d, rev: 0.2 }); break;
    case 'ok': [72, 76, 79, 84].forEach((n, i) => tone(t + i * 0.07, n, 0.1, { type: 'triangle', gain: 0.12, dest: d, rev: 0.4 })); break;
    case 'bad': tone(t, 52, 0.2, { type: 'sawtooth', gain: 0.06, filter: 800, dest: d, rev: 0 }); tone(t + 0.15, 47, 0.3, { type: 'sawtooth', gain: 0.06, filter: 800, dest: d, rev: 0 }); break;
    case 'notify': tone(t, 81, 0.08, { type: 'sine', gain: 0.15, dest: d }); tone(t + 0.12, 88, 0.15, { type: 'sine', gain: 0.15, dest: d }); break;
    case 'horn': tone(t, 64, 0.4, { type: 'sawtooth', gain: 0.08, filter: 1200, dest: d, rev: 0 }); tone(t, 68, 0.4, { type: 'sawtooth', gain: 0.08, filter: 1200, dest: d, rev: 0 }); break;
    case 'door': { const n = noise(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const g = ctx.createGain(); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); n.connect(f); f.connect(g); g.connect(d); n.start(t); n.stop(t + 0.3); break; }
    case 'step': { const n = noise(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 500; const g = ctx.createGain(); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); n.connect(f); f.connect(g); g.connect(d); n.start(t); n.stop(t + 0.15); break; }
    case 'throw': { const n = noise(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2000, t + 0.2); const g = ctx.createGain(); g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); n.connect(f); f.connect(g); g.connect(d); n.start(t); n.stop(t + 0.3); break; }
    case 'splat': { const n = noise(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1200; const g = ctx.createGain(); g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); n.connect(f); f.connect(g); g.connect(d); n.start(t); n.stop(t + 0.2); break; }
    case 'shutter': drum(t, 'hat', 0.4, d); drum(t + 0.06, 'snare', 0.15, d); break;
    case 'crash': { const n = noise(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const g = ctx.createGain(); g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5); n.connect(f); f.connect(g); g.connect(d); n.start(t); n.stop(t + 0.5); drum(t, 'kick', 0.6, d); break; }
    case 'magic': [84, 88, 91, 96, 100].forEach((n, i) => tone(t + i * 0.05, n, 0.2, { type: 'sine', gain: 0.07, dest: d, rev: 0.8 })); break;
    case 'beep': tone(t, 81, 0.12, { type: 'sine', gain: 0.12, dest: d, rev: 0 }); break;
    case 'go': tone(t, 93, 0.4, { type: 'sine', gain: 0.15, dest: d, rev: 0 }); break;
    case 'pour': { const n = noise(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 3; const g = ctx.createGain(); g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(0.2, t + 0.1); g.gain.linearRampToValueAtTime(0, t + 1.0); n.connect(f); f.connect(g); g.connect(d); n.start(t); n.stop(t + 1.1); break; }
    case 'skate': { const n = noise(); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3000; const g = ctx.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); n.connect(f); f.connect(g); g.connect(d); n.start(t); n.stop(t + 0.4); break; }
    case 'meow': { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(700, t); o.frequency.linearRampToValueAtTime(900, t + 0.15); o.frequency.linearRampToValueAtTime(500, t + 0.5); const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.05); g.gain.linearRampToValueAtTime(0, t + 0.5); o.connect(g); g.connect(d); o.start(t); o.stop(t + 0.55); break; }
  }
}
