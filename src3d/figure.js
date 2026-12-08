/* Nhân vật ngồi thiền: đạo bào có nếp, tay áo rộng, tóc dài và dải lụa bay theo gió, mặt vẽ nét, tô bóng kiểu tranh, viền mực.
   Quanh người: bồ đoàn hoặc đài sen, kim đan, nguyên anh, pháp tướng, quang luân, phi kiếm, đan lô, hỏa quang, trận đồ. Không dùng tệp hình nào ngoài. */
import * as THREE from 'three';
import { TAU, clamp, lerp, C, mixC, glowTex, drawTex } from './util.js';
import { loft, setRings, tint, vec, tab, smooth, ramp, toon, ink, ell } from './loft.js';

const angD = (a, b) => { const d = Math.abs(a - b) % TAU; return d > Math.PI ? TAU - d : d; };

export function makeHero(scene, quality) {
  const H = {}, root = new THREE.Group(), fig = new THREE.Group(); fig.position.y = 0.05; root.add(fig); scene.add(root);
  const GR = ramp(), RIM = {value: new THREE.Vector4(0.7, 0.95, 0.85, 0.5)}, tn = o => toon(Object.assign({gradientMap: GR}, o), RIM), INK = ink(0.0105);
  const put = (geo, mat, line, par) => { const m = new THREE.Mesh(geo, mat); (par || fig).add(m); if (line) { const h = new THREE.Mesh(geo, INK); h.renderOrder = -1; m.add(h); } return m; };
  const cvTex = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return {cv, c: cv.getContext('2d'), t}; };
  const faceT = cvTex(512, 512), torsoT = cvTex(512, 512), foldT = cvTex(256, 128);
  { const c = foldT.c, rnd = (() => { let q = 7; return () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; })(); c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 128); c.lineCap = 'round';
    for (let i = 0; i < 15; i++) { const x = (i + 0.5) * 256 / 15 + (rnd() - 0.5) * 7, w = 1.6 + rnd() * 3.4, dark = 0.1 + rnd() * 0.16, bend = (rnd() - 0.5) * 9;
      for (const dx of [-256, 0, 256]) { c.strokeStyle = `rgba(18,24,38,${dark})`; c.lineWidth = w; c.beginPath(); c.moveTo(x + dx, -4); c.bezierCurveTo(x + dx + bend, 40, x + dx - bend, 88, x + dx + bend * 0.4, 132); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + dx + w * 0.9, -4); c.bezierCurveTo(x + dx + bend + w * 0.9, 40, x + dx - bend + w * 0.9, 88, x + dx + bend * 0.4 + w * 0.9, 132); c.stroke(); } }
    foldT.t.wrapS = THREE.RepeatWrapping; foldT.t.needsUpdate = true; }
  const M = {cloth: tn({vertexColors: true, map: foldT.t, side: THREE.DoubleSide}), torso: tn({map: torsoT.t}), skin: new THREE.MeshBasicMaterial({color: '#f6e2cd', fog: false}), face: new THREE.MeshBasicMaterial({map: faceT.t, fog: false}),
    hair: tn({color: '#171d27'}), sash: tn({color: '#2f4c5a'}), trim: tn({color: '#e3e6d6'}), ribbon: tn({color: '#c9402b', side: THREE.DoubleSide, emissive: '#c9402b', emissiveIntensity: 0.15}), gold: tn({color: '#d9b45a', emissive: '#d9b45a', emissiveIntensity: 0.2}),
    lining: new THREE.MeshBasicMaterial({color: '#0d151c', side: THREE.DoubleSide}), mat: tn({color: '#a8915c'}), scarf: tn({vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.9, emissive: '#ffffff', emissiveIntensity: 0.12})};

  /* ----- vạt bào phủ trên hai chân xếp bằng: mái vòm có nếp gấp và hai gò đầu gối ----- */
  const DJ = 13, DN = 64, PT = [[0, 1], [0.08, 1], [0.2, 0.97], [0.36, 0.86], [0.52, 0.68], [0.68, 0.46], [0.82, 0.25], [0.93, 0.08], [1, 0]];
  const foldAt = a => Math.sin(9 * a + 0.7) * 0.5 + Math.sin(17 * a + 2.1) * 0.22 + Math.sin(5 * a + 1.1) * 0.28;
  const drapeP = (a, t, out) => { const P = tab(PT, t)[1], f = foldAt(a), e0x = Math.cos(a) * 0.63, e0z = Math.sin(a) * 0.5 + 0.07, kb = Math.exp(-Math.pow(angD(a, 0.3) / 0.46, 2)) + Math.exp(-Math.pow(angD(a, Math.PI - 0.3) / 0.46, 2)), bump = kb * 0.1 * Math.exp(-Math.pow((t - 0.45) / 0.26, 2)) + (out || 0), k = 1 + 0.085 * f * P * P, l = Math.hypot(e0x, e0z) || 1;
    return vec(lerp(Math.cos(a) * 0.168, e0x * k, P) + e0x / l * bump, 0.345 * t + (t < 0.05 ? 0.006 * f : 0) + kb * 0.05 * Math.exp(-Math.pow((t - 0.5) / 0.22, 2)) - 0.03 * Math.exp(-Math.pow(angD(a, Math.PI / 2) / 0.5, 2)) * Math.exp(-Math.pow((t - 0.55) / 0.2, 2)), lerp(Math.sin(a) * 0.128, e0z * k, P) + e0z / l * bump); };
  const drapeR = []; for (let j = 0; j < DJ; j++) { const r = []; for (let i = 0; i < DN; i++) r.push(drapeP(i / DN * TAU, j / (DJ - 1))); drapeR.push(r); }
  const drape = put(loft(drapeR), M.cloth, true);
  /* ----- thân áo ----- */
  const TT = [[0.30, 0.170, 0.130, 0], [0.40, 0.172, 0.130, 0.005], [0.50, 0.186, 0.136, 0.012], [0.60, 0.202, 0.142, 0.016], [0.68, 0.216, 0.136, 0.012], [0.735, 0.226, 0.122, 0.004], [0.785, 0.175, 0.104, -0.002], [0.825, 0.096, 0.078, -0.005], [0.86, 0.058, 0.056, -0.006]];
  const torso = put(loft(TT.map(r => ell(0, r[0], r[3], r[1], r[2], 36))), M.torso, true);
  put(loft([0.322, 0.35, 0.38].map((y, n) => ell(0, y, 0.003, 0.178 + (n === 1 ? 0.006 : 0), 0.137 + (n === 1 ? 0.006 : 0), 28))), M.sash, true);
  const knot = new THREE.SphereGeometry(1, 10, 8); knot.scale(0.03, 0.024, 0.02); knot.translate(0, 0.35, 0.146); put(knot, M.trim, true);
  const strip = (pts, w, mat) => put(loft(pts.map(([p, d]) => [p.clone().addScaledVector(d, -w), p.clone().addScaledVector(d, w)]), false), mat, false);
  for (const s of [-1, 1]) { const P = []; for (let n = 0; n <= 8; n++) { const a = Math.PI / 2 + s * (0.05 + n * 0.012), t = 0.97 - n * 0.072; P.push([drapeP(a, t, 0.012), vec(-Math.sin(a), 0, Math.cos(a))]); } strip(P, 0.017, M.sash); }
  { const e = drapeP(Math.PI / 2 - 0.15, 0.4, 0.016), j = new THREE.TorusGeometry(0.022, 0.007, 6, 14); j.translate(e.x, e.y - 0.012, e.z); put(j, tn({color: '#9fd8b8', emissive: '#9fd8b8', emissiveIntensity: 0.35})); const ts = new THREE.ConeGeometry(0.012, 0.075, 5); ts.rotateX(1.15); ts.translate(e.x, e.y - 0.05, e.z + 0.03); put(ts, M.ribbon); }
  /* ----- hai tay áo rộng: tay thu về lòng, tay áo rủ xuống đùi như hai tấm màn ----- */
  const SJ = 17, SN = 18, sleeves = [];
  for (const s of [-1, 1]) {
    const cv = new THREE.CatmullRomCurve3([vec(s * 0.158, 0.712, 0), vec(s * 0.268, 0.6, 0.03), vec(s * 0.338, 0.45, 0.1), vec(s * 0.252, 0.35, 0.25), vec(s * 0.085, 0.31, 0.33)]), R = [], last = {};
    for (let j = 0; j < SJ; j++) { const t = j / (SJ - 1), p = cv.getPoint(t), tg = cv.getTangent(t).normalize(), up = vec(0, 1, 0).addScaledVector(tg, -tg.y).normalize(), side = new THREE.Vector3().crossVectors(tg, up).normalize(), ra = tab([[0, 0.046], [0.18, 0.064], [0.5, 0.076], [1, 0.064]], t)[1], hang = smooth(0.4, 0.95, t) * 0.17, r = [];
      for (let i = 0; i < SN; i++) { const b = i / SN * TAU, cb = Math.cos(b), sb = Math.sin(b), low = sb < 0 ? hang / 0.17 : 0; r.push(p.clone().addScaledVector(side, cb * ra * (1 + 0.55 * low * -sb) + 0.016 * Math.sin(4 * b + 7 * t) * low).addScaledVector(up, sb >= 0 ? sb * ra : sb * (ra + hang))); }
      R.push(r); if (j === SJ - 1) { last.c = p.clone().addScaledVector(tg, -0.03).addScaledVector(up, -hang * 0.45); last.r = r; } }
    sleeves.push(put(loft(R), M.cloth, true));
    const cp = [last.c.x, last.c.y, last.c.z], ci = []; last.r.forEach((q, i) => { cp.push(q.x, q.y, q.z); ci.push(0, 1 + i, 1 + (i + 1) % SN); }); const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setIndex(ci); put(cg, M.lining);
    const hand = new THREE.SphereGeometry(1, 12, 8); hand.scale(0.052, 0.02, 0.04); hand.rotateY(s * 0.35); hand.translate(s * 0.028, 0.3 + (s > 0 ? 0.012 : 0), 0.385); put(hand, M.skin, true);
  }
  /* ----- cổ, đầu, mặt ----- */
  const HY = 1.02, head = new THREE.Group(); head.position.set(0, HY, 0.005); fig.add(head);
  put(new THREE.CylinderGeometry(0.04, 0.047, 0.11, 12).translate(0, 0.885, -0.004), M.skin, true);
  const shapeHead = (g, sx, sy, sz, dz) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), jaw = y < 0 ? 1 - 0.3 * y * y : 1; p.setXYZ(i, x * jaw * sx, y * sy, (z * jaw + (y < 0 ? 0.07 * y * y : 0)) * sz + (dz || 0)); } g.computeVertexNormals(); return g; };
  put(shapeHead(new THREE.SphereGeometry(1, 40, 28), 0.118, 0.15, 0.128), M.face, true, head);
  /* tóc: lớp ôm đầu, chừa khoảng mặt */
  { const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position, ix = g.index.array, keep = [];
    for (let i = 0; i < ix.length; i += 3) { const nx = (p.getX(ix[i]) + p.getX(ix[i + 1]) + p.getX(ix[i + 2])) / 3, ny = (p.getY(ix[i]) + p.getY(ix[i + 1]) + p.getY(ix[i + 2])) / 3, nz = (p.getZ(ix[i]) + p.getZ(ix[i + 1]) + p.getZ(ix[i + 2])) / 3;
      if (nz > 0 && Math.abs(nx) < 0.86 && ny < 0.45 - 0.5 * Math.pow(Math.abs(nx) / 0.82, 2.5) + 0.05 * Math.exp(-Math.pow(nx / 0.12, 2))) continue; if (ny < -0.72) continue; keep.push(ix[i], ix[i + 1], ix[i + 2]); }
    g.setIndex(keep); shapeHead(g, 0.1275, 0.158, 0.14, -0.01); g.translate(0, 0.007, 0); put(g, M.hair, true, head); }
  /* búi tóc, quan, trâm */
  put(new THREE.SphereGeometry(1, 12, 10).scale(0.05, 0.058, 0.05).translate(0, 0.196, -0.035), M.hair, true, head);
  put(new THREE.CylinderGeometry(0.03, 0.036, 0.045, 10).translate(0, 0.158, -0.035), M.gold, true, head);
  put(new THREE.CylinderGeometry(0.0075, 0.0075, 0.27, 6).rotateZ(Math.PI / 2 - 0.1).translate(0, 0.165, -0.035), M.gold, true, head);
  /* ----- các phần bay theo gió: tóc dài sau lưng, hai lọn mai, hai dải buộc tóc, phiêu đới ----- */
  const blank = (J, N) => Array.from({length: J}, () => Array.from({length: N}, () => vec(0, 0, 0)));
  const HJ = 14, HN = 12, hairB = put(loft(blank(HJ, HN)), M.hair, true);
  const HS = [[0, 0, 1.125, -0.075, 0.1, 0.05], [0.2, 0, 0.97, -0.135, 0.125, 0.045], [0.45, 0, 0.72, -0.165, 0.145, 0.036], [0.7, 0, 0.42, -0.2, 0.152, 0.03], [0.9, 0, 0.17, -0.25, 0.12, 0.024], [1, 0, 0.06, -0.28, 0.04, 0.012]];
  const hairRings = (T, wv) => { const R = []; for (let j = 0; j < HJ; j++) { const s = j / (HJ - 1), h = tab(HS, s), free = smooth(0.35, 1, s), cx = h[1] - free * free * (0.2 * wv - 0.045 * Math.sin(1.3 * T + s * 3)), cz = h[3] + 0.025 * free * Math.sin(1.7 * T + s * 4), r = [];
      for (let i = 0; i < HN; i++) { const b = -i / HN * TAU; r.push(vec(cx + Math.cos(b) * h[4], h[2], cz + Math.sin(b) * h[5])); } R.push(r); } return R; };
  const LJ = 9, LN = 6, locks = [-1, 1].map(() => put(loft(blank(LJ, LN)), M.hair, true));
  const LS = [[0, 0.104, 1.04, 0.07, 0.013], [0.3, 0.124, 0.93, 0.09, 0.012], [0.65, 0.13, 0.8, 0.106, 0.009], [1, 0.12, 0.68, 0.12, 0.003]];
  const lockRings = (s, T, wv) => { const R = []; for (let j = 0; j < LJ; j++) { const q = j / (LJ - 1), h = tab(LS, q), free = q * q, cx = s * h[1] - free * (0.05 * wv - 0.012 * Math.sin(1.9 * T + s)), r = []; for (let i = 0; i < LN; i++) { const b = -i / LN * TAU; r.push(vec(cx + Math.cos(b) * h[4], h[2], h[3] + Math.sin(b) * h[4] * 0.8 + 0.008 * free * Math.sin(2.3 * T + s * 2))); } R.push(r); } return R; };
  const RJ = 26, tails = [0, 1].map(() => put(loft(blank(RJ, 2), false), M.ribbon));
  const tailRings = (k, T, wv) => { const R = [], L = 0.78 + k * 0.14; for (let j = 0; j < RJ; j++) { const s = j / (RJ - 1), x = (k ? 0.02 : -0.02) - s * L * (0.5 + 0.3 * wv) + 0.03 * s * Math.sin(7 * s - 2.6 * T + k), y = 1.217 - 0.36 * Math.pow(s, 1.6) * (1.35 - 0.5 * wv) + 0.055 * s * Math.sin(6 * s - 3.1 * T + k * 1.7), z = -0.075 - 0.16 * s + 0.05 * s * Math.sin(5 * s - 2.2 * T + k * 2.3), ph = 0.3 + 0.9 * Math.sin(4 * s - 1.7 * T + k), w = 0.017 * (1 - 0.35 * s); R.push([vec(x, y - Math.cos(ph) * w, z - Math.sin(ph) * w), vec(x, y + Math.cos(ph) * w, z + Math.sin(ph) * w)]); } return R; };
  /* phiêu đới: dải lụa dài vắt sau vai, vòng qua sau đầu, hai đuôi bay */
  const FJ = 64, scarf = put(loft(blank(FJ, 2), false), M.scarf);
  const FC = new THREE.CatmullRomCurve3([vec(-1.3, 0.5, -0.12), vec(-0.92, 0.3, -0.2), vec(-0.56, 0.7, -0.3), vec(-0.44, 1.3, -0.4), vec(0, 1.72, -0.44), vec(0.44, 1.3, -0.4), vec(0.56, 0.7, -0.3), vec(0.86, 0.36, -0.2), vec(1.06, 0.7, -0.1)]), FB = Array.from({length: FJ}, (_, j) => FC.getPoint(j / (FJ - 1)));
  const scarfRings = (T, wv) => { const R = []; for (let j = 0; j < FJ; j++) { const u = j / (FJ - 1), b = FB[j], free = Math.pow(Math.abs(u - 0.5) * 2, 2.2), x = b.x - free * (0.2 * wv) * (u < 0.5 ? 1.4 : -0.5) + 0.07 * free * Math.sin(9 * u - 2.1 * T), y = b.y + 0.09 * free * Math.sin(11 * u - 2.7 * T + 1) + 0.02 * Math.sin(1.1 * T + u * 5), z = b.z + 0.08 * free * Math.sin(8 * u - 1.9 * T + 2), ph = 1.2 * Math.sin(6 * u - 1.3 * T) + (u - 0.5) * 2, w = 0.04 * (0.55 + 0.45 * Math.sin(Math.PI * u)) + 0.012; R.push([vec(x - Math.cos(ph) * w * 0.25, y - Math.cos(ph) * w, z - Math.sin(ph) * w), vec(x + Math.cos(ph) * w * 0.25, y + Math.cos(ph) * w, z + Math.sin(ph) * w)]); } return R; };

  /* ----- chỗ ngồi: bồ đoàn, về sau là đài sen ----- */
  const cushion = put(new THREE.CylinderGeometry(0.63, 0.67, 0.055, 22).translate(0, 0.0275, 0.03), M.mat, true, root);
  const lotus = new THREE.Group(), LM = [tn({color: '#ffe6ea', emissive: '#ffe6ea', emissiveIntensity: 0.25, side: THREE.DoubleSide, vertexColors: true}), tn({color: '#e58aa0', emissive: '#e58aa0', emissiveIntensity: 0.25, side: THREE.DoubleSide, vertexColors: true})]; root.add(lotus);
  const petal = new THREE.SphereGeometry(0.5, 8, 6); { const p = petal.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y > 0 ? 1 - Math.pow(y / 0.5, 1.6) * 0.92 : 1; p.setXYZ(i, p.getX(i) * k * 0.62, y > 0 ? y * 1.35 : y * 0.5, p.getZ(i) * k * 0.2); } petal.translate(0, 0.22, 0); petal.computeVertexNormals(); const q = petal.attributes.position, col = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { const k = 1 - 0.3 * smooth(0.25, 0.85, q.getY(i) / 0.9); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; } petal.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  for (const [n, r, tilt, s, mi, y] of [[12, 0.64, 1.16, 0.6, 1, -0.02], [10, 0.56, 0.86, 0.46, 0, -0.01]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + (mi ? 0 : 0.3), p = put(petal, LM[mi], true, lotus); p.scale.setScalar(s); p.position.set(Math.cos(a) * r, y, Math.sin(a) * r * 0.86 + 0.03); p.rotation.order = 'YXZ'; p.rotation.y = -a + Math.PI / 2; p.rotation.x = tilt; }

  /* ----- vầng sáng, kim đan, tinh thần, quang luân ----- */
  const glowT = glowTex(128, [[0, 1], [0.25, 0.55], [0.6, 0.14], [1, 0]]), dotT = glowTex(64, [[0, 1], [0.35, 0.7], [1, 0]]);
  const spr = (tex, color, s, pos, par) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false})); m.scale.set(s, s, 1); if (pos) m.position.set(...pos); (par || root).add(m); return m; };
  const aura = spr(glowT, '#8fe0c0', 3.4, [0, 0.8, -0.6]), core = spr(dotT, '#ffd46b', 0.3, [0, 0.42, 0.2]); core.material.depthTest = false; core.renderOrder = 5;
  const orbs = [0, 1, 2].map(() => spr(dotT, '#fff', 0.15, null));
  const halo = new THREE.Group(), HM = new THREE.MeshBasicMaterial({color: '#ffe9a8', fog: false}); halo.position.set(0, 1.085, -0.3); root.add(halo);
  halo.add(new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.009, 6, 64), HM)); halo.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.004, 5, 64), HM));
  const rays = new THREE.Group(); halo.add(rays); for (let i = 0; i < 12; i++) { const g = new THREE.ConeGeometry(0.012, 0.12, 4); g.translate(0, 0.5, 0); const r = new THREE.Mesh(g, HM); r.rotation.z = i / 12 * TAU; rays.add(r); }
  const starT = drawTex(64, 64, (c) => { c.translate(32, 32); const g = c.createRadialGradient(0, 0, 0, 0, 0, 14); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-16, -16, 32, 32); c.fillStyle = '#fff'; for (let k = 0; k < 2; k++) { c.rotate(Math.PI / 2 * k); c.beginPath(); c.moveTo(0, -30); c.quadraticCurveTo(2.2, -2.2, 30, 0); c.quadraticCurveTo(2.2, 2.2, 0, 30); c.quadraticCurveTo(-2.2, 2.2, -30, 0); c.quadraticCurveTo(-2.2, -2.2, 0, -30); c.fill(); } });
  const twinkles = [[-0.62, 1.06, 0.2], [0.7, 0.86, 0.25], [-0.36, 0.42, 0.5], [0.5, 1.32, 0.1], [-0.86, 0.66, 0.1], [0.3, 0.3, 0.52], [0.92, 0.5, 0.15], [-0.2, 1.46, 0.05]].map((q, i) => { const m = spr(starT, '#fff', 0.14, q); m.userData = {p: i * 2.4, v: 0.9 + (i % 3) * 0.35, s: 0.1 + (i % 4) * 0.025}; m.visible = false; return m; });
  /* ----- pháp tướng và nguyên anh: chụp bóng của chính nhân vật rồi phóng to, thu nhỏ ----- */
  const RT = new THREE.WebGLRenderTarget(576, 512), oc = new THREE.OrthographicCamera(-0.9, 0.9, 1.5, -0.1, 0.1, 20); oc.position.set(0, 0, 6);
  const ghost = (col) => new THREE.ShaderMaterial({uniforms: {uT: {value: RT.texture}, uC: {value: C(col)}, uA: {value: 0.2}}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D uT; uniform vec3 uC; uniform float uA; varying vec2 vUv; void main(){ vec2 e = vec2(1.6 / 576.0, 1.6 / 512.0); float a = (texture2D(uT, vUv).a * 2.0 + texture2D(uT, vUv + vec2(e.x, 0.0)).a + texture2D(uT, vUv - vec2(e.x, 0.0)).a + texture2D(uT, vUv + vec2(0.0, e.y)).a + texture2D(uT, vUv - vec2(0.0, e.y)).a) / 6.0; gl_FragColor = vec4(uC * (0.35 + 0.8 * vUv.y), a * uA * smoothstep(0.0, 0.3, vUv.y));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const phantomM = ghost('#8fe0c0'), phantom = new THREE.Mesh(new THREE.PlaneGeometry(1.8 * 3.2, 1.6 * 3.2), phantomM); phantom.position.set(0, 1.62, -2.7); root.add(phantom);
  const infantM = ghost('#fff2c0'), infant = new THREE.Mesh(new THREE.PlaneGeometry(1.8 * 0.2, 1.6 * 0.2), infantM); root.add(infant); const iGlow = spr(glowT, '#fff', 0.46, null);
  H.snapshot = (renderer) => { const tmp = new THREE.Scene(); tmp.add(fig); const y = fig.position.y; fig.position.y = 0; const ca = renderer.getClearAlpha(); renderer.setRenderTarget(RT); renderer.setClearAlpha(0); renderer.clear(); renderer.render(tmp, oc); renderer.setRenderTarget(null); renderer.setClearAlpha(ca); fig.position.y = y; root.add(fig); H.dirty = false; };

  /* ----- những thứ của các hệ thống về sau: vòng pháp tắc, đệ tử ngồi hầu, bóng đối thủ lúc tỷ thí, ngọn đèn của cốt truyện ----- */
  const lawM = new THREE.MeshBasicMaterial({color: '#fff', transparent: true, opacity: 0.55, fog: false}), laws = [0, 1, 2].map(i => { const g = new THREE.Group(), r = 1.18 + i * 0.16; g.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 5, 72), lawM)); for (let k = 0; k < 8; k++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.07, 0.012), lawM); t.position.set(Math.cos(k / 8 * TAU) * r, Math.sin(k / 8 * TAU) * r, 0); t.rotation.z = k / 8 * TAU + Math.PI / 2; g.add(t); } g.position.set(0, 0.78, 0); g.visible = false; root.add(g); return g; });
  const shade = (col, add) => { const m = ghost(col); if (!add) { m.blending = THREE.NormalBlending; m.fragmentShader = m.fragmentShader.replace('uC * (0.35 + 0.8 * vUv.y)', 'uC'); } return m; };
  const disM = shade('#16222c'), dis = [[-1.95, -0.4, 0.95], [2.15, -0.52, 0.85], [-2.75, -0.55, 0.35]].map(p => { const g = new THREE.Group(), rk = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), new THREE.MeshLambertMaterial({color: '#22343c', flatShading: true})), f = new THREE.Mesh(new THREE.PlaneGeometry(1.8 * 0.36, 1.6 * 0.36), disM); rk.scale.y = 0.5; f.position.set(0, 0.42, 0.05); g.add(rk, f); g.position.set(p[0], p[1], p[2]); g.visible = false; root.add(g); return g; });
  const rivalM = shade('#ffb0a0', true), rival = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.6), rivalM); rival.scale.x = -1; rival.visible = false; root.add(rival); rivalM.side = THREE.DoubleSide;
  const lamp = new THREE.Group(); lamp.position.set(0.98, 0.02, 0.5); lamp.visible = false; root.add(lamp);
  put(new THREE.CylinderGeometry(0.035, 0.05, 0.05, 8).translate(0, 0.025, 0), M.gold, true, lamp); put(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 5).translate(0, 0.11, 0), M.gold, false, lamp); put(new THREE.SphereGeometry(0.032, 8, 6).translate(0, 0.19, 0), new THREE.MeshBasicMaterial({color: '#ffe9b0', fog: false}), false, lamp);
  const lampG = spr(glowT, '#ffc46a', 0.6, [0, 0.19, 0], lamp);
  H.setEnv = e => { laws.forEach((g, i) => { g.visible = i < (e.law | 0); }); dis.forEach((g, i) => { g.visible = i < (e.dis | 0); }); lamp.visible = !!e.lamp; };
  /* ----- phi kiếm (Kiếm tu) ----- */
  const swords = new THREE.Group(), bladeM = tn({color: '#e9f1f8', emissive: '#8fe0c0', emissiveIntensity: 0.45}), list = []; swords.position.set(0, 0.72, -0.5); root.add(swords);
  const bladeG = new THREE.CylinderGeometry(0.0, 0.04, 0.66, 4); bladeG.scale(1, 1, 0.26); bladeG.translate(0, 0.42, 0);
  for (let i = 0; i < 9; i++) { const s = new THREE.Group(); put(bladeG, bladeM, true, s); put(new THREE.BoxGeometry(0.14, 0.026, 0.04).translate(0, 0.085, 0), M.gold, true, s); put(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 6), M.hair, false, s); s.userData.tip = spr(dotT, '#fff', 0.13, [0, 0.74, 0], s); swords.add(s); list.push(s); }
  /* ----- đan lô và linh đan (Đan tu) ----- */
  const dan = new THREE.Group(), potM = tn({color: '#8d6b3c', emissive: '#ff8a3a', emissiveIntensity: 0.2, side: THREE.DoubleSide}); root.add(dan);
  const pot = new THREE.Group(); pot.position.set(-1.12, 0.5, 0.1); dan.add(pot);
  put(new THREE.LatheGeometry([[0.02, 0], [0.16, 0.02], [0.24, 0.12], [0.25, 0.26], [0.2, 0.36], [0.235, 0.4], [0.235, 0.44], [0.17, 0.44]].map(p => new THREE.Vector2(p[0], p[1])), 18), potM, false, pot);
  for (let i = 0; i < 3; i++) put(new THREE.CylinderGeometry(0.03, 0.02, 0.14, 6).translate(Math.cos(i / 3 * TAU + 0.5) * 0.16, -0.06, Math.sin(i / 3 * TAU + 0.5) * 0.16), potM, false, pot);
  const fire = spr(glowT, '#ff9a4a', 0.55, [0, -0.1, 0], pot), steam = [0, 1, 2].map(() => spr(dotT, '#ffe2b0', 0.12, null, pot));
  const pills = [0, 1, 2, 3, 4].map(i => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), new THREE.MeshBasicMaterial({color: ['#ffd98a', '#a6efb9', '#ffb3a0', '#bfe2ff', '#e6d2ff'][i], fog: false})); dan.add(p); return p; });
  /* ----- hỏa quang (Thể tu) ----- */
  const flames = new THREE.Group(), fl = []; root.add(flames);
  const flameT = drawTex(96, 144, (c) => { const tongue = (k) => { c.beginPath(); c.moveTo(48, 72 - 68 * k); c.bezierCurveTo(48 + 10 * k, 72 - 30 * k, 48 + 42 * k, 72 + 16 * k, 48 + 30 * k, 72 + 50 * k); c.bezierCurveTo(48 + 16 * k, 72 + 70 * k, 48 - 16 * k, 72 + 70 * k, 48 - 30 * k, 72 + 50 * k); c.bezierCurveTo(48 - 42 * k, 72 + 16 * k, 48 - 22 * k, 72 - 6 * k, 48 - 12 * k, 72 - 30 * k); c.bezierCurveTo(48 - 6 * k, 72 - 48 * k, 48 - 4 * k, 72 - 58 * k, 48, 72 - 68 * k); c.closePath(); };
    c.lineJoin = 'round'; tongue(1); c.fillStyle = '#d8401f'; c.fill(); c.strokeStyle = 'rgba(70,14,8,.85)'; c.lineWidth = 3; c.stroke();
    c.save(); c.translate(0, 18); tongue(0.72); c.fillStyle = '#ff8a2a'; c.fill(); c.restore(); c.save(); c.translate(0, 34); tongue(0.44); c.fillStyle = '#ffd87a'; c.fill(); c.restore(); });
  for (let i = 0; i < 9; i++) { const f = new THREE.Sprite(new THREE.SpriteMaterial({map: flameT, transparent: true, depthWrite: false, fog: false})); f.center.set(0.5, 0.12); f.userData = {th: (i - 4) * 0.37, p: i * 1.9}; flames.add(f); fl.push(f); }
  /* ----- trận đồ và phù lục (Trận tu) ----- */
  const tran = new THREE.Group(); root.add(tran);
  const arrT = drawTex(256, 256, (c, w) => { c.translate(w / 2, w / 2); c.strokeStyle = '#fff'; c.lineWidth = 3; for (const r of [120, 104, 62]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = (i + 3) / 8 * TAU; c.moveTo(Math.cos(a) * 104, Math.sin(a) * 104); c.lineTo(Math.cos(b) * 104, Math.sin(b) * 104); } c.stroke(); c.lineWidth = 5; for (let i = 0; i < 8; i++) { c.save(); c.rotate(i / 8 * TAU); for (let k = 0; k < 3; k++) { c.beginPath(); if ((i >> k) & 1) { c.moveTo(-12, -92 + k * 8); c.lineTo(12, -92 + k * 8); } else { c.moveTo(-12, -92 + k * 8); c.lineTo(-3, -92 + k * 8); c.moveTo(3, -92 + k * 8); c.lineTo(12, -92 + k * 8); } c.stroke(); } c.restore(); } });
  const arrM = new THREE.MeshBasicMaterial({map: arrT, color: '#8fe0c0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide});
  const arr = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 3.3), arrM); arr.rotation.x = -Math.PI / 2; arr.position.y = 0.035; tran.add(arr);
  const talT = drawTex(48, 112, (c, w, h) => { c.fillStyle = '#e9d48a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b5321f'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(24, 12); c.lineTo(24, 100); c.moveTo(10, 30); c.lineTo(38, 30); c.moveTo(12, 52); c.quadraticCurveTo(24, 40, 36, 56); c.moveTo(10, 78); c.lineTo(38, 70); c.stroke(); });
  const tals = []; for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.3), new THREE.MeshBasicMaterial({map: talT, side: THREE.DoubleSide, fog: false})); tran.add(t); tals.push(t); }

  /* ----- vẽ mặt và thân áo lên vải ----- */
  function paintFace(r) {
    const c = faceT.c, P2 = (nx, ny) => { const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); return [Math.atan2(nz, -nx) / TAU * 512, Math.acos(ny) / Math.PI * 512]; }, hl = nx => 0.41 - 0.5 * Math.pow(Math.abs(nx) / 0.82, 2.5) + 0.05 * Math.exp(-Math.pow(nx / 0.12, 2));
    const win = () => { c.beginPath(); for (let k = -43; k <= 43; k++) { const q = P2(k / 50, hl(k / 50)); k === -43 ? c.moveTo(q[0], q[1]) : c.lineTo(q[0], q[1]); } for (let ny = hl(0.86); ny > -0.5; ny -= 0.05) { const q = P2(0.86, ny); c.lineTo(q[0], q[1]); } const yb = P2(0.86, -0.5)[1]; c.lineTo(256, yb); c.lineTo(256, 512); c.lineTo(0, 512); c.lineTo(0, yb); for (let ny = -0.5; ny < hl(0.86); ny += 0.05) { const q = P2(-0.86, ny); c.lineTo(q[0], q[1]); } c.closePath(); };
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#171d27'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#f6e2cd'; win(); c.fill();
    c.save(); win(); c.clip(); c.strokeStyle = 'rgba(150,96,84,.22)'; c.lineWidth = 22; c.beginPath(); for (let k = -43; k <= 43; k++) { const q = P2(k / 50, hl(k / 50)); k === -43 ? c.moveTo(q[0], q[1]) : c.lineTo(q[0], q[1]); } c.stroke(); c.restore();
    for (const s of [-1, 1]) { const g = c.createRadialGradient(128 + s * 42, 304, 2, 128 + s * 42, 304, 26); g.addColorStop(0, 'rgba(238,150,138,.34)'); g.addColorStop(1, 'rgba(238,150,138,0)'); c.fillStyle = g; c.fillRect(128 + s * 42 - 30, 274, 60, 60); }
    c.lineCap = 'round'; c.strokeStyle = '#2a2220'; c.lineWidth = 3.4;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(128 + s * 18, 246); c.quadraticCurveTo(128 + s * 33, 234, 128 + s * 52, 243); c.stroke(); }
    for (const s of [-1, 1]) { c.lineWidth = 3.8; c.beginPath(); c.moveTo(128 + s * 20, 270); c.quadraticCurveTo(128 + s * 33, 281, 128 + s * 47, 269); c.stroke(); c.lineWidth = 2.6; c.beginPath(); c.moveTo(128 + s * 47, 269); c.lineTo(128 + s * 53, 263); c.stroke(); }
    c.strokeStyle = 'rgba(150,98,80,.55)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(126, 296); c.quadraticCurveTo(123, 308, 129, 311); c.stroke();
    c.fillStyle = '#c8665b'; c.beginPath(); c.moveTo(118, 340); c.quadraticCurveTo(123, 334, 128, 337); c.quadraticCurveTo(133, 334, 138, 340); c.quadraticCurveTo(128, 349, 118, 340); c.fill();
    if (r >= 2) { c.fillStyle = '#d2412b'; c.beginPath(); c.moveTo(128, 196); c.quadraticCurveTo(136, 210, 128, 222); c.quadraticCurveTo(120, 210, 128, 196); c.fill(); }
    faceT.t.needsUpdate = true;
  }
  function paintTorso(L) {
    const c = torsoT.c, X = sx => 128 - sx * 128, robe = L.robe[0], coat = L.coat ? L.coat[0] : null, trim = L.trim, Y = j => (1 - j / 8) * 512;
    c.setTransform(1, 0, 0, 1, 0, 0); const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, robe); g.addColorStop(1, '#' + mixC(robe, L.robe[1], 0.5).getHexString()); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    if (coat) { c.fillStyle = coat; c.fillRect(256, 0, 256, 512); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(s * 0.38), 0); c.quadraticCurveTo(X(s * 0.5), Y(4), X(s * 0.3), 512); c.lineTo(X(s * 1.05), 512); c.lineTo(X(s * 1.05), 0); c.closePath(); c.fill(); }
      c.strokeStyle = trim; c.lineWidth = 7; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(s * 0.38), 0); c.quadraticCurveTo(X(s * 0.5), Y(4), X(s * 0.3), 512); c.stroke(); } }
    /* cổ áo chéo: vạt trái đè vạt phải, lộ lớp áo trong màu sáng và một khoảng cổ */
    c.fillStyle = '#f6e2cd'; c.beginPath(); c.moveTo(X(0.15), 0); c.lineTo(X(-0.15), 0); c.lineTo(X(-0.02), Y(5.5)); c.closePath(); c.fill();
    c.strokeStyle = '#f4f1e6'; c.lineWidth = 12; c.lineCap = 'butt'; c.beginPath(); c.moveTo(X(-0.2), -4); c.lineTo(X(0.0), Y(4.5)); c.stroke(); c.beginPath(); c.moveTo(X(0.2), -4); c.lineTo(X(-0.06), Y(4.0)); c.stroke();
    c.strokeStyle = trim; c.lineWidth = 11; c.beginPath(); c.moveTo(X(-0.31), -4); c.lineTo(X(0.03), Y(3.8)); c.stroke(); c.beginPath(); c.moveTo(X(0.31), -4); c.quadraticCurveTo(X(0.0), Y(4.3), X(-0.4), 516); c.stroke();
    c.strokeStyle = 'rgba(8,14,18,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(0.31) + 6, -4); c.quadraticCurveTo(X(0.0) + 6, Y(4.3), X(-0.4) + 6, 516); c.stroke();
    c.strokeStyle = 'rgba(8,14,18,.16)'; c.lineWidth = 3; for (const [a, b, d] of [[0.55, 4.6, 0.42], [-0.55, 4.6, -0.4], [0.3, 2.6, 0.22], [-0.42, 2.9, -0.3]]) { c.beginPath(); c.moveTo(X(a), Y(b)); c.quadraticCurveTo(X((a + d) / 2 + 0.06), Y(b / 2 + 0.6), X(d), Y(0.9)); c.stroke(); }
    torsoT.t.needsUpdate = true;
  }

  let L = null, realm = 0, path = null, nSw = 0, wv = 0.8, day = 1; const auraC = C('#8fe0c0'), white = C('#ffffff');
  H.root = root; H.fig = fig; H.dirty = true;
  H.setLook = (look, r) => {
    L = look; realm = r; day = look.disc.t === 'sun' ? 0.4 : 1; const r0 = C(look.robe[0]), r1 = C(look.robe[1]), ct = look.coat ? C(look.coat[0]) : mixC(look.robe[0], look.robe[1], 0.18), ct1 = look.coat ? C(look.coat[1]) : mixC(look.robe[0], look.robe[1], 0.7), tr = C(look.trim), rb = C(look.ribbon);
    tint(drape.geometry, (j, i, u, v) => { if (j < 2 && r >= 1) return tr; const f = foldAt(u * TAU) * 0.5 + 0.5, P = tab(PT, v)[1]; return r0.clone().lerp(r1, 0.2 + 0.8 * P).multiplyScalar(0.72 + 0.34 * f * P + 0.2 * (1 - P)); });
    sleeves.forEach(s => tint(s.geometry, (j, i, u, v) => { if (j >= SJ - 2) return tr; const low = Math.sin(u * TAU) < 0 ? 1 : 0; return ct.clone().lerp(ct1, 0.5 * v * low + 0.15 * v).multiplyScalar(0.92 + 0.08 * Math.sin(3 * u * TAU + 6 * v)); }));
    tint(scarf.geometry, (j, i, u, v) => rb.clone().lerp(white, 0.25 + 0.5 * Math.abs(v - 0.5) * 2));
    M.lining.color.copy(ct1).multiplyScalar(0.45); { const sk = mixC('#ffffff', look.disc.glow, 0.14).multiplyScalar(look.stars > 0 ? 0.93 : 1); M.skin.color.set('#f6e2cd').multiply(sk); M.face.color.copy(sk); }
    M.sash.color.set(look.sash); M.trim.color.set(look.trim); M.ribbon.color.set(look.ribbon); M.ribbon.emissive.set(look.ribbon); M.gold.color.set(r ? '#d9b45a' : '#aebbb4'); M.gold.emissive.copy(M.gold.color);
    paintFace(r); paintTorso(look);
    lotus.visible = r >= 3; cushion.visible = r < 3; LM[0].color.set(r >= 7 ? '#fff6d6' : '#ffe6ea'); LM[1].color.set(r >= 7 ? '#e8c06a' : '#e58aa0'); LM.forEach(m => m.emissive.copy(m.color));
    twinkles.forEach((m, i) => { m.visible = i < Math.min(8, r + 1) && r >= 1; }); core.visible = r === 2; infant.visible = iGlow.visible = r >= 3; phantom.visible = r >= 4; orbs.forEach(o => { o.visible = r >= 5; }); scarf.visible = r >= 6; halo.visible = r >= 7; rays.visible = r >= 9;
    nSw = look.swords; H.setPath(path); H.dirty = true;
  };
  H.setPath = p => { path = p || null; swords.visible = path === 'kiem' && nSw > 0; list.forEach((s, i) => { s.visible = i < nSw; }); dan.visible = path === 'dan'; flames.visible = path === 'the'; tran.visible = path === 'tran'; };
  H.update = (dt, T, st) => {
    auraC.copy(st.aura); const b = st.breath, bo = st.boost; wv = 0.75 + 0.3 * Math.sin(T * 0.37) + st.gust * 1.3 + st.storm * 0.8;
    RIM.value.set(auraC.r, auraC.g, auraC.b, 0.42 + 0.25 * b + 0.6 * bo);
    aura.material.color.copy(auraC); aura.material.opacity = (0.1 + 0.1 * b + 0.22 * bo) * day; aura.scale.setScalar(2.5 + 0.6 * b + 0.7 * bo);
    torso.scale.set(1 + 0.01 * b, 1 + 0.012 * b, 1 + 0.03 * b); head.position.y = HY + 0.011 * b;
    setRings(hairB.geometry, hairRings(T, wv)); locks.forEach((l, i) => setRings(l.geometry, lockRings(i ? 1 : -1, T, wv))); tails.forEach((t, k) => setRings(t.geometry, tailRings(k, T, wv))); if (scarf.visible) setRings(scarf.geometry, scarfRings(T, wv));
    for (const m of twinkles) { if (!m.visible) continue; const d = m.userData, k = Math.pow(Math.max(0, Math.sin(T * d.v + d.p)), 3); m.material.opacity = k * (0.55 + 0.45 * day); m.material.color.copy(white).lerp(auraC, 0.35); m.scale.setScalar(d.s * (0.6 + 0.6 * k) * (1 + 0.5 * bo)); m.material.rotation = T * 0.2 + d.p; }
    if (core.visible) core.scale.setScalar(0.26 + 0.09 * b + 0.2 * bo);
    if (infant.visible) { infant.position.set(0, 1.62 + Math.sin(T * 1.3) * 0.03, 0.02); infant.quaternion.copy(st.camQ); infantM.uniforms.uC.value.copy(white).lerp(auraC, 0.25).multiplyScalar(1.4); infantM.uniforms.uA.value = 0.95; iGlow.position.copy(infant.position); iGlow.material.color.copy(auraC); iGlow.material.opacity = (0.5 + 0.2 * b) * day; iGlow.scale.setScalar(0.4 + 0.1 * b); }
    if (phantom.visible) { phantom.position.y = 1.62 + 0.05 * Math.sin(T * 0.5); phantomM.uniforms.uC.value.copy(auraC); phantomM.uniforms.uA.value = (0.2 + 0.08 * b + 0.25 * st.gust) * (0.45 + 0.55 * day); }
    if (halo.visible) { HM.color.set('#ffe9a8').lerp(auraC, 0.25).multiplyScalar(0.8 + 0.4 * day + 0.5 * bo); rays.rotation.z = -T * 0.15; }
    if (realm >= 5) orbs.forEach((o, i) => { const a = T * (0.7 + i * 0.13) + i * 2.1, r = 0.98 + i * 0.1; o.position.set(Math.cos(a) * r, 0.56 + Math.sin(a + i) * 0.24, Math.sin(a) * r * 0.8);   /* bay ngang tầm ngực trở xuống, không che mặt */ o.material.color.copy(white).lerp(auraC, 0.4); });
    if (swords.visible) { const sp = Math.min(0.44, 2.5 / Math.max(1, nSw)), R = 0.66 + 0.06 * b + 0.22 * bo; bladeM.emissive.copy(auraC); bladeM.emissiveIntensity = 0.4 + 0.5 * bo + 0.2 * b;
      for (let i = 0; i < nSw; i++) { const th = (i - (nSw - 1) / 2) * sp, s = list[i], bob = Math.sin(T * 1.3 + i * 1.7) * 0.03; s.position.set(Math.sin(th) * (R + bob), Math.cos(th) * (R + bob), Math.abs(th) * -0.1); s.rotation.z = -th; s.rotation.y = Math.sin(T * 0.8 + i) * 0.5; s.userData.tip.material.color.copy(auraC); s.userData.tip.material.opacity = 0.35 + 0.5 * bo + 0.25 * b; } }
    if (dan.visible) { pot.position.y = 0.5 + Math.sin(T * 1.1) * 0.04; fire.scale.setScalar(0.5 + 0.12 * Math.sin(T * 13) + 0.3 * bo); steam.forEach((s, i) => { const k = (T * 0.45 + i / 3) % 1; s.position.set(Math.sin(k * 6 + i) * 0.06, 0.46 + k * 0.5, 0); s.material.opacity = (1 - k) * 0.7; s.scale.setScalar(0.1 + k * 0.14); });
      pills.forEach((p, i) => { const a = T * 0.9 + i / 5 * TAU; p.position.set(Math.cos(a) * 0.9, 0.7 + Math.sin(a * 2 + i) * 0.1, Math.sin(a) * 0.66); }); }
    if (flames.visible) for (const f of fl) { const d = f.userData, k = 1 + 0.22 * Math.sin(T * 7 + d.p) + 0.1 * Math.sin(T * 13 + d.p * 2) + 0.5 * bo, R = 0.56 + 0.05 * b; f.position.set(Math.sin(d.th) * R, 0.62 + Math.cos(d.th) * R, -0.32 - Math.abs(d.th) * 0.05); f.material.rotation = -d.th + 0.08 * Math.sin(T * 5 + d.p); f.scale.set(0.3 * (0.9 + 0.1 * k), 0.46 * k, 1); f.material.opacity = 0.92; f.material.color.copy(white).lerp(auraC, 0.18); }
    if (tran.visible) { arr.rotation.z = T * 0.12; arrM.color.copy(auraC); arrM.opacity = 0.55 + 0.3 * b + 0.3 * bo; tals.forEach((t, i) => { const th = (i - 3) * 0.3, R = 1.0 + 0.08 * b; t.position.set(Math.sin(th) * R, 0.76 + Math.cos(th) * R + Math.sin(T * 1.2 + i) * 0.03, -0.55 - Math.abs(th) * 0.1); t.rotation.z = -th; }); }
    lotus.rotation.y = T * 0.04;
    laws.forEach((g, i) => { if (!g.visible) return; g.rotation.set(1.25 + 0.25 * Math.sin(T * 0.3 + i * 2), T * (0.25 + i * 0.07) * (i % 2 ? -1 : 1), i * 1.1); }); lawM.color.copy(white).lerp(auraC, 0.55); lawM.opacity = 0.4 + 0.25 * b + 0.3 * bo;
    dis.forEach(g => { if (g.visible) g.children[1].quaternion.copy(st.camQ); }); disM.uniforms.uA.value = 0.92; disM.uniforms.uC.value.set('#16222c').lerp(auraC, 0.12);
    const dk = st.duel || 0; rival.visible = dk > 0.01; if (rival.visible) { rival.position.set(st.foeX + 0.5, 0.72 + 0.04 * Math.sin(T * 1.4), 0.25); rival.quaternion.copy(st.camQ); rivalM.uniforms.uA.value = 0.75 * dk; }
    if (lamp.visible) { lampG.scale.setScalar(0.5 + 0.08 * Math.sin(T * 9) + 0.05 * Math.sin(T * 23)); lampG.material.opacity = 0.7; }
  };
  return H;
}
