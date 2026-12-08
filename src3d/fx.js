/* Hiệu ứng: linh khí tụ về, hạt bay theo cảnh giới, tia lửa, sét, cột sáng, hộ thể, mây kiếp, yêu thú và kiếm khí, hạc */
import * as THREE from 'three';
import { TAU, clamp, lerp, rf, C, mixC, glowTex, drawTex } from './util.js';
import { CRE, HORN, ZCOL } from './look.js';

const SH_V = `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const SH_F = `uniform vec3 uC; uniform float uA; varying vec3 vN; varying vec3 vV;
void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); gl_FragColor = vec4(uC * (0.35 + 1.4 * f), (0.1 + f) * uA);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function makeFx(scene, quality) {
  const F = {}, dotT = glowTex(64, [[0, 1], [0.3, 0.75], [1, 0]]);
  const pts = (n, size, add, tex) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({map: tex || dotT, size, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending})); p.frustumCulled = false; scene.add(p); return p; };
  const center = new THREE.Vector3(0, 0.78, 0), tc = new THREE.Color();

  /* ----- linh khí tụ về người ----- */
  const NM = quality.low ? 36 : 84, motes = pts(NM, 0.085, true), md = [];
  const spawn = (m, far) => { m.a = Math.random() * TAU; m.r = (far ? rf(0.6, 1) : rf(0.15, 1)) * 3.3; m.v = rf(0.5, 1.1); m.h = rf(-0.5, 0.9); m.t = rf(0.15, 0.5); };
  for (let i = 0; i < NM; i++) { const m = {}; spawn(m, false); md.push(m); }
  /* ----- hạt bay theo cảnh giới: đom đóm, lá, sao, gió kiếp ----- */
  const NA = 26, amb = pts(NA, 0.12, true), ambN = pts(NA, 0.13, false), ad = []; let A = {t: 'dot', col: '#d9f08a', n: 9}, ambC = C('#d9f08a');
  for (let i = 0; i < NA; i++) ad.push({x: rf(-6, 6), y: rf(-0.6, 4), z: rf(-4, 2.2), v: rf(0.5, 1.2), p: rf(0, TAU), a: rf(0, TAU)});
  /* ----- tia lửa ----- */
  const NS = 180, sparks = pts(NS, 0.07, true), sd = []; let sn = 0; for (let i = 0; i < NS; i++) sd.push({t: 9, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, c: 0});
  F.burst = (p, n, big, cool) => { for (let i = 0; i < n; i++) { const s = sd[sn++ % NS], a = Math.random() * TAU, e = rf(-0.6, 1), v = rf(0.7, big ? 3.6 : 2.0), q = Math.sqrt(1 - e * e * 0.6); s.x = p.x; s.y = p.y; s.z = p.z; s.vx = Math.cos(a) * q * v; s.vy = e * v * 0.9; s.vz = Math.sin(a) * q * v * 0.6; s.t = 0; s.c = cool ? 1 : 0; } };
  /* ----- sét ----- */
  const MAXV = 16 * 6, bolts = [];
  const mkStrip = (col, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXV * 3), 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide})); m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  for (let i = 0; i < 4; i++) bolts.push({core: mkStrip('#ffffff', 1), glow: mkStrip('#8fa8ff', 0.5), t: 9});
  const fillStrip = (mesh, segs, w) => { const a = mesh.geometry.attributes.position.array; let k = 0;
    for (const [p, q] of segs) { if (k >= MAXV * 3) break; let dx = q.x - p.x, dy = q.y - p.y; const l = Math.hypot(dx, dy) || 1, px = -dy / l * w, py = dx / l * w;
      a.set([p.x - px, p.y - py, p.z, p.x + px, p.y + py, p.z, q.x + px, q.y + py, q.z, p.x - px, p.y - py, p.z, q.x + px, q.y + py, q.z, q.x - px, q.y - py, q.z], k); k += 18; }
    mesh.geometry.setDrawRange(0, k / 3); mesh.geometry.attributes.position.needsUpdate = true; };
  let bi = 0;
  F.bolt = (from, to, thin) => {
    const b = bolts[bi++ % bolts.length], n = thin ? 5 : 9, P = [from.clone()], segs = [];
    for (let i = 1; i <= n; i++) { const t = i / n, v = from.clone().lerp(to, t); if (i < n) { v.x += rf(-1, 1) * (thin ? 1.2 : 0.3) * (1 - t * 0.4); v.z += rf(-1, 1) * 0.1; } P.push(v); }
    for (let i = 0; i < n; i++) segs.push([P[i], P[i + 1]]);
    if (!thin) for (const k of [2 + (Math.random() * 2 | 0), 5 + (Math.random() * 2 | 0)]) { const dir = Math.random() < 0.5 ? -1 : 1; let p = P[k]; for (let i = 1; i <= 3; i++) { const q = new THREE.Vector3(p.x + dir * rf(0.12, 0.3), p.y - rf(0.12, 0.26), p.z); segs.push([p, q]); p = q; } }   // hai nhánh rẽ
    fillStrip(b.core, segs, thin ? 0.05 : 0.03); fillStrip(b.glow, segs, thin ? 0.14 : 0.1); b.t = thin ? 0.2 : 0; b.thin = !!thin; b.core.visible = b.glow.visible = true;
  };
  /* ----- cột sáng lúc lên đại cảnh giới ----- */
  const pilT = drawTex(64, 8, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const pillar = new THREE.Mesh(new THREE.PlaneGeometry(1, 40), new THREE.MeshBasicMaterial({map: pilT, color: '#fff5d2', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false})); pillar.position.set(0, 19, -0.05); scene.add(pillar);
  /* ----- hộ thể dựng lên khi đỡ lôi ----- */
  const SU = {uC: {value: C('#bcd4ff')}, uA: {value: 0}};
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.42, 28, 14, 0, TAU, 0, Math.PI / 2), new THREE.ShaderMaterial({uniforms: SU, vertexShader: SH_V, fragmentShader: SH_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false})); shield.visible = false; scene.add(shield);
  /* ----- yêu thú và kiếm khí ----- */
  const foeTex = {}, foeT = (type, boss, col, white) => { const k = type + (boss ? 'B' : '') + col + (white ? 'W' : ''); if (foeTex[k]) return foeTex[k];
    return (foeTex[k] = drawTex(560, 440, (c) => { c.translate(80, 80); c.scale(4, 4); const p = new Path2D(CRE[type === 'd' ? 's' : type] || CRE.b), horn = type === 'd' ? new Path2D(HORN) : null, both = () => { c.fill(p); if (horn) c.fill(horn); };
      if (white) { c.fillStyle = 'rgba(255,255,255,.94)'; both(); return; }
      { const g = c.createRadialGradient(50, 40, 8, 50, 40, boss ? 66 : 54); g.addColorStop(0, col + (boss ? '70' : '3c')); g.addColorStop(1, col + '00'); c.fillStyle = g; c.beginPath(); c.arc(50, 40, 66, 0, TAU); c.fill(); }   // quầng yêu khí
      c.save(); c.shadowColor = col; c.shadowBlur = boss ? 22 : 14; c.fillStyle = '#0a0e14'; both(); c.restore();
      const body = c.createLinearGradient(0, 4, 0, 70); body.addColorStop(0, '#' + mixC('#141b24', col, 0.5).getHexString()); body.addColorStop(0.55, '#' + mixC('#0c1118', col, 0.2).getHexString()); body.addColorStop(1, '#06090d'); c.fillStyle = body; both();
      c.save(); c.clip(p);   // lưng hứng sáng, bụng chìm trong bóng
      { const g = c.createRadialGradient(46, 16, 2, 46, 16, 50); g.addColorStop(0, col + '78'); g.addColorStop(0.6, col + '1e'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(0, 0, 100, 70); }
      { const g = c.createLinearGradient(0, 30, 0, 70); g.addColorStop(0, 'rgba(3,5,8,0)'); g.addColorStop(1, 'rgba(3,5,8,.7)'); c.fillStyle = g; c.fillRect(0, 30, 100, 40); }
      c.restore();
      c.strokeStyle = 'rgba(5,8,12,.95)'; c.lineWidth = 2.6; c.lineJoin = 'round'; c.stroke(p); if (horn) c.stroke(horn);
      c.strokeStyle = col + 'd0'; c.lineWidth = 0.9; c.stroke(p); if (horn) c.stroke(horn);
      const eye = {b: [[88, 32]], f: [[72, 34]], t: [[94, 53]], g: [[43, 22], [57, 22]], i: [[81, 32], [81, 38]], s: [[90, 31]], d: [[90, 31]]}[type] || [[88, 32]];
      for (const [ex, ey] of eye) { const g = c.createRadialGradient(ex, ey, 0, ex, ey, 7); g.addColorStop(0, '#ffffff'); g.addColorStop(0.28, col); g.addColorStop(1, col + '00'); c.fillStyle = g; c.beginPath(); c.arc(ex, ey, 7, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, ey, 1.5, 0, TAU); c.fill(); } })); };
  const foeS = new THREE.Sprite(new THREE.SpriteMaterial({transparent: true, depthWrite: false, fog: false})); foeS.visible = false; foeS.center.set(0.5, 0.18); scene.add(foeS);
  const crG = (() => { const s = new THREE.Shape(); s.absarc(0, 0, 1, -1.1, 1.1, false); s.absarc(0.45, 0, 0.82, 0.95, -0.95, true); return new THREE.ShapeGeometry(s, 10); })();
  const slashes = [0, 1].map(() => { const m = new THREE.Mesh(crG, new THREE.MeshBasicMaterial({color: '#f5fdff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide})); m.visible = false; m.rotation.z = Math.PI; scene.add(m); return m; });
  const hitL = mkStrip('#ffffff', 0.9);
  let foe = null; const FOE = new THREE.Vector3(), HAND = new THREE.Vector3(-0.62, 0.86, 0.3);
  F.fight = (o, hooks) => { foe = {boss: !!o.boss, win: !!o.win, t: 0, hooks, sl: [], col: ZCOL[(o.zone || 0) % ZCOL.length]}; foe.map = foeT(o.type || 'b', foe.boss, foe.col); foe.mapW = foeT(o.type || 'b', foe.boss, foe.col, true); foeS.material.map = foe.map; foeS.material.needsUpdate = true; slashes.forEach(s => { s.visible = false; }); };
  /* ----- hạc bay ngang ----- */
  const cranes = [], crM = new THREE.MeshBasicMaterial({color: '#182838', fog: true, side: THREE.DoubleSide}); let craneT = 6, craneOn = false;
  for (let i = 0; i < 3; i++) { const g = new THREE.Group(), w = new THREE.PlaneGeometry(0.9, 0.16); w.translate(0.45, 0, 0); const l = new THREE.Mesh(w, crM), r = new THREE.Mesh(w, crM); r.scale.x = -1; g.add(l, r); const body = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.07), crM); body.position.set(0.04, -0.06, 0); g.add(body); g.visible = false; g.userData = {l, r, v: 0, p: 0}; scene.add(g); cranes.push(g); }

  let realm = 0, arcT = 1, pil = 0, sh = 0;
  F.center = center;
  F.setLook = (look, r) => { realm = r; A = look.amb; ambC = C(A.col); const add = A.t !== 'leaf'; amb.visible = add; ambN.visible = !add; (add ? amb : ambN).material.size = A.t === 'leaf' ? 0.11 : A.t === 'streak' ? 0.07 : 0.12; craneOn = !!look.crane; crM.color.copy(mixC(look.sky[0], '#0a141c', 0.5)); };
  F.breakFx = big => { if (big) pil = 2.2; F.burst(center, big ? 60 : 22, true); };
  F.shield = big => { sh = 0.5; SU.uC.value.set(big ? '#ffe9a8' : '#bcd4ff'); };
  F.update = (dt, T, st) => {
    const au = st.aura, sp = 1 + st.boost * 3;
    /* linh khí */
    { const pa = motes.geometry.attributes.position.array, ca = motes.geometry.attributes.color.array;
      for (let i = 0; i < NM; i++) { const m = md[i]; m.r -= (0.35 + 0.65 * (1 - m.r / 3.3)) * m.v * dt * sp * (0.6 + 0.8 * st.breath); m.a += dt * (0.35 + 0.55 / Math.max(0.45, m.r)); if (m.r < 0.16) spawn(m, true);
        const k = m.r / 3.3; pa[i * 3] = Math.cos(m.a) * m.r; pa[i * 3 + 1] = center.y - 0.1 + m.h * k + Math.sin(m.a) * m.r * m.t; pa[i * 3 + 2] = Math.sin(m.a) * m.r * 0.85; const al = clamp(1.15 - k, 0.12, 0.95); ca[i * 3] = au.r * al; ca[i * 3 + 1] = au.g * al; ca[i * 3 + 2] = au.b * al; }
      motes.geometry.attributes.position.needsUpdate = true; motes.geometry.attributes.color.needsUpdate = true; }
    /* hạt theo cảnh giới */
    { const P = A.t === 'leaf' ? ambN : amb, pa = P.geometry.attributes.position.array, ca = P.geometry.attributes.color.array, n = Math.min(NA, Math.round(A.n * 1.6));
      for (let i = 0; i < NA; i++) { const p = ad[i]; let al = 0;
        if (i < n) { if (A.t === 'dot') { p.a += rf(-1.5, 1.5) * dt; p.x += Math.cos(p.a) * 0.22 * p.v * dt; p.y += (A.rise ? 0.34 * p.v : Math.sin(p.a) * 0.17 * p.v) * dt; al = 0.25 + 0.75 * Math.abs(Math.sin(T * 1.4 * p.v + p.p)); }
          else if (A.t === 'leaf') { p.x -= (0.42 + 0.36 * p.v) * dt * (1 + st.gust * 2); p.y -= (0.24 + 0.26 * p.v) * dt; al = 1; }
          else if (A.t === 'streak') { p.x += 1.6 * dt; p.y -= 9 * p.v * dt; al = 0.5; }
          else { al = Math.max(0, Math.sin(T * p.v + p.p)); if (al < 0.03 && Math.random() < 0.03) { p.x = rf(-6, 6); p.y = rf(0.6, 4.2); } }
          if (p.x > 6.4) p.x = -6.4; else if (p.x < -6.4) p.x = 6.4; if (p.y > 4.4) p.y = -0.6; else if (p.y < -0.8) p.y = 4.3; }
        pa[i * 3] = p.x; pa[i * 3 + 1] = p.y; pa[i * 3 + 2] = p.z; ca[i * 3] = ambC.r * al; ca[i * 3 + 1] = ambC.g * al; ca[i * 3 + 2] = ambC.b * al; }
      P.geometry.attributes.position.needsUpdate = true; P.geometry.attributes.color.needsUpdate = true; P.material.opacity = A.t === 'leaf' ? 0.9 : 1; }
    /* tia lửa */
    { const pa = sparks.geometry.attributes.position.array, ca = sparks.geometry.attributes.color.array;
      for (let i = 0; i < NS; i++) { const s = sd[i]; if (s.t < 0.8) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.vy -= 1.4 * dt; s.vx *= 1 - 1.2 * dt; s.vz *= 1 - 1.2 * dt; } const al = s.t < 0.8 ? 1 - s.t / 0.8 : 0;
        pa[i * 3] = s.x; pa[i * 3 + 1] = al ? s.y : -99; pa[i * 3 + 2] = s.z; if (s.c) { ca[i * 3] = 0.75 * al; ca[i * 3 + 1] = 0.85 * al; ca[i * 3 + 2] = al; } else { ca[i * 3] = al; ca[i * 3 + 1] = 0.86 * al; ca[i * 3 + 2] = 0.6 * al; } }
      sparks.geometry.attributes.position.needsUpdate = true; sparks.geometry.attributes.color.needsUpdate = true; }
    /* sét */
    if (realm === 8 && !st.rm) { arcT -= dt; if (arcT <= 0) { arcT = rf(0.9, 2.2); const x = rf(-22, 22); F.bolt(new THREE.Vector3(x, 15, -34), new THREE.Vector3(x + rf(-3, 3), 6, -34), true); } }
    for (const b of bolts) { if (b.t > 0.5) { if (b.core.visible) b.core.visible = b.glow.visible = false; continue; } b.t += dt; const fl = b.thin || st.rm ? 1 : (b.t > 0.09 && b.t < 0.15 ? 0.25 : 1), al = Math.max(0, 1 - Math.pow(b.t / 0.5, 2)) * fl; b.core.material.opacity = al * (b.thin ? 0.7 : 1); b.glow.material.opacity = al * (b.thin ? 0.25 : 0.6); }
    /* cột sáng, hộ thể */
    pil *= Math.pow(0.25, dt); pillar.material.opacity = pil > 0.02 ? 0.55 * Math.min(1, pil) : 0; pillar.visible = pil > 0.02; pillar.scale.x = 2.2 + 0.5 * Math.min(1, pil); pillar.quaternion.copy(st.camQ); pillar.rotation.x = 0; pillar.rotation.z = 0;
    if (sh > 0.01) { sh -= dt; SU.uA.value = clamp(sh / 0.5, 0, 1); shield.visible = true; shield.scale.setScalar(1 + 0.06 * (1 - sh / 0.5)); } else shield.visible = false;
    /* giao chiến */
    if (foe) { const f = foe; f.t += dt; if (f.t > (f.win ? 1.05 : 1.3)) { foe = null; foeS.visible = false; slashes.forEach(s => { s.visible = false; }); hitL.visible = false; }
      else { const sz = f.boss ? 1.75 : 1.34, gx = st.foeX, gy = -0.02; let a = Math.min(1, f.t / 0.12), ox = f.t < 0.2 ? -(1 - f.t / 0.2) * 0.4 : 0, oy = 0;
        if (!f.s1 && f.t > 0.08) { f.s1 = 1; f.sl.push({t: 0}); if (f.boss) f.sl.push({t: -0.13}); }
        if (!f.hit && f.t > 0.32) { f.hit = 1; F.burst(new THREE.Vector3(gx + 0.25, gy + sz * 0.3, 0.5), 14, true); }
        if (f.win && f.t > 0.5) { a = Math.max(0, 1 - (f.t - 0.5) / 0.5); oy = (f.t - 0.5) * 0.8; }
        if (!f.win && f.t > 0.45) { ox += Math.min(1, (f.t - 0.45) / 0.18) * (-0.9 - gx) * 0.6; if (!f.claw && f.t > 0.62) { f.claw = 1; if (f.hooks && f.hooks.claw) f.hooks.claw(); } if (f.t > 0.95) a = Math.max(0, 1 - (f.t - 0.95) / 0.3); }
        const hitNow = f.hit && f.t < 0.42; FOE.set(gx + ox - (hitNow ? 0.12 : 0), gy + oy, 0.5); foeS.visible = true; foeS.position.copy(FOE); foeS.scale.set(sz * 1.27, sz, 1); foeS.material.opacity = a; { const mp = hitNow && f.t < 0.37 ? f.mapW : f.map; if (foeS.material.map !== mp) { foeS.material.map = mp; foeS.material.needsUpdate = true; } }
        slashes.forEach((m, i) => { const s = f.sl[i]; if (!s) { m.visible = false; return; } s.t += dt; if (s.t < 0 || s.t > 0.36) { m.visible = false; return; } const k = Math.min(1, s.t / 0.24); m.visible = true; m.position.set(lerp(HAND.x, FOE.x + 0.25, k), lerp(HAND.y, gy + sz * 0.32, k), 0.55); m.scale.setScalar(0.3 + k * 0.2); m.material.opacity = s.t < 0.24 ? 0.95 : Math.max(0, 1 - (s.t - 0.24) / 0.12); m.material.color.copy(mixC('#f5fdff', au, 0.25)); });
        hitL.visible = !!hitNow; if (hitNow) fillStrip(hitL, [[new THREE.Vector3(FOE.x - 0.5, gy + sz * 0.1, 0.56), new THREE.Vector3(FOE.x + 0.7, gy + sz * 0.55, 0.56)]], 0.022); } }
    /* hạc */
    if (craneOn && !st.rm) { craneT -= dt; if (craneT <= 0) { craneT = rf(20, 38); const y = rf(5.5, 9), n = 2 + (Math.random() < 0.5 ? 1 : 0); for (let i = 0; i < n; i++) { const g = cranes[i]; g.visible = true; g.position.set(-44 - i * 3.2, y + i * 1.1 * (i % 2 ? 1 : -1), -38); g.userData.v = rf(3.4, 4.2); g.userData.p = rf(0, TAU); } } }
    for (const g of cranes) { if (!g.visible) continue; g.position.x += g.userData.v * dt; if (g.position.x > 46) { g.visible = false; continue; } const fl = Math.sin(T * 5 + g.userData.p) * 0.55; g.userData.l.rotation.z = fl; g.userData.r.rotation.z = -fl; }
  };
  return F;
}
