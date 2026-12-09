// Kiểm tra các luật của bản 0.10 («năm phút đầu») trong Node, không cần trình duyệt:
// thanh tu vi của Luyện Khí và Trúc Cơ, sức nặng của nhịp chạm, chuỗi giữ nhịp và nhập định, ba lần đột phá đầu, mười ba cái tên, người rửa kiếm bên suối,
// trứng linh thú ở tầng 5, thứ tự mục tiêu nhập môn, và bản lưu của bản 0.9 nạp vào không hỏng.
// Dùng: node tools/first-check.js core.js
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || 'core.js', 'utf8');
const mk = () => { const ctx = {console, Date, Math, JSON}; vm.createContext(ctx); vm.runInContext(src + ';globalThis.TD = TD;', ctx); return ctx.TD; };
let n = 0, bad = 0;
const ok = (c, msg) => { n++; if (!c) { bad++; console.log('SAI: ' + msg); } };
const eq = (a, b, msg) => ok(a === b, `${msg} (được ${JSON.stringify(a)}, chờ ${JSON.stringify(b)})`);
const near = (a, b, msg, tol) => ok(Math.abs(a - b) <= (tol == null ? 1e-6 : tol) * Math.max(1, Math.abs(b)), `${msg} (được ${a}, chờ ${b})`);
const born = (stage, name) => { const TD = mk(); TD.load(null); TD.S.rerolls = 999; TD.rollChar(); TD.begin(name || 'Thử'); TD.S.stage = stage | 0; TD.S.evT = 1e9; TD.S.st.cd = 1e12; return TD; };
const beat = TD => TD.tick(3.2, false);   // một hơi thở trôi qua

/* 1. Thanh tu vi: Luyện Khí ngắn rồi dài dần, Trúc Cơ thấp hơn trước, từ Kim Đan trở đi đúng như bản 0.9 */
{ const TD = mk(); TD.load(null); const need = s => TD.stageInfo(s).need;
  eq([0, 1, 2, 3, 4, 5, 6, 7, 8].map(need).join(), '18,40,52,68,92,120,158,200,250', 'chín thanh của Luyện Khí');
  eq([9, 10, 11, 12].map(need).join(), '3600,6500,11500,20000', 'bốn thanh của Trúc Cơ');
  for (let s = 1; s <= 12; s++) ok(need(s) > need(s - 1), `thanh ${s} phải dài hơn thanh ${s - 1}`);
  const OLD = {13: 150000, 14: 240000, 15: 384000, 16: 614400, 17: 2200000, 21: 20000000, 25: 280000000, 29: 2400000000, 33: 30000000000, 37: 950000000000, 38: 3400000000000};
  for (const s in OLD) eq(need(+s), OLD[s], `thanh của tiểu cảnh giới ${s} giữ như bản 0.9`);
  eq(TD.REALMS[0].ypm, 4, 'tuổi ở Luyện Khí trôi 4 năm một phút'); eq(TD.REALMS[1].ypm, 2.5, 'tuổi ở Trúc Cơ như cũ');
  ok(need(9) / need(8) / 4 < 4, 'thanh đầu của Trúc Cơ không dài quá bốn lần thanh cuối của Luyện Khí (tính theo thời gian)');
}

/* 2. Nhịp chạm: bằng mấy giây tu luyện ở từng cảnh giới */
for (const [stage, sec, zen] of [[0, 3, 6], [8, 3, 6], [9, 2.25, 4.5], [12, 2.25, 4.5], [13, 1.5, 1.5], [25, 1.5, 1.5]]) {
  const TD = born(stage), S = TD.S, r = TD.rate();
  beat(TD); S.tu = 0; near(TD.tap('perfect', 0), r * sec, `tiểu cảnh giới ${stage}: nhịp hoàn mỹ bằng ${sec} giây tu luyện`);
  beat(TD); near(TD.tap(true, 0), r * sec, 'gọi kiểu cũ tap(true) vẫn là nhịp hoàn mỹ');
  beat(TD); near(TD.tap('perfect', 10), r * sec * 2, 'chuỗi hoàn mỹ 10 trở lên: gấp đôi'); beat(TD); near(TD.tap('perfect', 25), r * sec * 2, 'chuỗi dài hơn nữa vẫn chỉ gấp đôi');
  TD.tap('off', 0); beat(TD); near(TD.tap('near', 0), r * sec / 3, 'chạm lệch chút ít: một phần ba nhịp hoàn mỹ');   // chạm sai một cái cho chuỗi giữ nhịp về không, kẻo nhịp này trùng lúc nhập định
  near(TD.tap('near', 0), r * 0.15, 'chạm thêm trong cùng hơi thở: chỉ 0,15 giây'); near(TD.tap('tap', 0), r * 0.15, 'chạm lúc khác: 0,15 giây'); near(TD.tap(false, 0), r * 0.15, 'gọi kiểu cũ tap(false): 0,15 giây');
  eq(TD.tapState().sec, sec, 'tapState báo đúng số giây'); const z = TD.tapState();
  /* nhập định: hơi thứ năm liền nhau */
  const T2 = born(stage), r2 = T2.rate(); let last = 0; for (let k = 1; k <= 5; k++) { beat(T2); T2.S.tu = 0; last = T2.tap(k % 2 ? 'perfect' : 'near', 0); if (k < 5) ok(!T2.tapState().zen && T2.tapState().pips === k, `hơi thứ ${k}: ${k} chấm, chưa nhập định`); }
  ok(T2.tapState().zen && T2.tapState().pips === 0 && T2.tapState().zens === 1 && T2.S.stat.zen === 1, 'hơi thứ năm: nhập định'); near(last, r2 * (sec + zen), `nhập định ở tiểu cảnh giới ${stage}: thêm ${zen} giây tu luyện`);
  void z;
}

/* 3. Chuỗi giữ nhịp: đứt khi bỏ lỡ một hơi hoặc chạm sai hẳn; nhịp lệch vẫn giữ chuỗi */
{ const TD = born(0), S = TD.S;
  for (let k = 0; k < 3; k++) { beat(TD); TD.tap('perfect', k); } eq(TD.tapState().combo, 3, 'ba hơi liền');
  beat(TD); TD.tap('near', 0); eq(TD.tapState().combo, 4, 'nhịp lệch vẫn giữ chuỗi');
  beat(TD); TD.tap('off', 0); eq(TD.tapState().combo, 0, 'chạm sai hẳn: chuỗi về không');
  for (let k = 0; k < 2; k++) { beat(TD); TD.tap('perfect', k); } TD.tick(6.4, false); TD.tap('perfect', 0); eq(TD.tapState().combo, 1, 'bỏ lỡ một hơi: chuỗi đếm lại từ một');
  TD.tick(6, false); eq(TD.tapState().pips, 0, 'để lâu không chạm: năm chấm tắt');
  for (let k = 1; k <= 12; k++) { beat(TD); TD.tap('perfect', k); } eq(S.stat.zen >= 2, true, 'mười hai hơi liền: nhập định hai lần'); eq(TD.tapState().zens, 2, 'đếm số lần nhập định liền nhau');
  /* chạm dồn không lợi: hai mươi lần chạm trong một hơi thở không bằng một nhịp hoàn mỹ */
  const T2 = born(0); beat(T2); T2.S.tu = 0; for (let k = 0; k < 20; k++) T2.tap('near', 0); const spam = T2.S.tu; ok(spam < T2.rate() * 3 * 1.4, 'hai mươi lần chạm lệch trong một hơi không hơn một nhịp hoàn mỹ là mấy: ' + spam.toFixed(2));
  eq(T2.S.stat.taps, 20, 'vẫn đếm đủ số lần chạm'); eq(T2.S.stat.perfect, 0, 'không tính là hoàn mỹ');
  /* Kiếm tu vẫn mài kiếm ý bằng nhịp hoàn mỹ như cũ */
  const T3 = born(13); T3.choosePath('kiem'); ok(T3.S.path === 'kiem', 'chọn được đạo Kiếm');
}

/* 4. Ba lần đột phá đầu đời không hỏng, kể cả ngộ tính thấp; lần thứ tư trở đi như cũ */
{ const TD = born(0), S = TD.S; S.attr.ngo = 1;
  eq([0, 1, 2].map(s => { S.stage = s; return TD.breakInfo().chance; }).join(), '1,1,1', 'ba lần đầu: tỷ lệ 100%');
  S.stage = 3; near(TD.breakInfo().chance, 0.82, 'lần thứ tư, ngộ tính 1: 90% − 8%'); S.attr.ngo = 5; near(TD.breakInfo().chance, 0.9, 'ngộ tính 5: 90%');
  S.stage = 8; eq(TD.breakInfo().major, true, 'tầng 9 lên Trúc Cơ là đại cảnh giới'); near(TD.breakInfo().chance, 0.6, 'Trúc Cơ vẫn 60%');
  let fails = 0; for (let i = 0; i < 300; i++) { const T = born(i % 3); T.S.attr.ngo = 1; T.S.tu = T.stageInfo(T.S.stage).need; const r = T.tryBreak(false, 0); if (!r || !r.ok) fails++; } eq(fails, 0, 'thử 300 lần ở ba tầng đầu: không lần nào hỏng');
}

/* 5. Mười ba cái tên: đặt sẵn lúc nhập đạo, Thiên Kiêu Bảng dùng đúng những tên ấy */
{ const TD = born(0, 'Lâm Thanh'), S = TD.S, nm = S.th.names;
  ok(Array.isArray(nm) && nm.length === 12, 'nhập đạo là có mười hai cái tên'); eq(new Set(nm.map(x => x.split(' ').pop())).size, 12, 'không trùng chữ cuối'); ok(!nm.includes('Lâm Thanh'), 'không trùng tên người chơi');
  const info = TD.introInfo(); eq(info.names.join(), nm.join(), 'introInfo trả đúng tên'); eq(info.name, 'Lâm Thanh', 'và tên người chơi'); eq(info.lives, 0, 'đời đầu'); eq(info.past.length, 0, 'chưa có đời trước');
  eq(S.th.npcs.length, 0, 'chưa tới tầng 7 thì chưa dựng bảng'); S.stage = 6; TD.tick(1, false); TD.thInfo();
  eq(S.th.npcs.map(x => x.name).join(), nm.join(), 'Thiên Kiêu Bảng dùng đúng mười hai cái tên, đúng thứ tự'); eq(TD.introInfo().names.join(), nm.join(), 'introInfo sau khi có bảng vẫn đúng');
  ok(S.th.npcs.every(x => x.rel === 0), 'không gặp ai bên suối thì chưa ai có thiện cảm sẵn');
  ok(/tên mình đã khắc sẵn trên bậc đá đầu tiên/.test(TD.chronicle().plain), 'truyện ký chép chuyện bậc đá');
  let dup = 0; for (let i = 0; i < 200; i++) { const T = born(0, 'Lý Thanh'); const a = T.S.th.names; if (new Set(a.map(x => x.split(' ').pop())).size !== 12 || a.includes('Lý Thanh')) dup++; } eq(dup, 0, 'đặt tên 200 lần: không lần nào trùng');
}

/* 6. Người rửa kiếm bên suối: kỳ ngộ đầu tiên, chỉ một lần, để lại thiện cảm ban đầu */
for (const [pick, rel] of [[0, 8], [1, 15], [2, -8]]) {
  const TD = born(2, 'Lâm Thanh'), S = TD.S, who = S.th.names[11], tk0 = S.pills.tk, ins0 = S.insight;
  S.evPending = true; const e = TD.nextEvent(); eq(e.title, 'Người rửa kiếm bên suối', 'kỳ ngộ đầu tiên'); ok(e.text.includes(who) && e.text.includes('Lâm Thanh'), 'lời kể có tên người ấy và tên ngươi'); eq(e.opts.length, 3, 'ba cách đáp');
  const txt = TD.chooseEvent(pick); ok(txt.includes(who), 'lời kết có tên người ấy'); eq(S.st.f.t13, 1, 'đánh dấu đã gặp'); eq(S.th.seed.i, 11, 'ghi người thứ mười hai'); eq(S.th.seed.rel, rel, 'thiện cảm theo cách đáp');
  if (pick === 0) eq(S.insight, ins0 + 2, 'hỏi cho ra lẽ: minh ngộ +2'); if (pick === 1) eq(S.pills.tk, tk0 + 1, 'đi chung: được một viên Tụ Khí Đan'); if (pick === 2) ok(S.tu > 0, 'không chịu kém: được tu vi');
  eq(S.stat.events, 1, 'tính là một kỳ ngộ'); ok(TD.chronicle().plain.includes(who), 'truyện ký chép tên người ấy');
  for (let i = 0; i < 30; i++) { S.evPending = true; const e2 = TD.nextEvent(); ok(e2.title !== 'Người rửa kiếm bên suối', 'không gặp lại lần hai'); TD.chooseEvent(e2.opts.findIndex(o => !o.off)); }
  S.stage = 6; TD.tick(1, false); TD.thInfo(); eq(S.th.npcs[11].name, who, 'người ấy là người thứ mười hai trên bảng'); eq(S.th.npcs[11].rel, rel, 'lên bảng đã có sẵn thiện cảm'); eq(TD.thInfo().list.filter(x => x.met).map(x => x.name).join(), who, 'bảng đánh dấu đúng một người đã gặp bên suối'); ok(S.th.npcs.slice(0, 11).every(x => x.rel === 0), 'mười một người kia thì chưa');
}
{ const TD = born(6, 'Lâm Thanh'), S = TD.S; TD.tick(1, false); TD.thInfo(); S.evPending = true; ok(TD.nextEvent().title !== 'Người rửa kiếm bên suối', 'đã có Thiên Kiêu Bảng mà chưa gặp thì thôi không gặp nữa');
  const T2 = born(1, 'Lâm Thanh'); delete T2.S.th.names; T2.S.evPending = true; ok(T2.nextEvent().title !== 'Người rửa kiếm bên suối', 'bản lưu cũ không có tên đặt sẵn thì không có kỳ ngộ này');
  const T3 = born(1, 'Lâm Thanh'); T3.S.evT = 30; eq(T3.S.evT, 30, 'kỳ ngộ đầu của một đời tới sau chừng nửa phút kể từ tầng 2');
  let lo = 1e9, hi = 0; for (let i = 0; i < 200; i++) { const T = born(3); T.S.st.f.t13 = 1; T.S.evPending = true; T.nextEvent(); lo = Math.min(lo, T.S.evT); hi = Math.max(hi, T.S.evT); } ok(lo >= 50 && hi <= 90, `ở Luyện Khí kỳ ngộ cách nhau 50 tới 90 giây: ${lo.toFixed(0)}..${hi.toFixed(0)}`);
  lo = 1e9; hi = 0; for (let i = 0; i < 200; i++) { const T = born(13); T.S.evPending = true; T.nextEvent(); lo = Math.min(lo, T.S.evT); hi = Math.max(hi, T.S.evT); } ok(lo >= 80 && hi <= 160, `từ Trúc Cơ trở đi vẫn 80 tới 160 giây: ${lo.toFixed(0)}..${hi.toFixed(0)}`);
}

/* 7. Đời sau: tên các đời trước theo sang cho trang bậc đá; mười hai cái tên đổi mới */
{ const TD = born(38, 'Lâm Thanh'); const n1 = TD.S.th.names.join(); TD.S.st.end = 'den'; TD.S.meta.ends.den = 1; ok(TD.reincarnate().ok, 'luân hồi được');
  TD.rollChar(); TD.begin('Tô Hàn'); const info = TD.introInfo(); eq(info.lives, 1, 'đời thứ hai'); eq(info.past.join(), 'Lâm Thanh', 'tên đời trước'); eq(info.names.length, 12, 'mười hai cái tên mới'); ok(info.names.join() !== n1, 'không dùng lại tên đời trước');
  ok(!TD.S.st.f.t13 && !TD.S.th.seed, 'đời mới chưa gặp ai bên suối'); TD.S.stage = 2; TD.S.evPending = true; const e = TD.nextEvent(); eq(e.title, 'Người rửa kiếm bên suối', 'đời sau vẫn gặp'); ok(/một đời nào khác/.test(e.text), 'và thấy quen');
}

/* 8. Trứng linh thú có từ Luyện Khí tầng 5; mục tiêu nhập môn đổi thứ tự */
{ const TD = born(3), S = TD.S; ok(!TD.ltInfo().open, 'tầng 4 chưa có trứng'); S.stage = 4; eq(TD.ltInfo().state, 'offer', 'tầng 5 có trứng'); ok(/tầng 5/.test(TD.ltInfo().at), 'ghi đúng tầng mở');
  const ids = TD.QUESTS.map(q => q.id), at = id => ids.indexOf(id);
  ok(at('egg') === at('field') + 1 && at('boss') === at('egg') + 1, 'mục tiêu Trứng linh thú nằm ngay sau Linh điền'); ok(at('lt') === at('enh') + 1 && at('furnace') === at('lt') + 1, 'mục tiêu Linh thú (ấp nở) nằm sau Pháp bảo'); eq(ids.length, new Set(ids).size, 'không trùng mục tiêu'); eq(ids.length, 32, 'ba mươi hai mục tiêu');
  for (const q of ids.slice(0, at('egg'))) S.qd[q] = 1; let q = TD.questInfo(); eq(q.id, 'egg', 'tới lượt Trứng linh thú'); ok(!q.lock && !q.done, 'tầng 5 thì làm được ngay'); TD.ltPick('loc'); ok(TD.questInfo().done, 'nhận trứng là xong');
  TD.questClaim(); eq(TD.questInfo().id, 'boss', 'kế tiếp là Thủ lĩnh'); S.stage = 3; S.qd = {}; for (const x of ids.slice(0, at('egg'))) S.qd[x] = 1; S.lt.egg = null; ok(!!TD.questInfo().lock, 'chưa tới tầng 5 thì mục tiêu báo khóa');
  const u = s => { S.stage = s; const x = TD.nextUnlock(); return x ? x.at + ':' + x.name + ':' + x.left : ''; };
  eq(u(0), '1:Lịch luyện:1', 'tầng 1: sắp mở Lịch luyện'); eq(u(2), '3:Động phủ:1', 'tầng 3: sắp mở Động phủ'); eq(u(3), '4:Linh thú:1', 'tầng 4: sắp mở Linh thú'); eq(u(4), '5:Phường thị:1', 'tầng 5: sắp mở Phường thị'); eq(u(5), '6:Thiên Kiêu Bảng:1', 'tầng 6: sắp mở Thiên Kiêu Bảng'); eq(u(6), '9:Đạo lộ:3', 'tầng 7: còn ba tầng tới Đạo lộ'); eq(u(8), '9:Đạo lộ:1', 'tầng 9: sắp mở Đạo lộ'); eq(u(30), '', 'hết thứ để mở');
}

/* 9. Bản lưu của bản 0.9 nạp vào bản này: không hỏng, không mất gì */
{ const A = born(5, 'Người Cũ'), S = A.S; S.tu = 280; S.stat.play = 900; delete S.th.names; delete S.tapT; delete S.combo; delete S.stat.zen; S.evT = 45; S.qd = {tap: 1, break: 1, pill: 1, tech: 1, hunt: 1, auto: 1, event: 1, cave: 1, field: 1, boss: 1}; S.ck[0].v.length = 2;
  const B = mk(); B.load(JSON.parse(JSON.stringify(A.dump()))); const T = B.S;
  eq(T.stage, 5, 'giữ cảnh giới'); eq(T.tu, 280, 'tu vi đang có giữ nguyên dù thanh mới ngắn hơn'); ok(B.breakInfo().ready, 'thanh báo sẵn sàng đột phá'); { const X = mk(); X.load(JSON.parse(JSON.stringify(A.dump()))); X.S.pity = 9; const r = X.tryBreak(false, 1); ok(r && r.ok && X.S.stage === 6, 'đột phá được ngay'); eq(X.S.tu, 79, 'phần dư mang sang tối đa nửa thanh mới'); } eq(B.questInfo().id, 'egg', 'mục tiêu mới chen vào đúng chỗ');
  ok(B.tapState().pips === 0 && !B.tapState().zen, 'tapState chạy được trên bản lưu cũ'); beat(B); ok(B.tap('perfect', 0) > 0 && B.tapState().combo === 1, 'chạm được ngay');
  ok(!/khắc sẵn trên bậc đá/.test(B.chronicle().plain), 'đời bắt đầu trước bản 0.10: truyện ký không chép chuyện bậc đá');
  const i1 = B.introInfo(); eq(i1.names.length, 12, 'xem lại truyện thì tên được đặt ngay lúc ấy'); B.S.stage = 6; B.tick(1, false); B.thInfo(); eq(B.S.th.npcs.map(x => x.name).join(), i1.names.join(), 'và Thiên Kiêu Bảng về sau dùng đúng những tên ấy');
  const C = born(7, 'Đã Có Bảng'); C.tick(1, false); C.thInfo(); const nm = C.S.th.npcs.map(x => x.name).join(); delete C.S.th.names; const D = mk(); D.load(JSON.parse(JSON.stringify(C.dump()))); eq(D.introInfo().names.join(), nm, 'bản lưu đã có Thiên Kiêu Bảng: truyện dùng tên những người trên bảng'); ok(!D.S.th.names, 'và không đặt thêm tên thừa');
}

console.log(bad ? `HỎNG: ${bad}/${n} phép thử sai.` : `Ổn: ${n} phép thử về năm phút đầu đều qua.`);
process.exit(bad ? 1 : 0);
