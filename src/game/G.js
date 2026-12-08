// Estado compartido del juego (evita dependencias circulares)
export const G = {
  scene: null, camera: null, renderer: null, env: null, Q: null,
  player: null, car: null, carPhys: null, traffic: null, peds: null, rooms: null, bus: null,
  mode: 'foot', // foot | car | interior | busy
  room: null, // interior activo
  t: 0, dt: 0, hour: 10, paused: true,
  gps: null, // {x,z,es,hy, route:[...]}
  markers: [], // marcadores 3D
  busy: false, // minijuego/diálogo activo que bloquea control
  camMode: 'third', // third | interior
  lights: false, indicator: null, belt: false,
  hooks: { onArrive: [], onEnterRoom: [], onSpot: [], onFrame: [] },
};

export function addHook(name, fn) { G.hooks[name].push(fn); return () => { const i = G.hooks[name].indexOf(fn); if (i >= 0) G.hooks[name].splice(i, 1); }; }
export function runHooks(name, ...a) { for (const f of [...G.hooks[name]]) { try { if (f(...a) === true) return true; } catch (e) { console.error(e); } } return false; }
