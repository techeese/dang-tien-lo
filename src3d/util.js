/* Đồ dùng chung của cảnh 3D */
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rf = (a, b) => a + Math.random() * (b - a);
export function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const C = h => new THREE.Color(h);
export const mixC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);

/* Ảnh chấm sáng mềm: dùng cho hạt, vầng sáng, sương */
export function glowTex(size, stops) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d');
  const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [p, a] of stops) g.addColorStop(p, `rgba(255,255,255,${a})`);
  c.fillStyle = g; c.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/* Ảnh vẽ tay trên canvas (trận đồ, bùa, bóng yêu thú) */
export function drawTex(w, h, fn) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/* Tô màu theo đỉnh cho một khối: fn(x, y, z) trả về THREE.Color */
export function paint(geo, fn) {
  const p = geo.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const c = fn(p.getX(i), p.getY(i), p.getZ(i)); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
/* Xô lệch các đỉnh cho khối đá, núi bớt tròn trịa. Đỉnh trùng vị trí thì lệch giống nhau để mặt không hở */
export function crag(geo, rnd, amt, keep) {
  const p = geo.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (keep && keep(x, y, z)) continue;
    const k = Math.round(x * 50) + ',' + Math.round(y * 50) + ',' + Math.round(z * 50); let d = seen.get(k);
    if (!d) { d = [(rnd() - 0.5) * 2, (rnd() - 0.5) * 2, (rnd() - 0.5) * 2]; seen.set(k, d); }
    const a = typeof amt === 'function' ? amt(x, y, z) : amt; p.setXYZ(i, x + d[0] * a, y + d[1] * a * 0.6, z + d[2] * a);
  }
  geo.computeVertexNormals(); return geo;
}
