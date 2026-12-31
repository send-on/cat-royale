import * as THREE from 'three'; import { rng } from '../core/math.js';
// What shiny things reflect: a warm room with lamps, a fire, two moonlit windows and a tree full of lights.
export function makeEnvironment(r, scene, size = 128) {
  const s = new THREE.Scene(), q = rng(6), B = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }); const room = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 10), [B(0x3a2a20, 0.9), B(0x3a2a20, 0.9), B(0x8a745c, 0.9), B(0x4a2c1a, 0.8), B(0x33392f, 0.9), B(0x44302a, 0.9)]); s.add(room);
  const add = (g, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; s.add(o); }; for (const [x, y, z] of [[2, 2.2, 1], [-2.5, 2.3, -2], [3.5, 1, -3], [-4, 1, 3]]) add(new THREE.SphereGeometry(0.32, 12, 8), B(0xffc47a, 14), x, y, z); add(new THREE.PlaneGeometry(1.6, 1), B(0xff7a2a, 9), -5.9, -1.6, 0, Math.PI / 2); for (const x of [-2.2, 2.6]) for (let i = 0; i < 4; i++) add(new THREE.PlaneGeometry(0.7, 0.8), B(0x5a7fc4, 1.6), x + (i % 2) * 0.76, 0.2 + Math.floor(i / 2) * 0.86, -4.95);
  for (let i = 0; i < 70; i++) { const y = -2.4 + (i / 70) * 4.6, a = i * 2.4, d = 1.5 * (1 - (y + 2.4) / 5); add(new THREE.SphereGeometry(0.05, 6, 5), B([0xff4030, 0xffc860, 0x40ff80, 0x5080ff, 0xffa040][i % 5], 9), 2.6 + Math.cos(a) * d, y, 2.6 + Math.sin(a) * d); } add(new THREE.ConeGeometry(1.5, 4.8, 16), B(0x14301e, 1), 2.6, 0, 2.6);
  const g = new THREE.PMREMGenerator(r), t = g.fromScene(s, 0.012, 0.1, 40, { size }); scene.environment = t.texture; scene.environmentIntensity = 0.9; g.dispose(); s.traverse((o) => o.geometry?.dispose()); return t;
}
// Image-based light taken from the game itself: stands in each room, photographs it all around in high dynamic range
// and filters that for every roughness, so a bauble in the kitchen reflects the kitchen.
export function photographRooms(r, scene, spots, size, before) {
  const g = new THREE.PMREMGenerator(r), out = new Map(), auto = r.shadowMap.autoUpdate; for (const s of spots) { before(s); r.shadowMap.needsUpdate = true; const t = g.fromScene(scene, 0, 0.08, 60, { size, position: new THREE.Vector3(s.x, s.y, s.z) }); t.texture.dispose = () => t.dispose(); out.set(s.id, t.texture); } r.shadowMap.autoUpdate = auto; g.dispose(); r.setRenderTarget(null); return out;
}
