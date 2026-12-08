// Voz en español (síntesis) y reconocimiento de voz para comprobar la pronunciación.
let voices = [];
let esVoices = [];
function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  voices = speechSynthesis.getVoices();
  esVoices = voices.filter(v => /^es[-_]ES/i.test(v.lang));
  if (!esVoices.length) esVoices = voices.filter(v => /^es/i.test(v.lang));
}
if ('speechSynthesis' in window) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}

export const speechSettings = { enabled: true, rate: 0.92, autoSpeak: true };

// gender: 'f' | 'm' | undefined — intenta elegir una voz femenina/masculina
export function speak(text, { gender, rate, pitch } = {}) {
  if (!speechSettings.enabled || !('speechSynthesis' in window) || !text) return Promise.resolve();
  return new Promise(resolve => {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[«»]/g, ''));
      u.lang = 'es-ES';
      if (!esVoices.length) loadVoices();
      if (esVoices.length) {
        let v = esVoices[0];
        if (gender) {
          const fem = /(m[oó]nica|paulina|helena|laura|lucia|luc[ií]a|elvira|female|mujer|marisol|esperanza|sabina|conchita|penelope)/i;
          const mal = /(jorge|diego|pablo|juan|carlos|alvaro|male|enrique|raul|miguel)/i;
          const pick = esVoices.find(x => (gender === 'f' ? fem : mal).test(x.name));
          if (pick) v = pick;
        }
        u.voice = v;
      }
      u.rate = rate || speechSettings.rate;
      u.pitch = pitch || (gender === 'm' ? 0.9 : gender === 'f' ? 1.1 : 1);
      u.onend = resolve;
      u.onerror = resolve;
      speechSynthesis.speak(u);
      setTimeout(resolve, Math.min(9000, 1500 + text.length * 90));
    } catch (e) { resolve(); }
  });
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canRecognize = !!SR;

// Escucha una frase y devuelve el texto reconocido (o null)
export function listen({ timeout = 7000 } = {}) {
  return new Promise(resolve => {
    if (!SR) return resolve(null);
    let done = false;
    const rec = new SR();
    rec.lang = 'es-ES';
    rec.interimResults = false;
    rec.maxAlternatives = 3;
    const finish = (v) => { if (!done) { done = true; try { rec.stop(); } catch (e) {} resolve(v); } };
    rec.onresult = (e) => {
      const alts = [];
      for (let i = 0; i < e.results[0].length; i++) alts.push(e.results[0][i].transcript);
      finish(alts);
    };
    rec.onerror = () => finish(null);
    rec.onend = () => finish(null);
    try { rec.start(); } catch (e) { finish(null); }
    setTimeout(() => finish(null), timeout);
  });
}

export function normalize(s) {
  return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zñ0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

function lev(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

export function similarity(a, b) {
  a = normalize(a); b = normalize(b);
  if (!a && !b) return 1;
  const d = lev(a, b);
  return 1 - d / Math.max(a.length, b.length);
}

// Devuelve la mejor puntuación entre alternativas reconocidas
export function bestScore(alts, target) {
  if (!alts) return 0;
  return Math.max(...alts.map(a => similarity(a, target)));
}
