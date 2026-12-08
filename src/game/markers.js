// Marcadores 3D (columnas de luz) y su icono en el minimapa
import * as THREE from 'three';
import { G } from './G.js';

const geo = new THREE.CylinderGeometry(1, 1, 30, 24, 1, true);
const ringGeo = new THREE.RingGeometry(1.6, 2.2, 40);
export function addMarker(x, z, { color = '#ff4fa3', mapIcon = '⭐', radius = 2.2, y = 0 } = {}) {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
  beam.position.y = 15; beam.scale.set(radius * 0.5, 1, radius * 0.5); g.add(beam);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.3; ring.scale.setScalar(radius / 2); g.add(ring);
  g.position.set(x, y, z); G.scene.add(g);
  const m = { x, z, g, mapIcon, ring, beam };
  G.markers.push(m);
  return m;
}
export function removeMarker(m) { if (!m) return; G.scene.remove(m.g); const i = G.markers.indexOf(m); if (i >= 0) G.markers.splice(i, 1); }
export function moveMarker(m, x, z) { m.x = x; m.z = z; m.g.position.set(x, m.g.position.y, z); }
export function animateMarkers(t) { for (const m of G.markers) { m.ring.rotation.z = t; const s = 1 + Math.sin(t * 3) * 0.08; m.ring.scale.setScalar(s * (m.ring.scale.x > 0 ? 1 : 1)); m.beam.material.opacity = 0.15 + Math.sin(t * 2) * 0.06; } }
