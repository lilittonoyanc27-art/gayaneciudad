// Texturas procedurales (canvas) para fachadas, calles, nieve, etc.
import * as THREE from 'three';

const cache = {};
export let maxAniso = 4;
export function setAniso(a) { maxAniso = a; }

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = maxAniso;
  return t;
}
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// Fachada madrileña: piedra/estuco, ventanas con balcones de hierro
// Devuelve { map, emissive } para 1 "módulo" (2 ventanas x 3 plantas), se repite por UV
export function facade(style = 0) {
  const key = 'facade' + style;
  if (cache[key]) return cache[key];
  const W = 256, H = 384;
  const [c, g] = canvas(W, H);
  const [ce, ge] = canvas(W, H);
  const palettes = [
    ['#efe4d2', '#d9c7ad'], ['#f3d9cf', '#ddb8aa'], ['#e9e2ea', '#cbbfd0'], ['#f2e6c9', '#d8c49a'],
    ['#dcd8d4', '#bdb6b0'], ['#f1d6d8', '#d4aeb3'], ['#e6d1b8', '#c7a886'], ['#d7dde6', '#aeb9c8'],
  ];
  const [base, dark] = palettes[style % palettes.length];
  const r = rnd(style * 977 + 13);
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  // ruido de piedra
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.04})`; g.fillRect(r() * W, r() * H, 2, 2); }
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  const floorH = H / 3;
  for (let f = 0; f < 3; f++) {
    const y0 = f * floorH;
    // cornisa
    g.fillStyle = dark; g.fillRect(0, y0 + floorH - 8, W, 6);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, y0 + floorH - 9, W, 1.5);
    for (let k = 0; k < 2; k++) {
      const x0 = 34 + k * 128, ww = 60, wh = 86, wy = y0 + 22;
      // marco
      g.fillStyle = dark; g.fillRect(x0 - 7, wy - 9, ww + 14, wh + 12);
      g.fillStyle = '#fff8'; g.fillRect(x0 - 7, wy - 9, ww + 14, 3);
      // vidrio
      const grd = g.createLinearGradient(0, wy, 0, wy + wh);
      grd.addColorStop(0, '#5d6f86'); grd.addColorStop(1, '#2c3647');
      g.fillStyle = grd; g.fillRect(x0, wy, ww, wh);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(x0, wy); g.lineTo(x0 + ww * 0.6, wy); g.lineTo(x0, wy + wh * 0.6); g.fill();
      g.strokeStyle = '#ece7df'; g.lineWidth = 3; g.strokeRect(x0, wy, ww, wh);
      g.beginPath(); g.moveTo(x0 + ww / 2, wy); g.lineTo(x0 + ww / 2, wy + wh); g.moveTo(x0, wy + wh * 0.35); g.lineTo(x0 + ww, wy + wh * 0.35); g.stroke();
      // contraventanas a veces
      if (r() < 0.4) { g.fillStyle = ['#4d6b5a', '#6a5a7a', '#7a5a4a'][Math.floor(r() * 3)]; g.fillRect(x0 - 16, wy, 10, wh); g.fillRect(x0 + ww + 6, wy, 10, wh); }
      // balcón de hierro
      if (f > 0 || r() < 0.5) {
        g.fillStyle = '#d8d8d8'; g.fillRect(x0 - 12, wy + wh - 2, ww + 24, 5); // nieve en el balcón
        g.strokeStyle = '#222'; g.lineWidth = 2; g.strokeRect(x0 - 10, wy + wh - 30, ww + 20, 30);
        for (let b = 0; b <= 10; b++) { g.beginPath(); g.moveTo(x0 - 10 + b * (ww + 20) / 10, wy + wh - 30); g.lineTo(x0 - 10 + b * (ww + 20) / 10, wy + wh); g.stroke(); }
      }
      // luz nocturna (emisiva)
      const lit = r() < 0.6;
      if (lit) {
        const warm = ['#ffcc88', '#ffd9a8', '#ffe2c4', '#ffc4d8', '#e8d0ff'][Math.floor(r() * 5)];
        ge.fillStyle = warm; ge.globalAlpha = 0.65 + r() * 0.35; ge.fillRect(x0, wy, ww, wh); ge.globalAlpha = 1;
        // marco y cruz oscura
        ge.fillStyle = '#000'; ge.fillRect(x0 + ww / 2 - 2, wy, 4, wh); ge.fillRect(x0, wy + wh * 0.35 - 2, ww, 4);
        if (r() < 0.5) { ge.fillStyle = 'rgba(0,0,0,0.5)'; ge.fillRect(x0 + (r() < 0.5 ? 0 : ww / 2), wy, ww / 2, wh); }
      }
    }
  }
  const map = tex(c), emissive = tex(ce);
  return (cache[key] = { map, emissive });
}

// Planta baja comercial con escaparates
export function shopfront(style = 0) {
  const key = 'shop' + style;
  if (cache[key]) return cache[key];
  const W = 256, H = 128;
  const [c, g] = canvas(W, H); const [ce, ge] = canvas(W, H);
  const cols = ['#3b3347', '#5b2b3b', '#2c3e50', '#4a3b2a', '#3d2b4f'];
  g.fillStyle = cols[style % cols.length]; g.fillRect(0, 0, W, H);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  for (let k = 0; k < 2; k++) {
    const x0 = 14 + k * 128;
    g.fillStyle = '#20252e'; g.fillRect(x0, 34, 100, 90);
    const grd = g.createLinearGradient(0, 34, 0, 124); grd.addColorStop(0, '#ffe7c7'); grd.addColorStop(1, '#c8a27a');
    g.fillStyle = grd; g.globalAlpha = 0.55; g.fillRect(x0 + 4, 38, 92, 82); g.globalAlpha = 1;
    ge.fillStyle = '#ffd7a0'; ge.globalAlpha = 0.75; ge.fillRect(x0 + 4, 38, 92, 82); ge.globalAlpha = 1;
    // toldo
    const aw = ['#c2185b', '#7b1fa2', '#ad1457', '#5e35b1', '#00838f'][(style + k) % 5];
    for (let s = 0; s < 8; s++) { g.fillStyle = s % 2 ? aw : '#f5f5f5'; g.fillRect(x0 - 4 + s * 13.5, 8, 13.5, 22); }
    g.fillStyle = '#fff'; g.fillRect(x0 - 4, 6, 108, 3);
  }
  return (cache[key] = { map: tex(c), emissive: tex(ce) });
}

export function asphalt() {
  if (cache.asphalt) return cache.asphalt;
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#4a4d55'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) { const v = 60 + Math.random() * 40; g.fillStyle = `rgb(${v},${v + 2},${v + 8})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5); }
  // manchas de nieve y huellas
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(235,240,250,${Math.random() * 0.25})`; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 16, 2 + Math.random() * 6, Math.random() * 3, 0, 7); g.fill(); }
  const t = tex(c); return (cache.asphalt = t);
}

// Carretera con líneas: textura a lo largo (v) de 1 tramo de 16m
export function roadTex(wide = false) {
  const key = 'road' + wide;
  if (cache[key]) return cache[key];
  const W = 256, H = 256;
  const [c, g] = canvas(W, H);
  g.drawImage(asphalt().image, 0, 0);
  // nieve acumulada en los bordes
  const eg = g.createLinearGradient(0, 0, W, 0);
  eg.addColorStop(0, 'rgba(245,248,255,0.95)'); eg.addColorStop(0.07, 'rgba(240,244,252,0.35)'); eg.addColorStop(0.12, 'rgba(240,244,252,0)');
  eg.addColorStop(0.88, 'rgba(240,244,252,0)'); eg.addColorStop(0.93, 'rgba(240,244,252,0.35)'); eg.addColorStop(1, 'rgba(245,248,255,0.95)');
  g.fillStyle = eg; g.fillRect(0, 0, W, H);
  // rodadas
  g.fillStyle = 'rgba(30,32,38,0.35)';
  [0.3, 0.38, 0.62, 0.7].forEach(p => g.fillRect(p * W - 6, 0, 12, H));
  // línea central discontinua / doble
  g.fillStyle = '#f2f2ee';
  if (wide) { g.fillRect(W / 2 - 7, 0, 4, H); g.fillRect(W / 2 + 3, 0, 4, H); }
  else g.fillRect(W / 2 - 3, 0, 6, H * 0.55);
  // bordes
  g.fillRect(W * 0.1, 0, 3, H); g.fillRect(W * 0.9 - 3, 0, 3, H);
  return (cache[key] = tex(c));
}

export function crossingTex() {
  if (cache.cross) return cache.cross;
  const [c, g] = canvas(256, 256);
  g.drawImage(asphalt().image, 0, 0);
  g.fillStyle = 'rgba(245,245,240,0.92)';
  for (let i = 0; i < 8; i++) { g.fillRect(i * 32 + 6, 0, 18, 48); g.fillRect(i * 32 + 6, 208, 18, 48); }
  for (let i = 0; i < 8; i++) { g.fillRect(0, i * 32 + 6, 48, 18); g.fillRect(208, i * 32 + 6, 48, 18); }
  return (cache.cross = tex(c, false));
}

export function snowTex() {
  if (cache.snow) return cache.snow;
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#eef2f8'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { const v = 220 + Math.random() * 35; g.fillStyle = `rgba(${v - 8},${v - 4},${v + 5},0.5)`; g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(190,200,225,${Math.random() * 0.12})`; g.beginPath(); g.ellipse(Math.random() * 512, Math.random() * 512, 20 + Math.random() * 60, 8 + Math.random() * 30, Math.random() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(Math.random() * 512, Math.random() * 512, 1, 1); }
  return (cache.snow = tex(c));
}

export function pavementTex() {
  if (cache.pave) return cache.pave;
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#b9b6b4'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const v = 170 + Math.random() * 30;
    g.fillStyle = `rgb(${v},${v - 3},${v - 6})`;
    g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 32 + 1, 30, 30);
  }
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(250,252,255,${0.3 + Math.random() * 0.5})`; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 5 + Math.random() * 25, 4 + Math.random() * 10, Math.random() * 3, 0, 7); g.fill(); }
  return (cache.pave = tex(c));
}

export function brickTex() {
  if (cache.brick) return cache.brick;
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#d8cfc4'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
    const v = Math.random() * 25;
    g.fillStyle = `rgb(${165 + v},${78 + v * 0.6},${58 + v * 0.5})`;
    g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14);
  }
  return (cache.brick = tex(c));
}

export function woodTex(color = '#8a5a3c') {
  const key = 'wood' + color;
  if (cache[key]) return cache[key];
  const [c, g] = canvas(256, 256);
  g.fillStyle = color; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, i * 32, 256, 1.5); }
  for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},0.06)`; g.beginPath(); const y = Math.random() * 256; g.moveTo(0, y); g.bezierCurveTo(80, y + Math.random() * 6 - 3, 170, y + Math.random() * 6 - 3, 256, y); g.stroke(); }
  return (cache[key] = tex(c));
}

export function tilesTex(a = '#f1ece6', b = '#d9d2cc') {
  const key = 'tiles' + a + b;
  if (cache[key]) return cache[key];
  const [c, g] = canvas(256, 256);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 64, y * 64, 64, 64); }
  g.strokeStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
  return (cache[key] = tex(c));
}

export function iceTex() {
  if (cache.ice) return cache.ice;
  const [c, g] = canvas(512, 512);
  const grd = g.createRadialGradient(256, 256, 20, 256, 256, 360); grd.addColorStop(0, '#e8f4ff'); grd.addColorStop(1, '#b8d4ee');
  g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(255,255,255,${Math.random() * 0.5})`; g.lineWidth = Math.random() * 1.5; g.beginPath(); const x = Math.random() * 512, y = Math.random() * 512; g.arc(x, y, 20 + Math.random() * 120, Math.random() * 6, Math.random() * 6 + 1); g.stroke(); }
  return (cache.ice = tex(c));
}

// Etiqueta de texto (letrero) como textura
export function signTex(text, { bg = '#2b1d3a', fg = '#ffe9f5', w = 512, h = 128, font = 'bold 64px Georgia', border = '#f8bbd0', glow = true } = {}) {
  const [c, g] = canvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (border) { g.strokeStyle = border; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); }
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = parseInt(font.match(/(\d+)px/)[1]);
  while (g.measureText(text).width > w - 40 && size > 12) { size -= 2; g.font = font.replace(/\d+px/, size + 'px'); }
  if (glow) { g.shadowColor = fg; g.shadowBlur = 18; }
  g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + 2);
  const t = tex(c, false);
  return t;
}

export function radialTex(inner = 'rgba(255,220,170,0.9)', outer = 'rgba(255,200,150,0)') {
  const key = 'rad' + inner + outer;
  if (cache[key]) return cache[key];
  const [c, g] = canvas(128, 128);
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64); grd.addColorStop(0, inner); grd.addColorStop(1, outer);
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = tex(c, false); return (cache[key] = t);
}

export function flakeTex() {
  if (cache.flake) return cache.flake;
  const [c, g] = canvas(64, 64);
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.4, 'rgba(255,255,255,0.8)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return (cache.flake = tex(c, false));
}

// Póster / cartel de cine
export function posterTex(title, sub, c1, c2) {
  const [c, g] = canvas(256, 384);
  const grd = g.createLinearGradient(0, 0, 0, 384); grd.addColorStop(0, c1); grd.addColorStop(1, c2);
  g.fillStyle = grd; g.fillRect(0, 0, 256, 384);
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 250, Math.random() * 2.5, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,0.15)'; g.beginPath(); g.arc(128, 170, 70, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 30px Georgia'; g.textAlign = 'center';
  const words = title.split(' '); let y = 290;
  const lines = []; let line = '';
  for (const w of words) { if (g.measureText(line + ' ' + w).width > 230) { lines.push(line); line = w; } else line = (line + ' ' + w).trim(); }
  lines.push(line); lines.forEach((l, i) => g.fillText(l, 128, y + i * 32 - (lines.length - 1) * 16));
  g.font = '16px sans-serif'; g.fillText(sub, 128, 362);
  return tex(c, false);
}
