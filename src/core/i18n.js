// Texto español clicable con traducción al armenio
import { lookupWord, cleanWord } from './dict.js';
import { speak, listen, canRecognize, bestScore } from './speech.js';
import { learnWord, markCorrect } from './save.js';

export const PHRASES = new Map();
const norm = s => s.trim().toLowerCase();

export function T(es, hy) { if (hy) PHRASES.set(norm(es), hy); return es; }
export function hyOf(es) { return PHRASES.get(norm(es)) || ''; }

const escAttr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const escHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Devuelve HTML de una frase española con palabras clicables
export function es(text, hy, cls = '') {
  if (hy) T(text, hy);
  const tr = hy || hyOf(text);
  const words = String(text).split(/(\s+)/).map(p => /^\s+$/.test(p) || !p ? p : `<span class="w">${escHtml(p)}</span>`).join('');
  return `<span class="es ${cls}" data-es="${escAttr(text)}" data-hy="${escAttr(tr)}">${words}</span>`;
}

export function esEl(text, hy, tag = 'span', cls = '') {
  const d = document.createElement('div');
  d.innerHTML = es(text, hy, cls);
  const el = d.firstChild;
  if (tag !== 'span') {
    const w = document.createElement(tag);
    w.appendChild(el);
    return w;
  }
  return el;
}

// ---- Popup de traducción ----
let popup;
function ensurePopup() {
  if (popup) return popup;
  popup = document.createElement('div');
  popup.id = 'tr-popup';
  popup.innerHTML = `
    <button class="tp-close" aria-label="cerrar">✕</button>
    <div class="tp-word"></div>
    <div class="tp-word-hy"></div>
    <div class="tp-sent"></div>
    <div class="tp-sent-hy"></div>
    <div class="tp-actions">
      <button class="tp-say-w">🔊 <span>Palabra</span></button>
      <button class="tp-say-s">🔊 <span>Frase</span></button>
      <button class="tp-mic">🎤 <span>Repite</span></button>
    </div>
    <div class="tp-result"></div>`;
  document.body.appendChild(popup);
  popup.addEventListener('pointerdown', e => e.stopPropagation());
  popup.querySelector('.tp-close').onclick = () => hidePopup();
  return popup;
}
export function hidePopup() { if (popup) popup.classList.remove('show'); }

export function showTranslation(word, sentence, sentHy, x, y) {
  const p = ensurePopup();
  const wClean = cleanWord(word || '');
  const wHy = word ? lookupWord(word) : null;
  p.querySelector('.tp-word').textContent = wClean || sentence;
  p.querySelector('.tp-word-hy').textContent = wHy || (word ? '—' : '');
  p.querySelector('.tp-word-hy').style.display = word ? '' : 'none';
  const single = !sentence || cleanWord(sentence) === wClean;
  p.querySelector('.tp-sent').textContent = single ? '' : sentence;
  p.querySelector('.tp-sent-hy').textContent = sentHy || '';
  p.querySelector('.tp-result').textContent = '';
  p.querySelector('.tp-say-w').style.display = word ? '' : 'none';
  p.querySelector('.tp-say-w').onclick = () => speak(wClean);
  p.querySelector('.tp-say-s').onclick = () => speak(sentence || wClean);
  const mic = p.querySelector('.tp-mic');
  mic.style.display = canRecognize ? '' : 'none';
  mic.onclick = async () => {
    const target = sentence || wClean;
    const r = p.querySelector('.tp-result');
    r.textContent = '🎙️ Escuchando… / Լսում եմ…';
    const alts = await listen();
    if (!alts) { r.textContent = '❔ No te he oído. / Չլսեցի։'; return; }
    const sc = bestScore(alts, target);
    const pct = Math.round(sc * 100);
    r.innerHTML = `«${escHtml(alts[0])}» — <b>${pct}%</b> ` + (sc > 0.75 ? '✅ ¡Muy bien! / Շատ լավ է։' : sc > 0.5 ? '🙂 Casi. / Գրեթե։' : '🔁 Otra vez. / Կրկին փորձիր։');
    if (sc > 0.75) markCorrect();
  };
  if (wClean) learnWord(wClean);
  p.classList.add('show');
  const W = window.innerWidth, H = window.innerHeight;
  const pw = Math.min(340, W - 20);
  p.style.width = pw + 'px';
  const ph = p.offsetHeight || 180;
  let left = Math.max(10, Math.min(W - pw - 10, x - pw / 2));
  let top = y + 18;
  if (top + ph > H - 10) top = Math.max(10, y - ph - 18);
  p.style.left = left + 'px'; p.style.top = top + 'px';
}

let hintEl, hintT;
export function showHint(esTxt, hyTxt, x, y) {
  if (!hyTxt) return;
  if (!hintEl) { hintEl = document.createElement('div'); hintEl.id = 'tr-hint'; document.body.appendChild(hintEl); }
  hintEl.innerHTML = `<b>${escHtml(esTxt)}</b><br>${escHtml(hyTxt)}`;
  hintEl.style.left = Math.max(8, Math.min(window.innerWidth - 260, x - 120)) + 'px';
  hintEl.style.top = Math.max(8, y - 70) + 'px';
  hintEl.classList.add('show');
  clearTimeout(hintT);
  hintT = setTimeout(() => hintEl.classList.remove('show'), 1800);
}

export function initTranslations() {
  ensurePopup();
  document.addEventListener('click', e => {
    const w = e.target.closest && e.target.closest('.w');
    const s = e.target.closest && e.target.closest('.es');
    if (s && !s.closest('.no-tr')) {
      // Dentro de botones: la acción se ejecuta y se muestra una pista breve con la traducción
      if (s.closest('button, .act')) {
        showHint(s.dataset.es, s.dataset.hy, e.clientX, e.clientY);
        if (w) learnWord(cleanWord(w.textContent));
        return;
      }
      e.stopPropagation();
      e.preventDefault();
      showTranslation(w ? w.textContent : null, s.dataset.es, s.dataset.hy, e.clientX, e.clientY);
      return;
    }
    if (!e.target.closest('#tr-popup')) hidePopup();
  }, true);
}
