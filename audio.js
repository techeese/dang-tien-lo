/* Đăng Tiên Lộ · âm thanh. Tự tổng hợp hết bằng Web Audio, không dùng tệp tiếng nào: nhạc nền ngũ cung gảy thưa trên nền gió, và tiếng cho nhịp chạm, đột phá, lôi kiếp, giao chiến.
   Trình duyệt chỉ cho phát tiếng sau khi người chơi chạm vào trang, nên Sfx.resume() được gọi ở lần chạm đầu. Lựa chọn bật tắt giữ theo từng máy. */
const Sfx = (() => {
  'use strict';
  const KEY = 'dang-tien-lo.snd.v1', on = {fx: true, music: true}, FX_VOL = 0.7, MU_VOL = 0.45;   // chưa ai nghe thử nên để mức vừa phải
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (o.fx === false) on.fx = false; if (o.music === false) on.music = false; } catch (e) { /* không đọc được thì để mặc định */ }
  let ctx = null, fxG, muG, wet, dry, nbuf, started = false, timer = null, root = 0, calm = 0;
  const PENTA = [0, 3, 5, 7, 10], hz = n => 146.83 * Math.pow(2, n / 12);   // ngũ cung thứ, gốc Rê
  function init() {
    if (ctx) return true; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try { ctx = new AC(); } catch (e) { ctx = null; return false; }
    /* đầu ra đi qua một bộ nén chỉ để chặn đỉnh khi nhiều tiếng chồng nhau (ngưỡng cao, không đẩy tiếng nhỏ lên) */
    const out = ctx.createDynamicsCompressor(); out.threshold.value = -8; out.knee.value = 8; out.ratio.value = 10; out.attack.value = 0.003; out.release.value = 0.15; out.connect(ctx.destination);
    fxG = ctx.createGain(); fxG.gain.value = on.fx ? FX_VOL : 0; fxG.connect(out); muG = ctx.createGain(); muG.gain.value = on.music ? MU_VOL : 0; muG.connect(out);
    /* tiếng vọng đơn giản cho đàn: trễ rồi dội lại, mỗi lần dội tối đi */
    const dl = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter(); dl.delayTime.value = 0.37; fb.gain.value = 0.38; lp.type = 'lowpass'; lp.frequency.value = 1800; wet = ctx.createGain(); wet.gain.value = 0.5; wet.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(muG); dry = ctx.createGain(); dry.gain.value = 0.7; dry.connect(muG);
    nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  const env = (g, t, a, peak, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
  function tone(f, t, dur, vol, type, dest, f2) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); env(g, t, 0.006, vol, dur); o.connect(g); g.connect(dest || fxG); o.start(t); o.stop(t + dur + 0.05); return g; }
  function noise(t, dur, vol, type, f1, f2, q, dest) { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nbuf; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f1, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q || 0.7; env(g, t, 0.01, vol, dur); s.connect(fl); fl.connect(g); g.connect(dest || fxG); s.start(t, Math.random()); s.stop(t + dur + 0.05); }
  const bell = (f, t, vol, dur, dest) => { tone(f, t, dur, vol, 'sine', dest); tone(f * 2.76, t, dur * 0.55, vol * 0.28, 'sine', dest); tone(f * 5.4, t, dur * 0.3, vol * 0.12, 'sine', dest); };
  const pluck = (f, t, vol, dest) => { tone(f, t, 1.6, vol, 'triangle', dest); tone(f * 2, t, 0.7, vol * 0.3, 'sine', dest); tone(f * 3.01, t, 0.3, vol * 0.12, 'sine', dest); };
  const gong = (f, t, vol, dur) => { for (const [m, v, d] of [[1, 1, 1], [1.48, 0.5, 0.8], [2.1, 0.35, 0.6], [2.93, 0.22, 0.45], [4.2, 0.12, 0.3]]) tone(f * m, t, dur * d, vol * v, 'sine'); noise(t, 0.25, vol * 0.25, 'bandpass', 900, 300, 1.2); };
  const SND = {
    tap: t => noise(t, 0.05, 0.1, 'bandpass', 1900, 1500, 3),
    off: t => tone(150, t, 0.1, 0.14, 'sine', null, 90),
    good: t => bell(hz(12 + PENTA[2]), t, 0.12, 0.35),
    perfect: (t, n) => { const k = Math.min(9, n | 0), f = hz(12 + PENTA[k % 5] + 12 * Math.floor(k / 5)); bell(f, t, 0.16, 0.7); tone(f * 2, t + 0.05, 0.4, 0.05, 'sine'); },
    hit: t => { bell(hz(19), t, 0.16, 0.5); noise(t, 0.06, 0.07, 'highpass', 3000, 0, 0.7); },
    hit2: t => { bell(hz(24), t, 0.18, 0.9); bell(hz(31), t + 0.07, 0.1, 0.8); },
    miss: t => { tone(196, t, 0.22, 0.12, 'triangle', null, 120); },
    break: t => { gong(hz(-12), t, 0.3, 2.2); for (let i = 0; i < 4; i++) pluck(hz(PENTA[i] + 12), t + 0.08 * i, 0.07, fxG); },
    breakBig: t => { gong(hz(-17), t, 0.42, 3.4); gong(hz(-5), t + 0.5, 0.2, 2.6); for (let i = 0; i < 8; i++) pluck(hz(PENTA[i % 5] + 12 * (1 + Math.floor(i / 5))), t + 0.1 * i, 0.08, fxG); noise(t, 1.6, 0.1, 'bandpass', 400, 4000, 0.8); },
    fail: t => { tone(220, t, 0.5, 0.16, 'triangle', null, 82); noise(t, 0.3, 0.12, 'lowpass', 500, 120, 0.7); },
    thunder: t => { noise(t, 0.12, 0.5, 'highpass', 900, 0, 0.7); noise(t + 0.03, 1.7, 0.5, 'lowpass', 1800, 90, 0.6); tone(58, t, 1.3, 0.3, 'sine', null, 36); },
    guard: t => { noise(t, 0.08, 0.3, 'highpass', 1200, 0, 0.7); noise(t + 0.03, 0.9, 0.22, 'lowpass', 1400, 150, 0.6); bell(hz(26), t + 0.02, 0.2, 1.1); bell(hz(33), t + 0.02, 0.08, 0.8); },
    slash: (t, win) => { noise(t + 0.05, 0.22, 0.2, 'bandpass', 700, 5200, 1.4); noise(t + 0.3, 0.14, 0.3, 'lowpass', 900, 140, 0.8); tone(110, t + 0.3, 0.2, 0.2, 'sine', null, 55); if (!win) { noise(t + 0.62, 0.2, 0.28, 'lowpass', 1200, 200, 0.8); tone(140, t + 0.62, 0.3, 0.2, 'triangle', null, 60); } },
    click: t => noise(t, 0.03, 0.035, 'bandpass', 2600, 2000, 2),
    sheet: t => pluck(hz(PENTA[1] + 12), t, 0.05, fxG),
    coin: t => { bell(hz(31), t, 0.08, 0.25); bell(hz(36), t + 0.07, 0.08, 0.35); },
    story: t => { pluck(hz(0), t, 0.12, fxG); pluck(hz(7), t + 0.28, 0.09, fxG); pluck(hz(12), t + 0.62, 0.07, fxG); },
    /* linh thú: mỗi loài một tiếng (hồ kêu hai tiếng cao, quy ậm ừ trầm, lộc ngân như chuông nhỏ); và tiếng vỏ trứng nứt */
    pet: (t, k) => { if (k === 'quy') { tone(196, t, 0.16, 0.14, 'triangle', null, 150); tone(165, t + 0.15, 0.22, 0.12, 'triangle', null, 128); } else if (k === 'loc') { bell(hz(24), t, 0.1, 0.4); bell(hz(28), t + 0.11, 0.08, 0.55); } else { tone(740, t, 0.07, 0.11, 'triangle', null, 1040); tone(880, t + 0.1, 0.09, 0.11, 'triangle', null, 1320); } },
    hatch: t => { noise(t, 0.04, 0.24, 'highpass', 2500, 0, 0.7); noise(t + 0.13, 0.05, 0.28, 'highpass', 2000, 0, 0.7); noise(t + 0.3, 0.09, 0.3, 'bandpass', 1500, 600, 1); [0, 2, 4].forEach((k, i) => bell(hz(12 + PENTA[k]), t + 0.44 + 0.1 * i, 0.11, 0.9)); },
    /* bản 0.10: nhập định (ba tiếng chuông dâng lên trên một nốt nền), lật trang truyện, và tiếng trống trầm cho hai chỗ bất ngờ của truyện mở đầu */
    zen: t => { tone(hz(0), t, 1.5, 0.07, 'sine'); [0, 2, 4].forEach((k, i) => bell(hz(12 + PENTA[k]), t + 0.09 * i, 0.13, 1.1)); bell(hz(24 + PENTA[0]), t + 0.3, 0.09, 1.4); },
    page: t => { noise(t, 0.2, 0.05, 'bandpass', 1500, 3400, 0.8); noise(t + 0.06, 0.1, 0.03, 'highpass', 4200, 0, 0.7); },
    fruit: t => { tone(hz(-12), t, 2.6, 0.09, 'sine'); tone(hz(-5), t + 0.1, 2.2, 0.05, 'sine'); [0, 2, 4].forEach((k, i) => pluck(hz(PENTA[k]), t + 0.17 * i, 0.09, fxG)); bell(hz(12 + PENTA[0]), t + 0.56, 0.13, 1.8); bell(hz(12 + PENTA[2]), t + 0.78, 0.1, 2); bell(hz(24), t + 1.05, 0.08, 2.6); },   /* đạo quả trổ: ba tiếng đàn đi lên rồi ba tiếng chuông ngân */
    twist: t => { tone(72, t, 0.9, 0.34, 'sine', null, 40); noise(t, 0.12, 0.16, 'lowpass', 420, 110, 0.8); bell(hz(15), t + 0.2, 0.07, 2.2); bell(hz(16), t + 0.2, 0.045, 1.8); },
    ach: t => { [0, 2, 4, 5].forEach((k, i) => bell(hz(12 + PENTA[k % 5] + (k >= 5 ? 12 : 0)), t + 0.09 * i, 0.12, 0.8)); },
    end: t => { [0, 1, 2, 3, 4, 5, 7].forEach((k, i) => pluck(hz(PENTA[k % 5] + 12 * Math.floor(k / 5)), t + 0.34 * i, 0.12, fxG)); gong(hz(-12), t + 2.4, 0.25, 3); }
  };
  /* nhạc nền: cứ vài giây gảy một hai nốt ngũ cung, thưa và nhẹ; bên dưới là tiếng gió và một nốt trầm giữ nền */
  function music() {
    if (!ctx || !on.music) return; const t = ctx.currentTime + 0.05, oct = Math.random() < 0.3 ? 0 : 12, n = PENTA[Math.random() * 5 | 0] + root;
    const play = (f, when, v) => { const g1 = tone(f, when, 1.8, v, 'triangle', dry); tone(f * 2, when, 0.8, v * 0.28, 'sine', dry); tone(f, when, 1.4, v * 0.6, 'triangle', wet); return g1; };
    play(hz(n + oct), t, 0.11 * (1 - 0.5 * calm)); if (Math.random() < 0.45) play(hz(PENTA[Math.random() * 5 | 0] + root + oct + (Math.random() < 0.5 ? 12 : 0)), t + 0.4 + Math.random() * 0.5, 0.07 * (1 - 0.5 * calm));
    if (Math.random() < 0.18) tone(hz(root - 24), t, 5, 0.05, 'sine', muG);
    timer = setTimeout(music, 2600 + Math.random() * 3800);
  }
  function wind() { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(); s.buffer = nbuf; s.loop = true; fl.type = 'lowpass'; fl.frequency.value = 420; g.gain.value = 0.035; lfo.frequency.value = 0.09; lg.gain.value = 0.02; lfo.connect(lg); lg.connect(g.gain); s.connect(fl); fl.connect(g); g.connect(muG); s.start(); lfo.start(); }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { if (ctx.state === 'running') ctx.suspend(); } else if (started) ctx.resume(); });   // rời trang thì im
  const begin = () => { if (!started && ctx && ctx.state === 'running') { started = true; wind(); timer = setTimeout(music, 1200); } };   // nhạc nền chỉ bắt đầu khi trình duyệt đã cho phát tiếng
  /* mưa đêm cho mấy trang đầu của truyện: tiếng ồn lọc lấy dải cao, vào ra từ từ */
  let rainS = null, rainG = null;
  function rain(v) {
    if (!ctx || ctx.state !== 'running') return;
    if (v && !rainS) { const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(); rainS = ctx.createBufferSource(); rainG = ctx.createGain(); rainS.buffer = nbuf; rainS.loop = true; hp.type = 'highpass'; hp.frequency.value = 1500; lp.type = 'lowpass'; lp.frequency.value = 7000; rainG.gain.value = 0.0001; rainS.connect(hp); hp.connect(lp); lp.connect(rainG); rainG.connect(fxG); rainS.start(0, Math.random()); }
    if (rainG) rainG.gain.setTargetAtTime(v ? 0.085 : 0.0001, ctx.currentTime, v ? 0.5 : 0.35);
    if (!v && rainS) { const s0 = rainS; rainS = null; rainG = null; setTimeout(() => { try { s0.stop(); } catch (e) { /* đã dừng rồi */ } }, 1600); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(on)); } catch (e) { /* không lưu được thì chỉ giữ trong phiên này */ } }
  return {
    on,
    get ready() { return !!ctx; },
    resume() { if (!init()) return; if (ctx.state === 'suspended' && !document.hidden) { const p = ctx.resume(); if (p && p.then) p.then(begin, () => {}); } begin(); },
    play(name, a) { if (!ctx || !on.fx || ctx.state !== 'running' || document.hidden) return; const f = SND[name]; if (f) { try { f(ctx.currentTime + 0.005, a); } catch (e) { /* một tiếng hỏng không được làm hỏng game */ } } },
    set(kind, v) { on[kind] = !!v; save(); if (!ctx) return; const g = kind === 'fx' ? fxG : muG; g.gain.setTargetAtTime(v ? (kind === 'fx' ? FX_VOL : MU_VOL) : 0, ctx.currentTime, 0.08); if (kind === 'music' && v && started) { clearTimeout(timer); timer = setTimeout(music, 400); } },
    realm(r) { root = [0, 0, 2, 5, 7, 0, 3, 5, 7, 12][r | 0] || 0; },
    hush(v) { calm = v ? 1 : 0; },
    rain(v) { try { rain(!!v && on.fx); } catch (e) { /* tiếng mưa hỏng thì thôi */ } },
    get running() { return !!ctx && ctx.state === 'running'; },
    names: Object.keys(SND),
    /* cho bộ chạy thử: phát thử từng tiếng, trả về tên những tiếng bị lỗi */
    check() { if (!ctx) return ['chưa có AudioContext']; return Object.keys(SND).filter(n => { try { SND[n](ctx.currentTime + 0.01, 3); return false; } catch (e) { return true; } }); }
  };
})();
