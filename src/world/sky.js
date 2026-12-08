// Cielo, sol, luna, estrellas, niebla, ciclo de día/noche y nieve que cae
import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { flakeTex } from './textures.js';

export class Environment {
  constructor(scene, renderer, Q) {
    this.scene = scene; this.Q = Q;
    this.sky = new Sky(); this.sky.scale.setScalar(4500); scene.add(this.sky);
    const u = this.sky.material.uniforms;
    u.turbidity.value = 6; u.rayleigh.value = 1.6; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.86;

    this.hemi = new THREE.HemisphereLight('#dfe8ff', '#c9c2d8', 0.8); scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff2e0', 2.2);
    this.sun.castShadow = Q.shadows > 0;
    if (Q.shadows) {
      this.sun.shadow.mapSize.set(Q.shadows, Q.shadows);
      const s = this.sun.shadow.camera; s.left = -70; s.right = 70; s.top = 70; s.bottom = -70; s.near = 10; s.far = 400;
      this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.04;
    }
    scene.add(this.sun); scene.add(this.sun.target);
    this.moonLight = new THREE.DirectionalLight('#9fb4ff', 0.0); scene.add(this.moonLight);

    scene.fog = new THREE.Fog('#dde4f0', 60, Q.far);

    // estrellas
    const sp = []; for (let i = 0; i < 1500; i++) { const v = new THREE.Vector3().randomDirection(); if (v.y < 0.05) v.y = Math.abs(v.y) + 0.05; v.multiplyScalar(4000); sp.push(v.x, v.y, v.z); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    scene.add(this.stars);
    // luna
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), new THREE.MeshBasicMaterial({ color: '#f4f1ff', fog: false, transparent: true }));
    scene.add(this.moon);

    // nieve
    this.snowCount = Q.snow;
    const pos = new Float32Array(this.snowCount * 3), spd = new Float32Array(this.snowCount);
    this.box = 70;
    for (let i = 0; i < this.snowCount; i++) { pos[i * 3] = (Math.random() - 0.5) * this.box * 2; pos[i * 3 + 1] = Math.random() * 40; pos[i * 3 + 2] = (Math.random() - 0.5) * this.box * 2; spd[i] = 0.7 + Math.random() * 0.9; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.snowSpd = spd;
    this.snowMat = new THREE.PointsMaterial({ map: flakeTex(), size: 0.22, transparent: true, depthWrite: false, opacity: 0.95, color: '#ffffff' });
    this.snow = new THREE.Points(g, this.snowMat); this.snow.frustumCulled = false; scene.add(this.snow);
    this.intensity = 0.6; this.wind = 0.6;
    this.night = 0;
  }

  // hour: 0..24
  update(hour, dt, center, t) {
    const dayFrac = (hour - 6) / 12; // 0 amanecer, 1 atardecer
    const elev = Math.sin(dayFrac * Math.PI) * 0.95; // -..1
    const az = Math.PI * (0.25 + dayFrac);
    const sunDir = new THREE.Vector3(Math.cos(az) * Math.cos(elev), Math.sin(elev), Math.sin(az) * Math.cos(elev) * 0.6 + 0.4).normalize();
    this.sky.material.uniforms.sunPosition.value.copy(sunDir);
    const dayness = THREE.MathUtils.clamp((elev + 0.08) / 0.35, 0, 1);
    this.night = 1 - dayness;
    const golden = THREE.MathUtils.clamp(1 - Math.abs(elev - 0.06) / 0.2, 0, 1) * (elev > -0.1 ? 1 : 0);
    this.sun.position.copy(center).addScaledVector(sunDir, 200);
    this.sun.target.position.copy(center);
    this.sun.intensity = 2.4 * dayness;
    this.sun.color.setRGB(1, 0.9 - golden * 0.25, 0.85 - golden * 0.35);
    this.hemi.intensity = 0.25 + 0.75 * dayness;
    this.hemi.color.setRGB(0.75 + golden * 0.2, 0.8 - golden * 0.05, 1).multiplyScalar(dayness * 0.9 + 0.2);
    this.hemi.groundColor.setRGB(0.6 + golden * 0.2, 0.55, 0.7);
    // noche: luz azul-violeta suave
    this.moonLight.intensity = this.night * 0.55;
    this.moonLight.position.copy(center).add(new THREE.Vector3(-80, 120, -60));
    this.stars.material.opacity = this.night * 0.9 * (1 - this.intensity * 0.5);
    const mdir = sunDir.clone().negate(); if (mdir.y < 0.15) mdir.y = 0.15;
    this.moon.position.copy(mdir.normalize().multiplyScalar(3500));
    this.moon.material.opacity = this.night;
    this.sky.material.uniforms.rayleigh.value = 1.2 + golden * 2.5;
    this.sky.material.uniforms.turbidity.value = 5 + this.intensity * 5;
    // niebla
    const fogDay = new THREE.Color('#dfe6f1'), fogGold = new THREE.Color('#f3c9d8'), fogNight = new THREE.Color('#1c1d33');
    const fc = fogDay.clone().lerp(fogGold, golden * 0.7).lerp(fogNight, this.night);
    this.scene.fog.color.copy(fc);
    this.scene.fog.near = 70 - this.intensity * 20; this.scene.fog.far = this.Q.far * (1 - this.intensity * 0.15);
    // nieve
    const p = this.snow.geometry.attributes.position.array; const B = this.box;
    const fall = dt * (0.9 + this.intensity * 1.2);
    const wx = Math.sin(t * 0.3) * this.wind;
    const active = Math.floor(this.snowCount * this.intensity);
    for (let i = 0; i < this.snowCount; i++) {
      const k = i * 3;
      if (i >= active) { p[k + 1] = -50; continue; }
      p[k + 1] -= this.snowSpd[i] * fall;
      p[k] += (wx + Math.sin(t * 1.3 + i) * 0.3) * dt;
      p[k + 2] += Math.cos(t * 1.1 + i * 0.7) * 0.25 * dt;
      let dx = p[k] - center.x, dz = p[k + 2] - center.z;
      if (dx > B) p[k] -= 2 * B; else if (dx < -B) p[k] += 2 * B;
      if (dz > B) p[k + 2] -= 2 * B; else if (dz < -B) p[k + 2] += 2 * B;
      if (p[k + 1] < center.y - 3 || p[k + 1] < -1) p[k + 1] = center.y + 30 + Math.random() * 8;
    }
    this.snow.geometry.attributes.position.needsUpdate = true;
    this.snowMat.color.setScalar(0.65 + dayness * 0.35);
    return { night: this.night, golden };
  }
}
