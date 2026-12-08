/* Đăng Tiên Lộ · cảnh 3D dựng bằng three.js. Cùng một bộ lệnh với cảnh Canvas cũ (scene.js) để giao diện gọi y như nhau:
   makeScene3D(hud, gl, {onTap, onPulse, titleEl, quality, force, adapt, onQuality, onSlow}) trả về null nếu máy không dựng được WebGL.
   hud là canvas 2D nằm trên, nhận chạm và vẽ vòng nhịp, chữ; gl là canvas WebGL nằm dưới, vẽ thế giới.
   Vòng nhịp và chữ vẽ ở lớp 2D có chủ ý: mất ngữ cảnh WebGL giữa chừng thì vẫn chơi được. */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { LOOK } from './look.js';
import { makeWorld } from './world.js';
import { makeHero } from './figure.js';
import { makeFx } from './fx.js';
import { makePet } from './pet.js';
import { TAU, clamp, rf, C } from './util.js';

const CYC = 3.2, WIN_G = 0.14, WIN_P = 0.06, FOV = 30, DIST = 5.3, TANH = Math.tan(FOV * Math.PI / 360);
const FONT = '"Be Vietnam Pro",system-ui,sans-serif';
const hexA = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;

export function makeScene3D(hud, gl, opt) {
  opt = opt || {};
  const RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({canvas: gl, antialias: false, alpha: false, failIfMajorPerformanceCaveat: !opt.force}); } catch (e) { return null; }
  if (!renderer || !renderer.getContext()) return null;
  const quality = {low: opt.quality === 'low'};
  const c = hud.getContext('2d');
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 2, 0.1, 900);
  const world = makeWorld(scene, quality), hero = makeHero(scene, quality), fx = makeFx(scene, quality), pet = makePet(scene, quality);
  let composer = null, bloom = null;
  const mkComposer = () => { composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 4}));   // khử răng cưa cho nét viền mực
    composer.addPass(new RenderPass(scene, cam)); bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.5, 0.9); composer.addPass(bloom); composer.addPass(new OutputPass()); };
  if (!quality.low) mkComposer();

  let W = 320, H = 240, D = 1, realm = 0, L = LOOK[0], u = 11, mx = 200, my = 120, Rm = 68, r0 = 33, r1 = 76, shiftX = 0, halfW = 3;
  let floats = [], rings = [], claws = 0, flash = 0, flashCol = '255,240,200', shake = 0, storm = 0, stormOn = false, boost = 0, gust = 0, breath = 0, cue = false, big = 0;
  let aura = null, pulses = [], pulseMode = null, pulseCb = null, lost = false, env = {}, envKey = '', bcK = 0, duelK = 0;
  let T = 0, lastF = 0, used = -1, streak = 0, lastPerf = -99, lastTap = 0, ready = false, active = false, frameNo = 0, dead = false, plain = false, petV = null, petEgg = false;
  const AU = () => aura || L.glow, auC = C('#8fe0c0'), st = {aura: auC, breath: 0, boost: 0, gust: 0, storm: 0, rm: RM, camPos: cam.position, camQ: cam.quaternion, foeX: -2.4}, V = new THREE.Vector3(), CEN = new THREE.Vector3(0, 0.9, 0), base = new THREE.Vector3(), tgt = new THREE.Vector3();

  function applyLook() { world.setRealm(L); hero.setLook(L, realm); fx.setLook(L, realm); pet.setLook(L, realm); if (bloom) bloom.strength = L.disc.t !== 'sun' ? 0.32 : C(L.cloud).getHSL({}).l > 0.88 ? 0.08 : 0.15; }
  function resize() {
    const q = hud.getBoundingClientRect(); if (q.width < 10 || q.height < 10) return;
    if (ready && Math.abs(q.width - W) < 0.5 && Math.abs(q.height - H) < 0.5) return;
    W = q.width; H = q.height; D = Math.min(quality.low ? 1.5 : 2, window.devicePixelRatio || 1); hud.width = Math.round(W * D); hud.height = Math.round(H * D);
    renderer.setPixelRatio(D); renderer.setSize(W, H, false); if (composer) { composer.setPixelRatio(D); composer.setSize(W, H); }
    cam.aspect = W / H; cam.updateProjectionMatrix();
    u = clamp(H * 0.046, 5, 17); Rm = H * 0.285; r0 = 3 * u; r1 = Rm * 1.12;
    halfW = TANH * DIST * cam.aspect; shiftX = plain ? 0 : (W < 360 ? 0.26 : 0.23) * halfW;   // nhân vật lệch phải như cảnh cũ, chừa chỗ cho tên cảnh giới bên trái
    base.set(-shiftX, 0.55, DIST); tgt.set(-shiftX, 0.95, 0);
    world.aim(V.set(0, 0.92, 0).sub(base).normalize().clone()); world.setAspect(cam.aspect); world.setPx(D * clamp(H / 190, 0.8, 1.6));
    st.foeX = base.x - 0.6 * TANH * (DIST - 0.5) * cam.aspect;
    if (!ready) applyLook(); ready = true;
  }
  const say = (txt, bigTxt) => floats.push({x: mx, y: my - Rm * 0.62, t: 0, s: txt, big: bigTxt});

  /* ----- lớp 2D: vòng đích, vòng thổ nạp, vòng nhịp, chữ, chớp sáng ----- */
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
    c.textAlign = 'center'; c.font = `600 13px ${FONT}`; const lw = c.measureText(label).width;
    if (lw > W - 20) c.font = `600 ${Math.max(10, Math.floor(13 * (W - 20) / lw))}px ${FONT}`;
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
    if (p.res) { rings.push({a: r1, b: r1 * 1.25, t: 0, d: 0.45}); fx.burst(fx.center, p.res === 2 ? 18 : 9); boost = 1; if (pulseMode === 'ap' || pulseMode === 'thu' || pulseMode === 'hoa') pet.fx(pulseMode === 'ap' ? 'warm' : 'hop'); }
  }
  function drawHud(dt) {
    c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H);
    if (plain) return;   // màn tạo nhân vật: chỉ có cảnh, không vòng nhịp
    const near = !!pulseMode && pulses.some(p => p.res == null && Math.abs(T - p.at) <= WIN_G), win = pulseMode ? near : breath > 0.93;
    c.strokeStyle = `rgba(217,180,90,${win ? 1 : 0.55})`; c.lineWidth = win ? 2.6 : 1.2; c.beginPath(); c.arc(mx, my, r1, 0, TAU); c.stroke();
    if (win) { c.strokeStyle = 'rgba(240,214,130,.28)'; c.lineWidth = 9; c.beginPath(); c.arc(mx, my, r1, 0, TAU); c.stroke(); }
    c.strokeStyle = `rgba(217,180,90,${win ? 0.95 : 0.5})`; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < 24; i++) { const a = i * TAU / 24 + T * 0.05, q = r1 + (i % 2 ? 5 : 8); c.moveTo(mx + Math.cos(a) * (r1 + 2.5), my + Math.sin(a) * (r1 + 2.5)); c.lineTo(mx + Math.cos(a) * q, my + Math.sin(a) * q); }
    c.stroke();
    if (!pulseMode) {
      const rr = r0 + (r1 - r0) * breath; c.strokeStyle = hexA(AU(), 0.3); c.lineWidth = 5; c.beginPath(); c.arc(mx, my, rr, 0, TAU); c.stroke();
      c.strokeStyle = `rgba(255,255,255,${0.5 + 0.45 * breath})`; c.lineWidth = 1.6; c.beginPath(); c.arc(mx, my, rr, 0, TAU); c.stroke();
    }
    rings = rings.filter(q => (q.t += dt) < q.d);
    for (const q of rings) { if (q.t < 0) continue; const t = q.t / q.d; c.strokeStyle = `rgba(240,220,160,${(1 - t) * 0.8})`; c.lineWidth = 2 * (1 - t) + 0.5; c.beginPath(); c.arc(mx, my, q.a + (q.b - q.a) * t, 0, TAU); c.stroke(); }
    if (claws > 0.01) {   // vết vuốt đỏ khi bị yêu thú đánh trúng
      claws -= dt; c.strokeStyle = `rgba(220,70,50,${clamp(claws / 0.4, 0, 1)})`; c.lineWidth = 2.4; c.lineCap = 'round';
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(mx - 2.4 * u + i * 0.9 * u, my - 0.9 * u); c.quadraticCurveTo(mx + i * 0.9 * u, my + 1.3 * u, mx + 1.6 * u + i * 0.9 * u, my + 4.7 * u); c.stroke(); }
    }
    pulseStep();
    c.textAlign = 'center';
    if (cue && win) { c.font = `600 15px ${FONT}`; c.fillStyle = 'rgba(240,214,130,.98)'; c.lineWidth = 3; c.strokeStyle = 'rgba(6,12,16,.55)'; c.strokeText('Chạm!', mx, my - r1 + 24); c.fillText('Chạm!', mx, my - r1 + 24); }
    floats = floats.filter(f => (f.t += dt) < 1.15);
    for (const f of floats) { const t = f.t / 1.15; c.font = (f.big ? '600 15px ' : '500 12px ') + FONT; c.lineWidth = 3; c.strokeStyle = `rgba(6,12,16,${0.55 * (1 - t)})`; c.strokeText(f.s, f.x, f.y - 34 * t); c.fillStyle = f.big ? `rgba(246,222,140,${1 - t})` : `rgba(232,236,226,${1 - t})`; c.fillText(f.s, f.x, f.y - 34 * t); }
    if (flash > 0.01) { c.fillStyle = `rgba(${flashCol},${flash})`; c.fillRect(0, 0, W, H); flash *= Math.pow(0.02, dt); }
  }
  function update(dt) {
    breath = 0.5 - 0.5 * Math.cos(TAU * (T % CYC) / CYC);
    boost *= Math.pow(0.2, dt); gust *= Math.pow(0.12, dt); big *= Math.pow(0.3, dt); storm += ((stormOn ? 1 : 0) - storm) * Math.min(1, dt * 2.5);
    auC.set(AU()); st.breath = breath; st.boost = boost; st.gust = gust; st.storm = storm;
    bcK += ((env.bc ? 1 : 0) - bcK) * Math.min(1, dt * 1.8); duelK += ((pulseMode === 'duel' || env.duel ? 1 : 0) - duelK) * Math.min(1, dt * 3); st.bc = bcK; st.duel = duelK;
    let sx = 0, sy = 0; if (shake > 0.3) { sx = rf(-shake, shake) * 0.006; sy = rf(-shake, shake) * 0.006; shake *= 0.85; } else shake = 0;
    const dr = RM ? 0 : 1;
    cam.position.set(base.x + Math.sin(T * 0.11) * 0.16 * dr + sx, base.y + Math.sin(T * 0.17) * 0.05 * dr + sy, base.z - 0.22 * boost * dr - 0.7 * Math.min(1, big) * dr);
    cam.lookAt(V.set(tgt.x + Math.sin(T * 0.11) * 0.04 * dr + sx, tgt.y + 0.22 * storm + sy, 0));
    world.update(dt, T, st); hero.update(dt, T, st); fx.update(dt, T, st); pet.update(dt, T, st);
    V.copy(CEN).project(cam); mx = (V.x * 0.5 + 0.5) * W; my = (-V.y * 0.5 + 0.5) * H;
    if (streak > 0 && T - lastPerf > CYC * 2.2) streak = 0;
  }
  /* Tự hạ mức đồ họa khi máy đuối (chỉ khi adapt bật, tức người chơi để tự chọn). Đo khoảng cách thật giữa hai khung hình chứ không đo thời gian lệnh vẽ:
     máy nghẽn ở GPU thì lệnh vẽ vẫn trả về nhanh. Bỏ 0,75 giây đầu (dịch shader, nạp hình) và những quãng nghỉ dài (đổi tab), rồi tính theo từng đợt 1,5 tới 2 giây,
     để máy yếu không phải chịu giật lâu: dưới 40 hình/giây thì xuống bản nhẹ; bản nhẹ mà hai đợt liền vẫn dưới 22 hình/giây thì báo giao diện đổi sang cảnh Cổ điển. */
  let pN = 0, pSum = 0, pSkip = 0.75, pBad = 0;
  function pace(raw) {
    if (!(raw > 0) || raw > 0.25) { pSkip = Math.max(pSkip, 0.2); return; }
    if (pSkip > 0) { pSkip -= raw; return; }
    pSum += raw; pN++; if (pSum < (quality.low ? 2 : 1.5) || pN < 20) return;
    const avg = pSum / pN; pN = 0; pSum = 0;
    if (!quality.low) { if (avg > 1 / 40) { quality.low = true; if (composer && composer.dispose) composer.dispose(); composer = null; bloom = null; ready = false; resize(); pSkip = 0.75; if (opt.onQuality) opt.onQuality('low'); } }
    else if (avg > 1 / 22) { if (++pBad >= 2) { pBad = 0; if (opt.onSlow) opt.onSlow(); } } else pBad = 0;
  }
  function frame(ms) {
    if (dead) return; requestAnimationFrame(frame);
    const now = ms / 1000, raw = now - lastF, dt = Math.min(0.05, Math.max(0, raw)); lastF = now;
    if (!ready || !active || document.hidden) return;
    if (opt.adapt) pace(raw);
    T += dt; frameNo++;
    const busy = pulseMode || boost > 0.05 || flash > 0.01 || storm > 0.01 || shake > 0 || floats.length || rings.length || pet.busy;
    if (!busy && !opt.fullRate && (frameNo & 1)) { st.skip = dt; return; }   // lúc yên thì vẽ 30 hình mỗi giây cho đỡ tốn pin; nhịp vẫn tính theo từng khung
    const d2 = dt + (st.skip || 0); st.skip = 0;
    update(d2);
    if (!lost && hero.dirty) hero.snapshot(renderer);   // bóng của nhân vật cho pháp tướng và nguyên anh: chụp lại mỗi khi đổi hình tướng
    if (!lost) { if (composer) composer.render(); else renderer.render(scene, cam); }
    drawHud(d2);
  }
  gl.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  gl.addEventListener('webglcontextrestored', () => { lost = false; hero.dirty = true; });   // tấm vải chụp bóng nhân vật mất theo ngữ cảnh, phải chụp lại
  hud.addEventListener('pointerdown', () => {
    if (dead || plain || !opt.onTap || !ready) return;
    const now = performance.now(); if (now - lastTap < 100) return; lastTap = now;
    if (pulseMode) { pulseTap(); return; }
    const ph = (T % CYC) / CYC, e = 0.5 - 0.5 * Math.cos(TAU * ph), cyc = Math.floor(T / CYC); let kind = 'tap';
    if (e > 0.93 && used !== cyc) { kind = 'perfect'; used = cyc; streak = T - lastPerf < CYC * 2.2 ? streak + 1 : 1; lastPerf = T; }
    else if (used !== cyc) { if (e > 0.62) kind = ph < 0.5 ? 'early' : 'late'; else { kind = 'off'; streak = 0; } }
    const s = opt.onTap(kind, streak); if (s == null) return;
    floats.push({x: clamp(mx + rf(-34, 34), 50, W - 50), y: my - Rm * 0.62, t: 0, s, big: kind === 'perfect'});
    if (kind === 'perfect') { rings.push({a: r1, b: r1 * 1.3, t: 0, d: 0.6}); fx.burst(fx.center, 16); boost = 1; gust = 1; pet.fx(petEgg ? 'warm' : 'nod'); } else fx.burst(fx.center, 3);
  });
  requestAnimationFrame(frame);

  return {
    kind: '3d',
    resize,
    setRealm(r) { r = clamp(r | 0, 0, 9); if (r === realm && ready) return; realm = r; L = LOOK[r]; if (ready) applyLook(); },
    storm(on) { stormOn = on; },
    bolt(block) {   // block: 0 trúng người, 1 khiên đỡ, 2 khiên đỡ hoàn mỹ, 3 trận pháp nuốt
      const x0 = rf(-1.5, 1.5), to = new THREE.Vector3(0, block ? 1.5 : 1.05, 0.05);
      if (block) fx.shield(block >= 2);
      fx.bolt(new THREE.Vector3(x0, 3.7, -0.3), to);   // sét xuất phát ngay trên mép khung hình, để cả đường gãy khúc nằm trong tầm nhìn world.flash(RM ? 4 : block ? 18 : 30);
      flashCol = '215,225,255'; flash = RM ? 0.1 : block ? 0.22 : 0.42; shake = RM ? 0 : block ? 3 : 7; fx.burst(to, 18, true, true); gust = 1;
    },
    breakFx(bigFx) {
      flashCol = '255,240,200'; flash = RM ? 0.1 : bigFx ? 0.5 : 0.24; boost = 1; gust = 1; if (bigFx) big = 2; fx.breakFx(bigFx);
      [0, 0.16, 0.32].forEach(d => rings.push({a: r0, b: W * 0.75, t: -d, d: 1.1}));
      const el = opt.titleEl; if (el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    },
    failFx() { flashCol = '184,55,31'; flash = RM ? 0.1 : 0.3; shake = RM ? 0 : 5; },
    fight(o) { if (!ready || RM) return; fx.fight(o, {claw() { claws = 0.4; flashCol = '184,55,31'; flash = 0.32; shake = 5; }}); if (o.lt) pet.fx(o.lt === 'ho' ? 'lunge' : o.lt === 'quy' ? 'brace' : 'bless'); },
    /* linh thú: {k: 'ho' | 'quy' | 'loc', st: 0..3, egg, warm: 0..1, hurt, sleep} hoặc null; petFx(tên) cho nó một cử động (hop, love, eat, guard, evolve, hatch, gift) */
    set pet(v) { petEgg = !!(v && v.egg); pet.set(plain ? null : v); petV = v || null; },
    petFx(name) { pet.fx(name); },
    get streak() { return streak; },
    set active(v) { active = v; },
    set cue(v) { cue = !!v; },
    /* plain: chỉ vẽ cảnh, nhân vật ở giữa, không vòng nhịp, không nhận chạm (dùng cho màn tạo nhân vật) */
    set plain(v) { v = !!v; if (v === plain) return; plain = v; floats = []; rings = []; pet.set(plain ? null : petV); if (ready) { ready = false; resize(); } },
    set aura(v) { aura = v || null; },
    set path(v) { hero.setPath(v || null); pet.setPath(v || null); },
    /* Việc đang diễn ra trong game để cảnh vẽ theo: {bc: đang trong bí cảnh, sect: số tầng lầu tông môn, dis: số đệ tử, law: số pháp tắc, lamp: đèn, duel: đang tỷ thí} */
    set env(v) { const k = JSON.stringify(v || {}); if (k === envKey) return; envKey = k; env = v || {}; world.setSect(env.sect | 0); hero.setEnv(env); },
    /* n vòng thu về, cách nhau gap giây, mỗi vòng bay dur giây; xong thì gọi cb([0 hụt | 1 trúng | 2 hoàn mỹ, ...]) */
    pulse(mode, n, gap, dur, cb) { pulses = []; for (let i = 0; i < n; i++) pulses.push({at: T + dur + 0.25 + (Array.isArray(gap) ? gap[i] : i * gap), dur, res: null}); pulseMode = mode; pulseCb = cb; },
    cancelPulse() { pulseMode = null; pulseCb = null; pulses = []; },
    get busy() { return !!pulseMode; },
    get quality() { return quality.low ? 'low' : 'high'; },
    dispose() { dead = true; pulseMode = null; pulseCb = null; try { if (composer && composer.dispose) composer.dispose(); renderer.dispose(); renderer.forceContextLoss(); } catch (e) { /* đã mất sẵn */ } },
    debug: {set time(v) { T = v; }, look: LOOK, pace(avg) { pSkip = 0; pN = 119; pSum = avg * 119; pace(avg); }, get pulse() { const p = pulses.find(q => q.res == null); return pulseMode ? {mode: pulseMode, eta: p ? p.at - T : null, left: pulses.filter(q => q.res == null).length} : null; }, three: {scene, cam, renderer}}
  };
}
if (typeof window !== 'undefined') window.makeScene3D = makeScene3D;
