/* Thế giới quanh chỗ ngồi, vẽ theo lối tranh: trời và vầng nhật nguyệt, sao, ba lớp núi thủy mặc, biển mây sóng vảy, đỉnh núi và cây tùng tô bóng viền mực, đèn chiếu */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TAU, clamp, rng, C, mixC, paint, crag } from './util.js';
import { toon, ramp, ink, smooth } from './loft.js';

const SKY_V = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKY_F = `
uniform vec3 cTop, cMid, cHor, cDisc, cGlow, uDir;
uniform float uR, uType, uTime, uStorm, uRays, uPulse, uBc;
varying vec3 vDir;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){
  vec3 d = normalize(vDir); float h = d.y;
  vec3 col = mix(cHor, cMid, smoothstep(-0.02, 0.2, h));
  col = mix(col, cTop, smoothstep(0.15, 0.7, h));
  col = mix(col, cHor * 0.75, smoothstep(0.0, -0.25, h));
  vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), uDir)), up = cross(uDir, rt);
  vec2 p = vec2(dot(d, rt), dot(d, up));
  float front = step(0.0, dot(d, uDir)), a = length(p), phi = atan(p.y, p.x);
  col += cGlow * exp(-a * (6.5 - 1.5 * uPulse)) * front * (0.14 + 0.08 * uPulse) * (uType > 0.5 && uType < 1.5 ? 0.6 : 1.0);
  if (uType < 0.5) {            // trăng
    float m = smoothstep(uR, uR * 0.965, a) * front;
    float cr = 0.92 + 0.08 * noise(p * 46.0) - 0.07 * smoothstep(0.4, 0.0, length(p / uR - vec2(-0.3, 0.25))) - 0.05 * smoothstep(0.3, 0.0, length(p / uR - vec2(0.35, -0.2)));
    col = mix(col, cDisc * cr * 0.86, m);
  } else if (uType < 1.5) {     // nhật
    float m = smoothstep(uR * 0.8, uR * 0.74, a) * front;
    col = mix(col, cDisc * 0.8, m);
    col += cGlow * exp(-a * 9.0) * 0.12 * front;
    col += cGlow * pow(0.5 + 0.5 * sin(phi * 14.0 + uTime * 0.12), 4.0) * exp(-a * 4.0) * uRays * front * 0.2;
  } else if (uType < 2.5) {     // nhật thực: đĩa đen, quầng sáng mảnh
    float m = smoothstep(uR * 0.86, uR * 0.83, a) * front;
    col = mix(col, cDisc, m);
    col += cGlow * exp(-pow((a - uR * 0.86) / (uR * 0.05), 2.0)) * front * 1.3 + cGlow * exp(-a * 7.0) * 0.22 * front * (1.0 - m);
  } else {                      // kiếp vân xoáy
    float sw = 0.5 + 0.5 * sin(phi * 3.0 + log(a + 0.02) * 6.0 - uTime * 0.8);
    float m = smoothstep(uR * 1.5, uR * 0.2, a) * front;
    col = mix(col, mix(cDisc, cGlow, sw * 0.35), m * 0.85);
    col += cGlow * exp(-a * 26.0) * 0.9 * front;
  }
  col = min(col, vec3(0.8));   // trời không được chói hơn nhân vật
  col = mix(col, vec3(0.05, 0.025, 0.11) + cGlow * 0.04 * (0.5 + 0.5 * sin(d.x * 9.0 + uTime * 0.4)), 0.8 * uBc);   // bí cảnh: trời tím thẫm
  col = mix(col, vec3(0.012, 0.016, 0.03), 0.62 * uStorm);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const STAR_V = `attribute vec3 aS; uniform float uTime, uPx; varying float vA;
void main(){ vA = 0.3 + 0.7 * abs(sin(uTime * aS.y + aS.z)); gl_PointSize = aS.x * uPx; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const STAR_F = `uniform float uFade; varying float vA;
void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0), smoothstep(0.5, 0.1, d) * vA * uFade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const DISC_T = {moon: 0, sun: 1, eclipse: 2, vortex: 3};
export const DISC_R = 0.152;   // bán kính góc của vầng nhật nguyệt, cỡ vầng sáng sau lưng ở cảnh cũ

/* Núi xa vẽ lối thủy mặc: mỗi ngọn là một mảnh riêng, mép trên theo dáng chuông lệch, thân nhạt dần xuống sương; ngọn gần đè lên ngọn xa.
   aR = (dưới mép đỉnh bao nhiêu, tỉ lệ ấy so với chiều cao ngọn, ngọn cao hay thấp, sắc độ riêng của ngọn) */
const RIDGE_V = `attribute vec4 aR; attribute float aS; varying vec4 vR; varying float vS; void main(){ vR = aR; vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RIDGE_F = `
uniform vec3 cInk, cBody, cMist, cLine, cSnow, cHaze; uniform float uHaze, uSnow, uStorm, uLw, uBc;
varying vec4 vR; varying float vS;
void main(){
  float d = vR.x, t = vR.y;
  vec3 col = mix(cInk, cBody, smoothstep(0.0, 0.22, t)) * (0.9 + 0.2 * vR.w);
  col = mix(col, cSnow, uSnow * smoothstep(0.4, 0.8, vR.z) * smoothstep(0.5, 0.82, vS) * (1.0 - smoothstep(0.02, 0.16 + 0.1 * vS, t)));   // tuyết chỉ đọng trên chóp các ngọn cao
  float e = (1.0 - smoothstep(0.0, uLw, abs(d - uLw * 7.0))) * 0.5 + (1.0 - smoothstep(0.0, uLw, abs(d - uLw * 16.0))) * 0.34 + (1.0 - smoothstep(0.0, uLw, abs(d - uLw * 28.0))) * 0.2;
  col = mix(col, cLine, e * (1.0 - smoothstep(0.15, 0.75, t)));
  col = mix(col, cLine, (1.0 - smoothstep(0.0, uLw * 1.4, d)) * 0.75);
  col = mix(col, cMist, smoothstep(0.2, 1.0, t));
  col = mix(col, cHaze, uHaze);
  col = mix(col, vec3(0.06, 0.03, 0.12), 0.7 * uBc);
  col *= 1.0 - 0.6 * uStorm;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function ridgeGeo(seed, n, dist, hMin, hMax, arc, seg, extra) {
  const rnd = rng(seed), pos = [], aR = [], aS = [], idx = [], BASE = -3.6, peaks = [];
  for (let i = 0; i < n; i++) peaks.push({a: ((i + 0.5) / n - 0.5) * arc + (rnd() - 0.5) * arc / n * 0.9, d: dist * (0.9 + rnd() * 0.24), h: hMin + Math.pow(rnd(), 1.15) * (hMax - hMin), wk: 0.6 + rnd() * 0.55, e: 1.25 + rnd() * 0.8, sk: (rnd() - 0.5) * 0.7, p1: rnd() * TAU, p2: rnd() * TAU, tone: rnd()});
  for (const e of extra || []) peaks.push(Object.assign({wk: 0.6, e: 1.5, sk: 0, p1: 1, p2: 2, tone: 0.5}, e));
  peaks.sort((p, q) => q.d - p.d);
  for (const p of peaks) {
    const w = p.h * p.wk, v0 = pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      const x = (i / seg * 2 - 1) * 2.4, xs = x < 0 ? x * (1 + p.sk) : x * (1 - p.sk), ends = 1 - smooth(1.8, 2.4, Math.abs(x));
      const h = p.h * Math.exp(-Math.pow(Math.abs(xs), p.e) * 1.5) * (1 + 0.07 * Math.sin(x * 5.3 + p.p1) + 0.035 * Math.sin(x * 12.7 + p.p2)) * ends;
      const a = p.a + x * w / p.d, X = Math.sin(a) * p.d, Z = -Math.cos(a) * p.d, k = p.h / hMax;
      pos.push(X, BASE + h, Z, X, BASE - 0.8, Z);
      aR.push(0, 0, k, p.tone, h + 0.8, (h + 0.8) / (p.h * 0.8), k, p.tone); aS.push(h / p.h, -0.8 / p.h);
      if (i < seg) { const q = v0 + i * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 4)); g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1)); g.setIndex(idx); return g;
}
/* Biển mây sóng vảy: mỗi dải là một tấm phẳng, mép trên là hàng cụm tròn nối nhau, trong mỗi cụm có các nét vòng đồng tâm. Dải xa bẹt dần theo phối cảnh.
   aB = (hạt giống, bề rộng một cụm, tốc độ trôi, mức chìm vào chân trời); aC = (cao độ mép dải, độ bẹt, 0 mây xa .. 1 mây gần ngược sáng, độ đục) */
const CLOUD_V = `attribute vec4 aB; attribute vec4 aC; varying vec4 vB; varying vec4 vQ;
void main(){ vB = aB; vQ = vec4(position.x / aB.y, (position.y - aC.x) / (aB.y * aC.y), aC.z, aC.w); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const CLOUD_F = `
uniform vec3 cLit, cBody, cDeep, cLine, cHaze, cNear; uniform float uTime, uDrift, uStorm, uBc, uA, uFlash;
varying vec4 vB; varying vec4 vQ;
float hash(float n){ return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
void main(){
  float s = vB.x, x = vQ.x + uDrift * vB.z + s * 31.0, y = vQ.y;
  float i = floor(x), top = -0.5, oR = 1.0; vec2 own = vec2(x, -2.0);
  for (int j = -1; j <= 1; j++) {
    float id = i + float(j), cx = id + 0.5 + (hash(id + s) - 0.5) * 0.36, R = 0.58 + 0.2 * hash(id * 1.7 + s + 4.0), cy = (hash(id * 2.3 + s + 9.0) - 0.5) * 0.3 - 0.1 + 0.035 * sin(uTime * 0.5 + id * 2.1 + s), dx = x - cx;
    if (abs(dx) < R) { float t = cy + sqrt(R * R - dx * dx); if (t > top) { top = t; own = vec2(cx, cy); oR = R; } }
  }
  float d = top - y, aa = fwidth(y) * 1.3 + 0.0005, a = smoothstep(0.0, aa, d);
  if (a < 0.004) discard;
  float r = length(vec2(x, y) - own) / oR, lw = 0.03 + aa * 0.5;
  vec3 col = mix(cLit, cBody, smoothstep(0.0, 0.5, d));
  float arcs = (1.0 - smoothstep(0.0, lw, abs(r - 0.74))) * 0.8 + (1.0 - smoothstep(0.0, lw, abs(r - 0.5))) * 0.55 + (1.0 - smoothstep(0.0, lw, abs(r - 0.27))) * 0.35;
  col = mix(col, cLine, arcs * step(own.y - 0.04, y) * step(r, 1.0) * 0.55 * (1.0 - vB.w * 0.6));
  col = mix(col, cLine, (1.0 - smoothstep(0.0, lw * 1.2, d)) * 0.5);
  col = mix(col, cDeep, smoothstep(0.55, 1.9, d) * 0.8);
  col = mix(col, cHaze, vB.w);
  col = mix(col, cNear, vQ.z * 0.62);
  col += uFlash * vec3(0.55, 0.65, 1.0) * (1.0 - smoothstep(0.0, 1.4, d));
  col = min(col, vec3(0.88));
  col = mix(col, vec3(0.07, 0.035, 0.14), 0.72 * uBc);
  col *= 1.0 - 0.62 * uStorm;
  gl_FragColor = vec4(col, a * vQ.w * uA);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/* bands: [khoảng cách tới máy quay, cao độ mép, bề rộng cụm, chiều cao cụm, 0..1 ngược sáng, độ đục] xếp từ xa tới gần */
function cloudGeo(bands, camZ, eyeY) {
  const pos = [], aB = [], aC = [], idx = [];
  bands.forEach((b, k) => {
    const [D, top, bw, bh, near, alpha] = b, z = camZ - D, hw = 0.95 * D + 3, sq = bh / (0.68 * bw), nx = bands[k + 1];
    const low = nx && nx[0] > 6 && D > 12 ? top - (eyeY - (eyeY - nx[1]) * D / nx[0]) + bh * 1.6 + 0.4 : Math.max(1.4, 0.16 * D);   // chỉ cần phủ tới chỗ dải kế che mất
    const y1 = top + bh * 1.45, y0 = top - low, v0 = pos.length / 3, seed = 1 + k * 7.31, haze = D > 12 ? clamp((D - 19) / 190, 0, 0.6) : 0;
    pos.push(-hw, y1, z, hw, y1, z, -hw, y0, z, hw, y0, z);
    for (let i = 0; i < 4; i++) { aB.push(seed, bw, 0.05 + 0.5 / (4 + D * 0.5), haze); aC.push(top, sq, near, alpha); }
    idx.push(v0, v0 + 2, v0 + 1, v0 + 1, v0 + 2, v0 + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(aB, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(aC, 4)); g.setIndex(idx); return g;
}

export function makeWorld(scene, quality) {
  const W = {};
  /* ----- trời ----- */
  const U = {cTop: {value: C('#081621')}, cMid: {value: C('#12303f')}, cHor: {value: C('#2d6468')}, cDisc: {value: C('#e9e5cf')}, cGlow: {value: C('#cfe6d8')}, uDir: {value: new THREE.Vector3(0, 0.1, -1).normalize()},
    uR: {value: DISC_R}, uType: {value: 0}, uTime: {value: 0}, uStorm: {value: 0}, uRays: {value: 0}, uPulse: {value: 0}, uBc: {value: 0}};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.ShaderMaterial({uniforms: U, vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, fog: false}));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  /* ----- sao ----- */
  const NS = 220, sp = new Float32Array(NS * 3), sa = new Float32Array(NS * 3), sr = rng(7);
  for (let i = 0; i < NS; i++) { const y = 0.05 + sr() * 0.95, a = sr() * TAU, q = Math.sqrt(1 - y * y); sp.set([Math.cos(a) * q * 400, y * 400, Math.sin(a) * q * 400], i * 3); sa.set([1.2 + sr() * 2.2, 0.4 + sr() * 1.6, sr() * TAU], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aS', new THREE.BufferAttribute(sa, 3));
  const SU = {uTime: {value: 0}, uPx: {value: 1}, uFade: {value: 1}};
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({uniforms: SU, vertexShader: STAR_V, fragmentShader: STAR_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
  stars.renderOrder = -9; stars.frustumCulled = false; scene.add(stars);
  /* ----- núi xa: ba lớp thủy mặc, càng xa càng chìm vào màu trời ----- */
  const SEG = quality.low ? 40 : 64;
  const SECT = {a: -0.235, d: 55, h: 6.2, wk: 0.62, e: 1.7};   // ngọn núi dành cho lầu các tông môn, lúc nào cũng có
  const ridges = [[11, 11, 178, 15, 30, 2.5, 0.5, 1], [23, 9, 110, 8, 16, 2.4, 0.26, 0.45], [37, 7, 60, 3.6, 8.2, 2.2, 0.08, 0, [SECT]]].map(([seed, n, dist, h0, h1, arc, haze, snow, extra]) => {
    const u = {cInk: {value: C('#123')}, cBody: {value: C('#234')}, cMist: {value: C('#9bb')}, cLine: {value: C('#012')}, cSnow: {value: C('#fff')}, cHaze: {value: C('#2d6468')}, uHaze: {value: haze}, uSnow: {value: snow}, uStorm: {value: 0}, uLw: {value: dist * 0.0017}, uBc: {value: 0}};
    const m = new THREE.Mesh(ridgeGeo(seed, n, dist, h0, h1, arc, SEG, extra), new THREE.ShaderMaterial({uniforms: u, vertexShader: RIDGE_V, fragmentShader: RIDGE_F, side: THREE.DoubleSide, fog: false}));
    m.frustumCulled = false; m.userData = {u, dist}; scene.add(m); return m; });
  /* ----- đỉnh núi chỗ ngồi và cây tùng: tô bóng ba bậc, viền mực, cùng lối với nhân vật ----- */
  const GR = ramp(), RIM = {value: new THREE.Vector4(0.7, 0.9, 0.85, 0.3)}, tn = o => toon(Object.assign({gradientMap: GR}, o), RIM), INK = ink(0.013);
  const lined = (geo, mat, par) => { const m = new THREE.Mesh(geo, mat), h = new THREE.Mesh(geo, INK); h.renderOrder = -1; m.add(h); (par || scene).add(m); return m; };
  const pr = rng(5), pk = new THREE.CylinderGeometry(1.42, 1.02, 11, 30, 12, false); pk.rotateY(Math.PI);   // đường nối của khối trụ quay ra sau lưng
  crag(pk, pr, (x, y) => (y > 5.4 ? 0.075 : 0.13 + (5.5 - y) * 0.035), (x, y, z) => y > 5.4 && x * x + z * z < 1.0);
  pk.translate(0, -5.5, 0);
  const rocks = [pk]; for (const [x, y, z, sc] of [[-1.55, -0.55, 0.5, 0.62], [1.5, -0.3, 0.55, 0.5], [0.4, -1.25, 1.25, 0.7], [-0.9, -2.3, 1.0, 0.9], [1.9, -1.6, -0.2, 0.75]]) { const g = new THREE.SphereGeometry(sc, 10, 7); crag(g, pr, sc * 0.1); g.scale(1, 0.72, 0.9); g.translate(x, y, z); rocks.push(g); }
  const peakGeo = mergeGeometries(rocks); peakGeo.computeVertexNormals();
  const peak = lined(peakGeo, tn({vertexColors: true}));
  /* cỏ và hoa dại quanh bồ đoàn */
  const blades = [], gr = rng(71);
  for (let i = 0; i < (quality.low ? 12 : 22); i++) { const a = gr() * TAU, r = 0.82 + gr() * 0.5, cx = Math.cos(a) * r, cz = Math.sin(a) * r * 0.92 + 0.02;
    for (let k = 0; k < 3; k++) { const h = 0.07 + gr() * 0.1, g = new THREE.ConeGeometry(0.014, h, 3, 1, true); g.translate(0, h / 2, 0); g.rotateZ((k - 1) * 0.42 + (gr() - 0.5) * 0.3); g.rotateY(gr() * TAU); g.translate(cx + (gr() - 0.5) * 0.03, -0.01, cz + (gr() - 0.5) * 0.03); blades.push(g); } }
  const grass = new THREE.Mesh(mergeGeometries(blades), tn({color: '#4f8f6a', side: THREE.DoubleSide})); scene.add(grass);
  const petalsM = new THREE.MeshBasicMaterial({color: '#f3ead8', fog: false}), fls = []; for (let i = 0; i < 9; i++) { const a = gr() * TAU, r = 0.85 + gr() * 0.45, g = new THREE.SphereGeometry(0.017, 5, 4); g.translate(Math.cos(a) * r, 0.045 + gr() * 0.05, Math.sin(a) * r * 0.92 + 0.02); fls.push(g); }
  scene.add(new THREE.Mesh(mergeGeometries(fls), petalsM));
  /* ----- cây tùng bên phải ----- */
  const pine = new THREE.Group(); pine.position.set(0.92, -0.05, -0.32); scene.add(pine);
  const barkM = tn({color: '#3d2c24'});
  const trunkG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.3, 0], [0.12, 0.3, -0.02], [0.4, 0.72, -0.06], [0.82, 0.98, -0.1], [1.12, 1.26, -0.12]].map(q => new THREE.Vector3(...q))), 16, 0.055, 7);
  lined(trunkG, barkM, pine);
  lined(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.4, 0.72, -0.06], [0.2, 1.0, -0.1], [-0.05, 1.12, -0.12]].map(q => new THREE.Vector3(...q))), 8, 0.03, 6), barkM, pine);
  lined(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.82, 0.98, -0.1], [1.1, 1.02, -0.02], [1.42, 1.04, -0.04]].map(q => new THREE.Vector3(...q))), 8, 0.026, 6), barkM, pine);
  const padG = []; for (const [x, y, z, sc] of [[1.15, 1.42, -0.12, 0.46], [0.62, 1.22, -0.2, 0.36], [1.5, 1.14, -0.05, 0.33], [-0.08, 1.24, -0.12, 0.3], [0.95, 1.72, -0.2, 0.3], [0.3, 0.95, 0.06, 0.22]]) {
    for (const [dx, dy, dz, k] of [[0, 0, 0, 1], [-0.42, 0.05, 0.1, 0.62], [0.4, 0.04, -0.08, 0.58], [0.05, 0.16, 0, 0.6]]) { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(sc * k, sc * k * 0.36, sc * k * 0.8); g.rotateY(x * 2.1); g.translate(x + dx * sc, y + dy * sc, z + dz * sc); padG.push(g); } }
  const padGeo = mergeGeometries(padG), padM = tn({vertexColors: true}); lined(padGeo, padM, pine);
  /* ----- biển mây ----- */
  const CAMZ = 5.3, EYE = 0.55, SEA = -2.6;
  const seaBands = [[150, SEA, 11, 1.25, 0, 1], [104, SEA, 8.4, 1.2, 0, 1], [73, SEA - 0.05, 6.4, 1.15, 0, 1], [51, SEA, 4.9, 1.15, 0, 1], [36, SEA + 0.05, 3.8, 1.1, 0, 1], [26, SEA, 3.0, 1.1, 0, 1], [19, SEA + 0.05, 2.4, 1.05, 0, 1], [8.4, -1.0, 1.7, 0.56, 0.12, 1]];
  const CU = {cLit: {value: C('#fff')}, cBody: {value: C('#9fc8c2')}, cDeep: {value: C('#4a8')}, cLine: {value: C('#368')}, cHaze: {value: C('#2d6468')}, cNear: {value: C('#123')}, uTime: {value: 0}, uDrift: {value: 0}, uStorm: {value: 0}, uBc: {value: 0}, uA: {value: 1}, uFlash: {value: 0}};
  const cMat = new THREE.ShaderMaterial({uniforms: CU, vertexShader: CLOUD_V, fragmentShader: CLOUD_F, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide});
  const sea = new THREE.Mesh(cloudGeo(seaBands, CAMZ, EYE), cMat); sea.frustumCulled = false; sea.renderOrder = -5; scene.add(sea);
  const wisp = new THREE.Mesh(cloudGeo([[3.6, -0.37, 1.15, 0.3, 1, 0.9], [2.9, -0.3, 0.8, 0.2, 1, 0.75]], CAMZ, EYE), cMat); wisp.frustumCulled = false; wisp.renderOrder = 6; scene.add(wisp);
  /* mây kiếp: ba dải sóng vảy treo ngược từ đỉnh khung hình, hiện dần khi kiếp tới, lóe sáng theo sét */
  const KU = {cLit: {value: C('#6a688c')}, cBody: {value: C('#2c2a44')}, cDeep: {value: C('#0e0d1a')}, cLine: {value: C('#111020')}, cHaze: {value: C('#0e0d1a')}, cNear: {value: C('#0e0d1a')}, uTime: CU.uTime, uDrift: {value: 0}, uStorm: {value: 0}, uBc: {value: 0}, uA: {value: 0}, uFlash: {value: 0}};
  const kiep = (() => { const pos = [], aB = [], aC = [], idx = [];
    [[34, 2.2, 5.2, 1.5, 0.25], [22, 1.6, 3.6, 1.15, 0.1], [14, 1.0, 2.5, 0.85, 0]].forEach(([D, drop, bw, bh, haze], k) => { const z = CAMZ - D, hw = 0.95 * D + 3, line = EYE + D * 0.35 - drop, v0 = pos.length / 3;
      pos.push(-hw, line + D * 0.2 + 3, z, hw, line + D * 0.2 + 3, z, -hw, line - bh * 1.5, z, hw, line - bh * 1.5, z);
      for (let i = 0; i < 4; i++) { aB.push(40 + k * 5.7, bw, 0.5 + k * 0.25, haze); aC.push(line, -bh / (0.68 * bw), 0, 1); }
      idx.push(v0, v0 + 2, v0 + 1, v0 + 1, v0 + 2, v0 + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(aB, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(aC, 4)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms: KU, vertexShader: CLOUD_V, fragmentShader: CLOUD_F, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide})); m.frustumCulled = false; m.renderOrder = -4; m.visible = false; scene.add(m); return m; })();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(400, 24), new THREE.MeshBasicMaterial({color: '#2d6468', fog: false})); floor.rotation.x = -Math.PI / 2; floor.position.y = -3.4; scene.add(floor);
  /* ----- đèn ----- */
  const hemi = new THREE.HemisphereLight('#bcd', '#123', 1); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff', 1.4); scene.add(key); scene.add(key.target);
  const fill = new THREE.DirectionalLight('#dfe8ff', 0.9); fill.position.set(-2.5, 3, 6); scene.add(fill);
  const auraL = new THREE.PointLight('#8fe0c0', 1, 9, 1.6); auraL.position.set(0, 0.9, 0.9); scene.add(auraL);
  const boltL = new THREE.PointLight('#cfdcff', 0, 60, 1.2); boltL.position.set(0, 6, 2); scene.add(boltL);
  scene.fog = new THREE.Fog('#2d6468', 10, 185);

  /* ----- lầu các tông môn trên ngọn núi gần bên trái, cao dần theo quy mô. Vẽ phẳng như tranh: tường son, mái đen xanh, cửa sổ sáng đèn ----- */
  const sect = new THREE.Group(), wallM = new THREE.MeshBasicMaterial({color: '#7c3a2c', fog: false}), roof = new THREE.MeshBasicMaterial({color: '#1c2f33', fog: false}), winM = new THREE.MeshBasicMaterial({color: '#ffd98a', fog: false}), goldM = new THREE.MeshBasicMaterial({color: '#e8c06a', fog: false}), tiers = [];
  sect.position.set(Math.sin(SECT.a) * (SECT.d - 0.4), -3.6 + SECT.h - 0.35, -Math.cos(SECT.a) * (SECT.d - 0.4)); sect.rotation.y = -SECT.a; sect.scale.setScalar(1.25); sect.visible = false; scene.add(sect);
  { const base = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.3, 2.2), roof); base.position.y = 0.05; sect.add(base);
    for (let k = 0; k < 4; k++) { const g = new THREE.Group(), w = 2.7 - k * 0.5, y0 = 0.2 + k * 1.34;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.78, w * 0.7), wallM), eave = new THREE.Mesh(new THREE.ConeGeometry(w * 1.02, 0.56, 4, 1), roof), lip = new THREE.Mesh(new THREE.BoxGeometry(w * 1.5, 0.07, w * 1.05), roof), win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.56, 0.3), winM);
      wall.position.y = y0 + 0.39; eave.position.y = y0 + 1.12; eave.rotation.y = Math.PI / 4; eave.scale.z = 0.72; lip.position.y = y0 + 0.84; win.position.set(0, y0 + 0.42, w * 0.35 + 0.02);
      g.add(wall, eave, lip, win); if (k === 3) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.7, 5), goldM); sp.position.y = y0 + 1.7; g.add(sp); }
      sect.add(g); tiers.push(g); } }
  /* ----- tinh thể bí cảnh ----- */
  const crys = new THREE.Group(), crM = new THREE.MeshBasicMaterial({color: '#b9a6ff', transparent: true, opacity: 0, fog: false}), cl = []; crys.visible = false; scene.add(crys);
  { const cr2 = rng(19); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.16 + cr2() * 0.2, 0), crM); m.scale.y = 2.2; m.userData = {a: cr2() * TAU, r: 3.2 + cr2() * 3.4, y: 0.3 + cr2() * 2.8, v: 0.05 + cr2() * 0.1}; crys.add(m); cl.push(m); } }
  const fogBase = C('#2d6468'), fogBc = C('#1a0f2e');
  W.setSect = n => { sect.visible = n > 0; tiers.forEach((t, k) => { t.visible = k < n; }); };
  let L = null, night = 0, drift = 0;
  const padDark = C('#123'), padLit = C('#3a7');
  W.setRealm = (look) => {
    L = look; night = look.stars > 0 ? 1 : 0;
    U.cTop.value.set(look.sky[0]); U.cMid.value.set(look.sky[1]); U.cHor.value.set(look.sky[2]); U.cDisc.value.set(look.disc.col); U.cGlow.value.set(look.disc.glow);
    U.uType.value = DISC_T[look.disc.t]; U.uRays.value = look.disc.rays ? 1 : 0;
    sg.setDrawRange(0, Math.min(NS, Math.round(look.stars * 1.5)));
    const fogC = mixC(look.sky[2], look.sky[1], 0.3); scene.fog.color.copy(fogC); fogBase.copy(fogC); roof.color.copy(mixC('#16282c', look.m[1], 0.3)); wallM.color.copy(mixC('#8a3d2e', look.sky[2], night ? 0.3 : 0.22)); winM.color.set(night ? '#ffd98a' : '#f6e6c0');
    /* núi: ngọn đậm như mực, chân nhạt thành sương; lớp xa ngả về màu chân trời */
    const far = mixC(look.m[0], look.sky[2], 0.25), near = C(look.m[1]), mistC = mixC(look.cloud, look.sky[2], 0.5), snow = mixC(look.m[0], '#ffffff', 0.6);
    ridges.forEach((m, i) => { const u = m.userData.u, base = far.clone().lerp(near, i / 2);
      u.cBody.value.copy(base); u.cInk.value.copy(base).multiplyScalar(0.62); u.cLine.value.copy(base).multiplyScalar(0.4); u.cMist.value.copy(mistC); u.cSnow.value.copy(snow); u.cHaze.value.copy(mixC(look.sky[2], look.sky[1], 0.25)); });
    /* đỉnh núi: mặt trên rêu, sườn đá có vệt sáng tối chạy dọc */
    const moss = mixC(look.m[1], '#5f7a5c', 0.6), slate = mixC('#27343c', look.m[0], 0.3), pale = mixC(slate, look.cloud, 0.28), sr = rng(9), streak = Array.from({length: 48}, () => sr());
    paint(peakGeo, (x, y, z) => { if (y > -0.1) return moss.clone().multiplyScalar(0.82 + 0.3 * clamp(1 - Math.hypot(x, z) / 1.45, 0, 1)); const a = (Math.atan2(z, x) / TAU + 0.5) * 48, k = streak[Math.floor(a) % 48] * (1 - (a % 1)) + streak[(Math.floor(a) + 1) % 48] * (a % 1); return slate.clone().lerp(pale, k * 0.75).multiplyScalar(clamp(1.08 + y * 0.07, 0.4, 1.08)); });
    grass.material.color.copy(mixC(look.m[1], '#6fae7c', 0.62)); petalsM.color.copy(mixC('#fff6e6', look.disc.glow, 0.3));
    /* tán tùng: lưng tán sáng, bụng tán tối */
    padDark.copy(mixC('#12382f', look.m[1], 0.35)); padLit.copy(mixC('#3f9474', look.disc.glow, 0.22));
    { const q = padGeo.attributes.position, nn = padGeo.attributes.normal, a = new Float32Array(q.count * 3), c = new THREE.Color(); for (let i = 0; i < q.count; i++) { c.copy(padDark).lerp(padLit, smooth(-0.35, 0.95, nn.getY(i))); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } padGeo.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    /* mây */
    const cap = (c, m) => { const k = Math.max(c.r, c.g, c.b); return k > m ? c.multiplyScalar(m / k) : c; };   // mây không được chói hơn nhân vật, kẻo quầng sáng nuốt mất nét
    cap(CU.cBody.value.set(look.cloud), 0.66); cap(CU.cLit.value.copy(mixC(look.cloud, '#ffffff', night ? 0.42 : 0.55)), 0.8); cap(CU.cDeep.value.copy(mixC(look.cloud, look.sky[2], 0.6)), 0.56); cap(CU.cLine.value.copy(mixC(look.cloud, look.sky[1], 0.6)), 0.4); CU.cHaze.value.copy(mixC(look.sky[2], look.cloud, 0.3)); CU.cNear.value.copy(mixC(look.sky[0], look.m[1], 0.35));
    floor.material.color.copy(mixC(look.cloud, look.sky[2], 0.6));
    RIM.value.set(...C(look.disc.glow).toArray(), night ? 0.32 : 0.2);
    hemi.color.copy(mixC(look.sky[1], '#ffffff', night ? 0.35 : 0.6)); hemi.groundColor.copy(mixC(look.m[1], '#05080a', 0.55)); hemi.intensity = night ? 1.0 : 1.05;
    key.color.set(look.disc.glow); key.intensity = look.disc.t === 'sun' ? 1.6 : 1.25; fill.intensity = night ? 0.8 : 0.62;
  };
  /* Hướng của vầng nhật nguyệt: đặt sao cho nó nằm đúng sau lưng nhân vật khi nhìn từ máy quay */
  W.aim = (dir) => { U.uDir.value.copy(dir); key.position.copy(dir).multiplyScalar(40).add(new THREE.Vector3(0, 6, 0)); key.target.position.set(0, 0.6, 0); };
  W.setPx = px => { SU.uPx.value = px; };
  W.setAspect = a => { const k = clamp(a / 2.05, 0.62, 1.12); pine.position.x = 0.92 * k; pine.scale.setScalar(clamp(0.8 + 0.2 * k, 0.8, 1.05)); };
  W.flash = v => { boltL.intensity = v; };
  W.update = (dt, T, st) => {
    U.uTime.value = T; SU.uTime.value = T; U.uStorm.value = st.storm; U.uPulse.value = st.breath * 0.6 + st.boost * 0.6; SU.uFade.value = 1 - st.storm * 0.8;
    sky.position.copy(st.camPos); stars.position.copy(st.camPos);
    drift += dt * 0.6 * (1 + st.storm * 5 + st.gust * 2); CU.uTime.value = T; CU.uDrift.value = drift; CU.uStorm.value = st.storm; CU.uBc.value = st.bc || 0;
    for (const m of ridges) { m.userData.u.uStorm.value = st.storm; m.userData.u.uBc.value = st.bc || 0; }
    kiep.visible = st.storm > 0.01; if (kiep.visible) { KU.uA.value = Math.min(1, st.storm * 1.15); KU.uDrift.value = T * 0.5; KU.uFlash.value = Math.min(1, boltL.intensity / 16); }
    pine.rotation.z = Math.sin(T * 0.7) * 0.012 + st.gust * 0.03 * Math.sin(T * 9);
    auraL.color.copy(st.aura); auraL.intensity = (0.45 + 0.8 * st.breath + 2.4 * st.boost) * (night ? 1.2 : 0.8);
    const dim = 1 - st.storm * 0.6; hemi.intensity = (night ? 1.0 : 1.05) * dim;
    if (boltL.intensity > 0.01) boltL.intensity *= Math.pow(0.002, dt); else boltL.intensity = 0;
    const bc = st.bc || 0; U.uBc.value = bc; scene.fog.color.copy(fogBase).lerp(fogBc, bc * 0.85); crys.visible = bc > 0.01;
    if (crys.visible) { crM.opacity = bc * 0.9; crM.color.set('#b9a6ff').lerp(st.aura, 0.3); for (const m of cl) { const d = m.userData; d.a += d.v * dt; m.position.set(Math.cos(d.a) * d.r, d.y + Math.sin(T * 0.6 + d.r) * 0.15, -Math.abs(Math.sin(d.a)) * d.r * 0.9 - 0.8); m.rotation.y = T * 0.5 + d.r; } }
  };
  W.peakTop = 0;
  return W;
}
