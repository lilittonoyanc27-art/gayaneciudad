// Minijuegos al aire libre en el mundo 3D
import * as THREE from 'three';
import { G, addHook } from './G.js';
import { LM } from '../world/landmarks.js';
import { addCircle, LOCS } from '../world/layout.js';
import { randomNPC } from '../world/human.js';
import { buildCar } from '../world/car.js';
import { asphalt } from '../world/textures.js';
import { es } from '../core/i18n.js';
import { speak } from '../core/speech.js';
import { sfx } from '../core/audio.js';
import { pressed, down, joy, setTouchButtons, isTouch, pointer } from '../core/input.js';
import { state, save, reward } from '../core/save.js';
import { playerState as P, getHuman, placePlayer } from './player.js';
import { toast, bigToast, h, btn, setObjective } from './ui.js';
import { mgHud, mgBar, onCanvasClick, fixedCamera, releaseCamera, M, wait, NUMS, NUMS_HY } from './mgcommon.js';

const snowMat = new THREE.MeshStandardMaterial({ color: '#f7f9fd', roughness: 0.95 });

// ================= MUÑECO DE NIEVE =================
export function snowman({ giant = false } = {}) {
  return new Promise(resolve => {
    const F = giant ? LM.giantField : LM.snowField;
    const targets = giant ? [2.3, 1.6, 1.05] : [0.85, 0.62, 0.42];
    const names = [['la bola grande (la base)', 'մեծ գունդը (հիմքը)'], ['la bola mediana (el cuerpo)', 'միջին գունդը (մարմինը)'], ['la bola pequeña (la cabeza)', 'փոքր գունդը (գլուխը)']];
    const k = giant ? 0.085 : 0.05;
    const balls = []; let cur = null, idx = 0, lastX = P.x, lastZ = P.z, rolling = false;
    G.busySoft = true;
    const human = getHuman();
    const show = () => {
      const r = cur ? cur.r : 0;
      setObjective(`Haz ${names[idx][0]}`, `Պատրաստիր ${names[idx][1]}`, es(rolling ? 'Camina para hacer rodar la bola. Pulsa E para dejarla.' : 'Pulsa E para empezar a hacer rodar una bola de nieve.', rolling ? 'Քայլիր՝ գունդը գլորելու համար։ Սեղմիր E՝ թողնելու համար։' : 'Սեղմիր E՝ ձնագունդ գլորելու համար։'));
      mgHud(`<div class="big">⛄ ${es(giant ? 'El hombre de nieve gigante' : 'Construir un muñeco de nieve', giant ? 'Հսկա ձնեմարդը' : 'Ձնեմարդ սարքել')}</div>${es('Tamaño', 'Չափս')}: <b>${(r * 2).toFixed(1)} m</b> / ${(targets[idx] * 2).toFixed(1)} m · ${es('Bola', 'Գունդ')} ${idx + 1}/3`);
    };
    show();
    toast(giant ? 'Vamos a hacer un muñeco de nieve GIGANTE.' : 'Vamos a hacer un muñeco de nieve.', giant ? 'Եկեք ՀՍԿԱ ձնեմարդ պատրաստենք։' : 'Եկեք ձնեմարդ պատրաստենք։', '⛄');
    speak(giant ? '¡Vamos a hacer un muñeco de nieve gigante!' : 'Vamos a hacer un muñeco de nieve.');
    const off = addHook('onFrame', (dt) => {
      if (G.mode !== 'foot') return;
      const inField = Math.hypot(P.x - F.x, P.z - F.z) < (giant ? 30 : 26);
      if (pressed('KeyE')) {
        if (!rolling) {
          if (!inField) { toast('Aquí no hay nieve suficiente. Ve al campo de nieve.', 'Այստեղ բավական ձյուն չկա։ Գնա ձյունոտ դաշտ։', '❄️'); return; }
          cur = { r: giant ? 0.3 : 0.15, mesh: new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), snowMat) };
          cur.mesh.castShadow = true; G.scene.add(cur.mesh); rolling = true; G.overrideAnim = true; lastX = P.x; lastZ = P.z; sfx('step'); show();
        } else {
          if (cur.r < targets[idx] * 0.85) { toast('Todavía es pequeña. ¡Sigue rodando!', 'Դեռ փոքր է։ Շարունակիր գլորել։', '🔁'); speak('Todavía es pequeña.'); return; }
          if (idx > 0) {
            const base = balls[idx - 1];
            if (Math.hypot(cur.mesh.position.x - base.mesh.position.x, cur.mesh.position.z - base.mesh.position.z) > base.r + cur.r + 2.2) { toast('Llévala al lado de la otra bola.', 'Տար այն մյուս գնդի կողքին։', '➡️'); return; }
            if (cur.r >= base.r) { toast('Esta bola es más grande que la de abajo. Tiene que ser más pequeña.', 'Այս գունդն ավելի մեծ է, քան ներքևինը։ Պետք է ավելի փոքր լինի։', '⚠️'); return; }
            cur.mesh.position.set(base.mesh.position.x, base.mesh.position.y + base.r * 0.85 + cur.r * 0.85, base.mesh.position.z);
            sfx('splat');
          } else { addCircle(cur.mesh.position.x, cur.mesh.position.z, cur.r * 0.9); }
          balls.push(cur); cur = null; rolling = false; G.overrideAnim = false; idx++;
          speak(['¡Muy bien! Ahora la bola mediana.', '¡Genial! Ahora la cabeza.', '¡Perfecto!'][idx - 1]);
          if (idx === 3) { off(); mgHud(null); decorate(); return; }
          show();
        }
      }
      if (rolling && cur) {
        const moved = Math.hypot(P.x - lastX, P.z - lastZ); lastX = P.x; lastZ = P.z;
        if (inField) cur.r = Math.min(targets[idx] * 1.15, cur.r + moved * k * (1 - cur.r / (targets[0] * 1.6)));
        const fx = Math.sin(P.rot), fz = Math.cos(P.rot);
        cur.mesh.position.set(P.x + fx * (cur.r + 0.45), cur.r * 0.92 + 0.15, P.z + fz * (cur.r + 0.45));
        cur.mesh.scale.setScalar(cur.r);
        cur.mesh.rotateOnWorldAxis(new THREE.Vector3(fz, 0, -fx), moved / Math.max(0.1, cur.r));
        human.update(dt, { mode: P.speed > 0.1 ? 'push' : 'idle', speed: P.speed });
        if (Math.random() < 0.05) show();
      }
    });
    const decorate = () => {
      const top = balls[2].mesh.position, mid = balls[1].mesh.position;
      const s = balls[2].r;
      const grp = new THREE.Group(); G.scene.add(grp);
      const dirToPlayer = Math.atan2(P.x - top.x, P.z - top.z);
      grp.position.set(top.x, 0, top.z); grp.rotation.y = dirToPlayer;
      const local = (v) => v; // en coordenadas del grupo (x lateral, z hacia la jugadora)
      const headY = top.y, midY = mid.y, mr = balls[1].r;
      const camPos = new THREE.Vector3(top.x + Math.sin(dirToPlayer) * (s * 7 + 2), headY * 0.8, top.z + Math.cos(dirToPlayer) * (s * 7 + 2));
      fixedCamera(camPos, new THREE.Vector3(top.x, midY, top.z));
      const items = {
        nariz: [['Nariz de zanahoria', 'Գազարից քիթ'], () => { const n = new THREE.Mesh(new THREE.ConeGeometry(s * 0.13, s * 0.6, 12), M('#ff8a00')); n.rotation.x = Math.PI / 2; n.position.set(0, headY, s * 1.1); grp.add(n); }],
        ojos: [['Ojos de carbón', 'Ածխից աչքեր'], () => { for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(s * 0.09, 10, 8), M('#111')); e.position.set(sx * s * 0.32, headY + s * 0.28, s * 0.88); grp.add(e); } }],
        boca: [['Una sonrisa', 'Ժպիտ'], () => { for (let i = 0; i < 5; i++) { const a = -0.6 + i * 0.3; const e = new THREE.Mesh(new THREE.SphereGeometry(s * 0.05, 8, 6), M('#111')); e.position.set(Math.sin(a) * s * 0.45, headY - s * 0.3 - Math.cos(a) * s * 0.08 + 0.05 * s, s * 0.9); grp.add(e); } }],
        botones: [['Tres botones', 'Երեք կոճակ'], () => { for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(mr * 0.1, 10, 8), M('#1a1a1a')); b.position.set(0, midY + mr * (0.45 - i * 0.4), mr * 0.97 - Math.abs(0.45 - i * 0.4) * mr * 0.25); grp.add(b); } }],
        bufanda: [['Bufanda rosa', 'Վարդագույն շարֆ'], () => { const t = new THREE.Mesh(new THREE.TorusGeometry(s * 0.82, s * 0.16, 10, 24), M('#ff6fae', { roughness: 1 })); t.rotation.x = Math.PI / 2; t.position.set(0, headY - s * 0.75, 0); grp.add(t); const tail = new THREE.Mesh(new THREE.BoxGeometry(s * 0.3, s * 0.9, s * 0.08), M('#ff6fae')); tail.position.set(s * 0.4, headY - s * 1.2, s * 0.75); grp.add(tail); }],
        gorro: [['Gorro de lana', 'Բրդյա գլխարկ'], () => { const g2 = new THREE.Mesh(new THREE.SphereGeometry(s * 0.85, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#8f6bff', { roughness: 1 })); g2.position.set(0, headY + s * 0.35, 0); grp.add(g2); const pom = new THREE.Mesh(new THREE.SphereGeometry(s * 0.25, 10, 8), M('#fff', { roughness: 1 })); pom.position.set(0, headY + s * 1.25, 0); grp.add(pom); }],
        brazos: [['Brazos de ramas', 'Ճյուղերից ձեռքեր'], () => { for (const sx of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(mr * 0.04, mr * 0.06, mr * 1.8, 6), M('#5d4037')); a.position.set(sx * mr * 1.4, midY + mr * 0.35, 0); a.rotation.z = sx * -1.0; grp.add(a); } }],
      };
      const done = new Set();
      const render = () => {
        const list = Object.entries(items).map(([id, [[e, hy]]]) => {
          const b = btn((done.has(id) ? '✅ ' : '') + e, hy, () => { if (done.has(id)) return; done.add(id); items[id][1](); sfx('ok'); speak(e); render(); if (done.size === Object.keys(items).length) finish(); }, done.has(id) ? 'ghost small' : 'small');
          return b;
        });
        mgBar(list);
        mgHud(`<div class="big">⛄ ${es('Decora tu muñeco de nieve', 'Զարդարիր քո ձնեմարդուն')}</div>${es('Ponle todo:', 'Դիր ամեն ինչ․')} ${done.size}/${Object.keys(items).length}`);
      };
      render();
      const finish = async () => {
        await wait(600);
        mgBar(null); mgHud(null); releaseCamera(); setObjective(null);
        G.busySoft = false;
        bigToast('⛄ ' + es('¡Qué muñeco tan bonito!', 'Ինչ գեղեցիկ ձնեմարդ է։'), es(giant ? '¡Es enorme!' : '¡Perfecto!', giant ? 'Հսկայական է։' : 'Կատարյալ է։'));
        speak(giant ? '¡Qué muñeco de nieve tan gigante! ¡Es enorme!' : '¡Qué muñeco de nieve tan bonito!');
        reward({ money: giant ? 40 : 20, xp: giant ? 80 : 50, stars: giant ? 3 : 2, reason: giant ? 'Muñeco gigante' : 'Muñeco de nieve' });
        LM.photoSpots.push({ id: 'snowman', es: 'Mi muñeco de nieve', hy: 'Իմ ձնեմարդը', x: top.x, y: midY, z: top.z });
        resolve({ ok: true });
      };
    };
  });
}

// ================= PATINAJE =================
export function skating() {
  return new Promise(resolve => {
    const R = LM.rink; const human = getHuman();
    placePlayer(R.cx - R.w / 2 + 3, R.cz, Math.PI / 2);
    G.skating = true; G.overrideAnim = true; G.busySoft = true;
    let vx = 0, vz = 0, spin = 0, time = 120, score = 0;
    const colors = [['rosa', 'վարդագույն', '#ff4fa3'], ['azul', 'կապույտ', '#4fa3ff'], ['dorada', 'ոսկեգույն', '#ffd54f'], ['verde', 'կանաչ', '#5ef0a8'], ['morada', 'մանուշակագույն', '#a66bff']];
    const stars = colors.map(([n, hy, c], i) => {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
      m.position.set(R.cx + (Math.random() - 0.5) * (R.w - 6), 1.2, R.cz + (Math.random() - 0.5) * (R.d - 6)); G.scene.add(m);
      return { n, hy, c, m };
    });
    const tasks = [];
    const pool = () => { const r = Math.random(); if (r < 0.55) { const s = stars[Math.floor(Math.random() * stars.length)]; return { t: 'star', s, es: `Patina hacia la estrella ${s.n}.`, hy: `Սահիր դեպի ${s.hy} աստղը։` }; } if (r < 0.75) return { t: 'spin', es: 'Haz un giro. (Espacio)', hy: 'Պտույտ արա։ (Space)' }; if (r < 0.9) return { t: 'stop', es: 'Para completamente.', hy: 'Ամբողջովին կանգնիր։' }; return { t: 'fast', es: '¡Patina muy rápido!', hy: 'Սահիր շատ արագ։' }; };
    for (let i = 0; i < 8; i++) tasks.push(pool());
    let ti = 0, stopT = 0;
    const announce = () => { const T = tasks[ti]; speak(T.es.replace(' (Espacio)', '')); };
    announce();
    if (isTouch) setTouchButtons([{ code: 'Space', label: '🌀' }, { code: 'KeyE', label: '🚪' }]);
    const off = addHook('onFrame', (dt) => {
      time -= dt;
      let mx = 0, mz = 0;
      if (down('KeyW') || down('ArrowUp')) mz += 1; if (down('KeyS') || down('ArrowDown')) mz -= 1;
      if (down('KeyA') || down('ArrowLeft')) mx += 1; if (down('KeyD') || down('ArrowRight')) mx -= 1;
      if (joy.active) { mx = -joy.x; mz = -joy.y; }
      const yaw = P.camYaw + Math.PI; const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
      const l = Math.hypot(mx, mz);
      if (l > 0.1) { vx += (fx * mz - rx * mx) / l * 6 * dt; vz += (fz * mz - rz * mx) / l * 6 * dt; if (Math.random() < 0.05) sfx('skate'); }
      const sp = Math.hypot(vx, vz); const fr = Math.max(0, 1 - 0.35 * dt); vx *= fr; vz *= fr;
      if (sp > 8.5) { vx *= 8.5 / sp; vz *= 8.5 / sp; }
      P.x += vx * dt; P.z += vz * dt;
      const hx = R.w / 2 - 0.6, hz = R.d / 2 - 0.6;
      if (P.x < R.cx - hx) { P.x = R.cx - hx; vx = Math.abs(vx) * 0.4; } if (P.x > R.cx + hx) { P.x = R.cx + hx; vx = -Math.abs(vx) * 0.4; }
      if (P.z < R.cz - hz) { P.z = R.cz - hz; vz = Math.abs(vz) * 0.4; } if (P.z > R.cz + hz) { P.z = R.cz + hz; vz = -Math.abs(vz) * 0.4; }
      if (sp > 0.3) P.rot = Math.atan2(vx, vz);
      if (pressed('Space') && spin <= 0) { spin = 1; sfx('skate'); }
      let extraRot = 0; if (spin > 0) { spin -= dt * 1.3; extraRot = (1 - Math.max(0, spin)) * Math.PI * 2; }
      P.speed = sp;
      human.group.position.set(P.x, 0.32, P.z); human.group.rotation.y = P.rot + extraRot;
      human.update(dt, { mode: spin > 0 ? 'dance' : 'skate', move: 'girar', phase: 1 - spin, speed: sp });
      stars.forEach(s => s.m.rotation.y += dt * 2);
      // tareas
      const T = tasks[ti]; let ok = false;
      if (T) {
        if (T.t === 'star' && T.s.m.position.distanceTo(new THREE.Vector3(P.x, 1.2, P.z)) < 1.6) ok = true;
        if (T.t === 'spin' && spin > 0 && spin < 0.2) ok = true;
        if (T.t === 'stop') { if (sp < 0.4) stopT += dt; else stopT = 0; if (stopT > 1) ok = true; }
        if (T.t === 'fast' && sp > 6.5) ok = true;
      }
      if (ok) {
        score++; ti++; sfx('ok'); stopT = 0;
        if (T.t === 'star') T.s.m.position.set(R.cx + (Math.random() - 0.5) * (R.w - 6), 1.2, R.cz + (Math.random() - 0.5) * (R.d - 6));
        if (ti < tasks.length) announce();
      }
      mgHud(`<div class="big">⛸️ ${es('Patinaje sobre hielo', 'Չմշկասահք')}</div>${tasks[ti] ? `<div style="font-size:18px;margin:6px 0">${es(tasks[ti].es, tasks[ti].hy)}</div>` : ''}${es('Tareas', 'Առաջադրանքներ')}: ${score}/${tasks.length} · ⏱ ${Math.max(0, Math.ceil(time))}s · <small>E: ${es('salir', 'դուրս գալ')}</small>`);
      if (ti >= tasks.length || time <= 0 || pressed('KeyE')) {
        off(); stars.forEach(s => G.scene.remove(s.m)); mgHud(null);
        G.skating = false; G.overrideAnim = false; G.busySoft = false;
        placePlayer(R.entry.x - 1, R.entry.z, -Math.PI / 2);
        const good = score >= 6;
        bigToast('⛸️ ' + es(good ? '¡Patinas genial!' : '¡Buen intento!', good ? 'Հիանալի ես սահում։' : 'Լավ փորձ էր։'), `${score}/${tasks.length}`);
        reward({ money: score * 3, xp: score * 8, stars: good ? 2 : 0, reason: 'Patinaje' });
        resolve({ ok: good, score });
      }
    });
  });
}

// ================= GUERRA DE BOLAS DE NIEVE =================
export function snowballFight() {
  return new Promise(resolve => {
    const A = LM.arena; const human = getHuman();
    placePlayer(A.x, A.z + 20, Math.PI);
    G.busySoft = true;
    const friends = [['Lucía', true, [-10, -10.5]], ['Carlos', false, [8, -14.5]], ['Sofía', true, [12, 3.5]]].map(([name, female, [x, z]], i) => {
      const hm = randomNPC(0.3 + i * 0.21, { female, lod: 0 }); hm.group.position.set(A.x + x, 0.2, A.z + z); G.scene.add(hm.group);
      return { name, hm, base: [A.x + x, A.z + z], cd: 2 + Math.random() * 2, phase: Math.random() * 6, hit: 0 };
    });
    const balls = []; let ammo = 6, time = 75, hits = 0, gotHit = 0, reload = 0;
    const geo = new THREE.SphereGeometry(0.12, 10, 8);
    const splat = h('div', { style: 'position:fixed;inset:0;pointer-events:none;z-index:25;background:radial-gradient(circle at 50% 50%,rgba(255,255,255,.9),rgba(255,255,255,0) 60%);opacity:0;transition:opacity .6s' }); document.body.appendChild(splat);
    const shout = (es_, hy) => { toast(es_, hy, '❄️', 1600); speak(es_); };
    shout('¡Que empiece la guerra de bolas de nieve!', 'Թող սկսվի ձնագնդի կռիվը։');
    const throwBall = (from, dir, owner) => {
      const m = new THREE.Mesh(geo, snowMat); m.position.copy(from); G.scene.add(m);
      balls.push({ m, v: dir, owner, life: 3 }); sfx('throw');
    };
    const offClick = onCanvasClick((ray) => {
      if (reload > 0) return;
      if (ammo <= 0) { shout('¡No tienes nieve! Pulsa R para coger nieve.', 'Ձյուն չունես։ Սեղմիր R՝ ձյուն վերցնելու համար։'); return; }
      ammo--;
      const target = ray.ray.origin.clone().add(ray.ray.direction.clone().multiplyScalar(22));
      const from = new THREE.Vector3(P.x, 1.6, P.z);
      const d = target.clone().sub(from); const dist = d.length(); d.normalize();
      const v = d.multiplyScalar(19); v.y += dist * 0.25;
      P.rot = Math.atan2(target.x - P.x, target.z - P.z);
      throwBall(from, v, 'me'); G.throwAnim = 0.01;
    });
    if (isTouch) setTouchButtons([{ code: 'KeyR', label: '❄<br><small>nieve</small>' }, { code: 'KeyE', label: '🚪' }, { code: 'ShiftLeft', label: '🏃' }]);
    const off = addHook('onFrame', (dt, t) => {
      time -= dt;
      if (pressed('KeyR') && reload <= 0 && ammo < 6) { reload = 1.0; shout('Cojo nieve…', 'Ձյուն եմ վերցնում…'); }
      if (reload > 0) { reload -= dt; if (reload <= 0) ammo = 6; G.overrideAnim = true; human.update(dt, { mode: 'push', speed: 0.5 }); }
      else if (G.throwAnim) { G.overrideAnim = true; G.throwAnim += dt * 2.5; human.group.rotation.y = P.rot; human.update(dt, { mode: 'throw', phase: G.throwAnim }); if (G.throwAnim > 1) { G.throwAnim = 0; G.overrideAnim = false; } }
      else G.overrideAnim = false;
      for (const f of friends) {
        f.phase += dt; const g = f.hm.group;
        const crouch = Math.sin(f.phase * 1.3) > 0.3;
        g.position.x = f.base[0] + Math.sin(f.phase * 0.7) * 1.5; g.position.z = f.base[1];
        g.lookAt(P.x, 0.2, P.z);
        g.scale.y = crouch ? 0.65 : 1;
        f.cd -= dt;
        if (f.hit > 0) { f.hit -= dt; f.hm.update(dt, { mode: 'wave' }); }
        else if (f.cd < 0.5 && !crouch) f.hm.update(dt, { mode: 'throw', phase: 1 - f.cd / 0.5 }); else f.hm.update(dt, { mode: 'idle' });
        if (f.cd <= 0 && !crouch) {
          f.cd = 2.2 + Math.random() * 2.5;
          const from = new THREE.Vector3(g.position.x, 1.6, g.position.z);
          const tgt = new THREE.Vector3(P.x + (Math.random() - 0.5) * 3, 1.0, P.z + (Math.random() - 0.5) * 3);
          const d = tgt.clone().sub(from); const dist = d.length(); d.normalize(); const v = d.multiplyScalar(15); v.y += dist * 0.32;
          throwBall(from, v, f);
          if (Math.random() < 0.3) shout(['¡Cuidado!', '¡Allá va!', '¡Toma ya!'][Math.floor(Math.random() * 3)], ['Զգո՛ւյշ։', 'Ահա գնում է։', 'Ա՜յ քեզ։'][0]);
        }
      }
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i]; b.v.y -= 9.8 * dt; b.m.position.addScaledVector(b.v, dt); b.life -= dt;
        let dead = b.m.position.y < 0.1 || b.life <= 0;
        if (b.owner === 'me') {
          for (const f of friends) { const c = f.hm.group.position; if (Math.hypot(b.m.position.x - c.x, b.m.position.z - c.z) < 0.6 && b.m.position.y < 1.9 * f.hm.group.scale.y && b.m.position.y > 0.2) { dead = true; hits++; f.hit = 1.2; sfx('splat'); shout(`¡Ay! ¡${f.name} dice: me has dado!`, `Վայ։ ${f.name}-ն ասում է՝ դիպցրիր ինձ։`); } }
        } else if (Math.hypot(b.m.position.x - P.x, b.m.position.z - P.z) < 0.6 && b.m.position.y < 1.9) { dead = true; gotHit++; sfx('splat'); splat.style.transition = 'none'; splat.style.opacity = 1; requestAnimationFrame(() => { splat.style.transition = 'opacity 1.2s'; splat.style.opacity = 0; }); if (Math.random() < 0.6) shout(`${b.owner.name}: ¡Te he dado!`, `${b.owner.name}․ Դիպցրի քեզ։`); }
        if (dead) { G.scene.remove(b.m); balls.splice(i, 1); }
      }
      mgHud(`<div class="big">❄️ ${es('Guerra de bolas de nieve', 'Ձնագնդի կռիվ')}</div>${es('Haz clic para lanzar', 'Սեղմիր՝ նետելու համար')} · ${es('Bolas', 'Գնդեր')}: ${'⚪'.repeat(ammo)}${reload > 0 ? ' ⏳' : ''}<br>🎯 ${hits} · 💥 ${gotHit} · ⏱ ${Math.ceil(time)}s · <small>R: ${es('coger nieve', 'ձյուն վերցնել')}</small>`);
      if (time <= 0 || pressed('KeyE')) {
        off(); offClick(); mgHud(null); splat.remove(); balls.forEach(b => G.scene.remove(b.m));
        friends.forEach(f => G.scene.remove(f.hm.group)); G.busySoft = false; G.overrideAnim = false;
        const win = hits > gotHit;
        bigToast('❄️ ' + es(win ? '¡Has ganado!' : '¡Ha sido muy divertido!', win ? 'Դու հաղթեցիր։' : 'Շատ զվարճալի էր։'), `🎯 ${hits} · 💥 ${gotHit}`);
        speak(win ? '¡Has ganado la guerra de bolas de nieve!' : '¡Qué divertido! Otra vez será.');
        reward({ money: hits * 2, xp: 30 + hits * 4, stars: win ? 2 : 1, reason: 'Bolas de nieve' });
        resolve({ ok: win, hits });
      }
    });
  });
}

// ================= CASA DE NIEVE (IGLÚ) =================
export function igloo() {
  return new Promise(resolve => {
    const C = LM.igloo; G.busySoft = true;
    const blockGeo = new THREE.BoxGeometry(0.9, 0.5, 0.5);
    const ghostMat = new THREE.MeshBasicMaterial({ color: '#9fd3ff', transparent: true, opacity: 0.35, depthWrite: false });
    const layers = [[2.4, 14, 0.25], [2.2, 12, 0.75], [1.85, 10, 1.25], [1.35, 8, 1.72], [0.75, 5, 2.12]];
    const ghosts = [];
    layers.forEach(([r, n, y], li) => {
      for (let i = 0; i < n; i++) {
        const a = (i + (li % 2) * 0.5) / n * Math.PI * 2;
        if (li < 2 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI / 2) < 0.4) continue; // puerta
        const m = new THREE.Mesh(blockGeo, ghostMat); m.position.set(C.x + Math.cos(a) * r, y, C.z + Math.sin(a) * r); m.rotation.y = -a + Math.PI / 2;
        m.rotation.z = li >= 2 ? 0 : 0; m.lookAt(C.x, y + li * 0.25, C.z); m.userData.layer = li; G.scene.add(m); ghosts.push(m);
      }
    });
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), ghostMat); top.position.set(C.x, 2.35, C.z); top.userData.layer = 5; G.scene.add(top); ghosts.push(top);
    let placed = 0; const total = ghosts.length; let layer = 0;
    const layerNames = [['la primera fila', 'առաջին շարքը'], ['la segunda fila', 'երկրորդ շարքը'], ['la tercera fila', 'երրորդ շարքը'], ['la cuarta fila', 'չորրորդ շարքը'], ['la quinta fila', 'հինգերորդ շարքը'], ['el techo', 'տանիքը']];
    const hud = () => mgHud(`<div class="big">🧊 ${es('Construir una casa de nieve', 'Ձյունե տուն կառուցել')}</div>${es(`Coloca ${layerNames[layer][0]}.`, `Տեղադրիր ${layerNames[layer][1]}։`)} ${es('Haz clic en los bloques azules.', 'Սեղմիր կապույտ բլոկների վրա։')}<br>${es('Bloques', 'Բլոկներ')}: <b>${placed}</b> / ${total}`);
    hud(); speak('Vamos a construir una casa de nieve. Haz clic en los bloques.');
    const off = onCanvasClick((ray) => {
      const hitsR = ray.intersectObjects(ghosts.filter(g => g.material === ghostMat));
      if (!hitsR.length) return;
      const m = hitsR[0].object;
      if (Math.hypot(P.x - m.position.x, P.z - m.position.z) > 9) { toast('Acércate más.', 'Ավելի մոտ արի։', '👣'); return; }
      if (m.userData.layer > layer) { toast(`Primero termina ${layerNames[layer][0]}.`, `Նախ ավարտիր ${layerNames[layer][1]}։`, '🧱'); return; }
      m.material = snowMat; m.castShadow = true; placed++;
      const tY = m.position.y; m.position.y += 1.5; const anim = addHook('onFrame', (dt) => { m.position.y = Math.max(tY, m.position.y - dt * 6); if (m.position.y <= tY) anim(); });
      sfx('splat'); if (placed <= 36) { speak(NUMS[placed]); toast(NUMS[placed], NUMS_HY[placed], '🔢', 1200); }
      const remainingInLayer = ghosts.filter(g => g.material === ghostMat && g.userData.layer === layer).length;
      if (remainingInLayer === 0) { layer++; if (layer <= 5) speak(`¡Muy bien! Ahora ${layerNames[Math.min(5, layer)][0]}.`); }
      if (placed === total) {
        off(); mgHud(null); G.busySoft = false; addCircle(C.x, C.z, 2.4);
        bigToast('🧊 ' + es('¡Tu casa de nieve está lista!', 'Քո ձյունե տունը պատրաստ է։'), es(`Has colocado ${total} bloques.`, `Տեղադրել ես ${total} բլոկ։`));
        reward({ money: 25, xp: 60, stars: 2, reason: 'Iglú' });
        LM.photoSpots.push({ id: 'iglu', es: 'Mi casa de nieve', hy: 'Իմ ձյունե տունը', x: C.x, y: 1, z: C.z });
        resolve({ ok: true });
      } else hud();
    });
    if (isTouch) setTouchButtons([{ code: 'KeyE', label: 'E' }]);
  });
}

// ================= CIRCUITO DE INVIERNO =================
let track = null;
export function buildCircuit() {
  const cz = 650;
  const pts = [[0, 500], [120, 505], [210, 560], [230, 650], [170, 740], [60, 770], [-40, 720], [-120, 780], [-215, 730], [-230, 620], [-170, 540], [-80, 505]].map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
  const N = 600; const samples = curve.getSpacedPoints(N);
  const W = 15;
  const pos = [], uv = [], idx = [];
  let acc = 0;
  for (let i = 0; i <= N; i++) {
    const p = samples[i % N], q = samples[(i + 1) % N]; const t = q.clone().sub(p).normalize(); const n = new THREE.Vector3(-t.z, 0, t.x);
    pos.push(p.x + n.x * W / 2, 0.02, p.z + n.z * W / 2, p.x - n.x * W / 2, 0.02, p.z - n.z * W / 2);
    uv.push(0, acc / 16, 1, acc / 16); acc += p.distanceTo(q);
    if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const tex = asphalt(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex, roughness: 0.6, side: THREE.DoubleSide })); mesh.receiveShadow = true; G.scene.add(mesh);
  // barreras rojas y blancas
  const bGeo = new THREE.BoxGeometry(1.2, 0.7, 0.4); const posts = [];
  for (let i = 0; i < N; i += 2) {
    const p = samples[i], q = samples[(i + 1) % N]; const t = q.clone().sub(p).normalize(); const n = new THREE.Vector3(-t.z, 0, t.x);
    for (const s of [1, -1]) { const x = p.x + n.x * (W / 2 + 1) * s, z = p.z + n.z * (W / 2 + 1) * s; if (z < 512 && Math.abs(x) < 10) continue; posts.push([x, z, Math.atan2(t.x, t.z), (i / 2) % 2]); }
  }
  for (const col of [0, 1]) {
    const list = posts.filter(p => p[3] === col);
    const im = new THREE.InstancedMesh(bGeo, new THREE.MeshStandardMaterial({ color: col ? '#d32f2f' : '#fafafa' }), list.length);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    list.forEach(([x, z, r], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r); p.set(x, 0.35, z); mtx.compose(p, q, s); im.setMatrixAt(i, mtx); addCircle(x, z, 0.6); });
    G.scene.add(im);
  }
  // arco de salida
  const s0 = samples[0], s1 = samples[1]; const t0 = s1.clone().sub(s0).normalize(); const ang = Math.atan2(t0.x, t0.z);
  const arch = new THREE.Group(); arch.position.copy(s0); arch.rotation.y = ang; G.scene.add(arch);
  for (const sx of [-W / 2 - 1.5, W / 2 + 1.5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7, 0.6), M('#8f6bff')); p.position.set(sx, 3.5, 0); arch.add(p); }
  const banner = new THREE.Mesh(new THREE.BoxGeometry(W + 3.6, 1.4, 0.3), M('#ff4fa3', { emissive: '#ff4fa3', emissiveIntensity: 0.4 })); banner.position.y = 7; arch.add(banner);
  const cc = document.createElement('canvas'); cc.width = 512; cc.height = 64; const c2 = cc.getContext('2d'); c2.fillStyle = '#ff4fa3'; c2.fillRect(0, 0, 512, 64); c2.fillStyle = '#fff'; c2.font = 'bold 40px sans-serif'; c2.textAlign = 'center'; c2.fillText('CIRCUITO DE INVIERNO', 256, 46);
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(W + 3, 1.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cc) })); lbl.position.set(0, 7, -0.16); lbl.rotation.y = Math.PI; arch.add(lbl);
  const lbl2 = lbl.clone(); lbl2.position.z = 0.16; lbl2.rotation.y = 0; arch.add(lbl2);
  // línea de salida a cuadros
  const fc = document.createElement('canvas'); fc.width = 128; fc.height = 16; const f2 = fc.getContext('2d'); for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { f2.fillStyle = (i + j) % 2 ? '#111' : '#fff'; f2.fillRect(i * 8, j * 8, 8, 8); }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(fc) })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.03, 0); arch.add(fl);
  track = { curve, samples, N, W };
  G.onTrack = (x, z) => { if (z < 480 || z > 800) return false; let bd = 1e9; for (let i = 0; i < N; i += 6) { const p = samples[i]; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) bd = d; } return bd < (W / 2 + 4) ** 2; };
  return track;
}
function nearestIdx(x, z, hint = -1, win = 40) {
  let bi = 0, bd = 1e9; const N = track.N;
  if (hint >= 0) { for (let k = -win; k <= win; k++) { const i = (hint + k + N) % N; const p = track.samples[i]; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; bi = i; } } }
  else for (let i = 0; i < N; i++) { const p = track.samples[i]; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; bi = i; } }
  return bi;
}

export function race() {
  return new Promise(resolve => {
    if (G.mode !== 'car') { toast('Necesitas estar en tu coche.', 'Պետք է մեքենայիդ մեջ լինես։', '🚗'); return resolve({ ok: false }); }
    const { samples, N } = track; const LAPS = 2;
    const startI = N - 12;
    const sp = (i) => samples[(i + N) % N];
    const dirAt = (i) => sp(i + 1).clone().sub(sp(i)).normalize();
    const placeAt = (i, lane) => { const p = sp(i), d = dirAt(i); const n = new THREE.Vector3(-d.z, 0, d.x); return { x: p.x + n.x * lane, z: p.z + n.z * lane, h: Math.atan2(d.x, d.z) }; };
    const st = placeAt(startI, -3); G.carPhys.reset(st.x, st.z, st.h);
    const rivals = [['#e53935', 'Diego', 3, 0.96], ['#1e88e5', 'Marta', -3, 0.92], ['#fdd835', 'Hugo', 3, 0.88]].map(([col, name, lane, skill], k) => {
      const g = buildCar('deportivo', { color: col, lod: 1 }); G.scene.add(g);
      const idx = startI - 6 - k * 6; const p = placeAt(idx, lane); g.position.set(p.x, 0, p.z); g.rotation.y = p.h;
      return { g, name, lane, skill, u: idx, prog: idx - N, speed: 0, col };
    });
    G.extraColliders = rivals.map(r => ({ x: r.g.position.x, z: r.g.position.z, r: 1.3 }));
    G.carFrozen = true; G.busySoft = true;
    let count = 4, started = false, myIdx = nearestIdx(G.carPhys.x, G.carPhys.z), myProg = myIdx - N, finished = false, t0 = 0, time = 0;
    const say = (e, hy) => { mgHud(`<div class="big" style="font-size:54px">${e}</div><small>${hy}</small>`); speak(e); };
    const cd = setInterval(() => {
      count--; sfx(count > 0 ? 'beep' : 'go');
      if (count === 3) say('Tres', 'Երեք'); else if (count === 2) say('Dos', 'Երկու'); else if (count === 1) say('Uno', 'Մեկ');
      else { say('¡Ya!', 'Առա՜ջ'); clearInterval(cd); started = true; G.carFrozen = false; }
    }, 1000);
    const off = addHook('onFrame', (dt) => {
      if (!started) return;
      time += dt;
      // rivales
      rivals.forEach((r, k) => {
        const i = Math.floor(r.u); const curv = dirAt(i).angleTo(dirAt(i + 15));
        const target = (24 - curv * 26) * r.skill + Math.sin(time * 0.5 + k) * 1.2;
        r.speed += (target - r.speed) * Math.min(1, dt * 1.5);
        // frenar detrás de la jugadora
        const dx = G.carPhys.x - r.g.position.x, dz = G.carPhys.z - r.g.position.z; const d = dirAt(i); const along = dx * d.x + dz * d.z, lat = dx * -d.z + dz * d.x;
        if (along > 0 && along < 7 && Math.abs(lat - r.lane) < 2.2) r.speed = Math.min(r.speed, G.carPhys.vF);
        const segLen = sp(i).distanceTo(sp(i + 1)) || 1;
        r.u += r.speed * dt / segLen; r.prog += r.speed * dt / segLen;
        const p = placeAt(Math.floor(r.u), r.lane), p2 = placeAt(Math.floor(r.u) + 1, r.lane); const f = r.u % 1;
        r.g.position.set(p.x + (p2.x - p.x) * f, 0, p.z + (p2.z - p.z) * f); r.g.rotation.y = p.h;
        r.u %= N;
        for (const w of r.g.userData.car.wheels) w.spin.rotation.x += r.speed * dt / 0.34;
        G.extraColliders[k].x = r.g.position.x; G.extraColliders[k].z = r.g.position.z;
      });
      // progreso de la jugadora
      const ni = nearestIdx(G.carPhys.x, G.carPhys.z, myIdx);
      let delta = ni - myIdx; if (delta > N / 2) delta -= N; if (delta < -N / 2) delta += N;
      if (Math.abs(delta) < 40) { myProg += delta; myIdx = ni; }
      const lap = Math.max(1, Math.floor((myProg + N) / N) + 0);
      const all = [{ name: 'Gayane', prog: myProg }, ...rivals.map(r => ({ name: r.name, prog: r.prog }))].sort((a, b) => b.prog - a.prog);
      const pos = all.findIndex(a => a.name === 'Gayane') + 1;
      mgHud(`<div class="big">🏁 ${es('Carrera de invierno', 'Ձմեռային մրցարշավ')}</div>${es('Vuelta', 'Շրջան')} ${Math.min(LAPS, lap)}/${LAPS} · ${es('Posición', 'Դիրք')}: <b>${pos}º</b> · ⏱ ${time.toFixed(1)}s`);
      if (myProg >= N * LAPS && !finished) {
        finished = true; off();
        rivals.forEach(r => G.scene.remove(r.g)); G.extraColliders = null; G.busySoft = false; mgHud(null);
        const ord = ['primera', 'segunda', 'tercera', 'cuarta'], ordHy = ['առաջին', 'երկրորդ', 'երրորդ', 'չորրորդ'];
        bigToast('🏁 ' + es(`¡Has quedado ${ord[pos - 1]}!`, `Դու ${ordHy[pos - 1]}ն ես։`), `⏱ ${time.toFixed(1)} s`);
        speak(`¡Has quedado ${ord[pos - 1]}!`);
        reward({ money: [120, 70, 40, 20][pos - 1], xp: [120, 80, 50, 30][pos - 1], stars: [3, 2, 1, 0][pos - 1], reason: 'Carrera' });
        state.gamesBest.race = Math.min(state.gamesBest.race || 999, time); save();
        resolve({ ok: pos <= 3, pos });
      }
    });
  });
}

// ================= FOTOGRAFÍA =================
export function photoMode({ target = null } = {}) {
  return new Promise(resolve => {
    G.busySoft = true; const human = getHuman();
    let yaw = P.rot, pitch = 0.05, zoom = 55; let shots = 0;
    const startPos = G.mode === 'car' ? new THREE.Vector3(G.carPhys.x, 1.6, G.carPhys.z) : new THREE.Vector3(P.x, 1.62, P.z);
    if (G.mode === 'car') yaw = G.carPhys.heading;
    human.group.visible = false;
    G.cameraOverride = (cam, dt) => {
      if (pointer.dragging) { yaw -= pointer.dx * 0.004 * zoom / 60; pitch = THREE.MathUtils.clamp(pitch - pointer.dy * 0.003 * zoom / 60, -0.6, 1.2); }
      if (pointer.wheel) zoom = THREE.MathUtils.clamp(zoom + pointer.wheel * 4, 15, 70);
      cam.position.copy(startPos);
      cam.lookAt(startPos.clone().add(new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))));
      cam.fov += (zoom - cam.fov) * 0.2; cam.updateProjectionMatrix();
    };
    const vf = h('div', { style: 'position:fixed;inset:6%;z-index:24;pointer-events:none;border:2px solid rgba(255,255,255,.7);border-radius:20px;box-shadow:0 0 0 9999px rgba(0,0,0,.18)' });
    vf.innerHTML = '<div style="position:absolute;left:50%;top:50%;width:40px;height:40px;margin:-20px;border:2px solid #fff;border-radius:50%"></div><div style="position:absolute;left:12px;top:8px;color:#fff;font-weight:700">● REC 📷</div>';
    document.body.appendChild(vf);
    const tgtSpot = target ? LM.photoSpots.find(s => s.id === target) : null;
    const hud = () => mgHud(`<div class="big">📷 ${es('Fotografía de invierno', 'Ձմեռային լուսանկարչություն')}</div>${tgtSpot ? es(`Haz una foto de: ${tgtSpot.es}`, `Լուսանկարիր․ ${tgtSpot.hy}`) : es('Arrastra para mirar. Rueda para hacer zoom.', 'Քաշիր՝ նայելու համար։ Պտտիր անիվը՝ մեծացնելու համար։')}`);
    hud();
    const finish = (res) => { vf.remove(); mgBar(null); mgHud(null); G.cameraOverride = null; human.group.visible = G.mode !== 'car'; G.busySoft = false; resolve(res); };
    const shoot = () => {
      sfx('shutter');
      vf.style.background = 'rgba(255,255,255,.8)'; setTimeout(() => vf.style.background = '', 120);
      // ¿qué lugar se ve?
      const cam = G.camera; let seen = null, bestD = 1e9;
      for (const s of LM.photoSpots) {
        const v = new THREE.Vector3(s.x, s.y, s.z); const d = v.distanceTo(cam.position); if (d > 220) continue;
        const p = v.clone().project(cam); if (p.z > 1 || Math.abs(p.x) > 0.6 || Math.abs(p.y) > 0.65) continue;
        if (d < bestD) { bestD = d; seen = s; }
      }
      G.captureCb = (url) => {
        const img = new Image(); img.onload = () => {
          const c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * img.height / img.width); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          state.photos.push({ img: c.toDataURL('image/jpeg', 0.7), es: seen ? seen.es : 'Madrid en invierno', hy: seen ? seen.hy : 'Ձմեռային Մադրիդ', id: seen?.id });
          if (state.photos.length > 12) state.photos.shift(); save();
        }; img.src = url;
      };
      shots++;
      if (seen) { toast(`Foto: ${seen.es}`, `Լուսանկար․ ${seen.hy}`, '📸'); speak(`¡Qué foto tan bonita de ${seen.es}!`); }
      else toast('Foto guardada en la galería.', 'Լուսանկարը պահպանվեց պատկերասրահում։', '📸');
      if (tgtSpot && seen && seen.id === tgtSpot.id) { reward({ money: 15, xp: 40, stars: 1, reason: 'Foto: ' + seen.es }); setTimeout(() => finish({ ok: true, id: seen.id }), 900); }
      else if (!tgtSpot) reward({ xp: seen ? 10 : 3, reason: 'Foto' });
      else if (seen) toast('Bonita, pero no es el lugar que buscamos.', 'Գեղեցիկ է, բայց մեր փնտրած վայրը չէ։', '🤔');
    };
    mgBar([btn('📸 Hacer foto', 'Լուսանկարել', shoot, ''), btn('🔍+', 'Մեծացնել', () => zoom = Math.max(15, zoom - 10), 'small ghost'), btn('🔍−', 'Փոքրացնել', () => zoom = Math.min(70, zoom + 10), 'small ghost'), btn('Salir', 'Դուրս գալ', () => finish({ ok: false, shots }), 'small bad')]);
  });
}
