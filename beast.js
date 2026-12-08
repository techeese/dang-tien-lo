/* Đăng Tiên Lộ · hình linh thú (bản 0.9). Một bộ vẽ dùng chung cho cảnh 3D, cảnh Cổ điển và thẻ trong giao diện, để ở đâu con thú cũng là một con.
   Vẽ bằng nét và mảng màu trên Canvas 2D, cùng lối tô bóng viền mực với nhân vật. Không dùng tệp hình nào.
   Beast.draw(c, o): trước khi gọi, đặt gốc tọa độ ở điểm chạm đất giữa con thú, và co giãn sao cho 1 đơn vị bằng chiều cao muốn vẽ.
   o = {k: 'ho' | 'quy' | 'loc', st: 0..3, t: giây, egg: true thì vẽ trứng, warm: 0..1, hop: 0..1 nhún lên, hurt, sleep, heart: 0..1, tint: [r, g, b] nhân vào màu} */
const Beast = (() => {
  'use strict';
  const TAU = Math.PI * 2, INK = '#161c24';
  const mix = (a, b, t) => { const p = x => [parseInt(x.slice(1, 3), 16), parseInt(x.slice(3, 5), 16), parseInt(x.slice(5, 7), 16)], A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  let TINT = null;
  const col = h => { if (!TINT) return h; const v = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; return `rgb(${v.map((x, i) => Math.round(Math.min(255, x * TINT[i]))).join(',')})`; };
  /* p: chuỗi lệnh đường nét kiểu SVG, chỉ dùng M, L, C, Q, Z với tọa độ tuyệt đối */
  const cache = {};
  const P = d => cache[d] || (cache[d] = new Path2D(d));
  function shape(c, d, fill, lw, stroke) { const p = P(d); if (fill) { c.fillStyle = col(fill); c.fill(p); } if (lw !== 0) { c.lineWidth = lw || 2.2; c.strokeStyle = stroke || INK; c.stroke(p); } }
  function ell(c, x, y, rx, ry, fill, lw, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); if (fill) { c.fillStyle = col(fill); c.fill(); } if (lw !== 0) { c.lineWidth = lw || 2.2; c.strokeStyle = INK; c.stroke(); } }
  const line = (c, d, lw, color) => { c.lineWidth = lw || 1.6; c.strokeStyle = color || INK; c.stroke(P(d)); };
  function around(c, x, y, a, fn) { c.save(); c.translate(x, y); c.rotate(a); c.translate(-x, -y); fn(); c.restore(); }
  function glow(c, x, y, r, color, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color + Math.round(255 * a).toString(16).padStart(2, '0')); g.addColorStop(1, color + '00'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  const blinkOf = (t, k) => { const u = (t * 0.37 + k) % 1; return u > 0.955 ? 1 : 0; };   // thỉnh thoảng chớp mắt
  function eye(c, x, y, r, shut, happy) {
    if (shut || happy) { c.lineWidth = 2; c.strokeStyle = INK; c.lineCap = 'round'; c.beginPath(); if (happy) c.arc(x, y + r * 0.5, r, Math.PI * 1.15, Math.PI * 1.85); else { c.moveTo(x - r, y); c.lineTo(x + r, y); } c.stroke(); return; }
    ell(c, x, y, r * 0.82, r, '#1a1f28', 0); ell(c, x + r * 0.28, y - r * 0.35, r * 0.3, r * 0.3, '#ffffff', 0);
  }

  /* ----- Hồ: ngồi, đuôi xòe sau lưng; càng lớn càng nhiều đuôi ----- */
  const FOX = [
    {fur: '#e8743a', dark: '#b9501f', cream: '#fdebd0', ear: '#7a2f1a', tails: 1, tip: '#fdebd0', flame: ''},
    {fur: '#f08a3c', dark: '#c25a1e', cream: '#fff2dc', ear: '#7a2f1a', tails: 3, tip: '#fff2dc', flame: ''},
    {fur: '#d9483a', dark: '#9c2a2a', cream: '#ffe9d8', ear: '#5a1a22', tails: 6, tip: '#8fd0ff', flame: '#7fc8ff'},
    {fur: '#f7f2e6', dark: '#d9cdb0', cream: '#ffffff', ear: '#c9a25a', tails: 9, tip: '#ffc76b', flame: '#ffd98a'}];
  const TAIL = 'M0 0C-14 4 -30 -6 -34 -26C-37 -44 -26 -62 -12 -66C-4 -68 2 -62 0 -54C-6 -40 -2 -22 8 -8C6 -2 4 0 0 0Z', TAILTIP = 'M-30 -44C-28 -58 -20 -65 -12 -66C-4 -68 2 -62 0 -54C-4 -46 -10 -42 -18 -40C-24 -40 -28 -41 -30 -44Z';
  const PLUME = 'M0 0C-9 -12 -13 -34 -9 -54C-7 -64 -1 -71 5 -66C10 -61 8 -50 8 -40C8 -24 5 -10 0 0Z', PLUMETIP = 'M-10.6 -46C-9 -58 -4 -70 5 -66C10 -61 8 -50 8 -42C3 -46 -4 -47 -10.6 -46Z';   // đuôi thon cho lúc xòe quạt
  function fox(c, o) {
    const F = FOX[o.st], t = o.t, n = F.tails, sw = Math.sin(t * 1.7) * 0.07;
    /* đuôi: xòe hình quạt quanh gốc đuôi, đuôi giữa vẽ sau cùng */
    const fan = n > 3, order = []; for (let i = 0; i < n; i++) order.push(i); order.sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
    for (const i of order) { const k = n === 1 ? 0 : i / (n - 1) - 0.5, wob = sw * (1 + Math.abs(k)) + Math.sin(t * 1.3 + i * 1.7) * 0.03;
      c.save();
      if (fan) { const s = (o.st === 3 ? 1.0 : 0.92) - 0.1 * Math.abs(k); c.translate(56, 90); c.rotate(k * 2.2 + wob * 0.6); c.scale(k > 0 ? -s : s, s);
        shape(c, PLUME, F.fur, 2.2 / s); shape(c, PLUMETIP, F.tip, 0); line(c, 'M-10.6 -46C-4 -47 3 -46 8 -42', 1.3 / s, F.dark); line(c, PLUME, 2.2 / s); if (F.flame) glow(c, -1, -62, 13, F.flame, 0.4 + 0.2 * Math.sin(t * 5 + i)); }
      else { const a = k * 1.1 + 0.15 + wob, s = n === 1 ? 1 : 0.86 - 0.1 * Math.abs(k); c.translate(36, 88); c.rotate(a); c.scale(s, s); shape(c, TAIL, F.fur, 2.2 / s); shape(c, TAILTIP, F.tip, 0); line(c, 'M-30 -44C-24 -40 -10 -42 0 -54', 1.4 / s, F.dark); }
      c.restore(); }
    if (F.flame) for (let i = 0; i < (o.st === 3 ? 3 : 2); i++) { const a = t * 0.8 + i * TAU / 3, x = 56 + Math.cos(a) * 46, y = 30 + Math.sin(a * 1.3) * 12; glow(c, x, y, 9, F.flame, 0.75); ell(c, x, y, 2.2, 3, '#ffffff', 0); }   // hồ hỏa lượn quanh, vẽ trước thân để lúc ngang qua thì khuất sau đầu chứ không che mặt
    /* thân ngồi */
    const br = 1 + 0.012 * Math.sin(t * 2.1);
    c.save(); c.translate(52, 98); c.scale(1, br); c.translate(-52, -98);
    ell(c, 42, 85, 15, 13, F.fur);                                           // mông
    shape(c, 'M38 98C34 76 40 56 54 54C68 54 74 72 72 98Z', F.fur);            // thân
    shape(c, 'M50 60C60 60 66 72 62 92C56 94 50 88 48 74C47 68 48 62 50 60Z', F.cream, 0);   // ức
    shape(c, 'M55 80C55 76 62 76 62 80L62 96C62 100 55 100 55 96Z', F.fur); shape(c, 'M63 80C63 76 70 76 70 80L70 96C70 100 63 100 63 96Z', F.fur);   // hai chân trước
    ell(c, 58.5, 97, 4.4, 2.6, F.cream, 1.6); ell(c, 66.5, 97, 4.4, 2.6, F.cream, 1.6);
    c.restore();
    /* đầu: nghiêng nhẹ theo nhịp thở */
    around(c, 60, 52, Math.sin(t * 0.9) * 0.04 + (o.hop || 0) * -0.08, () => {
      const ef = Math.sin(t * 3.1) > 0.96 ? 0.25 : 0;   // tai giật
      around(c, 48, 26, -ef, () => { shape(c, 'M44 30L41 5L58 20Z', F.fur); shape(c, 'M46 26L44 12L54 21Z', F.ear, 0); });
      around(c, 72, 26, ef, () => { shape(c, 'M62 20L77 4L78 30Z', F.fur); shape(c, 'M66 21L75 11L75 26Z', F.ear, 0); });
      shape(c, 'M40 40C39 27 49 20 60 20C71 20 81 27 80 40C84 43 82 48 76 48C72 55 64 59 60 59C56 59 48 55 44 48C38 48 36 43 40 40Z', F.fur);   // mặt có hai chỏm lông má
      shape(c, 'M50 44C54 40 66 40 70 44C72 50 66 58 60 58C54 58 48 50 50 44Z', F.cream, 0);   // mõm
      ell(c, 60, 47.5, 2.6, 1.9, '#2a1a1a', 0); line(c, 'M60 49.5L60 52M56 53C58 55 60 54 60 52C60 54 62 55 64 53', 1.5);
      const shut = blinkOf(t, 0.1) || o.sleep; eye(c, 51, 38, 3.4, shut, o.heart > 0.3); eye(c, 69, 38, 3.4, shut, o.heart > 0.3);
      if (o.st >= 2) shape(c, 'M60 24C63 28 62 32 60 34C58 32 57 28 60 24Z', o.st === 3 ? '#e0a53a' : '#ffd0c0', 0);   // ấn giữa trán
    });
  }

  /* ----- Quy: mai vòm, đầu thò ra; lớn lên thì mai mọc đá, mọc tùng, rồi có rắn quấn ----- */
  const TUR = [
    {shell: '#7d9a86', dark: '#4d6a58', plate: '#5c7a68', skin: '#b7c79a', skinD: '#8fa274', rim: '#c9b98a'},
    {shell: '#3c4a66', dark: '#232c44', plate: '#2c3852', skin: '#a8bfa0', skinD: '#7f9a7c', rim: '#d9b45a'},
    {shell: '#5e7a6a', dark: '#3a5146', plate: '#48625a', skin: '#b9cfa6', skinD: '#8fa883', rim: '#d9c48a'},
    {shell: '#232a36', dark: '#11161e', plate: '#1a2029', skin: '#8fa6a0', skinD: '#62807a', rim: '#8fe0c0'}];
  function turtle(c, o) {
    const U = TUR[o.st], t = o.t, nod = o.sleep ? -9 : Math.sin(t * 0.8) * 1.6, br = 1 + 0.015 * Math.sin(t * 1.4);
    ell(c, 30, 93, 8, 5.5, U.skin); ell(c, 68, 93, 8, 5.5, U.skin);                                     // hai chân bên này
    shape(c, 'M16 84L6 90L17 91Z', U.skin);                                                              // đuôi
    c.save(); c.translate(nod * 0.9, o.sleep ? 3 : -nod * 0.3);                                         // cổ và đầu
    shape(c, 'M70 80C78 76 84 70 88 66L96 74C92 82 84 88 74 90Z', U.skin);
    shape(c, 'M82 62C84 52 100 52 102 64C103 72 96 78 88 77C82 76 80 70 82 62Z', U.skin);
    line(c, 'M93 71C96 72 99 70 100 68', 1.5); eye(c, 94, 62, 2.8, blinkOf(t, 0.4) || o.sleep, o.heart > 0.3);
    if (o.st === 3) { shape(c, 'M86 55L84 46L90 53Z', U.rim, 1.4); shape(c, 'M95 54L98 46L99 55Z', U.rim, 1.4); }   // Huyền Vũ có sừng
    c.restore();
    c.save(); c.translate(48, 90); c.scale(1, br); c.translate(-48, -90);
    shape(c, 'M12 86C12 56 30 40 50 40C70 40 86 56 86 86C70 92 28 92 12 86Z', U.shell);                   // mai
    c.save(); c.clip(P('M12 86C12 56 30 40 50 40C70 40 86 56 86 86C70 92 28 92 12 86Z'));
    c.fillStyle = col(U.dark); c.globalAlpha = 0.45; c.fillRect(8, 70, 84, 24); c.globalAlpha = 1;      // bóng dưới bụng mai
    for (const d of ['M50 44L62 52L60 66L50 72L40 66L38 52Z', 'M26 58L38 52L40 66L30 76L18 72Z', 'M62 52L74 58L82 72L70 76L60 66Z', 'M40 66L50 72L60 66L70 76L62 90L38 90L30 76Z']) shape(c, d, U.plate, 1.5, U.dark);
    if (o.st === 1 || o.st === 3) { c.globalAlpha = 0.9; for (const d of ['M50 44L62 52L60 66L50 72L40 66L38 52Z', 'M26 58L38 52L40 66L30 76L18 72Z', 'M62 52L74 58L82 72L70 76L60 66Z']) line(c, d, 1.1, U.rim); c.globalAlpha = 1; }   // vân vàng trên huyền giáp
    c.restore();
    shape(c, 'M10 85C28 93 72 93 88 85C88 89 70 96 49 96C28 96 10 89 10 85Z', U.rim);                     // viền mai
    if (o.st === 2) {   // Bối Sơn: lưng cõng núi con và một gốc tùng
      shape(c, 'M30 46L38 22L46 34L52 16L62 40L68 48C56 42 42 42 30 46Z', '#6d8b7a'); shape(c, 'M38 22L41 28L37 30ZM52 16L55 24L50 25Z', '#e9efe6', 0);
      line(c, 'M64 44C66 36 64 30 68 24', 2.4, '#3d2c24'); ell(c, 71, 22, 8, 4, '#2f7a5c', 1.6); ell(c, 63, 28, 6, 3, '#2f7a5c', 1.6);
    }
    if (o.st === 3) {   // Huyền Vũ: rắn quấn quanh mai, ngóc đầu
      const w = Math.sin(t * 1.2) * 2;
      c.lineCap = 'round'; c.lineWidth = 7.5; c.strokeStyle = INK; c.stroke(P('M14 78C30 62 66 62 84 74')); c.lineWidth = 4.6; c.strokeStyle = col('#3f8f7a'); c.stroke(P('M14 78C30 62 66 62 84 74'));
      c.save(); c.translate(0, w * 0.4); c.lineWidth = 7.5; c.strokeStyle = INK; c.stroke(P('M22 60C10 50 8 34 20 26')); c.lineWidth = 4.6; c.strokeStyle = col('#3f8f7a'); c.stroke(P('M22 60C10 50 8 34 20 26'));
      ell(c, 23, 23, 7, 5, '#3f8f7a', 2, -0.5); ell(c, 25.5, 21.5, 1.3, 1.3, '#ffe9a8', 0); line(c, 'M29 24L35 22M35 22L37 19M35 22L38 24', 1.2, '#d9483a'); c.restore();
      glow(c, 50, 62, 30, '#8fe0c0', 0.18 + 0.08 * Math.sin(t * 2));
    }
    c.restore();
  }

  /* ----- Lộc: nằm gập chân, cổ vươn; lớn lên thì trắng, rồi chín sắc, rồi thành Kỳ Lân ----- */
  const DEER = [
    {fur: '#cf9f6c', dark: '#a8774a', belly: '#f4e3c8', horn: '#8a6a48', spot: '#fff4e0', hoof: '#4a3a30', mane: ''},
    {fur: '#f4f1e8', dark: '#d2cdbd', belly: '#ffffff', horn: '#d9b45a', spot: '#ffffff', hoof: '#8a7a5a', mane: ''},
    {fur: '#f6f2ea', dark: '#d8d0e6', belly: '#ffffff', horn: '#e8c06a', spot: '#ffd0e0', hoof: '#8a7a9a', mane: ''},
    {fur: '#6fc7b4', dark: '#3f8f8a', belly: '#f3e6b8', horn: '#f0c860', spot: '#f0c860', hoof: '#b58a2a', mane: '#ff9a4a'}];
  const ANT = [['M0 0C-1 -6 -3 -9 -4 -13', 'M-2 -8C-4 -9 -6 -9 -8 -11'], ['M0 0C-2 -9 -6 -15 -8 -24', 'M-3 -10C-7 -11 -10 -12 -13 -16', 'M-6 -17C-3 -19 -1 -21 0 -25'], ['M0 0C-2 -10 -7 -17 -9 -28', 'M-3 -10C-8 -11 -12 -13 -15 -18', 'M-6 -18C-2 -20 0 -23 1 -28', 'M-8 -24C-12 -25 -14 -27 -15 -31'], ['M0 0C-1 -10 -4 -18 -2 -30', 'M-2 -12C-7 -13 -10 -16 -11 -21', 'M-3 -21C1 -23 3 -26 3 -30']];
  function deer(c, o) {
    const D = DEER[o.st], t = o.t, br = 1 + 0.012 * Math.sin(t * 1.6), turn = o.sleep ? 0.5 : Math.sin(t * 0.5) * 0.06, rainbow = o.st === 2;
    if (o.st === 3) for (let i = 0; i < 3; i++) { const x = 22 + i * 26 + Math.sin(t * 0.7 + i) * 3; ell(c, x, 96, 11, 4.5, '#e9f6f0', 1.4); }   // Kỳ Lân đạp mây
    c.save(); c.translate(46, 96); c.scale(1, br); c.translate(-46, -96);
    around(c, 16, 76, Math.sin(t * 2.3) > 0.9 ? -0.5 : 0, () => shape(c, o.st === 3 ? 'M18 76C8 72 2 78 0 70C8 72 10 64 20 70Z' : 'M18 76L8 70L16 82Z', o.st === 3 ? D.mane : D.belly));   // đuôi
    shape(c, 'M14 82C12 66 28 58 46 58C62 58 72 66 72 82C72 92 60 96 44 96C26 96 15 93 14 82Z', D.fur);    // thân nằm
    if (rainbow) { c.save(); c.clip(P('M14 82C12 66 28 58 46 58C62 58 72 66 72 82C72 92 60 96 44 96C26 96 15 93 14 82Z')); const g = c.createLinearGradient(14, 60, 72, 90); ['#ffc9d6', '#ffe9a8', '#c9f0c0', '#bfe2ff', '#e0ccff'].forEach((x, i) => g.addColorStop(i / 4, x)); c.globalAlpha = 0.6 + 0.15 * Math.sin(t * 0.9); c.fillStyle = g; c.fillRect(10, 56, 66, 22); c.globalAlpha = 1; c.restore(); line(c, 'M14 82C12 66 28 58 46 58C62 58 72 66 72 82C72 92 60 96 44 96C26 96 15 93 14 82Z', 2.2); }
    shape(c, 'M24 90C34 96 56 96 66 88C62 94 50 97 44 97C34 97 28 95 24 90Z', D.belly, 0);                   // bụng sáng
    if (o.st === 3) { c.save(); c.clip(P('M14 82C12 66 28 58 46 58C62 58 72 66 72 82C72 92 60 96 44 96C26 96 15 93 14 82Z')); c.lineWidth = 1.2; c.strokeStyle = col(D.dark); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const x = 18 + i * 7 + (r % 2) * 3.5, y = 64 + r * 6; c.beginPath(); c.arc(x, y, 3.6, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); } c.restore(); }   // vảy
    else for (const [x, y, r] of [[30, 68, 2.2], [40, 65, 1.8], [50, 68, 2.2], [36, 74, 1.6], [58, 72, 1.8], [24, 76, 1.6]]) ell(c, x, y, r, r * 0.8, D.spot, 0);   // đốm sao
    shape(c, 'M50 96C48 90 56 86 62 88L74 92C78 94 76 98 72 98L54 98Z', D.fur); ell(c, 73, 96, 3.4, 2.2, D.hoof, 1.4);   // chân trước gập
    shape(c, 'M20 94C18 88 26 86 32 88L38 94C36 98 26 98 20 94Z', D.fur);                                     // chân sau
    c.restore();
    around(c, 62, 70, turn, () => {
      shape(c, 'M56 74C56 60 62 48 68 40L80 46C78 56 76 66 74 78C68 82 60 80 56 74Z', D.fur);                 // cổ
      shape(c, 'M66 70C68 60 72 52 76 46L80 46C78 56 76 66 74 78C70 78 67 75 66 70Z', D.belly, 0);
      if (D.mane) for (let i = 0; i < 5; i++) { const y = 46 + i * 6, f = Math.sin(t * 4 + i) * 1.5; shape(c, `M${60 + i * 0.6} ${y + 6}C${52 + f} ${y + 2} ${52 - f} ${y - 4} ${58 + i} ${y - 6}C${58 + i} ${y - 1} ${60 + i} ${y + 2} ${62 + i * 0.6} ${y + 4}Z`, D.mane, 1.4); }   // bờm lửa
      around(c, 74, 40, o.sleep ? 0.5 : 0, () => {
        const A = ANT[o.st], hw = o.st === 3 ? 3 : 2.3;
        for (const [bx, by, s] of [[70, 28, 1], [76, 28, -1]]) { c.save(); c.translate(bx, by); c.scale(s, 1); c.lineCap = 'round'; for (const d of A) { c.lineWidth = hw + 2; c.strokeStyle = INK; c.stroke(P(d)); } for (const d of A) { c.lineWidth = hw; c.strokeStyle = col(D.horn); c.stroke(P(d)); } c.restore(); }
        if (rainbow) for (const [x, y, k] of [[60, 8, '#ffb3c8'], [86, 10, '#ffe08a'], [66, 2, '#bfe2ff']]) { ell(c, x, y, 2.4, 2.4, k, 1.2); }   // hoa nở trên gạc
        const ef = Math.sin(t * 2.7) > 0.95 ? 0.3 : 0;
        around(c, 66, 34, -ef, () => shape(c, 'M66 36C58 34 54 28 54 24C60 24 66 28 68 34Z', D.fur)); around(c, 80, 34, ef, () => shape(c, 'M78 34C82 26 88 24 92 24C92 30 88 34 82 36Z', D.fur));   // tai
        shape(c, 'M64 38C64 28 72 26 78 28C84 30 86 36 86 40L92 48C94 52 90 56 86 55C80 56 72 54 68 50C65 47 64 42 64 38Z', D.fur);   // đầu
        shape(c, 'M82 44L92 48C94 52 90 56 86 55C83 55 80 52 80 48Z', D.belly, 0); ell(c, 90.5, 50, 2.1, 1.6, '#2a1a1a', 0); line(c, 'M84 53C86 54 88 54 89 53', 1.3);
        eye(c, 75, 39, 3.1, blinkOf(t, 0.7) || o.sleep, o.heart > 0.3);
        if (o.st === 3) { shape(c, 'M74 27L77 14L80 27Z', D.horn, 1.6); line(c, 'M92 52C96 54 98 58 97 62M90 54C92 58 92 62 90 65', 1.3, D.horn); }   // sừng giữa trán và râu
      });
    });
    if (o.st >= 2) glow(c, 50, 60, 40, o.st === 3 ? '#ffe9a8' : '#ffffff', 0.14 + 0.06 * Math.sin(t * 1.5));
  }

  /* ----- Trứng: mỗi loài một vân; ấm lên thì sáng dần, gần nở thì lắc và nứt ----- */
  const EGG = {ho: ['#d9553a', '#a8322a', '#ffd08a'], quy: ['#9aa39a', '#6d7a70', '#dfe6dc'], loc: ['#f5f2ea', '#d8d2c2', '#ffe9a8']};
  function egg(c, o) {
    const E = EGG[o.k] || EGG.ho, w = Math.max(0, Math.min(1, o.warm || 0)), t = o.t, rock = w >= 1 ? Math.sin(t * 9) * 0.09 * (Math.sin(t * 1.3) > 0.2 ? 1 : 0) : w > 0.6 ? Math.sin(t * 6) * 0.04 * (Math.sin(t * 0.9) > 0.7 ? 1 : 0) : 0;
    for (let i = 0; i < 7; i++) { const x = 26 + i * 8; line(c, `M${x - 8} 98C${x - 2} ${90 + (i % 2) * 3} ${x + 6} ${90 + (i % 3)} ${x + 12} 98`, 2.6, col(i % 2 ? '#8a7a4a' : '#6d7a4a')); }   // ổ rơm
    glow(c, 50, 66, 46, E[2], 0.12 + 0.5 * w + (w >= 1 ? 0.12 * Math.sin(t * 5) : 0));
    around(c, 50, 96, rock, () => {
      const d = 'M50 30C66 30 76 52 76 70C76 86 64 96 50 96C36 96 24 86 24 70C24 52 34 30 50 30Z';
      shape(c, d, E[0]);
      c.save(); c.clip(P(d));
      c.fillStyle = col(E[1]); c.globalAlpha = 0.5; c.beginPath(); c.ellipse(50, 96, 30, 16, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
      if (o.k === 'ho') for (const q of ['M30 70C38 60 34 50 44 46C40 56 50 58 46 70C44 78 34 78 30 70Z', 'M54 84C60 74 56 66 66 60C62 70 72 74 68 84C64 92 56 92 54 84Z', 'M52 50C56 44 54 40 60 36C58 42 64 44 62 50C60 54 54 54 52 50Z']) shape(c, q, E[2], 0);
      else if (o.k === 'quy') for (const [x, y, r] of [[38, 54, 4], [58, 46, 3], [62, 68, 5], [40, 78, 3.4], [52, 62, 2.4], [33, 68, 2.2], [66, 82, 2.6]]) ell(c, x, y, r, r * 0.8, E[1], 0);
      else for (const [x, y, r] of [[38, 52, 2.4], [58, 44, 2], [64, 66, 2.8], [40, 76, 2.2], [52, 60, 1.8], [32, 66, 1.6], [60, 84, 2]]) { c.fillStyle = col(E[2]); c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + 0.4, rr = k % 2 ? r * 0.45 : r * 1.3; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); }
      c.fillStyle = '#ffffff'; c.globalAlpha = 0.35; c.beginPath(); c.ellipse(40, 50, 6, 11, 0.5, 0, TAU); c.fill(); c.globalAlpha = 1;
      c.restore();
      if (w >= 1) { line(c, 'M44 34L48 44L42 50L50 58M58 40L54 50L60 56', 2, INK); line(c, 'M44 34L48 44L42 50L50 58M58 40L54 50L60 56', 0.9, '#fffbe0'); }
    });
  }

  function heart(c, x, y, s, a) { c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s); shape(c, 'M0 4C-8 -2 -6 -9 -2 -9C-1 -9 0 -8 0 -6C0 -8 1 -9 2 -9C6 -9 8 -2 0 4Z', '#ff7a8a', 1.4); c.restore(); }

  function draw(c, o) {
    c.save(); c.scale(0.01, 0.01); c.translate(-50, -100); c.lineJoin = 'round'; c.lineCap = 'round'; TINT = o.tint || null;
    c.fillStyle = 'rgba(8,14,18,.28)'; c.beginPath(); c.ellipse(50, 98.5, o.egg ? 26 : 38, 4.5, 0, 0, TAU); c.fill();   // bóng đổ
    const hop = o.hop || 0, sq = 1 - 0.06 * Math.sin(hop * Math.PI);
    c.save(); c.translate(50, 100 - Math.sin(hop * Math.PI) * 14 * (o.hopH || 1)); c.scale(1 / sq, sq); c.translate(-50, -100);
    if (o.hurt) c.globalAlpha = 0.82;
    if (o.egg) egg(c, o); else if (o.k === 'quy') turtle(c, o); else if (o.k === 'loc') deer(c, o); else fox(c, o);
    c.restore();
    if (o.hurt && !o.egg) { c.save(); c.translate(o.k === 'quy' ? 40 : 46, o.k === 'quy' ? 58 : 72); c.rotate(-0.35); shape(c, 'M-8 -3L8 -3L8 3L-8 3Z', '#f5efe0', 1.3); line(c, 'M-3 -3L-3 3M3 -3L3 3', 1, '#b9a98a'); c.restore(); }   // miếng băng
    if (o.sleep && !o.egg) { c.font = '600 11px sans-serif'; c.fillStyle = 'rgba(240,244,236,.85)'; const u = (o.t * 0.5) % 1; c.globalAlpha = 1 - u; c.fillText('z', 84 + u * 6, 26 - u * 14); c.globalAlpha = 1; }
    if (o.heart > 0) heart(c, 50 + Math.sin(o.heart * 9) * 3, 10 - (1 - o.heart) * 16, 0.9 + 0.5 * (1 - o.heart), Math.min(1, o.heart * 2.5));
    TINT = null; c.restore();
  }
  /* Một con thú đang "diễn": giữ trạng thái và các cử động nhất thời, để cảnh 3D lẫn cảnh Cổ điển gọi cùng một kiểu.
     set(o) với o như của draw (hoặc null là không có thú); fx(tên) cho một cử động; step(dt) mỗi khung hình; draw(c, t) vẽ ra. */
  function actor() {
    let o = null, hop = 0, hopH = 1, heart = 0, lunge = 0, flash = 0, fcol = '#fff6d8', spark = 0, key = '';
    return {
      get on() { return !!o; },
      get state() { return o; },
      get key() { return key; },
      get busy() { return hop > 0 || heart > 0 || lunge > 0 || flash > 0 || spark > 0; },
      get dx() { return lunge > 0 && o && !o.egg ? -Math.sin((1 - lunge) * Math.PI) * 1.7 : 0; },   // đang lao sang trái bao xa, tính theo chiều cao con thú
      set(v) { o = v ? {k: v.k, st: v.st | 0, egg: !!v.egg, warm: +v.warm || 0, hurt: !!v.hurt, sleep: !!v.sleep} : null; key = o ? [o.k, o.st, o.egg ? 1 : 0, Math.round(o.warm * 20), o.hurt ? 1 : 0, o.sleep ? 1 : 0].join() : ''; },
      fx(name) {
        if (!o) return;
        if (name === 'hop') { hop = 1; hopH = 1; }
        else if (name === 'nod') { if (!o.sleep && !(hop > 0)) { hop = 1; hopH = 0.5; } }   // nhún theo nhịp thổ nạp của chủ; đang ngủ thì thôi
        else if (name === 'love' || name === 'eat') { heart = 1; hop = 1; hopH = 0.6; }
        else if (name === 'guard') { hop = 1; hopH = 3; flash = 1; fcol = '#cfe0ff'; }
        else if (name === 'brace') { hop = 1; hopH = 0.5; flash = 0.7; fcol = '#bfe8d8'; }
        else if (name === 'evolve' || name === 'hatch') { flash = 1.7; fcol = '#fff6d8'; hop = 1; hopH = 1.5; spark = 1; }
        else if (name === 'gift' || name === 'bless') { hop = 1; hopH = 0.9; spark = 1; }
        else if (name === 'warm') { flash = Math.max(flash, 0.45); fcol = '#ffe9a8'; }
        else if (name === 'lunge') lunge = 1;
      },
      step(dt) { hop = Math.max(0, hop - dt / 0.5); heart = Math.max(0, heart - dt / 1.5); lunge = Math.max(0, lunge - dt / 0.62); flash = Math.max(0, flash - dt / 0.65); spark = Math.max(0, spark - dt / 1.2); },
      /* gốc tọa độ ở điểm chạm đất, 1 đơn vị bằng chiều cao con thú; thú quay mặt sang phải, lúc lao ra đánh thì quay sang trái */
      draw(c, t, tint, still) {   // still: cảnh tự dời hình theo dx, ở đây chỉ vẽ tại chỗ
        if (!o) return;
        const lu = lunge > 0 && !o.egg ? Math.sin((1 - lunge) * Math.PI) : 0, wake = hop > 0 || lunge > 0 || heart > 0;
        c.save(); if (!still) c.translate(-lu * 1.7, 0); c.translate(0, -lu * 0.12); if (lu > 0.02) c.scale(-1, 1);
        draw(c, {k: o.k, st: o.st, t, egg: o.egg, warm: o.warm, hurt: o.hurt, sleep: o.sleep && !wake, hop: hop > 0 ? 1 - hop : 0, hopH, heart, tint});
        if (flash > 0.01) { const a = Math.min(1, flash), r = 0.5 + 0.5 * Math.min(1, flash); c.globalCompositeOperation = 'lighter'; c.save(); c.scale(0.01, 0.01); glow(c, 0, -46, 100 * r, fcol, 0.85 * a); c.restore(); c.globalCompositeOperation = 'source-over'; }
        if (spark > 0.01) { const u = 1 - spark; c.save(); c.scale(0.01, 0.01); c.globalAlpha = Math.min(1, spark * 3); for (const [dx, ph] of [[-22, 0], [8, 0.25], [30, 0.1]]) { const y = -70 - 46 * Math.max(0, u - ph), sz = 5 + 3 * Math.sin((u + ph) * 9); c.fillStyle = '#fff3c0'; c.beginPath(); c.moveTo(dx, y - sz * 1.6); c.quadraticCurveTo(dx + sz * 0.2, y - sz * 0.2, dx + sz * 1.2, y); c.quadraticCurveTo(dx + sz * 0.2, y + sz * 0.2, dx, y + sz * 1.6); c.quadraticCurveTo(dx - sz * 0.2, y + sz * 0.2, dx - sz * 1.2, y); c.quadraticCurveTo(dx - sz * 0.2, y - sz * 0.2, dx, y - sz * 1.6); c.fill(); } c.restore(); }
        c.restore();
      }
    };
  }
  return {draw, actor, kinds: ['ho', 'quy', 'loc']};
})();
if (typeof window !== 'undefined') window.Beast = Beast;
