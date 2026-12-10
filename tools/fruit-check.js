// Kiểm tra các luật của bản 0.11 («đạo quả») trong Node, không cần trình duyệt:
// sáu đạo quả, mỗi quả một cơ chế riêng; bậc 1 tới 3 khi gặp lại kết cục cũ; đời đầu không đổi gì; bậc 1 không yếu hơn bản 0.10; bản lưu cũ nạp vào không hỏng.
// Dùng: node tools/fruit-check.js core.js
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || 'core.js', 'utf8');
const mk = () => { const ctx = {console, Date, Math, JSON}; vm.createContext(ctx); vm.runInContext(src + ';globalThis.TD = TD;', ctx); return ctx.TD; };
let n = 0, bad = 0;
const ok = (c, msg) => { n++; if (!c) { bad++; console.log('SAI: ' + msg); } };
const eq = (a, b, msg) => ok(a === b, `${msg} (được ${JSON.stringify(a)}, chờ ${JSON.stringify(b)})`);
const near = (a, b, msg, tol) => ok(Math.abs(a - b) <= (tol == null ? 1e-9 : tol) * Math.max(1, Math.abs(b)), `${msg} (được ${a}, chờ ${b})`);
const PAST = [{n: 1, name: 'Lâm Thanh', g: 2, path: 'kiem', age: 900, end: 'den', rank: 3, sect: ''}, {n: 2, name: 'Tạ Vân', g: 3, path: 'dan', age: 1200, end: 'tat', rank: 1, sect: ''}];
// một đời mới với các đạo quả cho trước. fr: {den: 1, tat: 2} = Tĩnh tâm bậc 1, Vô lộ bậc 2. Linh căn và tư chất cố định để so được giữa hai đời
function born(fr, o) {
  o = o || {}; const TD = mk(); TD.load(null); let S = TD.S; const keys = Object.keys(fr || {});
  if (o.lives != null || keys.length) { S.meta.lives = o.lives != null ? o.lives : 1; for (const k of keys) { S.meta.fruit[k] = 1; S.meta.ends[k] = fr[k]; } S.meta.past = PAST.slice(0, Math.max(1, Math.min(2, S.meta.lives))); }
  S.rerolls = 9999; do { TD.rollChar(); } while (S.root.g !== 2 || S.root.els.join() !== [...S.root.els].sort().join());
  S.root = {g: 2, els: ['moc', 'thuy'], v: null}; S.attr = {ngo: 5, van: 5, cot: 5}; TD.begin(o.name || 'Thử'); S = TD.S; S.evT = 1e9; S.st.cd = 1e12; S.stage = o.stage | 0;
  return TD;
}
const fi = (TD, k) => TD.fruitInfo().find(f => f.id === k);

/* 1. Đời đầu: không có quả nào, mọi thứ như bản 0.10 */
{ const TD = born(null), S = TD.S;
  eq(TD.fruitInfo().length, 0, 'đời đầu không có đạo quả'); eq(TD.fruitChips().length, 0, 'đời đầu không có thẻ đạo quả'); eq(TD.tapState().n, 5, 'đời đầu: năm hơi mới nhập định');
  eq(S.stones, 20, 'đời đầu khởi đầu với 20 linh thạch'); eq(S.pills.tk, 0, 'đời đầu không có sẵn Tụ Khí Đan');
  S.stage = 12; S.tu = TD.stageInfo(12).need; const b = TD.breakInfo(); eq(b.strikes, 3, 'đời đầu: kiếp Kim Đan ba đạo'); ok(!b.full && !b.sure, 'đời đầu: không có dấu Vô lộ hay Tĩnh tâm trên thông tin đột phá');
  S.stage = 7; S.tu = TD.stageInfo(7).need; ok(TD.breakInfo().chance < 1 || S.attr.ngo > 9, 'đời đầu: tiểu cảnh giới vẫn có thể hỏng'); ok(!TD.breakInfo().sure, 'đời đầu: không miễn xung quan');
  eq(TD.alchChance(3) < 1, true, 'đời đầu: luyện đan vẫn có thể hỏng');
  const mi = TD.metaInfo(); eq(mi.fruits.length, 0, 'đời đầu: metaInfo không có quả'); eq(mi.ends.length, 6, 'vẫn đủ sáu kết cục');
  for (const e of mi.ends) { ok(typeof e.fd === 'string' && e.fd.length > 20, `kết cục ${e.id}: có lời tả đạo quả`); ok(Array.isArray(e.lines) && e.lines.length >= 2, `kết cục ${e.id}: đạo quả có từ hai dòng tác dụng`); }
}

/* 2. Tĩnh tâm (giữ đèn): nhập định sau bốn hơi, tiểu cảnh giới không hỏng, tu luyện theo bậc */
{ const A = born(null, {lives: 1}), B = born({den: 1}), C = born({den: 2}), D = born({den: 3}), E = born({den: 7});
  near(B.rate() / A.rate(), 1.1, 'Tĩnh tâm bậc 1: tu luyện ×1,10 (như bản 0.10)'); near(C.rate() / A.rate(), 1.18, 'Tĩnh tâm bậc 2: ×1,18'); near(D.rate() / A.rate(), 1.26, 'Tĩnh tâm bậc 3: ×1,26'); near(E.rate() / A.rate(), 1.26, 'gặp lại bảy lần vẫn chỉ là bậc 3');
  eq(fi(B, 'den').lv, 1, 'bậc 1'); eq(fi(C, 'den').lv, 2, 'bậc 2'); eq(fi(E, 'den').lv, 3, 'bậc tối đa là 3');
  eq(B.tapState().n, 4, 'Tĩnh tâm: bốn hơi là nhập định');
  const S = B.S; let zen = 0; for (let i = 1; i <= 8; i++) { B.tick(3.2, false); B.tap('perfect', i - 1); if (B.tapState().zen) zen++; if (i === 3) eq(B.tapState().pips, 3, 'ba hơi: ba chấm sáng'); if (i === 4) { ok(B.tapState().zen, 'hơi thứ tư: nhập định'); eq(B.tapState().pips, 0, 'nhập định xong chuỗi chấm về không'); } }
  eq(zen, 2, 'tám hơi giữ nhịp: nhập định hai lần'); eq(S.stat.zen, 2, 'sổ ghi hai lần nhập định');
  { const X = born(null, {lives: 1}); let z = 0; for (let i = 1; i <= 8; i++) { X.tick(3.2, false); X.tap('perfect', i - 1); if (X.tapState().zen) z++; } eq(z, 1, 'không có Tĩnh tâm: tám hơi chỉ nhập định một lần'); }
  S.stage = 7; S.tu = B.stageInfo(7).need; S.attr.ngo = 1; S.insight = -20; let b = B.breakInfo(); eq(b.chance, 1, 'Tĩnh tâm: tiểu cảnh giới chắc chắn thành dù ngộ tính thấp, tâm ma nặng'); ok(b.sure, 'Tĩnh tâm: báo cho giao diện biết khỏi xung quan');
  let fails = 0; for (let i = 0; i < 300; i++) { S.stage = 7; S.tu = B.stageInfo(7).need; const r = B.tryBreak(true); if (!r || !r.ok) fails++; } eq(fails, 0, 'Tĩnh tâm: 300 lần tự đột phá tiểu cảnh giới, không lần nào hỏng');
  S.stage = 8; S.tu = B.stageInfo(8).need; b = B.breakInfo(); ok(b.major && !b.sure && b.chance < 1, 'Tĩnh tâm không đụng tới đại cảnh giới (Luyện Khí lên Trúc Cơ vẫn phải xung quan)');
  S.stage = 7; S.tu = B.stageInfo(7).need; S.pcReady = true; S.insight = 12; { const r = B.tryBreak(false, 0); ok(r && r.ok && S.pcReady && S.insight === 12, 'Tĩnh tâm: đột phá tiểu cảnh giới không làm uổng Phá Cảnh Đan đã uống và minh ngộ đang có'); }
  { const X = born(null, {lives: 1}), T = X.S; T.stage = 7; T.tu = X.stageInfo(7).need; T.pcReady = true; T.insight = 12; X.tryBreak(false, 1); ok(!T.pcReady && T.insight === 0, 'không có Tĩnh tâm: đột phá vẫn dùng hết dược lực và minh ngộ như cũ'); }
}

/* 3. Nhân duyên (về lại nhân gian): hành trang, người bên suối, hảo cảm sẵn, lễ vật, tu luyện theo số người thân */
{ for (const [L, kit, pills, rel, gift, tu] of [[1, 200, 2, 15, 1.25, 0.01], [2, 400, 3, 25, 1.5, 0.015], [3, 600, 4, 35, 1.75, 0.02]]) {
    const TD = born({ve: L}), S = TD.S;
    eq(S.stones, 20 + kit, `Nhân duyên bậc ${L}: người làng góp ${kit} linh thạch`); eq(S.pills.tk, pills, `Nhân duyên bậc ${L}: ${pills} viên Tụ Khí Đan`);
    ok(S.log.some(l => /cả làng ra tiễn/.test(l.x)), 'nhật ký có dòng người làng ra tiễn');
    S.evPending = true; const ev = TD.nextEvent(); eq(ev.title, 'Người rửa kiếm bên suối', 'kỳ ngộ đầu đời vẫn là người rửa kiếm'); ok(/như vừa gặp lại người quen cũ/.test(ev.text), 'có Nhân duyên: người bên suối nhận ra ngươi');
    const out = TD.chooseEvent(L - 1); ok(/tri kỷ/.test(typeof out === 'string' ? out : out.text || JSON.stringify(out)), `chọn cách nào (${L}) cũng thành tri kỷ`);
    eq(S.th.seed.rel, 60, 'người bên suối được gieo 60 hảo cảm'); ok(S.ck.some(e => e.k === 'ch' && /tri kỷ/.test(e.v[0])), 'truyện ký chép việc kết tri kỷ bên suối');
    S.stage = 6; TD.tick(1, false); const hi = TD.thInfo(), met = hi.list.find(x => x.id === 'n12');
    eq(met.tier, 'tri kỷ', 'lên bảng: người bên suối đã là tri kỷ'); ok(met.met, 'có dấu «gặp bên suối»');
    const others = S.th.npcs.filter(x => x.id !== 'n12'); ok(others.every(x => x.rel === rel), `mười một người còn lại có sẵn ${rel} hảo cảm`);
    eq(S.st.f.tk, 1, 'đã tính một tri kỷ cho truyện ký');
    { const keep = S.th.npcs.map(x => x.rel); S.th.npcs.forEach(x => { x.rel = 0; }); const r0 = TD.rate();   // không ai thân: mốc để so
      S.th.npcs.forEach((x, i) => { x.rel = i < 5 ? 30 : 0; }); near(TD.rate() / r0, 1 + tu * 5, `năm đạo hữu: tu luyện +${100 * tu * 5}%`);
      S.th.npcs.forEach((x, i) => { x.rel = i < 5 ? 30 : i < 7 ? 80 : 24; }); near(TD.rate() / r0, 1 + tu * 7, 'tri kỷ cũng tính, 24 hảo cảm thì chưa');
      S.th.npcs.forEach(x => { x.rel = 100; }); near(TD.rate() / r0, 1 + tu * 12, `cả mười hai người: +${100 * tu * 12}%`);
      S.th.npcs.forEach((x, i) => { x.rel = keep[i]; }); }
    const g = S.th.npcs.find(y => y.id === 'n2'); g.rel = 0; g.tr = 'chinh'; S.stones = 1e9; const r = TD.thGift('n2'); eq(r.d, Math.max(1, Math.round(8 * gift)), `lễ vật hiệu nghiệm ×${gift}`);
    ok(TD.fruitChips().some(c => /^Nhân duyên \d+ người: tu luyện \+/.test(c)), 'có thẻ Nhân duyên ở mục Tu luyện');
  }
  { const TD = born({ve: 1}), S = TD.S; S.stage = 6; TD.tick(1, false); const x = S.th.npcs[0]; x.rel = 20; x.tr = 'chinh'; S.stones = 1e9; const r = TD.thGift(x.id); eq(r.tier, 'đạo hữu', 'tặng lễ lên đạo hữu'); eq(r.duyen, '1%', 'báo cho giao diện: Nhân duyên thêm 1% tu luyện'); }
  { const TD = born(null, {lives: 1}), S = TD.S; S.evPending = true; const ev = TD.nextEvent(); ok(!/người quen cũ/.test(ev.text), 'không có Nhân duyên: người bên suối không nhận ra'); TD.chooseEvent(1); eq(S.th.seed.rel, 15, 'không có Nhân duyên: rủ đi chung vẫn là 15 hảo cảm'); }
}

/* 4. Tiên hỏa (độc chiếm tiên hỏa): thiêu trước, lò đan không hỏng, công kích và sinh mệnh theo bậc */
{ const A = born(null, {lives: 1, stage: 10}), B = born({doat: 1}, {stage: 10}), C = born({doat: 2}, {stage: 10}), D = born({doat: 3}, {stage: 10});
  near(B.stats().atk / A.stats().atk, 1.12, 'Tiên hỏa bậc 1: công kích ×1,12 (như bản 0.10)'); near(B.stats().hp / A.stats().hp, 1.12, 'sinh mệnh ×1,12'); near(C.stats().atk / A.stats().atk, 1.2, 'bậc 2: ×1,20'); near(D.stats().hp / A.stats().hp, 1.28, 'bậc 3: ×1,28');
  eq(B.alchChance(0), 1, 'Tiên hỏa: lò đan không còn hỏng mẻ'); ok(A.alchChance(0) < 1, 'không có Tiên hỏa: lò vẫn có thể hỏng');
  const S = B.S; S.zone = 0; S.hpf = 1; const r = B.hunt('mob'); eq(r.fire, 0.3, 'săn yêu thú: thiêu trước 30%'); S.hpf = 1; S.kills[0] = 99; const rb = B.hunt('boss'); eq(rb.fire, 0.12, 'thủ lĩnh: thiêu trước 12%');
  A.S.zone = 0; A.S.hpf = 1; eq(A.hunt('mob').fire, 0, 'không có Tiên hỏa: không thiêu');
  // đối thủ đúng bằng sức mình: có tiên hỏa thì mất ít sinh mệnh hơn hẳn
  { const ps = B.stats(), t1 = B.thProbe(ps.hp * 3, ps.atk * 0.3), a = A.stats(), t0 = A.thProbe(a.hp * 3, a.atk * 0.3); ok(t1 < t0 * 0.95, `ước lượng thiệt hại khi tỷ thí có tính tiên hỏa (${t1.toFixed(3)} so với ${t0.toFixed(3)})`); }
  ok(B.threat('mob', 0) <= A.threat('mob', 0), 'ước lượng thiệt hại khi săn có tính tiên hỏa');
}

/* 5. Tri âm (thay nhau giữ đèn): luận đạo, tri kỷ canh lò lúc vắng mặt, ba người hộ đạo */
{ const A = born(null, {lives: 1, stage: 6}), B = born({dong: 1}, {stage: 6}), C = born({dong: 3}, {stage: 6});
  for (const TD of [A, B, C]) { TD.tick(1, false); const S = TD.S; S.th.npcs.forEach((x, i) => { x.rel = i < 4 ? 70 : 30; x.x = S.stage + 0.5; x.cdT = 0; }); S.th.tk = 0; S.th.tkT = 0; }
  eq(A.thInfo().tkMax, 2, 'không có Tri âm: trữ 2 buổi'); eq(B.thInfo().tkMax, 3, 'Tri âm: trữ 3 buổi');
  A.tick(600, false); B.tick(600, false); eq(A.S.th.tk, 1, 'không có Tri âm: 10 phút hồi một buổi'); eq(B.S.th.tk, 2, 'Tri âm: 10 phút hồi hai buổi');
  { const g = (TD, id) => { const S = TD.S; S.tu = 0; S.th.tk = 1; const n = S.th.npcs.find(x => x.id === id); n.cdT = 0; n.x = S.stage + 0.5; S.tu = 0; const r0 = TD.rate(), r = TD.thTalk(id); return r.tu / r0; };
    const a = g(A, 'n5'), b = g(B, 'n5'), c = g(C, 'n5'); near(b / a, 3, 'Tri âm bậc 1: mỗi buổi luận đạo gấp ba tu vi', 0.02); near(c / a, 4, 'Tri âm bậc 3: gấp bốn', 0.02); ok(b / a >= 1.5, 'không yếu hơn bản 0.10 (gấp rưỡi)'); }
  eq(A.thInfo().soul, 2, 'không có Tri âm: hai tri kỷ hộ đạo'); eq(B.thInfo().soul, 3, 'Tri âm: ba tri kỷ hộ đạo');
  near(B.rate(true) / B.rate(false), 1.3, 'Tri âm: vắng mặt có ba tri kỷ canh lò, tu luyện +30%'); near(A.rate(true) / A.rate(false), 1, 'không có Tri âm: vắng mặt không thêm gì');
  B.S.th.npcs.forEach((x, i) => { x.rel = i < 1 ? 70 : 30; }); near(B.rate(true) / B.rate(false), 1.1, 'một tri kỷ: +10%');
  B.S.th.npcs.forEach(x => { x.rel = 70; }); near(B.rate(true) / B.rate(false), 1.3, 'mười hai tri kỷ vẫn chỉ tính ba');
  const sum = B.offline(3600); eq(sum.tri, 3, 'bảng xuất quan ghi ba tri kỷ canh lò'); ok(A.offline(3600).tri == null, 'không có Tri âm: bảng xuất quan không có dòng ấy');
  { const X = born({dong: 1}, {stage: 3}); near(X.rate(true) / X.rate(false), 1, 'chưa có Thiên Kiêu Bảng thì chưa ai canh lò'); }
}

/* 6. Vô lộ (dập đèn): nửa số đạo lôi, lôi ấn */
{ const A = born(null, {lives: 1}), B = born({tat: 1}), C = born({tat: 2}), D = born({tat: 3});
  near(B.rate() / A.rate(), 1.04, 'Vô lộ bậc 1: ấn đầu có sẵn, tu luyện ×1,04'); near(C.rate() / A.rate(), 1.06, 'bậc 2: ×1,06'); near(D.rate() / A.rate(), 1.08, 'bậc 3: ×1,08');
  near(B.stats().atk / A.stats().atk, 1.04, 'lôi ấn cũng cộng công kích'); near(B.stats().hp / A.stats().hp, 1, 'lôi ấn không cộng sinh mệnh');
  const want = {12: [3, 2], 16: [4, 2], 20: [5, 3], 24: [6, 3], 28: [7, 4], 32: [8, 4], 36: [9, 5], 37: [9, 5]};
  for (const st in want) { for (const [TD, i] of [[A, 0], [B, 1]]) { const S = TD.S; S.stage = +st; S.tu = TD.stageInfo(+st).need; S.kiep = null; const b = TD.breakInfo(); if (b.type === 'kiep') eq(b.strikes, want[st][i], `tiểu cảnh giới ${st}: ${i ? 'có' : 'không có'} Vô lộ thì ${want[st][i]} đạo lôi`); if (i && b.type === 'kiep') eq(b.full, want[st][0], 'và báo số đạo lẽ ra phải chịu'); } }
  { const S = A.S; S.stage = 12; const d0 = (() => { S.tu = A.stageInfo(12).need; S.hpf = 1; const k = A.kiepStart(); const d = k.dmg; S.kiep = null; return d; })(); const T = B.S; T.stage = 12; T.tu = B.stageInfo(12).need; T.hpf = 1; const k = B.kiepStart(); near(k.dmg / d0, 0.9 * (B.stats().hp / A.stats().hp), 'mỗi đạo nhẹ đi 10% (như bản 0.10)', 0.001); eq(k.n, 2, 'kiếp Kim Đan còn hai đạo'); eq(k.full, 3, 'nhớ số đạo gốc');
    T.hpf = 1e6; let r = B.kiepStrike(2); ok(!r.done, 'đạo một chưa xong'); T.hpf = 1e6; r = B.kiepStrike(2); ok(r.done, 'đạo hai là xong kiếp'); eq(r.an, 2, 'vượt kiếp: giữ lôi ấn thứ hai'); near(r.anPct, 0.08, 'hai ấn bậc 1: +8%'); eq(T.stage, 13, 'đã vào Kim Đan'); eq(T.loiSeen[1], 3, 'lôi văn vẫn ghi đủ ba đạo cho Thể tu');
    ok(T.log.some(l => /lôi ấn thứ 2/.test(l.x)), 'nhật ký có dòng lôi ấn thứ hai'); ok(B.fruitChips().includes('Lôi ấn ×2: tu luyện +8%'), 'thẻ Lôi ấn ×2 ở mục Tu luyện'); ok(/Đang giữ 2 lôi ấn/.test(fi(B, 'tat').now), 'thẻ đạo quả ghi đang giữ hai ấn');
    T.hpf = 1; }
  { const TD = born({tat: 1}), S = TD.S; S.stage = 37; S.tu = TD.stageInfo(37).need; S.hpf = 1; for (let i = 1; i <= 9; i++) S.st.seen[i] = 1; const k = TD.kiepStart(); eq(k.n, 5, 'kiếp cuối: năm đạo'); let r; for (let i = 0; i < 5; i++) { S.hpf = 1e6; r = TD.kiepStrike(2); } ok(r.done && S.ascended, 'phi thăng'); ok(!S.log.some(l => /lôi ấn thứ/.test(l.x)), 'phi thăng rồi thì không còn báo lôi ấn'); }
}

/* 7. Vạn đăng: mỗi kết cục một ngọn đèn, hạt lửa tiền kiếp ở mỗi đại cảnh giới */
{ const A = born(null, {lives: 2, stage: 10}), B = born({van: 1}, {lives: 2, stage: 10}), C = born({van: 1, den: 1, ve: 1}, {lives: 2, stage: 10}), D = born({van: 3, den: 1, ve: 1, doat: 1, dong: 1, tat: 1}, {lives: 2, stage: 10});
  near(B.rate() / A.rate(), 1.1, 'Vạn đăng một mình: tính hai ngọn đèn, ×1,10 (như bản 0.10)'); near(B.stats().atk / A.stats().atk, 1.1, 'công kích ×1,10'); near(B.stats().hp / A.stats().hp, 1.1, 'sinh mệnh ×1,10');
  near(C.stats().hp / A.stats().hp, 1.15, 'ba kết cục: ba ngọn đèn, sinh mệnh ×1,15'); near(D.stats().hp / A.stats().hp, 1.42 * 1.12, 'sáu kết cục, Vạn đăng bậc 3: ×1,42 (nhân thêm Tiên hỏa ×1,12)');
  ok(/Đang sáng 6 ngọn đèn/.test(fi(D, 'van').now), 'thẻ ghi sáu ngọn đèn'); ok(D.fruitChips().some(c => /^Vạn đăng 6 ngọn: tu luyện \+42%$/.test(c)), 'thẻ Vạn đăng ở mục Tu luyện');
  const S = B.S; S.stage = 8; S.tu = B.stageInfo(8).need; S.pcReady = true; S.insight = 30; S.pity = 9; const g0 = S.gear.w || S.gear.a || S.gear.c, r = B.tryBreak(false, 0.5); ok(r && r.ok && r.major, 'lên Trúc Cơ'); ok(r.lamp && r.lamp.tu > 0 && typeof r.lamp.gear === 'string', 'Vạn đăng: bậc đá mới trả lại hạt lửa (tu vi và pháp bảo)');
  { const now = B.rate() * 180; ok(r.lamp.tu <= now * 1.0001 && r.lamp.tu >= now / 1.8, `hạt lửa bằng ba phút tu luyện ở cảnh giới mới, tính trước khi đeo món pháp bảo vừa nhận (được ${r.lamp.tu}, ba phút lúc này là ${now})`); } ok(PAST.slice(0, 2).some(p => p.name === r.lamp.who), 'hạt lửa mang tên một tiền kiếp'); ok(S.gear.w || S.gear.a || S.gear.c || g0, 'pháp bảo đã vào tay'); ok(S.log.some(l => /hạt lửa đang chờ/.test(l.x)), 'nhật ký chép hạt lửa');
  const T = A.S; T.stage = 8; T.tu = A.stageInfo(8).need; T.pcReady = true; T.insight = 30; T.pity = 9; const ra = A.tryBreak(false, 0.5); ok(ra && ra.ok && !ra.lamp, 'không có Vạn đăng: không có hạt lửa');
  S.stage = 9; S.tu = B.stageInfo(9).need; const rm = B.tryBreak(false, 1); ok(rm && rm.ok && !rm.lamp, 'tiểu cảnh giới không có hạt lửa');
}

/* 8. Bậc và thời điểm: quả hái ở đời này chưa có tác dụng ngay; gặp lại kết cục cũ thì đời sau chín thêm */
{ const TD = born({den: 1}), S = TD.S, m = S.meta;
  eq(fi(TD, 'den').lv, 1, 'đang mang Tĩnh tâm bậc 1');
  m.ends.den = 2; S.st.end = 'den';   // đời này lại kết thúc bằng «giữ đèn»
  eq(fi(TD, 'den').lv, 1, 'kết cục vừa xong chưa làm quả chín ngay trong đời này'); const mi = TD.metaInfo(), nf = mi.nextFruits.find(f => f.id === 'den'); eq(nf.lv, 2, 'đời sau: bậc 2'); eq(nf.was, 1, 'đang là bậc 1'); ok(/\+18%/.test(nf.fd), 'lời tả ghi con số của bậc 2');
  const e = TD.endingInfo(false); ok(e && e.card && e.grew, 'bảng kết cục báo quả chín thêm'); eq(e.card.lv, 2, 'thẻ ở bậc 2'); eq(e.card.was, 1, 'từ bậc 1');
  const r = TD.reincarnate(); ok(r.ok, 'luân hồi'); TD.rollChar(); TD.begin('Đời Ba'); eq(fi(TD, 'den').lv, 2, 'sang đời sau: Tĩnh tâm bậc 2'); ok(TD.S.log.some(l => /Đạo quả tiền kiếp thức tỉnh: Tĩnh tâm bậc 2/.test(l.x)), 'nhật ký đầu đời nhắc đạo quả thức tỉnh');
}
{ const TD = born(null), S = TD.S, m = S.meta;   // đời đầu, vừa tới kết cục «dập đèn»
  m.ends.tat = 1; m.fruit.tat = m.lives + 1; S.st.end = 'tat';
  eq(TD.fruitInfo().length, 0, 'quả vừa hái chưa có tác dụng trong chính đời ấy'); const e = TD.endingInfo(true); eq(e.card.was, 0, 'quả mới'); eq(e.card.lv, 1, 'bậc 1'); ok(e.grew, 'tính là có thêm'); ok(e.card.lines.some(x => /một nửa số đạo lôi/.test(x)), 'thẻ Vô lộ ghi nửa số đạo lôi'); ok(e.card.lines.some(x => /lôi ấn/.test(x)), 'và lôi ấn');
  ok(!/giảm 10% ở mọi đời sau\.$/.test(e.fd) || e.card.lines.length >= 3, 'không còn là một dòng «giảm 10%»');
  const mi = TD.metaInfo(); eq(mi.nextFruits.length, 1, 'bảng luân hồi có một quả'); eq(mi.nextFruits[0].name, 'Vô lộ', 'là Vô lộ'); eq(mi.fruits.length, 0, 'đời này chưa mang quả nào');
  TD.reincarnate(); TD.rollChar(); TD.begin('Đời Hai'); eq(TD.fruitInfo().length, 1, 'đời hai mang Vô lộ'); eq(TD.metaInfo().fruits.join(), 'Vô lộ', 'màn tạo nhân vật ghi tên quả');
}
{ const TD = born({den: 3}), S = TD.S; S.meta.ends.den = 4; S.st.end = 'den'; const e = TD.endingInfo(false); ok(!e.grew && e.card.lv === 3 && e.card.was === 3, 'quả đã bậc 3 thì gặp lại không chín thêm nữa'); }

/* 9. Sáu quả cùng lúc: không quả nào dẫm lên quả nào, lời tả đủ */
{ const TD = born({den: 1, ve: 1, doat: 1, dong: 1, tat: 1, van: 1}, {lives: 3}), A = born(null, {lives: 3});
  const f = TD.fruitInfo(); eq(f.map(x => x.id).join(), 'den,ve,doat,dong,tat,van', 'đủ sáu quả, đúng thứ tự'); eq(f.map(x => x.name).join(), 'Tĩnh tâm,Nhân duyên,Tiên hỏa,Tri âm,Vô lộ,Vạn đăng', 'đúng tên');
  for (const x of f) { ok(x.lore && x.lore.length > 30, `${x.name}: có lời dẫn`); ok(x.lines.length >= 2 && x.lines.every(l => l.length > 10 && /\.$/.test(l)), `${x.name}: các dòng tác dụng trọn câu`); ok(x.end && x.lv === 1, `${x.name}: có tên kết cục và bậc`); ok(!/undefined|NaN/.test(JSON.stringify(x)), `${x.name}: không lọt chữ undefined hay NaN`); }
  near(TD.rate() / A.rate(), 1.1 * 1.3 * 1.04, 'tu luyện: Tĩnh tâm × Vạn đăng sáu ngọn × một lôi ấn'); near(TD.stats().atk / A.stats().atk, 1.12 * 1.3 * 1.04, 'công kích: Tiên hỏa × Vạn đăng × lôi ấn'); near(TD.stats().hp / A.stats().hp, 1.12 * 1.3, 'sinh mệnh: Tiên hỏa × Vạn đăng');
  const d = JSON.parse(JSON.stringify(TD.dump())); const X = mk(); X.load(d); eq(X.fruitInfo().length, 6, 'lưu rồi nạp lại vẫn đủ sáu quả'); near(X.rate(), TD.rate(), 'và tốc độ tu luyện không đổi');
}

/* 10. Bản lưu của bản 0.10 đang ở đời hai với Tĩnh tâm: nạp vào không hỏng, không yếu đi */
{ const TD = mk(); TD.load(null); const S = TD.S; S.meta.lives = 1; S.meta.fruit = {den: 1}; S.meta.ends = {den: 1}; S.rerolls = 99; TD.rollChar(); TD.begin('Cũ'); const d = JSON.parse(JSON.stringify(TD.dump()));
  delete d.st.f.fw; const X = mk(); X.load(d); eq(X.fruitInfo().length, 1, 'bản lưu cũ: Tĩnh tâm còn đó'); ok(X.rate() > 0 && X.breakInfo().chance === 1, 'và đã có tác dụng mới'); X.tick(30, false); ok(X.S.tu > 0, 'chạy tiếp được'); }

console.log(bad ? `HỎNG: ${bad}/${n} phép thử sai.` : `Ổn: ${n} phép thử về đạo quả đều qua.`);
process.exit(bad ? 1 : 0);
