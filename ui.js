/* ===== Giao diện ===== */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]));
const fmt = TD.fmt, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pct = x => Math.round(x * 100) + '%';
const mult = x => '×' + String(Math.round(x * 100) / 100).replace('.', ',');
const dur = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), q = s % 60; return h ? `${h} giờ ${m} phút` : m ? `${m} phút ${q} giây` : `${q} giây`; };
const KEY = 'dang-tien-lo.save.v1';
const TABS = [['tu', 'Tu luyện', 0], ['hunt', 'Lịch luyện', 1], ['me', 'Nhân vật', 0], ['cave', 'Động phủ', 3], ['mk', 'Phường thị', 5]];
const SLOT = {w: 'Vũ khí', a: 'Hộ giáp', c: 'Linh bội'}, SLOT_EFF = {w: 'công kích', a: 'sinh mệnh', c: 'tốc độ tu luyện'};
let sheetOff = 0, S = null, tab = 'tu', logSeen = -1, chipsSeen = '', lastFight = null, sheetOn = false, sheetAt = 0, sheetQ = [], kiepOn = false, kiepTimer = 0, evTitle = '', toastT = 0, lastT = Date.now(), resetArm = false, bootAt = 0, busy = false, bcOn = false, lock = false, mhId = 0, outArm = 0, tmMis = -1;
const cloud = {ref: null, on: false, busy: false, at: 0, remote: null};

/* ----- Tranh động (scene.js) ----- */
const coach = {on: false, step: 0};
/* Bản 0.10: mỗi nhịp trúng phải thấy ngay trên thanh tu vi (thanh nhảy và sáng lên), năm chấm dưới thanh đếm chuỗi giữ nhịp, đủ năm là nhập định. */
const VIB_KEY = 'dang-tien-lo.vib.v1'; let vibOn = true, zenT = 0, zenAt = -9;
try { vibOn = localStorage.getItem(VIB_KEY) !== '0'; } catch (e) { /* không đọc được thì để mặc định */ }
function buzz(pat) { try { if (vibOn && navigator.vibrate) navigator.vibrate(pat); } catch (e) { /* máy không rung được thì thôi */ } }
function tuBar() { const st = TD.stageInfo(S.stage), p = Math.min(1, S.tu / st.need); $('#tu-fill').style.width = (p * 100).toFixed(1) + '%'; $('#tu-bar').classList.toggle('full', p >= 1); setT('#tu-num', `Tu vi ${fmt(S.tu)} / ${fmt(st.need)}`); }
function pipsDraw() {
  const ts = TD.tapState(), flash = performance.now() - zenAt < 1300, el = $('#pips'), n = flash ? ts.n : ts.pips;
  el.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i < n)); el.classList.toggle('zen', flash);
  if (el._n !== ts.n) { el._n = ts.n; el.classList.toggle('n4', ts.n === 4); el.title = ts.n === 4 ? 'Giữ nhịp: có đạo quả Tĩnh tâm, sáng đủ bốn chấm là nhập định' : 'Giữ nhịp: sáng đủ năm chấm là nhập định'; }   // có Tĩnh tâm thì chỉ còn bốn chấm
}
function barHit(zen) { const bar = $('#tu-bar'); bar.classList.remove('hit', 'zen'); void bar.offsetWidth; bar.classList.add(zen ? 'zen' : 'hit'); tuBar(); }
function zenFx(g) {
  zenAt = performance.now(); Sfx.play('zen'); buzz([14, 40, 22]);
  const z = $('#zen'); z.innerHTML = `Nhập định<small>Tu vi +${fmt(g)}</small>`; z.classList.remove('on'); void z.offsetWidth; z.classList.add('on');
  clearTimeout(zenT); zenT = setTimeout(pipsDraw, 1350);
}
function onTap(kind, streak) {
  if (!S || !S.created || sheetOn || cm.on) return null;
  const perfect = kind === 'perfect', near = kind === 'early' || kind === 'late', g = TD.tap(perfect ? 'perfect' : near ? 'near' : kind === 'off' ? 'off' : 'tap', Math.max(0, streak - 1)), ts = TD.tapState();
  Sfx.play(perfect ? 'perfect' : near ? 'good' : kind === 'off' ? 'off' : 'tap', streak);
  if (perfect || near) { barHit(ts.zen); if (perfect) buzz(8); }
  if (ts.zen) zenFx(g);
  pipsDraw();
  if (perfect && coach.on && coach.step === 0) setTimeout(() => { if (coach.on && coach.step === 0) { coach.step = 1; coachShow(); } }, 800);
  return ts.zen ? `Nhập định  +${fmt(g)}` : perfect ? (streak > 1 ? `Trúng nhịp ×${streak}  +${fmt(g)}` : `Trúng nhịp  +${fmt(g)}`) : kind === 'early' ? `Sớm  +${fmt(g)}` : kind === 'late' ? `Trễ  +${fmt(g)}` : `+${fmt(g)}`;
}
/* Đồ họa: mặc định dựng cảnh 3D (three.js). Người chơi chọn Cổ điển, máy không dựng được WebGL, hoặc cảnh 3D bản nhẹ vẫn giật, thì dùng cảnh Canvas cũ.
   Lựa chọn và ghi nhớ «máy này chậm» giữ theo từng máy. ?gfx= là tay nắm cho bộ chạy thử. */
const GFX_KEY = 'dang-tien-lo.gfx.v1', GFX_SLOW = 'dang-tien-lo.gfxslow.v1', GFX_Q = /[?&]gfx=(3d|low|2d)/.exec(location.search);
let gfxPref = 'auto', gfxSlow = false, gfxWhy = '', gfxSwap = false;
try { gfxPref = localStorage.getItem(GFX_KEY) || 'auto'; gfxSlow = !!localStorage.getItem(GFX_SLOW); } catch (e) { /* không đọc được thì để tự chọn */ }
function mkClassic() { $('#cv3').hidden = true; const s = makeScene($('#cv'), {onTap, onPulse, titleEl: $('#realm')}); s.kind = '2d'; return s; }
function mkScene() {
  const want = GFX_Q ? GFX_Q[1] : gfxPref === 'auto' && gfxSlow ? '2d' : gfxPref; let s = null;
  gfxWhy = want !== '2d' ? '' : GFX_Q || gfxPref === '2d' ? 'pref' : 'slow';
  if (want !== '2d') {
    if (typeof makeScene3D === 'function') { try { s = makeScene3D($('#cv'), $('#cv3'), {onTap, onPulse, titleEl: $('#realm'), quality: want === 'low' ? 'low' : 'high', force: !!GFX_Q, adapt: !GFX_Q && gfxPref === 'auto', onSlow}); } catch (e) { s = null; } }
    if (!s) gfxWhy = 'nogl';
  }
  return s || mkClassic();
}
function onPulse(res) { Sfx.play(res === 2 ? 'hit2' : res === 1 ? 'hit' : 'miss'); }
function onSlow() { gfxSwap = true; if (!(S && S.created)) toClassic(); }   // đang ở màn tạo nhân vật thì đổi ngay; đang chơi thì vòng làm mới giao diện sẽ đổi lúc rảnh
let Scene = mkScene(); const Intro = makeScene($('#cv0'), {});
/* tiếng đi kèm các hiệu ứng của cảnh: bọc lại một lần ở đây thay vì sửa từng chỗ gọi */
function sceneWrap() {
  const wrap = (k, fn) => { const o = Scene[k].bind(Scene); Scene[k] = (...a) => { fn(...a); return o(...a); }; };
  wrap('breakFx', big => Sfx.play(big ? 'breakBig' : 'break')); wrap('failFx', () => Sfx.play('fail')); wrap('bolt', block => Sfx.play(block ? 'guard' : 'thunder')); wrap('fight', o => Sfx.play('slash', !!(o && o.win))); wrap('setRealm', r => Sfx.realm(r));
}
sceneWrap();
/* Màn tạo nhân vật. Cảnh 3D thì dời luôn hai canvas của cảnh chính lên khung tranh ở đầu màn ấy, khỏi phải dựng thêm một cảnh WebGL thứ hai; vào game thì dời về.
   Cảnh Cổ điển thì dùng tranh Canvas riêng (Intro) như các bản trước. */
function introShow() {
  if (Scene.kind === '3d') { const art = $('.cr-art'); art.classList.add('g3'); art.append($('#cv3'), $('#cv')); Scene.plain = true; Scene.path = null; Scene.env = {}; Scene.storm(false); Scene.setRealm(0); Scene.aura = auraOf(); Scene.active = true; Scene.resize(); }
  else { Scene.active = false; Intro.resize(); Intro.active = true; }
}
function introHide() {
  const art = $('.cr-art'); if (art.classList.contains('g3')) { art.classList.remove('g3'); $('#scene').prepend($('#cv3')); $('#cv3').after($('#cv')); if (Scene.kind === '3d') Scene.plain = false; }
  Intro.active = false;
}
function introAura() { if (Scene.kind === '3d') Scene.aura = auraOf(); else Intro.aura = auraOf(); }
/* Cảnh 3D bản nhẹ mà vẫn giật: đổi sang cảnh Cổ điển ngay trong lúc chơi và ghi nhớ cho lần mở sau. Chờ lúc không có vòng nhịp nào đang bay, không giữa thiên kiếp. */
function toClassic() {
  if (Scene.kind !== '3d' || Scene.busy || kiepOn) return false;
  const on = !!(S && S.created) && !$('#creator').classList.contains('on'), intro = $('.cr-art').classList.contains('g3');
  if (intro) introHide();
  Scene.dispose(); Scene = mkClassic(); sceneWrap(); gfxWhy = 'slow'; gfxSwap = false; gfxSlow = true;
  try { localStorage.setItem(GFX_SLOW, '1'); } catch (e) { /* không ghi nhớ được thì lần sau đo lại */ }
  Scene.aura = auraOf(); Scene.path = S ? S.path : null; Scene.resize();
  if (on) { Scene.active = true; Scene.setRealm(TD.stageInfo(S.stage).r); toast('Cảnh 3D chạy chậm trên máy này nên game đổi sang cảnh Cổ điển. Muốn đổi lại thì vào Thiết lập.'); }
  else if (intro) introShow();
  return true;
}
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(ev, () => Sfx.resume(), true);   // trình duyệt chỉ cho phát tiếng sau khi người chơi chạm vào trang; với màn cảm ứng, lần nhấc tay mới được tính
window.DTL_DEBUG = {get Scene() { return Scene; }, toClassic, slow: onSlow, get comic() { return cm; }, tap: (kind, streak) => onTap(kind, streak)};   // tay nắm cho bộ chạy thử tự động, game không dùng tới
const ELC = {kim: '#f0d98a', moc: '#8fe0a0', thuy: '#8fc8ff', hoa: '#ff9a6b', tho: '#e0b878', loi: '#c9b6ff', bang: '#b6f0ff', phong: '#a8f0d0'};
const auraOf = () => S && S.root ? ELC[S.root.v || S.root.els[0]] : null;

/* ----- Tiện ích hiển thị ----- */
function setT(sel, s) { const el = typeof sel === 'string' ? $(sel) : sel; if (el && el._t !== s) { el._t = s; el.textContent = s; } }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
const rw = (t, d, right) => `<div class="rw"><div><p class="t">${t}</p>${d ? `<p class="d">${d}</p>` : ''}</div>${right || ''}</div>`;
function attrHtml() {
  const A = [['ngo', 'Ngộ tính', 'đột phá dễ hơn'], ['van', 'Khí vận', 'kỳ ngộ, chiến lợi phẩm tốt hơn'], ['cot', 'Căn cốt', 'sinh mệnh và công kích']];
  return `<dl class="attrs">${A.map(([k, n, d]) => `<div><dt>${n}<small>${d}</small></dt><dd><span class="ab"><i style="width:${S.attr[k] * 10}%"></i></span><b class="num">${S.attr[k]}</b></dd></div>`).join('')}</dl>`;
}
function rootKeys() { return S.root.v ? [S.root.v] : S.root.els; }
const elsHtml = () => `<p class="els">${rootKeys().map(k => `<span class="el ${k}">${TD.EL[k][0]}</span>`).join('')}</p>`;

/* ----- Bảng nổi ----- */
function openSheet(html, clear, snd) { if (!clear) Sfx.play(snd || 'sheet'); $('#sheet-box').innerHTML = html; const sh = $('#sheet'); sh.classList.toggle('clear', !!clear); sh.classList.add('on'); $('#sheet-box').scrollTop = 0; sheetOn = true; sheetAt = performance.now(); }
function closeSheet() { $('#sheet').classList.remove('on'); sheetOn = false; sheetOff = performance.now(); resetArm = false; if (sheetQ.length) { const n = sheetQ.shift(); openSheet(n[0], n[1]); } }
function queueSheet(html, clear) { if (sheetOn) sheetQ.push([html, clear]); else openSheet(html, clear); }
function chapterHtml(r, notes) {   // notes: những dòng đạo quả vừa trổ ở bước này (lôi ấn, hạt lửa tiền kiếp)
  return `<p class="kick">Đại cảnh giới thứ ${r + 1}</p><h2>${TD.REALMS[r].name}</h2><p>${TD.CHAPTER[r]}</p><p class="d">${r < 9 ? `Thọ nguyên tăng lên ${fmt(TD.lifeMax())} năm. Linh khí hấp thu nhanh gấp 4 lần cảnh giới trước.` : 'Thọ cùng trời đất. Phía trước là Tiên giới, trọng thiên này nối trọng thiên khác.'}</p>${notes && notes.length ? `<ul class="sum fr-notes">${notes.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}<button class="seal" data-act="close"><b>Tiếp tục tu hành</b></button>`;
}
function offlineSheet(sum) {
  queueSheet(`<p class="kick">Xuất quan</p><h2>Bế quan ${dur(sum.sec)}</h2><ul class="sum"><li>Tu vi +${fmt(sum.tu)}</li>${sum.stones >= 1 ? `<li>Thu về ${fmt(sum.stones)} linh thạch</li>` : ''}${sum.herb >= 1 ? `<li>Thu về ${fmt(Math.floor(sum.herb))} linh thảo</li>` : ''}${sum.fights ? `<li>Phân thân và khôi lỗi hạ ${fmt(sum.fights)} yêu thú</li>` : ''}${sum.pills ? `<li>Lò đan luyện được ${sum.pills} viên đan</li>` : ''}${sum.mis ? `<li>Đệ tử làm xong ${sum.mis} nhiệm vụ tông môn, xem tin báo ở mục Động phủ</li>` : ''}${sum.lt ? `<li>${esc(sum.ltName)} tha về ${fmt(sum.lt)} ${sum.ltMat}</li>` : ''}${sum.tri ? `<li>Đạo quả Tri âm: ${sum.tri} tri kỷ thay phiên canh lò, tu luyện lúc vắng mặt +${10 * sum.tri}%</li>` : ''}${sum.ups ? `<li>Tự đột phá ${sum.ups} tiểu cảnh giới, nay là ${TD.stageName(S.stage).full}</li>` : ''}</ul><p class="d">Lúc vắng mặt ngươi quy tức bế quan: vẫn tu luyện, tuổi không tăng.${sum.capped ? ` Mỗi lần tính tối đa ${sum.capH} giờ.` : ''}${sum.bc ? ` Ngươi đã rời ${sum.bc.name} ở tầng ${sum.bc.floor}, đồ đang mang đã về túi.` : ''}</p><button class="seal" data-act="close"><b>Tiếp tục tu hành</b></button>`);
}

/* ----- Từng mục ----- */
function vTu() {
  const t = S.tech, tc = TD.techCost();
  return `<div class="acts"><button class="seal" data-act="break" id="b-break"><b id="b-break-t">Đột phá</b><small id="b-break-s"></small></button>
<div class="acts-side"><button class="chip-btn" data-act="pill" data-id="tk" id="b-tk"></button><button class="chip-btn" data-act="pill" data-id="pc" id="b-pc"></button></div></div>
<div class="chips" id="chips"></div>
${S.path === 'the' && S.sk.t2 ? '<button class="line" data-act="khotu" id="b-kt"><span id="kt-t"></span><span class="cost" id="kt-s"></span></button>' : ''}
<article class="card"><header><h3>Công pháp</h3><span class="q${t.tier}">${TD.TIERS[t.tier]} phẩm</span></header>
<p class="big">${esc(t.name)}</p><p class="d">Tầng ${t.lvl}/9 · tốc độ tu luyện ${mult(TD.techMult())}</p>
${t.lvl < 9 ? `<button class="line" data-act="tech" data-cost="${tc}"><span>Tham ngộ lên tầng ${t.lvl + 1}</span><span class="cost">${fmt(tc)} linh thạch</span></button>` : '<p class="d">Đã luyện tới viên mãn. Muốn nhanh hơn phải tìm công pháp phẩm cao hơn từ thủ lĩnh các vùng.</p>'}</article>
<section class="logbox"><div class="lb-h"><h3>Nhật ký tu hành</h3><button class="sm" data-act="ckOpen" id="b-ck">Truyện ký</button></div><ol class="log" id="log"></ol></section>`;
}
function fightHtml(r) {
  if (!r) return '<p class="d">Chưa giao chiến. Yêu thú rơi linh thạch, linh thảo, yêu đan, đôi khi cả pháp bảo.</p>';
  if (r.err) return `<p class="d">${esc(r.err)}</p>`;
  return `<p class="big ${r.win ? '' : 'bad'}">${r.win ? 'Hạ' : 'Thua'} ${esc(r.name)}</p><p class="d">Mất ${pct(Math.max(0, r.lost))} sinh mệnh${r.loot.length ? ' · ' + r.loot.map(esc).join(' · ') : ''}${r.ki ? ' · Kiếm ý ' + r.ki + ' tầng' : ''}${r.fire ? ' · tiên hỏa thiêu trước ' + pct(r.fire) : ''}${r.lt && S.lt.b ? ' · ' + esc(S.lt.b.name) + (r.lt === 'ho' ? ' cắn trước một đòn' : r.lt === 'quy' ? ' gánh bớt đòn' : r.win ? ' liếm lành vết thương' : ' chưa kịp giúp gì') : ''}${r.ltHurt && S.lt.b ? ' · ' + esc(S.lt.b.name) + ' bị thương' : ''}</p>`;
}
function vHunt() {
  const zi = S.zone, z = TD.ZONES[zi], st = TD.stats();
  const lvl = x => x < 0.15 ? ['dễ', 'q1'] : x < 0.45 ? ['vừa sức', 'q2'] : x < 0.95 ? ['nguy hiểm', 'q4'] : ['quá sức', 'bad'];
  const [a, ac] = lvl(TD.threat('mob')), [bq, bc] = lvl(TD.threat('boss'));
  return `<article class="card"><div class="znav"><button class="sm" data-act="zone" data-id="-1" ${zi <= 0 ? 'disabled' : ''} aria-label="Vùng trước">‹</button>
<div><p class="big">${z.name}</p><p class="d">Hợp với ${TD.stageName(z.st).full} · yêu thú <span class="${ac}">${a}</span></p>${S.path === 'kiem' ? `<p class="d" id="ki-note"></p>` : ''}</div>
<button class="sm" data-act="zone" data-id="1" ${zi >= S.zoneMax ? 'disabled' : ''} aria-label="Vùng sau">›</button></div></article>
<div class="vit"><span>Sinh mệnh</span><div class="bar hp"><i id="hp-fill"></i></div><span class="num" id="hp-num"></span></div>
<div class="acts"><button class="seal" data-act="hunt" id="b-hunt"><b>Săn yêu thú</b><small>Công kích ${fmt(st.atk)} · sinh mệnh ${fmt(st.hp)}</small></button>
<div class="acts-side"><button class="chip-btn" data-act="auto" id="b-auto"></button><button class="chip-btn" data-act="pill" data-id="hx" id="b-hx"></button></div></div>
<article class="card" id="fbox">${fightHtml(lastFight)}</article>
<article class="card"><header><h3>Thủ lĩnh vùng</h3><span class="d num" id="boss-prog"></span></header>
<p class="big">${z.boss}</p><p class="d">Mức độ: <span class="${bc}">${bq}</span>${S.bossDone[zi] ? ' · đã từng hạ' : ' · hạ lần đầu sẽ mở vùng kế tiếp'}</p>
<button class="line" data-act="boss" id="b-boss"><span id="boss-t">Khiêu chiến</span><span class="cost" id="boss-s"></span></button></article>
${S.stage >= 13 ? `<article class="card"><header><h3>Bí cảnh</h3><span class="d num" id="bc-tok"></span></header><p class="d" id="bc-sub"></p>
<div class="two"><button class="sm" data-act="bcPerks">Bí thuật<small id="bc-jade"></small></button><button class="sm" data-act="bcOpen" id="b-bc"></button></div></article>` : ''}`;
}
function vMe() {
  const r = S.root, g = TD.ROOTS[r.g], st = TD.stats(), keys = rootKeys();
  const gear = ['w', 'a', 'c'].map(k => {
    const it = S.gear[k]; if (!it) return rw(SLOT[k], 'Chưa có. Săn yêu thú hoặc ghé phường thị.');
    const cst = TD.enhCost(k);
    return rw(`<span class="q${it.rar}">${esc(it.name)}</span>${S.glv[k] ? ' +' + S.glv[k] : ''}`, `${SLOT[k]} · ${TD.RAR[it.rar]} phẩm bậc ${it.tier + 1} · ${SLOT_EFF[k]} +${pct(TD.gearBonus(k))}`,
      S.glv[k] < 9 ? `<button class="sm" data-act="enh" data-id="${k}" data-cost="${cst.stones}" ${S.mats.ore < cst.ore ? 'data-off="1"' : ''}>Cường hóa<small>${fmt(cst.stones)} · ${cst.ore} khoáng</small></button>`
        : it.rar >= 4 && it.tier >= 8 ? '<span class="chip max" title="Thiên phẩm, bậc 9, cường hóa +9: không còn món nào mạnh hơn">Kịch trần</span>' : '<span class="chip" title="Cường hóa đã tới +9. Món phẩm hoặc bậc cao hơn vẫn mạnh hơn món này">+9 tối đa</span>');   // hết cường hóa được thì nói rõ, kẻo người chơi phải hỏi món này đã là nhất chưa
  }).join('');
  const pills = Object.keys(TD.PILLS).filter(k => S.pills[k] > 0 || k === 'hx' || k === 'tk').map(k => rw(`${TD.PILLS[k].name} <span class="d num">×${S.pills[k]}</span>`, TD.PILLS[k].desc, `<button class="sm" data-act="pill" data-id="${k}" ${S.pills[k] > 0 ? '' : 'disabled'}>Dùng</button>`)).join('');
  return `<article class="card"><header><h3>Linh căn</h3><span class="rg${r.g}">${g.name}</span></header>${elsHtml()}
<p class="d">Tốc độ tu luyện ${mult(g.mult)}. ${keys.map(k => TD.EL[k][0] + ': ' + TD.EL[k][1].toLowerCase()).join('; ')}.</p></article>
${frBoxHtml()}
${S.stage >= 6 ? '<article class="card" id="th-box"></article>' : ''}
${S.stage >= 6 ? '<article class="card" id="ld-box"></article>' : ''}
<article class="card" id="ach-box"></article>
${pathCard()}
${S.stage >= 21 ? '<article class="card" id="pt-box"></article>' : ''}
<article class="card"><h3>Tư chất</h3>${attrHtml()}</article>
<article class="card"><header><h3>Pháp bảo</h3><span class="d num">Khoáng thạch ×${Math.floor(S.mats.ore)}</span></header>${gear}</article>
<article class="card"><h3>Đan dược</h3>${pills}</article>
<article class="card"><h3>Chỉ số</h3><p class="d">Sinh mệnh ${fmt(st.hp)} · công kích ${fmt(st.atk)} · bạo kích ${pct(st.crit)} · né tránh ${pct(st.dodge)}</p>
<p class="d">Linh thảo ×${Math.floor(S.mats.herb)} · yêu đan ×${Math.floor(S.mats.core)} · khoáng thạch ×${Math.floor(S.mats.ore)}</p>
<p class="d">Đã hạ ${fmt(S.stat.wins)} yêu thú · thổ nạp trúng nhịp ${fmt(S.stat.perfect)} lần · tu hành ${dur(S.stat.play)}</p></article>`;
}
function vCave() {
  const rows = Object.keys(TD.CAVE).map(k => {
    const cv = TD.CAVE[k], L = S.cave[k], cst = TD.caveCost(k), mx = cv.max && L >= cv.max;
    return rw(`${cv.name} <span class="d num">cấp ${L}</span>`, mx ? cv.desc(L) : `${cv.desc(L)} → ${cv.desc(L + 1)}`, mx ? '' : `<button class="sm" data-act="up" data-id="${k}" data-cost="${cst}">Nâng<small>${fmt(cst)}</small></button>`);
  }).join('');
  const rec = TD.RECIPES.map(rc => {
    if (rc.need && !(S.path && S.sk[rc.need])) return '';
    const ok = S.cave.dl >= rc.lv;
    return rw(`${TD.PILLS[rc.id].name} <span class="d num">×${S.pills[rc.id]}</span>`, ok ? `${rc.herb} linh thảo${rc.core ? ' · ' + rc.core + ' yêu đan' : ''}` : `Cần Đan Lô cấp ${rc.lv}`, `<button class="sm" data-act="craft" data-id="${rc.id}" data-h="${rc.herb}" data-c="${rc.core}" ${ok ? '' : 'data-off="1"'}>Luyện</button>`);
  }).join('');
  return `${TD.ltInfo().open ? '<article class="card" id="lt-box"></article>' : ''}${S.stage >= 29 ? '<article class="card" id="tm-box"></article>' : ''}${S.stage >= 17 ? '<article class="card" id="mh-box"></article>' : ''}<article class="card"><h3>Công trình</h3>${rows}</article>
<article class="card"><header><h3>Luyện đan</h3><span class="d">${S.cave.dl ? 'Thành đan ' + pct(TD.alchChance()) : 'Chưa có Đan Lô'}</span></header>
<p class="d">Linh thảo <b class="num" id="m-herb"></b> · yêu đan <b class="num" id="m-core"></b></p>${rec}</article>`;
}
function vMk() {
  const m = S.market;
  const pills = Object.keys(TD.PILLS).filter(k => m.stock[k] > 0 || k === 'hx' || k === 'tk' || k === 'pc').map(k => {
    const p = TD.price(k), n = m.stock[k] || 0, sp = TD.sellPrice(k);
    return rw(`${TD.PILLS[k].name} <span class="d num">còn ${n}${sp ? ' · ngươi có ' + S.pills[k] : ''}</span>`, TD.PILLS[k].desc, `<div class="two">${sp ? `<button class="sm" data-act="sell" data-id="${k}" ${S.pills[k] > 0 ? '' : 'disabled'}>Bán<small>${fmt(sp)}</small></button>` : ''}<button class="sm" data-act="buy" data-id="${k}" data-cost="${p}" ${n > 0 ? '' : 'data-off="1"'}>Mua<small>${fmt(p)}</small></button></div>`);
  }).join('');
  const gear = m.gear.length ? m.gear.map((it, i) => {
    const cur = S.gear[it.slot], better = !cur || TD.itemBonus(it) > TD.itemBonus(cur), p = TD.gearPrice(it);
    return rw(`<span class="q${it.rar}">${esc(it.name)}</span>`, `${SLOT[it.slot]} · ${TD.RAR[it.rar]} phẩm bậc ${it.tier + 1} · ${SLOT_EFF[it.slot]} +${pct(TD.itemBonus(it))}${cur ? ' (đang dùng +' + pct(TD.itemBonus(cur)) + ')' : ''}`,
      `<button class="sm" data-act="buyg" data-id="${i}" data-cost="${p}" ${better ? '' : 'data-off="1"'}>${better ? 'Mua' : 'Yếu hơn'}<small>${fmt(p)}</small></button>`);
  }).join('') : '<p class="d">Sạp pháp bảo đã bán hết.</p>';
  const tech = m.tech != null && m.tech > S.tech.tier ? `<article class="card"><h3>Công pháp</h3>${rw(`<span class="q${m.tech}">Ngọc giản ${TD.TIERS[m.tech]} phẩm</span>`, `Tốc độ tu luyện ${mult(TD.TIER_MULT[m.tech])}, đang dùng ${mult(TD.TIER_MULT[S.tech.tier])}`, `<button class="sm" data-act="buyt" data-cost="${TD.techPrice(m.tech)}">Mua<small>${fmt(TD.techPrice(m.tech))}</small></button>`)}</article>` : '';
  return `<p class="d">Phường thị của tán tu. Hàng mới về sau <b class="num" id="mk-t"></b>.</p><article class="card"><h3>Đan dược</h3>${pills}</article><article class="card"><h3>Pháp bảo</h3>${gear}</article>${tech}`;
}
const VIEWS = {tu: vTu, hunt: vHunt, me: vMe, cave: vCave, mk: vMk};
function renderTabs() {
  $('#tabs').innerHTML = TABS.map(([id, name, need]) => `<button role="tab" data-act="tab" data-id="${id}" id="tab-${id}" aria-selected="${tab === id}" class="${S.stage < need ? 'lock' : ''}"><svg class="ic" aria-hidden="true"><use href="#i-${id}"/></svg><span>${name}</span></button>`).join('');
}
function draw() { $('#app').classList.toggle('big', tab === 'tu'); $('#view').innerHTML = VIEWS[tab](); chipsSeen = ''; refresh(); }

/* ----- Cập nhật số liệu mỗi nhịp, không dựng lại nút bấm ----- */
function refresh() {
  if (!S || !S.created) return;
  const st = TD.stageInfo(S.stage), nm = TD.stageName(S.stage), rate = TD.rate(), b = TD.breakInfo();
  setT('#h-age', (tab === 'tu' ? '' : nm.full + ' · ') + (st.r < 9 ? `${Math.floor(S.age)} / ${fmt(TD.lifeMax())} tuổi` : `${fmt(Math.floor(S.age))} tuổi`));
  $('#realm').classList.toggle('long', nm.realm.length > 8);
  setT('#h-stones', fmt(Math.floor(S.stones)));
  setT('#r-name', nm.realm); setT('#r-sub', nm.sub);
  tuBar(); setT('#tu-rate', `+${fmt(rate)}/giây`); pipsDraw();
  const sk = Scene.streak;
  setT('#hint', sk >= 2 ? `Thổ nạp liên hoàn ×${sk}` : '');
  Scene.cue = (coach.on && coach.step === 0) || S.stat.perfect < 5 || (kiepOn && !S.flags.guard);
  if (gfxSwap) toClassic();
  if (Scene.kind === '3d') { const h = S.tm.halls, lv = S.tm.on ? h.kinh + h.vo + h.dan + h.tran : -1; Scene.env = {bc: !!(S.bc && S.bc.run), sect: lv < 0 ? 0 : Math.min(4, 1 + Math.floor(lv / 4)), dis: Math.min(3, S.mh.list.length), law: Math.min(3, Object.keys(S.pt.lv).filter(k => S.pt.lv[k] > 0).length), lamp: Object.keys(S.st.seen).length > 0 && S.st.end !== 'tat'}; }   // cảnh 3D vẽ theo những gì ngươi đã có: tông môn, đệ tử, pháp tắc, ngọn đèn   // mấy lần đầu hiện chữ «Chạm!» đúng nhịp cho dễ bắt
  refreshQuest();
  const tt = $('#tab-tu'); if (tt) tt.classList.toggle('dot', b.ready && tab !== 'tu');
  const li = TD.ltInfo(), ltDot = li.open && (li.state === 'offer' || li.state === 'old' || (li.egg && li.egg.ready) || (li.b && ((li.b.evo && li.b.evo.ok) || (li.ch >= 3 && !li.b.hurt))));
  const tc = $('#tab-cave'); if (tc) tc.classList.toggle('dot', tab !== 'cave' && (ltDot || (S.stage >= 17 && (!!S.mh.cand || S.mh.list.some(d => d.hurt > 0) || (S.stage >= 29 && !S.tm.on)))));
  petSync();
  const th = $('#tab-hunt'); if (th) th.classList.toggle('dot', S.stage >= 13 && tab !== 'hunt' && (!!S.bc.run || S.bc.tok >= TD.bcInfo().max));
  const tm = $('#tab-me'), pi = S.stage >= 9 ? TD.pathInfo() : null; if (tm) tm.classList.toggle('dot', tab !== 'me' && ((S.stage >= 9 && (!pi || pi.skills.some(x => x.can))) || (S.stage >= 21 && S.pt.ch >= 3)));
  if (tab === 'tu') {
    const bb = $('#b-break');
    if (bb) {
      bb.disabled = !b.ready || busy; bb.classList.toggle('ready', b.ready && !busy);
      setT('#b-break-t', b.type === 'kiep' ? (S.stage >= TD.LAST ? 'Phi thăng' : 'Độ thiên kiếp') : b.major ? 'Đột phá đại cảnh giới' : 'Đột phá');
      const nu = TD.nextUnlock(), tease = nu && nu.left === 1 ? ` · mở ${nu.name}` : '';   // tầng kế tiếp mở thứ gì thì báo trước
      setT('#b-break-s', busy ? 'Đang xung quan, chạm theo nhịp' : b.ready ? `${b.next.full}${tease} · ${b.type === 'kiep' ? b.strikes + ' đạo lôi kiếp' + (b.full ? ' (Vô lộ: bớt ' + (b.full - b.strikes) + ')' : '') : b.sure ? 'Tĩnh tâm: chắc chắn thành' : 'tỷ lệ ' + pct(b.chance) + (b.chance < 1 ? ', xung quan thêm tới 18%' : '')}` : `Tới ${b.next.full} còn ${dur((st.need - S.tu) / rate)}${tease}`);
      const tk = $('#b-tk'), pc = $('#b-pc');
      setT(tk, `Tụ Khí Đan ×${S.pills.tk}`); tk.disabled = S.pills.tk < 1;
      setT(pc, S.pcReady ? 'Phá Cảnh Đan: đã uống' : `Phá Cảnh Đan ×${S.pills.pc}`); pc.disabled = S.pills.pc < 1 || S.pcReady;
      const bck = $('#b-ck'), si = TD.storyInfo(); if (bck) { bck.classList.toggle('hot', !!si.id); setT(bck, si.id ? 'Truyện ký · có hồi mới' : 'Truyện ký'); }
      const ch = [];
      if (TD.expired()) ch.push('<span class="chip b">Thọ nguyên cạn: tu luyện −30%</span>');
      for (const f of S.buffs) ch.push(`<span class="chip g">${esc(f.name)} ${mult(f.mult)} · ${Math.ceil(f.left)} giây</span>`);
      if (S.pcReady) ch.push('<span class="chip g">Dược lực Phá Cảnh Đan</span>');
      if (S.insight > 0) ch.push(`<span class="chip g">Minh ngộ +${S.insight}%</span>`);
      if (S.insight < 0) ch.push(`<span class="chip b">Tâm ma ${S.insight}%</span>`);
      if (S.pity > 0) ch.push(`<span class="chip">Rút kinh nghiệm ${S.pity} lần thất bại</span>`);
      if (S.tox >= 1) ch.push(`<span class="chip${S.tox >= 60 ? ' b' : ''}">Đan độc ${Math.round(S.tox)}%</span>`);
      if (S.autoMinor) ch.push('<span class="chip">Tự đột phá tiểu cảnh giới</span>');
      if (si.lives) ch.push(`<span class="chip g">Di sản ${si.lives} đời: tu luyện +${si.legacy}%</span>`);
      if (si.lives) for (const c of TD.fruitChips()) ch.push(`<span class="chip g">${esc(c)}</span>`);
      if (S.path === 'kiem') ch.push(`<span class="chip g">Kiếm ý ${TD.kiNow()}/${TD.kiCap()} tầng · tu luyện +${2 * TD.kiNow()}%</span>`);
      if (S.path === 'the' && S.sk.t4 && TD.loiVan()) ch.push(`<span class="chip g">Lôi văn ×${TD.loiVan()}</span>`);
      if (S.path === 'dan' && S.sk.d4) ch.push(`<span class="chip g">Bồi nguyên ${Math.min(S.boiNguyen, 10 * S.sk.d4)}/${10 * S.sk.d4}</span>`);
      const kt = $('#b-kt'); if (kt) { setT('#kt-t', !S.khotu ? 'Khổ tu: tắt' : S.ktRest ? 'Khổ tu: đang dưỡng sức' : 'Khổ tu: đang bật'); setT('#kt-s', !S.khotu ? `bật để tu luyện +${20 * S.sk.t2}%` : S.ktRest ? `sinh mệnh ${pct(S.hpf)}, lên 90% sẽ tu tiếp` : `+${20 * S.sk.t2}% tu luyện · hao 1% sinh mệnh mỗi giây`); }
      const html = ch.join(''); if (html !== chipsSeen) { chipsSeen = html; $('#chips').innerHTML = html; }
      const lg = $('#log');
      if (lg && (logSeen !== S.logN || !lg.childElementCount)) { logSeen = S.logN; lg.innerHTML = S.log.slice(-40).reverse().map(l => `<li class="${l.k}"><time>${l.a} tuổi</time><span>${esc(l.x)}</span></li>`).join(''); }
    }
  } else if (tab === 'hunt') {
    const hf = $('#hp-fill');
    if (hf) {
      hf.style.width = (S.hpf * 100).toFixed(1) + '%'; setT('#hp-num', pct(S.hpf));
      if (S.path === 'kiem') { const cz = TD.kiCapAt(S.zone), cap = TD.kiCap(); setT('#ki-note', `Kiếm ý ${TD.kiNow()}/${cap} tầng · ${cz >= cap ? 'vùng này mài được trọn vẹn' : cz ? 'yêu thú hơi yếu, chỉ mài tới ' + cz + ' tầng' : 'yêu thú quá yếu, không mài được kiếm'}`); }
      $('#b-hunt').disabled = S.hpf < 0.1 || !!S.bc.run;
      if (S.stage >= 13 && $('#b-bc')) {
        const bi = TD.bcInfo(), mm = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
        setT('#bc-tok', bi.run ? `đang ở tầng ${bi.run.floor}/${bi.run.floors}` : `lệnh bài ${bi.tok}/${bi.max}${bi.next ? ' · lệnh kế ' + mm(bi.next) : ''}`);
        setT('#bc-sub', bi.runs ? `Sâu nhất tầng ${bi.best} · đã đi ${bi.runs} chuyến${bi.clears ? ', thông ' + bi.clears + ' lần' : ''}.` : 'Mỗi chuyến tốn một lệnh bài. Càng xuống sâu càng lời, gục thì rơi mất nửa đồ đang mang.');
        setT('#bc-jade', `cổ ngọc ${bi.jade}`); setT('#b-bc', bi.run ? `Tiếp tục tầng ${bi.run.floor}` : 'Vào bí cảnh'); $('#b-bc').disabled = !bi.run && bi.tok < 1;
      }
      setT('#b-auto', S.autoHunt ? (S.resting ? 'Tự săn: đang dưỡng thương' : 'Tự săn: bật') : 'Tự săn: tắt');
      const hx = $('#b-hx'); setT(hx, `Hồi Xuân Đan ×${S.pills.hx}`); hx.disabled = S.pills.hx < 1 || S.hpf >= 0.999;
      const k = S.kills[S.zone] || 0, done = !!S.bossDone[S.zone], avail = done || k >= TD.BOSS_KILLS, bb = $('#b-boss');
      setT('#boss-prog', done ? 'đã hạ' : `${Math.min(k, TD.BOSS_KILLS)}/${TD.BOSS_KILLS} yêu thú`);
      bb.disabled = !avail || S.bossCd > 0 || S.hpf < 0.1;
      setT('#boss-t', avail ? 'Khiêu chiến' : 'Chưa lộ diện');
      setT('#boss-s', S.bossCd > 0 ? `${Math.ceil(S.bossCd)} giây nữa` : avail ? '' : `hạ thêm ${TD.BOSS_KILLS - k} yêu thú`);
    }
  } else if (tab === 'me') {
    const pb = $('#pt-box'); if (pb) { const h = ptHtml(); if (pb._h !== h) { pb._h = h; pb.innerHTML = h; } }
    const tb = $('#th-box'); if (tb) { const h = thHtml(); if (tb._h !== h) { tb._h = h; tb.innerHTML = h; } }
    const lb = $('#ld-box'); if (lb) { const h = ldHtml(); if (lb._h !== h) { lb._h = h; lb.innerHTML = h; } }
    const ab = $('#ach-box'); if (ab) { const h = achHtml(); if (ab._h !== h) { ab._h = h; ab.innerHTML = h; } }
  } else if (tab === 'cave') {
    setT('#m-herb', '×' + Math.floor(S.mats.herb)); setT('#m-core', '×' + Math.floor(S.mats.core));
    const mb = $('#mh-box'); if (mb) { const h = mhHtml(); if (mb._h !== h) { mb._h = h; mb.innerHTML = h; } }
    const tb = $('#tm-box'); if (tb) { const h = tmHtml(); if (tb._h !== h) { tb._h = h; tb.innerHTML = h; } }
    const lb = $('#lt-box'); if (lb) { const h = ltHtml(); if (lb._h !== h) { lb._h = h; lb.innerHTML = h; } petKick(); } else if (TD.ltInfo().open) draw();   // thẻ Linh thú vừa mở khóa trong lúc đang đứng ở mục này
    document.querySelectorAll('#view [data-h]').forEach(el => { el.disabled = el.dataset.off === '1' || S.mats.herb < +el.dataset.h || S.mats.core < +el.dataset.c; });
  } else if (tab === 'mk') {
    const t = Math.max(0, Math.ceil(S.market.t)); setT('#mk-t', `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`);
  }
  document.querySelectorAll('#view [data-cost]').forEach(el => { el.disabled = el.dataset.off === '1' || S.stones < +el.dataset.cost; });
}

/* ----- Đột phá, thiên kiếp, kỳ ngộ ----- */
function onAdvance(r, an) {   // an: lôi ấn vừa giữ được sau thiên kiếp (đạo quả Vô lộ)
  Scene.setRealm(r.r); renderTabs();
  const notes = [];
  if (an && an.n && r.r < 9) notes.push(`<b class="fr-t tat">Vô lộ</b> Lôi kiếp tan, một tia còn nán lại: lôi ấn thứ ${an.n}. Tu luyện và công kích +${pct(an.pct)} tới hết đời này.`);
  if (r.lamp) notes.push(`<b class="fr-t van">Vạn đăng</b> Ở bậc đá đầu tiên có một hạt lửa đang chờ${r.lamp.who ? `, do ${esc(r.lamp.who)} của một đời trước gửi lại` : ''}. Tu vi +${fmt(r.lamp.tu)}. ${esc(r.lamp.gear)}`);
  if (r.major) { openSheet(chapterHtml(r.r, notes)); if (r.r === 1 && !S.path) queueSheet(pathHtml()); unlockSheet(S.stage); save(); cloudPush(true); } else unlockSheet(S.stage);
}
const UNLOCK = {
  1: ['hunt', 'Mở mục Lịch luyện', ['Săn yêu thú lấy linh thạch, linh thảo, yêu đan, khoáng thạch, đôi khi cả pháp bảo.', 'Mỗi trận hao sinh mệnh. Sinh mệnh tự hồi dần, hoặc uống Hồi Xuân Đan để hồi ngay.', 'Hạ đủ 8 yêu thú thì thủ lĩnh vùng lộ diện. Hạ thủ lĩnh để mở vùng mới.']],
  3: ['cave', 'Mở mục Động phủ', ['Tụ Linh Trận tăng tốc độ tu luyện, nên nâng trước tiên.', 'Linh Điền và Linh Mạch tự sinh linh thảo, linh thạch, kể cả khi ngươi vắng mặt.', 'Đan Lô để luyện đan từ nguyên liệu săn được.']],
  29: ['cave', 'Mở Tông môn', ['Ở đầu mục Động phủ có thêm Tông môn. Khai tông tốn linh thạch, tên do ngươi đặt.', 'Môn nhân tự tìm tới và cống nạp. Điện đường xây bằng linh thạch và khoáng thạch.', 'Bảng nhiệm vụ có ba việc dễ, vừa, khó: phái đệ tử đi, việc thành thì được danh vọng và đồ.', 'Danh vọng đủ thì tông môn lên hạng: điện đường xây cao hơn, môn nhân đông hơn, thêm chỗ cho đệ tử.']],
  21: ['me', 'Mở Pháp tắc', ['Ở mục Nhân vật có thêm Pháp tắc: Canh Kim, Sinh Mộc, Nhu Thủy, Liệt Hỏa, Hậu Thổ.', 'Mỗi buổi ngộ đạo tốn một phần đạo tâm và là tám vòng nhịp trên tranh. Mỗi pháp tắc có nhịp riêng: trúng càng nhiều, cảm ngộ càng sâu.', 'Chọn một pháp tắc làm chủ tu: nó phát huy trọn vẹn, các pháp tắc khác chỉ còn một nửa. Đổi chủ tu được, mỗi lần cách nhau 3 phút.']],
  17: ['cave', 'Mở Môn hạ', ['Nguyên Anh xuất khiếu thành phân thân: chọn cho nó song tu, thế thân lịch luyện hoặc canh lò.', 'Mở hội thu đồ ở mục Động phủ: mỗi lần ba người tới cầu đạo, chọn một. Xem linh căn, tính nết và sở trường.', 'Giao cho mỗi đệ tử một việc. Vắng mặt chúng vẫn làm, và lớn dần theo thời gian.']],
  13: ['hunt', 'Mở Bí cảnh', ['Ở mục Lịch luyện có thêm Bí cảnh. Mỗi chuyến tốn một lệnh bài, 15 phút hồi một lệnh, trữ được 3.', 'Chín tầng, mỗi tầng chọn một cửa: kẻ canh giữ, rương báu, cấm chế, linh tuyền hay cổ bia. Xong mỗi tầng chọn xuống tiếp hoặc mang đồ về.', 'Trong bí cảnh sinh mệnh không tự hồi. Gục thì rơi mất nửa đồ đang mang.', 'Cổ ngọc mang về đổi lấy bí thuật: lợi ích vĩnh viễn chỉ bí cảnh mới có.']],
  4: ['cave', 'Mở Linh thú', ['Sau một trận mưa, hốc đá sau động phủ lộ ra ba quả trứng linh thú. Nhận được một: Hồ thiên về công, Quy thiên về thủ, Lộc thiên về tu.', 'Trứng ấm dần nhờ hơi thở lúc ngươi thổ nạp. Đủ ấm thì truyền linh khí theo nhịp cho nó nở; giữ nhịp càng tốt, tư chất càng cao.', 'Thú lớn nhờ ăn, nhờ cộng minh và nhờ ở cạnh ngươi. Đủ cấp thì hóa hình, ba lần tất cả, mỗi lần một dáng mới ngay trên tranh.', 'Càng thân, nó càng giúp nhiều: tha quà về, theo ra trận, đỡ thay một đạo lôi lúc độ kiếp.']],
  6: ['me', 'Mở Thiên Kiêu Bảng', ['Ở mục Nhân vật có thêm Thiên Kiêu Bảng: mười hai người cùng lứa với ngươi, ai cũng đang tu luyện, đột phá và thách đấu nhau.', 'Tên ngươi nằm cuối bảng. Thắng người đứng trên trong vòng ba hạng thì lấy hạng của họ; trước trận có ba vòng nhịp để tụ khí thế.', 'Tặng lễ để kết giao. Thành đạo hữu thì luận đạo được, thành tri kỷ thì có người hộ đạo lúc độ kiếp. Mỗi người một tính: có kẻ thua là ghi hận.', 'Ngay bên dưới là Lôi Đài: đấu với bóng của người chơi thật, bằng cách chép lời mời gửi cho nhau.']],
  5: ['mk', 'Mở mục Phường thị', ['Bán đan dược và pháp bảo, 5 phút đổi hàng một lần.', 'Pháp bảo chỉ mua được khi mạnh hơn món đang dùng.', 'Phá Cảnh Đan thêm 20% tỷ lệ đột phá, nên để dành cho đại cảnh giới.']]};
function unlockSheet(stage) {
  const u = UNLOCK[stage]; if (!u) return;
  if (stage === 4 && TD.ltInfo().state !== 'offer') return;   // đã có linh thú (cố nhân từ đời trước) thì khỏi giới thiệu lại
  let pts = u[2];
  if (stage === 6 && Array.isArray(S.th.names)) {   // đời bắt đầu bằng truyện mở đầu: mười hai cái tên trên bậc đá chính là mười hai người này
    const ti = TD.thInfo(), met = S.th.seed && ti.open ? ti.list.find(x => x.id === 'n' + (S.th.seed.i + 1)) : null;
    pts = ['Mười hai cái tên khắc trên bậc đá đầu tiên hóa ra là mười hai người cùng lứa với ngươi. Ai cũng đang tu luyện, đột phá và thách đấu nhau.' + (met ? ` ${esc(met.name)}, kẻ ngươi gặp bên suối, đang đứng hạng ${met.rank}.` : '')].concat(u[2].slice(1));
  }
  queueSheet(`<p class="kick">Tính năng mới</p><h2>${u[1]}</h2><ul class="sum">${pts.map(x => `<li>${x}</li>`).join('')}</ul><div class="opts"><button class="seal" data-act="goTab" data-id="${u[0]}"><b>Tới xem</b></button><button class="line c" data-act="close">Để sau</button></div>`);
}

/* ----- Mục tiêu nhập môn, hướng dẫn lúc đầu, cẩm nang ----- */
function refreshQuest() {
  const el = $('#quest'), q = TD.questInfo(); if (!q) { el.hidden = true; return; }
  el.hidden = false; el.classList.toggle('done', q.done);
  setT('#q-k', `Nhập môn ${q.i + 1}/${q.total}`); setT('#q-t', q.goal); setT('#q-p', q.done ? 'Nhận thưởng' : q.lock ? 'chưa mở' : `${q.cur}/${q.n}`);
}
function questSheet() {
  const q = TD.questInfo(); if (!q) return closeSheet();
  const tabName = (TABS.find(x => x[0] === q.tab) || [])[1] || '';
  openSheet(`<p class="kick">Nhập môn ${q.i + 1}/${q.total}</p><h2>${q.t}</h2><p>${q.how}</p>
${rw('Mục tiêu: ' + q.goal, `Tiến độ ${q.cur}/${q.n} · thưởng ${q.reward}`)}
${q.lock ? `<p class="d">Mục ${tabName} mở khi đạt ${q.lock}. Cứ tu luyện tiếp, tới nơi sẽ làm được.</p>` : ''}
<div class="opts">${q.done ? '<button class="seal" data-act="qclaim"><b>Nhận thưởng</b></button>' : q.lock || (q.tab === tab && !q.sel) ? '' : `<button class="seal" data-act="qgo"><b>${q.tab === tab ? 'Chỉ cho ta' : 'Tới mục ' + tabName}</b></button>`}<button class="line c" data-act="close">Đóng</button></div>`);
}
const COACH = [
  {sel: '#scene', wait: true, txt: 'Vòng sáng nở ra rồi thu vào theo hơi thở của ngươi. Chạm vào tranh đúng lúc nó chạm vòng vàng, khi hiện chữ «Chạm!».'},
  {sel: '.prog', txt: 'Trúng rồi. Mỗi nhịp trúng đẩy thanh tu vi lên một đoạn; không chạm thì thanh vẫn tự đầy, chỉ chậm hơn. Giữ nhịp năm hơi liền, năm chấm ở cuối thanh sáng đủ, là nhập định: được thêm một khoản tu vi.'},
  {sel: '#quest', txt: 'Dòng Mục tiêu chỉ việc kế tiếp và có thưởng. Chạm vào đó để xem cách làm.'}];
function coachShow() {
  const st = COACH[coach.step]; if (!st) return coachEnd();
  const el = $(st.sel); if (!el || el.hidden) { coach.step++; return coachShow(); }
  coach.on = true; $('#coach').hidden = false; Scene.cue = coach.step === 0;
  const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight, l = Math.max(0, r.left), t = Math.max(0, r.top), rt = Math.min(W, r.right), b = Math.min(H, r.bottom);
  $('#coach-dim').style.clipPath = `polygon(evenodd, 0 0, ${W}px 0, ${W}px ${H}px, 0 ${H}px, 0 0, ${l}px ${t}px, ${l}px ${b}px, ${rt}px ${b}px, ${rt}px ${t}px, ${l}px ${t}px)`;
  const ring = $('#coach-ring'); ring.style.left = l + 'px'; ring.style.top = t + 'px'; ring.style.width = (rt - l) + 'px'; ring.style.height = (b - t) + 'px';
  const tip = $('#coach-tip'); $('#coach-txt').textContent = st.txt;
  if (H - b > 190) { tip.style.top = (b + 12) + 'px'; tip.style.bottom = 'auto'; } else { tip.style.bottom = (H - t + 12) + 'px'; tip.style.top = 'auto'; }
  const nx = $('#coach-next'); nx.hidden = !!st.wait; nx.textContent = coach.step === COACH.length - 1 ? 'Bắt đầu' : 'Tiếp';
  $('#coach-n').textContent = `${coach.step + 1}/${COACH.length}`;
  if (st.wait) setTimeout(() => { if (coach.on && coach.step === 0) $('#coach-next').hidden = false; }, 12000);
}
function coachEnd() { coach.on = false; Scene.cue = false; $('#coach').hidden = true; if (S) { S.tut = 1; save(); } }
function helpHtml() {
  const sec = (t, a) => `<details><summary>${t}</summary><ul>${a.map(x => `<li>${x}</li>`).join('')}</ul></details>`;
  return `<h2>Cẩm nang</h2><p class="d">Chạm vào từng mục để mở. Các con số ở đây lấy đúng từ cách game tính.</p><div class="hb">` +
  sec('Tu luyện và thổ nạp', [
    'Tu vi tự tăng mỗi giây, không cần làm gì. Đầy thanh thì đột phá.',
    'Tốc độ = cảnh giới × linh căn × công pháp × Tụ Linh Trận × linh bội. Mỗi đại cảnh giới hấp thu nhanh gấp 4 lần cảnh giới trước.',
    'Thổ nạp: vòng sáng nở ra rồi thu vào, mỗi nhịp 3,2 giây. Chạm đúng lúc nó chạm vòng vàng là một nhịp hoàn mỹ: được lượng tu vi bằng 3 giây tu luyện ở Luyện Khí, 2,25 giây ở Trúc Cơ, 1,5 giây từ Kim Đan trở đi.',
    'Hoàn mỹ liên tiếp: mỗi lần thêm 10%, tối đa gấp đôi. Bỏ lỡ quá hai nhịp hoặc chạm lệch hẳn thì chuỗi về 0.',
    'Chạm sớm hoặc trễ một chút được một phần ba nhịp hoàn mỹ. Mỗi hơi thở chỉ tính một lần chạm; chạm thêm hay chạm lúc khác chỉ được 0,15 giây tu luyện.',
    'Giữ nhịp: năm chấm ở cuối thanh tu vi. Mỗi hơi thở có một lần chạm trúng hoặc lệch chút ít thì sáng thêm một chấm; bỏ lỡ một hơi hoặc chạm sai hẳn thì tắt hết. Sáng đủ năm chấm là nhập định: được thêm ngay hai nhịp hoàn mỹ ở Luyện Khí và Trúc Cơ, một nhịp từ Kim Đan trở đi.',
    'Thanh tu vi của Luyện Khí ngắn và dài dần: tầng 1 cần 18, tầng 9 cần 250. Ba lần đột phá đầu tiên của một đời không bao giờ hỏng.']) +
  sec('Đột phá và thiên kiếp', [
    'Tiểu cảnh giới: tỷ lệ 90%. Trúc Cơ: 60%. Mỗi điểm ngộ tính trên 5 thêm 2%, dưới 5 bớt 2%.',
    'Xung quan: bấm Đột phá thì ba vòng sáng lần lượt thu về. Chạm đúng lúc mỗi vòng chạm vòng vàng: trúng nhịp thêm 4% tỷ lệ, hoàn mỹ thêm 6%. Mỗi vòng chỉ tính lần chạm đầu, chạm vội là hỏng vòng ấy. Tự đột phá thì không có phần này.',
    'Thất bại: hao lượng tu vi bằng 25% thanh và 30% sinh mệnh, nhưng lần sau thêm 8% tỷ lệ.',
    'Phá Cảnh Đan: thêm 20% cho lần đột phá kế tiếp.',
    'Thanh đầy rồi tu vi vẫn tích tiếp, tối đa gấp đôi thanh. Phần dư mang sang tầng sau, tối đa nửa thanh mới.',
    'Từ Kim Đan, đại cảnh giới phải độ thiên kiếp: 3 đạo lôi, mỗi cảnh giới sau thêm 1 đạo, tối đa 9. Sinh mệnh về 0 là thất bại, hao 30% thanh tu vi; mỗi lần thất bại làm lôi lần sau nhẹ đi 6%.',
    'Đỡ lôi: trước mỗi đạo có vòng lôi quang thu về, chạm đúng lúc nó chạm vòng vàng. Trúng nhịp chỉ chịu 60% sát thương, hoàn mỹ 30%, hụt nhịp 125%.',
    'Giữa hai đạo lôi uống được 1 viên Hồi Xuân Đan. Đỡ lôi đúng nhịp và hộ giáp tốt là cách chắc nhất để qua kiếp.']) +
  sec('Đạo lộ', [
    'Lên Trúc Cơ thì chọn một trong bốn đạo. Đổi đạo về sau tốn linh thạch và phải học lại tâm pháp.',
    ...Object.keys(TD.PATHS).map(k => `${TD.PATHS[k].name}, ${TD.PATHS[k].motto.toLowerCase()}. ${TD.PATHS[k].innate} ${TD.PATHS[k].more || ''} ${TD.PATHS[k].fit}`),
    'Đạo điểm: mỗi tiểu cảnh giới từ Trúc Cơ cho 1 điểm, mỗi đại cảnh giới thêm 1. Mỗi tâm pháp 3 bậc, mỗi bậc 1 điểm. Tầng hai mở ở Kim Đan, tầng ba ở Nguyên Anh.',
    'Tẩy tâm pháp trả lại toàn bộ điểm, tốn ít linh thạch. Điểm chưa dùng không uổng: mỗi điểm +2% tốc độ tu luyện.',
    'Mỗi đạo có hình tướng riêng trên tranh: phi kiếm, đan lô, hỏa quang, phù lục.']) +
  sec('Linh căn và tư chất', [
    'Tốc độ tu luyện theo linh căn: ' + TD.ROOTS.map(r => `${r.name} ×${String(r.mult).replace('.', ',')}`).join(', ') + '.',
    'Mỗi hành trong linh căn cho một lợi thế. ' + ['kim', 'moc', 'thuy', 'hoa', 'tho', 'loi', 'bang', 'phong'].map(k => TD.EL[k][0] + ': ' + TD.EL[k][1].toLowerCase()).join('; ') + '. Ít hành thì tu nhanh, nhiều hành thì nhiều lợi thế.',
    'Ngộ tính: tỷ lệ đột phá và kết quả vài kỳ ngộ. Khí vận: kỳ ngộ, tỷ lệ rơi pháp bảo và phẩm của nó. Căn cốt: mỗi điểm 5% sinh mệnh và công kích.',
    'Tẩy Tủy Đan (hiếm, ở phường thị) hoặc kỳ ngộ Tẩy tủy linh trì nâng linh căn một bậc.']) +
  sec('Thọ nguyên', [
    'Tuổi chỉ tăng khi ngươi đang mở game. Lúc vắng mặt tuổi đứng yên.',
    'Thọ nguyên: Luyện Khí 100, Trúc Cơ 200, Kim Đan 500, Nguyên Anh 1.000, Hóa Thần 2.000, Luyện Hư 3.500, Hợp Thể 5.000, Đại Thừa 8.000, Độ Kiếp 10.000 năm.',
    'Hết thọ nguyên không chết, nhưng tu luyện chậm 30% và công kích giảm 20% cho tới khi lên đại cảnh giới mới.',
    'Diên Thọ Đan thêm 10% thọ nguyên, mỗi đại cảnh giới uống được 3 viên.']) +
  sec('Lịch luyện và thủ lĩnh', [
    'Mỗi vùng ghi cảnh giới phù hợp và mức độ: dễ, vừa sức, nguy hiểm, quá sức. Vùng cao cho nhiều linh thạch hơn và pháp bảo bậc cao hơn.',
    'Sinh mệnh hồi 0,8% mỗi giây. Thua thì còn 5% sinh mệnh, không mất gì khác.',
    'Mỗi trận thắng: linh thạch, khoảng 45% ra linh thảo, 18% yêu đan, 12% khoáng thạch, 5% pháp bảo.',
    'Hạ 8 yêu thú để dụ thủ lĩnh. Hạ lần đầu: mở vùng kế, chắc chắn có pháp bảo từ Bảo phẩm trở lên. Đánh lại được sau 60 giây.',
    'Thủ lĩnh Đầm Lôi Trạch, Hàn Băng Uyên, Khe Nứt Hư Không, Biển Cửu U lần lượt giữ công pháp Huyền, Địa, Thiên, Tiên phẩm.']) +
  sec('Pháp bảo', [
    'Ba ô: vũ khí (công kích), hộ giáp (sinh mệnh), linh bội (tốc độ tu luyện, thêm chút bạo kích).',
    'Phẩm từ thấp tới cao: Phàm, Linh, Bảo, Địa, Thiên. Bậc theo đại cảnh giới của vùng rơi ra nó, cao nhất là bậc 9 ở Độ Kiếp.',
    'Món mạnh hơn tự trang bị, món cũ và món yếu hơn tự bán lấy linh thạch.',
    'Cường hóa: mỗi cấp thêm 10% chỉ số của món, tối đa +9. Cấp cường hóa thuộc về ô, đổi món không mất.',
    'Kịch trần là món Thiên phẩm bậc 9 cường hóa +9: vũ khí và hộ giáp +532%, linh bội +86%. Tên gọi (Vô Cực, Hỗn Nguyên, Thái Cổ, Tinh Thần; Đao, Kiếm, Bào) chỉ là tên, không đổi chỉ số.']) +
  sec('Đan dược và luyện đan', [
    ...Object.keys(TD.PILLS).map(k => `${TD.PILLS[k].name}: ${TD.PILLS[k].desc.charAt(0).toLowerCase() + TD.PILLS[k].desc.slice(1)}.`),
    'Đan độc: mỗi viên Tụ Khí Đan thêm 12%, viên sau yếu đi đúng bằng mức đan độc, từ 90% thì không uống được nữa. Tan 10% mỗi phút.',
    'Luyện đan cần Đan Lô: thành đan 65% ở cấp 1, mỗi cấp thêm 5%, tối đa 95%. Hỏng thì mất nguyên liệu.']) +
  sec('Động phủ', [
    'Tụ Linh Trận: mỗi cấp +12% tốc độ tu luyện.',
    'Linh Điền: mỗi cấp 0,4 linh thảo một phút. Linh Mạch: sinh linh thạch, tăng theo cấp và theo cảnh giới của ngươi.',
    'Đan Lô: cấp 1 luyện Hồi Xuân Đan và Tụ Khí Đan, cấp 2 Phá Cảnh Đan, cấp 4 Diên Thọ Đan.']) +
  sec('Phường thị và kỳ ngộ', [
    'Phường thị đổi hàng 5 phút một lần, giá theo cảnh giới của ngươi. Thỉnh thoảng có Diên Thọ Đan, Tẩy Tủy Đan và ngọc giản công pháp.',
    'Kỳ ngộ đến mỗi 80 tới 160 giây lúc đang chơi. Dòng chữ nhỏ dưới mỗi lựa chọn cho biết rủi ro.']) +
  sec('Bí cảnh', [
    'Mở khi kết Kim Đan, nằm ở mục Lịch luyện. Mỗi chuyến tốn một lệnh bài; 15 phút hồi một lệnh, trữ được 3, vắng mặt cũng hồi.',
    'Mỗi lần có hai bí cảnh đang mở để chọn: Kiếm Trủng nhiều pháp bảo, Dược Viên nhiều nguyên liệu và đan, Lôi Trì nhiều tu vi nhưng cấm chế đau hơn, Cổ Tu Động Phủ nhiều linh thạch và cổ ngọc nhưng lắm rương giả.',
    'Chín tầng, mỗi tầng chọn một cửa. Tầng 3 và tầng 6 là ải: chỉ có một cửa, phải thắng kẻ trấn giữ mới xuống tiếp được. Kẻ canh giữ mạnh dần theo tầng; cửa có ghi mức độ để ngươi lượng sức. Cửa bị sương che thì không biết bên trong, bù lại đồ nhiều hơn một phần tư.',
    'Cấm chế phá bằng nhịp chạm: ba vòng sáng, mỗi nhịp trúng bớt 30% sát thương và thêm chiến lợi phẩm, lại được tu vi.',
    'Trong bí cảnh sinh mệnh không tự hồi, mỗi chuyến chỉ uống được 2 viên Hồi Xuân Đan. Xong mỗi tầng được chọn xuống tiếp hoặc mang đồ về. Gục thì rơi mất nửa đồ đang mang; tu vi đã ngộ thì không mất.',
    'Từ tầng 3 rương có thể có cổ ngọc, từ tầng 6 rương nào cũng có; kẻ canh giữ tinh anh luôn có. Lần đầu tới tầng 3, 6, 9 được thưởng thêm. Tầng 9 có kẻ trấn giữ: thắng là thông bí cảnh.',
    'Cổ ngọc đổi bí thuật ở thẻ Bí cảnh: tu luyện, công kích, sinh mệnh, chiến lợi phẩm, Thiên Nhãn (nhìn thấu sương, thêm cửa thứ ba) và lệnh bài.']) +
  sec('Môn hạ', [
    'Mở khi thành Nguyên Anh, nằm ở đầu mục Động phủ.',
    'Phân thân của ngươi chọn một trong ba việc: song tu (tu luyện +15%), thế thân lịch luyện (tự săn ở vùng đang chọn, không hao sinh mệnh của ngươi) hoặc canh lò (tự luyện và tự đưa ngươi uống Tụ Khí Đan).',
    'Thu đồ: mở hội tốn linh thạch, ba người tới cầu đạo, chọn một. Linh căn càng tốt lên cấp càng nhanh. Sở trường là việc người ấy làm giỏi gấp rưỡi. Tính nết thì có cái được cái mất.',
    'Số đệ tử: 2 ở Nguyên Anh sơ kỳ, 3 từ hậu kỳ, rồi mỗi đại cảnh giới thêm 1, tối đa 6.',
    'Việc: canh linh điền, trấn linh mạch, lịch luyện (lời nhất nhưng có thể bị thương phải nghỉ 5 phút, cho Hồi Xuân Đan thì khỏi ngay), canh đan lô, hộ pháp (lôi kiếp nhẹ đi, trong bí cảnh ngươi mạnh hơn, tính hai người giỏi nhất, tối đa 20%), bế quan (lên cấp nhanh gấp ba).',
    'Đệ tử lên cấp theo thời gian, trần cấp theo cảnh giới của ngươi: 10 ở Nguyên Anh, mỗi đại cảnh giới thêm 5. Truyền công chỉ điểm thì ngươi hao tu vi bằng một phút tu luyện, đệ tử được bằng mười phút.',
    'Đệ tử thỉnh thoảng tới cầu chỉ điểm, gây chuyện hoặc dâng lễ vật. Cách ngươi xử sẽ để lại dấu trên chúng.']) +
  sec('Pháp tắc', [
    'Mở khi lên Hóa Thần, nằm ở mục Nhân vật. Năm pháp tắc: Canh Kim (công kích), Sinh Mộc (hồi phục, linh điền), Nhu Thủy (đan dược), Liệt Hỏa (tốc độ tu luyện), Hậu Thổ (sinh mệnh, lôi kiếp).',
    'Ngộ đạo: mỗi buổi tốn một phần đạo tâm (10 phút hồi một phần, trữ được 3, vắng mặt cũng hồi) và là tám vòng nhịp trên tranh. Trúng một nhịp được 1 điểm cảm ngộ, hoàn mỹ được 2. Ngộ tính cao thì được nhiều hơn.',
    'Mỗi pháp tắc một nhịp: Canh Kim đều và gấp, Sinh Mộc chậm rồi nhanh dần, Nhu Thủy dài ngắn xen kẽ, Liệt Hỏa từng chùm ba nhịp dồn, Hậu Thổ chậm và nặng.',
    'Pháp tắc hợp linh căn của ngươi thì điểm cảm ngộ nhân rưỡi.',
    'Chủ tu: pháp tắc được chọn làm chủ tu phát huy trọn vẹn, tự thấm thêm chút cảm ngộ theo thời gian và dùng được ngộ cảnh ở tầng 3, 6, 9. Các pháp tắc khác chỉ còn một nửa và không dùng được ngộ cảnh.',
    'Đổi chủ tu không tốn gì nhưng mỗi lần phải cách nhau 3 phút. Ví dụ: Hậu Thổ trước khi độ kiếp, Canh Kim khi vào bí cảnh, Liệt Hỏa lúc bế quan.']) +
  sec('Thiên Kiêu Bảng', [
    'Mở ở Luyện Khí tầng 7, nằm ở mục Nhân vật. Bảng có mười hai đồng đạo cùng lứa và ngươi: chính là mười ba cái tên khắc trên bậc đá đầu tiên. Kẻ ngươi gặp bên suối hồi mới lên núi có sẵn chút thiện cảm hoặc ác cảm với ngươi, tùy câu ngươi đáp hôm ấy. Lúc đầu ai cũng đi trước ngươi; càng về sau ngươi càng đuổi kịp.',
    'Leo hạng: thắng người đứng trên trong vòng ba hạng thì lấy hạng của họ. Trước trận có ba vòng nhịp, mỗi nhịp trúng thêm 8% công kích trong trận ấy, hoàn mỹ thêm 12%. Mỗi người đấu xong phải 3 phút sau mới nhận lời tiếp; sinh mệnh dưới 50% thì không tỷ thí được.',
    'Sức của đồng đạo: kiếm tu và thể tu đánh mạnh, đan tu và trận tu đánh yếu hơn, thiên tư càng cao càng khó thắng. Dòng so sánh cho biết cửa thắng lúc này: chắc thắng, nhỉnh hơn, ngang ngửa, lép vế, quá sức.',
    'Quan hệ có năm bậc: tử thù, có oán, sơ giao, đạo hữu, tri kỷ. Tặng lễ chỉ đưa quan hệ tới mức quen thân; xa hơn phải nhờ luận đạo, tỷ thí và những lần giúp nhau trong kỳ ngộ.',
    'Luận đạo với đạo hữu: mỗi buổi cho lượng tu vi bằng chừng một phút tu luyện, người cảnh giới cao hơn ngươi cho nhiều hơn. Sức luận đạo 10 phút hồi một buổi, trữ được 2.',
    'Tính người: hào sảng và si võ thì đánh xong thêm thân; chính trực trọng chữ tín; tham tài thích lễ vật nhưng cho vay thì liệu mà đòi; cao ngạo thua là ghi hận; âm trầm thua thì im lặng rồi chờ dịp phục kích.',
    'Phần thưởng: cứ 10 phút bảng phát bổng lộc theo hạng. Lần đầu lên hạng 10, 7, 5, 3 và 1 đều có thưởng riêng. Hai tri kỷ đầu tiên hộ đạo lúc độ kiếp, mỗi người bớt 4% sát thương lôi kiếp.',
    'Kẻ đứng ngay sau ngươi mà mạnh hơn ngươi thì sẽ gửi chiến thư. Nhận lời mà thua thì đổi hạng cho nhau.']) +
  sec('Tông môn', [
    'Mở khi lên Hợp Thể, nằm ở đầu mục Động phủ. Khai tông tốn linh thạch, tên do ngươi đặt.',
    'Môn nhân tự tìm tới, mỗi người cống nạp chút linh thạch và linh thảo mỗi phút. Số môn nhân tối đa tăng theo hạng tông môn và Hộ Sơn Đại Trận.',
    'Điện đường: Tàng Kinh Các (đệ tử lên cấp nhanh, ngươi tu luyện nhanh), Diễn Võ Trường (nhiệm vụ dễ thành, đệ tử lịch luyện và hộ pháp giỏi hơn), Luyện Đan Đường (canh lò nhanh, thành đan cao), Hộ Sơn Đại Trận (thêm môn nhân, lôi kiếp nhẹ, vắng mặt tính lâu hơn). Trần cấp điện đường theo hạng tông môn.',
    'Nhiệm vụ: bảng có ba việc dễ, vừa, khó, 10 phút đổi một lần. Phái một đệ tử đi: cấp đệ tử bằng mức ghi trên bảng thì thành 60%, mỗi cấp hơn kém là 6%. Thành thì được danh vọng và đồ, hỏng thì đệ tử bị thương. Vắng mặt nhiệm vụ vẫn chạy.',
    'Danh vọng còn tới từ việc ngươi thông bí cảnh, hạ thủ lĩnh vùng lần đầu và vượt thiên kiếp.',
    'Hạng tông môn: Tân lập, Tam lưu (100 danh vọng), Nhị lưu (400), Nhất lưu (1.500), Đỉnh cấp (5.000), Thánh địa (15.000). Lên Nhị lưu và Đỉnh cấp mỗi lần thêm một chỗ cho đệ tử; hạng cao thì người tới cầu đạo linh căn cũng tốt hơn.']) +
  sec('Linh thú', [
    'Mở ở Luyện Khí tầng 5, nằm đầu mục Động phủ. Có ba quả trứng, nhận được một: Hồ (thiên về công: công kích, bạo kích), Quy (thiên về thủ: sinh mệnh, lôi kiếp nhẹ đi), Lộc (thiên về tu: tốc độ tu luyện, kỳ ngộ tới dày hơn). Chỉ nuôi một con, không có rút thăm, và nó không bao giờ chết.',
    'Ấp: trứng ấm dần theo thời gian (chừng ba phút nếu để yên, vắng mặt thì chậm gấp đôi), mỗi nhịp thổ nạp hoàn mỹ sưởi thêm 4 điểm, chạm lệch chút ít thêm 1 điểm. Đủ 100 thì truyền linh khí: sáu vòng theo nhịp thở của loài, trúng 1 điểm, hoàn mỹ 2 điểm. Từ 5 điểm nở ra Linh phẩm, từ 9 điểm là Huyền phẩm, dưới đó là Phàm phẩm.',
    'Lớn: cho ăn (linh thảo, yêu đan, khoáng thạch, Tụ Khí Đan; món ưa của loài cho kinh nghiệm nhân rưỡi), cộng minh (tám vòng nhịp, mỗi lượt hồi 10 phút, trữ được 3), thắng trận cùng ngươi, hoặc chỉ cần ở cạnh ngươi. Cấp cao nhất là 60, nhưng trần lúc này bằng 10 cộng 6 cho mỗi đại cảnh giới của ngươi.',
    'Hóa hình ba lần, ở cấp 10, 25, 45, khi ngươi đã tới Kim Đan, Hóa Thần, Đại Thừa; tốn yêu đan và linh thạch. Hóa hình không bao giờ hỏng. Tám vòng nhịp được 10 điểm trở lên thì tư chất lên một bậc (Phàm, Linh, Huyền, Địa, Thiên), nên tư chất lúc nở không phải là mãi mãi.',
    'Phần cộng cho ngươi luôn ghi bằng con số ở thẻ Linh thú và lớn theo bốn thứ: cấp, hình thái, tư chất, độ thân. Thú tột bậc cho nhiều nhất là: Hồ công kích +30%, bạo kích +8%; Quy sinh mệnh +30%, lôi kiếp nhẹ 12%; Lộc tu luyện +18%, kỳ ngộ nhanh hơn 25%.',
    'Độ thân từ 0 tới 100, chỉ tăng, không bao giờ giảm. 10: bắt đầu tha quà về, chừng mười phút một lần, cả lúc ngươi vắng mặt. 30: theo ngươi ra trận (Hồ cắn trước một đòn, Quy gánh bớt sát thương, Lộc liếm lành sau mỗi trận thắng). 60: mỗi kiếp nó đỡ thay ngươi đạo lôi hụt nhịp đầu tiên, rồi phải dưỡng thương mấy phút. 100: bản mệnh, tư chất tính cao thêm một bậc.',
    'Bị thương (đỡ lôi, hoặc ngươi thua thủ lĩnh vùng) thì phần cộng còn một nửa, nó không ra trận và không hộ chủ cho tới khi lành. Tự lành sau vài phút, hoặc chữa ngay bằng một viên Hồi Xuân Đan.',
    'Luân hồi: thú không mất. Đời sau, khi ngươi có động phủ (Luyện Khí tầng 4), nó tìm lại ngươi: giữ tên và tư chất, cấp còn ba phần mười, độ thân còn sáu phần mười, hình thái trở về ban đầu. Bù lại, mỗi đời nó đã theo ngươi thì nó lớn nhanh hơn 50% (tối đa gấp ba), nên đời sau dù ngắn hơn nó vẫn kịp lớn lại. Xua nó đi thì tới Luyện Khí tầng 5 ngươi nhận trứng mới như thường.']) +
  sec('Thành tựu và danh hiệu', [
    'Sổ Thành tựu ở mục Nhân vật ghi 41 cái mốc: cảnh giới, nhịp chạm, kiếp nạn, chiến trận, linh thú, tông môn, cốt truyện, luân hồi, Lôi Đài. Sổ giữ qua mọi đời, luân hồi không xóa.',
    'Mỗi mốc chỉ thưởng chút minh ngộ (3%, 6% hoặc 10%) cho lần đột phá kế tiếp, không cho linh thạch hay tu vi. Thành tựu là để ghi lại, không phải việc phải cày.',
    'Vài mốc cho danh hiệu. Chọn một danh hiệu để mang: nó đi theo bóng của ngươi lên Lôi Đài của người khác.',
    'Bản lưu từ trước bản 0.8 được ghi nhận lại những mốc đã đạt, không thưởng lại.']) +
  sec('Đồ họa và âm thanh', [
    'Cảnh tu luyện dựng bằng 3D (three.js), vẽ theo lối tranh: núi thủy mặc, biển mây sóng vảy, nhân vật tô bóng ba bậc có viền mực.',
    'Thiết lập có ba mức: 3D, 3D nhẹ (bớt hạt, bỏ quầng sáng và khử răng cưa, hình thưa điểm hơn) và Cổ điển (tranh Canvas của các bản trước). Lựa chọn giữ theo từng máy.',
    'Để ở 3D thì game tự lo, đo trong vài giây đầu: thấy dưới 40 hình mỗi giây thì xuống bản nhẹ; bản nhẹ mà vẫn dưới 22 hình mỗi giây thì đổi sang Cổ điển ngay trong lúc chơi và nhớ cho lần sau. Chọn hẳn 3D nhẹ thì game không tự đổi nữa. Máy không dựng được WebGL thì dùng Cổ điển.',
    'Vòng nhịp và chữ vẽ ở một lớp riêng nằm trên cảnh 3D, nên nhịp chạm không đổi dù chọn mức nào.',
    'Âm thanh tự tổng hợp, không tải tệp nào. Thiết lập có hai nút riêng cho hiệu ứng và nhạc nền. Trình duyệt chỉ cho phát tiếng sau lần chạm đầu tiên.']) +
  sec('Lôi Đài và mã bóng', [
    'Lôi Đài mở cùng Thiên Kiêu Bảng, ở mục Nhân vật. Đây là nơi đấu với bóng của người chơi thật. Game không có máy chủ: bóng đi từ máy này sang máy khác bằng một đoạn mã.',
    'Bấm Chép lời mời để lấy một tin nhắn kèm đường link, rồi gửi cho bạn bè (trên điện thoại có thêm nút gửi thẳng qua ứng dụng khác). Họ mở link, hoặc dán cả tin nhắn vào ô Dán mã bóng, là bóng của ngươi lên đài của họ. Bóng là ngươi vào đúng lúc chép: muốn bạn bè gặp bản mạnh hơn thì chép lại và gửi lại.',
    'Tiến độ nằm trong từng trình duyệt. Nếu link mời mở ra ở một trình duyệt khác với nơi ngươi vẫn chơi (chẳng hạn trình duyệt nằm trong ứng dụng nhắn tin) thì ở đó sẽ là màn tạo nhân vật mới. Khi ấy hãy chép tin nhắn, quay lại nơi vẫn chơi và dùng ô Dán mã bóng.',
    'Mã chứa: đạo hiệu, cảnh giới, linh căn, đạo lộ, đời thứ mấy, số kết cục đã thấy và kết cục đời này, tên tông môn, hạng Thiên Kiêu Bảng, lời nhắn, tay nghề bắt nhịp, một hệ số sức đánh, giờ chép và một dấu nhận dạng ngẫu nhiên. Ngoài ra không có gì trong bản lưu đi theo.',
    'Chưa có ai gửi mã thì bấm Thử với bóng mẫu: ba bóng do game dựng ra, sức kém, ngang và hơn hẳn mặt bằng người chơi cùng cảnh giới. Chúng không phải người thật.',
    'Đấu đồng cảnh: bóng bị ép về cảnh giới của ngươi nhưng giữ nguyên độ hơn người của chủ nó, tức pháp bảo, tâm pháp, pháp tắc của họ tốt tới đâu so với người cùng cảnh giới. Khác biệt giữa các lối tu vẫn còn nguyên: cùng cảnh giới thì Kiếm tu, Thể tu thường đánh mạnh hơn Đan tu, Trận tu. Đấu đúng sức: gặp bóng ở cảnh giới thật của nó.',
    'Trước trận có ba vòng nhịp như lúc tỷ thí: mỗi nhịp trúng thêm 8% công kích, hoàn mỹ 12%. Bóng mang theo tay nghề bắt nhịp của chủ nó, tối đa thêm 30% công kích.',
    'Thắng một trận đáng mặt thì được tu vi bằng 14 tới 68 giây tu luyện tùy độ khó, thêm 2% minh ngộ nếu đối thủ không yếu hơn ngươi nhiều. Có 3 lượt thưởng, 10 phút hồi một lượt; hết lượt vẫn đấu được. Mỗi bóng đấu xong phải chờ 5 phút. Thua không mất gì ngoài sinh mệnh, và bóng thì không đổi gì dù thắng hay thua.',
    'Mã bóng không chống sửa được. Đây là trò chơi giữa bạn bè, nên phần thưởng nhỏ và bóng yếu quá thì thắng không có thưởng.',
    'Mỗi lần luân hồi, đời vừa qua của ngươi thành một bóng trên chính Lôi Đài của ngươi. Danh sách bóng đi theo ngươi qua các đời.']) +
  sec('Cốt truyện, Truyện ký và luân hồi', [
    'Cốt truyện có mười hồi. Hồi một mở ở Luyện Khí tầng 3, các hồi sau mở khi lên từng đại cảnh giới, hồi chín ngay trước lôi kiếp cuối cùng và hồi mười lúc phi thăng. Hồi nào tới chậm thì vẫn được kể, không hồi nào hết hạn.',
    'Mỗi lựa chọn cho một phần lợi nhỏ ngay lúc đó và cộng 1 điểm vào một trong ba hướng: Tình, Đạo, Chấp. Nhiều lựa chọn còn để lại hậu quả về sau: một đệ tử, một manh mối, một dòng trong đoạn kết.',
    'Lúc phi thăng có sáu kết cục. Một kết cục ai cũng chọn được. Các kết cục khác cần ngươi đã đi đủ xa theo một hướng (từ 3 điểm), có người thân thiết (đệ tử, tông môn, tri kỷ) hoặc đã tìm đủ manh mối; lựa chọn nào còn khóa thì ghi rõ thiếu gì. Kết cục thứ sáu chỉ mở từ đời thứ hai.',
    'Kỳ ngộ có ba chuỗi chuyện dài: lão chép sách dưới chân núi, kẻ cuối Thiên Kiêu Bảng và con hạc trắng. Mỗi chuỗi ba bốn bước, cách nhau ít nhất 5 phút; bước sau tùy vào cách ngươi xử bước trước.',
    'Truyện ký tự chép mọi việc lớn: đột phá, độ kiếp, đạo lộ, thủ lĩnh, bí cảnh, đệ tử, tông môn, bạn và thù, cùng lựa chọn của ngươi trong từng hồi. Bấm Chép truyện ký để mang đi nơi khác.',
    'Luân hồi: có kết cục rồi thì bắt đầu được đời mới. Bỏ lại toàn bộ cảnh giới, tài sản và quan hệ. Mang theo di sản (mỗi đời đã qua: tu luyện +50%, tối đa +150%; ngộ tính +1, tối đa +2; thêm một lần đổi mệnh, tối đa 3), đạo quả của mọi kết cục đã thấy, linh thú và các manh mối. Không luân hồi thì cứ tu tiếp như cũ.',
    'Đạo quả: mỗi kết cục để lại một quả, có tác dụng từ đời kế tiếp và ở mọi đời sau. Mỗi quả đổi một phần cách chơi (cách nhập định, thiên kiếp, giao chiến, kết giao) chứ không chỉ cộng chỉ số. Gặp lại một kết cục cũ thì quả ấy chín thêm một bậc, tối đa bậc 3. Quả đang mang xem ở mục Nhân vật; quả sắp mang xem ở bảng kết cục và bảng luân hồi.']) +
  sec('Vắng mặt và lưu tiến độ', [
    'Đóng game thì nhân vật vẫn tu luyện, Linh Điền và Linh Mạch vẫn chạy, tối đa 8 giờ mỗi lần vắng (Trận tu 12 giờ trở lên).',
    'Lúc vắng mặt: tự đột phá tiểu cảnh giới, không săn yêu thú, không gặp kỳ ngộ, tuổi không tăng. Đại cảnh giới luôn chờ ngươi về.',
    'Game tự lưu 10 giây một lần. Trong Thiết lập có mã bản lưu để giữ riêng hoặc chuyển máy.']) +
  '</div><button class="line c" data-act="close">Đóng</button>';
}
function kiepUi() {
  const f = $('#k-hp'); if (!f) return;
  f.style.width = (Math.max(0, S.hpf) * 100).toFixed(1) + '%'; $('#k-hpn').textContent = pct(Math.max(0, S.hpf));
  $('#k-hxn').textContent = '×' + S.pills.hx; $('#k-hx').disabled = S.pills.hx < 1 || S.hpf >= 0.999 || !!(S.kiep && S.kiep.pill);
}
function kiepAbort() { kiepOn = false; clearTimeout(kiepTimer); Scene.storm(false); $('#realm').style.visibility = ''; closeSheet(); draw(); }   // kiếp biến mất giữa chừng (vd. bản lưu bị nạp lại): thoát cho gọn, không để kẹt màn
function kiepNext() {   // một đạo lôi: vòng lôi quang thu về, người chơi chạm để dựng hộ thể
  if (!kiepOn) return;
  if (!S.kiep) return kiepAbort();
  if (document.hidden) { kiepTimer = setTimeout(kiepNext, 600); return; }   // rời màn hình thì lôi kiếp chờ
  if (S.kiep.absorb > 0) { kiepTimer = setTimeout(() => kiepHit(0), 700); return; }
  pulse('guard', 1, 1, Math.max(0.78, 1.15 - 0.04 * S.kiep.i) + Math.random() * 0.25, res => kiepHit(res[0]));
}
function kiepHit(block) {
  if (!kiepOn) return;
  const r = TD.kiepStrike(block); if (!r) return kiepAbort();
  if (block > 0) S.flags.guard = 1;
  Scene.bolt(r.note === 'tran' ? 3 : r.note === 'lt' ? 1 : block); if (r.note === 'lt') petFx('guard'); kiepUi();
  if (r.dead || r.done) { kiepOn = false; Scene.storm(false); $('#realm').style.visibility = ''; }
  if (r.dead) {
    Scene.failFx();
    openSheet(`<h2>Độ kiếp thất bại</h2><p>Đạo lôi thứ ${r.i} xuyên qua hộ thể chân khí. Ngươi rơi khỏi tầng mây, kinh mạch tổn thương, tu vi hao hụt ba phần.</p><p class="d">Lần sau lôi kiếp sẽ nhẹ hơn 6%. Đỡ lôi đúng nhịp, hộ giáp tốt hơn, thêm Hồi Xuân Đan và Phá Cảnh Đan đều giúp được.</p><button class="seal" data-act="close"><b>Dưỡng thương</b></button>`);
    draw(); return;
  }
  if (r.done) { Scene.breakFx(true); onAdvance(r.adv, r.an ? {n: r.an, pct: r.anPct} : null); draw(); return; }
  setT('#k-st', `${r.note === 'tran' ? 'Trận pháp nuốt trọn đạo lôi' : block === 2 ? 'Hộ thể hoàn mỹ' : block === 1 ? 'Hộ thể đỡ được phần lớn' : r.note === 'lt' && S.lt.b ? 'Hụt nhịp, nhưng ' + S.lt.b.name + ' lao ra đỡ thay' : 'Hụt nhịp, lôi đánh thẳng vào người'}${r.note === 'kimcuong' ? ', Kim Cương Bất Hoại giữ lại một hơi thở' : ''}. Xong đạo ${r.i}, còn ${r.n - r.i} đạo.`);
  kiepTimer = setTimeout(kiepNext, 1500);
}
/* ----- Linh thú (bản 0.9): một con thú đồng hành, nuôi bằng nhịp chạm; hình vẽ dùng chung với cảnh (beast.js) ----- */
const petCardA = typeof Beast !== 'undefined' ? Beast.actor() : null;
let petLoopOn = false, petLast = 0, petN = 0;
const petState = () => { const L = S && S.created ? S.lt : null; return !L ? null : L.b ? {k: L.b.k, st: L.b.st, hurt: L.b.hurt > 0, sleep: L.b.full >= 90} : L.egg ? {k: L.egg.k, st: 0, egg: true, warm: Math.min(1, L.egg.w / 100)} : null; };
function petSync() {   // đưa trạng thái thú lên cảnh và lên hình ở thẻ; chỉ gọi khi có gì đổi
  const ps = petState(), k = JSON.stringify(ps);
  if (Scene._pk !== k) { Scene._pk = k; Scene.pet = ps; $('#realm').classList.toggle('pet', !!ps); }   // có thú ngồi bên trái thì tên cảnh giới xếp thành hai dòng cho khỏi chờm lên nó
  if (petCardA && petCardA._k !== k) { petCardA._k = k; petCardA.set(ps); }
}
function petFx(name) { if (Scene.petFx) Scene.petFx(name); if (petCardA) petCardA.fx(name); if (name === 'love' || name === 'eat' || name === 'gift') Sfx.play('pet', S.lt.b ? S.lt.b.k : ''); }
/* Mọi hình thú ngoài cảnh đều là <canvas data-pet>: «main» là con của ngươi (có cử động), còn lại là hình minh họa ghi bằng JSON */
const ltCv = (pet, w, h, cls) => `<canvas class="pet${cls ? ' ' + cls : ''}" data-pet='${typeof pet === 'string' ? pet : JSON.stringify(pet)}' style="width:${w}px;height:${h}px" aria-hidden="true"></canvas>`;
function petLoop(ms) {
  const list = [...document.querySelectorAll('canvas[data-pet]')].filter(cv => cv.clientWidth > 0);   // chỉ những hình đang hiện; bảng đã đóng thì thôi
  if (!list.length || typeof Beast === 'undefined') { petLoopOn = false; return; }
  requestAnimationFrame(petLoop);
  const t = ms / 1000, dt = Math.min(0.05, Math.max(0, t - petLast)); petLast = t;
  if (document.hidden) return;
  if (petCardA) petCardA.step(dt);
  if ((petN++ & 1) && !(petCardA && petCardA.busy)) return;   // lúc yên vẽ 30 hình mỗi giây là đủ
  const D = Math.min(2, window.devicePixelRatio || 1);
  for (const cv of list) {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) continue;
    if (cv.width !== Math.round(w * D) || cv.height !== Math.round(h * D)) { cv.width = Math.round(w * D); cv.height = Math.round(h * D); }
    const c = cv.getContext('2d'), main = cv.dataset.pet === 'main'; let o = cv._o;
    if (!main && !o) { try { o = cv._o = JSON.parse(cv.dataset.pet); } catch (e) { continue; } }
    c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, w, h);
    const sz = Math.min(h * 0.66, w / 1.5); c.translate(w / 2, h * 0.93); c.scale(sz, sz);   // chừa chỗ phía trên cho lúc nhảy và trái tim, hai bên cho chín cái đuôi
    if (main) { if (petCardA) petCardA.draw(c, t, null, true); } else Beast.draw(c, Object.assign({t: t + (o.ph || 0)}, o));
  }
}
function petKick() { if (!petLoopOn && typeof Beast !== 'undefined' && document.querySelector('canvas[data-pet]')) { petLoopOn = true; requestAnimationFrame(() => requestAnimationFrame(petLoop)); } }   // chờ một khung hình cho bảng vừa mở kịp dàn trang
const ltMm = n => n >= 90 ? Math.ceil(n / 60) + ' phút' : n >= 60 ? '1 phút' : n + ' giây';
const ltQ = (q, name) => `<span class="q${q}">${name} phẩm</span>`;
function ltHtml() {
  const i = TD.ltInfo();
  if (i.state === 'offer') return `<header><h3>Linh thú</h3><span class="d">chưa có</span></header>
<p class="d">Sau trận mưa đêm qua, hốc đá sau động phủ lộ ra ba quả trứng linh thú. Mỗi loài một tính, một nhịp thở riêng. Ngươi chỉ đủ sức nuôi một con, và nó sẽ lớn lên cùng ngươi.</p>
<button class="seal" data-act="ltPickOpen"><b>Xem ba quả trứng</b></button>`;
  if (i.state === 'old') return `<header><h3>Linh thú</h3><span class="d">có kẻ đang chờ</span></header>
<p class="d">Trước cửa động có một con ${i.old.form.toLowerCase()} nằm chờ từ lúc nào. Nó nhìn ngươi như nhìn người quen.</p>
<button class="seal" data-act="ltOldOpen"><b>Ra xem</b></button>`;
  if (i.state === 'egg') { const e = i.egg; return `<header><h3>Linh thú</h3><span class="d">${e.ready ? 'trứng sắp nở' : 'đang ấp'}</span></header>
<div class="lt">${ltCv('main', 104, 92)}<div><p class="t">${e.name}</p><p class="d">${e.ready ? 'Vỏ đã nứt chân chim. Truyền linh khí cho nó theo nhịp: giữ nhịp càng tốt, tư chất lúc nở càng cao.' : 'Bên trong là một con ' + e.kind.toLowerCase() + '. Đặt cạnh bồ đoàn, hơi thở của ngươi sưởi ấm nó dần; thổ nạp hoàn mỹ thì ấm nhanh hơn.'}</p></div></div>
<div class="vit"><span>Độ ấm</span><div class="bar${e.ready ? ' full' : ''}"><i style="width:${e.w}%"></i></div><span class="num">${e.w}/100</span></div>
<button class="seal" data-act="ltHatch" ${e.ready ? '' : 'disabled'}><b>${e.ready ? 'Truyền linh khí' : 'Chưa đủ ấm'}</b><small>${e.ready ? 'sáu vòng, nhịp ' + e.beat : 'để yên thì còn chừng ' + ltMm(Math.ceil((100 - e.w) / 0.4))}</small></button>`; }
  if (i.state !== 'beast') return '';
  const b = i.b, note = b.hurt ? `<p class="bad">Đang dưỡng thương, còn chừng ${ltMm(b.hurt)}. Lúc này phần cộng giảm một nửa, nó không ra trận và không hộ chủ.</p>` : b.full >= 90 ? '<p class="d">No căng bụng, đang ngủ gà.</p>' : '';
  return `<header><h3>Linh thú</h3><span class="d num">cộng minh ${i.ch}/${i.max}${i.next ? ' · lượt kế ' + ltMm(i.next) : ''}</span></header>
<div class="lt">${ltCv('main', 104, 92)}<div><p class="t">${esc(b.name)} <span class="d">${b.form} · ${b.stName}</span></p>
<p class="d">Tư chất ${ltQ(b.q, b.qName)} · ${b.bondName}</p><p class="q1">${b.fx.join(' · ')}</p></div></div>${note}
<div class="vit"><span>Cấp ${b.lv}</span><div class="bar${b.top || b.capped ? ' full' : ''}"><i style="width:${b.top || b.capped ? 100 : Math.min(100, b.xp / b.need * 100).toFixed(0)}%"></i></div><span class="num">${b.top ? 'tột bậc' : b.capped ? 'chờ ngươi lên cảnh giới' : b.xp + '/' + b.need}</span></div>
<div class="vit"><span>Độ thân</span><div class="bar${b.bond >= 100 ? ' full' : ''}"><i style="width:${b.bond}%"></i></div><span class="num">${b.bond}/100</span></div>
<div class="two"><button class="sm" data-act="ltFeedOpen">Cho ăn</button><button class="sm" data-act="ltRes" ${i.ch < 1 || b.hurt ? 'disabled' : ''}>Cộng minh<small>${i.ch}/${i.max} lượt</small></button><button class="sm${b.evo && b.evo.ok ? ' hot' : ''}" data-act="ltEvoOpen" ${b.evo ? '' : 'disabled'}>${b.evo ? 'Hóa hình' : 'Đã tột hình'}${b.evo ? `<small>${b.evo.ok ? 'sẵn sàng' : b.evo.lvOk ? 'chưa đủ' : 'cần cấp ' + b.evo.lv}</small>` : ''}</button></div>
<button class="line" data-act="ltOpen"><span>Xem kỹ</span><span class="cost">${b.hurt ? 'chữa thương · ' : ''}nó giúp gì · đổi tên</span></button>`;
}
function ltSheet() {
  const i = TD.ltInfo(), b = i.b; if (!b) return closeSheet();
  openSheet(`<p class="kick">Linh thú · loài ${b.kind} · ${b.stName}${b.re ? ' · đã theo ngươi ' + (b.re + 1) + ' đời' : ''}</p><h2>${esc(b.name)}</h2>
<div class="lt c">${ltCv('main', 150, 124)}</div>
<p>${b.form}, tư chất ${ltQ(b.q, b.qName)}${b.qName !== b.qBase ? ' (gốc ' + b.qBase + ' phẩm, thêm một bậc vì đã là bản mệnh)' : ''}. Cấp ${b.lv}, trần lúc này là ${b.cap} vì thú không vượt được chủ quá xa: ngươi lên một đại cảnh giới thì trần thêm 6 cấp.${b.grow ? ' Đã quen hơi ngươi từ đời trước nên nó lớn nhanh hơn ' + b.grow + '%.' : ''}</p>
<ul class="sum"><li>Đang cộng cho ngươi: <span class="q1">${b.fx.join(', ')}</span>. Con số lớn dần theo cấp, hình thái, tư chất và độ thân.</li>
<li>Ra trận: ${b.aid ? b.aid + '.' : 'chưa. Độ thân ' + b.aidAt + ' thì nó theo ngươi ra trận.'}</li>
<li>Độ kiếp: ${b.guard ? 'mỗi kiếp nó đỡ thay ngươi đạo lôi hụt nhịp đầu tiên, rồi dưỡng thương một lúc.' : 'chưa. Độ thân ' + b.guardAt + ' thì nó đỡ thay ngươi một đạo lôi hụt nhịp.'}</li>
<li>Tha quà: ${b.gift ? 'chừng mười phút một lần, kể cả lúc ngươi vắng mặt.' : 'chưa. Độ thân 10 thì nó bắt đầu tha đồ về.'}</li>
<li>Món ưa: ${b.fav}. Cho ăn món ưa thì kinh nghiệm nhân rưỡi và thân thêm.</li></ul>
<div class="vit"><span>Độ thân</span><div class="bar${b.bond >= 100 ? ' full' : ''}"><i style="width:${b.bond}%"></i></div><span class="num">${b.bond}/100 · ${b.bondName}</span></div>
<p class="d">Ở cạnh nhau là thân dần; cộng minh, món ưa và những lần nó đỡ lôi làm thân nhanh hơn. Độ thân chỉ tăng, không bao giờ giảm. Tới 100 là bản mệnh: tư chất tính cao thêm một bậc.${b.bondNext ? ' Mốc kế: ' + b.bondNext + '.' : ''}</p>
${b.hurt ? `<button class="line" data-act="ltHeal" ${S.pills.hx < 1 ? 'disabled' : ''}><span>Chữa cho nó</span><span class="cost">1 Hồi Xuân Đan (đang có ${S.pills.hx}) · tự lành sau ${ltMm(b.hurt)}</span></button>` : ''}
<div class="field"><label for="lt-name">Đổi tên</label><input id="lt-name" type="text" maxlength="12" placeholder="${esc(b.name)}" autocomplete="off"></div>
<div class="opts"><button class="line" data-act="ltNameGo"><span>Gọi nó bằng tên mới</span></button><button class="line c" data-act="close">Đóng</button></div>`);
  petKick();
}
function ltPickSheet() {
  const i = TD.ltInfo(); if (i.state !== 'offer') return closeSheet();
  openSheet(`<p class="kick">Linh thú</p><h2>Ba quả trứng</h2><p class="d">Chỉ nhận được một. Bấm vào một quả để xem nó lớn lên thành gì rồi hãy quyết.</p>
<div class="opts">${i.kinds.map(k => `<button class="opt lt-o" data-act="ltPickSee" data-id="${k.id}">${ltCv({k: k.id, egg: 1, warm: 0.25}, 60, 58)}<span><b>${k.egg}</b><small>Loài ${k.name.toLowerCase()}, thiên về ${k.role === 'Công' ? 'công' : k.role === 'Thủ' ? 'thủ' : 'tu luyện'}. ${k.eggD}</small></span></button>`).join('')}</div>
<button class="line c" data-act="close">Để ta nghĩ đã</button>`);
  petKick();
}
function ltKindSheet(id) {
  const i = TD.ltInfo(), k = i.kinds.find(x => x.id === id); if (!k || i.state !== 'offer') return closeSheet();
  openSheet(`<p class="kick">Linh thú · loài ${k.name} · thiên về ${k.role === 'Công' ? 'công' : k.role === 'Thủ' ? 'thủ' : 'tu luyện'}</p><h2>${k.egg}</h2>
<div class="lt-row">${k.forms.map((f, st) => `<figure>${ltCv({k: k.id, st, ph: st * 0.9}, 78, 70)}<figcaption>${f}</figcaption></figure>`).join('')}</div>
<p>${k.d}</p>
<ul class="sum"><li>Nhịp thở ${k.beat}: lúc ấp, lúc cộng minh và lúc hóa hình đều chạm theo nhịp này.</li><li>Món ưa: ${k.food}.</li><li>Lớn lên qua bốn hình thái, tới ${k.forms[3]}.</li></ul>
<div class="opts"><button class="seal" data-act="ltPick" data-id="${k.id}"><b>Mang quả này về</b><small>Hai quả kia sẽ có kẻ khác tới nhặt</small></button><button class="line c" data-act="ltPickOpen">Xem quả khác</button></div>`);
  petKick();
}
function ltHatchRun() {   // ấp nở: sáu vòng theo nhịp thở của loài, bảng thu gọn để lộ tranh
  if (lock || busy) return;
  const e = TD.ltInfo().egg, r = TD.ltHatchStart(); if (r.err) return toast(r.err);
  lock = true;
  openSheet(`<p class="kick">Ấp trứng · ${e.name}</p><h2>Nhịp ${e.beat}</h2><p>Sáu vòng sáng đang thu về trên tranh. Chạm vào tranh đúng lúc mỗi vòng chạm vòng vàng: trúng nhịp được 1 điểm, hoàn mỹ 2 điểm. Từ 5 điểm là Linh phẩm, từ 9 điểm là Huyền phẩm.</p>`, true);
  pulse('ap', r.n, r.offs, r.dur, res => {
    lock = false; const o = TD.ltHatchFinish(res); if (!o) return closeSheet();
    petSync(); petFx('hatch'); Sfx.play('hatch'); Scene.breakFx(false);
    openSheet(`<p class="kick">Linh thú · vừa nở</p><h2>${o.form}</h2><div class="lt c">${ltCv('main', 150, 124)}</div>
<p>Vỏ trứng vỡ làm đôi. Một con ${o.form.toLowerCase()} chui ra, lông còn ướt, và thứ đầu tiên nó nhìn thấy là ngươi.</p>
<p class="d">Trúng ${o.good}/${o.n} nhịp, được ${o.sc} điểm: tư chất ${ltQ(o.q, o.qName)}. ${o.q < 2 ? 'Tư chất còn nâng được: mỗi lần hóa hình mà giữ nhịp tốt là lên một bậc.' : 'Lúc mới nở, đây là bậc cao nhất; về sau hóa hình giữ nhịp tốt còn lên nữa.'}</p>
<div class="field"><label for="lt-name">Đặt tên cho nó</label><input id="lt-name" type="text" maxlength="12" placeholder="${esc(o.name)}" autocomplete="off"></div>
<div class="opts"><button class="seal" data-act="ltNameGo"><b>Gọi nó như thế</b><small>Để trống thì gọi là ${esc(o.name)}; đổi lại lúc nào cũng được</small></button></div>`);
    petKick(); save(); refresh();
  });
}
function ltFeedSheet() {
  const i = TD.ltInfo(), b = i.b; if (!b) return closeSheet();
  const rows = i.foods.map(f => rw(`${f.name[0].toUpperCase() + f.name.slice(1)} <span class="d num">×${fmt(f.have)}</span>${f.fav ? ' <span class="q4">món ưa</span>' : ''}`, `Mỗi phần +${String(f.xp).replace('.', ',')} kinh nghiệm`,
    `<div class="two"><button class="sm" data-act="ltFeed" data-id="${f.id}" data-n="1" ${f.max < 1 ? 'disabled' : ''}>Cho 1</button><button class="sm" data-act="ltFeed" data-id="${f.id}" data-n="${f.max}" ${f.max < 2 ? 'disabled' : ''}>Cho ${f.max < 2 ? 'nhiều' : f.max}</button></div>`)).join('');
  openSheet(`<p class="kick">Cho ăn · ${esc(b.name)}</p><h2>${b.full >= 96 ? 'Nó no rồi' : b.capped ? 'Ăn được, nhưng chưa lớn thêm được' : 'Nó đang nhìn tay ngươi'}</h2>
<div class="vit"><span>Cấp ${b.lv}</span><div class="bar${b.top || b.capped ? ' full' : ''}"><i style="width:${b.top || b.capped ? 100 : Math.min(100, b.xp / b.need * 100).toFixed(0)}%"></i></div><span class="num">${b.top ? 'tột bậc' : b.capped ? 'trần ' + b.cap : b.xp + '/' + b.need}</span></div>
<div class="vit"><span>Bụng</span><div class="bar${b.full >= 96 ? ' neg' : ''}"><i style="width:${Math.min(100, b.full)}%"></i></div><span class="num">${b.full}/100</span></div>
<p class="d">${b.capped ? 'Nó đã chạm trần cấp ' + b.cap + ' theo cảnh giới của ngươi: ăn thêm lúc này là phí. Lên đại cảnh giới rồi hãy cho ăn tiếp.' : 'Ăn là lớn. Bụng đầy thì chờ nó tiêu bớt, chừng mười phút từ no tới đói. Món ưa cho kinh nghiệm nhân rưỡi và làm nó thân thêm.'}</p>${rows}
<button class="line c" data-act="close">Xong</button>`);
}
function ltResRun() {   // cộng minh: tám vòng theo nhịp thở của loài
  if (lock || busy) return;
  const r = TD.ltResStart(); if (r.err) return toast(r.err);
  const b = TD.ltInfo().b; lock = true;
  openSheet(`<p class="kick">Cộng minh · ${esc(b.name)}</p><h2>Nhịp ${b.beat}</h2><p>Thở cùng nó. Tám vòng sáng đang thu về trên tranh: chạm vào tranh đúng lúc mỗi vòng chạm vòng vàng.</p>`, true);
  pulse('thu', r.n, r.offs, r.dur, res => {
    lock = false; const o = TD.ltResFinish(res); if (!o) return closeSheet();
    const i = TD.ltInfo(); petFx(o.good >= 3 ? 'love' : 'hop'); if (o.up) Scene.breakFx(false);
    openSheet(`<p class="kick">Cộng minh · ${esc(o.name)}</p><h2>${o.up ? 'Lên cấp ' + o.lv : o.good >= 6 ? 'Hai nhịp thở thành một' : o.good >= 3 ? 'Lúc khớp lúc lệch' : 'Nó ngáp một cái'}</h2>
<p>Trúng ${o.good}/${o.n} nhịp${o.pf ? ', trong đó ' + o.pf + ' nhịp hoàn mỹ' : ''}. Kinh nghiệm +${o.xp}, độ thân +${String(o.bond).replace('.', ',')}.</p>
<div class="opts"><button class="seal" data-act="ltRes" ${i.ch < 1 ? 'disabled' : ''}><b>${i.ch < 1 ? 'Nó mệt rồi' : 'Cộng minh tiếp'}</b><small>${i.ch < 1 ? 'lượt kế ' + ltMm(i.next) + ' nữa' : 'còn ' + i.ch + '/' + i.max + ' lượt'}</small></button><button class="line c" data-act="close">Xong</button></div>`);
    save(); refresh();
  });
}
function ltEvoSheet() {
  const i = TD.ltInfo(), b = i.b, e = b && b.evo; if (!e) return closeSheet();
  const li = (ok, txt) => `<li class="${ok ? 'q1' : 'bad'}">${ok ? '✓' : '✗'} ${txt}</li>`;
  openSheet(`<p class="kick">Hóa hình · ${esc(b.name)}</p><h2>${b.form} thành ${e.to}</h2>
<div class="lt-row two">${`<figure>${ltCv({k: b.k, st: b.st}, 96, 84)}<figcaption>${b.form}</figcaption></figure><span class="arr" aria-hidden="true">→</span><figure>${ltCv({k: b.k, st: b.st + 1, ph: 1}, 112, 98)}<figcaption>${e.to}</figcaption></figure>`}</div>
<ul class="sum plain">${li(e.lvOk, `Nó tới cấp ${e.lv} (đang cấp ${b.lv})`)}${li(e.realmOk, `Ngươi tới ${e.realm} để hộ pháp nổi cho nó`)}${li(e.coreOk, `${e.core} yêu đan (đang có ${fmt(Math.floor(S.mats.core))})`)}${li(e.stonesOk, `${fmt(e.stones)} linh thạch`)}</ul>
<p>Hóa hình xong, phần cộng cho ngươi thành: <span class="q1">${e.fx.join(', ')}</span> (đang là ${b.fx.join(', ')}). Quà tha về cũng nhiều hơn.</p>
<p class="d">Hóa hình không bao giờ hỏng. Tám vòng nhịp ${b.beat}, dồn hơn lúc cộng minh: trúng nhịp 1 điểm, hoàn mỹ 2 điểm. Được 10 điểm trở lên thì tư chất lên một bậc${b.qBase === 'Thiên' ? ' (nó đã ở bậc cao nhất)' : ', đang là ' + b.qBase + ' phẩm'}.</p>
<div class="opts"><button class="seal" data-act="ltEvo" ${e.ok ? '' : 'disabled'}><b>${e.ok ? 'Hộ pháp cho nó hóa hình' : e.why}</b></button><button class="line c" data-act="close">Để sau</button></div>`);
  petKick();
}
function ltEvoRun() {
  if (lock || busy) return;
  const b = TD.ltInfo().b, r = TD.ltEvoStart(); if (r.err) return toast(r.err);
  lock = true;
  openSheet(`<p class="kick">Hóa hình · ${esc(b.name)}</p><h2>Nhịp ${b.beat}</h2><p>Nó cuộn mình lại, linh quang bốc lên từng đợt. Tám vòng sáng trên tranh, dồn hơn mọi khi: giữ nhịp cho nó.</p>`, true);
  pulse('hoa', r.n, r.offs, r.dur, res => {
    lock = false; const o = TD.ltEvoFinish(res); if (!o || o.err) { closeSheet(); if (o && o.err) toast(o.err); return; }
    petSync(); petFx('evolve'); Scene.breakFx(true);
    const n = TD.ltInfo().b;
    openSheet(`<p class="kick">Hóa hình · ${esc(o.name)}</p><h2>${o.form}</h2><div class="lt c">${ltCv('main', 160, 132)}</div>
<p>Linh quang tan. Chỗ ${esc(o.name)} vừa nằm, một con ${o.form.toLowerCase()} đứng dậy, lớn hơn hẳn. Nó ngửi tay ngươi một lúc, như để chắc rằng mình vẫn nhớ đúng người.</p>
<p class="d">Được ${o.sc} điểm (trúng ${o.good}/${o.n} nhịp). ${o.qUp ? 'Tư chất lên ' + o.qName + ' phẩm.' : 'Tư chất giữ nguyên ' + o.qName + ' phẩm.'} Phần cộng lúc này: <span class="q1">${n.fx.join(', ')}</span>.</p>
<button class="seal" data-act="close"><b>Xong</b></button>`);
    petKick(); save(); draw();
  });
}
function ltOldSheet() {
  const i = TD.ltInfo(), o = i.old; if (!o) return closeSheet();
  resetArm = false;
  openSheet(`<p class="kick">Cố nhân</p><h2>${esc(o.name)}</h2><div class="lt c">${ltCv({k: o.k, st: 0}, 150, 124)}</div>
<p>Trước cửa động có một con ${o.form.toLowerCase()} nằm chờ, gầy và lấm bụi đường, như đã đi rất xa. Đời này ngươi chưa từng thấy nó. Vậy mà một cái tên tự bật ra khỏi miệng ngươi, và nghe thấy tên ấy, nó đứng bật dậy.</p>
<p class="d">Đời trước nó là ${o.was}. Qua luân hồi nó trở về hình ${o.form}, nhưng giữ tên, giữ tư chất ${o.qName} phẩm, còn cấp ${o.lv} và độ thân ${o.bond}. Lần này nó lớn nhanh hơn ${o.grow}%.${o.n >= 2 ? ' Đây là lần thứ ' + o.n + ' nó tìm lại được ngươi.' : ''}</p>
<div class="opts"><button class="seal" data-act="ltReYes"><b>Gọi nó vào</b></button><button class="opt" data-act="ltReNo">Xua nó đi<small>Phải bấm hai lần. Đời này nó sẽ không chờ nữa; tới ${i.at} ngươi vẫn nhận được trứng mới.</small></button><button class="line c" data-act="close">Để sau</button></div>`);
  petKick();
}
function maybePet() {   // cố nhân từ đời trước tới thì tự mở một lần, miễn là không đang dở việc khác
  if (sheetOn || kiepOn || coach.on || busy || lock || bcOn || performance.now() - sheetOff < 1600) return false;
  const i = TD.ltInfo(); if (i.state !== 'old' || i.old.asked) return false;
  TD.ltAsked(); ltOldSheet(); return true;
}

function ptHtml() {
  const p = TD.ptInfo(), mm = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  const rows = p.laws.map(l => rw(`${l.name} <span class="d">${l.sub}</span> <span class="d num">tầng ${l.lv}/10</span>${l.main ? ' <span class="q4">chủ tu</span>' : ''}`,
    (l.lv ? l.now : 'Chưa ngộ. Tầng 1: ' + l.one) + `<span class="nx">Nhịp ${l.beat}${l.aff ? ' · hợp linh căn' : ''}${l.top ? '' : ' · cảm ngộ ' + Math.floor(l.pp) + '/' + l.need}</span>`, `<button class="sm" data-act="ptOpen" data-id="${l.id}">Xem</button>`)).join('');
  return `<header><h3>Pháp tắc</h3><span class="d num">đạo tâm ${p.ch}/${p.max}${p.next ? ' · phần kế ' + mm(p.next) : ''}</span></header>
<p class="d">Pháp tắc chủ tu phát huy trọn vẹn và dùng được ngộ cảnh. Các pháp tắc khác chỉ còn một nửa.</p>${rows}`;
}
function ptSheet(id) {
  const p = TD.ptInfo(), l = p.laws.find(x => x.id === id); if (!l) return closeSheet();
  openSheet(`<p class="kick">Pháp tắc · ${l.sub}${l.main ? ' · đang chủ tu' : ''}</p><h2>${l.name}</h2>
<div class="vit"><span>Tầng ${l.lv}/10</span><div class="bar${l.top ? ' full' : ''}"><i style="width:${l.top ? 100 : Math.min(100, l.pp / l.need * 100).toFixed(0)}%"></i></div><span class="num">${l.top ? 'viên mãn' : Math.floor(l.pp) + '/' + l.need}</span></div>
<p>${l.lv ? `Hiện tại: ${l.now}${l.main ? '' : ' (một nửa, vì không chủ tu; trọn vẹn là: ' + l.full + ')'}.` : 'Chưa ngộ. Mỗi tầng: ' + l.one + '.'}</p>
<ul class="sum">${l.perks.map(k => `<li>${k.on ? '<span class="q4">Ngộ cảnh tầng ' + k.at + ', đang có:</span> ' : k.have ? 'Ngộ cảnh tầng ' + k.at + ' (chủ tu mới dùng được): ' : 'Ngộ cảnh tầng ' + k.at + ': '}${k.text}</li>`).join('')}</ul>
<p class="d">Nhịp ${l.beat}. Một buổi ngộ đạo là tám vòng sáng trên tranh: trúng một nhịp được 1 điểm cảm ngộ, hoàn mỹ được 2${l.aff ? '. Pháp tắc này hợp linh căn của ngươi, điểm được nhân rưỡi' : ''}.</p>
<div class="opts"><button class="seal" data-act="ptGo" data-id="${l.id}" ${p.ch < 1 || l.top ? 'disabled' : ''}><b>${l.top ? 'Đã viên mãn' : p.ch < 1 ? 'Đạo tâm chưa lắng' : 'Ngộ đạo'}</b><small>${l.top ? '' : 'đạo tâm ' + p.ch + '/' + p.max}</small></button>
<button class="line" data-act="ptMain" data-id="${l.id}" ${l.main || (p.main && p.sw > 0) ? 'disabled' : ''}><span>${l.main ? 'Đang là chủ tu' : 'Đặt làm chủ tu'}</span><span class="cost">${l.main ? '' : p.main && p.sw > 0 ? 'chờ ' + Math.ceil(p.sw / 60) + ' phút nữa' : p.main ? 'đổi xong phải 3 phút sau mới đổi tiếp được' : ''}</span></button></div>
<button class="line c" data-act="close">Đóng</button>`);
}
function ptRun(id) {   // buổi ngộ đạo: tám vòng theo nhịp riêng của pháp tắc, bảng thu gọn để lộ tranh
  if (lock || busy) return;
  const r = TD.ptStart(id); if (r.err) return toast(r.err);
  const l = TD.ptInfo().laws.find(x => x.id === id);
  lock = true;
  openSheet(`<p class="kick">Ngộ đạo · ${l.name}</p><h2>Nhịp ${l.beat}</h2><p>Tám vòng sáng đang thu về trên tranh. Chạm vào tranh đúng lúc mỗi vòng chạm vòng vàng.</p>`, true);
  pulse('dao', r.n, r.offs, r.dur, res => {
    lock = false; const o = TD.ptFinish(res); if (!o) return closeSheet();
    if (o.up) Scene.breakFx(false);
    openSheet(`<p class="kick">Ngộ đạo · ${o.name}</p><h2>${o.up ? 'Lên tầng ' + o.lv : o.good >= 6 ? 'Có sở ngộ' : o.good >= 3 ? 'Lờ mờ thấy được' : 'Tâm chưa tĩnh'}</h2>
<p>Trúng ${o.good}/${o.n} nhịp${o.pf ? ', trong đó ' + o.pf + ' nhịp hoàn mỹ' : ''}. Cảm ngộ +${String(Math.round(o.pts * 10) / 10).replace('.', ',')}${o.aff ? ' (đã nhân rưỡi vì hợp linh căn)' : ''}.</p>
${o.perk ? `<p class="q4">Mở ngộ cảnh: ${o.perk}.</p>` : ''}<div class="opts"><button class="seal" data-act="ptOpen" data-id="${o.law}"><b>Xem ${o.name}</b></button><button class="line c" data-act="close">Xong</button></div>`);
    save(); refresh();
  });
}
const thOddsText = n => n.odds + (n.takes ? ' · thắng thì lấy hạng ' + n.rank : '');
function thHtml() {
  const h = TD.thInfo(); if (!h.open) return '';
  const rows = h.list.filter(n => n.rank >= h.rank - 2 && n.rank <= h.rank + 1).map(n => n.me
    ? rw(`<span class="q4">#${n.rank} ${esc(n.name)}</span> <span class="d">${n.realm}</span>`, 'Là ngươi.')
    : rw(`#${n.rank} ${esc(n.name)} <span class="d">${n.realm}</span>`, `${n.path ? n.path + ' · ' : ''}${n.pers} · ${n.tier}<span class="nx">${thOddsText(n)}</span>`, `<button class="sm" data-act="thNpc" data-id="${n.id}">Xem</button>`)).join('');
  return `<header><h3>Thiên Kiêu Bảng</h3><span class="d num">hạng ${h.rank}/${h.total}</span></header>
<p class="d">Bổng lộc hạng này: ${fmt(h.stipend)} linh thạch mỗi 10 phút.${h.next ? ` Lần đầu lên hạng ${h.next}: ${h.nextRw}.` : ''}</p>${rows}
<button class="line" data-act="thOpen"><span>Xem cả bảng</span><span class="cost">${h.wins} thắng · ${h.losses} thua · luận đạo ${h.tk}/${h.tkMax}</span></button>`;
}
function thSheet() {
  const h = TD.thInfo(); if (!h.open) return;
  const rows = h.list.map(n => n.me
    ? `<div class="opt cur">#${n.rank} ${esc(n.name)} · ${n.realm}<small>${n.path ? n.path + ' · ' : ''}là ngươi</small></div>`
    : `<button class="opt" data-act="thNpc" data-id="${n.id}">#${n.rank} ${esc(n.name)} · ${n.realm}<small>${n.met ? 'gặp bên suối · ' : ''}${n.path ? n.path + ' · ' : ''}${n.pers} · ${n.tier} · ${thOddsText(n)}</small></button>`).join('');
  openSheet(`<p class="kick">Thiên hạ · mười hai người cùng lứa</p><h2>Thiên Kiêu Bảng</h2>
<p class="d">Thắng người đứng trên trong vòng ba hạng thì lấy hạng của họ. Hạng càng cao bổng lộc càng nhiều${h.next ? `; lần đầu lên hạng ${h.next} được ${h.nextRw}` : ''}.${h.soul ? ` ${h.soul} tri kỷ đang hộ đạo: lôi kiếp nhẹ đi ${h.soul * 4}%.` : ''}</p>
<div class="opts">${rows}</div>
<h4>Tin thiên hạ</h4><ul class="sum">${h.news.map(x => `<li${x.h ? ' class="q4"' : ''}>${esc(x.x)}</li>`).join('')}</ul>
<button class="line c" data-act="close">Đóng</button>`);
}
function thNpcSheet(id) {
  const h = TD.thInfo(), n = h.open && h.list.find(x => x.id === id); if (!n) return closeSheet();
  const lead = n.lead > 0 ? `hơn ngươi ${n.lead} tiểu cảnh giới` : n.lead < 0 ? `kém ngươi ${-n.lead} tiểu cảnh giới` : 'ngang tiểu cảnh giới với ngươi';
  const low = S.hpf < 0.5, dn = n.cdD ? `vừa đấu xong, chờ ${n.cdD} phút` : low ? 'sinh mệnh dưới 50%, dưỡng thương đã' : n.takes ? `thắng thì lên hạng ${n.rank}` : n.above ? 'xa quá ba hạng: thắng không đổi hạng' : 'đứng dưới ngươi: thắng không đổi hạng';
  openSheet(`<p class="kick">Hạng ${n.rank} · ${n.root}${n.path ? ' · ' + n.path : ''}</p><h2>${esc(n.name)}</h2>
<p>${n.realm}, ${lead}. Tính nết ${n.pers.toLowerCase()}: ${n.persd}${n.met ? ' Đây là kẻ rửa kiếm bên suối hồi ngươi mới lên núi, cái tên khắc ngay trên tên ngươi ở bậc đá đầu tiên.' : ''}</p>
<div class="vit"><span>Quan hệ</span><div class="bar${n.rel < 0 ? ' neg' : ''}"><i style="width:${Math.abs(Math.round(n.rel))}%"></i></div><span class="num">${n.tier}</span></div>
<p class="d">So với ngươi lúc này: ${n.odds}, chưa tính khí thế từ nhịp chạm.${n.pw + n.pl ? ` Đã đấu ${n.pw + n.pl} trận, ngươi thắng ${n.pw}.` : ''}${n.owes ? ' Đang nợ ngươi linh thạch.' : ''}</p>
<div class="opts"><button class="seal" data-act="thDuel" data-id="${n.id}" ${n.cdD || low ? 'disabled' : ''}><b>Tỷ thí</b><small>${dn}</small></button>
<button class="line" data-act="thGift" data-id="${n.id}" ${n.giftMax || n.cdG ? 'disabled' : ''}><span>Tặng lễ</span><span class="cost">${n.giftMax ? 'lễ vật hết tác dụng: hãy luận đạo, tỷ thí' : n.cdG ? 'chờ ' + n.cdG + ' phút' : fmt(h.gift) + ' linh thạch'}</span></button>
<button class="line" data-act="thTalk" data-id="${n.id}" ${!n.canTalk || n.cdT || h.tk < 1 ? 'disabled' : ''}><span>Luận đạo</span><span class="cost">${!n.canTalk ? 'phải là đạo hữu trở lên' : n.cdT ? 'chờ ' + n.cdT + ' phút' : h.tk < 1 ? 'tâm trí chưa lắng, chờ ' + h.tkWait + ' phút' : 'còn ' + h.tk + '/' + h.tkMax + ' buổi'}</span></button></div>
<div class="two"><button class="sm" data-act="thOpen">Về bảng</button><button class="sm" data-act="close">Xong</button></div>`);
}
function thDuelRun(id) {   // tỷ thí: ba vòng nhịp tụ khí thế rồi mới giao thủ, bảng thu gọn để lộ tranh
  if (lock || busy) return;
  const c = TD.thDuelCheck(id); if (c.err) return toast(c.err);
  const n = TD.thInfo().list.find(x => x.id === id); if (!n) return;
  lock = true;
  openSheet(`<p class="kick">Tỷ thí · hạng ${n.rank}</p><h2>${esc(n.name)}</h2><p>Ba vòng sáng đang thu về trên tranh. Chạm đúng nhịp để tụ khí thế: mỗi nhịp trúng thêm 8% công kích trong trận này, hoàn mỹ thêm 12%.</p>`, true);
  pulse('duel', 3, 0.95, 1, res => {
    lock = false; const r = TD.thDuel(id, res);
    if (!r || r.err) { closeSheet(); if (r) toast(r.err); return; }
    if (r.up) Scene.breakFx(false); else if (!r.win) Scene.failFx();
    const dr = r.dr > 0 ? ` Quan hệ ấm lên, hiện là ${r.tier}.` : r.dr < 0 ? ` Quan hệ xấu đi, hiện là ${r.tier}.` : '';
    openSheet(`<p class="kick">Tỷ thí · ${esc(r.name)}</p><h2>${r.win ? (r.up ? 'Thắng, lên hạng ' + r.rank : 'Thắng') : 'Thua'}</h2>
<p>${r.bonus ? `Khí thế thêm ${pct(r.bonus)} công kích.` : 'Không bắt được nhịp nào.'} ${r.win ? (r.lost < 0.005 ? 'Ngươi không mất chút sinh mệnh nào.' : `Ngươi mất ${pct(r.lost)} sinh mệnh.`) : 'Ngươi gục trước, được dìu về dưỡng thương.'}</p>
<p>${r.say}${dr}</p>${r.miles.map(m => `<p class="q4">${m}</p>`).join('')}
<div class="opts"><button class="seal" data-act="thOpen"><b>Về bảng</b></button><button class="line c" data-act="close">Xong</button></div>`);
    save(); refresh();
  });
}
function tmHtml() {
  const t = TD.tmInfo();
  if (!t.on) return `<header><h3>Tông môn</h3><span class="d">chưa khai tông</span></header><p class="d">Hợp Thể rồi, ngươi đủ tư cách khai tông lập phái: có môn nhân cống nạp, có điện đường, có nhiệm vụ cho đệ tử và có danh vọng để gây dựng.</p><button class="seal" data-act="tmFound"><b>Khai tông lập phái</b><small>${fmt(t.cost)} linh thạch</small></button>`;
  const halls = t.halls.map(h => rw(`${h.name} <span class="d num">cấp ${h.lv}</span>`, h.now + (h.top ? '' : `<span class="nx">${h.cap ? 'Cấp kế: ' + h.next : 'Danh vọng chưa đủ để xây cao hơn'}</span>`),
    h.top || !h.cap ? '' : `<button class="sm" data-act="tmHall" data-id="${h.id}" data-cost="${h.cost}" ${S.mats.ore < h.ore ? 'data-off="1"' : ''}>Xây<small>${fmt(h.cost)} · ${h.ore} khoáng</small></button>`)).join('');
  const mis = t.board.map(m => m.taken ? rw(`${m.name} <span class="d">${m.tier}</span>`, 'Đã có người nhận.', '') : rw(`${m.name} <span class="d">${m.tier} · ${m.min} phút</span>`, `${m.rw}<span class="nx">Cần đệ tử cỡ cấp ${m.diff}</span>`, `<button class="sm" data-act="tmPick" data-id="${m.i}">Phái đi</button>`)).join('');
  return `<header><h3>${esc(t.name)}</h3><span class="q4">${t.rank}</span></header>
<p class="d">Danh vọng ${fmt(t.rep)}${t.nextAt ? '/' + fmt(t.nextAt) : ''} · môn nhân ${t.mem}/${t.memCap} · cống nạp ${fmt(t.tribute)} linh thạch mỗi phút</p>
<h4>Nhiệm vụ · ${t.refresh} phút nữa đổi bảng</h4>${mis}<h4>Điện đường</h4>${halls}
${t.log.length ? `<h4>Tin báo về</h4>${t.log.slice(0, 3).map(x => `<p class="d">${esc(x)}</p>`).join('')}` : ''}`;
}
const TM_NAMES = ['Vân Tiêu Tông', 'Thanh Huyền Môn', 'Vạn Kiếm Sơn', 'Đan Hà Cốc', 'Thái Hư Cung', 'Lạc Tinh Các', 'Trường Sinh Điện', 'Vong Xuyên Lâu'];
function tmFoundSheet() {
  const t = TD.tmInfo(), sug = TM_NAMES.slice().sort(() => Math.random() - 0.5).slice(0, 3);
  openSheet(`<p class="kick">Khai tông lập phái</p><h2>Đặt tên cho tông môn</h2><p class="d">Tên này sẽ theo ngươi từ đây. Dựng sơn môn tốn ${fmt(t.cost)} linh thạch.</p>
<div class="field"><label for="tm-name">Tên tông môn</label><input id="tm-name" type="text" maxlength="18" placeholder="${sug[0]}" autocomplete="off"></div>
<div class="chips3">${sug.map(n => `<button class="chip-btn" data-act="tmName" data-id="${n}">${n}</button>`).join('')}</div>
<div class="opts"><button class="seal" data-act="tmFoundGo" ${S.stones < t.cost ? 'disabled' : ''}><b>Gióng chuông khai sơn</b><small>${S.stones < t.cost ? 'chưa đủ linh thạch' : fmt(t.cost) + ' linh thạch'}</small></button><button class="line c" data-act="close">Để sau</button></div>`);
}
function tmPickSheet(i) {
  const t = TD.tmInfo(), m = t.on && t.board[i]; if (!m || m.taken) return closeSheet();
  tmMis = +i;
  openSheet(`<p class="kick">Nhiệm vụ ${m.tier} · ${m.min} phút</p><h2>${m.name}</h2><p class="d">Thành thì được: ${m.rw}. Hỏng thì đệ tử bị thương phải nghỉ. Đang đi thì nghỉ việc đang làm.</p>
<div class="opts">${m.who.length ? m.who.map(w => `<button class="opt" data-act="tmSend" data-id="${w.id}" ${w.busy ? 'disabled' : ''}>${esc(w.name)} · cấp ${w.lv} · <span class="${w.p >= 0.8 ? 'q1' : w.p >= 0.5 ? 'q2' : 'q4'}">thành ${pct(w.p)}</span><small>${w.busy || 'Sẵn sàng lên đường.'}</small></button>`).join('') : '<p class="d">Chưa có đệ tử nào để phái đi. Thu đồ ở thẻ Môn hạ bên dưới.</p>'}</div><button class="line c" data-act="close">Thôi</button>`);
}
function mhHtml() {
  const m = TD.mhInfo(), cur = m.pts.find(p => p.on);
  const rows = m.list.map(d => rw(`${esc(d.name)} <span class="d num">cấp ${d.lv}${d.max ? ', đã tới trần' : ''}</span>`,
    `${d.tr} · sở trường ${d.spn.toLowerCase()}<span class="nx">${d.hurt ? 'Đang dưỡng thương, còn chừng ' + d.hurt + ' phút' : d.mis ? 'Đang làm nhiệm vụ: ' + d.mis.name + ', còn chừng ' + d.mis.min + ' phút' : d.jobn + ': ' + d.out}</span>`, `<button class="sm" data-act="mhOpen" data-id="${d.id}">Giao việc</button>`)).join('');
  return `<header><h3>Môn hạ</h3><span class="d num">đệ tử ${m.list.length}/${m.slots}${m.guard ? ' · hộ pháp ' + pct(m.guard) : ''}</span></header>
<p class="d">${cur.d}</p><div class="chips3">${m.pts.map(p => `<button class="chip-btn" data-act="mhPt" data-id="${p.id}" aria-pressed="${p.on}">${p.name}</button>`).join('')}</div>
${rows || '<p class="d">Chưa có đệ tử. Mở hội thu đồ để chọn người.</p>'}
${m.list.some(d => d.job === 'alch') ? `<p class="d">Đệ tử canh lò luyện:</p><div class="chips3">${['tk', 'hx'].map(k => `<button class="chip-btn" data-act="mhAlch" data-id="${k}" aria-pressed="${m.alch === k}">${TD.PILLS[k].name}</button>`).join('')}</div>` : ''}
<button class="line" data-act="mhRecruit" ${m.cand ? '' : m.wait ? 'disabled' : `data-cost="${m.cost}"`}><span>${m.cand ? 'Xem người cầu đạo' : 'Mở hội thu đồ'}</span><span class="cost">${m.cand ? 'đang chờ ngươi chọn' : m.wait ? 'chừng ' + Math.ceil(m.wait / 60) + ' phút nữa mới có người tới' : fmt(m.cost) + ' linh thạch'}</span></button>`;
}
function mhCandSheet() {
  const m = TD.mhInfo(); if (!m.cand) return closeSheet();
  const full = m.list.length >= m.slots;
  openSheet(`<p class="kick">Hội thu đồ · còn ${m.slots - m.list.length} chỗ</p><h2>Ba người cầu đạo</h2><p class="d">Linh căn càng tốt thì lên cấp càng nhanh. Sở trường là việc người ấy làm giỏi gấp rưỡi.</p>
<div class="opts">${m.cand.map((c, i) => `<button class="opt" data-act="mhTake" data-id="${i}" ${full ? 'disabled' : ''}>${esc(c.name)} · <span class="q${Math.min(4, c.g)}">${c.root}</span><small>Sở trường ${c.sp.toLowerCase()}. ${c.tr}: ${c.trd}</small></button>`).join('')}</div>
${full ? '<p class="d">Môn hạ đã đủ người. Muốn nhận thêm thì cho một đệ tử xuất sư trước.</p>' : ''}<button class="line c" data-act="mhPass">Không nhận ai</button><button class="line c" data-act="close">Để họ chờ đó</button>`);
}
function mhSheet(id) {
  const m = TD.mhInfo(), d = m.list.find(x => x.id === +id); if (!d) { mhId = 0; return closeSheet(); }
  mhId = d.id;
  openSheet(`<p class="kick">${d.root} · ${d.realm}</p><h2>${esc(d.name)}</h2><p class="d">${d.tr}: ${d.trd} Sở trường: ${d.spn.toLowerCase()}.${d.loyal ? ' Một lòng một dạ: sản lượng +' + 10 * d.loyal + '%.' : ''}</p>
<div class="vit"><span>Cấp ${d.lv}</span><div class="bar"><i style="width:${(d.xp * 100).toFixed(0)}%"></i></div><span class="num">${d.max ? 'trần ' + m.cap : pct(d.xp)}</span></div>
${d.hurt ? `<p class="bad">Đang dưỡng thương, còn chừng ${d.hurt} phút.</p><button class="line" data-act="mhHeal" data-id="${d.id}" ${S.pills.hx < 1 ? 'disabled' : ''}><span>Cho một viên Hồi Xuân Đan</span><span class="cost">×${S.pills.hx}</span></button>` : ''}
<div class="opts">${m.jobs.map(j => `<button class="opt${j.id === d.job ? ' cur' : ''}" data-act="mhJob" data-id="${j.id}">${j.name}${j.id === d.sp ? ' · <span class="q4">sở trường</span>' : ''}${j.id === d.job ? ' · đang làm' : ''}<small>${j.d}</small></button>`).join('')}</div>
<button class="line" data-act="mhTeach" data-id="${d.id}" ${d.max ? 'disabled' : ''}><span>Truyền công chỉ điểm</span><span class="cost">${d.max ? 'đã tới trần cấp ' + m.cap : 'hao ' + fmt(m.teach) + ' tu vi của ngươi'}</span></button>
<div class="two"><button class="sm" data-act="mhOut" data-id="${d.id}">${outArm === d.id ? 'Bấm lần nữa để cho xuất sư' : 'Cho xuất sư'}</button><button class="sm" data-act="close">Xong</button></div>`);
}
const DANGER = {'dễ': 'q1', 'vừa sức': 'q2', 'nguy hiểm': 'q4', 'quá sức': 'bad'};
function bcOfferSheet() {
  const bi = TD.bcInfo();
  openSheet(`<p class="kick">Bí cảnh · lệnh bài ${bi.tok}/${bi.max}</p><h2>Hai bí cảnh đang mở</h2><p class="d">Chọn một nơi để vào. Mỗi nơi nhiều một thứ, hiểm một kiểu. Sinh mệnh hiện tại ${pct(S.hpf)}, Hồi Xuân Đan ×${S.pills.hx} (mỗi chuyến uống được ${bi.hxMax} viên).</p>
<div class="opts">${bi.offer.map(o => `<button class="opt" data-act="bcEnter" data-id="${o.id}" ${bi.tok < 1 ? 'disabled' : ''}>${o.name}<small>${o.desc}</small></button>`).join('')}</div><button class="line c" data-act="close">Để sau</button>`);
}
function bcSheet() {
  const v = TD.bcInfo().run; if (!v) { bcOn = false; return closeSheet(); }
  bcOn = true;
  const head = `<p class="kick">${v.name} · tầng ${v.floor}/${v.floors}</p>`;
  const vit = `<div class="vit"><span>Sinh mệnh</span><div class="bar hp"><i style="width:${(Math.max(0, S.hpf) * 100).toFixed(1)}%"></i></div><span class="num">${pct(Math.max(0, S.hpf))}</span></div>`;
  const bag = `<p class="d">Đang mang: ${v.loot.length ? v.loot.map(esc).join(' · ') : 'chưa có gì'}.</p>`;
  const hx = `<button class="line" data-act="pill" data-id="hx" ${S.pills.hx < 1 || v.hx < 1 || S.hpf >= 0.999 ? 'disabled' : ''}><span>Uống Hồi Xuân Đan</span><span class="cost">×${S.pills.hx} · còn ${v.hx} lượt</span></button>`;
  const leave = `<button class="line c" data-act="bcLeave">${v.loot.length ? 'Rời bí cảnh, mang đồ về' : 'Rời bí cảnh'}</button>`, later = '<button class="line c" data-act="bcLater">Tạm lui ra, lát quay lại</button>';
  let body;
  if (v.phase === 'pick') body = `<h2>${v.floor >= v.floors ? 'Tầng cuối' : v.doors.length === 1 ? 'Ải tầng ' + v.floor : 'Chọn một cửa'}</h2><div class="opts">${v.doors.map((d, i) => `<button class="opt" data-act="bcDoor" data-id="${i}">${d.name}${d.danger ? ` · <span class="${DANGER[d.danger]}">${d.danger}</span>` : ''}<small>${d.hint}</small></button>`).join('')}</div>${vit}${bag}${hx}${leave}${later}`;
  else if (v.phase === 'trap') body = `<h2>Cấm chế</h2><p>Cấm chế đang chờ. Ba vòng sáng sẽ thu về trên tranh: chạm vào tranh đúng lúc mỗi vòng chạm vòng vàng.</p>${vit}<button class="seal" data-act="bcTrapGo"><b>Phá cấm chế</b></button>${later}`;
  else body = `<h2>Qua tầng ${v.floor}</h2>${v.last ? `<p>${v.last.lines.map(esc).join(' ')}</p>${v.last.got.length ? `<p class="q4">${v.last.got.map(esc).join(' · ')}</p>` : ''}` : ''}${vit}${bag}<div class="opts"><button class="seal" data-act="bcDown"><b>Xuống tầng ${v.floor + 1}</b></button>${hx}${leave}</div>${later}`;
  openSheet(head + body);
}
function bcEndSheet(end, r) {
  bcOn = false;
  openSheet(`<p class="kick">${end.name} · tầng ${end.floor}</p><h2>${end.dead ? 'Gục trong bí cảnh' : end.clear ? 'Thông bí cảnh' : 'Rời bí cảnh'}</h2>${r ? `<p>${r.lines.map(esc).join(' ')}</p>` : ''}
<p>${end.dead ? 'Ngươi tỉnh lại ngoài cửa bí cảnh. Đồ mang theo rơi mất một nửa.' : end.clear ? 'Kẻ trấn giữ đã bại. Mọi thứ trong bí cảnh là của ngươi.' : 'Ngươi lui ra khi còn làm chủ được tình thế.'}</p>
${end.lines.length ? `<ul class="sum">${end.lines.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="d">Không mang về được gì.</p>'}<button class="seal" data-act="close"><b>Xong</b></button>`);
  save(); draw();
}
function bcTrapRun() {   // cấm chế: ba vòng nhịp trên tranh, bảng thu gọn và để lộ tranh
  const v = TD.bcInfo().run; if (!v || v.phase !== 'trap' || lock) return;
  lock = true;
  openSheet(`<p class="kick">${v.name} · tầng ${v.floor}/${v.floors}</p><h2>Phá cấm chế</h2><p>Ba vòng sáng đang thu về trên tranh. Chạm vào tranh đúng lúc mỗi vòng chạm vòng vàng.</p>`, true);
  pulse('ward', 3, 0.95, 1, res => {
    lock = false; const r = TD.bcTrap(res);
    if (r && r.dead) { Scene.failFx(); return bcEndSheet(r.end, r); }
    if (r && r.hits >= 2) Scene.breakFx(false); else if (r) Scene.failFx();
    bcSheet();
  });
}
function bcPerkSheet() {
  const bi = TD.bcInfo();
  openSheet(`<p class="kick">Cổ ngọc ${bi.jade}</p><h2>Bí thuật</h2><p class="d">Cổ ngọc chỉ có trong bí cảnh. Mỗi bí thuật 5 cấp, hiệu lực vĩnh viễn.</p>${bi.perks.map(p => rw(`${p.name} <span class="d num">${'●'.repeat(p.lv)}${'○'.repeat(5 - p.lv)}</span>`,
    (p.lv ? p.now : p.next) + (p.lv && p.lv < 5 ? `<span class="nx">Cấp kế: ${p.next}</span>` : ''), p.lv >= 5 ? '' : `<button class="sm" data-act="bcPerk" data-id="${p.id}" ${bi.jade >= p.cost ? '' : 'disabled'}>Học<small>${p.cost} cổ ngọc</small></button>`)).join('')}<button class="line c" data-act="close">Đóng</button>`);
}
function pulse(mode, n, gap, dur, cb) {
  let done = false, vis = 0; const max = dur + 0.25 + (Array.isArray(gap) ? gap[gap.length - 1] : (n - 1) * gap) + 5;
  const end = res => { if (done) return; done = true; clearInterval(iv); cb(res); };
  const iv = setInterval(() => { if (!document.hidden && (vis += 0.5) > max) { Scene.cancelPulse(); end(Array(n).fill(0)); } }, 500);
  Scene.pulse(mode, n, gap, dur, end);
}
function pathHtml() {
  const cur = S.path, cost = cur ? TD.pathInfo().swap : 0;
  return `<p class="kick">${cur ? 'Đổi đạo lộ' : 'Chọn đạo lộ'}</p><h2>Đường nào là của ngươi?</h2><p class="d">${cur ? `Đổi đạo tốn ${fmt(cost)} linh thạch, tâm pháp phải học lại từ đầu.` : 'Mỗi đạo một cách tu, một cây tâm pháp, một hình tướng. Về sau đổi được nhưng tốn linh thạch.'}</p><div class="opts">`
    + Object.keys(TD.PATHS).map(k => { const P = TD.PATHS[k]; return `<button class="opt" data-act="path" data-id="${k}" ${k === cur || (cur && S.stones < cost) ? 'disabled' : ''}>${P.name}: ${P.motto.toLowerCase()}<small>${P.innate} ${P.fit}</small></button>`; }).join('')
    + `</div><button class="line c" data-act="close">${cur ? 'Thôi, giữ đạo cũ' : 'Để ta nghĩ thêm'}</button>`;
}
function pathCard() {
  if (S.stage < 9) return '<article class="card"><header><h3>Đạo lộ</h3><span class="d">mở ở Trúc Cơ</span></header><p class="d">Tới Trúc Cơ ngươi sẽ chọn một trong bốn đạo: Kiếm, Đan, Thể, Trận. Mỗi đạo một cách tu.</p></article>';
  const p = TD.pathInfo();
  if (!p) return '<article class="card"><header><h3>Đạo lộ</h3><span class="q4">chưa chọn</span></header><p class="d">Đạo cơ đã thành. Chọn con đường để mở cây tâm pháp.</p><button class="seal" data-act="pathPick"><b>Chọn đạo lộ</b></button></article>';
  const tiers = [1, 2, 3].map(t => {
    const need = ['', 'Trúc Cơ', 'Kim Đan', 'Nguyên Anh'][t];
    return `<h4>Tầng ${t} · mở ở ${need}</h4>` + p.skills.filter(x => x.t === t).map(x => rw(`${x.name} <span class="d num">${'●'.repeat(x.rank)}${'○'.repeat(3 - x.rank)}</span>`,
      (x.rank ? x.now : x.next) + (x.rank && x.rank < 3 ? `<span class="nx">Bậc kế: ${x.next}</span>` : ''), x.rank >= 3 ? '' : `<button class="sm" data-act="learn" data-id="${x.id}" ${x.can ? '' : 'disabled'}>Học</button>`)).join('');
  }).join('');
  return `<article class="card"><header><h3>Đạo lộ</h3><span class="q4">${p.name}</span></header><p class="d">${p.motto}. ${p.innate}${p.more ? ' ' + p.more : ''}</p><p>Đạo điểm còn <b class="num">${p.free}</b> trên ${p.total}${p.free ? ` <span class="d">· mỗi điểm chưa dùng +2% tốc độ tu luyện</span>` : ''}</p>${tiers}
<div class="two"><button class="sm" data-act="respec" data-cost="${p.respec}" ${p.spent ? '' : 'data-off="1"'}>Tẩy tâm pháp<small>${fmt(p.respec)}</small></button><button class="sm" data-act="pathPick">Đổi đạo lộ<small>${fmt(p.swap)}</small></button></div></article>`;
}
function maybeEvent() {
  if (!S.evPending || sheetOn || kiepOn || coach.on || busy) return;
  const ev = TD.nextEvent(); evTitle = ev.title;
  openSheet(`<p class="kick">Kỳ ngộ</p><h2>${ev.title}</h2><p>${ev.text}</p><div class="opts">${ev.opts.map((o, i) => `<button class="opt" data-act="ev" data-id="${i}" ${o.off ? 'disabled' : ''}>${esc(o.label)}${o.hint ? `<small>${esc(o.hint)}</small>` : ''}</button>`).join('')}</div>`);
}

/* ----- Lôi Đài: đấu với bóng của người chơi thật. Không máy chủ: bóng đi bằng mã, chép gửi qua tin nhắn hoặc mở bằng đường link ----- */
const LD_BASE = /\.github\.io$/.test(location.hostname) ? location.origin + location.pathname : 'https://techeese.github.io/dang-tien-lo/';   // chạy ở đâu thì lời mời cũng trỏ về trang chơi công khai
const KEY_IN = 'dang-tien-lo.inbox.v1';
const canShare = () => typeof navigator.share === 'function';   // điện thoại thường có bảng chia sẻ sẵn: gửi thẳng sang ứng dụng nhắn tin
let inboxCode = '', ldRep = '';
const ldKind = x => x.src === 'sample' ? 'bóng mẫu' : x.src === 'past' ? 'tiền kiếp của ngươi' : x.mine ? 'bóng của chính ngươi' : 'người thật';
const ago = t => { const d = Math.max(0, Date.now() / 1000 - t); return d < 3600 ? 'chưa đầy một giờ trước' : d < 86400 ? Math.floor(d / 3600) + ' giờ trước' : Math.floor(d / 86400) + ' ngày trước'; };
function copyText(txt, okMsg, ioSel) {   // chép vào bộ nhớ tạm; trình duyệt chặn thì hiện ô chữ để chép tay
  const io = $(ioSel), fb = () => { if (io) { io.hidden = false; io.value = txt; io.select(); io.scrollIntoView({block: 'nearest'}); } toast('Đã hiện trong ô bên dưới, hãy sao chép thủ công.'); };
  try { navigator.clipboard.writeText(txt).then(() => toast(okMsg), fb); } catch (e) { fb(); }
}
function ldText(id) {   // lời mời (hoặc chiến báo) kèm đường link mang bóng của ngươi lúc này
  const c = TD.ldCode(); if (c.err) { toast(c.err); return null; }
  save();   // dấu nhận dạng vừa sinh phải nằm trong bản lưu
  const link = LD_BASE + '#b=' + c.code;
  return id === 'rep' ? [`${ldRep} Bóng của ta đây, mời đấu lại: ${link}`, 'Đã chép chiến báo. Dán vào tin nhắn gửi bạn.']
    : [`${c.name} (${c.realm}) mời ngươi lên Lôi Đài trong Đăng Tiên Lộ. Mở link để nhận bóng của ta rồi đấu thử: ${link}`, 'Đã chép lời mời. Dán vào tin nhắn gửi bạn.'];
}
function grabHash() {   // đường link mời có đuôi #b=<mã bóng> (nhận cả ?b=). Chưa có nhân vật thì giữ lại, tạo xong mới nhận
  const m = (location.hash || '').match(/[#&]b=(DTL1\.[^&]+)/) || (location.search || '').match(/[?&]b=(DTL1\.[^&#]+)/);   // chỉ nhận đuôi mang đúng mã bóng
  if (m) {
    try { inboxCode = decodeURIComponent(m[1]); } catch (e) { inboxCode = m[1]; }
    inboxCode = inboxCode.slice(0, 2000);
    try { localStorage.setItem(KEY_IN, inboxCode); } catch (e) { /* không lưu được thì giữ trong phiên này */ }
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* không đổi được địa chỉ thì thôi */ }
  } else if (!inboxCode) { try { inboxCode = localStorage.getItem(KEY_IN) || ''; } catch (e) { inboxCode = ''; } }
}
function inboxNote() {   // dòng báo ở màn tạo nhân vật: ai đang mời
  const el = $('#cr-inv'); if (!el) return;
  const p = inboxCode ? TD.ldParse(inboxCode) : null; el.hidden = !(p && p.ok);
  if (p && p.ok) el.textContent = `${p.g.n} (${TD.stageName(p.g.s).full}) mời ngươi lên Lôi Đài. Tạo nhân vật xong, bóng của người ấy sẽ chờ sẵn; Lôi Đài mở ở Luyện Khí tầng 7, chừng năm phút chơi. Nếu ngươi đã có nhân vật ở một trình duyệt khác thì mở game ở đó, rồi dán cả tin nhắn mời vào ô Dán mã bóng.`;
}
function takeInbox() {   // có nhân vật rồi mới nhận được bóng trong link
  if (!inboxCode || !S || !S.created) return;
  const r = TD.ldAdd(inboxCode); inboxCode = ''; try { localStorage.removeItem(KEY_IN); } catch (e) { /* bỏ qua */ }
  if (r.err) return toast(r.err);
  save();
  if (r.same) return toast(`Bóng của ${r.name} đã có trên Lôi Đài.`);
  if (r.stale) return toast(`Bóng của ${r.name} trong link cũ hơn bản ngươi đang có.`);
  if (!TD.ldInfo().open) return toast(`Đã nhận bóng của ${r.name}. Lên Luyện Khí tầng 7 thì Lôi Đài mở ở mục Nhân vật.`);
  toast(r.upd ? `Đã cập nhật bóng của ${r.name}.` : `Đã nhận bóng của ${r.name}.`);
  if (kiepOn || coach.on || busy || lock || bcOn || S.kiep || S.bc.run) return;   // đang dở việc thì chỉ báo, không chen bảng
  const h = ldGhostHtml(r.id); if (h) queueSheet(h);
}
function ldHtml() {
  const h = TD.ldInfo(); if (!h.open) return '';
  const pri = x => x.src === 'code' && !x.mine ? 0 : x.src === 'past' ? 1 : x.mine ? 2 : 3;   // thẻ ngoài ưu tiên người thật
  const rows = h.list.filter(x => !x.me).sort((a, b) => pri(a) - pri(b) || a.rank - b.rank).slice(0, 3).map(x => rw(`#${x.rank} ${esc(x.name)} <span class="d">${x.realm}</span>`, `${ldKind(x)} · đồng cảnh: ${x.oddsSame}${x.w + x.l ? ` · thắng ${x.w}, thua ${x.l}` : ''}`, `<button class="sm" data-act="ldG" data-id="${esc(x.id)}">Xem</button>`)).join('');
  return `<header><h3>Lôi Đài</h3><span class="d num">${h.n ? `hạng ${h.rank}/${h.total}` : 'chưa có ai'}</span></header>
<p class="d">Đấu với bóng của người chơi thật. Game không có máy chủ: mỗi người chép lời mời của mình gửi cho bạn bè.</p>${rows}
<button class="line" data-act="ldOpen"><span>Lên đài</span><span class="cost">${h.w} thắng · ${h.l} thua · thưởng ${h.ch}/${h.chMax}</span></button>`;
}
function ldSheet() {
  const h = TD.ldInfo(); if (!h.open) return closeSheet();
  resetArm = false;
  const rows = h.list.map(x => x.me
    ? `<div class="opt cur">#${x.rank} ${esc(x.name)} · ${x.realm}<small>là ngươi · chiến lực ${fmt(x.pow)}</small></div>`
    : `<button class="opt" data-act="ldG" data-id="${esc(x.id)}">#${x.rank} ${esc(x.name)} · ${x.realm}<small>${ldKind(x)} · chiến lực ${fmt(x.pow)} · đồng cảnh: ${x.oddsSame}${x.w + x.l ? ` · thắng ${x.w}, thua ${x.l}` : ''}</small></button>`).join('');
  openSheet(`<p class="kick">Lôi Đài · người thật</p><h2>Lôi Đài</h2>
<p class="d">Bóng của một người là chính họ vào lúc chép mã, về sau không tự mạnh lên. Đấu đồng cảnh thì bóng bị ép về cảnh giới của ngươi: so tài, không so tuổi tu. Đấu đúng sức thì gặp bóng ở cảnh giới thật của nó.</p>
${rw(`Còn ${h.ch}/${h.chMax} lượt thưởng`, (h.ch < h.chMax ? `Lượt kế hồi sau ${h.chWait} phút.` : 'Mười phút hồi một lượt.') + ' Hết lượt vẫn đấu được, chỉ không có thưởng.')}
<div class="opts">${rows}</div>
${h.n ? '' : '<p class="d">Chưa có bóng nào. Gửi lời mời cho bạn, dán mã của họ vào, hoặc thử với bóng mẫu.</p>'}
${rw('Lời nhắn kèm bóng của ngươi', h.msg ? '«' + esc(h.msg) + '»' : 'Chưa có. Ai nhận bóng của ngươi sẽ đọc được.', '<button class="sm" data-act="ldMsg">Sửa</button>')}
<textarea id="ld-io" rows="4" readonly hidden aria-label="Chữ để sao chép"></textarea>
<div class="opts"><button class="seal" data-act="ldCopy" data-id="link"><b>Chép lời mời</b><small>Một tin nhắn kèm đường link: bạn bè mở ra là nhận được bóng của ngươi</small></button>
${canShare() ? '<button class="line" data-act="ldShare" data-id="link"><span>Gửi lời mời qua ứng dụng khác</span></button>' : ''}
<button class="line" data-act="ldPaste"><span>Dán mã bóng của bạn</span><span class="cost">đang có ${h.real} người thật</span></button>
${h.list.some(x => x.src === 'sample') ? '' : '<button class="line" data-act="ldSample"><span>Thử với bóng mẫu</span><span class="cost">không phải người thật</span></button>'}
<button class="line c" data-act="close">Đóng</button></div>`);
}
function ldGhostHtml(id) {
  const h = TD.ldInfo(), x = h.open && h.list.find(y => y.id === id && !y.me); if (!x) return '';
  const me = h.list.find(y => y.me);
  const bits = [x.realm, x.path, x.src !== 'sample' ? `đời thứ ${x.life}` : '', x.title ? 'danh hiệu «' + esc(x.title) + '»' : '', x.sect ? 'tông chủ ' + esc(x.sect) : '', x.pet ? 'nuôi ' + x.pet.form.toLowerCase() + ' tên ' + esc(x.pet.name) : '', x.rk ? `hạng ${x.rk} Thiên Kiêu Bảng bên giới ấy` : '', x.end ? 'kết cục «' + x.end + '»' : x.ends ? `đã thấy ${x.ends}/6 kết cục` : ''].filter(Boolean).join(' · ');
  const why = x.cd ? `vừa đấu xong, chờ ${x.cd} phút` : h.hpLow ? 'sinh mệnh dưới 50%, dưỡng thương đã' : '';
  const lead = x.lead > 0 ? `hơn ngươi ${x.lead} tiểu cảnh giới` : x.lead < 0 ? `kém ngươi ${-x.lead} tiểu cảnh giới` : 'ngang tiểu cảnh giới với ngươi';
  return `<p class="kick">Lôi Đài · hạng ${x.rank} · ${ldKind(x)}</p><h2>${esc(x.name)}</h2>
<p>${bits}.</p>${x.msg ? `<p>«${esc(x.msg)}»</p>` : ''}
<p class="d">Bóng chép ${ago(x.t)}, ${lead}. Chiến lực ${fmt(x.pow)}, của ngươi ${fmt(me.pow)}.${x.w + x.l ? ` Đã đấu ${x.w + x.l} trận, ngươi thắng ${x.w}.` : ''}</p>
<div class="opts"><button class="seal" data-act="ldDuel" data-id="${esc(x.id)}" data-m="1" ${why ? 'disabled' : ''}><b>Đấu đồng cảnh</b><small>${why || `ép bóng về ${TD.stageName(S.stage).full} như ngươi · ${x.oddsSame}`}</small></button>
<button class="opt" data-act="ldDuel" data-id="${esc(x.id)}" data-m="0" ${why ? 'disabled' : ''}>Đấu đúng sức<small>${why || `gặp bóng ở ${x.realm}, cảnh giới thật của nó · ${x.oddsRaw}`}</small></button></div>
<div class="two"><button class="sm" data-act="ldDel" data-id="${esc(x.id)}">Xóa bóng</button><button class="sm" data-act="ldOpen">Về Lôi Đài</button><button class="sm" data-act="close">Xong</button></div>`;
}
function ldGhostSheet(id) { const h = ldGhostHtml(id); if (!h) return ldSheet(); resetArm = false; openSheet(h); }
function ldDuelRun(id, same) {   // ba vòng nhịp tụ khí thế rồi mới giao thủ, như tỷ thí trên Thiên Kiêu Bảng
  if (lock || busy) return;
  const c = TD.ldDuelCheck(id); if (c.err) return toast(c.err);
  const x = TD.ldInfo().list.find(y => y.id === id); if (!x) return;
  lock = true;
  openSheet(`<p class="kick">Lôi Đài · ${same ? 'đấu đồng cảnh' : 'đấu đúng sức'}</p><h2>${esc(x.name)}</h2><p>Ba vòng sáng đang thu về trên tranh. Chạm đúng nhịp để tụ khí thế: mỗi nhịp trúng thêm 8% công kích trong trận này, hoàn mỹ thêm 12%. Bóng cũng mang theo tay nghề bắt nhịp của chủ nó.</p>`, true);
  pulse('duel', 3, 0.95, 1, res => {
    lock = false; const r = TD.ldDuel(id, same, res);
    if (!r || r.err) { closeSheet(); if (r) toast(r.err); return; }
    if (r.win) Scene.breakFx(false); else Scene.failFx();
    ldRep = r.src === 'code' && !x.mine ? r.rep : '';
    const prize = r.paid ? `Tu vi +${fmt(r.tu)}${r.ins ? ', minh ngộ +2%' : ''}. Còn ${r.ch} lượt thưởng.` : r.weak ? 'Bóng này yếu hơn ngươi quá xa, thắng không có thưởng.' : r.noCh ? 'Hết lượt thưởng, trận này chỉ để so tài.' : 'Thua thì không mất gì ngoài chút sinh mệnh.' + (ldRep ? ' Chủ của bóng không biết mình vừa thắng, trừ khi ngươi gửi chiến báo.' : '');
    openSheet(`<p class="kick">Lôi Đài · ${r.same ? 'đấu đồng cảnh' : 'đấu đúng sức'} · ${esc(r.name)}</p><h2>${r.win ? 'Thắng' : 'Thua'}</h2>
<p>${r.bonus ? `Khí thế thêm ${pct(r.bonus)} công kích.` : 'Không bắt được nhịp nào.'} ${r.win ? (r.lost < 0.005 ? 'Ngươi không mất chút sinh mệnh nào.' : `Ngươi mất ${pct(r.lost)} sinh mệnh.`) : 'Ngươi gục trước.'}</p>
<p class="${r.paid ? 'q4' : 'd'}">${prize}</p><p class="d">Với bóng này: thắng ${r.w}, thua ${r.l}.</p>
<textarea id="ld-io" rows="4" readonly hidden aria-label="Chữ để sao chép"></textarea>
<div class="opts">${ldRep ? '<button class="line" data-act="ldCopy" data-id="rep"><span>Chép chiến báo</span><span class="cost">kèm lời mời đấu lại</span></button>' + (canShare() ? '<button class="line" data-act="ldShare" data-id="rep"><span>Gửi chiến báo qua ứng dụng khác</span></button>' : '') : ''}<button class="seal" data-act="ldOpen"><b>Về Lôi Đài</b></button><button class="line c" data-act="close">Xong</button></div>`);
    save(); refresh();
  });
}

/* ----- Thành tựu và danh hiệu ----- */
const ACH_K = ['', 'nhỏ', 'vừa', 'lớn'];
function achHtml() {
  const h = TD.achInfo(), near = h.list.filter(x => !x.done && !x.hid).sort((a, b) => b.cur / b.need - a.cur / a.need).slice(0, 2);
  return `<header><h3>Thành tựu</h3><span class="d num">${h.n}/${h.total}</span></header>
${h.title ? rw('Danh hiệu đang mang', '«' + esc(h.title) + '»') : ''}${near.map(x => rw(esc(x.t), esc(x.d), `<span class="num d">${fmt(x.cur)}/${fmt(x.need)}</span>`)).join('')}
<button class="line" data-act="achOpen"><span>Mở sổ thành tựu</span><span class="cost">${h.titles.length} danh hiệu</span></button>`;
}
function achSheet() {
  const h = TD.achInfo(); resetArm = false; let first = true;
  const sec = Object.keys(h.cats).map(c => { const L = h.list.filter(x => x.c === c); if (!L.length) return ''; const open = first ? ' open' : ''; first = false;
    return `<details${open}><summary><span>${h.cats[c]} · ${L.filter(x => x.done).length}/${L.length}</span></summary>` + L.map(x => x.hid ? rw('???', 'Chưa lộ. Cứ tu rồi sẽ gặp.') : rw((x.done ? '✓ ' : '') + esc(x.t) + (x.title ? ` <span class="d">· danh hiệu «${esc(x.title)}»</span>` : ''), esc(x.d) + (x.done ? ` Đạt ở đời thứ ${x.life}.` : ` Mốc ${ACH_K[x.k]}: minh ngộ +${x.ins}%.`), x.done ? '' : `<span class="num d">${fmt(x.cur)}/${fmt(x.need)}</span>`)).join('') + '</details>'; }).join('');
  const tl = h.titles.length ? `<p class="kick">Danh hiệu</p><p class="d">Chọn một danh hiệu để mang. Nó đi theo bóng của ngươi lên Lôi Đài của người khác.</p><div class="two">${h.titles.map(x => `<button class="sm${h.tid === x.id ? ' hot' : ''}" data-act="achTitle" data-id="${x.id}">${esc(x.title)}</button>`).join('')}<button class="sm${h.tid ? '' : ' hot'}" data-act="achTitle" data-id="">Không mang</button></div>` : '';
  openSheet(`<p class="kick">Ghi lại qua mọi đời</p><h2>Thành tựu ${h.n}/${h.total}</h2><p class="d">Mỗi mốc chỉ thưởng chút minh ngộ cho lần đột phá kế tiếp. Luân hồi không xóa sổ này.</p>${tl}<div class="hb">${sec}</div><button class="line c" data-act="close">Đóng</button>`);
}

/* ----- Cốt truyện, Truyện ký, kết cục, luân hồi ----- */
const parasHtml = a => a.map(p => `<p>${esc(p)}</p>`).join('');
function storySheet() {
  const h = TD.storyOpen(); if (!h) return false;
  openSheet(`<p class="kick">${esc(h.kick)}</p><h2>${esc(h.title)}</h2>${parasHtml(h.paras)}<div class="opts">${h.opts.map((o, i) => `<button class="opt" data-act="st" data-id="${i}" ${o.off ? 'disabled' : ''}>${esc(o.label)}${o.hint ? `<small>${esc(o.hint)}</small>` : ''}</button>`).join('')}</div><button class="line c" data-act="stLater">Đọc sau</button>`, false, 'story');
  return true;
}
function maybeStory() {   // hồi truyện tới lượt thì tự mở, miễn là không đang dở việc khác
  if (sheetOn || kiepOn || coach.on || busy || lock || bcOn || performance.now() - sheetOff < 1600) return false;   // chờ một nhịp sau bảng trước
  return TD.storyInfo().due && storySheet();
}
/* ----- Đạo quả (bản 0.11): mỗi quả một hình ấn, một lời dẫn và từng dòng tác dụng ----- */
const FR_ART = {   // nét vẽ trong khung 48×48; lớp f là mảng tô nhạt, lớp d là chấm đặc
  den: '<path class="f" d="M24 7c5 7 8.5 11.5 8.5 17a8.5 8.5 0 0 1-17 0C15.500 18.500 19 14 24 7z"/><path d="M24 17.500c2 3 3 4.800 3 7a3 3 0 0 1-6 0c0-2.200 1-4 3-7z"/><path d="M11 36h26M15 36c0 5 18 5 18 0M24 40v3.500M19 43.500h10"/>',
  ve: '<circle class="f" cx="18.500" cy="21" r="9.500"/><circle class="f" cx="29.500" cy="21" r="9.500"/><path d="M24 30.500c-1.500 5-5.500 5.500-8.500 10.500M24 30.500c1.500 5 5.500 5.500 8.500 10.500"/><circle class="d" cx="24" cy="30.500" r="1.800"/>',
  doat: '<path class="f" d="M24.500 5c1.500 6.500 9 9.500 9 19.500 0 6.500-4.300 11.500-9.500 11.500s-9.500-5-9.500-11.500c0-4 1.800-6.200 3-9 1 3 2.800 4.200 4 3.200-1-5 .5-9.700 3-13.700z"/><path d="M24 22c3 3 4.200 5.200 4.200 8a4.200 4.200 0 0 1-8.400 0c0-2.800 1.200-5 4.200-8z"/><path d="M14 42h20"/><circle class="d" cx="11" cy="13" r="1.300"/><circle class="d" cx="37.500" cy="12" r="1.100"/><circle class="d" cx="39" cy="29" r="1.300"/>',
  dong: '<circle class="d" cx="8.500" cy="24" r="3.200"/><circle class="d" cx="39.500" cy="24" r="3.200"/><path d="M15 18.500q4.500 5.500 0 11M32.500 18.500q-4.500 5.500 0 11"/><path class="f" d="M19.500 12.500q11 11.500 0 23 M28.500 12.500q-11 11.500 0 23"/>',
  tat: '<circle cx="24" cy="24" r="18" stroke-dasharray="23 5.270"/><path class="f" d="M27.500 9 16.500 26h7L19.500 39l12.500-18h-7.500z"/>',
  van: '<path d="M5 42h10v-8h10v-8h10v-8h9"/><circle class="d" cx="10" cy="36.500" r="2.200"/><circle class="d" cx="20" cy="28.500" r="2.200"/><circle class="d" cx="30" cy="20.500" r="2.200"/><circle class="d" cx="40" cy="12.500" r="2.200"/><path d="M10 31v-2M20 23v-2M30 15v-2M40 7V5.500"/>'};
const frIc = (id, sz) => `<svg class="fr-ic" viewBox="0 0 48 48" width="${sz || 40}" height="${sz || 40}" aria-hidden="true">${FR_ART[id] || ''}</svg>`;
const frLv = lv => `<span class="fr-lv" aria-label="bậc ${lv} trên 3">${[1, 2, 3].map(i => `<i${i <= lv ? ' class="on"' : ''}></i>`).join('')}</span>`;
function frCard(c, o) {   // một đạo quả vẽ thành thẻ. o.kick: dòng nhỏ phía trên tên; o.mini: bỏ lời dẫn; o.now: dòng «đang có gì»
  o = o || {};
  return `<section class="fr ${c.id}${o.glow ? ' glow' : ''}"><div class="fr-h"><span class="fr-seal">${frIc(c.id)}</span><div><p class="kick">${esc(o.kick || 'Đạo quả · ' + c.end)}</p><h3>${esc(c.name)} ${frLv(c.lv)}</h3></div></div>
${o.mini ? '' : `<p class="fr-lore">${esc(c.lore)}</p>`}<ul class="sum">${c.lines.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${o.now && c.now ? `<p class="fr-now">${esc(c.now)}</p>` : ''}</section>`;
}
function frBoxHtml() {   // thẻ ở mục Nhân vật: đời này đang mang những quả nào
  const fr = TD.fruitInfo(); if (!fr.length) return '';
  return `<article class="card" id="fr-box"><header><h3>Đạo quả</h3><span class="d">của các tiền kiếp</span></header>${fr.map(f => rw(`<span class="fr-n ${f.id}">${frIc(f.id, 20)}<span>${esc(f.name)}</span>${frLv(f.lv)}</span>`, esc(f.now || f.lines[0]))).join('')}
<button class="line" data-act="frOpen"><span>Xem từng đạo quả</span><span class="cost">${fr.length} quả</span></button></article>`;
}
function frSheet(wake) {   // wake: màn thức tỉnh lúc mở đầu một đời; không thì là bảng xem lại
  const fr = TD.fruitInfo(), mi = TD.metaInfo(); if (!fr.length) return false;
  const html = `<p class="kick">${wake ? 'Đời thứ ' + mi.lifeW : 'Đạo quả của các tiền kiếp'}</p><h2>${wake === 'new' ? 'Đạo quả đã đổi khác' : wake ? 'Đạo quả thức tỉnh' : 'Đạo quả'}</h2>
<p>${wake === 'new' ? 'Từ bản 0.11, mỗi đạo quả đổi hẳn một phần cách chơi chứ không chỉ cộng vài phần trăm. Đây là những quả ngươi đang mang.' : wake ? 'Ngươi không nhớ gì về đời trước. Nhưng có những thứ không cần nhớ mới còn.' : 'Mỗi kết cục để lại một quả. Gặp lại kết cục cũ thì quả ấy chín thêm một bậc, tối đa bậc 3.'}</p>
${fr.map(f => frCard(f, {now: true, glow: !!wake})).join('')}
<p class="d">Di sản ${mi.lives} đời: ${esc(mi.legacy)}.${wake ? ' Xem lại các đạo quả bất cứ lúc nào ở mục Nhân vật.' : ''}</p>
<button class="seal" data-act="close"><b>${wake ? 'Bước tiếp' : 'Đóng'}</b></button>`;
  if (wake) queueSheet(html, false); else openSheet(html);
  return true;
}
function endSheet(e) {
  const mi = TD.metaInfo();
  openSheet(`<p class="kick">Kết cục ${e.seen}/${e.total}${e.first ? ' · lần đầu thấy' : ''}</p><h2>${esc(e.title)}</h2>${parasHtml(e.paras)}
${e.epi.length ? `<h4>Về sau</h4><ul class="sum">${e.epi.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<h4>${!e.card.was ? 'Đời này kết được một đạo quả' : e.grew ? `Đạo quả chín thêm: bậc ${e.card.was} lên bậc ${e.card.lv}` : 'Đạo quả này đã chín tới bậc cao nhất'}</h4>
${frCard(e.card, {glow: true, kick: 'Đạo quả của kết cục này'})}
<p class="d">${e.card.was ? 'Gặp lại một kết cục cũ thì quả của nó chín thêm một bậc, tối đa bậc 3.' : 'Có tác dụng ở mọi đời sau, kể từ đời kế tiếp.'}</p>
<h4>Cùng theo ngươi sang đời thứ ${mi.nextW}</h4><ul class="sum"><li>Di sản ${mi.life} đời: ${esc(mi.nextLegacy)}.</li>${mi.nextFruits.filter(f => f.id !== e.id).length ? `<li>Các đạo quả đã có: ${mi.nextFruits.filter(f => f.id !== e.id).map(f => esc(f.name) + (f.lv > 1 ? ' bậc ' + f.lv : '')).join(', ')}.</li>` : ''}${S.lt.b ? `<li>${esc(S.lt.b.name)} sẽ tự tìm lại ngươi, giữ tên và tư chất.</li>` : S.meta.lt ? `<li>${esc(S.meta.lt.name)}, linh thú của một đời trước, vẫn chờ ngươi.</li>` : ''}<li>Kết cục đã thấy ${mi.seen}/${mi.total}${mi.seen < mi.total ? ': mỗi kết cục chưa thấy là một đạo quả chưa hái' : ''}.</li></ul>
<div class="opts"><button class="seal" data-act="reAsk"><b>Luân hồi</b><small>Sang đời thứ ${mi.nextW}, mang theo đạo quả</small></button><button class="line" data-act="ckOpen"><span>Xem Truyện ký</span><span class="cost">chép ra được</span></button><button class="line c" data-act="close">Ở lại tu tiếp</button></div>`, false, 'end');
}
function ckSheet() {
  const c = TD.chronicle(), si = TD.storyInfo(), mi = TD.metaInfo(); S.flags.ck = 1;
  const where = si.id ? 'Hồi kế đang chờ ngươi.' : si.end ? 'Đời này đã tới hồi kết.' : si.next;
  openSheet(`<p class="kick">${esc(c.head)}</p><h2>Truyện ký</h2>
${rw(`Cốt truyện: ${si.seen}/${si.total} hồi`, `${where} Tình ${si.ax.t} · Đạo ${si.ax.d} · Chấp ${si.ax.c} · manh mối ${si.clues.length}/3${si.clues.length ? ' (' + esc(si.clues.join(', ')) + ')' : ''}.`, si.id ? '<button class="sm" data-act="stRead">Đọc hồi kế</button>' : '')}
${c.books.map(b => `<h4>${esc(b.title)}</h4><p class="ck">${esc(b.lines.join(' '))}</p>`).join('')}
${si.end ? rw('Kết cục: ' + esc(c.end), 'Đọc lại đoạn kết của đời này.', '<button class="sm" data-act="endView">Xem lại</button>') : ''}
<h4>Kết cục đã thấy: ${mi.seen}/${mi.total}</h4>${mi.seen ? `<ul class="sum">${mi.ends.map(e => `<li>${e.seen ? `<b>${esc(e.title)}</b>. Đạo quả ${esc(e.fruit)}${(e.lv || e.nextLv) > 1 ? ' bậc ' + (e.lv || e.nextLv) : ''}: ${esc(e.fd)}${e.on ? ' <span class="q4">Đang có tác dụng.</span>' : ' <span class="d">Có tác dụng từ đời sau.</span>'}` : `<span class="d">${esc(e.title)}. ${esc(e.hint)}</span>`}</li>`).join('')}</ul>` : '<p class="d">Sáu kết cục đang chờ ở tận cùng con đường. Đi tới nơi rồi sẽ rõ.</p>'}
${c.past.length ? `<h4>Tiền kiếp</h4><ul class="sum">${c.past.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<textarea id="ck-io" rows="5" readonly hidden aria-label="Truyện ký dạng chữ"></textarea>
<div class="two"><button class="sm" data-act="ckCopy">Chép truyện ký</button>${mi.canRe ? '<button class="sm" data-act="reAsk">Luân hồi</button>' : ''}<button class="sm" data-act="close">Đóng</button></div>`);
}
const CR_LEAD = 'Năm ngươi mười sáu tuổi, một đêm mưa, có người áo xám xách đèn đồng ghé trú dưới hiên. Người ấy đặt lên bàn một khối trắc linh thạch: «Đặt tay lên. Có linh căn hay không, đêm nay sẽ rõ.»';
const CR_LEAD_C = 'Người áo xám đặt ngọn đèn xuống bàn, lấy trong tay áo ra một khối trắc linh thạch: «Đặt tay lên. Có linh căn hay không, đêm nay sẽ rõ.»';   // vừa xem xong hai trang đầu của truyện thì khỏi kể lại
const CR_LEAD2 = 'Lại một đêm mưa năm ngươi mười sáu tuổi. Lại một người áo xám xách đèn ghé trú dưới hiên, đặt lên bàn một khối trắc linh thạch: «Đặt tay lên.» Ngươi không nhớ gì cả. Chỉ có bàn tay là tự biết đường tìm tới khối đá.';

/* ----- Lưu tiến độ ----- */
function save() { if (!S || !S.created) return; try { localStorage.setItem(KEY, JSON.stringify(TD.dump())); } catch (e) { /* trình duyệt chặn lưu thì vẫn chơi tiếp */ } cloudPush(false); }
const enc = s => btoa(unescape(encodeURIComponent(s))), dec = s => decodeURIComponent(escape(atob(s)));
async function cloudPush(force) {
  if (!cloud.ref || !S || !S.created || cloud.busy) return;
  const now = Date.now(); if (now - cloud.at < (force ? 15000 : 120000)) return;
  cloud.busy = true; cloud.at = now;
  try { const s = TD.dump(); await cloud.ref.set({v: 1, savedAt: s.savedAt, stage: s.stage, json: JSON.stringify(s)}); }
  catch (e) { if (e && ['invalid_argument', 'revoked', 'not_granted', 'quota_exceeded', 'capability_disabled', 'capability_removed'].includes(e.code)) { cloud.ref = null; cloud.on = false; } }
  cloud.busy = false;
}
async function cloudInit() {
  try {
    const cl = window.claude; if (!cl || typeof cl.use !== 'function') return;
    const [db, user] = await Promise.all([cl.use('db'), cl.use('user')]); if (!db || !user) return;
    const uid = await user.id(); if (!uid) return;
    cloud.ref = db.doc('data/users/' + uid + '/save');
    const snap = await Promise.race([cloud.ref.get(), new Promise((res, rej) => setTimeout(() => rej(new Error('timeout')), 10000))]);
    cloud.on = true;
    if (!snap || !snap.exists) return;
    let remote = null; try { remote = JSON.parse(snap.data().json); } catch (e) { return; }
    if (!remote || !remote.created) return;
    if (!S.created) { adopt(remote); return; }
    if ((remote.savedAt || 0) > bootAt + 60000) {
      cloud.remote = remote;
      queueSheet(`<h2>Có bản lưu mới hơn</h2><p>Tài khoản của ngươi có một bản lưu mới hơn bản trên máy này: ${esc(remote.name || 'Vô Danh')}, ${TD.stageName(remote.stage || 0).full}.</p><div class="opts"><button class="seal" data-act="cloudUse"><b>Dùng bản mới hơn</b></button><button class="line" data-act="cloudKeep"><span>Giữ bản trên máy này</span></button></div>`);
    }
  } catch (e) { /* không có lưu theo tài khoản thì vẫn chơi bình thường */ }
}
function adopt(data) { cmStop(); TD.load(data); S = TD.S; enter(true); save(); }

/* ----- Hành động ----- */
const ACT = {
  roll() { TD.rollChar(); crRender(); },
  go() { TD.begin($('#in-name').value.trim().slice(0, 16).trim()); S = TD.S; save(); cmAfterGo(false); },
  cmNext() {
    if (!cm.on) return; const now = performance.now(); if (now - cm.at < 240) return;
    setTimeout(() => { if (cm.on) Sfx.rain(!!CM_NIGHT[cm.pages[cm.i].id]); }, 300);   // lần chạm đầu tiên mới cho phép phát tiếng: bật mưa nếu đang là trang đêm
    if (now - cm.at < cm.reveal) { $('#cm-txt').classList.add('all'); cm.reveal = 0; cm.at = now; return; }   // lời chưa hiện hết thì lần chạm đầu cho hiện hết
    if (cm.i < cm.pages.length - 1) cmShow(cm.i + 1); else cmEnd(false);
  },
  cmSkip() { cmEnd(true); },
  cmReplay() { closeSheet(); const info = cmInfo(), pages = cmPages1().concat(cmPages2(info)); pages[pages.length - 1].go = 'Trở về'; cmPlay(pages, info, () => { refresh(); }); },
  vib(b) { vibOn = !vibOn; try { localStorage.setItem(VIB_KEY, vibOn ? '1' : '0'); } catch (e) { /* không lưu được thì chỉ giữ trong phiên này */ } b.classList.toggle('hot', vibOn); b.textContent = vibOn ? 'Đang bật' : 'Đang tắt'; if (vibOn) buzz(20); },
  tab(b, id) {
    const t = TABS.find(x => x[0] === id); if (!t) return;
    if (S.stage < t[2]) return toast(`Mục này mở khi đạt ${TD.stageName(t[2]).full}.`);
    tab = id; renderTabs(); draw(); $('#view').scrollTop = 0;
  },
  break() {
    const b = TD.breakInfo(); if (!b.ready || busy) return;
    if (b.type === 'kiep') {
      return openSheet(`<h2>Thiên kiếp</h2><p>Kiếp vân đã tụ trên đỉnh đầu. Vượt qua ${b.strikes} đạo lôi kiếp, ngươi sẽ ${S.stage >= TD.LAST ? 'phi thăng Tiên giới' : 'bước vào ' + b.next.realm}.${b.full ? ` Lẽ ra là ${b.full} đạo; đèn tắt rồi, trời chỉ còn giáng một nửa.` : ''}${b.absorb ? ` Trận pháp của ngươi sẽ nuốt ${b.absorb} đạo đầu.` : ''}</p>
<ul class="sum"><li>Trước mỗi đạo có một vòng lôi quang thu về. Chạm vào tranh đúng lúc nó chạm vòng vàng để dựng hộ thể.</li><li>Trúng nhịp mất chừng ${pct(b.good)} sinh mệnh, hoàn mỹ ${pct(b.per * 0.3)}, hụt nhịp ${pct(b.miss)}.</li><li>Giữa hai đạo lôi kịp uống một viên Hồi Xuân Đan.</li>${b.guard ? `<li>${esc(b.guard)} đang nằm sát chân ngươi: đạo lôi hụt nhịp đầu tiên, nó sẽ lao ra đỡ thay.</li>` : ''}</ul>
<p class="${S.hpf < 0.9 ? 'bad' : 'd'}">Sinh mệnh hiện tại ${pct(S.hpf)}${S.hpf < 0.9 ? ', chưa đầy: nên dưỡng thương trước' : ''} · Hồi Xuân Đan ×${S.pills.hx}${S.pcReady ? ' · đã uống Phá Cảnh Đan' : ''}.</p><div class="opts"><button class="seal" data-act="kiep"><b>Dẫn lôi kiếp</b></button><button class="line c" data-act="close">Chuẩn bị thêm đã</button></div>`);
    }
    if (b.sure) {   // đạo quả Tĩnh tâm: tiểu cảnh giới không cần xung quan, không thất bại
      const r = TD.tryBreak(false, 0);
      if (r && r.ok) { Scene.breakFx(false); onAdvance(r); if (!S.st.f.tt) { S.st.f.tt = 1; toast('Tĩnh tâm: lòng không gợn, một bước là qua. Tiểu cảnh giới không cần xung quan nữa.'); } }
      return draw();
    }
    busy = true; $('#realm').style.visibility = 'hidden'; refresh();
    pulse('surge', 3, 0.95, 1, res => {   // xung quan: ba vòng thu về, mỗi vòng trúng nhịp thêm tỷ lệ
      busy = false; $('#realm').style.visibility = '';
      const bonus = TD.surgeBonus(res), r = TD.tryBreak(false, bonus);
      if (r && r.ok) { Scene.breakFx(r.major); onAdvance(r); if (bonus) toast(`Xung quan đúng nhịp, tỷ lệ thêm ${pct(bonus)}.`); }
      else if (r) { Scene.failFx(); toast(`Đột phá thất bại${bonus ? ' dù xung quan thêm ' + pct(bonus) : ''}. Lần sau dễ hơn 8%.`); }
      draw();
    });
  },
  kiep() {
    if (!TD.kiepStart()) return closeSheet();
    kiepOn = true; Scene.storm(true); $('#realm').style.visibility = 'hidden';
    openSheet('<h2>Thiên kiếp</h2><p id="k-st">Kiếp vân cuộn lại. Nhìn vòng lôi quang, chạm vào tranh đúng lúc nó chạm vòng vàng.</p><div class="vit"><span>Sinh mệnh</span><div class="bar hp"><i id="k-hp"></i></div><span class="num" id="k-hpn"></span></div><button class="line" data-act="pill" data-id="hx" id="k-hx"><span>Uống Hồi Xuân Đan</span><span class="cost" id="k-hxn"></span></button>', true);
    kiepUi(); clearTimeout(kiepTimer); kiepTimer = setTimeout(kiepNext, 1100);
  },
  path(b, id) {
    if (!TD.choosePath(id)) return;
    Scene.path = S.path; Scene.breakFx(false); closeSheet(); toast(`Ngươi bước lên con đường ${TD.PATHS[id].name}.`); save();
    tab = 'me'; renderTabs(); draw(); const el = document.querySelector('#view [data-act="learn"]'); if (el) el.scrollIntoView({block: 'center'});
  },
  pathPick() { openSheet(pathHtml()); },
  tmFound() { tmFoundSheet(); },
  tmName(b, id) { const el = $('#tm-name'); if (el) el.value = id; },
  tmFoundGo() { const el = $('#tm-name'), r = TD.tmFound(el && (el.value.trim() || el.placeholder)); if (r.err) return toast(r.err); closeSheet(); Scene.breakFx(true); toast(`${S.tm.name} lập phái.`); save(); draw(); },
  tmHall(b, id) { if (TD.tmHallUp(id)) refresh(); },
  tmPick(b, i) { tmPickSheet(+i); },
  tmSend(b, id) { const r = TD.tmSend(tmMis, id); if (r.err) return toast(r.err); closeSheet(); toast('Đệ tử đã lên đường.'); refresh(); },
  ltPickOpen() { ltPickSheet(); },
  ltPickSee(b, id) { ltKindSheet(id); },
  ltPick(b, id) { const r = TD.ltPick(id); if (r.err) return toast(r.err); closeSheet(); petSync(); toast('Ngươi đặt quả trứng cạnh bồ đoàn.'); save(); draw(); },
  ltHatch() { ltHatchRun(); },
  ltOpen() { ltSheet(); },
  ltNameGo() { const el = $('#lt-name'), r = TD.ltName(el && (el.value.trim() || el.placeholder)); if (r.err) return toast(r.err); closeSheet(); petFx('love'); toast(`${r.name} vểnh tai khi nghe gọi tên.`); save(); draw(); },
  ltFeedOpen() { ltFeedSheet(); },
  ltFeed(b, id) { const r = TD.ltFeed(id, +b.dataset.n || 1), nm = S.lt.b ? S.lt.b.name : ''; if (r.err) return toast(r.err); petFx('eat'); if (r.up) Scene.breakFx(false); toast(`${nm} ăn ${r.n} ${r.food}: +${String(r.xp).replace('.', ',')} kinh nghiệm${r.up ? ', lên cấp ' + r.lv : ''}.`); ltFeedSheet(); save(); refresh(); },
  ltRes() { ltResRun(); },
  ltEvoOpen() { ltEvoSheet(); },
  ltEvo() { ltEvoRun(); },
  ltHeal() { const r = TD.ltHeal(); if (r.err) return toast(r.err); petSync(); petFx('love'); toast(`${r.name} đã lành.`); ltSheet(); save(); refresh(); },
  ltOldOpen() { TD.ltAsked(); ltOldSheet(); },
  ltReYes() { const r = TD.ltReunion(true); if (r.err) return toast(r.err); closeSheet(); petSync(); petFx('love'); Scene.breakFx(false); toast(`${r.name} nằm xuống cạnh bồ đoàn, đúng chỗ cũ.`); save(); draw(); },
  ltReNo(b) { if (!resetArm) { resetArm = true; b.classList.add('cur'); return toast('Bấm lần nữa để xua nó đi. Đời này nó sẽ không chờ ngươi nữa.'); } resetArm = false; const r = TD.ltReunion(false); if (r.err) return toast(r.err); closeSheet(); save(); draw(); },
  ptOpen(b, id) { ptSheet(id); },
  thOpen() { thSheet(); },
  thNpc(b, id) { thNpcSheet(id); },
  thDuel(b, id) { thDuelRun(id); },
  thGift(b, id) { const r = TD.thGift(id); if (r.err) return toast(r.err); toast(r.tier ? `Quan hệ lên bậc ${r.tier}.${r.duyen ? ' Nhân duyên: tu luyện thêm ' + r.duyen + '.' : ''}` : `Hảo cảm +${r.d}.`); save(); thNpcSheet(id); refresh(); },
  thTalk(b, id) { const r = TD.thTalk(id); if (r.err) return toast(r.err); toast(`Luận đạo một buổi: tu vi +${fmt(r.tu)}, minh ngộ +2%.`); save(); thNpcSheet(id); refresh(); },
  ptGo(b, id) { ptRun(id); },
  ptMain(b, id) { const r = TD.ptSetMain(id); if (r.err) return toast(r.err); ptSheet(id); refresh(); },
  mhPt(b, id) { if (TD.mhSetPt(id)) refresh(); },
  mhAlch(b, id) { if (TD.mhSetAlch(id)) refresh(); },
  mhRecruit() { if (!S.mh.cand) { const r = TD.mhRecruit(); if (r.err) return toast(r.err); } mhCandSheet(); refresh(); },
  mhTake(b, i) { const r = TD.mhTake(+i); if (r.err) return toast(r.err); closeSheet(); refresh(); mhSheet(r.id); },
  mhPass() { TD.mhPass(); closeSheet(); refresh(); },
  mhOpen(b, id) { outArm = 0; mhSheet(id); },
  mhJob(b, job) { if (TD.mhAssign(mhId, job)) { mhSheet(mhId); refresh(); } },
  mhTeach(b, id) { const r = TD.mhTeach(id); if (r.err) return toast(r.err); toast(r.up ? 'Đệ tử lên cấp.' : 'Đệ tử có tiến bộ.'); mhSheet(id); refresh(); },
  mhHeal(b, id) { if (TD.mhHeal(id)) { mhSheet(id); refresh(); } },
  mhOut(b, id) { if (outArm !== +id) { outArm = +id; return mhSheet(id); } outArm = 0; TD.mhDismiss(id); closeSheet(); refresh(); },
  bcOpen() { if (S.bc.run) bcSheet(); else bcOfferSheet(); },
  bcEnter(b, id) { const r = TD.bcEnter(id); if (r.err) { toast(r.err); return bcOfferSheet(); } draw(); bcSheet(); },
  bcDoor(b, i) {
    const r = TD.bcPick(+i); if (!r) return bcSheet();
    if (r.trap) return bcTrapRun();
    if (r.fight) Scene.fight({type: r.fight.type, boss: r.fight.boss, win: r.fight.win, zone: S.zone});
    if (r.end) return bcEndSheet(r.end, r);
    bcSheet();
  },
  bcTrapGo() { bcTrapRun(); },
  bcDown() { TD.bcDown(); bcSheet(); },
  bcLeave() { const e = TD.bcLeave(); if (e) bcEndSheet(e, null); else bcSheet(); },
  bcLater() { bcOn = false; closeSheet(); draw(); },
  bcPerks() { bcPerkSheet(); },
  bcPerk(b, id) { if (TD.bcBuyPerk(id)) { bcPerkSheet(); refresh(); } },
  learn(b, id) { if (TD.learn(id)) { const y = $('#view').scrollTop; draw(); $('#view').scrollTop = y; } },
  respec() { if (TD.respec()) { toast('Tâm pháp đã tẩy, đạo điểm trả về đủ.'); draw(); } },
  khotu() { TD.toggleKhoTu(); refresh(); },
  sell(b, id) { if (TD.sell(id)) { Sfx.play('coin'); draw(); } },
  pill(b, id) { const r = TD.usePill(id); if (r.err) return toast(r.err); if (r.text) toast(r.text); Scene.aura = auraOf(); if (kiepOn) kiepUi(); else if (bcOn) bcSheet(); else draw(); },
  tech() { if (TD.techUp()) { toast(`${S.tech.name} lên tầng ${S.tech.lvl}.`); draw(); } },
  hunt() { lastFight = TD.hunt('mob'); if (lastFight && !lastFight.err) Scene.fight(lastFight); draw(); },
  boss() {
    const r = TD.hunt('boss'); lastFight = r; if (r && !r.err) Scene.fight(r);
    if (r && r.win) { Scene.breakFx(false); if (r.unlocked) toast(`Mở vùng mới: ${r.unlocked}.`); save(); }
    draw();
  },
  auto() { S.autoHunt = !S.autoHunt; S.huntT = 0; if (S.autoHunt) S.flags.auto = 1; refresh(); },
  zone(b, id) { S.zone = clamp(S.zone + (+id), 0, S.zoneMax); lastFight = null; draw(); },
  enh(b, id) { if (TD.enhance(id)) draw(); },
  up(b, id) { if (TD.caveUp(id)) draw(); },
  craft(b, id) { toast(TD.craft(id).text); draw(); },
  buy(b, id) { if (TD.buy(id)) { Sfx.play('coin'); draw(); } },
  buyg(b, id) { const s = TD.buyGear(+id); if (s) { toast(s); draw(); } },
  buyt() { if (TD.buyTech()) { toast(`Lĩnh ngộ ${S.tech.name}.`); draw(); } },
  ev(b, id) { const txt = TD.chooseEvent(+id); Scene.aura = auraOf(); openSheet(`<p class="kick">Kỳ ngộ</p><h2>${evTitle}</h2><p>${esc(txt)}</p><button class="seal" data-act="close"><b>Tiếp tục</b></button>`); draw(); },
  close() { if (kiepOn || lock) return; bcOn = false; closeSheet(); },
  goTab(b, id) { closeSheet(); ACT.tab(null, id); },
  quest() { if (coach.on) coachEnd(); questSheet(); },
  qgo() {
    const q = TD.questInfo(); closeSheet(); if (!q) return;
    if (q.tab !== tab) { tab = q.tab; renderTabs(); draw(); $('#view').scrollTop = 0; }
    const el = q.sel && document.querySelector('#view ' + q.sel);
    if (el) { el.scrollIntoView({block: 'center'}); el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }
  },
  qclaim() {
    const got = TD.questClaim(); if (!got.length) return closeSheet();
    Sfx.play('coin'); toast('Nhận thưởng: ' + got.join(' · ')); save(); draw();
    if (TD.questInfo()) questSheet(); else closeSheet();
  },
  help() { if (coach.on) coachEnd(); openSheet(helpHtml()); },
  coachNext() { coach.step++; coachShow(); },
  coachSkip() { coachEnd(); },
  set() {
    if (coach.on) coachEnd(); resetArm = false;
    openSheet(`<h2>Thiết lập</h2>
${rw('Tự đột phá tiểu cảnh giới', 'Đầy tu vi thì tự thử đột phá. Lúc vắng mặt luôn tự thử; đại cảnh giới luôn do ngươi quyết.', `<button class="sm" data-act="automin">${S.autoMinor ? 'Đang bật' : 'Đang tắt'}</button>`)}
${rw('Đồ họa', Scene.kind === '3d' ? 'Đang dựng cảnh 3D' + (Scene.quality === 'low' ? ' bản nhẹ.' : '.') + (gfxPref === 'auto' ? ' Máy đuối thì game tự hạ xuống bản nhẹ, vẫn giật thì đổi sang Cổ điển.' : ' Máy vẫn nóng hay giật thì chọn Cổ điển.') : gfxWhy === 'slow' ? 'Cảnh 3D chạy chậm trên máy này nên game đang dùng cảnh Cổ điển. Chọn 3D để thử lại.' : gfxWhy === 'nogl' ? 'Máy này không dựng được cảnh 3D nên đang dùng cảnh Cổ điển.' : 'Đang dùng cảnh Cổ điển (tranh Canvas của các bản trước).', (e => ['auto', 'low', '2d'].map(k => `<button class="sm${e === k ? ' hot' : ''}" data-act="gfx" data-id="${k}">${{auto: '3D', low: '3D nhẹ', '2d': 'Cổ điển'}[k]}</button>`).join(' '))(Scene.kind === '2d' ? '2d' : gfxPref === 'low' ? 'low' : 'auto'))}
${rw('Truyện mở đầu', 'Sáu trang tranh kể chuyện đêm mưa năm ngươi mười sáu tuổi.', '<button class="sm" data-act="cmReplay">Xem lại</button>')}
${navigator.vibrate ? rw('Rung', 'Rung nhẹ lúc trúng nhịp, nhập định và đột phá. Máy nào không rung được thì dòng này không có tác dụng.', `<button class="sm${vibOn ? ' hot' : ''}" data-act="vib">${vibOn ? 'Đang bật' : 'Đang tắt'}</button>`) : ''}
${rw('Âm thanh', 'Tiếng tự tổng hợp, không tải tệp nào. Lựa chọn giữ theo máy này.', `<button class="sm${Sfx.on.fx ? ' hot' : ''}" data-act="snd" data-id="fx">Hiệu ứng: ${Sfx.on.fx ? 'bật' : 'tắt'}</button> <button class="sm${Sfx.on.music ? ' hot' : ''}" data-act="snd" data-id="music">Nhạc nền: ${Sfx.on.music ? 'bật' : 'tắt'}</button>`)}
${rw('Mã bản lưu', (cloud.on ? 'Tiến độ đang lưu theo tài khoản Claude và trên máy này.' : 'Tiến độ đang lưu trong trình duyệt này.') + ' Sao chép mã để giữ riêng hoặc chuyển máy.', '<button class="sm" data-act="export">Sao chép</button>')}
<div class="field"><label for="io">Mã bản lưu</label><textarea id="io" rows="3" spellcheck="false" placeholder="Dán mã vào đây rồi bấm Nhập"></textarea></div>
${rw('Nhập bản lưu', 'Thay thế tiến độ hiện tại bằng mã ở ô trên.', '<button class="sm" data-act="import">Nhập</button>')}
${rw('Tu lại từ đầu', 'Xóa toàn bộ tiến độ, kể cả các đời đã qua và những kết cục đã thấy.', '<button class="sm" data-act="reset">Xóa</button>')}
<button class="line c" data-act="close">Đóng</button>`);
  },
  snd(b, id) { Sfx.set(id, !Sfx.on[id]); Sfx.resume(); b.classList.toggle('hot', Sfx.on[id]); b.textContent = (id === 'fx' ? 'Hiệu ứng: ' : 'Nhạc nền: ') + (Sfx.on[id] ? 'bật' : 'tắt'); if (id === 'fx' && Sfx.on.fx) Sfx.play('hit2'); },
  sndOff() { Sfx.set('fx', false); Sfx.set('music', false); toast('Đã tắt tiếng. Bật lại ở Thiết lập.'); closeSheet(); },
  gfx(b, id) {
    if (id === gfxPref && !(id === 'auto' && gfxSlow)) { if (id !== '2d' && Scene.kind === '2d') toast('Máy này không dựng được cảnh 3D.'); return; }
    try { localStorage.setItem(GFX_KEY, id); localStorage.removeItem(GFX_SLOW); } catch (e) { return toast('Trình duyệt không cho lưu lựa chọn này.'); }
    save(); toast('Đang tải lại để đổi đồ họa…'); setTimeout(() => location.reload(), 500);
  },
  automin(b) { S.autoMinor = !S.autoMinor; b.textContent = S.autoMinor ? 'Đang bật' : 'Đang tắt'; refresh(); },
  export(b) {
    const code = enc(JSON.stringify(TD.dump())), io = $('#io'); io.value = code; io.select();
    try { navigator.clipboard.writeText(code).then(() => toast('Đã sao chép mã bản lưu.'), () => toast('Mã đã hiện trong ô, hãy sao chép thủ công.')); } catch (e) { toast('Mã đã hiện trong ô, hãy sao chép thủ công.'); }
  },
  import() {
    let d = null; try { d = JSON.parse(dec($('#io').value.trim())); } catch (e) { d = null; }
    if (!d || d.v !== 1 || !d.created) return toast('Mã không hợp lệ.');
    closeSheet(); adopt(d); toast('Đã nhập bản lưu.');
  },
  reset(b) {
    if (!resetArm) { resetArm = true; b.textContent = 'Bấm lần nữa'; return; }
    try { localStorage.removeItem(KEY); } catch (e) { /* bỏ qua */ }
    if (cloud.ref) cloud.ref.delete().catch(() => {});
    closeSheet(); coach.on = false; $('#coach').hidden = true; TD.load(null); S = TD.S; tab = 'tu'; lastFight = null; Scene.active = false; petSync(); $('#in-name').value = ''; crRender(); $('#creator').classList.add('on'); introShow(); cmIntro();
  },
  st(b, id) {
    const r = TD.storyChoose(+id); if (!r) return closeSheet();
    if (r.err) return toast(r.err);
    Scene.aura = auraOf(); save();
    if (r.end) { cloudPush(true); endSheet(r.end); draw(); return; }
    openSheet(`<p class="kick">${esc(r.kick)}</p><h2>${esc(r.title)}</h2><p>${esc(r.text)}</p><p class="d">${esc(r.fx)}</p><button class="seal" data-act="close"><b>Tiếp tục</b></button>`); draw();
  },
  stLater() { TD.storyDefer(); closeSheet(); toast('Hồi này sẽ tự mở lại sau ít phút. Muốn đọc ngay thì bấm Truyện ký.'); },
  stRead() { if (!storySheet()) { closeSheet(); toast('Lúc này chưa đọc được. Xong việc đang dở đã.'); } },
  ckOpen() { if (coach.on) coachEnd(); ckSheet(); refreshQuest(); },
  endView() { const e = TD.endingInfo(false); if (e) endSheet(e); },
  frOpen() { frSheet(false); },
  ckCopy() {
    const txt = TD.chronicle().plain, io = $('#ck-io');
    const fb = () => { if (io) { io.hidden = false; io.value = txt; io.select(); io.scrollIntoView({block: 'nearest'}); } toast('Truyện ký đã hiện trong ô, hãy sao chép thủ công.'); };
    try { navigator.clipboard.writeText(txt).then(() => toast('Đã chép truyện ký. Dán vào đâu cũng đọc được.'), fb); } catch (e) { fb(); }
  },
  reAsk() {
    const mi = TD.metaInfo(); if (!mi.canRe) return toast('Đời này chưa tới hồi kết.');
    resetArm = false;
    openSheet(`<p class="kick">Luân hồi</p><h2>Sang đời thứ ${mi.nextW}</h2>
<p>Bánh xe quay lại từ đầu: lại năm mười sáu tuổi, lại vị tu sĩ áo xám, lại quyển sách ấy. Ngươi sẽ không nhớ gì. Nhưng có những thứ vẫn đi theo.</p>
<h4>Mang theo</h4><ul class="sum"><li>Di sản ${mi.life} đời: ${esc(mi.nextLegacy)}.</li><li>Manh mối đã tìm được (${mi.clues.length}/3) và các kết cục đã thấy (${mi.seen}/${mi.total}).</li>${S.lt.b ? `<li>${esc(S.lt.b.name)} sẽ tìm lại ngươi khi đời sau có động phủ: giữ tên và tư chất, cấp còn ba phần mười, độ thân còn sáu phần mười, hình thái trở về ban đầu, nhưng lớn nhanh hơn đời này 50%.</li>` : S.meta.lt ? `<li>${esc(S.meta.lt.name)}, linh thú của một đời trước, vẫn sẽ chờ ngươi ở đời sau.</li>` : ''}</ul>
${mi.nextFruits.length ? `<h4>Đạo quả mang theo</h4>${mi.nextFruits.map(f => frCard(f, {mini: true, kick: f.lv > f.was ? (f.was ? 'Chín thêm ở đời này' : 'Mới kết ở đời này') : 'Đã có từ trước'})).join('')}` : ''}
<h4>Bỏ lại</h4><ul class="sum"><li>Cảnh giới, tu vi, linh thạch, đan dược, pháp bảo, công pháp, đạo lộ.</li><li>Động phủ, bí thuật, môn hạ, pháp tắc, tông môn.</li><li>Thiên Kiêu Bảng và mọi mối quan hệ: đời sau là một lứa người khác.</li></ul>
<p class="d">Truyện ký của đời này chỉ còn lại một dòng tóm tắt. Muốn giữ trọn thì chép ra trước khi đi.</p>
<textarea id="ck-io" rows="5" readonly hidden aria-label="Truyện ký dạng chữ"></textarea>
<div class="opts"><button class="seal" data-act="reDo"><b>Luân hồi</b><small>Phải bấm hai lần</small></button><button class="line" data-act="ckCopy"><span>Chép truyện ký</span></button><button class="line c" data-act="close">Chưa đi vội</button></div>`);
  },
  reDo(b) {
    if (!resetArm) { resetArm = true; b.querySelector('b').textContent = 'Bấm lần nữa để luân hồi'; return; }
    save(); const r = TD.reincarnate(); if (r.err) return toast(r.err);
    S = TD.S; sheetQ.length = 0; closeSheet(); coach.on = false; $('#coach').hidden = true; tab = 'tu'; lastFight = null; Scene.active = false; petSync();   // đời mới chưa có thú: dọn khỏi cảnh
    $('#in-name').value = r.name; crRender(); const cr = $('#creator'); cr.classList.add('on'); cr.scrollTop = 0; introShow();
  },
  achOpen() { achSheet(); },
  achTitle(b, id) { const r = TD.achSetTitle(id || ''); if (r.err) return toast(r.err); save(); achSheet(); refresh(); },
  ldOpen() { ldSheet(); },
  ldG(b, id) { ldGhostSheet(id); },
  ldDuel(b, id) { ldDuelRun(id, b.dataset.m === '1'); },
  ldSample() { TD.ldSample(); save(); ldSheet(); refresh(); },
  ldPaste() {
    openSheet(`<p class="kick">Lôi Đài</p><h2>Dán mã bóng</h2><p class="d">Dán cả tin nhắn hay cả đường link cũng được: game tự tìm đoạn mã bắt đầu bằng DTL1.</p>
<div class="field"><label for="ld-in">Mã bóng của bạn</label><textarea id="ld-in" rows="4" spellcheck="false" placeholder="DTL1..."></textarea></div>
<div class="opts"><button class="seal" data-act="ldTake"><b>Nhận bóng</b></button><button class="line c" data-act="ldOpen">Về Lôi Đài</button></div>`);
  },
  ldTake() {
    const r = TD.ldAdd($('#ld-in').value); if (r.err) return toast(r.err);
    save(); toast(r.same ? `Bóng của ${r.name} đã có trên Lôi Đài.` : r.stale ? `Mã này cũ hơn bóng của ${r.name} mà ngươi đang có.` : r.upd ? `Đã cập nhật bóng của ${r.name}.` : r.mine ? 'Đây là bóng của chính ngươi. Đấu thử cũng được.' : `Đã nhận bóng của ${r.name}.`);
    ldGhostSheet(r.id); refresh();
  },
  ldCopy(b, id) { const t = ldText(id); if (t) copyText(t[0], t[1], '#ld-io'); },
  ldShare(b, id) {   // bảng chia sẻ của máy; không mở được thì quay về chép
    const t = ldText(id); if (!t) return;
    let p = null; try { p = navigator.share({text: t[0]}); } catch (e) { p = null; }
    if (!p || typeof p.then !== 'function') return copyText(t[0], t[1], '#ld-io');
    p.catch(e => { if (!e || e.name !== 'AbortError') copyText(t[0], t[1], '#ld-io'); });
  },
  ldDel(b, id) {
    if (!resetArm) { resetArm = true; b.textContent = 'Bấm lần nữa'; return; }
    TD.ldRemove(id); save(); ldSheet(); refresh();
  },
  ldMsg() {
    const h = TD.ldInfo();
    openSheet(`<p class="kick">Lôi Đài</p><h2>Lời nhắn kèm bóng</h2><p class="d">Tối đa 60 chữ. Ai nhận bóng của ngươi sẽ đọc được.</p>
<div class="field"><label for="ld-msg">Lời nhắn</label><input id="ld-msg" type="text" maxlength="60" value="${esc(h.msg)}" autocomplete="off"></div>
<div class="opts"><button class="seal" data-act="ldMsgSave"><b>Lưu</b></button><button class="line c" data-act="ldOpen">Về Lôi Đài</button></div>`);
  },
  ldMsgSave() { TD.ldSetMsg($('#ld-msg').value); save(); ldSheet(); },
  cloudUse() { const d = cloud.remote; cloud.remote = null; closeSheet(); if (d) adopt(d); },
  cloudKeep() { cloud.remote = null; closeSheet(); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  if ((kiepOn || lock) && !b.closest('#sheet')) return;
  if (sheetOn && b.closest('#sheet') && performance.now() - sheetAt < 350) return;
  const fn = ACT[b.dataset.act]; if (fn) { Sfx.play('click'); fn(b, b.dataset.id); }
});

/* ----- Truyện mở đầu (comic.js, bản 0.10) -----
   Lần đầu mở game: hai trang (đêm mưa, người áo xám), rồi màn tạo nhân vật, rồi bốn trang nữa (quyển sách, sáng hôm sau, đường lên núi, bậc đá khắc mười ba cái tên).
   Đời sau chỉ còn một trang: bậc đá, với tên các đời trước đã bị gạch. Trong lúc truyện đang mở, game không chạy và cảnh tu luyện tạm nghỉ. */
const cm = {on: false, pages: [], i: 0, at: 0, reveal: 0, done: null, raf: 0, t0: 0, data: null, last: 0, held: null, c: null, w: 0, h: 0, seen1: false, skipped: false, base: 0, total: 0, dpr: 0, gap: 40, prev: 0, lag: 0, lagN: 0, grain: false};
const CM_RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), CM_NIGHT = {mua: 1, khach: 1, sach: 1};
function cmPages1() {
  return [{id: 'mua', t: ['Năm ngươi mười sáu tuổi, có một đêm mưa không dứt.', 'Trên đường núi có một đốm lửa đi xuống.']},
    {id: 'khach', t: ['Người áo xám xin trú dưới hiên nhà ngươi, tay xách một ngọn đèn đồng.', 'Gió tạt, mưa quất, mà lửa không lay.']}];
}
function cmBac(info) {   // trang cuối: đời đầu là tên ngươi mới khắc; đời sau có thêm tên các đời trước đã bị gạch
  const named = info.name && info.name !== 'Vô Danh', past = (info.past || []).slice(-3), n = past.length, W = ['', 'một', 'hai', 'ba'][n];
  if (!n) return {id: 'bac', snd: 'twist', go: 'Bước lên', t: ['Bậc đá đầu tiên khắc mười ba cái tên.', named ? 'Cái cuối cùng là tên ngươi. Vụn đá còn chưa kịp trôi.' : 'Cái cuối cùng chỉ có hai chữ «Vô Danh», và vụn đá còn chưa kịp trôi.'].concat(named ? [] : ['Ngươi biết nó được khắc cho ai.'])};
  const same = past.every(x => x === info.name);
  return {id: 'bac', snd: 'twist', go: 'Bước lên', t: ['Bậc đá đầu tiên vẫn nằm đó, mười ba cái tên.',
    same ? (n === 1 ? 'Ngay trên tên ngươi có một cái tên đã bị gạch đi. Nó cũng là tên ngươi.' : `Ngay trên tên ngươi có ${W} cái tên đã bị gạch đi. Cái nào cũng là tên ngươi.`) : (n === 1 ? 'Ngay trên tên ngươi có một cái tên đã bị gạch đi. Ngươi đọc nó lên và thấy quen miệng lạ thường.' : `Ngay trên tên ngươi có ${W} cái tên đã bị gạch đi. Ngươi đọc từng cái lên và thấy quen miệng lạ thường.`),
    'Chỉ cái dưới cùng là vụn đá còn chưa kịp trôi.']};
}
function cmPages2(info) {
  const named = info.name && info.name !== 'Vô Danh';
  return [{id: 'sach', snd: 'twist', t: ['Trắc xong, người ấy đẩy sang một quyển sách mỏng.', {say: named ? `«Thuộc hết thì lên núi, ${info.name}.»` : '«Thuộc hết thì lên núi.»'}, named ? 'Đạo hiệu ấy ngươi vừa nghĩ ra trong đầu, chưa nói với ai.' : 'Người ấy không hỏi tên ngươi. Như thể đã biết từ trước.']},
    {id: 'sang', t: ['Sáng ra, cả làng không ai nhớ đêm qua có khách.', 'Chỉ quyển sách còn đó. Trang cuối dày gấp đôi, dán kín bằng sáp xám.']},
    {id: 'duong', t: ['Hết mùa đông năm ấy, ngươi thuộc tới chữ cuối cùng, và lên núi.', 'Con đường đá ấy, người ta gọi là Đăng Tiên Lộ.']},
    cmBac(info)];
}
function cmInfo() { const info = TD.introInfo(); info.glow = auraOf() || ''; return info; }
function cmSize() {
  const cv = $('#cm-cv'), r = cv.getBoundingClientRect(), d = cm.dpr || Math.min(2, window.devicePixelRatio || 1); if (r.width < 2 || r.height < 2) return;
  cm.w = r.width; cm.h = r.height; cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); cm.c = cv.getContext('2d'); cm.c.setTransform(d, 0, 0, d, 0, 0); cm.last = 0;
}
function cmFrame(ms) {
  if (!cm.on) return; cm.raf = requestAnimationFrame(cmFrame);
  if (document.hidden) { cm.prev = 0; return; }
  /* máy đuối: khung hình tới thưa hẳn thì hạ độ nét trước, vẫn thưa thì vẽ thưa lại. Truyện phải lật được trơn tru trên máy yếu. */
  if (cm.prev) { cm.lag += Math.min(400, ms - cm.prev); if (++cm.lagN >= 24) { const avg = cm.lag / cm.lagN; cm.lag = cm.lagN = 0; if (avg > 48) { if (cm.dpr !== 1) { cm.dpr = 1; cmSize(); } else if (cm.gap < 160) cm.gap *= 2; } } }
  cm.prev = ms;
  if (ms - cm.last < (CM_RM ? 900 : cm.gap)) return;   // chừng 24 hình một giây là đủ cho mưa rơi, lửa cháy
  cm.last = ms; const p = cm.pages[cm.i]; if (!p || !cm.c) return;
  try { Comic.paint(cm.c, p.id, cm.w, cm.h, (performance.now() - cm.t0) / 1000, cm.data); } catch (e) { /* tranh hỏng thì vẫn còn lời dẫn */ }
}
function cmShow(i) {
  const p = cm.pages[i], last = i === cm.pages.length - 1, tx = $('#cm-txt'), cv = $('#cm-cv');
  cm.i = i; cm.at = cm.t0 = performance.now(); cm.last = 0; cm.reveal = CM_RM ? 0 : 250 + (p.t.length - 1) * 850 + 500;
  tx.className = 'cm-txt'; tx.style.removeProperty('--fs');
  tx.innerHTML = p.t.map((x, k) => `<p style="--i:${k}"${x.say ? ' class="say"' : ''}>${esc(x.say || x)}</p>`).join('');
  for (let fs = parseFloat(getComputedStyle(tx.firstElementChild).fontSize) || 21; tx.scrollHeight > tx.clientHeight + 1 && fs > 14;) { fs -= 1; tx.querySelectorAll('p').forEach(el => { el.style.fontSize = fs + 'px'; }); }   // màn hình thấp thì thu chữ cho vừa
  $('#cm-dots').innerHTML = cm.total > 1 ? Array.from({length: cm.total}, (_, k) => `<i class="${k === cm.base + i ? 'on' : ''}"></i>`).join('') : '';
  $('#cm-art').classList.toggle('night', Comic.night(p.id));
  $('#cm-hint').hidden = last && !!p.go; $('#cm-go').hidden = !(last && p.go); if (p.go) $('#cm-go-t').textContent = p.go;
  cv.classList.remove('go'); cv.style.transition = 'none'; cv.style.opacity = '0'; void cv.offsetWidth; if (!CM_RM) cv.classList.add('go'); cv.style.transition = 'opacity .5s ease-out'; cv.style.opacity = '1';   // tranh mới hiện dần lên
  Sfx.rain(!!CM_NIGHT[p.id]); if (i > 0 || p.snd) Sfx.play(p.snd || 'page');
}
function cmPlay(pages, data, done, base, total) {   // base, total: trang đầu của lượt này là trang thứ mấy trong cả truyện, để hàng chấm đếm đủ sáu trang
  if (!pages.length || typeof Comic === 'undefined') { if (done) done(); return; }
  cm.pages = pages; cm.data = Object.assign({}, data || {}, {raw: true}); cm.done = done || null; cm.on = true; cm.skipped = false; cm.base = base | 0; cm.total = total || pages.length; cm.prev = 0; cm.lag = cm.lagN = 0;
  if (!cm.grain) { cm.grain = true; try { const g = Comic.grainTile(); if (g) $('#cm-gr').style.backgroundImage = `url(${g.toDataURL()})`; } catch (e) { /* không có hạt giấy thì tranh vẫn xem được */ } }
  cm.held = !!(S && S.created) && !$('#creator').classList.contains('on') ? 'game' : 'creator'; Scene.active = false; Intro.active = false;   // cảnh tu luyện nghỉ trong lúc xem truyện
  $('#comic').classList.add('on'); cmSize(); cmShow(0); cancelAnimationFrame(cm.raf); cm.raf = requestAnimationFrame(cmFrame);
}
function cmEnd(skipped) {
  if (!cm.on) return; cancelAnimationFrame(cm.raf); cm.on = false; cm.skipped = !!skipped; $('#comic').classList.remove('on'); Sfx.rain(false);
  if (cm.held === 'game') Scene.active = true; else if (!(S && S.created)) introShow();   // xem lại giữa game thì cảnh chạy tiếp; đang ở màn tạo nhân vật thì dựng lại khung tranh (cảnh có thể vừa bị đổi sang Cổ điển)
  cm.held = null; lastT = Date.now(); const d = cm.done; cm.done = null; if (d) d();
}
function cmStop() { cm.done = null; cmEnd(true); }   // đóng mà không làm gì tiếp (bản lưu khác vừa được nạp)
function cmIntro() { if (TD.metaInfo().lives) return; cm.seen1 = false; cmPlay(cmPages1(), {}, () => { cm.seen1 = !cm.skipped; crRender(); }, 0, 6); }   // lần đầu mở game: hai trang đầu rồi mới tới màn tạo nhân vật
function cmAfterGo(resume) {   // sau khi nhập đạo: phần còn lại của truyện, xong mới vào game
  const info = cmInfo();
  cmPlay(info.lives ? [cmBac(info)] : cmPages2(info), info, () => { S.st.f.cm = 1; enter(!!resume); save(); }, info.lives ? 0 : 2, info.lives ? 1 : 6);
}
document.addEventListener('keydown', e => { if (!cm.on) return; if (e.key === 'Escape') ACT.cmSkip(); else if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); ACT.cmNext(); } });

/* ----- Màn tạo nhân vật ----- */
function crRender() {
  const el = $('#cr-roll'), br = $('#btn-roll'), bgo = $('#btn-go');
  introAura();
  const mi = TD.metaInfo(), meta = $('#cr-meta'); $('#cr-lead').textContent = mi.lives ? CR_LEAD2 : cm.seen1 ? CR_LEAD_C : CR_LEAD;
  inboxNote();
  meta.hidden = !mi.lives; if (mi.lives) meta.textContent = `Đời thứ ${mi.lifeW}. Di sản: ${mi.legacy}${mi.fruits.length ? '. Đạo quả: ' + mi.fruits.join(', ') : ''}.`;
  if (!S.root) { el.innerHTML = '<p class="d">Trắc linh thạch còn lạnh. Hãy đặt tay lên.</p>'; br.textContent = 'Trắc linh căn'; br.disabled = false; bgo.disabled = true; return; }
  const g = TD.ROOTS[S.root.g];
  el.innerHTML = `<p class="rootn rg${S.root.g}">${g.name}</p>${elsHtml()}<p class="d">${g.say} Tốc độ tu luyện ${mult(g.mult)}. ${rootKeys().map(k => TD.EL[k][0] + ': ' + TD.EL[k][1].toLowerCase()).join('; ')}.</p>${attrHtml()}`;
  br.textContent = S.rerolls > 0 ? `Trắc lại (còn ${S.rerolls})` : 'Hết lượt trắc lại'; br.disabled = S.rerolls <= 0; bgo.disabled = false;
}

/* ----- Vào game, vòng lặp ----- */
const NEWS = [
  ['v14', 'Bản 0.11: đạo quả', ['Sáu đạo quả được làm lại, sau khi một người chơi chê phần thưởng cuối đời quá nhạt. Mỗi quả giờ đổi hẳn một phần cách chơi của đời sau: có quả cắt nửa số đạo lôi của thiên kiếp, có quả khiến kẻ gặp bên suối nhận ra ngươi, có quả cho đòn mở đầu thiêu trước sinh mệnh yêu thú.', 'Quả nào ngươi đã hái thì tự đổi theo, không mất gì. Gặp lại một kết cục cũ thì quả ấy chín thêm một bậc, tối đa bậc 3.', 'Bảng kết cục và bảng luân hồi ghi đủ những gì theo ngươi sang đời sau. Mở đầu mỗi đời có màn đạo quả thức tỉnh; muốn xem lại thì vào mục Nhân vật.']],
  ['v13', 'Bản 0.10: năm phút đầu', ['Có truyện mở đầu sáu trang tranh. Ngươi đã qua đoạn ấy từ lâu, nhưng xem lại được ở Thiết lập.', 'Luyện Khí và Trúc Cơ đi nhanh hơn hẳn: thanh tu vi ngắn lại rồi mới dài dần, tầng nào cũng mở một thứ mới. Từ Kim Đan trở đi giữ nguyên.', 'Nhịp chạm nặng tay hơn ở hai cảnh giới đầu. Năm chấm ở cuối thanh tu vi đếm chuỗi giữ nhịp; sáng đủ năm là nhập định, được thêm một khoản tu vi.', 'Trứng linh thú có từ Luyện Khí tầng 5. Mười hai người trên Thiên Kiêu Bảng giờ có tên từ lúc ngươi nhập đạo.']],
  ['v12', 'Bản 0.9: linh thú', ['Mục Động phủ có Linh thú: ba quả trứng, nhận một. Hồ thiên về công, Quy thiên về thủ, Lộc thiên về tu; mỗi loài một nhịp thở riêng.', 'Ấp nở, cộng minh và hóa hình đều bằng nhịp chạm. Thú hóa hình ba lần, mỗi lần một dáng mới, và ngồi ngay cạnh ngươi trên tranh.', 'Càng thân nó càng giúp nhiều: tha quà về, theo ra trận, đỡ thay một đạo lôi lúc độ kiếp. Mọi phần cộng đều ghi bằng con số ở thẻ Linh thú.', 'Luân hồi không làm mất nó: đời sau nó tự tìm lại ngươi.']],
  ['v11', 'Bản 0.8: hoàn thiện', ['Cảnh tu luyện vẽ lại hoàn toàn, dựng bằng 3D: núi thủy mặc, biển mây sóng vảy, nhân vật tô bóng viền mực có tóc và dải lụa bay theo gió. Tông môn, đệ tử, pháp tắc, bí cảnh, đối thủ lúc tỷ thí của ngươi đều hiện lên cảnh. Máy đuối thì game tự hạ mức; muốn tự chọn thì vào Thiết lập.', 'Có âm thanh: nhạc nền gảy thưa, tiếng cho nhịp chạm, đột phá, lôi kiếp, giao chiến. Bật tắt ở Thiết lập.', 'Mục Nhân vật có sổ Thành tựu: 36 mốc giữ qua mọi đời, vài mốc cho danh hiệu để mang lên Lôi Đài.', 'Thanh tu vi cuối cùng (Độ Kiếp) ngắn đi ba phần mười, để chặng chót không dài gấp ba chặng trước nó.']],
  ['v10', 'Bản 0.7: người thật', ['Mục Nhân vật có Lôi Đài: đấu với bóng của người chơi thật. Game không có máy chủ: bấm Chép lời mời, gửi tin nhắn cho bạn, họ mở link là bóng của ngươi lên đài của họ.', 'Đấu đồng cảnh ép bóng về cảnh giới của ngươi, nên người mới chơi vẫn đấu được với người đã tu lâu.', 'Chưa có ai để đấu thì thử với ba bóng mẫu. Sau mỗi lần luân hồi, tiền kiếp của ngươi cũng lên đài.']],
  ['v9', 'Bản 0.6: chuyện để kể', ['Cốt truyện mười hồi, mỗi đại cảnh giới một hồi. Lựa chọn của ngươi để lại hậu quả thật và dẫn tới sáu kết cục khác nhau lúc phi thăng.', 'Truyện ký tự chép mọi việc lớn của đời tu. Mở ở mục Tu luyện, ngay trên Nhật ký tu hành; chép ra được để gửi cho người khác đọc.', 'Kỳ ngộ có thêm ba chuỗi chuyện dài nhiều bước. Sau kết cục, ngươi có thể luân hồi: tu lại từ đầu, mang theo đạo quả của đời trước.', 'Với bản lưu cũ: những hồi đã lỡ sẽ được kể bù lần lượt, cách nhau chừng một phút rưỡi. Muốn đọc ngay thì mở Truyện ký.']],
  ['v2', 'Bản 0.2: dẫn dắt', ['Dòng Mục tiêu dưới thanh tu vi dẫn qua từng tính năng và có thưởng. Việc nào ngươi làm rồi thì nhận thưởng luôn.', 'Nút hình quyển sách ở góc trên là Cẩm nang, giải thích mọi cơ chế.']],
  ['v3', 'Bản 0.3: hơi thở và đạo lộ', ['Đột phá có xung quan: ba vòng sáng thu về, chạm đúng nhịp thì thêm tới 18% tỷ lệ.', 'Thiên kiếp có đỡ lôi: chạm đúng lúc vòng lôi quang chạm vòng vàng. Lôi kiếp nặng tay hơn trước, không đỡ thì khó qua.', 'Từ Trúc Cơ chọn đạo lộ: Kiếm, Đan, Thể hoặc Trận tu, mỗi đạo một cách tu và một cây tâm pháp.']],
  ['v4', 'Bản 0.4: bí cảnh ở Kim Đan', ['Mục Lịch luyện có Bí cảnh: mỗi chuyến chín tầng, mỗi tầng chọn một cửa, càng sâu càng lời, gục thì rơi nửa đồ đang mang.', 'Cấm chế phá bằng nhịp chạm. Cổ ngọc mang về đổi lấy bí thuật vĩnh viễn.', 'Từ Kim Đan trở lên, mỗi cảnh giới cần nhiều tu vi hơn trước để các việc mới có đất diễn.']],
  ['v7', 'Bản 0.4: tông môn ở Hợp Thể', ['Mục Động phủ có Tông môn: tự đặt tên, môn nhân cống nạp, bốn điện đường.', 'Phái đệ tử đi làm nhiệm vụ lấy danh vọng. Danh vọng đủ thì tông môn lên hạng.']],
  ['v6', 'Bản 0.4: pháp tắc ở Hóa Thần', ['Mục Nhân vật có Pháp tắc: năm pháp tắc, mỗi cái ngộ bằng một nhịp chạm riêng.', 'Chọn một pháp tắc làm chủ tu để nó phát huy trọn vẹn; đổi được tùy lúc cần đánh, cần thủ hay cần tu.']],
  ['v8', 'Bản 0.5: thế giới có người', ['Mục Nhân vật có Thiên Kiêu Bảng, mở từ Luyện Khí tầng 7: mười hai đồng đạo có tên, có tính nết, tự tu luyện và tự thách đấu nhau.', 'Tỷ thí để leo hạng, tặng lễ và luận đạo để kết giao. Kỳ ngộ giờ có cả chuyện đồng đạo ghé thăm, hỏi vay, gửi chiến thư, phục kích.']],
  ['v5', 'Bản 0.4: môn hạ ở Nguyên Anh', ['Mục Động phủ có Môn hạ: phân thân của ngươi chọn một việc, và ngươi thu được đệ tử.', 'Mỗi đệ tử có linh căn, tính nết, sở trường. Giao việc cho chúng, vắng mặt chúng vẫn làm.']]];
function enter(resume) {
  S = TD.S; $('#creator').classList.remove('on'); introHide(); $('#h-name').textContent = S.name; Scene.aura = auraOf(); Scene.path = S.path;
  $('#h-fr').innerHTML = TD.fruitInfo().map(f => `<i class="fr-n ${f.id}" title="Đạo quả ${esc(f.name)}">${frIc(f.id, 13)}</i>`).join('');   // dấu ấn nhỏ cạnh đạo hiệu: đời này mang những quả nào
  if (!TABS.find(x => x[0] === tab && S.stage >= x[2])) tab = 'tu';
  Scene.active = true; Scene.resize(); Scene.setRealm(TD.stageInfo(S.stage).r);
  if (resume) { const dt = (Date.now() - (S.last || Date.now())) / 1000; if (dt > 5) { const sum = TD.offline(dt); if (dt > 90) offlineSheet(sum); } }
  lastT = Date.now(); logSeen = -1; renderTabs(); draw();
  const news = NEWS.filter(n => !S.flags[n[0]]); NEWS.forEach(n => { S.flags[n[0]] = 1; });
  if (!S.tut && S.stage === 0 && S.stat.perfect < 3) { coach.step = 0; setTimeout(coachShow, 450); }
  else { S.tut = 1; if (coach.on) coachEnd(); }
  if (news.length && S.stat.play > 60) queueSheet(`<p class="kick">Cập nhật</p><h2>Có gì mới</h2>${news.map(n => `<h4>${n[1]}</h4><ul class="sum">${n[2].map(x => `<li>${x}</li>`).join('')}</ul>`).join('')}<button class="seal" data-act="close"><b>Đã rõ</b></button>${news.some(n => n[0] === 'v14') && S.st.end ? '<button class="line c" data-act="endView">Xem lại kết cục và đạo quả của đời này</button>' : ''}${news.some(n => n[0] === 'v13') ? '<button class="line c" data-act="cmReplay">Xem truyện mở đầu</button>' : ''}${news.some(n => n[0] === 'v11') && (Sfx.on.fx || Sfx.on.music) ? '<button class="line c" data-act="sndOff">Tắt tiếng</button>' : ''}`);
  if (!S.st.f.fw && TD.fruitInfo().length) { const fresh = S.stat.play < 30; S.st.f.fw = 1; if (frSheet(fresh ? 'wake' : 'new') && fresh) setTimeout(() => Sfx.play('fruit'), 350); }   // đời có đạo quả: màn thức tỉnh lúc mở đầu; bản lưu đang dở đời thì báo một lần rằng quả đã đổi khác
  if (S.stage >= 9 && !S.path) queueSheet(pathHtml());
  takeInbox();
  { const ai = TD.achInfo(); if (ai.old) { toast(`Đã ghi nhận ${ai.old} thành tựu từ những gì ngươi làm trước đây.`); TD.achSeen(); save(); } }
}
function loop() {
  if (!S || !S.created) return;
  if (cm.on) { lastT = Date.now(); return; }   // đang xem truyện mở đầu: thời gian trong game đứng yên
  const now = Date.now(), dt = (now - lastT) / 1000; lastT = now; if (dt <= 0) return;
  if (dt > 5) { const sum = TD.offline(dt); if (dt > 120) offlineSheet(sum); Scene.setRealm(TD.stageInfo(S.stage).r); renderTabs(); draw(); return; }
  TD.tick(dt, false); if (!maybeStory() && !maybePet()) maybeEvent(); refresh();
}
function boot(hot) {
  grabHash();
  let data = null;
  if (hot && hot.save && hot.save.created) data = hot.save;
  else { try { const raw = localStorage.getItem(KEY); if (raw) data = JSON.parse(raw); } catch (e) { data = null; } }
  TD.load(data); S = TD.S; bootAt = S.savedAt || 0;
  TD.hook.up = r => { buzz([24, 36, 30]); Scene.breakFx(false); Scene.setRealm(r.r); renderTabs(); toast(`Đột phá: ${r.name.full}.`); draw(); unlockSheet(S.stage); };
  TD.hook.mis = txt => { toast(txt); };
  TD.hook.rank = () => { Scene.breakFx(false); };
  TD.hook.ach = a => { Sfx.play('ach'); toast(`Thành tựu: ${a.t}. Minh ngộ +${a.ins}%.` + (a.title ? ` Có danh hiệu «${a.title}».` : '')); refresh(); };
  TD.hook.lt = (kind, v) => {   // thú vừa làm gì đó: cho nó cử động trên cảnh và nhắc lại dòng nhật ký vừa ghi
    petSync(); const last = S.log.length ? S.log[S.log.length - 1].x : '';
    if (kind === 'gift') petFx('gift'); else if (kind === 'bond') { petFx('love'); if (v >= 30) Scene.breakFx(false); }
    if (last && !kiepOn) toast(last);
  };
  TD.hook.fight = r => { if (!r || r.err) return; lastFight = r; Scene.fight(r); const fb = $('#fbox'); if (tab === 'hunt' && fb) fb.innerHTML = fightHtml(r); };
  Scene.resize();
  if (S.created) { if (!S.st.f.cm && S.stat.play < 2 && S.stage === 0 && Array.isArray(S.th.names)) cmAfterGo(true); else enter(true); }   // nhập đạo rồi nhưng tắt máy giữa truyện: kể nốt
  else { crRender(); introShow(); cmIntro(); }
  setInterval(loop, 250); setInterval(save, 10000);
  window.addEventListener('resize', () => { Scene.resize(); Intro.resize(); if (coach.on) coachShow(); if (cm.on) cmSize(); });
  window.addEventListener('hashchange', () => { grabHash(); if (S && S.created) { takeInbox(); refresh(); } else inboxNote(); });
  if (window.ResizeObserver) new ResizeObserver(() => Scene.resize()).observe($('#scene'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); cloudPush(true); } else loop(); });
  window.addEventListener('pagehide', save);
  cloudInit();
}
const hot = window.claude && window.claude.hot;
if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => ({save: S && S.created ? TD.dump() : null}));
if (hot && typeof hot.ready === 'function') hot.ready(boot); else boot((hot && hot.data) || {});
})();
