// Estado del jugador y guardado en localStorage
const KEY = 'gayane-madrid-save-v1';

const listeners = {};
export function on(ev, fn) { (listeners[ev] ||= []).push(fn); }
export function emit(ev, data) { (listeners[ev] || []).forEach(f => { try { f(data); } catch (e) { console.error(e); } }); }

function defaults() {
  return {
    started: false,
    dressV1: true,
    money: 120,
    xp: 0,
    stars: 0,
    learned: {},
    correct: 0,
    missionsDone: [],
    activeMission: null,
    missionStep: 0,
    outfit: { coat: 'rosa', hair: 'larga', hairColor: 'castaño', hat: 'gorro', scarf: 'blanca', boots: 'blancas', acc: 'pendientes', skirt: 'vestido rosa' },
    owned: {
      clothes: ['coat:rosa', 'coat:blanco', 'hair:larga', 'hair:coleta', 'hat:gorro', 'hat:ninguno', 'scarf:blanca', 'scarf:lila', 'boots:blancas', 'acc:pendientes', 'acc:ninguno', 'skirt:vaqueros', 'skirt:vestido rosa', 'skirt:vestido lila'],
      cars: ['compacto'],
      furniture: [],
      gifts: [],
    },
    car: 'compacto',
    achievements: [],
    taxiRides: 0,
    photos: [],
    danceMedals: {},
    gamesBest: {},
    pet: { food: 60, love: 60, clean: 60 },
    hour: 10.5,
    day: 1,
    messages: [],
    tx: [],
    unlocked: ['circuito'],
    pos: null,
    settings: { quality: 'auto', music: 0.5, sfx: 0.8, voice: true, autoSpeak: true, sensitivity: 1, timeSpeed: 1 },
  };
}

export let state = defaults();

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      const def = defaults();
      state = Object.assign(def, d);
      state.settings = Object.assign(def.settings, d.settings || {});
      state.owned = Object.assign(def.owned, d.owned || {});
      state.outfit = Object.assign(def.outfit, d.outfit || {});
      state.pet = Object.assign(def.pet, d.pet || {});
      if (!d.dressV1) { state.dressV1 = true; state.outfit.skirt = 'vestido rosa'; for (const c of ['skirt:vestido rosa', 'skirt:vestido lila']) if (!state.owned.clothes.includes(c)) state.owned.clothes.push(c); }
    }
  } catch (e) { console.warn('save load', e); }
  return state;
}

let saveTimer = null;
export function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn(e); }
  }, 300);
}
export function saveNow() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
export function hasSave() { try { const r = localStorage.getItem(KEY); return !!(r && JSON.parse(r).started); } catch (e) { return false; } }
export function reset() { state = defaults(); localStorage.removeItem(KEY); return state; }

export function level() { return 1 + Math.floor(Math.sqrt(state.xp / 60)); }

export function reward({ money = 0, xp = 0, stars = 0, reason = '' } = {}) {
  state.money += money; state.xp += xp; state.stars += stars;
  if (money) { state.tx.unshift({ d: state.day, h: state.hour, amount: money, es: reason || 'Ingreso', }); state.tx.length = Math.min(state.tx.length, 40); }
  emit('reward', { money, xp, stars, reason });
  emit('stats');
  checkAchievements();
  save();
}

export function spend(amount, reason = 'Compra') {
  if (state.money < amount) return false;
  state.money -= amount;
  state.tx.unshift({ d: state.day, h: state.hour, amount: -amount, es: reason }); state.tx.length = Math.min(state.tx.length, 40); emit('stats'); save(); return true;
}

export function learnWord(w) {
  if (!w) return;
  state.learned[w] = (state.learned[w] || 0) + 1;
  if (state.learned[w] === 1) { emit('stats'); checkAchievements(); }
  save();
}

export function markCorrect() { state.correct++; checkAchievements(); save(); }

export const ACHIEVEMENTS = [
  { id: 'primeras10', es: 'Primeras palabras', hy: 'Առաջին բառերը', desc: ['Aprende 10 palabras', 'Սովորիր 10 բառ'], test: s => Object.keys(s.learned).length >= 10 },
  { id: 'palabras50', es: 'Políglota', hy: 'Բազմալեզու', desc: ['Aprende 50 palabras', 'Սովորիր 50 բառ'], test: s => Object.keys(s.learned).length >= 50 },
  { id: 'palabras150', es: 'Diccionario andante', hy: 'Քայլող բառարան', desc: ['Aprende 150 palabras', 'Սովորիր 150 բառ'], test: s => Object.keys(s.learned).length >= 150 },
  { id: 'taxi1', es: 'Primera carrera', hy: 'Առաջին ուղևորը', desc: ['Termina un viaje en taxi', 'Ավարտիր տաքսու մեկ ուղևորություն'], test: s => s.taxiRides >= 1 },
  { id: 'taxi10', es: 'Taxista de Madrid', hy: 'Մադրիդի տաքսիստ', desc: ['Termina 10 viajes', 'Ավարտիր 10 ուղևորություն'], test: s => s.taxiRides >= 10 },
  { id: 'mision5', es: 'Aventurera', hy: 'Արկածախնդիր', desc: ['Completa 5 misiones', 'Կատարիր 5 առաքելություն'], test: s => s.missionsDone.length >= 5 },
  { id: 'mision20', es: 'Heroína de invierno', hy: 'Ձմռան հերոսուհի', desc: ['Completa 20 misiones', 'Կատարիր 20 առաքելություն'], test: s => s.missionsDone.length >= 20 },
  { id: 'mision40', es: 'Reina de Madrid', hy: 'Մադրիդի թագուհի', desc: ['Completa 40 misiones', 'Կատարիր 40 առաքելություն'], test: s => s.missionsDone.length >= 40 },
  { id: 'rica', es: 'Ahorradora', hy: 'Խնայող', desc: ['Ten 1000 euros', 'Ունեցիր 1000 եվրո'], test: s => s.money >= 1000 },
  { id: 'correctas50', es: 'Estudiante brillante', hy: 'Փայլուն ուսանող', desc: ['50 respuestas correctas', '50 ճիշտ պատասխան'], test: s => s.correct >= 50 },
  { id: 'foto5', es: 'Fotógrafa', hy: 'Լուսանկարչուհի', desc: ['Haz 5 fotos', 'Արա 5 լուսանկար'], test: s => s.photos.length >= 5 },
  { id: 'estrellas30', es: 'Estrella brillante', hy: 'Փայլուն աստղ', desc: ['Consigue 30 estrellas', 'Հավաքիր 30 աստղ'], test: s => s.stars >= 30 },
];

export function checkAchievements() {
  for (const a of ACHIEVEMENTS) {
    if (!state.achievements.includes(a.id) && a.test(state)) {
      state.achievements.push(a.id);
      emit('achievement', a);
    }
  }
}
