/* Dựng khối mềm từ các vòng điểm nối nhau (thân, tay áo, tóc, dải lụa), cùng chất liệu tô bóng kiểu tranh và viền mực */
import * as THREE from 'three';
import { TAU } from './util.js';

/* rings: mảng các vòng, mỗi vòng là mảng Vector3 cùng số điểm. closed = vòng khép kín (ống), ngược lại là dải phẳng */
export function loft(rings, closed) {
  const J = rings.length, N = rings[0].length, M = closed === false ? N : N + 1;
  const pos = new Float32Array(J * M * 3), uv = new Float32Array(J * M * 2), idx = [];
  for (let j = 0; j < J; j++) for (let i = 0; i < M; i++) { const k = j * M + i; uv[k * 2] = i / (M - 1); uv[k * 2 + 1] = j / (J - 1); }
  for (let j = 0; j < J - 1; j++) for (let i = 0; i < M - 1; i++) { const a = j * M + i, b = a + 1, c = a + M, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  g.userData = {J, N, M, seam: closed !== false}; setRings(g, rings); return g;
}
/* Đặt lại vị trí các vòng (cho phần bay theo gió) rồi tính lại pháp tuyến; khâu đường nối cho khỏi lộ vệt */
export function setRings(g, rings) {
  const {J, N, M, seam} = g.userData, p = g.attributes.position.array;
  for (let j = 0; j < J; j++) { const r = rings[j]; for (let i = 0; i < M; i++) { const q = r[i % N], k = (j * M + i) * 3; p[k] = q.x; p[k + 1] = q.y; p[k + 2] = q.z; } }
  g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  if (seam) { const n = g.attributes.normal.array; for (let j = 0; j < J; j++) { const a = j * M * 3, b = (j * M + M - 1) * 3; let x = n[a] + n[b], y = n[a + 1] + n[b + 1], z = n[a + 2] + n[b + 2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; n[a] = n[b] = x; n[a + 1] = n[b + 1] = y; n[a + 2] = n[b + 2] = z; } g.attributes.normal.needsUpdate = true; }
  g.computeBoundingSphere(); return g;
}
/* Tô màu theo đỉnh của một khối loft: fn(j, i, u, v) trả về THREE.Color */
export function tint(g, fn) {
  const {J, M} = g.userData; let a = g.attributes.color; if (!a) { a = new THREE.BufferAttribute(new Float32Array(J * M * 3), 3); g.setAttribute('color', a); }
  for (let j = 0; j < J; j++) for (let i = 0; i < M; i++) { const c = fn(j, i, i / (M - 1), j / (J - 1)), k = (j * M + i) * 3; a.array[k] = c.r; a.array[k + 1] = c.g; a.array[k + 2] = c.b; }
  a.needsUpdate = true; return g;
}
export const vec = (x, y, z) => new THREE.Vector3(x, y, z);
/* Nội suy theo bảng [[t, giá trị...], ...] */
export function tab(T, t) { if (t <= T[0][0]) return T[0]; for (let i = 1; i < T.length; i++) if (t <= T[i][0]) { const a = T[i - 1], b = T[i], k = (t - a[0]) / (b[0] - a[0]); return a.map((v, n) => v + (b[n] - v) * k); } return T[T.length - 1]; }
export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* Dải sáng tối ba bậc cho kiểu tô tranh */
export function ramp() { const d = new Uint8Array([105, 170, 228, 255]), t = new THREE.DataTexture(d, 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }
/* Chất liệu tô tranh có thêm viền sáng ngược (ánh trăng hắt từ sau lưng) */
export function toon(o, rim) {
  const m = new THREE.MeshToonMaterial(o);
  m.onBeforeCompile = sh => { sh.uniforms.uRim = rim; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec4 uRim;\nvoid main() {').replace('#include <opaque_fragment>', 'outgoingLight += uRim.rgb * uRim.a * pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);\n#include <opaque_fragment>'); };
  return m;
}
/* Viền mực: bản sao lật mặt, đẩy ra theo pháp tuyến một khoảng đều */
export function ink(w, color) {
  return new THREE.ShaderMaterial({uniforms: {uW: {value: w}, uC: {value: new THREE.Color(color || '#0a1218')}}, side: THREE.BackSide, fog: false,
    vertexShader: 'uniform float uW; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normalize(normal) * uW, 1.0); }',
    fragmentShader: 'uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
}
/* Vòng elip nằm ngang quanh tâm (cx, y, cz): góc 0 là bên phải người xem, góc 90 độ là mặt trước */
export function ell(cx, y, cz, rx, rz, N, fn) { const r = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, k = fn ? fn(a, i) : 1; r.push(vec(cx + Math.cos(a) * rx * k, y, cz + Math.sin(a) * rz * k)); } return r; }
