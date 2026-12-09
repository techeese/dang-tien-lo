/* Đăng Tiên Lộ · truyện mở đầu (bản 0.10). Các khung tranh vẽ bằng nét và mảng màu trên Canvas 2D, lối mực nho pha màu như cảnh game. Không dùng tệp hình nào.
   Comic.paint(c, id, w, h, t, d): vẽ khung id lên ngữ cảnh c cỡ w×h (điểm CSS). t là giây kể từ lúc khung hiện ra (mưa rơi, lửa cháy);
   d là dữ liệu của người chơi: {name: đạo hiệu, names: mười hai cái tên cùng lứa, past: tên các đời trước}.
   Mọi khung vẽ trong hệ 100 đơn vị bề ngang; bề cao theo tỷ lệ khung, nên màn hình nào cũng phủ kín. */
const Comic = (() => {
  'use strict';
  const TAU = Math.PI * 2, INK = '#0a1016';
  const rng = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = t => t * t * (3 - 2 * t);
  function noise1(seed) { const r = rng(seed), v = []; for (let i = 0; i < 64; i++) v.push(r()); return x => { const i = Math.floor(x), f = x - i; return lerp(v[((i % 64) + 64) % 64], v[(((i + 1) % 64) + 64) % 64], ease(f)); }; }
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  function glow(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.45, rgba(col, a * 0.35)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  function poly(c, pts, fill, stroke, lw) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 0.4; c.stroke(); } }
  function path(c, d, fill, stroke, lw) { const p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 0.4; c.stroke(p); } }
  function vgrad(c, y0, y1, stops) { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(s[0], s[1])); return g; }

  /* Dãy núi: một đường đỉnh từ nhiễu, tô nhạt dần xuống chân như mực loang, viền một nét mảnh trên đỉnh, thêm vài nét sổ */
  function ridge(c, o) {
    const n = noise1(o.seed), n2 = noise1(o.seed + 11), pts = [];
    for (let x = -4; x <= 104; x += 1) { const k = x * o.freq; let y = o.y - o.amp * (n(k) * 0.62 + n2(k * 2.6) * 0.26 + n(k * 6.3 + 3) * 0.12 - 0.4); if (o.shape) y += o.shape(x); pts.push([x, y]); }
    c.beginPath(); c.moveTo(-4, o.H + 2); for (const p of pts) c.lineTo(p[0], p[1]); c.lineTo(104, o.H + 2); c.closePath();
    c.fillStyle = vgrad(c, o.y - o.amp * 0.7, o.y + (o.fade || o.amp), [[0, o.top], [1, o.bot]]); c.fill();
    if (o.line) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = o.line; c.lineWidth = o.lw || 0.3; c.lineJoin = 'round'; c.stroke(); }
    if (o.tex) { const r = rng(o.seed + 5); c.strokeStyle = o.tex; c.lineWidth = 0.22; c.lineCap = 'round'; for (let i = 4; i < pts.length - 4; i += 2 + Math.floor(r() * 3)) { const p = pts[i], q = pts[i - 1]; if (p[1] > q[1]) continue; const L = (2 + r() * 5) * o.amp / 20; c.beginPath(); c.moveTo(p[0], p[1] + 0.4); c.quadraticCurveTo(p[0] + 0.8, p[1] + L * 0.5, p[0] + 0.3 + r() * 1.4, p[1] + L); c.stroke(); } }
    return pts;
  }
  /* Mưa: hai lớp nét xiên trôi theo thời gian; clip sẵn trước khi gọi nếu chỉ muốn mưa ở một vùng */
  function rain(c, t, H, o) {
    const r = rng(o.seed || 9), n = o.n || 90, dx = o.dx == null ? -5 : o.dx, len = o.len || 9, sp = o.speed || 95;
    c.lineCap = 'round'; c.strokeStyle = o.col || 'rgba(190,215,235,.32)'; c.lineWidth = o.lw || 0.18;
    for (let i = 0; i < n; i++) { const x0 = r() * 130 - 10, ph = r() * (H + 40), k = 0.7 + r() * 0.6, y = ((ph + t * sp * k) % (H + 40)) - 20, x = x0 + dx * (y / len) * 0.22; c.globalAlpha = 0.45 + r() * 0.55; c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx * 0.22 * k, y + len * k); c.stroke(); }
    c.globalAlpha = 1;
  }
  let GRAIN = null;
  function grainTile() { grain(null); return GRAIN; }   // tấm nhiễu 96×96 để trang web tự lát bằng CSS (đỡ phải vẽ lại mỗi khung hình)
  function grain(c, W, H, a) {   // hạt giấy: một tấm nhiễu nhỏ lát lại, cho mảng màu bớt phẳng
    if (!GRAIN && typeof document !== 'undefined') { GRAIN = document.createElement('canvas'); GRAIN.width = GRAIN.height = 96; const g = GRAIN.getContext('2d'), im = g.createImageData(96, 96), r = rng(77); for (let i = 0; i < im.data.length; i += 4) { const v = r() < 0.5 ? 255 : 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = Math.floor(r() * 26); } g.putImageData(im, 0, 0); }
    if (!GRAIN || !c) return; c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'overlay'; c.fillStyle = c.createPattern(GRAIN, 'repeat'); c.scale(0.22, 0.22); c.fillRect(0, 0, W / 0.22, H / 0.22); c.restore();
  }
  function vignette(c, W, H, a) { const g = c.createRadialGradient(W / 2, H * 0.52, H * 0.28, W / 2, H * 0.52, H * 0.82); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(2,6,10,${a})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }

  /* Nhà mái cong: thân tối, mái ngói có vài nét sổ, cửa sổ sáng đèn */
  function house(c, x, y, w, o) {
    const h = w * 0.42, rh = w * 0.34, lit = o && o.lit, dark = (o && o.dark) || '#0c1721', roof = (o && o.roof) || '#101d29';
    c.fillStyle = dark; c.fillRect(x - w * 0.42, y - h, w * 0.84, h);
    c.beginPath(); c.moveTo(x - w * 0.62, y - h + rh * 0.08); c.quadraticCurveTo(x - w * 0.34, y - h - rh * 0.3, x - w * 0.16, y - h - rh); c.lineTo(x + w * 0.16, y - h - rh); c.quadraticCurveTo(x + w * 0.34, y - h - rh * 0.3, x + w * 0.62, y - h + rh * 0.08); c.quadraticCurveTo(x, y - h - rh * 0.1, x - w * 0.62, y - h + rh * 0.08); c.closePath();
    c.fillStyle = roof; c.fill(); c.strokeStyle = 'rgba(150,180,200,.22)'; c.lineWidth = 0.22; c.stroke();
    c.strokeStyle = 'rgba(150,180,200,.1)'; c.lineWidth = 0.16; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(x + i * w * 0.05, y - h - rh * 0.95); c.quadraticCurveTo(x + i * w * 0.11, y - h - rh * 0.4, x + i * w * 0.16, y - h); c.stroke(); }
    if (lit) { const wx = x + (o.wx || 0) * w, wy = y - h * 0.62, ww = w * 0.16, wh = h * 0.36, f = o.flick || 1; glow(c, wx, wy + wh / 2, w * 0.5, '#ffb65a', 0.26 * f); c.fillStyle = rgba('#ffd28a', 0.92 * f); c.fillRect(wx - ww / 2, wy, ww, wh); c.strokeStyle = 'rgba(70,40,14,.8)'; c.lineWidth = 0.18; c.strokeRect(wx - ww / 2, wy, ww, wh); c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx, wy + wh); c.moveTo(wx - ww / 2, wy + wh / 2); c.lineTo(wx + ww / 2, wy + wh / 2); c.stroke(); }
  }
  /* Ngọn đèn đồng: quai, chóp, lồng bốn trụ, lửa đứng yên, tua dưới đáy. (x, y) là đỉnh quai, s là bề cao thân đèn */
  function lamp(c, x, y, s, o) {
    const a = (o && o.a) == null ? 1 : o.a, w = s * 0.62, top = y + s * 0.42, bot = top + s;
    if (!(o && o.noGlow)) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, top + s * 0.5, s * ((o && o.r) || 4.2), '#ffb04a', 0.5 * a); glow(c, x, top + s * 0.5, s * 1.5, '#ffe2a0', 0.75 * a); c.restore(); }
    c.strokeStyle = '#3a2a12'; c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(x - w * 0.34, top); c.quadraticCurveTo(x, y - s * 0.12, x + w * 0.34, top); c.stroke();   // quai
    poly(c, [[x - w * 0.62, top + s * 0.1], [x - w * 0.2, top - s * 0.12], [x + w * 0.2, top - s * 0.12], [x + w * 0.62, top + s * 0.1]], '#8a6628', '#2c1f0c', s * 0.05);   // chóp
    c.fillStyle = vgrad(c, top, bot, [[0, '#fff3c4'], [0.55, '#ffc65a'], [1, '#f08a2a']]); c.fillRect(x - w * 0.42, top + s * 0.1, w * 0.84, s * 0.78);   // lồng sáng
    c.fillStyle = '#fffbe6'; c.beginPath(); c.ellipse(x, top + s * 0.58, w * 0.11, s * 0.2, 0, 0, TAU); c.fill();   // lửa, không lay
    c.strokeStyle = '#2c1f0c'; c.lineWidth = s * 0.06; for (const k of [-0.42, -0.14, 0.14, 0.42]) { c.beginPath(); c.moveTo(x + w * k, top + s * 0.1); c.lineTo(x + w * k, top + s * 0.88); c.stroke(); }
    poly(c, [[x - w * 0.52, top + s * 0.88], [x + w * 0.52, top + s * 0.88], [x + w * 0.4, bot], [x - w * 0.4, bot]], '#7a5a22', '#2c1f0c', s * 0.05);   // đế
    if (!(o && o.stand)) { c.strokeStyle = '#a8322a'; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(x, bot); c.lineTo(x, bot + s * 0.42); c.stroke(); c.fillStyle = '#a8322a'; c.beginPath(); c.ellipse(x, bot + s * 0.5, s * 0.07, s * 0.13, 0, 0, TAU); c.fill(); }   // tua đỏ, lúc xách tay mới thấy
  }

  /* ---------- Khung 1: đêm mưa, đốm lửa đi xuống núi ---------- */
  function pMua(c, H, t) {
    c.fillStyle = vgrad(c, 0, H, [[0, '#060b13'], [0.42, '#0f2032'], [0.72, '#183248'], [1, '#0d1b28']]); c.fillRect(0, 0, 100, H);
    const r = rng(3); for (let i = 0; i < 9; i++) { const x = r() * 110 - 5, y = 4 + r() * 20, w = 22 + r() * 26; const g = c.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, 'rgba(46,70,94,.5)'); g.addColorStop(1, 'rgba(46,70,94,0)'); c.fillStyle = g; c.save(); c.translate(x, y); c.scale(1, 0.34); c.translate(-x, -y); c.fillRect(x - w, y - w, w * 2, w * 2); c.restore(); }   // mây mưa
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 24, H * 0.13, 26, '#8fb4d8', 0.2); glow(c, 24, H * 0.13, 7, '#cfe2f2', 0.22); c.restore();   // trăng mờ sau mây
    for (let i = 0; i < 5; i++) { const x = 8 + r() * 40, y = H * 0.09 + r() * 9, w = 14 + r() * 14; const g = c.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, 'rgba(10,18,28,.75)'); g.addColorStop(1, 'rgba(10,18,28,0)'); c.fillStyle = g; c.save(); c.translate(x, y); c.scale(1, 0.3); c.translate(-x, -y); c.fillRect(x - w, y - w, w * 2, w * 2); c.restore(); }
    const fl = Math.max(0, Math.sin(t * 0.9 + 1.2) - 0.985) * 60; if (fl > 0) { c.fillStyle = `rgba(170,200,235,${0.1 * fl})`; c.fillRect(0, 0, 100, H); }   // thỉnh thoảng chớp xa
    const bump = (x, m, w, h) => -h * Math.exp(-((x - m) / w) * ((x - m) / w));
    ridge(c, {seed: 2, y: H * 0.33, amp: 7, freq: 0.05, top: '#2c4c68', bot: '#1f3a52', line: 'rgba(175,210,235,.3)', H, tex: 'rgba(8,14,20,.3)', fade: 30, shape: x => bump(x, 16, 8, 13) + bump(x, 30, 5, 7) + bump(x, 66, 6, 19) + bump(x, 79, 9, 11) + bump(x, 97, 6, 8)});
    c.fillStyle = vgrad(c, H * 0.3, H * 0.44, [[0, 'rgba(165,195,215,0)'], [0.6, 'rgba(165,195,215,.17)'], [1, 'rgba(165,195,215,0)']]); c.fillRect(0, H * 0.3, 100, H * 0.14);
    ridge(c, {seed: 21, y: H * 0.42, amp: 9, freq: 0.04, top: '#213d55', bot: '#182f43', line: 'rgba(160,198,225,.26)', H, tex: 'rgba(8,14,20,.35)', fade: 26, shape: x => bump(x, 44, 9, 10) + bump(x, 8, 7, 6)});
    c.fillStyle = vgrad(c, H * 0.36, H * 0.56, [[0, 'rgba(150,185,205,0)'], [0.6, 'rgba(150,185,205,.13)'], [1, 'rgba(150,185,205,0)']]); c.fillRect(0, H * 0.36, 100, H * 0.2);   // sương
    /* núi giữa có con đường mòn vắt xuống: đốm lửa đi trên đó */
    const slope = x => (x - 50) * -0.16;
    ridge(c, {seed: 5, y: H * 0.52, amp: 12, freq: 0.035, top: '#162b3e', bot: '#0f1f2c', line: 'rgba(150,190,215,.32)', H, tex: 'rgba(6,10,16,.5)', shape: slope, fade: 34});
    const P = [[84, H * 0.4], [70, H * 0.47], [78, H * 0.53], [60, H * 0.6], [66, H * 0.66], [46, H * 0.72], [40, H * 0.79]];
    c.strokeStyle = 'rgba(170,195,205,.2)'; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 1; i < P.length; i++) { c.lineWidth = 0.25 + i * 0.16; c.beginPath(); c.moveTo(P[i - 1][0], P[i - 1][1]); c.quadraticCurveTo((P[i - 1][0] + P[i][0]) / 2 + (i % 2 ? 4 : -4), (P[i - 1][1] + P[i][1]) / 2, P[i][0], P[i][1]); c.stroke(); }
    const u = clamp(0.18 + t * 0.016, 0, 0.62) * (P.length - 1), i0 = Math.floor(u), f = u - i0, A = P[i0], B = P[Math.min(P.length - 1, i0 + 1)], mx = (A[0] + B[0]) / 2 + ((i0 + 1) % 2 ? 4 : -4), my = (A[1] + B[1]) / 2;
    const lx = (1 - f) * (1 - f) * A[0] + 2 * f * (1 - f) * mx + f * f * B[0], ly = (1 - f) * (1 - f) * A[1] + 2 * f * (1 - f) * my + f * f * B[1];
    ridge(c, {seed: 14, y: H * 0.8, amp: 9, freq: 0.05, top: '#0e1c28', bot: '#0a141d', line: 'rgba(120,160,185,.22)', H, fade: 14});
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, lx, ly, 13, '#ffab45', 0.42); glow(c, lx, ly, 3.4, '#ffe6a8', 0.95); c.restore();
    c.fillStyle = '#fff6d6'; c.beginPath(); c.arc(lx, ly, 0.55, 0, TAU); c.fill();
    c.fillStyle = 'rgba(8,12,18,.9)'; c.beginPath(); c.ellipse(lx - 0.9, ly - 0.2, 0.5, 1.5, 0, 0, TAU); c.fill(); poly(c, [[lx - 2.1, ly - 1.5], [lx - 0.9, ly - 2.5], [lx + 0.3, ly - 1.5]], 'rgba(8,12,18,.9)');   // bóng người đội nón, rất nhỏ
    /* làng: mấy nếp nhà mái cong, vài ô cửa còn đèn; một gốc cây già bên trái */
    const gy = H * 0.9; c.fillStyle = '#081019'; c.fillRect(0, gy - 1, 100, H);
    const fk = 0.9 + 0.1 * Math.sin(t * 7.3) * Math.sin(t * 2.1);
    house(c, 21, gy - 3.5, 24, {roof: '#0e1a25'}); house(c, 76, gy - 4, 27, {lit: 1, wx: -0.12, flick: fk, roof: '#0f1c28'}); house(c, 97, gy - 1.5, 22, {roof: '#0c1721'});
    house(c, 40, gy + 3, 34, {lit: 1, wx: 0.14, flick: 0.92 + 0.08 * Math.sin(t * 5.1 + 2), roof: '#122231'}); house(c, 5, gy + 4, 28, {roof: '#0d1924'});
    c.strokeStyle = '#060c12'; c.lineCap = 'round'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(58, gy + 4); c.quadraticCurveTo(57, gy - 8, 60, gy - 17); c.stroke(); c.lineWidth = 0.7; for (const [a, b, e, f2] of [[59.2, gy - 11, 64, gy - 19], [58.4, gy - 8, 53, gy - 16], [60, gy - 17, 61, gy - 24]]) { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + e) / 2, b - 2, e, f2); c.stroke(); }
    c.fillStyle = 'rgba(7,13,19,.92)'; for (const [x, y, rr] of [[64, gy - 20, 5], [53, gy - 17, 4.4], [61, gy - 25, 5.2], [57, gy - 21, 4.6]]) { c.beginPath(); c.ellipse(x, y, rr, rr * 0.62, 0, 0, TAU); c.fill(); }
    c.fillStyle = vgrad(c, gy + 2, H, [[0, 'rgba(8,16,24,0)'], [1, 'rgba(4,8,12,.95)']]); c.fillRect(0, gy + 2, 100, H - gy);
    c.save(); c.globalCompositeOperation = 'lighter'; for (const [x, w] of [[44.8, 4], [72.8, 3.2]]) { const g = c.createLinearGradient(0, gy + 3, 0, H); g.addColorStop(0, 'rgba(255,180,90,.2)'); g.addColorStop(1, 'rgba(255,180,90,0)'); c.fillStyle = g; c.fillRect(x - w / 2, gy + 3, w, H - gy); } c.restore();   // ánh đèn loang trên đất ướt
    rain(c, t, H, {seed: 4, n: 70, lw: 0.13, len: 7, col: 'rgba(170,200,225,.26)', speed: 80}); rain(c, t, H, {seed: 8, n: 46, lw: 0.24, len: 12, col: 'rgba(205,225,240,.4)', speed: 120});
  }

  /* ---------- Khung 2: người áo xám dưới hiên, tay xách đèn đồng ---------- */
  function pKhach(c, H, t) {
    c.fillStyle = vgrad(c, 0, H, [[0, '#070d15'], [0.55, '#12273a'], [1, '#0b1722']]); c.fillRect(0, 0, 100, H);
    ridge(c, {seed: 33, y: H * 0.42, amp: 16, freq: 0.05, top: '#1b3348', bot: '#12273a', line: 'rgba(150,190,215,.2)', H, fade: 22});
    c.save(); c.beginPath(); c.rect(36, 0, 64, H); c.clip(); rain(c, t, H, {seed: 4, n: 64, lw: 0.14, len: 8, col: 'rgba(170,200,225,.3)', speed: 85}); c.restore();
    const fy = H * 0.86;   // mép thềm
    /* sân đá ướt và thềm */
    c.fillStyle = vgrad(c, fy - 8, H, [[0, '#0d1a26'], [1, '#060b11']]); c.fillRect(0, fy - 8, 100, H);
    c.strokeStyle = 'rgba(140,175,200,.13)'; c.lineWidth = 0.2; for (let i = 0; i < 6; i++) { const y = fy - 6 + i * i * 0.9; c.beginPath(); c.moveTo(0, y); c.lineTo(100, y - 1.2); c.stroke(); }
    for (let i = -2; i < 9; i++) { c.beginPath(); c.moveTo(50 + (i - 3) * 9, fy - 6); c.lineTo(50 + (i - 3) * 22, H + 2); c.stroke(); }
    /* vách nhà bên trái, khung cửa sáng, bóng một đứa trẻ búi tóc đứng nép trong cửa */
    c.fillStyle = vgrad(c, 0, fy, [[0, '#17130f'], [1, '#221b15']]); c.fillRect(0, H * 0.16, 33, fy - H * 0.16 - 4);
    c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 0.25; for (let i = 0; i < 9; i++) { const x = i * 4.1 + 0.6; c.beginPath(); c.moveTo(x, H * 0.16); c.lineTo(x, fy - 4); c.stroke(); }
    c.strokeStyle = 'rgba(255,200,140,.05)'; for (let i = 0; i < 9; i++) { const x = i * 4.1 + 1; c.beginPath(); c.moveTo(x, H * 0.16); c.lineTo(x, fy - 4); c.stroke(); }
    const dx0 = 7, dx1 = 26, dy0 = H * 0.34, dy1 = fy - 4, fk = 0.86 + 0.14 * Math.sin(t * 8.1) * Math.sin(t * 2.7 + 1);
    const dg = c.createRadialGradient(15, (dy0 + dy1) / 2 + 6, 1, 15, (dy0 + dy1) / 2, 34); dg.addColorStop(0, rgba('#ffcf80', 0.98 * fk)); dg.addColorStop(0.5, rgba('#d98a3a', 0.9 * fk)); dg.addColorStop(1, '#4a2a12'); c.fillStyle = dg; c.fillRect(dx0, dy0, dx1 - dx0, dy1 - dy0);
    { const kx = 17.5, hy2 = dy0 + (dy1 - dy0) * 0.3, sy = hy2 + 4.6;   // đứa trẻ mười sáu tuổi, búi tóc, một tay vịn khung cửa
      c.fillStyle = '#140d08'; c.beginPath(); c.ellipse(kx, hy2, 2.5, 2.9, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(kx + 0.2, hy2 - 3.3, 1.25, 1.15, 0, 0, TAU); c.fill();
      path(c, `M${kx - 1.1} ${hy2 + 2.3}L${kx + 1.1} ${hy2 + 2.3}L${kx + 1.4} ${sy}C${kx + 4.6} ${sy + 0.6} ${kx + 5.8} ${sy + 2.6} ${kx + 6} ${sy + 7}L${kx + 5.4} ${dy1}L${kx - 5.2} ${dy1}L${kx - 5.8} ${sy + 7}C${kx - 5.6} ${sy + 2.6} ${kx - 4.4} ${sy + 0.6} ${kx - 1.4} ${sy}Z`, '#140d08');
      path(c, `M${kx + 4.6} ${sy + 3}C${kx + 6.8} ${sy + 4} ${kx + 8} ${sy + 7} ${dx1 + 0.2} ${sy + 9.5}L${dx1 + 0.2} ${sy + 12}C${kx + 7} ${sy + 11} ${kx + 5.6} ${sy + 9} ${kx + 4.4} ${sy + 8}Z`, '#140d08'); }
    c.fillStyle = '#0d0906'; c.fillRect(dx0 - 1.6, dy0 - 1.6, 1.6, dy1 - dy0 + 1.6); c.fillRect(dx1, dy0 - 1.6, 1.6, dy1 - dy0 + 1.6); c.fillRect(dx0 - 1.6, dy0 - 1.8, dx1 - dx0 + 3.2, 1.8);
    c.strokeStyle = '#2a1c12'; c.lineWidth = 0.22; c.beginPath(); c.moveTo(29.6, dy0 + 2); c.lineTo(29.6, dy0 + 21); c.stroke(); for (let i = 0; i < 9; i++) { const y = dy0 + 4 + i * 2, sd = i % 2 ? 1 : -1; c.fillStyle = i % 3 === 0 ? '#8a2a1c' : '#b03a22'; c.beginPath(); c.ellipse(29.6 + sd * 0.9, y, 0.5, 1.25, sd * 0.5, 0, TAU); c.fill(); }   // xâu ớt khô treo cạnh cửa
    c.save(); c.globalCompositeOperation = 'lighter'; const pg = c.createLinearGradient(dx1, 0, 64, 0); pg.addColorStop(0, rgba('#ffb45a', 0.2 * fk)); pg.addColorStop(1, 'rgba(255,180,90,0)'); c.fillStyle = pg; poly(c, [[dx0, dy1], [dx1, dy1], [70, H], [0, H]], pg); c.restore();   // ánh cửa hắt ra thềm
    /* mái hiên: một mép ngói vắt ngang phía trên, nước nhỏ giọt */
    poly(c, [[-2, H * 0.06], [80, H * 0.185], [80, H * 0.235], [-2, H * 0.17]], '#0a1118');
    for (let i = 0; i < 17; i++) { const x = i * 5 - 1, y = H * 0.17 + i * 5 * (H * 0.065 / 82); c.fillStyle = '#0d1620'; c.beginPath(); c.ellipse(x + 2.5, y + 0.9, 2.6, 1.5, 0.08, 0, Math.PI); c.fill(); c.strokeStyle = 'rgba(150,185,210,.22)'; c.lineWidth = 0.16; c.beginPath(); c.ellipse(x + 2.5, y + 0.9, 2.6, 1.5, 0.08, 0.2, Math.PI - 0.2); c.stroke(); }
    c.strokeStyle = 'rgba(200,222,240,.42)'; c.lineWidth = 0.16; c.lineCap = 'round'; const dr = rng(12); for (let i = 0; i < 16; i++) { const x = 3 + i * 5 + dr() * 1.6, y0 = H * 0.2 + i * 5 * (H * 0.065 / 82), ph = dr(), u = (t * (0.9 + dr() * 0.5) + ph) % 1, y = y0 + u * u * (fy - y0); c.globalAlpha = 0.9 - u * 0.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 2.2 + u * 2.5); c.stroke(); } c.globalAlpha = 1;
    /* người áo xám: nón lá che nửa mặt, áo dài tới gót, tay phải xách đèn */
    const X = 60, top = H * 0.3, sh = top + H * 0.165, hem = fy + 1.5, LX = X + 16.5, LY = sh + (hem - sh) * 0.5;
    c.save(); c.globalCompositeOperation = 'lighter'; const lg = c.createRadialGradient(LX, hem + 1, 0, LX, hem + 1, 30); lg.addColorStop(0, 'rgba(255,176,74,.34)'); lg.addColorStop(1, 'rgba(255,176,74,0)'); c.fillStyle = lg; c.save(); c.translate(LX, hem + 1); c.scale(1, 0.26); c.translate(-LX, -hem - 1); c.fillRect(LX - 30, hem - 29, 60, 60); c.restore(); c.restore();   // vũng sáng dưới chân đèn
    c.fillStyle = 'rgba(3,6,10,.55)'; c.beginPath(); c.ellipse(X - 3, hem + 0.6, 15, 2.1, 0, 0, TAU); c.fill();
    const body = `M${X - 9.5} ${sh}C${X - 12.5} ${sh + 10} ${X - 13.5} ${sh + 30} ${X - 14.5} ${hem - 1}C${X - 8} ${hem + 1.4} ${X + 6} ${hem + 1.6} ${X + 13.5} ${hem - 0.6}C${X + 12.5} ${sh + 30} ${X + 11.5} ${sh + 10} ${X + 9.5} ${sh}C${X + 4} ${sh - 2.6} ${X - 4} ${sh - 2.6} ${X - 9.5} ${sh}Z`;
    path(c, body, '#6f7b84'); c.save(); c.clip(new Path2D(body));
    c.fillStyle = vgrad(c, sh, hem, [[0, 'rgba(20,28,36,0)'], [0.75, 'rgba(20,28,36,.25)'], [1, 'rgba(10,16,22,.6)']]); c.fillRect(X - 20, sh - 4, 40, hem - sh + 8);   // gấu áo sẫm nước mưa
    const sg = c.createLinearGradient(X - 15, 0, X + 14, 0); sg.addColorStop(0, 'rgba(14,22,30,.62)'); sg.addColorStop(0.55, 'rgba(14,22,30,.16)'); sg.addColorStop(1, 'rgba(14,22,30,0)'); c.fillStyle = sg; c.fillRect(X - 20, sh - 4, 40, hem - sh + 8);   // nửa khuất sáng
    c.globalCompositeOperation = 'lighter'; const wg = c.createRadialGradient(LX, LY + 8, 0, LX, LY + 8, 26); wg.addColorStop(0, 'rgba(255,170,70,.6)'); wg.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = wg; c.fillRect(X - 20, sh - 4, 40, hem - sh + 8); c.globalCompositeOperation = 'source-over';   // đèn hắt lên vạt áo
    c.strokeStyle = 'rgba(12,18,24,.55)'; c.lineWidth = 0.3; c.lineCap = 'round'; for (const [a, b, e] of [[-4.5, 4, -8.5], [-0.5, 5, -1.8], [3.5, 4, 5.2], [7, 12, 9.8], [-7.5, 14, -11.5]]) { c.beginPath(); c.moveTo(X + a, sh + (hem - sh) * 0.3 + b); c.quadraticCurveTo(X + (a + e) / 2 - 0.6, (sh + hem) / 2 + 8, X + e, hem - 0.6); c.stroke(); }
    c.restore(); path(c, body, null, INK, 0.5);
    path(c, `M${X - 10} ${sh + (hem - sh) * 0.29}C${X - 3} ${sh + (hem - sh) * 0.325} ${X + 4} ${sh + (hem - sh) * 0.325} ${X + 10.5} ${sh + (hem - sh) * 0.285}L${X + 10.7} ${sh + (hem - sh) * 0.335}C${X + 4} ${sh + (hem - sh) * 0.375} ${X - 3} ${sh + (hem - sh) * 0.375} ${X - 10.2} ${sh + (hem - sh) * 0.34}Z`, '#3c464e', INK, 0.3);   // đai lưng
    poly(c, [[X - 7.4, sh + (hem - sh) * 0.25], [X - 3.2, sh + (hem - sh) * 0.262], [X - 3.6, sh + (hem - sh) * 0.36], [X - 7.8, sh + (hem - sh) * 0.348]], '#274a6b', INK, 0.3); c.fillStyle = '#e9e2cf'; c.fillRect(X - 6.9, sh + (hem - sh) * 0.268, 1.1, (hem - sh) * 0.07);   // quyển sách bìa lam giắt ở đai
    /* tay áo trái buông; tay phải đưa ra xách đèn */
    path(c, `M${X - 9.5} ${sh}C${X - 13.5} ${sh + 4} ${X - 16.5} ${sh + 16} ${X - 16} ${LY + 4}C${X - 14} ${LY + 6.5} ${X - 10.5} ${LY + 6} ${X - 9.2} ${LY + 3.5}C${X - 9.6} ${sh + 16} ${X - 8.6} ${sh + 7} ${X - 7} ${sh + 2.5}Z`, '#56626b', INK, 0.45);
    const arm = `M${X + 9.5} ${sh}C${X + 13.5} ${sh + 3} ${X + 18.5} ${sh + 12} ${LX + 1.6} ${LY - 1}C${LX + 1.8} ${LY + 4} ${LX - 3} ${LY + 5.5} ${LX - 5.4} ${LY + 2.5}C${X + 10} ${sh + 16} ${X + 8.5} ${sh + 8} ${X + 7} ${sh + 3}Z`;
    path(c, arm, '#7e8a92'); c.save(); c.clip(new Path2D(arm)); c.globalCompositeOperation = 'lighter'; const ag = c.createRadialGradient(LX, LY + 9, 0, LX, LY + 9, 15); ag.addColorStop(0, 'rgba(255,176,80,.75)'); ag.addColorStop(1, 'rgba(255,176,80,0)'); c.fillStyle = ag; c.fillRect(X, sh - 2, 30, 40); c.restore(); path(c, arm, null, INK, 0.45);
    c.fillStyle = '#d9c2a4'; c.beginPath(); c.ellipse(LX - 0.4, LY + 3.7, 1.5, 1.25, 0.3, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.3; c.stroke();   // bàn tay
    /* cổ áo, cằm, nón */
    poly(c, [[X - 4.2, sh - 1.6], [X, sh + 4.4], [X + 4.2, sh - 1.6], [X + 2.4, sh - 2.6], [X, sh + 1.2], [X - 2.4, sh - 2.6]], '#e6e0d2', INK, 0.28);
    const hy = top + H * 0.092;   // vành nón
    path(c, `M${X - 4.2} ${hy - 0.5}C${X - 4.4} ${hy + 4} ${X - 2.6} ${sh - 1.4} ${X} ${sh - 0.6}C${X + 2.6} ${sh - 1.4} ${X + 4.4} ${hy + 4} ${X + 4.2} ${hy - 0.5}Z`, '#c9b196', INK, 0.3);
    c.fillStyle = vgrad(c, hy - 1, sh - 1, [[0, 'rgba(6,10,14,.96)'], [0.5, 'rgba(6,10,14,.7)'], [1, 'rgba(6,10,14,.05)']]); c.fillRect(X - 5, hy - 1, 10, sh - hy);   // bóng vành nón che mắt
    c.strokeStyle = 'rgba(40,22,14,.8)'; c.lineWidth = 0.26; c.beginPath(); c.moveTo(X - 1.3, sh - 3.6); c.quadraticCurveTo(X, sh - 3.3, X + 1.4, sh - 3.7); c.stroke();   // khóe miệng, không cười không buồn
    const hat = `M${X - 15.5} ${hy + 0.4}C${X - 9} ${hy - 4.5} ${X - 3} ${top + 1} ${X} ${top}C${X + 3} ${top + 1} ${X + 9} ${hy - 4.5} ${X + 15.5} ${hy + 0.4}C${X + 9} ${hy + 3.3} ${X - 9} ${hy + 3.3} ${X - 15.5} ${hy + 0.4}Z`;
    path(c, hat, '#8f7f58'); c.save(); c.clip(new Path2D(hat));
    const hg = c.createLinearGradient(X - 16, 0, X + 16, 0); hg.addColorStop(0, 'rgba(10,16,22,.7)'); hg.addColorStop(0.6, 'rgba(10,16,22,.25)'); hg.addColorStop(1, 'rgba(255,190,110,.28)'); c.fillStyle = hg; c.fillRect(X - 17, top - 1, 34, 20);
    c.strokeStyle = 'rgba(30,24,12,.5)'; c.lineWidth = 0.2; for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(X, top); c.quadraticCurveTo(X + i * 1.3, hy - 3, X + i * 2.6, hy + 3); c.stroke(); }
    for (const k of [0.35, 0.62, 0.86]) { c.beginPath(); c.ellipse(X, top + (hy - top) * k + 1.4 * k, 15.5 * k, 3 * k, 0, 0, Math.PI); c.stroke(); }
    c.restore(); path(c, hat, null, INK, 0.5);
    c.strokeStyle = 'rgba(205,225,240,.5)'; c.lineWidth = 0.16; for (const [a, ph] of [[-15, 0.1], [-9.5, 0.55], [-3, 0.3], [5.5, 0.8], [12, 0.45], [15, 0.7]]) { const u = (t * 1.1 + ph) % 1, y = hy + 1.6 + (Math.abs(a) < 10 ? 1.2 : 0) + u * u * 9; c.globalAlpha = 0.85 - u * 0.6; c.beginPath(); c.moveTo(X + a, y); c.lineTo(X + a, y + 1.6 + u * 1.5); c.stroke(); } c.globalAlpha = 1;   // nước chảy khỏi vành nón
    lamp(c, LX, LY + 4.2, 8.2, {r: 4.6});
    c.save(); c.beginPath(); c.rect(76, 0, 24, H); c.clip(); rain(c, t, H, {seed: 8, n: 26, lw: 0.26, len: 13, col: 'rgba(210,228,242,.42)', speed: 125}); c.restore();
  }

  /* ---------- Khung 3: quyển sách trên bàn, bàn tay áo xám đẩy sang ---------- */
  function pSach(c, H, t, d) {
    const fk = 0.9 + 0.1 * Math.sin(t * 6.3) * Math.sin(t * 2.3 + 0.7), ty = H * 0.46;   // ty: mép xa của mặt bàn
    c.fillStyle = vgrad(c, 0, ty, [[0, '#0d0a08'], [1, '#1d1610']]); c.fillRect(0, 0, 100, ty + 1);
    c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 0.3; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(i * 9 + 2, 0); c.lineTo(i * 9 + 2, ty); c.stroke(); }
    /* cửa sổ song gỗ, ngoài kia vẫn mưa */
    const wx = 8, wy = H * 0.07, ww = 30, wh = H * 0.24; c.fillStyle = vgrad(c, wy, wy + wh, [[0, '#0d1c2b'], [1, '#17334a']]); c.fillRect(wx, wy, ww, wh);
    c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip(); rain(c, t, H, {seed: 4, n: 60, lw: 0.16, len: 8, col: 'rgba(180,208,230,.4)', speed: 85}); c.restore();
    c.strokeStyle = '#0a0705'; c.lineWidth = 1.1; c.strokeRect(wx, wy, ww, wh); c.lineWidth = 0.7; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(wx + i * ww / 5, wy); c.lineTo(wx + i * ww / 5, wy + wh); c.stroke(); } c.beginPath(); c.moveTo(wx, wy + wh * 0.5); c.lineTo(wx + ww, wy + wh * 0.5); c.stroke();
    /* mặt bàn gỗ: sáng quanh đèn, tối dần ra mép */
    poly(c, [[-4, ty], [104, ty], [112, H + 2], [-12, H + 2]], '#3b2a1b');
    c.save(); c.beginPath(); c.moveTo(-4, ty); c.lineTo(104, ty); c.lineTo(112, H + 2); c.lineTo(-12, H + 2); c.closePath(); c.clip();
    c.strokeStyle = 'rgba(16,9,4,.5)'; c.lineWidth = 0.28; const gr = rng(71); for (let i = 0; i < 26; i++) { const x0 = -10 + i * 4.8 + gr() * 2; c.beginPath(); c.moveTo(50 + (x0 - 50) * 0.86, ty); c.bezierCurveTo(50 + (x0 - 50) * 0.95 + gr() * 2 - 1, ty + (H - ty) * 0.3, 50 + (x0 - 50) * 1.06 + gr() * 2 - 1, ty + (H - ty) * 0.7, 50 + (x0 - 50) * 1.16, H + 2); c.stroke(); }
    const LX = 27, LB = ty + (H - ty) * 0.33;   // chân đèn
    c.globalCompositeOperation = 'lighter'; const tg = c.createRadialGradient(LX, LB, 0, LX, LB, 62); tg.addColorStop(0, rgba('#ffb45a', 0.62 * fk)); tg.addColorStop(0.5, rgba('#d9781e', 0.2 * fk)); tg.addColorStop(1, 'rgba(217,120,30,0)'); c.fillStyle = tg; c.save(); c.translate(LX, LB); c.scale(1, 0.55); c.translate(-LX, -LB); c.fillRect(LX - 62, LB - 62, 124, 124); c.restore(); c.globalCompositeOperation = 'source-over';
    c.fillStyle = vgrad(c, ty, H, [[0, 'rgba(6,3,1,.35)'], [0.3, 'rgba(6,3,1,0)'], [0.8, 'rgba(6,3,1,.15)'], [1, 'rgba(6,3,1,.6)']]); c.fillRect(-12, ty, 124, H - ty + 2);
    c.restore(); c.strokeStyle = 'rgba(255,200,130,.25)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(-4, ty); c.lineTo(104, ty); c.stroke();
    /* khối trắc linh thạch, còn sáng màu linh căn của ngươi */
    const sx = 55, sy = ty + (H - ty) * 0.17, gc = (d && d.glow) || '#bfe3ff', pu = 0.75 + 0.25 * Math.sin(t * 1.9);
    c.fillStyle = 'rgba(8,4,2,.5)'; c.beginPath(); c.ellipse(sx + 1.5, sy + 4.6, 8, 1.7, 0, 0, TAU); c.fill();
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, sx, sy, 17, gc, 0.42 * pu); c.restore();
    path(c, `M${sx - 6.5} ${sy + 4}C${sx - 8} ${sy - 1} ${sx - 5} ${sy - 6} ${sx - 0.5} ${sy - 6.4}C${sx + 4.5} ${sy - 6.8} ${sx + 7.6} ${sy - 2.4} ${sx + 6.8} ${sy + 3.4}C${sx + 3} ${sy + 5.6} ${sx - 3} ${sy + 5.6} ${sx - 6.5} ${sy + 4}Z`, '#e8eef0', INK, 0.4);
    c.save(); c.clip(new Path2D(`M${sx - 6.5} ${sy + 4}C${sx - 8} ${sy - 1} ${sx - 5} ${sy - 6} ${sx - 0.5} ${sy - 6.4}C${sx + 4.5} ${sy - 6.8} ${sx + 7.6} ${sy - 2.4} ${sx + 6.8} ${sy + 3.4}C${sx + 3} ${sy + 5.6} ${sx - 3} ${sy + 5.6} ${sx - 6.5} ${sy + 4}Z`)); const sg2 = c.createRadialGradient(sx - 1, sy, 0, sx - 1, sy, 9); sg2.addColorStop(0, rgba(gc, 0.85 * pu)); sg2.addColorStop(1, rgba(gc, 0.05)); c.fillStyle = sg2; c.fillRect(sx - 10, sy - 8, 20, 16); c.fillStyle = 'rgba(40,50,60,.28)'; c.fillRect(sx + 1.5, sy - 8, 9, 16); c.restore();
    c.strokeStyle = 'rgba(60,80,95,.5)'; c.lineWidth = 0.2; c.beginPath(); c.moveTo(sx - 3, sy - 3); c.lineTo(sx - 0.6, sy + 0.4); c.lineTo(sx - 2.2, sy + 3); c.moveTo(sx + 2.6, sy - 4.4); c.lineTo(sx + 1.4, sy - 1.2); c.stroke();
    /* quyển sách bìa lam, gáy khâu chỉ, nhãn đề tên sách */
    const bx = 58, by = ty + (H - ty) * 0.66, B = [[bx - 17, by - 14.5], [bx + 13.5, by - 17.5], [bx + 19.5, by + 15], [bx - 13, by + 19.5]];
    poly(c, B.map(p => [p[0] + 1.8, p[1] + 2.2]), 'rgba(5,2,1,.55)');
    poly(c, [[B[3][0], B[3][1]], [B[2][0], B[2][1]], [B[2][0] + 0.5, B[2][1] + 2.4], [B[3][0] + 0.4, B[3][1] + 2.4]], '#d8cfb6', INK, 0.3);   // mép giấy
    for (let i = 1; i < 5; i++) { c.strokeStyle = 'rgba(70,60,40,.4)'; c.lineWidth = 0.14; c.beginPath(); c.moveTo(B[3][0] + 0.1 * i, B[3][1] + 0.5 * i); c.lineTo(B[2][0] + 0.1 * i, B[2][1] + 0.5 * i); c.stroke(); }
    poly(c, B, '#234a6e'); c.save(); c.beginPath(); B.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.clip();
    c.globalCompositeOperation = 'lighter'; const bg = c.createRadialGradient(LX + 6, LB, 0, LX + 6, LB, 48); bg.addColorStop(0, rgba('#ffb870', 0.5 * fk)); bg.addColorStop(1, 'rgba(255,184,112,0)'); c.fillStyle = bg; c.fillRect(bx - 20, by - 20, 44, 44); c.globalCompositeOperation = 'source-over';
    const br = rng(83); c.fillStyle = 'rgba(8,16,26,.2)'; for (let i = 0; i < 60; i++) c.fillRect(bx - 18 + br() * 38, by - 18 + br() * 38, 0.3 + br() * 1.2, 0.2);
    c.restore(); poly(c, B, null, INK, 0.5);
    c.strokeStyle = '#e7dcc2'; c.lineWidth = 0.32; for (let i = 0; i < 5; i++) { const u = 0.1 + i * 0.2, x1 = lerp(B[1][0], B[2][0], u), y1 = lerp(B[1][1], B[2][1], u); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - 3.6, y1 + 0.45); c.stroke(); } c.beginPath(); c.moveTo(lerp(B[1][0], B[2][0], 0.04) - 3.6, lerp(B[1][1], B[2][1], 0.04) + 0.4); c.lineTo(lerp(B[1][0], B[2][0], 0.96) - 3.6, lerp(B[1][1], B[2][1], 0.96) + 0.5); c.stroke();   // chỉ khâu gáy
    c.save(); c.translate(bx - 7.6, by + 1); c.rotate(-0.115); poly(c, [[-5.4, -12.5], [5.4, -12.5], [5.4, 12.5], [-5.4, 12.5]], '#efe6cf', 'rgba(20,14,8,.7)', 0.25);
    c.fillStyle = '#20160e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 3.9px Charm,Georgia,serif'; ['Dẫn', 'Khí', 'Quyết'].forEach((w, i) => c.fillText(w, 0, -7.4 + i * 7.4)); c.restore();
    /* tay áo xám từ mép phải, mấy ngón tay còn đặt trên góc sách */
    const hx = B[1][0] - 2.5, hy = B[1][1] + 6.5;
    const sl = `M108 ${hy - 27}C94 ${hy - 25} 84 ${hy - 17} ${hx + 9} ${hy - 6}C${hx + 7.4} ${hy - 2} ${hx + 9} ${hy + 3.4} ${hx + 12.5} ${hy + 5}C92 ${hy + 9} 100 ${hy + 13} 108 ${hy + 16}Z`;
    path(c, sl, '#6f7b84'); c.save(); c.clip(new Path2D(sl)); c.fillStyle = vgrad(c, hy - 27, hy + 16, [[0, 'rgba(12,18,24,.6)'], [0.5, 'rgba(12,18,24,.1)'], [1, 'rgba(12,18,24,.55)']]); c.fillRect(60, hy - 30, 50, 50);
    c.globalCompositeOperation = 'lighter'; const sg = c.createRadialGradient(LX, LB, 0, LX, LB, 80); sg.addColorStop(0, rgba('#ffb060', 0.5 * fk)); sg.addColorStop(1, 'rgba(255,176,96,0)'); c.fillStyle = sg; c.fillRect(60, hy - 30, 50, 50); c.globalCompositeOperation = 'source-over';
    c.strokeStyle = 'rgba(12,18,24,.5)'; c.lineWidth = 0.3; for (const [a, b, e, f] of [[100, hy - 20, hx + 13, hy - 4], [104, hy - 8, hx + 14, hy + 1.5], [102, hy + 6, hx + 16, hy + 4.4]]) { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + e) / 2, (b + f) / 2 - 2.2, e, f); c.stroke(); }
    c.restore(); path(c, sl, null, INK, 0.5);
    path(c, `M${hx + 10.5} ${hy - 5.4}C${hx + 6} ${hy - 6.4} ${hx + 2} ${hy - 5.6} ${hx - 2.6} ${hy - 3.4}C${hx - 4.2} ${hy - 2.6} ${hx - 3.8} ${hy - 1} ${hx - 2} ${hy - 1.3}L${hx + 1.6} ${hy - 2}C${hx - 1.4} ${hy - 0.6} ${hx - 4.6} ${hy + 1} ${hx - 6} ${hy + 2.2}C${hx - 7} ${hy + 3.4} ${hx - 5.8} ${hy + 4.6} ${hx - 4.2} ${hy + 3.8}L${hx + 1.2} ${hy + 1.4}L${hx - 2.4} ${hy + 4.4}C${hx - 3.2} ${hy + 5.6} ${hx - 1.8} ${hy + 6.6} ${hx - 0.6} ${hy + 5.8}L${hx + 4.4} ${hy + 3}C${hx + 7.6} ${hy + 5.4} ${hx + 10.6} ${hy + 5.6} ${hx + 12.8} ${hy + 4.6}Z`, '#cdb598', INK, 0.4);
    c.fillStyle = 'rgba(6,3,1,.55)'; c.beginPath(); c.ellipse(LX + 0.5, LB + 0.6, 6.6, 1.5, 0, 0, TAU); c.fill();
    lamp(c, LX, LB - 23.2, 16.5, {r: 3.2, a: fk, stand: 1});
  }

  /* ---------- Khung 4: sáng hôm sau, làng không ai nhớ; ô nhỏ: trang cuối dán sáp ---------- */
  function person(c, x, y, s, o) {   // dân làng nhìn từ xa: nón, áo, đòn gánh
    const col = (o && o.col) || '#27343a', hat = (o && o.hat) || '#b8a678';
    c.fillStyle = col; path(c, `M${x - 0.9 * s} ${y}L${x - 1.25 * s} ${y - 4.2 * s}C${x - 1.2 * s} ${y - 5.6 * s} ${x + 1.2 * s} ${y - 5.6 * s} ${x + 1.25 * s} ${y - 4.2 * s}L${x + 0.9 * s} ${y}Z`, col);
    c.beginPath(); c.arc(x, y - 6.1 * s, 0.75 * s, 0, TAU); c.fill();
    poly(c, [[x - 2.3 * s, y - 6.3 * s], [x, y - 7.6 * s], [x + 2.3 * s, y - 6.3 * s]], hat, 'rgba(20,24,24,.6)', 0.14 * s);
    if (o && o.pole) { c.strokeStyle = '#3a2c1c'; c.lineWidth = 0.22 * s; c.beginPath(); c.moveTo(x - 5 * s, y - 4.9 * s); c.quadraticCurveTo(x, y - 5.6 * s, x + 5 * s, y - 4.9 * s); c.stroke(); for (const k of [-1, 1]) { c.strokeStyle = 'rgba(40,32,20,.8)'; c.lineWidth = 0.1 * s; c.beginPath(); c.moveTo(x + k * 4.8 * s, y - 4.9 * s); c.lineTo(x + k * 5.6 * s, y - 1.9 * s); c.moveTo(x + k * 4.8 * s, y - 4.9 * s); c.lineTo(x + k * 4 * s, y - 1.9 * s); c.stroke(); poly(c, [[x + k * 4.8 * s - 1.2 * s, y - 2 * s], [x + k * 4.8 * s + 1.2 * s, y - 2 * s], [x + k * 4.8 * s + 0.85 * s, y - 0.5 * s], [x + k * 4.8 * s - 0.85 * s, y - 0.5 * s]], '#8a744c', 'rgba(30,24,14,.7)', 0.1 * s); } }
  }
  function pSang(c, H, t, d) {
    c.fillStyle = vgrad(c, 0, H * 0.62, [[0, '#9cc3c4'], [0.5, '#d8e2cd'], [1, '#f3e3bd']]); c.fillRect(0, 0, 100, H);
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 76, H * 0.3, 34, '#fff0c0', 0.55); glow(c, 76, H * 0.3, 9, '#fffbe8', 0.8); c.restore();
    const bump = (x, m, w, h) => -h * Math.exp(-((x - m) / w) * ((x - m) / w));
    ridge(c, {seed: 2, y: H * 0.36, amp: 7, freq: 0.05, top: '#9db9bd', bot: '#c8d8cf', line: 'rgba(60,96,104,.25)', H, fade: 22, shape: x => bump(x, 16, 8, 13) + bump(x, 30, 5, 7) + bump(x, 66, 6, 19) + bump(x, 79, 9, 11) + bump(x, 97, 6, 8)});
    ridge(c, {seed: 21, y: H * 0.44, amp: 9, freq: 0.04, top: '#7fa3a4', bot: '#b9cfc4', line: 'rgba(40,80,88,.3)', H, tex: 'rgba(30,60,66,.18)', fade: 20, shape: x => bump(x, 44, 9, 10) + bump(x, 8, 7, 6)});
    for (let i = 0; i < 3; i++) { const x = ((t * (1 + i * 0.4) + i * 41) % 150) - 25, y = H * (0.4 + i * 0.045); const g = c.createRadialGradient(x, y, 0, x, y, 30); g.addColorStop(0, 'rgba(250,250,240,.75)'); g.addColorStop(1, 'rgba(250,250,240,0)'); c.fillStyle = g; c.save(); c.translate(x, y); c.scale(1, 0.2); c.translate(-x, -y); c.fillRect(x - 30, y - 30, 60, 60); c.restore(); }   // sương sớm
    const gy = H * 0.6; c.fillStyle = vgrad(c, gy - 4, H, [[0, '#8b9b7f'], [0.25, '#6f7f68'], [1, '#48574a']]); c.fillRect(0, gy - 4, 100, H);
    house(c, 14, gy + 1, 30, {dark: '#4e493f', roof: '#3b4a4f'}); house(c, 46, gy - 1.5, 24, {dark: '#57524a', roof: '#42525a'}); house(c, 88, gy + 2.5, 34, {dark: '#4a453c', roof: '#37464b'}); house(c, 68, gy - 2.5, 19, {dark: '#5d584f', roof: '#48585f'});
    for (const [x, y] of [[50, gy - 14.5], [14, gy - 15.5]]) for (let i = 0; i < 3; i++) { const u = ((t * 0.16 + i * 0.33) % 1), a = 0.3 * (1 - u); c.fillStyle = `rgba(245,245,238,${a})`; c.beginPath(); c.ellipse(x + Math.sin(u * 5 + i) * 1.6 + u * 4, y - u * 16, 1.4 + u * 3.4, 1.1 + u * 2.4, 0, 0, TAU); c.fill(); }   // khói bếp
    /* đường làng còn đọng nước mưa */
    poly(c, [[30, gy + 2], [58, gy + 2], [84, H + 2], [-6, H + 2]], '#a89f84'); c.fillStyle = vgrad(c, gy, H, [[0, 'rgba(60,54,40,0)'], [1, 'rgba(40,36,26,.4)']]); c.fillRect(0, gy, 100, H);
    for (const [x, y, rx, ry] of [[36, gy + 14, 9, 1.5], [58, gy + 27, 13, 2.3], [24, gy + 38, 14, 2.8]]) { c.fillStyle = 'rgba(214,232,228,.78)'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(60,70,60,.4)'; c.lineWidth = 0.16; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.7)'; const u = (t * 0.5 + x) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.ellipse(x - rx * 0.3, y, rx * 0.3 * u, ry * 0.3 * u, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    const wk = Math.sin(t * 2.2) * 0.25; person(c, 40, gy + 9 + wk * 0.2, 1.05, {pole: 1}); person(c, 56, gy + 5.5, 0.8, {col: '#31403f'}); person(c, 62, gy + 6, 0.62, {col: '#3b4a44', hat: '#c9b98c'}); person(c, 22, gy + 21, 1.55, {pole: 1, col: '#222e33'});
    /* ô nhỏ: hai bàn tay giở tới trang cuối */
    const ix = 49, iy = H * 0.63, iw = 45, ih = H * 0.31;
    c.save(); c.translate(ix + iw / 2, iy + ih / 2); c.rotate(-0.035); c.translate(-iw / 2, -ih / 2);
    c.fillStyle = 'rgba(8,10,10,.4)'; c.fillRect(1.4, 1.6, iw, ih); c.fillStyle = '#2b2118'; c.fillRect(0, 0, iw, ih);
    c.save(); c.beginPath(); c.rect(0, 0, iw, ih); c.clip();
    c.fillStyle = vgrad(c, 0, ih, [[0, '#4a3826'], [1, '#2a1f15']]); c.fillRect(0, 0, iw, ih);
    const px = 6, py = 3.5, pw = iw - 12, ph = ih - 6;   // trang giấy
    poly(c, [[px - 2.5, py + 1.5], [px + pw * 0.5, py - 0.5], [px + pw * 0.5, py + ph + 1], [px - 2.5, py + ph + 2.5]], '#d9cfb4', 'rgba(30,22,12,.7)', 0.25);   // trang trái
    poly(c, [[px + pw * 0.5, py - 0.5], [px + pw + 2.5, py + 1.5], [px + pw + 2.5, py + ph + 2.5], [px + pw * 0.5, py + ph + 1]], '#e9e0c6', 'rgba(30,22,12,.7)', 0.25);   // trang cuối
    c.strokeStyle = 'rgba(40,30,18,.55)'; c.lineWidth = 0.22; const lr = rng(91); for (let col = 0; col < 5; col++) { const x = px + 1 + col * (pw * 0.5 - 3) / 5; c.beginPath(); for (let y = py + 3; y < py + ph - 2; y += 1.5) { c.moveTo(x + lr() * 0.5, y); c.lineTo(x + 1.2 + lr() * 1.4, y + (lr() - 0.5) * 0.7); } c.stroke(); }   // trang trái đầy chữ
    const ex = px + pw + 2.5;   // mép ngoài của trang cuối: dày gấp đôi, trét sáp xám
    poly(c, [[ex, py + 1.5], [ex + 1.5, py + 2.3], [ex + 1.5, py + ph + 3.2], [ex, py + ph + 2.5]], '#cfc5a8', 'rgba(30,22,12,.7)', 0.2);
    const wax = `M${ex - 7.5} ${py + 4}C${ex - 5} ${py + 2.5} ${ex + 0.5} ${py + 3} ${ex + 2} ${py + 6}C${ex + 2.8} ${py + ph * 0.4} ${ex + 1.4} ${py + ph * 0.6} ${ex + 2.2} ${py + ph - 3}C${ex + 0.5} ${py + ph + 1} ${ex - 5.5} ${py + ph + 0.5} ${ex - 7.8} ${py + ph - 2}C${ex - 6.2} ${py + ph * 0.65} ${ex - 8.6} ${py + ph * 0.4} ${ex - 7.5} ${py + 4}Z`;
    path(c, wax, '#8d939a', 'rgba(26,30,34,.8)', 0.25); c.save(); c.clip(new Path2D(wax)); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(ex - 9, py, 3.2, ph + 4); c.fillStyle = 'rgba(20,24,28,.22)'; c.fillRect(ex - 1.5, py, 5, ph + 4);
    c.strokeStyle = 'rgba(40,46,52,.75)'; c.lineWidth = 0.2; for (let i = 1; i <= 5; i++) { c.beginPath(); c.ellipse(ex - 1.2, py + ph * 0.52, i * 0.95, i * 1.3, 0.2, Math.PI * 0.55, Math.PI * 1.45); c.stroke(); } c.restore();   // nửa dấu ngón tay in trên sáp
    for (const k of [0, 1]) { const tx = k ? ex - 3 : px + 2.5, ty2 = py + ph + 0.5, dir = k ? -1 : 1; path(c, `M${tx - 3.4} ${ih + 2}C${tx - 3.6} ${ty2 - 3} ${tx - 2} ${ty2 - 8.5} ${tx + dir * 0.6} ${ty2 - 9}C${tx + dir * 2.6} ${ty2 - 9} ${tx + 3.2} ${ty2 - 4} ${tx + 3.6} ${ih + 2}Z`, '#cdb08e', INK, 0.35); c.strokeStyle = 'rgba(90,60,40,.6)'; c.lineWidth = 0.2; c.beginPath(); c.ellipse(tx + dir * 0.4, ty2 - 7.2, 1.5, 1.1, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }   // hai ngón cái giữ sách
    c.restore(); c.strokeStyle = '#e9dfc4'; c.lineWidth = 0.9; c.strokeRect(0, 0, iw, ih); c.strokeStyle = INK; c.lineWidth = 0.3; c.strokeRect(-0.45, -0.45, iw + 0.9, ih + 0.9);
    c.restore();
  }

  /* ---------- Khung 5: hết mùa đông, đường đá lên núi ---------- */
  function pine(c, x, y, s, col) { c.fillStyle = col; c.fillRect(x - 0.12 * s, y - 1.2 * s, 0.24 * s, 1.3 * s); for (let i = 0; i < 4; i++) { const w = (1.5 - i * 0.3) * s, yy = y - (0.9 + i * 1.0) * s; poly(c, [[x - w, yy], [x, yy - 1.6 * s], [x + w, yy]], col); } }
  function pDuong(c, H, t, d) {
    c.fillStyle = vgrad(c, 0, H, [[0, '#1f4a55'], [0.3, '#5e9796'], [0.52, '#e9d9a8'], [0.7, '#c9d6c2'], [1, '#6c8a82']]); c.fillRect(0, 0, 100, H);
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 50, H * 0.3, 42, '#fff0bd', 0.5); glow(c, 50, H * 0.3, 12, '#fffbe6', 0.6); c.restore();
    const bump = (x, m, w, h) => -h * Math.exp(-((x - m) / w) * ((x - m) / w));
    /* đỉnh xa có cổng đá, nơi con đường mất hút */
    ridge(c, {seed: 7, y: H * 0.36, amp: 5, freq: 0.06, top: '#7fa9a8', bot: '#bcd3c6', line: 'rgba(30,70,78,.3)', H, fade: 16, shape: x => bump(x, 52, 9, 24) + bump(x, 30, 8, 9) + bump(x, 76, 9, 12)});
    c.strokeStyle = 'rgba(28,58,64,.75)'; c.lineWidth = 0.4; c.lineCap = 'butt'; const gx = 52.4, gY = H * 0.36 - 23.6; c.beginPath(); c.moveTo(gx - 1.5, gY + 3.4); c.lineTo(gx - 1.5, gY); c.moveTo(gx + 1.5, gY + 3.4); c.lineTo(gx + 1.5, gY); c.moveTo(gx - 2.3, gY + 0.3); c.lineTo(gx + 2.3, gY + 0.3); c.moveTo(gx - 1.9, gY + 1.2); c.lineTo(gx + 1.9, gY + 1.2); c.stroke();
    const mistBand = (y, a, sp, seed) => { for (let i = 0; i < 5; i++) { const x = ((t * sp + i * 31 + seed) % 160) - 30, w = 30 + (i * 7) % 16; const g = c.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, `rgba(246,246,236,${a})`); g.addColorStop(1, 'rgba(246,246,236,0)'); c.fillStyle = g; c.save(); c.translate(x, y); c.scale(1, 0.2); c.translate(-x, -y); c.fillRect(x - w, y - w, w * 2, w * 2); c.restore(); } };
    mistBand(H * 0.34, 0.8, 1.1, 0);
    ridge(c, {seed: 12, y: H * 0.5, amp: 9, freq: 0.045, top: '#4f8284', bot: '#9cbcb0', line: 'rgba(20,56,62,.35)', H, tex: 'rgba(16,44,50,.22)', fade: 18, shape: x => bump(x, 46, 12, 12) + bump(x, 84, 10, 9) + bump(x, 12, 9, 7)});
    mistBand(H * 0.5, 0.7, 1.6, 50);
    /* con đường đá: một dải bậc ngoằn ngoèo, càng lên càng hẹp */
    const P = [[50, H + 3, 21], [47, H * 0.9, 15], [41, H * 0.79, 9.5], [52, H * 0.7, 6.4], [60, H * 0.635, 4.3], [51, H * 0.575, 2.9], [45.5, H * 0.53, 1.9], [50.5, H * 0.485, 1.2], [53, H * 0.44, 0.7], [52.2, H * 0.385, 0.35]];
    const at = u => { const n = P.length - 1, f = clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, a = P[i], b = P[i + 1]; return [lerp(a[0], b[0], ease(k)), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };
    ridge(c, {seed: 31, y: H * 0.66, amp: 8, freq: 0.05, top: '#2f5c5c', bot: '#557c72', line: 'rgba(12,40,44,.4)', H, tex: 'rgba(10,30,34,.3)', fade: 30, shape: x => bump(x, 22, 13, 12) + bump(x, 80, 14, 14) + 0.06 * Math.abs(x - 50)});
    const pr = rng(19); for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, x = 50 + side * (13 + pr() * 34), y = H * (0.6 + pr() * 0.09) + Math.abs(x - 50) * 0.05; pine(c, x, y, 1.3 + pr() * 1.5, pr() < 0.5 ? '#1d4244' : '#27504d'); }
    mistBand(H * 0.67, 0.5, 2.2, 90);
    ridge(c, {seed: 44, y: H * 0.83, amp: 7, freq: 0.06, top: '#21403f', bot: '#2d4c47', line: 'rgba(8,26,28,.5)', H, tex: 'rgba(6,20,22,.35)', fade: 30, shape: x => bump(x, 14, 14, 13) + bump(x, 88, 13, 16) + 0.1 * Math.abs(x - 50)});
    for (const [x, y, rx, ry] of [[12, H * 0.8, 9, 1.6], [86, H * 0.78, 10, 1.7], [26, H * 0.9, 8, 1.4], [74, H * 0.93, 9, 1.5], [6, H * 0.94, 7, 1.3]]) { c.fillStyle = 'rgba(236,242,236,.82)'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }   // tuyết còn đọng
    const L = [], Rr = []; for (let i = 0; i <= 60; i++) { const p = at(i / 60); L.push([p[0] - p[2] / 2, p[1]]); Rr.push([p[0] + p[2] / 2, p[1]]); }
    poly(c, L.concat(Rr.reverse()), '#b9c3b4'); c.save(); c.beginPath(); L.concat(Rr).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.clip();
    c.fillStyle = vgrad(c, H * 0.38, H, [[0, 'rgba(240,244,232,.7)'], [0.5, 'rgba(240,244,232,0)'], [1, 'rgba(20,34,34,.35)']]); c.fillRect(0, H * 0.3, 100, H);
    for (let i = 0, u = 0; u < 1; i++) { const p = at(u); c.strokeStyle = `rgba(28,44,44,${0.55 - u * 0.3})`; c.lineWidth = Math.max(0.1, p[2] * 0.03); c.beginPath(); c.moveTo(p[0] - p[2] / 2, p[1]); c.lineTo(p[0] + p[2] / 2, p[1]); c.stroke(); if (p[2] > 3) { c.fillStyle = 'rgba(20,34,34,.16)'; c.fillRect(p[0] - p[2] / 2, p[1], p[2], p[2] * 0.045); } u += 0.012 + 0.022 * (1 - u) * (1 - u) * (p[2] / 21 + 0.25); }
    c.restore();
    /* ngươi, lưng đeo tay nải, đứng ở chân đường */
    { const p = at(0.115), x = p[0] - 0.6, y = p[1] + 0.6, s = 1.5;
      c.fillStyle = 'rgba(14,26,26,.35)'; c.beginPath(); c.ellipse(x + 2.2, y + 0.3, 4.4, 0.8, 0, 0, TAU); c.fill();
      path(c, `M${x - 1.5 * s} ${y}C${x - 1.7 * s} ${y - 3 * s} ${x - 1.3 * s} ${y - 5.2 * s} ${x - 0.9 * s} ${y - 5.9 * s}L${x + 0.9 * s} ${y - 5.9 * s}C${x + 1.3 * s} ${y - 5.2 * s} ${x + 1.7 * s} ${y - 3 * s} ${x + 1.5 * s} ${y}Z`, '#39505a', INK, 0.3);
      c.fillStyle = '#8a6f4a'; c.beginPath(); c.ellipse(x + 0.15 * s, y - 4.3 * s, 1.15 * s, 1.0 * s, 0.2, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.25; c.stroke(); c.strokeStyle = '#6b5536'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(x - 0.9 * s, y - 5.7 * s); c.lineTo(x + 1.1 * s, y - 3.4 * s); c.stroke();   // tay nải
      c.fillStyle = '#d7bf9f'; c.fillRect(x - 0.32 * s, y - 6.5 * s, 0.64 * s, 0.7 * s); c.fillStyle = '#141a1e'; c.beginPath(); c.ellipse(x, y - 7.1 * s, 0.85 * s, 0.92 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x, y - 8.25 * s, 0.42 * s, 0.4 * s, 0, 0, TAU); c.fill(); }
    /* cành mai đầu mùa ở góc trái, vài nụ đã nở */
    c.strokeStyle = '#1b1512'; c.lineCap = 'round'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-3, H * 0.24); c.bezierCurveTo(10, H * 0.25, 16, H * 0.16, 30, H * 0.17); c.stroke(); c.lineWidth = 0.75; for (const [a, b, e, f] of [[10, H * 0.238, 17, H * 0.29], [19, H * 0.178, 22, H * 0.105], [26, H * 0.168, 36, H * 0.125], [5, H * 0.244, 8, H * 0.175]]) { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + e) / 2 + 1.2, (b + f) / 2, e, f); c.stroke(); }
    const fl = [[17, H * 0.29], [22, H * 0.105], [36, H * 0.125], [8, H * 0.175], [30, H * 0.17], [13, H * 0.215], [24.5, H * 0.15], [31, H * 0.146], [20, H * 0.172]];
    fl.forEach(([x, y], i) => { const open = i % 3 !== 2, r = open ? 1.25 : 0.6, sw = Math.sin(t * 1.3 + i) * 0.12; if (open) for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + i + sw; c.fillStyle = k % 2 ? '#d7475a' : '#e8647a'; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.62, r * 0.5, a, 0, TAU); c.fill(); } c.fillStyle = open ? '#f6dc8a' : '#b93048'; c.beginPath(); c.arc(x, y, open ? 0.4 : r, 0, TAU); c.fill(); });
    for (let i = 0; i < 5; i++) { const u = (t * 0.07 + i * 0.21) % 1, x = 14 + i * 9 + Math.sin(u * 7 + i) * 5 + u * 16, y = H * (0.2 + u * 0.7); c.fillStyle = `rgba(232,100,122,${0.8 * (1 - u)})`; c.beginPath(); c.ellipse(x, y, 0.6, 0.38, u * 9 + i, 0, TAU); c.fill(); }   // cánh hoa bay
  }

  /* ---------- Khung cuối: bậc đá đầu tiên khắc mười ba cái tên ---------- */
  function carve(c, txt, x, y, px, o) {   // chữ khắc: lòng chữ tối, mép dưới bắt sáng
    c.font = `${o.bold ? 700 : 600} ${px}px Charm,Georgia,"Times New Roman",serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (o.max) { const w = c.measureText(txt).width; if (w > o.max) { px *= o.max / w; c.font = `${o.bold ? 700 : 600} ${px}px Charm,Georgia,"Times New Roman",serif`; } }
    if (o.fresh) { c.fillStyle = 'rgba(20,26,28,.9)'; c.fillText(txt, x + px * 0.05, y + px * 0.07); c.fillStyle = '#f3ecd8'; c.fillText(txt, x, y); }
    else { c.fillStyle = `rgba(214,224,214,${0.3 * (o.a || 1)})`; c.fillText(txt, x + px * 0.035, y + px * 0.05); c.fillStyle = `rgba(30,38,38,${0.8 * (o.a || 1)})`; c.fillText(txt, x, y); }
    if (o.cut) { const w = c.measureText(txt).width; c.strokeStyle = 'rgba(22,28,28,.85)'; c.lineWidth = px * 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - w / 2 - px * 0.2, y + px * 0.02); c.lineTo(x + w / 2 + px * 0.2, y - px * 0.06); c.stroke(); }
  }
  function pBac(c, H, t, d) {
    const names = (d && d.names && d.names.length ? d.names : ['Lục Vân', 'Tô Hàn', 'Mạc Thanh', 'Diệp Thu', 'Cố Trường', 'Bạch Lộ', 'Tần Vũ', 'Hạ Sương', 'Giang Nguyệt', 'Thẩm Kha', 'Ôn Như', 'Lâm Tịch']).slice(0, 12), me = (d && d.name) || 'Vô Danh', past = (d && d.past) || [];
    c.fillStyle = vgrad(c, 0, H, [[0, '#dfe9e2'], [0.3, '#b9cfc8'], [1, '#6f8a86']]); c.fillRect(0, 0, 100, H);
    ridge(c, {seed: 41, y: H * 0.16, amp: 13, freq: 0.05, top: '#9db7b4', bot: '#c6d8d2', line: 'rgba(60,90,96,.28)', H, fade: 16});
    const y0 = H * 0.36;   // mặt trên của bậc đầu tiên
    for (let i = 6; i >= 1; i--) { const k = i / 6, w = 112 - k * 78, y = y0 - 9.5 - k * k * (y0 - 9.5 - H * 0.045), hh = 9 - k * 6.6, a = 1 - k * 0.78; c.fillStyle = rgba('#7b8c88', a); poly(c, [[50 - w / 2, y], [50 + w / 2, y], [50 + w / 2 + 1.2, y + hh], [50 - w / 2 - 1.2, y + hh]], rgba('#7b8c88', a), `rgba(26,40,44,${0.5 * a})`, 0.25); c.fillStyle = rgba('#aebdb6', a); poly(c, [[50 - w / 2 + 1.5, y - hh * 0.36], [50 + w / 2 - 1.5, y - hh * 0.36], [50 + w / 2, y], [50 - w / 2, y]], rgba('#aebdb6', a), `rgba(26,40,44,${0.4 * a})`, 0.2); }   // các bậc trên, mờ dần vào sương
    const mist = c.createLinearGradient(0, 0, 0, y0); mist.addColorStop(0, 'rgba(226,236,230,.9)'); mist.addColorStop(0.7, 'rgba(226,236,230,.25)'); mist.addColorStop(1, 'rgba(226,236,230,0)'); c.fillStyle = mist; c.fillRect(0, 0, 100, y0);
    for (let i = 0; i < 3; i++) { const x = ((t * (1.2 + i * 0.5) + i * 37) % 150) - 25, y = H * (0.1 + i * 0.07); const g = c.createRadialGradient(x, y, 0, x, y, 26); g.addColorStop(0, 'rgba(240,246,240,.5)'); g.addColorStop(1, 'rgba(240,246,240,0)'); c.fillStyle = g; c.save(); c.translate(x, y); c.scale(1, 0.24); c.translate(-x, -y); c.fillRect(x - 26, y - 26, 52, 52); c.restore(); }   // sương trôi
    /* bậc đầu tiên: mặt trên và mặt đứng lớn, nơi khắc tên */
    const by = H * 0.9; poly(c, [[-4, y0 - 5.5], [104, y0 - 5.5], [106, y0], [-6, y0]], '#a9b8b1', 'rgba(20,32,36,.6)', 0.35);
    const face = [[-6, y0], [106, y0], [106, by], [-6, by]]; poly(c, face, '#74837f');
    c.save(); c.beginPath(); face.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.clip();
    c.fillStyle = vgrad(c, y0, by, [[0, 'rgba(255,255,255,.1)'], [0.12, 'rgba(255,255,255,0)'], [0.8, 'rgba(10,20,24,0)'], [1, 'rgba(10,20,24,.38)']]); c.fillRect(0, y0, 100, by - y0);
    const lg = c.createLinearGradient(0, 0, 100, 0); lg.addColorStop(0, 'rgba(8,18,22,.3)'); lg.addColorStop(0.5, 'rgba(8,18,22,0)'); lg.addColorStop(1, 'rgba(255,236,190,.16)'); c.fillStyle = lg; c.fillRect(0, y0, 100, by - y0);
    const r = rng(17); for (let i = 0; i < 260; i++) { c.fillStyle = r() < 0.5 ? `rgba(20,30,32,${0.05 + r() * 0.1})` : `rgba(220,232,224,${0.04 + r() * 0.08})`; const s = 0.2 + r() * 0.7; c.fillRect(r() * 100, y0 + r() * (by - y0), s, s * 0.7); }   // sần đá
    c.strokeStyle = 'rgba(18,28,30,.5)'; c.lineWidth = 0.22; c.lineCap = 'round'; for (const [a, b, e, f] of [[4, y0, 9, y0 + 11], [9, y0 + 11, 6, y0 + 19], [97, y0 + 3, 93, y0 + 15], [93, y0 + 15, 95, y0 + 22], [66, by, 69, by - 9]]) { c.beginPath(); c.moveTo(a, b); c.lineTo((a + e) / 2 + 1, (b + f) / 2); c.lineTo(e, f); c.stroke(); }   // vết nứt
    const fs = (by - y0) * 0.082, rowH = (by - y0) * 0.135, gy0 = y0 + (by - y0) * 0.17;
    names.forEach((nm, i) => {   // tên dài thì khắc thành hai dòng, họ trên tên dưới
      const col = i % 3, row = Math.floor(i / 3), x = 21 + col * 29, y = gy0 + row * rowH + (col === 1 ? 0.6 : 0), o = {a: 0.75 + ((i * 7) % 5) * 0.06, max: 26};
      c.font = `600 ${fs}px Charm,Georgia,"Times New Roman",serif`; const ws = nm.split(' ');
      if (c.measureText(nm).width > 33 && ws.length > 1) { let k = 1, best = 1e9; for (let j = 1; j < ws.length; j++) { const dlt = Math.abs(ws.slice(0, j).join(' ').length - ws.slice(j).join(' ').length); if (dlt < best) { best = dlt; k = j; } } carve(c, ws.slice(0, k).join(' '), x, y - fs * 0.4, fs * 0.8, o); carve(c, ws.slice(k).join(' '), x, y + fs * 0.42, fs * 0.8, o); }
      else carve(c, nm, x, y, fs, o);
    });
    /* rêu phủ lên các tên cũ */
    const mr = rng(29); for (let i = 0; i < 26; i++) { const x = mr() * 100, y = gy0 - rowH * 0.5 + mr() * rowH * 4.4, rr = 1.2 + mr() * 3.2; if (Math.abs(x - 50) < 24 && y > gy0 + rowH * 3.75) continue; c.fillStyle = `rgba(${52 + mr() * 30},${92 + mr() * 30},${60 + mr() * 20},${0.3 + mr() * 0.3})`; c.beginPath(); c.ellipse(x, y, rr, rr * (0.4 + mr() * 0.35), mr() * 3, 0, TAU); c.fill(); }
    const myY = gy0 + rowH * 4.25, big = fs * 1.45;
    if (past.length) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 50, myY + rowH * 0.5, 20, '#fff2cc', 0.14 + 0.04 * Math.sin(t * 1.7)); c.restore(); past.slice(-3).forEach((p, i, arr) => carve(c, p, 50 + (i - (arr.length - 1) / 2) * 29, myY - rowH * 0.3, fs * 0.95, {a: 0.9, cut: 1, max: 26})); carve(c, me, 50, myY + rowH * 0.75, big, {fresh: 1, bold: 1, max: 70}); }
    else { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 50, myY, 22, '#fff2cc', 0.16 + 0.04 * Math.sin(t * 1.7)); c.restore(); carve(c, me, 50, myY, big, {fresh: 1, bold: 1, max: 70}); }
    c.restore(); poly(c, face, null, 'rgba(14,24,28,.75)', 0.45);
    /* nền đất trước bậc: vụn đá mới (đời đầu), cỏ, lá thông */
    c.fillStyle = vgrad(c, by, H, [[0, '#4f5f55'], [1, '#2b3a35']]); c.fillRect(0, by, 100, H - by);
    if (!past.length) { const dr = rng(51); for (let i = 0; i < 46; i++) { const x = 50 + (dr() - 0.5) * (c.measureText ? 34 : 30) * (0.4 + dr()), y = by + 0.3 + dr() * dr() * 3.4, s = 0.25 + dr() * 0.75; c.fillStyle = `rgba(240,236,220,${0.55 + dr() * 0.45})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s, y + s * 0.3); c.lineTo(x + s * 0.3, y + s * 0.8); c.closePath(); c.fill(); } }
    c.strokeStyle = '#3d6a4c'; c.lineWidth = 0.4; c.lineCap = 'round'; const gr = rng(61); for (let i = 0; i < 44; i++) { const side = i % 2 ? 1 : -1, x = 50 + side * (30 + gr() * 22), y = by + gr() * (H - by) * 0.8, hgt = 2 + gr() * 4.5, sw = Math.sin(t * 1.4 + i) * 0.5; c.strokeStyle = gr() < 0.5 ? '#3d6a4c' : '#55825a'; c.beginPath(); c.moveTo(x, y + 1); c.quadraticCurveTo(x + sw * 0.5, y - hgt * 0.5, x + side * 0.8 + sw, y - hgt); c.stroke(); }
    c.fillStyle = 'rgba(8,16,18,.3)'; path(c, `M26 ${H + 1}C24 ${H - 9} 30 ${H - 13} 34 ${H - 13.5}C31 ${H - 17} 33 ${H - 22} 38 ${H - 22}C43 ${H - 22} 45 ${H - 17} 42 ${H - 13.5}C47 ${H - 13} 52 ${H - 9} 50 ${H + 1}Z`, 'rgba(8,16,18,.3)');   // bóng người đứng trước bậc
  }

  const PANELS = {mua: {paint: pMua, night: 1}, khach: {paint: pKhach, night: 1}, sach: {paint: pSach, night: 1}, sang: {paint: pSang}, duong: {paint: pDuong}, bac: {paint: pBac}};
  function paint(c, id, w, h, t, d) {
    const P = PANELS[id]; if (!P) return; const s = w / 100, H = h / s;
    c.save(); c.scale(s, s); c.lineJoin = 'round'; P.paint(c, H, t || 0, d || {}); c.restore();
    if (d && d.raw) return;   // trong game, viền tối và hạt giấy do hai lớp CSS phủ lên: khỏi tô lại cả tấm mỗi khung hình
    vignette(c, w, h, P.night ? 0.62 : 0.3); grain(c, w, h, P.night ? 0.5 : 0.35);
  }
  return {paint, ids: Object.keys(PANELS), night: id => !!(PANELS[id] && PANELS[id].night), grainTile};
})();
if (typeof window !== 'undefined') window.Comic = Comic;
