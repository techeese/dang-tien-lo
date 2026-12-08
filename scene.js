/* Đăng Tiên Lộ · tranh động: cảnh thanh lục sơn thủy, nhân vật vẽ nét công bút, hiệu ứng.
   Tự vẽ hết bằng Canvas 2D, không dùng ảnh ngoài. Không phụ thuộc lõi game: giao diện gọi makeScene(canvas, {onTap, titleEl}). */
function makeScene(cv, opt) {
'use strict';
opt = opt || {};
const c = cv.getContext('2d');
const mk = () => { const x = document.createElement('canvas'); return {cv: x, c: x.getContext('2d'), h: 0}; };
const BG = mk(), RK = mk(), BAND = [mk(), mk(), mk()];
const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const CYC = 3.2, TAU = Math.PI * 2, INK = 'rgba(6,12,16,.8)', GOLD = '#d9b45a';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rf = (a, b) => a + Math.random() * (b - a), lerp = (a, b, t) => a + (b - a) * t;
const hexA = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
const mix = (h1, h2, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(h1.slice(i, i + 2), 16), parseInt(h2.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');
function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* Hình tướng theo từng đại cảnh giới: trời, vầng sáng sau lưng, núi, mây, đạo bào, số phi kiếm, hạt bay */
const LOOK = [
  {sky: ['#081621', '#12303f', '#2d6468'], disc: {t: 'moon', col: '#e9e5cf', glow: '#cfe6d8'}, stars: 34, m: ['#2a5f7a', '#1f6f6a'], cloud: '#9fc8c2', glow: '#8fe0c0',
    robe: ['#7fa2b1', '#48677a'], coat: null, trim: '#e3e6d6', sash: '#2f4c5a', ribbon: '#c9402b', amb: {t: 'dot', col: '#d9f08a', n: 9}, swords: 0},
  {sky: ['#071c1f', '#154241', '#4f9a80'], disc: {t: 'moon', col: '#eef0d2', glow: '#bfeccd'}, stars: 18, m: ['#2f7f86', '#23806a'], cloud: '#a8dcc0', glow: '#a6efb9',
    robe: ['#5db597', '#2f7460'], coat: null, trim: '#f0ead0', sash: '#1d463b', ribbon: '#c9402b', amb: {t: 'leaf', col: '#7fcf8f', n: 8}, swords: 1},
  {sky: ['#191a2e', '#6a3f3c', '#eaa64a'], disc: {t: 'sun', col: '#ffe2a0', glow: '#ffc76b'}, stars: 0, m: ['#2e5e8c', '#2a7a6a'], cloud: '#f3c98e', glow: '#ffd46b',
    robe: ['#f6f0e2', '#c2bba6'], coat: null, trim: '#d9b45a', sash: '#a8352a', ribbon: '#c9402b', amb: {t: 'dot', col: '#ffd98a', n: 12, rise: true}, swords: 3},
  {sky: ['#0a1f4a', '#2a5fa3', '#a9d3e8'], disc: {t: 'sun', col: '#ffffff', glow: '#bfe2ff'}, stars: 0, m: ['#3b7fc0', '#2f8f86'], cloud: '#eaf4fb', glow: '#9fd8ff',
    robe: ['#f1f6fa', '#b3c4d2'], coat: ['#4a8ad0', '#284f88'], trim: '#ecd492', sash: '#284f88', ribbon: '#ecd492', amb: {t: 'dot', col: '#ffffff', n: 10}, swords: 5, crane: 'rgba(24,40,62,.75)'},
  {sky: ['#0b0820', '#2a1f58', '#6a4f9a'], disc: {t: 'moon', col: '#e2d8ff', glow: '#c3a6ff'}, stars: 90, m: ['#34479a', '#2a6f86'], cloud: '#b8a6e0', glow: '#c3a6ff',
    robe: ['#ece4fb', '#aa9dd2'], coat: ['#6446b4', '#35226e'], trim: '#e6d2ff', sash: '#35226e', ribbon: '#e6d2ff', amb: {t: 'star', col: '#ffffff', n: 10}, swords: 7},
  {sky: ['#020409', '#0b1528', '#1f3d5c'], disc: {t: 'eclipse', col: '#04060a', glow: '#8fd4ff'}, stars: 140, m: ['#1f3f6f', '#1c5f6a'], cloud: '#5f86a8', glow: '#7fd0ff',
    robe: ['#3a4c6e', '#18223a'], coat: ['#141c30', '#070b14'], trim: '#a9c6e8', sash: '#a9c6e8', ribbon: '#a9c6e8', amb: {t: 'star', col: '#bfe6ff', n: 14}, swords: 7},
  {sky: ['#1c0a12', '#70261f', '#e88a3e'], disc: {t: 'sun', col: '#ffb37a', glow: '#ff8f5a'}, stars: 0, m: ['#3a4f8c', '#2f7a66'], cloud: '#f0a878', glow: '#ffb066',
    robe: ['#f6e8d0', '#c4b08c'], coat: ['#b23a2d', '#6c1d16'], trim: '#e8c06a', sash: '#6c1d16', ribbon: '#e8c06a', amb: {t: 'leaf', col: '#e8683a', n: 9}, swords: 9},
  {sky: ['#18262f', '#5f8088', '#f1e4aa'], disc: {t: 'sun', col: '#fffbe0', glow: '#fff0a0', rays: true}, stars: 0, m: ['#3f86b8', '#35957a'], cloud: '#fbf3d0', glow: '#fff0a0',
    robe: ['#fffaec', '#d8cba0'], coat: ['#eedfa8', '#b99f55'], trim: '#f0d070', sash: '#b8371f', ribbon: '#f0d070', amb: {t: 'leaf', col: '#ffe9a8', n: 10}, swords: 9, crane: 'rgba(40,52,60,.7)'},
  {sky: ['#05070b', '#161b26', '#343c4e'], disc: {t: 'vortex', col: '#3a3f58', glow: '#b9c8ff'}, stars: 0, m: ['#26384f', '#21504f'], cloud: '#56607a', glow: '#b9c8ff',
    robe: ['#e4e9f5', '#9ca5ba'], coat: ['#414b68', '#1f2638'], trim: '#b9c8ff', sash: '#1f2638', ribbon: '#b9c8ff', amb: {t: 'streak', col: '#aab8d8', n: 22}, swords: 9},
  {sky: ['#0b2c3c', '#3f9fa0', '#dff5e4'], disc: {t: 'sun', col: '#ffffff', glow: '#d8fff0', rays: true}, stars: 30, m: ['#4f9fd8', '#3fb89a'], cloud: '#ffffff', glow: '#d0fff0',
    robe: ['#ffffff', '#cfe9df'], coat: ['#f6fdf8', '#b6dccb'], trim: '#ffe29a', sash: '#ffcf7a', ribbon: '#ff9f9f', amb: {t: 'leaf', col: '#ffc9d6', n: 12}, swords: 9, crane: 'rgba(30,60,70,.7)'}];
/* Màu yêu khí theo vùng lịch luyện */
const ZCOL = ['#9fe08a', '#b9a6e8', '#9fd0ff', '#ffb066', '#ff7a6a', '#bfeaff', '#b6f0a0', '#c59cf0', '#e8c06a', '#6fe0d0', '#ff8fd0'];
/* Dáng yêu thú, vẽ trong hộp 100×70, quay mặt sang phải */
const CRE = {
  b: 'M10 40C8 32 20 25 33 26C45 23 57 23 67 27L72 14L77 26C84 25 93 31 98 38L98 42C92 44 86 46 81 47C79 51 77 54 74 56L79 70L71 70L66 58C59 59 52 59 45 57L41 70L33 70L35 56C29 54 25 51 23 47C17 53 9 55 3 49C9 47 12 44 10 40Z M27 54L21 70L28 70L32 56Z M60 58L57 70L64 70L64 58Z',
  f: 'M50 40C40 34 34 37 30 39L14 50L22 43L10 44L27 37C20 28 12 14 2 8C18 8 34 14 44 30C48 16 62 4 84 2C76 12 70 22 64 31C68 30 72 31 75 34L88 37L75 39C72 43 66 46 60 46C56 46 53 44 50 40Z',
  t: 'M12 60C12 36 32 22 52 22C72 22 86 36 87 52C91 47 99 48 99 55C99 60 93 62 87 60L78 60L78 70L67 70L66 60L34 60L33 70L22 70L22 60Z',
  g: 'M50 4C62 4 68 16 66 28C78 34 86 48 82 70L74 61L67 70L59 61L50 70L41 61L33 70L26 61L18 70C14 48 22 34 34 28C32 16 38 4 50 4Z',
  i: 'M34 35C34 26 46 22 58 24C68 26 74 30 74 35C74 40 68 44 58 46C46 48 34 44 34 35Z M72 30C80 29 85 32 85 35C85 38 80 41 72 40Z M80 30C86 22 94 20 99 24L93 26L98 30C92 30 88 30 84 33Z M80 40C86 48 94 50 99 46L93 44L98 40C92 40 88 40 84 37Z M36 32C24 30 14 24 12 14C11 8 16 4 22 6L26 1L27 10C24 9 19 9 18 14C19 22 28 27 38 30Z M44 25L37 11L41 11L48 24Z M54 23L52 8L56 8L58 23Z M64 25L69 11L72 12L67 26Z M44 45L37 59L41 59L48 46Z M54 47L52 62L56 62L58 47Z M64 45L69 59L72 58L67 44Z',
  s: 'M8 68C24 56 38 70 52 64C66 58 60 46 50 42C38 37 40 22 54 16C66 11 80 14 86 24C92 24 97 28 97 33C97 39 90 42 84 40C80 34 70 30 62 34C56 38 62 44 70 48C84 55 82 70 64 72C44 74 30 62 8 68Z'};
const HORN = 'M80 17L74 2L86 14Z M90 16L95 2L96 18Z';
let PATHS = null;

let W = 320, H = 240, D = 1, realm = 0, L = LOOK[0], fx = 200, seatY = 190, u = 11, mx = 200, my = 120, Rm = 68, r0 = 33, r1 = 76;
let G = {}, tw = [], amb = [], motes = [], sparks = [], floats = [], rings = [], bolts = [], cranes = [], slashes = [], foe = null, claws = 0;
let flash = 0, flashCol = '255,240,200', shake = 0, storm = 0, stormOn = false, boost = 0, gust = 0, eyes = 0, pillar = 0, breath = 0, cue = false;
let aura = null, path = null, pulses = [], pulseMode = null, pulseCb = null, shield = 0, shieldBig = false;
const WIN_G = 0.14, WIN_P = 0.06;   // cửa sổ chạm (giây) quanh lúc vòng thu về chạm vòng vàng: trúng nhịp, hoàn mỹ
const AU = () => aura || L.glow;
let T = 0, lastF = 0, used = -1, streak = 0, lastPerf = -99, lastTap = 0, ready = false, active = false, craneT = 5, arcT = 1;
const petA = typeof Beast !== 'undefined' ? Beast.actor() : null;   // linh thú ngồi bên trái nhân vật; không nạp được beast.js thì cảnh vẫn chạy

/* ---------- lớp nền tĩnh ---------- */
function ridge(rnd, base, amp, n) {
  const o = [0, 1, 2, 3].map(i => ({f: (0.9 + i * 1.7) * (0.8 + rnd() * 0.5), p: rnd() * TAU, a: 1 / (i * 1.3 + 1)}));
  const tot = o.reduce((s, k) => s + k.a, 0), pts = [];
  for (let i = 0; i <= n; i++) {
    const x = i / n * W; let y = 0; for (const k of o) y += k.a * Math.pow(1 - Math.abs(Math.sin(i / n * Math.PI * k.f + k.p)), 1.7);
    pts.push([x, base - amp * y / tot * (1 - 0.7 * Math.exp(-Math.pow((x - fx) / (W * 0.27), 2)))]);   // núi trũng xuống quanh nhân vật để lộ vầng sáng
  }
  return pts;
}
function disc(b, rnd) {
  const d = L.disc; if (d.t === 'vortex') return;
  let g = b.createRadialGradient(mx, my, Rm * 0.7, mx, my, Rm * 2.7); g.addColorStop(0, hexA(d.glow, d.t === 'sun' ? 0.5 : 0.36)); g.addColorStop(0.42, hexA(d.glow, 0.13)); g.addColorStop(1, hexA(d.glow, 0)); b.fillStyle = g; b.fillRect(0, 0, W, H);
  if (d.rays) { b.save(); b.translate(mx, my); b.fillStyle = hexA(d.glow, 0.1); for (let i = 0; i < 20; i++) { b.rotate(TAU / 20); b.beginPath(); b.moveTo(-Rm * 0.09, -Rm * 1.02); b.lineTo(0, -Rm * (1.9 + (i % 2) * 0.7)); b.lineTo(Rm * 0.09, -Rm * 1.02); b.fill(); } b.restore(); }
  if (d.t === 'eclipse') {
    g = b.createRadialGradient(mx, my, Rm * 0.9, mx, my, Rm * 1.55); g.addColorStop(0, hexA(d.glow, 0.95)); g.addColorStop(0.22, hexA(d.glow, 0.38)); g.addColorStop(1, hexA(d.glow, 0)); b.fillStyle = g; b.beginPath(); b.arc(mx, my, Rm * 1.55, 0, TAU); b.fill();
    b.fillStyle = d.col; b.beginPath(); b.arc(mx, my, Rm * 0.96, 0, TAU); b.fill();
    b.strokeStyle = 'rgba(255,255,255,.85)'; b.lineWidth = 1.2; b.beginPath(); b.arc(mx, my, Rm * 0.965, 0, TAU); b.stroke();
    const qx = mx + Rm * 0.68, qy = my - Rm * 0.68; g = b.createRadialGradient(qx, qy, 0, qx, qy, Rm * 0.24); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); b.fillStyle = g; b.beginPath(); b.arc(qx, qy, Rm * 0.24, 0, TAU); b.fill();
    return;
  }
  g = b.createRadialGradient(mx - Rm * 0.3, my - Rm * 0.35, Rm * 0.1, mx, my, Rm); g.addColorStop(0, mix(d.col, '#ffffff', 0.45)); g.addColorStop(0.7, d.col); g.addColorStop(1, mix(d.col, L.sky[1], 0.3)); b.fillStyle = g; b.beginPath(); b.arc(mx, my, Rm, 0, TAU); b.fill();
  if (d.t === 'moon') {
    b.save(); b.beginPath(); b.arc(mx, my, Rm, 0, TAU); b.clip(); b.fillStyle = hexA(mix(d.col, '#3a4a50', 0.5), 0.13);
    for (let i = 0; i < 7; i++) { const a = rnd() * TAU, q = rnd() * Rm * 0.75, rr = Rm * (0.1 + rnd() * 0.2); b.beginPath(); b.ellipse(mx + Math.cos(a) * q, my + Math.sin(a) * q, rr * 1.3, rr, rnd() * 3, 0, TAU); b.fill(); }
    b.restore();
  }
}
function paintBg() {
  const b = BG.c; BG.cv.width = cv.width; BG.cv.height = cv.height; b.setTransform(D, 0, 0, D, 0, 0);
  let g = b.createLinearGradient(0, 0, 0, H); g.addColorStop(0, L.sky[0]); g.addColorStop(0.52, L.sky[1]); g.addColorStop(1, L.sky[2]); b.fillStyle = g; b.fillRect(0, 0, W, H);
  const rnd = rng(977 + realm * 131); tw = [];
  for (let i = 0; i < L.stars; i++) {
    const x = rnd() * W, y = rnd() * H * 0.62, s = rnd() * 1.2 + 0.4, a = 0.2 + rnd() * 0.5;
    if (i < 14) tw.push({x, y, s: s + 0.6, p: rnd() * TAU, f: 0.6 + rnd() * 1.6}); else { b.fillStyle = `rgba(255,255,255,${a})`; b.fillRect(x, y, s, s); }
  }
  disc(b, rnd);
  /* dãy núi xa nhất, nhạt như sương */
  { const pts = ridge(rnd, H * 0.66, H * 0.3, 60); b.beginPath(); b.moveTo(0, H); pts.forEach(p => b.lineTo(p[0], p[1])); b.lineTo(W, H); b.closePath(); b.fillStyle = hexA(mix(L.m[0], L.sky[1], 0.55), 0.6); b.fill(); }
  [[0.78, 0.42], [0.97, 0.38]].forEach(([bs, am], i) => {
    const pts = ridge(rnd, H * bs, H * am, 84);
    const path = off => { b.beginPath(); pts.forEach((p, k) => k ? b.lineTo(p[0], p[1] + off) : b.moveTo(p[0], p[1] + off)); };
    path(0); b.lineTo(W, H); b.lineTo(0, H); b.closePath();
    g = b.createLinearGradient(0, H * (bs - am), 0, H); g.addColorStop(0, L.m[i]); g.addColorStop(0.5, mix(L.m[i], i ? '#0f3f3a' : L.sky[2], 0.55)); g.addColorStop(1, mix(L.m[i], i ? '#07131a' : L.sky[2], 0.85)); b.fillStyle = g; b.fill();
    b.save(); b.clip(); b.lineWidth = 1;
    [6, 14, 25, 39].forEach((off, j) => { b.strokeStyle = `rgba(217,180,90,${[0.26, 0.16, 0.1, 0.06][j]})`; path(off); b.stroke(); });
    b.strokeStyle = 'rgba(8,20,26,.1)';   // nét cun: vệt đá chạy xuống
    if (i) for (let k = 3; k < pts.length - 2; k += 3) { const p = pts[k], len = H * (0.03 + rnd() * 0.07); b.beginPath(); b.moveTo(p[0], p[1] + 3); b.lineTo(p[0] + (rnd() - 0.3) * len * 0.6, p[1] + 3 + len); b.stroke(); }
    b.restore();
    b.strokeStyle = `rgba(217,180,90,${0.45 + i * 0.12})`; b.lineWidth = 1; path(0); b.stroke();
  });
}
function paintRock() {
  const r = RK.c; RK.cv.width = cv.width; RK.cv.height = cv.height; r.setTransform(D, 0, 0, D, 0, 0); r.clearRect(0, 0, W, H);
  const rnd = rng(4242), top = seatY + 0.55 * u, Lp = [], Rp = [], n = 7, ext = petA && petA.on ? (path === 'dan' ? 6.6 : 3.6) : 0;   // có linh thú thì mỏm đá rộng thêm về bên trái cho nó ngồi
  for (let k = 0; k <= n; k++) { const y = top + (H + 8 - top) * k / n; Lp.push([fx - (4.9 + ext * (1 - k / n * 0.55) + k * 0.62 + (k ? rnd() * 0.9 : 0)) * u, y]); Rp.push([fx + (4.8 + k * 0.72 + (k ? rnd() * 0.9 : 0)) * u, y]); }
  r.beginPath(); r.moveTo(Lp[0][0], Lp[0][1]);
  for (let k = 1; k <= 6; k++) r.lineTo(lerp(Lp[0][0], Rp[0][0], k / 7), top + (rnd() - 0.5) * 0.25 * u);
  Rp.forEach(p => r.lineTo(p[0], p[1])); for (let k = n; k >= 0; k--) r.lineTo(Lp[k][0], Lp[k][1]); r.closePath();
  let g = r.createLinearGradient(0, top, 0, H); g.addColorStop(0, mix('#1d5458', L.m[1], 0.35)); g.addColorStop(0.5, '#0e2b30'); g.addColorStop(1, '#06121a'); r.fillStyle = g; r.fill();
  r.strokeStyle = 'rgba(217,180,90,.6)'; r.lineWidth = 1; r.stroke();
  r.strokeStyle = 'rgba(217,180,90,.16)';
  for (let i = 0; i < 9; i++) { const x = fx + (rnd() * 9 - 4.5) * u, y = top + rnd() * 2 * u; r.beginPath(); r.moveTo(x, y); r.lineTo(x + (rnd() - 0.5) * u, y + (1.5 + rnd() * 3) * u); r.stroke(); }
  r.strokeStyle = 'rgba(127,208,160,.5)'; r.lineWidth = 1.4; r.beginPath(); r.moveTo(Lp[0][0] + u * 0.3, top); r.lineTo(Rp[0][0] - u * 0.3, top); r.stroke();
  /* tùng cổ mọc bên vách đá */
  const bx = fx + 5.2 * u, b0 = seatY + 2.6 * u; r.lineCap = 'round'; r.strokeStyle = '#17110c';
  [[bx, b0, bx + 2.3 * u, b0 - 0.1 * u, bx + 3.2 * u, b0 - 2.3 * u, 0.6], [bx + 3.2 * u, b0 - 2.3 * u, bx + 3.7 * u, b0 - 3.7 * u, bx + 2.7 * u, b0 - 4.7 * u, 0.4], [bx + 3.0 * u, b0 - 1.8 * u, bx + 4.2 * u, b0 - 2.0 * u, bx + 4.8 * u, b0 - 2.6 * u, 0.22]]
    .forEach(s => { r.lineWidth = s[6] * u; r.beginPath(); r.moveTo(s[0], s[1]); r.quadraticCurveTo(s[2], s[3], s[4], s[5]); r.stroke(); });
  [[bx + 2.5 * u, b0 - 5.0 * u, 2.1], [bx + 4.9 * u, b0 - 2.9 * u, 1.7], [bx + 4.0 * u, b0 - 1.2 * u, 1.5]].forEach(([x, y, s]) => {
    r.fillStyle = '#0c342c'; r.beginPath(); r.ellipse(x, y, s * u, s * 0.34 * u, 0, 0, TAU); r.fill();
    for (let i = 0; i <= 26; i++) { const t = i / 26 * 2 - 1, x0 = x + t * s * u * 0.95; r.strokeStyle = i % 2 ? '#1c6a55' : '#2f8a6a'; r.lineWidth = 1.1; r.beginPath(); r.moveTo(x0, y + 0.12 * s * u); r.lineTo(x0 + t * 0.3 * s * u, y - (0.3 + 0.42 * Math.cos(t * 1.4)) * s * u); r.stroke(); }
    r.strokeStyle = 'rgba(217,180,90,.35)'; r.lineWidth = 1; r.beginPath(); r.ellipse(x, y - 0.1 * s * u, s * u * 0.9, s * 0.5 * u, 0, Math.PI * 1.15, Math.PI * 1.85); r.stroke();
  });
  /* bồ đoàn (lên Nguyên Anh thì đổi sang đài sen, vẽ động) */
  if (realm < 3) {
    const y = seatY + 0.22 * u; g = r.createLinearGradient(0, y - 0.6 * u, 0, y + 0.8 * u); g.addColorStop(0, '#bda970'); g.addColorStop(1, '#5a4c2e');
    r.fillStyle = g; r.beginPath(); r.ellipse(fx, y, 4.7 * u, 0.82 * u, 0, 0, TAU); r.fill(); r.strokeStyle = INK; r.lineWidth = 0.8; r.stroke();
    r.strokeStyle = 'rgba(60,48,24,.5)'; r.beginPath(); r.ellipse(fx, y - 0.12 * u, 4.0 * u, 0.56 * u, 0, 0, TAU); r.stroke();
  }
}
function paintBands() {
  const rnd = rng(31 + realm * 7);
  BAND.forEach((B, i) => {
    const h = H * [0.2, 0.2, 0.22][i], q = B.c; B.h = h; B.cv.width = cv.width; B.cv.height = Math.ceil(h * D); q.setTransform(D, 0, 0, D, 0, 0); q.clearRect(0, 0, W, h);
    const bumps = []; let x = 0;
    while (x < W) { const rr = h * (0.2 + rnd() * 0.24); bumps.push([x + rr * 0.6, h * (0.5 + (rnd() - 0.5) * 0.2), rr]); x += rr * 1.15; }
    const col = mix(L.cloud, '#ffffff', i === 2 ? 0.2 : 0), g = q.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, hexA(col, [0.5, 0.78, 0.95][i])); g.addColorStop(0.55, hexA(col, [0.28, 0.5, 0.8][i])); g.addColorStop(1, hexA(col, i === 2 ? 0.75 : 0));
    q.fillStyle = g; q.beginPath();
    for (const [bx, by, rr] of bumps) for (const o of [-W, 0, W]) { q.moveTo(bx + o + rr, by); q.arc(bx + o, by, rr, 0, TAU); }
    q.rect(0, h * 0.5, W, h * 0.5); q.fill();
    q.strokeStyle = hexA('#ffffff', [0.2, 0.3, 0.5][i]); q.lineWidth = 1;
    for (const [bx, by, rr] of bumps) for (const o of [-W, 0, W]) {
      q.beginPath(); q.arc(bx + o, by, rr, Math.PI * 1.08, Math.PI * 1.92); q.stroke();
      if (rr > h * 0.3) { q.beginPath(); q.arc(bx + o + rr * 0.15, by + rr * 0.05, rr * 0.5, Math.PI * 1.2, Math.PI * 2.1); q.stroke(); }   // nét cuộn mây
    }
  });
}
function cacheGrad() {
  const lg = (x0, y0, x1, y1, a, b) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  const cc = L.coat || L.robe;
  G.robe = lg(-1, -6.2, 1.4, -2.2, L.robe[0], mix(L.robe[0], L.robe[1], 0.6));
  G.skirt = lg(0, -2.4, 0, 0.6, mix(L.robe[0], L.robe[1], 0.3), L.robe[1]);
  G.panel = lg(0, -2.5, 0, 0.4, mix(L.robe[0], '#ffffff', 0.35), mix(L.robe[0], L.robe[1], 0.25));
  G.coat = lg(-2, -6, 2.4, 0.5, cc[0], cc[1]);
  G.slL = lg(-2.2, -5.8, -4.2, -0.2, mix(cc[0], '#ffffff', 0.14), cc[1]);
  G.slR = lg(2.2, -5.8, 4.2, -0.2, mix(cc[0], '#ffffff', 0.14), cc[1]);
  G.hair = lg(0, -9.4, 0, -3.4, '#1e2d3a', '#05080b');
  G.blade = lg(-0.17, 0, 0.17, 0, '#f6fcff', '#8ea6b8');
  const sk = c.createRadialGradient(-0.2, -7.9, 0.15, 0, -7.6, 1.5); sk.addColorStop(0, '#fdeedd'); sk.addColorStop(1, '#e8c4a9'); G.skin = sk;
}
function initParticles() {
  const n = RM ? Math.ceil(L.amb.n / 3) : L.amb.n; amb = [];
  for (let i = 0; i < n; i++) amb.push({x: rf(0, W), y: rf(0, H), a: rf(0, TAU), v: rf(0.6, 1.3), p: rf(0, TAU), r: rf(0, TAU)});
  motes = []; for (let i = 0; i < (RM ? 8 : 22); i++) { const m = {}; spawn(m, false); motes.push(m); }
}
function build() { paintBg(); paintRock(); paintBands(); cacheGrad(); initParticles(); }
function resize() {
  const q = cv.getBoundingClientRect(); if (q.width < 10 || q.height < 10) return;
  if (ready && Math.abs(q.width - W) < 0.5 && Math.abs(q.height - H) < 0.5) return;
  W = q.width; H = q.height; D = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(W * D); cv.height = Math.round(H * D);
  fx = W * (W < 360 ? 0.63 : 0.615); seatY = H * 0.8; u = clamp(H * 0.046, 5, 17);
  mx = fx; my = seatY - 6.3 * u; Rm = H * 0.285; r0 = 3 * u; r1 = Rm * 1.12;
  if (!PATHS) { PATHS = {}; for (const k in CRE) PATHS[k] = new Path2D(CRE[k]); PATHS.horn = new Path2D(HORN); }
  build(); ready = true;
}

/* ---------- các phần quanh nhân vật ---------- */
function spawn(m, far) { m.a = Math.random() * TAU; m.r = (far ? rf(0.6, 1) : rf(0.15, 1)) * W * 0.55; m.v = rf(0.5, 1.1); m.z = rf(0.7, 1.7); }
function burst(x, y, n, big) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rf(40, big ? 190 : 110); sparks.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, t: 0}); } }
function star4(x, y, s, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - s * 1.6); c.quadraticCurveTo(x + s * 0.2, y - s * 0.2, x + s * 1.2, y); c.quadraticCurveTo(x + s * 0.2, y + s * 0.2, x, y + s * 1.6); c.quadraticCurveTo(x - s * 0.2, y + s * 0.2, x - s * 1.2, y); c.quadraticCurveTo(x - s * 0.2, y - s * 0.2, x, y - s * 1.6); c.fill(); }
function sword(len) {   // gốc tọa độ ở chắn kiếm, mũi hướng lên
  c.strokeStyle = hexA(L.glow, 0.32); c.lineWidth = 0.46; c.beginPath(); c.moveTo(0, -0.3); c.lineTo(0, -len + 0.25); c.stroke();
  c.beginPath(); c.moveTo(-0.17, -0.2); c.lineTo(-0.17, -len + 0.7); c.lineTo(0, -len); c.lineTo(0.17, -len + 0.7); c.lineTo(0.17, -0.2); c.closePath(); c.fillStyle = G.blade; c.fill(); c.lineWidth = 0.04; c.strokeStyle = 'rgba(20,40,60,.7)'; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(0, -0.3); c.lineTo(0, -len + 0.5); c.stroke();
  c.fillStyle = GOLD; c.fillRect(-0.46, -0.24, 0.92, 0.16); c.fillStyle = '#20262c'; c.fillRect(-0.1, -0.08, 0.2, 0.75);
  c.fillStyle = GOLD; c.beginPath(); c.arc(0, 0.75, 0.13, 0, TAU); c.fill();
  c.strokeStyle = '#c9402b'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(0, 0.88); c.quadraticCurveTo(0.2 + 0.1 * Math.sin(T * 2), 1.3, 0.05, 1.7); c.stroke();
}
function swords() {
  const n = L.swords; if (!n) return;
  c.save(); c.translate(fx, seatY); c.scale(u, u); c.lineCap = 'round';
  if (n === 1) { c.translate(3.5, -6.3 + 0.28 * Math.sin(T * 1.3)); c.rotate(0.13 + 0.03 * Math.sin(T * 0.9)); sword(5.2); c.restore(); return; }
  const spread = (n === 3 ? 0.62 : n === 5 ? 0.98 : n === 7 ? 1.16 : 1.28) * (1 + 0.04 * breath + 0.1 * gust);
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 2 - 1;
    c.save(); c.translate(0, -4.3); c.rotate(t * spread); c.translate(0, -(3.5 + 0.2 * breath + 0.6 * gust - Math.abs(t) * 0.5) - 0.15 * Math.sin(T * 1.2 + i)); sword(4.7 - Math.abs(t) * 0.7); c.restore();
  }
  c.restore();
}
function talismans() {   // Trận tu: phù lục xòe sau lưng
  const n = Math.max(3, L.swords); c.save(); c.translate(fx, seatY); c.scale(u, u);
  const spread = (n <= 3 ? 0.62 : n === 5 ? 0.98 : n === 7 ? 1.16 : 1.28) * (1 + 0.04 * breath + 0.1 * gust);
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 2 - 1;
    c.save(); c.translate(0, -4.3); c.rotate(t * spread); c.translate(0, -(5.4 + 0.2 * breath + 0.6 * gust - Math.abs(t) * 0.4) - 0.2 * Math.sin(T * 1.3 + i * 1.7)); c.rotate(0.08 * Math.sin(T * 1.1 + i));
    c.fillStyle = hexA(AU(), 0.25); c.fillRect(-0.48, -1.45, 0.96, 2.5);
    c.fillStyle = '#f3e3a6'; c.fillRect(-0.36, -1.35, 0.72, 2.3); c.strokeStyle = 'rgba(60,40,10,.7)'; c.lineWidth = 0.04; c.strokeRect(-0.36, -1.35, 0.72, 2.3);
    c.strokeStyle = '#c9402b'; c.lineWidth = 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -1.1); c.lineTo(0, -0.7); c.moveTo(-0.2, -0.75); c.lineTo(0.2, -0.75); c.moveTo(-0.18, -0.4); c.quadraticCurveTo(0.25, -0.2, -0.15, 0.05); c.quadraticCurveTo(0.25, 0.3, 0, 0.7); c.stroke();
    c.restore();
  }
  c.restore();
}
function array() {   // Trận tu: trận đồ xoay dưới chỗ ngồi
  c.save(); c.translate(fx, seatY + 0.5 * u); c.scale(u, u * 0.2); c.globalCompositeOperation = 'lighter';
  const R = 7.6 + 0.15 * breath; c.strokeStyle = hexA(AU(), 0.5 + 0.2 * breath); c.lineWidth = 0.09;
  for (const q of [1, 0.78, 0.5]) { c.beginPath(); c.arc(0, 0, R * q, 0, TAU); c.stroke(); }
  c.rotate(T * 0.3); c.strokeStyle = hexA(GOLD, 0.8); c.lineWidth = 0.14;
  for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); for (let j = 0; j < 3; j++) { const y = -R * (0.82 + j * 0.055); c.beginPath(); if ((i >> j) & 1) { c.moveTo(-0.55, y); c.lineTo(0.55, y); } else { c.moveTo(-0.55, y); c.lineTo(-0.12, y); c.moveTo(0.12, y); c.lineTo(0.55, y); } c.stroke(); } }
  c.rotate(-T * 0.55); c.strokeStyle = hexA(AU(), 0.55); c.lineWidth = 0.08; c.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * TAU * 3 / 8; i ? c.lineTo(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5) : c.moveTo(R * 0.5, 0); } c.stroke();
  c.restore();
}
function flames() {   // Thể tu: hỏa quang bùng sau lưng
  const n = 11 + realm; c.save(); c.translate(fx, seatY - 4.5 * u); c.scale(u, u); c.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 2 - 1, fl = 0.78 + 0.22 * Math.sin(T * 5.3 + i * 2.1) + 0.16 * Math.sin(T * 8.1 + i), len = (2.5 + 1.1 * Math.cos(t * 1.4)) * fl * (1 + 0.5 * gust) * (pass ? 0.6 : 1), w = pass ? 0.5 : 0.85;
    c.save(); c.rotate(t * 2.25 + 0.1 * Math.sin(T * 3 + i)); c.translate(0, -(pass ? 3.9 : 4.2));
    const g = c.createLinearGradient(0, 0.3, 0, -len);
    if (pass) { g.addColorStop(0, 'rgba(255,244,190,.9)'); g.addColorStop(1, 'rgba(255,190,80,0)'); } else { g.addColorStop(0, 'rgba(255,170,60,.88)'); g.addColorStop(0.55, 'rgba(232,84,40,.7)'); g.addColorStop(1, 'rgba(170,30,30,0)'); }
    c.fillStyle = g; c.beginPath(); c.moveTo(-w, 0.3); c.quadraticCurveTo(-w * 1.15, -len * 0.45, 0.12 * Math.sin(T * 6 + i), -len); c.quadraticCurveTo(w * 1.15, -len * 0.45, w, 0.3); c.closePath(); c.fill();
    c.restore();
  }
  c.restore();
}
function cauldron() {   // Đan tu: đan lô lơ lửng bên cạnh, lửa dưới đáy, đan khí bốc lên
  c.save(); c.translate(fx - 6.7 * u, seatY - (2.6 + 0.18 * Math.sin(T * 1.2)) * u); c.scale(u, u); c.lineJoin = 'round';
  for (let i = 0; i < 3; i++) { const f = 0.8 + 0.3 * Math.sin(T * 7 + i * 2); c.fillStyle = `rgba(255,${150 + i * 30},70,${0.5 - i * 0.1})`; c.beginPath(); c.moveTo(-0.5 + i * 0.5, 1.5); c.quadraticCurveTo(-0.9 + i * 0.5, 2.1, -0.5 + i * 0.5, 1.5 + 1.2 * f); c.quadraticCurveTo(-0.1 + i * 0.5, 2.1, -0.5 + i * 0.5, 1.5); c.fill(); }
  c.strokeStyle = hexA(AU(), 0.3); c.lineWidth = 0.3; c.lineCap = 'round';
  for (let i = 0; i < 2; i++) { const ph = T * 1.4 + i * 2; c.beginPath(); c.moveTo(-0.3 + i * 0.6, -1.5); c.bezierCurveTo(-0.9 + Math.sin(ph), -2.6, 0.9 - Math.sin(ph * 1.3), -3.4, Math.sin(ph * 0.7) * 0.8, -4.6); c.stroke(); }
  const g = c.createLinearGradient(-1.4, -1, 1.4, 1.4); g.addColorStop(0, '#d9a55a'); g.addColorStop(1, '#5a3a1c');
  c.fillStyle = '#4a3018'; for (const x of [-0.9, 0, 0.9]) c.fillRect(x - 0.14, 0.9, 0.28, 0.75);
  c.fillStyle = g; c.beginPath(); c.moveTo(-1.25, -0.75); c.bezierCurveTo(-1.75, 0.2, -1.2, 1.2, 0, 1.25); c.bezierCurveTo(1.2, 1.2, 1.75, 0.2, 1.25, -0.75); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.06; c.stroke();
  c.fillStyle = '#e8bf78'; c.fillRect(-1.4, -0.98, 2.8, 0.3); c.strokeRect(-1.4, -0.98, 2.8, 0.3);
  c.lineWidth = 0.16; c.strokeStyle = '#8a6030'; for (const sg of [-1, 1]) { c.beginPath(); c.arc(sg * 1.5, -0.55, 0.3, 0, TAU); c.stroke(); }
  c.fillStyle = g; c.beginPath(); c.moveTo(-1.1, -0.98); c.quadraticCurveTo(0, -1.9, 1.1, -0.98); c.closePath(); c.fill(); c.lineWidth = 0.06; c.strokeStyle = INK; c.stroke();
  c.fillStyle = GOLD; c.beginPath(); c.arc(0, -1.62, 0.2, 0, TAU); c.fill();
  c.fillStyle = hexA(AU(), 0.7 + 0.3 * Math.sin(T * 3)); c.beginPath(); c.arc(0, 0.15, 0.36, 0, TAU); c.fill();
  c.restore();
}
function elixirs(front) {   // Đan tu: linh đan xoay quanh người
  const n = Math.max(3, L.swords), cols = ['#8fe6c0', '#ffd98a', '#ff9a8a', '#bfa6ff'];
  for (let i = 0; i < n; i++) {
    const a = T * 0.7 + i * TAU / n, z = Math.sin(a); if ((z > 0) !== front) continue;
    const x = fx + Math.cos(a) * 5.4 * u, y = seatY - 4.4 * u + z * 1.2 * u + Math.cos(a) * 0.8 * u, rr = (0.34 + 0.1 * z) * u, col = cols[i % 4];
    const g = c.createRadialGradient(x, y, 0, x, y, rr * 2.4); g.addColorStop(0, hexA(col, 0.5)); g.addColorStop(1, hexA(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, rr * 2.4, 0, TAU); c.fill();
    c.fillStyle = col; c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(x - rr * 0.3, y - rr * 0.3, rr * 0.3, 0, TAU); c.fill();
  }
}
function phantom() {   // pháp tướng: bóng lớn mờ sau lưng
  const k = realm >= 6 ? 1.95 : 1.72, a = 0.075 + 0.035 * breath + 0.12 * gust;
  c.save(); c.translate(fx, seatY + 1.2 * u); c.scale(u * k, u * k);
  c.beginPath(); c.moveTo(-4.3, 0); c.bezierCurveTo(-4.2, -1.6, -2.6, -2.2, -2.3, -5.6); c.quadraticCurveTo(-2.2, -6.2, -0.9, -6.3); c.bezierCurveTo(-1.3, -7.4, -0.9, -9.0, 0, -9.0);
  c.bezierCurveTo(0.9, -9.0, 1.3, -7.4, 0.9, -6.3); c.quadraticCurveTo(2.2, -6.2, 2.3, -5.6); c.bezierCurveTo(2.6, -2.2, 4.2, -1.6, 4.3, 0); c.closePath();
  const g = c.createLinearGradient(0, -9, 0, 0); g.addColorStop(0, hexA(L.glow, a * 1.7)); g.addColorStop(1, hexA(L.glow, 0.02)); c.fillStyle = g; c.fill();
  c.strokeStyle = hexA(L.glow, a * 1.6); c.lineWidth = 0.04; c.stroke();
  c.restore();
}
function halo() {   // quang luân sau đầu
  c.save(); c.translate(fx, seatY - 7.7 * u); c.scale(u, u); const R = 2.7 + 0.08 * breath;
  const g = c.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 1.3); g.addColorStop(0, hexA(L.glow, 0)); g.addColorStop(0.6, hexA(L.glow, 0.5)); g.addColorStop(0.74, 'rgba(255,255,255,.8)'); g.addColorStop(1, hexA(L.glow, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 1.3, 0, TAU); c.fill();
  c.strokeStyle = hexA(GOLD, 0.95); c.lineWidth = 0.07; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, R * 0.85, 0, TAU); c.stroke();
  c.save(); c.rotate(T * 0.25); for (let i = 0; i < 24; i++) { c.rotate(TAU / 24); c.beginPath(); c.moveTo(0, -R * 0.87); c.lineTo(0, -R * 0.98); c.stroke(); } c.restore();
  if (realm >= 9) { c.rotate(-T * 0.15); c.fillStyle = hexA('#ffffff', 0.55); for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, -R * 1.08); c.quadraticCurveTo(0.34, -R * 1.3, 0, -R * 1.58); c.quadraticCurveTo(-0.34, -R * 1.3, 0, -R * 1.08); c.fill(); } }
  c.restore();
}
function wisps() {   // linh khí bốc quanh người
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const t = i / 5 * 2 - 1, x0 = fx + t * 4.6 * u, ph = T * 0.8 + i * 1.3; c.strokeStyle = hexA(AU(), (0.07 + 0.045 * Math.sin(ph)) * (1 + gust)); c.lineWidth = (0.5 + 0.2 * Math.sin(ph * 1.3)) * u;
    c.beginPath(); c.moveTo(x0, seatY + 0.2 * u); c.bezierCurveTo(x0 + Math.sin(ph) * 1.4 * u, seatY - 3 * u, x0 - Math.sin(ph * 1.2) * 1.6 * u, seatY - 6 * u, lerp(x0, fx, 0.6) + Math.sin(ph * 0.7) * u, seatY - 9.6 * u); c.stroke();
  }
  c.restore();
}
function lotus(front) {   // đài sen
  const n = 7, c1 = realm >= 7 ? '#fff6d6' : '#ffe6ea', c2 = realm >= 7 ? '#e8c06a' : '#e58aa0';
  c.save(); c.translate(fx, seatY + 0.4 * u); c.scale(u, u); c.lineWidth = 0.05; c.strokeStyle = INK;
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 2 - 1, h = front ? 1.3 - Math.abs(t) * 0.3 : 1.8 - Math.abs(t) * 0.3;
    c.save(); c.translate(t * (front ? 3.7 : 4.1), front ? 0.42 : -0.05); c.rotate(t * 0.6);
    c.beginPath(); c.moveTo(-0.78, 0); c.quadraticCurveTo(-0.9, -h * 0.6, 0, -h); c.quadraticCurveTo(0.9, -h * 0.6, 0.78, 0); c.quadraticCurveTo(0, 0.3, -0.78, 0);
    const g = c.createLinearGradient(0, -h, 0, 0.2); g.addColorStop(0, c2); g.addColorStop(0.55, c1); g.addColorStop(1, mix(c1, c2, 0.5)); c.fillStyle = g; c.fill(); c.stroke();
    c.restore();
  }
  c.restore();
}
function core() {   // kim đan sáng trong đan điền
  c.save(); c.globalCompositeOperation = 'lighter'; c.translate(fx, seatY - 3.1 * u); c.scale(u, u); const p = 0.78 + 0.22 * Math.sin(T * 2.2);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1.15 * p); g.addColorStop(0, 'rgba(255,240,190,.8)'); g.addColorStop(0.3, 'rgba(255,200,90,.34)'); g.addColorStop(1, 'rgba(255,190,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1.15, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,225,150,.6)'; c.lineWidth = 0.04;
  for (const [w, o] of [[0.9, 0], [-0.7, 1]]) { c.save(); c.rotate(T * w + o); c.beginPath(); c.ellipse(0, 0, 0.92, 0.32, 0, 0, TAU); c.stroke(); c.restore(); }
  c.restore();
}
function infant() {   // nguyên anh lơ lửng trên đỉnh đầu
  c.save(); c.translate(fx, seatY - (11.7 + 0.25 * Math.sin(T * 1.1)) * u); c.scale(u, u);
  const g = c.createRadialGradient(0, 0, 0.1, 0, 0, 1.5); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.45, hexA(L.glow, 0.55)); g.addColorStop(1, hexA(L.glow, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1.5, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,250,235,.96)'; c.beginPath(); c.arc(0, -0.28, 0.27, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-0.5, 0.5); c.quadraticCurveTo(-0.45, -0.05, 0, -0.05); c.quadraticCurveTo(0.45, -0.05, 0.5, 0.5); c.quadraticCurveTo(0, 0.68, -0.5, 0.5); c.fill();
  c.strokeStyle = hexA(GOLD, 0.8); c.lineWidth = 0.05; c.beginPath(); c.arc(0, 0.05, 0.86, 0, TAU); c.stroke();
  c.restore();
}
function orbit(front) {   // tinh thần xoay quanh người
  for (let i = 0; i < 7; i++) { const a = T * 0.55 + i * TAU / 7, z = Math.sin(a); if ((z > 0) !== front) continue; star4(fx + Math.cos(a) * 5.7 * u, seatY - 4.2 * u + z * 1.3 * u + Math.cos(a) * 0.9 * u, (0.26 + 0.12 * z) * u, hexA(L.glow, 0.9)); }
}
function silk(P, wf, fill, edge) {   // dải lụa: P là các điểm dọc sống dải, wf(t) là nửa bề rộng, thắt lại ở chỗ dải xoắn
  const n = P.length, A = [], B = [];
  for (let i = 0; i < n; i++) { const p = P[Math.max(0, i - 1)], q = P[Math.min(n - 1, i + 1)]; let dx = q[0] - p[0], dy = q[1] - p[1]; const d = Math.hypot(dx, dy) || 1, w = wf(i / (n - 1)); dx /= d; dy /= d; A.push([P[i][0] - dy * w, P[i][1] + dx * w]); B.push([P[i][0] + dy * w, P[i][1] - dx * w]); }
  c.beginPath(); A.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); for (let i = n - 1; i >= 0; i--) c.lineTo(B[i][0], B[i][1]); c.closePath(); c.fillStyle = fill; c.fill();
  if (edge) { c.strokeStyle = edge; c.lineWidth = 0.04; c.stroke(); }
}
function bez(p0, p1, p2, p3, n, out) { for (let i = 0; i <= n; i++) { const t = i / n, m = 1 - t; out.push([m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0], m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1]]); } return out; }
function sashes() {   // phiêu đới của tiên nhân: hai dải lụa từ sau vai bay lên rồi cuộn xuống
  const a = Math.sin(T * 0.9), b = Math.sin(T * 1.3 + 1), d = Math.sin(T * 1.7 + 2);
  c.save(); c.translate(fx, seatY); c.scale(u, u); c.lineJoin = 'round';
  for (const sg of [-1, 1]) {
    const k = sg > 0 ? a : b, k2 = sg > 0 ? b : d, P = [], mid = [sg * (6.6 + 0.3 * k), -4.6 + 0.3 * k2];
    bez([sg * 1.6, -5.4], [sg * 3.6, -9.6 + 0.3 * k], [sg * (7.2 + 0.4 * k2), -8.2], mid, 16, P);
    bez(mid, [sg * 6.0, -1.4], [sg * (8.6 + 0.5 * k2), -2.6 + 0.4 * k], [sg * (9.4 + 0.6 * k), 0.2 + 0.6 * k2], 16, P);
    const g = c.createLinearGradient(sg * 1.6, -9, sg * 9, 0); g.addColorStop(0, hexA(L.ribbon, 0.3)); g.addColorStop(0.4, 'rgba(255,255,255,.85)'); g.addColorStop(1, hexA(L.ribbon, 0.8));
    silk(P, t => 0.08 + 0.38 * Math.pow(Math.abs(Math.sin(t * 3.4 * Math.PI + T * 0.6 + sg)), 0.7) * (1 - t * 0.35), g, 'rgba(110,150,150,.5)');
  }
  c.restore();
}
function vortex() {   // mắt bão kiếp vân
  c.save(); c.translate(mx, my - Rm * 0.45); c.rotate(T * 0.18); c.lineCap = 'round';
  for (let k = 0; k < 4; k++) { c.rotate(TAU / 4); c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 4.2, rr = Rm * (0.15 + 0.3 * a), x = Math.cos(a) * rr, y = Math.sin(a) * rr * 0.6; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.strokeStyle = 'rgba(143,154,192,.15)'; c.lineWidth = Rm * 0.17; c.stroke(); }
  const g = c.createRadialGradient(0, 0, 0, 0, 0, Rm * 0.7); g.addColorStop(0, hexA(L.glow, 0.5 + 0.2 * Math.sin(T * 3))); g.addColorStop(1, hexA(L.glow, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, Rm * 0.7, 0, TAU); c.fill();
  c.restore();
}
function ribbon(x0, y0, len, ph, col, w, wind) {
  const a = Math.sin(T * 1.6 + ph), b = Math.sin(T * 2.3 + ph * 1.3);
  const x1 = x0 + len * 0.35, y1 = y0 - 0.5 + 0.35 * a - wind * 0.2, x2 = x0 + len * 0.7 + 0.2 * wind, y2 = y0 + 0.9 + 0.5 * b, x3 = x0 + len * (0.85 + 0.2 * wind), y3 = y0 + 1.9 + 0.6 * a + 0.5 * b;
  c.beginPath(); c.moveTo(x0, y0 - w / 2); c.bezierCurveTo(x1, y1 - w / 2, x2, y2 - w * 0.7, x3, y3 - w * 0.2); c.lineTo(x3 - 0.25, y3 + w * 0.15); c.lineTo(x3 + 0.08, y3 + w * 0.75);
  c.bezierCurveTo(x2, y2 + w * 0.7, x1, y1 + w / 2, x0, y0 + w / 2); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 0.04; c.strokeStyle = 'rgba(6,12,16,.55)'; c.stroke();
}

/* ---------- nhân vật: tu sĩ ngồi kiết già, nhìn chính diện. Đơn vị vẽ là u, gốc ở giữa mặt bồ đoàn ---------- */
function hero() {
  const e = breath, by = -0.09 * e, s1 = Math.sin(T * 1.15), s2 = Math.sin(T * 0.71 + 1.3), s3 = Math.sin(T * 1.9 + 0.4);
  const wind = 0.45 + 0.3 * s2 + gust * 1.3, coat = !!L.coat, trim = L.trim;
  c.save(); c.translate(fx, seatY); c.scale(u, u); c.lineJoin = 'round'; c.lineCap = 'round';
  const ink = w => { c.lineWidth = w || 0.055; c.strokeStyle = INK; c.stroke(); };

  /* tóc xõa sau lưng, vài lọn bay theo gió */
  c.beginPath(); c.moveTo(-1.05, -8.75 + by); c.bezierCurveTo(-2.2, -8.0 + by, -2.75, -6.3 + by, -2.7 + 0.15 * s1, -4.2 + by); c.bezierCurveTo(-2.3, -4.4, -1.7, -4.9, -1.3, -5.6); c.lineTo(1.3, -5.6);
  c.bezierCurveTo(1.7, -4.9, 2.4, -4.4, 2.95 + 0.2 * s1 + 0.35 * wind, -4.0 + by); c.bezierCurveTo(2.9 + 0.25 * wind, -6.3 + by, 2.2, -8.0 + by, 1.05, -8.75 + by); c.closePath(); c.fillStyle = G.hair; c.fill(); ink(0.05);
  c.strokeStyle = '#0b1218'; c.lineWidth = 0.075;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(2.0 + i * 0.16, -7.4 + i * 0.55 + by); c.quadraticCurveTo(3.0 + 0.4 * wind, -6.5 + i * 0.5, 3.5 + 0.9 * wind + 0.15 * Math.sin(T * 2.1 + i), -5.3 + i * 0.5 + 0.2 * Math.sin(T * 1.7 + i)); c.stroke(); }
  /* dải buộc tóc */
  ribbon(0.15, -9.82 + by, 4.4, 0, L.ribbon, 0.3, wind); ribbon(0.05, -9.7 + by, 3.2, 1.9, mix(L.ribbon, '#000000', 0.18), 0.24, wind);

  /* vạt áo phủ hai chân bắt chéo, đầu gối nhô ra hai bên */
  c.beginPath(); c.moveTo(-4.75, -0.55); c.bezierCurveTo(-4.6, -1.5, -3.2, -2.0, -1.25, -2.3); c.lineTo(1.25, -2.3); c.bezierCurveTo(3.2, -2.0, 4.6, -1.5, 4.75, -0.55);
  c.bezierCurveTo(4.8, 0.3, 2.6, 0.52, 0, 0.52); c.bezierCurveTo(-2.6, 0.52, -4.8, 0.3, -4.75, -0.55); c.closePath(); c.fillStyle = G.skirt; c.fill(); ink();
  c.strokeStyle = 'rgba(6,12,16,.26)'; c.lineWidth = 0.05;
  [[-1.0, -1.95, -2.6, -1.4, -4.1, -0.75], [-0.6, -1.25, -1.9, -0.6, -3.2, 0.12], [-0.25, -0.6, -0.9, 0.02, -1.5, 0.4], [-4.0, -1.2, -4.45, -0.7, -4.3, -0.1]].forEach(q => { for (const sg of [1, -1]) { c.beginPath(); c.moveTo(sg * q[0], q[1]); c.quadraticCurveTo(sg * q[2], q[3], sg * q[4], q[5]); c.stroke(); } });
  c.beginPath(); c.moveTo(3.7, -0.5); c.quadraticCurveTo(1.4, 0.38, -1.9, 0.2); c.stroke();

  /* thân áo */
  c.beginPath(); c.moveTo(-1.3, -2.3); c.bezierCurveTo(-1.42, -3.4, -2.02 - 0.03 * e, -4.5 + by, -2.02 - 0.03 * e, -5.55 + by); c.quadraticCurveTo(-1.75, -6.22 + by, -0.55, -6.26 + by); c.lineTo(0.55, -6.26 + by);
  c.quadraticCurveTo(1.75, -6.22 + by, 2.02 + 0.03 * e, -5.55 + by); c.bezierCurveTo(2.02 + 0.03 * e, -4.5 + by, 1.42, -3.4, 1.3, -2.3); c.closePath(); c.fillStyle = coat ? G.coat : G.robe; c.fill(); ink();
  if (coat) { c.beginPath(); c.moveTo(-1.0, -6.24 + by); c.lineTo(1.0, -6.24 + by); c.lineTo(0.9, -2.3); c.lineTo(-0.9, -2.3); c.closePath(); c.fillStyle = G.robe; c.fill(); }
  /* cổ */
  c.fillStyle = '#dcb89e'; c.fillRect(-0.38, -6.9 + by, 0.76, 0.8); c.fillStyle = 'rgba(120,70,50,.28)'; c.beginPath(); c.ellipse(0, -6.5 + by, 0.38, 0.16, 0, 0, TAU); c.fill();
  /* cổ áo giao lĩnh */
  c.beginPath(); c.moveTo(-0.42, -6.24 + by); c.lineTo(0.42, -6.24 + by); c.lineTo(0.04, -5.3 + by * 0.8); c.closePath(); c.fillStyle = '#f6f2e6'; c.fill();
  c.beginPath(); c.moveTo(-0.62, -6.22 + by); c.lineTo(-0.3, -6.26 + by); c.lineTo(0.2, -4.98 + by * 0.7); c.lineTo(-0.08, -4.78 + by * 0.7); c.closePath(); c.fillStyle = trim; c.fill(); ink(0.045);
  c.beginPath(); c.moveTo(0.3, -6.26 + by); c.lineTo(0.64, -6.22 + by); c.lineTo(-0.78, -2.95 + by * 0.4); c.lineTo(-1.12, -3.0 + by * 0.4); c.closePath(); c.fillStyle = trim; c.fill(); ink(0.045);
  /* tế tất: vạt trước rủ xuống lòng */
  c.beginPath(); c.moveTo(-0.82, -2.45); c.lineTo(0.82, -2.45); c.lineTo(1.12 + 0.04 * s1, 0.22); c.quadraticCurveTo(0, 0.46, -1.12 + 0.04 * s1, 0.22); c.closePath(); c.fillStyle = G.panel; c.fill(); ink(0.045);
  c.strokeStyle = hexA(trim, 0.9); c.lineWidth = 0.07; c.beginPath(); c.moveTo(-0.66, -2.4); c.lineTo(-0.93, 0.17); c.moveTo(0.66, -2.4); c.lineTo(0.93, 0.17); c.stroke();
  c.strokeStyle = hexA(L.sash, 0.7); c.lineWidth = 0.05; c.beginPath(); c.arc(0.12, -0.62, 0.28, 0, TAU); c.stroke(); c.beginPath(); c.arc(0.12, -0.62, 0.09, 0, TAU); c.stroke();
  /* đai lưng, nút thắt, hai dải rủ */
  const sw = coat ? 0.92 : 1.37; c.beginPath(); c.moveTo(-sw - 0.04, -3.02 + by * 0.4); c.lineTo(sw + 0.04, -3.02 + by * 0.4); c.lineTo(sw, -2.42); c.lineTo(-sw, -2.42); c.closePath(); c.fillStyle = L.sash; c.fill(); ink(0.045);
  c.strokeStyle = hexA(trim, 0.55); c.lineWidth = 0.04; c.beginPath(); c.moveTo(-sw, -2.86 + by * 0.4); c.lineTo(sw, -2.86 + by * 0.4); c.moveTo(-sw, -2.56); c.lineTo(sw, -2.56); c.stroke();
  for (const [dx, len, ph] of [[-0.52, 1.75, 0], [-0.24, 1.4, 1.4]]) { const sx = 0.07 * Math.sin(T * 1.4 + ph) + 0.06 * wind; c.beginPath(); c.moveTo(dx - 0.09, -2.55); c.lineTo(dx + 0.09, -2.55); c.lineTo(dx + 0.12 + sx, -2.55 + len); c.lineTo(dx - 0.1 + sx, -2.55 + len + 0.06); c.closePath(); c.fillStyle = mix(L.sash, '#ffffff', 0.12); c.fill(); ink(0.035); }
  c.fillStyle = mix(L.sash, '#ffffff', 0.22); c.beginPath(); c.ellipse(-0.38, -2.72, 0.27, 0.22, 0, 0, TAU); c.fill(); ink(0.04);
  /* ngọc bội */
  const jx = 0.72 + 0.05 * s1; c.strokeStyle = '#c9402b'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(0.66, -2.42); c.lineTo(jx, -1.6); c.stroke();
  c.strokeStyle = '#8fe6c0'; c.lineWidth = 0.1; c.beginPath(); c.arc(jx, -1.38, 0.19, 0, TAU); c.stroke();
  c.strokeStyle = '#c9402b'; c.lineWidth = 0.05; for (const d of [-0.07, 0, 0.07]) { c.beginPath(); c.moveTo(jx, -1.18); c.lineTo(jx + d + 0.04 * s3, -0.62); c.stroke(); }
  /* vạt áo choàng ngoài */
  if (coat) for (const sg of [-1, 1]) {
    c.beginPath(); c.moveTo(sg * 1.6, -6.1 + by); c.lineTo(sg * 0.98, -6.24 + by); c.bezierCurveTo(sg * 0.9, -4.6, sg * 0.86, -3.2, sg * 0.9, -2.3); c.lineTo(sg * 1.2, 0.2); c.lineTo(sg * 2.05, 0.1); c.bezierCurveTo(sg * 1.6, -1.5, sg * 1.45, -3.4, sg * 1.6, -6.1 + by); c.closePath(); c.fillStyle = G.coat; c.fill(); ink(0.045);
    c.strokeStyle = hexA(trim, 0.95); c.lineWidth = 0.09; c.beginPath(); c.moveTo(sg * 1.02, -6.17 + by); c.bezierCurveTo(sg * 0.95, -4.6, sg * 0.92, -3.2, sg * 0.96, -2.3); c.lineTo(sg * 1.25, 0.15); c.stroke();
  }

  /* tay áo rộng: vai xuôi, ống tay loe dần, miệng tay áo rủ chéo vào lòng; bàn tay ngửa đặt trên đùi */
  for (const sg of [-1, 1]) {
    const sway = sg > 0 ? 0.5 * s1 + wind * 0.6 : 0.4 * s3;
    c.beginPath(); c.moveTo(sg * 1.95, -5.98 + by); c.bezierCurveTo(sg * 3.0, -5.75 + by, sg * 3.9, -4.3, sg * 4.02, -2.35);
    c.quadraticCurveTo(sg * (3.55 + sway * 0.1), -1.15, sg * (2.42 + sway * 0.12), -0.92); c.bezierCurveTo(sg * 2.25, -1.7, sg * 1.98, -2.7, sg * 1.7, -4.35 + by); c.closePath();
    c.fillStyle = sg < 0 ? G.slL : G.slR; c.fill(); ink();
    c.strokeStyle = 'rgba(6,12,16,.24)'; c.lineWidth = 0.05;
    c.beginPath(); c.moveTo(sg * 2.3, -5.6 + by); c.bezierCurveTo(sg * 3.1, -4.9, sg * 3.5, -3.6, sg * 3.55, -2.3); c.stroke();
    c.beginPath(); c.moveTo(sg * 2.0, -4.8 + by); c.bezierCurveTo(sg * 2.6, -4.0, sg * 2.95, -2.9, sg * 2.95, -1.75); c.stroke();
    c.beginPath(); c.moveTo(sg * 1.9, -3.9 + by); c.bezierCurveTo(sg * 2.2, -3.2, sg * 2.45, -2.3, sg * 2.5, -1.45); c.stroke();
    /* bàn tay */
    c.save(); c.translate(sg * 3.8, -1.2); c.rotate(sg * 0.62);
    c.beginPath(); c.ellipse(0, 0, 0.54, 0.2, 0, 0, TAU); c.fillStyle = G.skin; c.fill(); ink(0.045);
    c.strokeStyle = 'rgba(122,78,58,.6)'; c.lineWidth = 0.04; c.beginPath(); c.moveTo(sg * 0.2, -0.07); c.lineTo(sg * 0.5, -0.05); c.moveTo(sg * 0.2, 0.05); c.lineTo(sg * 0.5, 0.06); c.stroke();
    c.beginPath(); c.arc(sg * 0.02, -0.02, 0.11, 0, TAU); c.stroke();
    c.restore();
    /* viền miệng tay áo đè lên cổ tay */
    c.strokeStyle = 'rgba(6,12,16,.5)'; c.lineWidth = 0.34; c.beginPath(); c.moveTo(sg * 3.98, -2.3); c.quadraticCurveTo(sg * (3.55 + sway * 0.1), -1.2, sg * (2.5 + sway * 0.12), -0.98); c.stroke();
    c.strokeStyle = trim; c.lineWidth = 0.24; c.beginPath(); c.moveTo(sg * 3.98, -2.3); c.quadraticCurveTo(sg * (3.55 + sway * 0.1), -1.2, sg * (2.5 + sway * 0.12), -0.98); c.stroke();
  }

  /* đầu (phóng to nhẹ quanh gốc cổ cho dáng thanh tú) */
  c.save(); c.translate(0, -6.42 + by); c.scale(1.13, 1.13); c.translate(0, 6.42);
  for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(sg * 0.98, -7.5, 0.13, 0.24, 0, 0, TAU); c.fillStyle = '#e2bfa5'; c.fill(); ink(0.04); }
  c.beginPath(); c.moveTo(0, -6.42); c.bezierCurveTo(0.5, -6.44, 0.9, -6.95, 0.96, -7.55); c.bezierCurveTo(1.0, -8.3, 0.7, -8.85, 0, -8.85);
  c.bezierCurveTo(-0.7, -8.85, -1.0, -8.3, -0.96, -7.55); c.bezierCurveTo(-0.9, -6.95, -0.5, -6.44, 0, -6.42); c.closePath(); c.fillStyle = G.skin; c.fill(); ink(0.05);
  c.fillStyle = 'rgba(230,140,120,.2)'; for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(sg * 0.56, -7.18, 0.2, 0.12, 0, 0, TAU); c.fill(); }
  /* mái tóc rẽ ngôi */
  c.beginPath(); c.moveTo(-1.02, -7.5); c.bezierCurveTo(-1.12, -8.6, -0.6, -9.05, 0, -9.05); c.bezierCurveTo(0.6, -9.05, 1.12, -8.6, 1.02, -7.5);
  c.bezierCurveTo(0.95, -8.0, 0.75, -8.32, 0.45, -8.44); c.quadraticCurveTo(0.15, -8.52, 0, -8.3); c.quadraticCurveTo(-0.15, -8.52, -0.45, -8.44); c.bezierCurveTo(-0.75, -8.32, -0.95, -8.0, -1.02, -7.5); c.closePath(); c.fillStyle = '#10181f'; c.fill();
  c.strokeStyle = 'rgba(100,140,170,.55)'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(-0.62, -8.7); c.quadraticCurveTo(-0.2, -8.95, 0.32, -8.9); c.stroke();
  /* hai lọn tóc mai dài trước ngực */
  for (const sg of [-1, 1]) {
    const sx = sg > 0 ? 0.1 * s1 + 0.12 * wind : 0.08 * s3;
    c.beginPath(); c.moveTo(sg * 0.86, -8.15); c.bezierCurveTo(sg * 1.14, -7.6, sg * 1.06, -6.9, sg * 1.12, -6.2); c.bezierCurveTo(sg * 1.2, -5.6, sg * 1.28 + sx * 0.5, -5.1, sg * 1.2 + sx, -4.5);
    c.bezierCurveTo(sg * 1.05 + sx * 0.4, -5.1, sg * 0.96, -5.8, sg * 0.99, -6.4); c.bezierCurveTo(sg * 0.96, -7.0, sg * 0.93, -7.6, sg * 0.72, -8.1); c.closePath(); c.fillStyle = '#0c1319'; c.fill();
  }
  /* búi tóc, phát quán, trâm */
  c.beginPath(); c.ellipse(0, -9.45, 0.5, 0.47, 0, 0, TAU); c.fillStyle = '#10181f'; c.fill(); ink(0.04);
  c.beginPath(); c.moveTo(-0.44, -9.08); c.lineTo(0.44, -9.08); c.lineTo(0.35, -9.4); c.lineTo(-0.35, -9.4); c.closePath(); c.fillStyle = realm ? GOLD : '#9aa7a2'; c.fill(); ink(0.035);
  c.strokeStyle = realm ? GOLD : '#b9c4be'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(-0.98, -9.38); c.lineTo(0.98, -9.46); c.stroke(); c.fillStyle = realm >= 2 ? '#c9402b' : '#8fe6c0'; c.beginPath(); c.arc(-1.0, -9.38, 0.11, 0, TAU); c.fill();
  /* mặt: mày, mắt, mũi, miệng, ấn ký */
  c.strokeStyle = '#141b22'; c.lineWidth = 0.07;
  for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(sg * 0.2, -7.88); c.quadraticCurveTo(sg * 0.45, -8.02, sg * 0.74, -7.9); c.stroke(); }
  for (const sg of [-1, 1]) {
    const ex = sg * 0.43, ey = -7.52;
    if (eyes > 0.3) {
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(ex - 0.25, ey); c.quadraticCurveTo(ex, ey - 0.21, ex + 0.25, ey); c.quadraticCurveTo(ex, ey + 0.15, ex - 0.25, ey); c.fill();
      c.fillStyle = mix(L.glow, '#1f5a7a', 0.4); c.beginPath(); c.arc(ex, ey - 0.02, 0.11, 0, TAU); c.fill(); c.fillStyle = '#0a1016'; c.beginPath(); c.arc(ex, ey - 0.02, 0.05, 0, TAU); c.fill();
      c.strokeStyle = '#141b22'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(ex - 0.27, ey); c.quadraticCurveTo(ex, ey - 0.23, ex + 0.27, ey); c.stroke();
    } else {
      c.strokeStyle = '#141b22'; c.lineWidth = 0.07; c.beginPath(); c.moveTo(ex - 0.25, ey - 0.03); c.quadraticCurveTo(ex, ey + 0.14, ex + 0.25, ey - 0.03); c.stroke();
      c.lineWidth = 0.04; c.beginPath(); c.moveTo(ex + sg * 0.25, ey - 0.03); c.lineTo(ex + sg * 0.32, ey + 0.03); c.stroke();
    }
  }
  c.strokeStyle = 'rgba(122,78,58,.55)'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(0.04, -7.3); c.quadraticCurveTo(0.1, -7.12, 0, -7.08); c.stroke();
  c.strokeStyle = 'rgba(150,70,60,.8)'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(-0.16, -6.84); c.quadraticCurveTo(0, -6.79, 0.16, -6.84); c.stroke();
  if (realm >= 2) { c.fillStyle = '#c9402b'; c.beginPath(); c.moveTo(0, -8.18); c.quadraticCurveTo(0.09, -8.02, 0, -7.92); c.quadraticCurveTo(-0.09, -8.02, 0, -8.18); c.fill(); }
  c.restore();
  /* viền sáng trên vai, hắt từ vầng sáng sau lưng */
  c.strokeStyle = hexA(AU(), 0.38); c.lineWidth = 0.05;
  for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(sg * 0.8, -6.33 + by); c.quadraticCurveTo(sg * 1.7, -6.3 + by, sg * 2.0, -6.04 + by); c.bezierCurveTo(sg * 3.06, -5.8 + by, sg * 3.9, -4.6, sg * 4.07, -3.2); c.stroke(); }
  c.restore();
}

/* ---------- giao chiến: yêu thú hiện bên trái, kiếm khí bay tới ---------- */
function petDraw(dt) {   // linh thú (hoặc quả trứng trong ổ) ngồi mép trái mỏm đá, quay mặt về phía chủ
  if (!petA || !petA.on) return;
  petA.step(dt); const o = petA.state, s = (o.egg ? 3.3 : 4.4 + 0.45 * o.st) * u;   // mỗi lần hóa hình lớn thêm một chút; Đan tu có đan lô bên trái nên thú ngồi xa hơn
  c.save(); c.translate(fx - (path === 'dan' ? 9.9 : 6.7) * u, seatY + 0.6 * u); c.scale(s, s); petA.draw(c, T); c.restore(); c.lineJoin = 'miter'; c.lineCap = 'butt';
}
function creature(f, hitFlash) {
  const p = PATHS[f.type === 'd' ? 's' : f.type] || PATHS.b;
  if (f.boss) { const g = c.createRadialGradient(50, 40, 6, 50, 40, 62); g.addColorStop(0, hexA(f.col, 0.4)); g.addColorStop(1, hexA(f.col, 0)); c.fillStyle = g; c.beginPath(); c.arc(50, 40, 62, 0, TAU); c.fill(); }
  c.fillStyle = hitFlash ? 'rgba(255,255,255,.92)' : mix('#070b10', f.col, 0.14); c.fill(p);
  if (f.type === 'd') c.fill(PATHS.horn);
  c.strokeStyle = hexA(f.col, 0.6); c.lineWidth = 1.3; c.lineJoin = 'round'; c.stroke(p);
  const eye = {b: [[88, 32]], f: [[72, 34]], t: [[94, 53]], g: [[43, 22], [57, 22]], i: [[81, 32], [81, 38]], s: [[90, 31]], d: [[90, 31]]}[f.type] || [[88, 32]];
  for (const [ex, ey] of eye) { const g = c.createRadialGradient(ex, ey, 0, ex, ey, 6); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, f.col); g.addColorStop(1, hexA(f.col, 0)); c.fillStyle = g; c.beginPath(); c.arc(ex, ey, 6, 0, TAU); c.fill(); }
}
function crescent(x, y, s, alpha) {   // kiếm khí hình trăng khuyết bay sang trái
  c.save(); c.translate(x, y); c.rotate(Math.PI); c.fillStyle = hexA(L.glow, alpha * 0.45); c.beginPath(); c.arc(0, 0, s * 1.25, -1.15, 1.15); c.arc(s * 0.6, 0, s * 1.0, 0.95, -0.95, true); c.closePath(); c.fill();
  c.fillStyle = `rgba(245,253,255,${alpha})`; c.beginPath(); c.arc(0, 0, s, -1.1, 1.1); c.arc(s * 0.45, 0, s * 0.82, 0.95, -0.95, true); c.closePath(); c.fill(); c.restore();
}
function battle(dt) {
  if (!foe) return;
  const f = foe; f.t += dt; if (f.t > (f.win ? 1.05 : 1.3)) { foe = null; return; }
  const sz = H * 0.0043 * (f.boss ? 1.3 : 1), gx = f.boss ? 50 * sz + 2 : Math.max(W * 0.2, 52 * sz + 4), gy = seatY + 0.5 * u, hx = fx - 4.2 * u, hy = seatY - 4.4 * u, ey = gy - 34 * sz;
  let a = Math.min(1, f.t / 0.12), ox = f.t < 0.2 ? -(1 - f.t / 0.2) * 16 : 0, oy = 0;
  if (!f.sl && f.t > 0.08) { f.sl = 1; slashes.push({t: 0}); if (f.boss) slashes.push({t: -0.13}); }
  if (!f.hit && f.t > 0.32) { f.hit = 1; burst(gx + 10 * sz, ey, 12, true); }
  if (f.win && f.t > 0.5) { a = Math.max(0, 1 - (f.t - 0.5) / 0.5); oy = -(f.t - 0.5) * 30; }
  if (!f.win && f.t > 0.45) {
    ox += Math.min(1, (f.t - 0.45) / 0.18) * (hx - gx - 40 * sz) * 0.6;
    if (!f.claw && f.t > 0.62) { f.claw = 1; claws = 0.4; flashCol = '184,55,31'; flash = RM ? 0.1 : 0.32; shake = RM ? 0 : 5; }
    if (f.t > 0.95) a = Math.max(0, 1 - (f.t - 0.95) / 0.3);
  }
  const hitNow = f.hit && f.t < 0.42;
  c.save(); c.globalAlpha = a; c.translate(gx + ox - (hitNow ? 5 : 0), gy + oy); c.scale(sz, sz); c.translate(-50, -70); creature(f, hitNow && f.t < 0.37); c.restore();
  slashes = slashes.filter(s => (s.t += dt) < 0.36);
  for (const s of slashes) { if (s.t < 0) continue; const k = Math.min(1, s.t / 0.24); crescent(lerp(hx, gx + 10 * sz, k), lerp(hy, ey, k), u * (1.5 + k * 0.9), s.t < 0.24 ? 0.95 : Math.max(0, 1 - (s.t - 0.24) / 0.12)); }
  if (hitNow) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(gx - 26 * sz, ey + 22 * sz); c.lineTo(gx + 34 * sz, ey - 24 * sz); c.stroke(); }
}

/* ---------- vòng nhịp thu về: xung quan lúc đột phá, đỡ lôi lúc độ kiếp ---------- */
function say(txt, big) { floats.push({x: mx, y: my - Rm * 0.62, t: 0, s: txt, big}); }
function pulseStep() {
  if (!pulseMode) return;
  const guard = pulseMode === 'guard'; let open = false;
  for (const p of pulses) {
    if (p.res == null) { if (T > p.at + WIN_G) { p.res = 0; say('Hụt nhịp', false); if (opt.onPulse) opt.onPulse(0); } else open = true; }
    const k = (T - (p.at - p.dur)) / p.dur; if (k < 0 || k > 1.2 || p.res) continue;
    const rad = r1 * (2.05 - 1.05 * k), a = (p.res === 0 ? 0.3 : 1) * Math.min(1, k * 4) * (k > 1 ? Math.max(0, 1 - (k - 1) * 5) : 1);
    c.strokeStyle = guard ? `rgba(160,190,255,${0.35 * a})` : `rgba(246,222,140,${0.3 * a})`; c.lineWidth = 8; c.beginPath(); c.arc(mx, my, rad, 0, TAU); c.stroke();
    c.strokeStyle = p.res === 0 ? `rgba(220,90,70,${a})` : guard ? `rgba(225,235,255,${a})` : `rgba(255,244,200,${a})`; c.lineWidth = 2.6; c.beginPath(); c.arc(mx, my, rad, 0, TAU); c.stroke();
  }
  const label = guard ? 'Đỡ lôi: chạm lúc vòng lôi chạm vòng vàng' : pulseMode === 'ward' ? 'Phá cấm chế: chạm lúc vòng sáng chạm vòng vàng' : pulseMode === 'dao' ? 'Ngộ đạo: chạm lúc vòng sáng chạm vòng vàng' : pulseMode === 'duel' ? 'Tụ khí thế: chạm lúc vòng sáng chạm vòng vàng' : pulseMode === 'ap' ? 'Ấp trứng: chạm lúc vòng sáng chạm vòng vàng' : pulseMode === 'thu' ? 'Cộng minh: chạm lúc vòng sáng chạm vòng vàng' : pulseMode === 'hoa' ? 'Hóa hình: chạm lúc vòng sáng chạm vòng vàng' : 'Xung quan: chạm lúc vòng sáng chạm vòng vàng', ly = Math.min(H - 8, my + r1 + 26);
  c.textAlign = 'center'; c.font = '600 13px "Be Vietnam Pro",system-ui,sans-serif'; const lw = c.measureText(label).width;
  if (lw > W - 20) c.font = `600 ${Math.max(10, Math.floor(13 * (W - 20) / lw))}px "Be Vietnam Pro",system-ui,sans-serif`;
  c.lineWidth = 3; c.strokeStyle = 'rgba(6,12,16,.6)'; c.fillStyle = guard ? 'rgba(215,228,255,.98)' : 'rgba(246,222,140,.98)';
  c.strokeText(label, W / 2, ly); c.fillText(label, W / 2, ly);
  const last = pulses[pulses.length - 1];
  if (!open && T >= last.at + (guard ? 0.02 : 0.4)) { const cb = pulseCb, res = pulses.map(p => p.res | 0); pulseMode = null; pulseCb = null; pulses = []; if (cb) cb(res); }
}
function pulseTap() {
  const p = pulses.find(q => q.res == null); if (!p || T < p.at - 0.42) return;
  const d = Math.abs(T - p.at); p.res = d <= WIN_P ? 2 : d <= WIN_G ? 1 : 0;
  say(p.res === 2 ? 'Hoàn mỹ!' : p.res === 1 ? 'Trúng nhịp!' : (T < p.at ? 'Vội quá' : 'Trễ rồi'), p.res > 0);
  if (opt.onPulse) opt.onPulse(p.res);
  if (p.res) { rings.push({a: r1, b: r1 * 1.25, t: 0, d: 0.45}); burst(mx, my, p.res === 2 ? 16 : 8); boost = 1; if (petA && (pulseMode === 'ap' || pulseMode === 'thu' || pulseMode === 'hoa')) petA.fx(pulseMode === 'ap' ? 'warm' : 'hop'); }
}

/* ---------- vẽ mỗi khung hình ---------- */
function band(i, y) { const B = BAND[i], off = (T * [3.5, 6, 10][i]) % W; c.drawImage(B.cv, -off, y, W, B.h); c.drawImage(B.cv, W - off, y, W, B.h); }
function ambient(dt) {
  const A = L.amb;
  for (const p of amb) {
    if (A.t === 'dot') {
      p.a += rf(-1.5, 1.5) * dt; p.x += Math.cos(p.a) * 9 * p.v * dt; p.y += (A.rise ? -14 * p.v : Math.sin(p.a) * 7 * p.v) * dt;
      const al = 0.25 + 0.55 * Math.abs(Math.sin(T * 1.4 * p.v + p.p)); c.fillStyle = hexA(A.col, al * 0.25); c.beginPath(); c.arc(p.x, p.y, 3.4 + p.v, 0, TAU); c.fill(); c.fillStyle = hexA(A.col, al); c.beginPath(); c.arc(p.x, p.y, 1 + p.v * 0.5, 0, TAU); c.fill();
    } else if (A.t === 'leaf') {
      p.x += (16 + 14 * p.v) * dt; p.y += (9 + 10 * p.v) * dt; p.r += dt * (1 + p.v);
      c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, 0.45 + 0.4 * Math.sin(T * 3 * p.v + p.p)); c.fillStyle = hexA(A.col, 0.82); c.beginPath(); c.moveTo(-3.6, 0); c.quadraticCurveTo(0, -2.4, 3.6, 0); c.quadraticCurveTo(0, 2.4, -3.6, 0); c.fill(); c.restore();
    } else if (A.t === 'streak') {
      p.x += 60 * dt; p.y += 420 * p.v * dt; c.strokeStyle = hexA(A.col, 0.22); c.lineWidth = 1; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - 2.2, p.y - 14); c.stroke();
    } else {
      const al = Math.max(0, Math.sin(T * p.v + p.p)); if (al < 0.03 && Math.random() < 0.03) { p.x = rf(0, W); p.y = rf(0, H * 0.7); }
      star4(p.x, p.y, 1.7 * al + 0.3, hexA(A.col, 0.75 * al));
    }
    if (p.x > W + 10) p.x = -8; else if (p.x < -10) p.x = W + 8;
    if (p.y > H + 10) p.y = -8; else if (p.y < -10) p.y = H + 8;
  }
}
function birds(dt) {
  craneT -= dt;
  if (craneT <= 0 && !RM) { craneT = rf(20, 38); const y = rf(0.2, 0.42) * H, n = 2 + (Math.random() < 0.5 ? 1 : 0); for (let i = 0; i < n; i++) cranes.push({x: -20 - i * 22, y: y + i * 9 * (i % 2 ? 1 : -1), v: rf(26, 32), p: rf(0, TAU)}); }
  cranes = cranes.filter(k => k.x < W + 30); c.lineCap = 'round'; c.lineWidth = 1.3;
  for (const k of cranes) {
    k.x += k.v * dt; const fl = Math.sin(T * 5 + k.p);
    c.strokeStyle = Math.hypot(k.x - mx, k.y - my) < Rm && L.disc.t !== 'eclipse' ? 'rgba(20,30,38,.85)' : (L.crane || 'rgba(236,232,216,.8)');
    c.beginPath(); c.moveTo(k.x - 7, k.y - fl * 4); c.quadraticCurveTo(k.x - 3, k.y - 1 - fl, k.x, k.y); c.quadraticCurveTo(k.x + 3, k.y - 1 - fl, k.x + 7, k.y - fl * 4); c.stroke();
    c.beginPath(); c.moveTo(k.x - 5, k.y + 1.5); c.lineTo(k.x + 6, k.y + 0.5); c.stroke();
  }
}
function draw(dt) {
  c.setTransform(D, 0, 0, D, 0, 0);
  let sx = 0, sy = 0; if (shake > 0.3) { sx = rf(-shake, shake); sy = rf(-shake, shake); shake *= 0.85; } else shake = 0;
  if (sx || sy) c.translate(sx, sy);
  breath = 0.5 - 0.5 * Math.cos(TAU * (T % CYC) / CYC);
  const near = !!pulseMode && pulses.some(p => p.res == null && Math.abs(T - p.at) <= WIN_G), win = pulseMode ? near : breath > 0.93, k = Math.pow(0.2, dt);
  boost *= k; gust *= Math.pow(0.12, dt); pillar *= Math.pow(0.25, dt); if (!stormOn) eyes *= Math.pow(0.3, dt);
  c.drawImage(BG.cv, 0, 0, W, H);
  if (L.disc.t === 'vortex') vortex();
  for (const s of tw) { c.fillStyle = `rgba(255,255,255,${0.25 + 0.75 * Math.abs(Math.sin(T * s.f + s.p))})`; c.fillRect(s.x, s.y, s.s, s.s); }
  birds(dt);
  band(0, H * 0.62);
  /* hào quang quanh người */
  let g = c.createRadialGradient(mx, my, 2, mx, my, r0 * 1.2 + (r1 - r0) * breath * 0.85); g.addColorStop(0, hexA(AU(), 0.34 + 0.3 * boost)); g.addColorStop(1, hexA(AU(), 0)); c.fillStyle = g; c.beginPath(); c.arc(mx, my, r1 * 1.2, 0, TAU); c.fill();
  /* vòng đích viền vàng quanh vầng sáng, và vòng thổ nạp nở ra theo hơi thở */
  c.strokeStyle = `rgba(217,180,90,${win ? 1 : 0.55})`; c.lineWidth = win ? 2.6 : 1.2; c.beginPath(); c.arc(mx, my, r1, 0, TAU); c.stroke();
  if (win) { c.strokeStyle = 'rgba(240,214,130,.28)'; c.lineWidth = 9; c.beginPath(); c.arc(mx, my, r1, 0, TAU); c.stroke(); }
  c.strokeStyle = `rgba(217,180,90,${win ? 0.95 : 0.5})`; c.lineWidth = 1;
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24 + T * 0.05, q = r1 + (i % 2 ? 5 : 8); c.beginPath(); c.moveTo(mx + Math.cos(a) * (r1 + 2.5), my + Math.sin(a) * (r1 + 2.5)); c.lineTo(mx + Math.cos(a) * q, my + Math.sin(a) * q); c.stroke(); }
  if (!pulseMode) {
    const rr = r0 + (r1 - r0) * breath; c.strokeStyle = hexA(AU(), 0.3); c.lineWidth = 5; c.beginPath(); c.arc(mx, my, rr, 0, TAU); c.stroke();
    c.strokeStyle = `rgba(255,255,255,${0.5 + 0.45 * breath})`; c.lineWidth = 1.6; c.beginPath(); c.arc(mx, my, rr, 0, TAU); c.stroke();
  }
  if (realm >= 4) phantom();
  if (realm >= 7) halo();
  if (path === 'the') flames();
  wisps();
  if (path === 'kiem') swords(); else if (path === 'tran') talismans(); else if (path === 'dan') elixirs(false);
  if (realm >= 9) sashes();
  if (realm >= 5) orbit(false);
  c.drawImage(RK.cv, 0, 0, W, H);
  if (path === 'tran') array();
  if (path === 'dan') cauldron();
  if (realm >= 3) lotus(false);
  hero();
  if (realm >= 3) lotus(true);
  if (path === 'dan') elixirs(true);
  if (realm === 2) core();
  if (realm >= 3) infant();
  if (realm >= 5) orbit(true);
  petDraw(dt);
  battle(dt);
  band(1, H * 0.845); band(2, H * 0.905);
  ambient(dt);
  /* linh khí tụ về */
  const sp = 1 + boost * 3, lim = W * 0.55;
  for (const m of motes) {
    m.r -= (16 + 30 * (1 - m.r / lim)) * m.v * dt * sp; m.a += dt * (0.35 + 26 / Math.max(20, m.r)); if (m.r < 7) spawn(m, true);
    c.fillStyle = hexA(AU(), clamp(1.15 - m.r / lim, 0.12, 0.9)); c.beginPath(); c.arc(mx + Math.cos(m.a) * m.r, my + u + Math.sin(m.a) * m.r * 0.6, m.z, 0, TAU); c.fill();
  }
  sparks = sparks.filter(s => (s.t += dt) < 0.7);
  for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; c.fillStyle = `rgba(240,220,160,${1 - s.t / 0.7})`; c.fillRect(s.x, s.y, 2, 2); }
  rings = rings.filter(q => (q.t += dt) < q.d);
  for (const q of rings) { if (q.t < 0) continue; const t = q.t / q.d; c.strokeStyle = `rgba(240,220,160,${(1 - t) * 0.8})`; c.lineWidth = 2 * (1 - t) + 0.5; c.beginPath(); c.arc(mx, my, q.a + (q.b - q.a) * t, 0, TAU); c.stroke(); }
  if (claws > 0.01) {   // vết vuốt đỏ khi bị yêu thú đánh trúng
    claws -= dt; c.strokeStyle = `rgba(220,70,50,${clamp(claws / 0.4, 0, 1)})`; c.lineWidth = 2.4; c.lineCap = 'round';
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(fx - 2.4 * u + i * 0.9 * u, seatY - 7.2 * u); c.quadraticCurveTo(fx + i * 0.9 * u, seatY - 5 * u, fx + 1.6 * u + i * 0.9 * u, seatY - 1.6 * u); c.stroke(); }
  }
  if (shield > 0.01) {   // hộ thể dựng lên khi đỡ lôi trúng nhịp
    shield -= dt; const a = clamp(shield / 0.5, 0, 1), sr = 6.6 * u, sy = seatY - 3.4 * u;
    const sg = c.createRadialGradient(fx, sy, sr * 0.55, fx, sy, sr); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.85, shieldBig ? `rgba(255,246,200,${0.5 * a})` : `rgba(190,215,255,${0.4 * a})`); sg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = sg; c.beginPath(); c.arc(fx, sy, sr, Math.PI, TAU); c.fill();
    c.strokeStyle = shieldBig ? `rgba(255,236,170,${a})` : `rgba(210,228,255,${0.9 * a})`; c.lineWidth = 2.2; c.beginPath(); c.arc(fx, sy, sr * 0.93, Math.PI * 1.03, Math.PI * 1.97); c.stroke();
  }
  pulseStep();
  if (pillar > 0.02) {   // cột sáng khi lên đại cảnh giới
    c.save(); c.globalCompositeOperation = 'lighter'; const pg = c.createLinearGradient(fx - 4.5 * u, 0, fx + 4.5 * u, 0); pg.addColorStop(0, 'rgba(255,245,210,0)'); pg.addColorStop(0.5, `rgba(255,245,210,${0.6 * Math.min(1, pillar)})`); pg.addColorStop(1, 'rgba(255,245,210,0)');
    c.fillStyle = pg; c.fillRect(fx - 4.5 * u, 0, 9 * u, seatY + u); c.restore();
  }
  storm += ((stormOn ? 1 : 0) - storm) * Math.min(1, dt * 2.5);
  if (storm > 0.01) {
    c.fillStyle = `rgba(4,6,10,${0.5 * storm})`; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) { const x = ((T * (9 + i * 2) + i * 97) % (W + 220)) - 110, y = H * (0.04 + (i % 3) * 0.07); c.save(); c.translate(x, y); c.scale(2.5, 0.7); const sg = c.createRadialGradient(0, 0, 0, 0, 0, 52); sg.addColorStop(0, `rgba(58,52,84,${0.78 * storm})`); sg.addColorStop(1, 'rgba(58,52,84,0)'); c.fillStyle = sg; c.beginPath(); c.arc(0, 0, 52, 0, TAU); c.fill(); c.restore(); }
  }
  if (realm === 8 && !RM) { arcT -= dt; if (arcT <= 0) { arcT = rf(0.9, 2.2); const x0 = rf(0.1, 0.9) * W, pts = [[x0, -4]]; for (let i = 1; i <= 5; i++) pts.push([x0 + rf(-16, 16), H * 0.07 * i]); bolts.push({pts, t: 0.22, thin: 1}); } }
  bolts = bolts.filter(q => (q.t += dt) < 0.42);
  for (const q of bolts) {
    const al = 1 - q.t / 0.42; c.lineJoin = 'round'; c.lineCap = 'round';
    for (const [lw, col] of q.thin ? [[1.2, `rgba(200,215,255,${al * 0.7})`]] : [[9, `rgba(150,175,255,${al * 0.28})`], [4, `rgba(200,215,255,${al * 0.6})`], [1.8, `rgba(255,255,255,${al})`]]) {
      c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); q.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
      if (q.br) { c.beginPath(); q.br.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); }
    }
  }
  c.textAlign = 'center';
  if (cue && win) { c.font = '600 15px "Be Vietnam Pro",system-ui,sans-serif'; c.fillStyle = 'rgba(240,214,130,.98)'; c.lineWidth = 3; c.strokeStyle = 'rgba(6,12,16,.55)'; c.strokeText('Chạm!', mx, my - r1 + 24); c.fillText('Chạm!', mx, my - r1 + 24); }
  floats = floats.filter(f => (f.t += dt) < 1.15);
  for (const f of floats) { const t = f.t / 1.15; c.font = (f.big ? '600 15px' : '500 12px') + ' "Be Vietnam Pro",system-ui,sans-serif'; c.lineWidth = 3; c.strokeStyle = `rgba(6,12,16,${0.55 * (1 - t)})`; c.strokeText(f.s, f.x, f.y - 34 * t); c.fillStyle = f.big ? `rgba(246,222,140,${1 - t})` : `rgba(236,226,200,${0.9 * (1 - t)})`; c.fillText(f.s, f.x, f.y - 34 * t); }
  if (flash > 0.01) { c.fillStyle = `rgba(${flashCol},${flash})`; c.fillRect(-8, -8, W + 16, H + 16); flash *= Math.pow(0.02, dt); }
  if (streak > 0 && T - lastPerf > CYC * 2.2) streak = 0;
}
function frame(ms) {
  requestAnimationFrame(frame);
  const now = ms / 1000, dt = Math.min(0.05, Math.max(0, now - lastF)); lastF = now;
  if (!ready || !active || document.hidden) return;
  T += dt; draw(dt);
}
cv.addEventListener('pointerdown', () => {
  if (!opt.onTap || !ready) return;
  const now = performance.now(); if (now - lastTap < 100) return; lastTap = now;
  if (pulseMode) { pulseTap(); return; }
  const ph = (T % CYC) / CYC, e = 0.5 - 0.5 * Math.cos(TAU * ph), cyc = Math.floor(T / CYC); let kind = 'tap';
  if (e > 0.93 && used !== cyc) { kind = 'perfect'; used = cyc; streak = T - lastPerf < CYC * 2.2 ? streak + 1 : 1; lastPerf = T; }
  else if (used !== cyc) { if (e > 0.62) kind = ph < 0.5 ? 'early' : 'late'; else { kind = 'off'; streak = 0; } }
  const s = opt.onTap(kind, streak); if (s == null) return;
  floats.push({x: clamp(mx + rf(-34, 34), 50, W - 50), y: my - Rm * 0.62, t: 0, s, big: kind === 'perfect'});
  if (kind === 'perfect') { rings.push({a: r1, b: r1 * 1.3, t: 0, d: 0.6}); burst(mx, my, 14); boost = 1; gust = 1; if (petA && petA.on) petA.fx(petA.state.egg ? 'warm' : 'nod'); } else burst(mx, my, 2);
});
requestAnimationFrame(frame);

return {
  resize,
  setRealm(r) { r = clamp(r | 0, 0, 9); if (r === realm && ready) return; realm = r; L = LOOK[r]; if (ready) build(); },
  storm(on) { stormOn = on; if (on) eyes = 1; },
  bolt(block) {   // block: 0 trúng người, 1 khiên đỡ, 2 khiên đỡ hoàn mỹ, 3 trận pháp nuốt
    const x0 = mx + rf(-W * 0.3, W * 0.3), ty = block ? seatY - 10.2 * u : seatY - 9.6 * u, pts = [[x0, -6]], n = 9;
    if (block) { shield = 0.5; shieldBig = block >= 2; }
    for (let i = 1; i <= n; i++) { const t = i / n; pts.push([x0 + (mx - x0) * t + (i < n ? rf(-1, 1) * 20 * (1 - t * 0.5) : 0), ty * t]); }
    const k = 3 + (Math.random() * 3 | 0), br = [pts[k]]; for (let i = 1; i <= 3; i++) br.push([pts[k][0] + (x0 < mx ? -1 : 1) * i * rf(10, 22), pts[k][1] + i * rf(10, 20)]);
    bolts.push({pts, br, t: 0}); flashCol = '215,225,255'; flash = RM ? 0.12 : block ? 0.3 : 0.55; shake = RM ? 0 : block ? 3 : 7; burst(mx, block ? ty : seatY - 6 * u, 16, true); gust = 1; eyes = 1;
  },
  breakFx(big) {
    flashCol = '255,240,200'; flash = RM ? 0.12 : big ? 0.6 : 0.3; boost = 1; gust = 1; eyes = 1.6; if (big) pillar = 2.2; burst(mx, my, big ? 46 : 18, true);
    [0, 0.16, 0.32].forEach(d => rings.push({a: r0, b: W * 0.75, t: -d, d: 1.1}));
    const el = opt.titleEl; if (el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  },
  failFx() { flashCol = '184,55,31'; flash = RM ? 0.1 : 0.3; shake = RM ? 0 : 5; },
  fight(o) { if (!ready || RM) return; foe = {type: o.type || 'b', boss: !!o.boss, win: !!o.win, t: 0, col: ZCOL[(o.zone || 0) % ZCOL.length]}; slashes = []; if (petA && o.lt) petA.fx(o.lt === 'ho' ? 'lunge' : o.lt === 'quy' ? 'brace' : 'bless'); },
  /* linh thú: {k: 'ho' | 'quy' | 'loc', st: 0..3, egg, warm: 0..1, hurt, sleep} hoặc null; petFx(tên) cho nó một cử động (hop, love, eat, guard, evolve, hatch, gift) */
  set pet(v) { if (!petA) return; const was = petA.on; petA.set(v); if (ready && was !== petA.on) paintRock(); },
  petFx(name) { if (petA) petA.fx(name); },
  get streak() { return streak; },
  set active(v) { active = v; },
  set cue(v) { cue = !!v; },
  set aura(v) { aura = v || null; },
  set path(v) { const was = path; path = v || null; if (ready && petA && petA.on && (was === 'dan') !== (path === 'dan')) paintRock(); },
  /* n vòng thu về, cách nhau gap giây, mỗi vòng bay dur giây; xong thì gọi cb([0 hụt | 1 trúng | 2 hoàn mỹ, ...]) */
  pulse(mode, n, gap, dur, cb) { pulses = []; for (let i = 0; i < n; i++) pulses.push({at: T + dur + 0.25 + (Array.isArray(gap) ? gap[i] : i * gap), dur, res: null}); pulseMode = mode; pulseCb = cb; },   // gap: khoảng đều, hoặc mảng thời điểm của từng vòng
  cancelPulse() { pulseMode = null; pulseCb = null; pulses = []; },
  get busy() { return !!pulseMode; },
  debug: {set time(v) { T = v; }, look: LOOK, get pulse() { const p = pulses.find(q => q.res == null); return pulseMode ? {mode: pulseMode, eta: p ? p.at - T : null, left: pulses.filter(q => q.res == null).length} : null; }}
};
}
