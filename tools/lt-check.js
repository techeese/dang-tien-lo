// Kiểm tra Linh thú (bản 0.9) trong Node, không cần trình duyệt.
// Dùng: node tools/lt-check.js core.js
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || 'core.js', 'utf8');
const mk = () => { const ctx = {console, Date, Math, JSON}; vm.createContext(ctx); vm.runInContext(src + ';globalThis.TD = TD;', ctx); return ctx.TD; };
let n = 0, bad = 0;
const ok = (c, msg) => { n++; if (!c) { bad++; console.log('SAI: ' + msg); } };
const eq = (a, b, msg) => ok(a === b, `${msg} (được ${JSON.stringify(a)}, chờ ${JSON.stringify(b)})`);
const born = (stage, grade) => { const TD = mk(); TD.load(null); TD.S.rerolls = 999; do { TD.rollChar(); } while (grade != null && TD.S.root.g !== grade); TD.begin('Thử'); TD.S.stage = stage; TD.S.evT = 1e9; TD.S.st.cd = 1e12; return TD; };
const hatch = (TD, k, hits) => { TD.ltPick(k); TD.S.lt.egg.w = 100; TD.ltHatchStart(); return TD.ltHatchFinish(hits || [2, 2, 2, 2, 2, 2]); };

/* 1. Mở khóa và chọn trứng */
{ const TD = born(3); let i = TD.ltInfo();   // bản 0.10: trứng có từ Luyện Khí tầng 5 (trước là Trúc Cơ trung kỳ)
  ok(!i.open && i.state === 'none', 'Luyện Khí tầng 4 chưa mở Linh thú'); ok(!!TD.ltPick('ho').err, 'chưa tới lúc thì không chọn trứng được');
  TD.S.stage = 4; i = TD.ltInfo(); ok(i.open && i.state === 'offer' && i.kinds.length === 3 && /tầng 5/.test(i.at), 'Luyện Khí tầng 5: có ba quả trứng'); TD.S.stage = 10;
  ok(!!TD.ltPick('rong').err, 'loài không có thì từ chối'); ok(TD.ltPick('quy').ok, 'chọn được trứng'); ok(!!TD.ltPick('ho').err, 'đã có trứng thì không chọn thêm');
  i = TD.ltInfo(); eq(i.state, 'egg', 'trạng thái trứng'); eq(i.egg.w, 0, 'trứng mới còn lạnh'); ok(!!TD.ltHatchStart().err, 'trứng lạnh thì chưa ấp được');
  TD.tick(60, false); const w1 = TD.ltInfo().egg.w; ok(w1 >= 35 && w1 <= 37, 'một phút ấm thêm chừng 36: ' + w1);
  TD.tap(true, 0); TD.tap(true, 1); TD.tap(false, 0); eq(TD.ltInfo().egg.w, w1 + 4, 'nhịp hoàn mỹ sưởi thêm 4; chạm dồn trong cùng một hơi và nhịp hụt thì không');
  TD.S.lt.egg.w = w1; TD.tick(3.2, false); const w2 = TD.S.lt.egg.w; TD.tap('near', 0); eq(TD.S.lt.egg.w, w2 + 1, 'chạm lệch chút ít sưởi thêm 1'); TD.tick(3.2, false); const w3 = TD.S.lt.egg.w; TD.tap('off', 0); eq(TD.S.lt.egg.w, w3, 'chạm sai hẳn thì không sưởi');
  TD.tick(400, false); i = TD.ltInfo(); ok(i.egg.ready && i.egg.w === 100, 'đủ ấm thì sẵn sàng nở'); ok(TD.S.log.some(l => /sắp nở/.test(l.x)), 'có lời nhắc trứng sắp nở');
  const r = TD.ltHatchStart(); ok(r.ok && r.n === 6 && r.offs.length === 6 && r.offs[0] === 0 && r.offs[5] > r.offs[4], 'ấp: sáu vòng nhịp tăng dần'); ok(Math.abs(r.offs[1] - 1.2) < 0.06, 'nhịp của Quy chậm: ' + r.offs[1]);
  ok(!!TD.ltHatchStart().err, 'đang ấp thì không bắt đầu lần nữa');
  const h = TD.ltHatchFinish([1, 1, 1, 0, 1, 1]); eq(h.q, 1, 'năm nhịp trúng: Linh phẩm'); eq(h.form, 'Thạch Quy', 'nở ra Thạch Quy');
  i = TD.ltInfo(); eq(i.state, 'beast', 'đã có linh thú'); eq(i.b.name, 'Thạch Đầu', 'tên mặc định'); eq(i.b.lv, 1, 'cấp 1'); eq(i.b.bond, 5, 'độ thân ban đầu'); eq(i.b.stName, 'ấu thú', 'ấu thú');
  ok(TD.chronicle().plain.includes('ấp nở một con Thạch Quy, tư chất Linh phẩm, đặt tên là Thạch Đầu'), 'truyện ký chép việc ấp nở');
  ok(TD.ltName('  Đá <b>Con</b>  ').ok && TD.ltInfo().b.name === 'Đá bCon/b', 'tên bị lọc ký tự HTML: ' + TD.ltInfo().b.name); ok(!!TD.ltName('   ').err, 'tên rỗng thì từ chối'); eq(TD.ltName('x'.repeat(40)).name.length, 12, 'tên dài bị cắt còn 12');
}
/* 2. Tư chất theo nhịp lúc ấp */
{ eq(hatch(born(10), 'ho', [0, 0, 1, 1, 0, 0]).q, 0, 'hai nhịp: Phàm'); eq(hatch(born(10), 'ho', [2, 2, 1, 1, 1, 0]).q, 1, 'bảy điểm: Linh'); eq(hatch(born(10), 'ho', [2, 2, 2, 2, 1, 0]).q, 2, 'chín điểm: Huyền'); eq(hatch(born(10), 'loc').q, 2, 'toàn hoàn mỹ cũng chỉ tới Huyền lúc nở'); eq(hatch(born(10), 'ho', null).form, 'Xích Hồ', 'Hồ nở ra Xích Hồ'); }
/* 3. Cho ăn, lên cấp, trần theo cảnh giới */
{ const TD = born(10); hatch(TD, 'loc'); const S = TD.S; S.mats.herb = 100.7; S.mats.core = 3; S.mats.ore = 0; S.pills.tk = 2;
  let i = TD.ltInfo(); const fh = i.foods.find(f => f.id === 'herb'); ok(fh.fav && fh.xp === 4.5 && fh.have === 100 && fh.max === 25, 'linh thảo là món ưa của Lộc, ăn tối đa 25 gốc một lần: ' + JSON.stringify(fh));
  ok(!!TD.ltFeed('ore', 1).err, 'hết khoáng thạch thì không cho ăn được'); ok(!!TD.ltFeed('vang', 1).err, 'món lạ thì từ chối');
  let r = TD.ltFeed('herb', 10); ok(r.ok && r.n === 10 && r.xp === 45 && r.fav, 'cho ăn 10 linh thảo được 45 kinh nghiệm'); eq(Math.floor(S.mats.herb), 90, 'trừ 10 linh thảo'); eq(TD.ltInfo().b.lv, 3, 'lên cấp 3 (cấp 1 cần 17, cấp 2 cần 22)'); eq(TD.ltInfo().b.need, 27, 'cấp 3 cần 27 kinh nghiệm');
  r = TD.ltFeed('herb', 999); eq(r.n, 15, 'no bụng: chỉ ăn thêm được 15'); ok(!!TD.ltFeed('herb', 1).err && /no rồi/.test(TD.ltFeed('herb', 1).err), 'no rồi thì quay mặt đi');
  TD.tick(600, false); ok(TD.ltInfo().b.full === 0, 'mười phút sau lại đói'); r = TD.ltFeed('core', 2); ok(r.ok && !r.fav && r.xp === 16, 'yêu đan không phải món ưa của Lộc'); r = TD.ltFeed('tk', 1); ok(r.ok && r.xp === 25 && S.pills.tk === 1, 'Tụ Khí Đan cho 25');
  S.lt.b.xp = 0; S.lt.b.lv = 1; S.mats.herb = 1e6; for (let k = 0; k < 400; k++) { S.lt.b.full = 0; TD.ltFeed('herb', 25); }
  i = TD.ltInfo(); eq(i.b.lv, 16, 'Trúc Cơ: trần cấp 16'); ok(i.b.capped && i.b.xp === i.b.need - 1, 'chạm trần thì thanh kinh nghiệm giữ gần đầy');
  S.stage = 13; S.lt.b.full = 0; TD.ltFeed('herb', 1); eq(TD.ltInfo().b.lv, 17, 'chủ lên Kim Đan là thú lên tiếp'); eq(TD.ltInfo().b.cap, 22, 'Kim Đan: trần cấp 22');
  S.stage = 40; eq(TD.ltInfo().b.cap, 60, 'Chân Tiên: trần cấp 60');
}
/* 4. Độ thân: tự tăng theo thời gian, các mốc, không bao giờ giảm */
{ const TD = born(10); hatch(TD, 'ho'); const S = TD.S; let i = TD.ltInfo(); ok(!i.b.gift && !i.b.aid && !i.b.guard, 'mới nở: chưa tha quà, chưa trợ chiến, chưa hộ chủ');
  TD.tick(240 * 5 + 1, false); i = TD.ltInfo(); eq(i.b.bond, 10, 'hai mươi phút bên nhau: độ thân 10'); ok(i.b.gift && i.b.bondName === 'quen hơi', 'độ thân 10: bắt đầu tha quà');
  const c0 = S.mats.core; TD.tick(5, false); ok(S.mats.core > c0 || S.stones > 0, 'món quà đầu tiên tới ngay'); ok(S.log.some(l => /tha về/.test(l.x)), 'nhật ký có dòng tha quà về');
  S.lt.b.bond = 29.9; TD.tick(60, false); i = TD.ltInfo(); ok(i.b.bond === 30 && !!i.b.aid && /cắn một đòn/.test(i.b.aid), 'độ thân 30: theo chủ ra trận'); ok(S.log.some(l => /theo ngươi ra trận/.test(l.x)), 'có báo mốc 30');
  S.lt.b.bond = 59.9; TD.tick(60, false); ok(TD.ltInfo().b.guard, 'độ thân 60: hộ chủ');
  S.lt.b.q = 1; S.lt.b.bond = 99.9; TD.tick(60, false); i = TD.ltInfo(); ok(i.b.bond === 100 && i.b.bondName === 'bản mệnh' && i.b.qName === 'Huyền' && i.b.qBase === 'Linh', 'bản mệnh: tư chất tính cao thêm một bậc'); ok(TD.chronicle().plain.includes('bản mệnh chi chủ'), 'truyện ký chép mốc bản mệnh');
  TD.tick(3600, false); eq(TD.ltInfo().b.bond, 100, 'độ thân không vượt 100');
  const T2 = born(10); hatch(T2, 'ho'); T2.S.lt.b.bond = 40; T2.offline(8 * 3600); eq(Math.round(T2.S.lt.b.bond), 46, 'vắng mặt tám giờ chỉ thân thêm 6');
}
/* 5. Cộng minh: lượt, nhịp riêng, thưởng */
{ const TD = born(10); hatch(TD, 'ho'); const S = TD.S; let r = TD.ltResStart(); ok(r.ok && r.n === 8 && Math.abs(r.offs[1] - 0.5) < 0.03 && Math.abs(r.offs[2] - 1.45) < 0.08, 'nhịp của Hồ: dồn từng đôi ' + r.offs.slice(0, 3).map(x => x.toFixed(2)));
  eq(S.lt.ch, 2, 'tốn một lượt'); ok(!!TD.ltResStart().err, 'đang cộng minh thì không mở buổi khác');
  const b0 = S.lt.b.bond, o = TD.ltResFinish([2, 2, 1, 1, 0, 1, 2, 0]); eq(o.good, 6, 'sáu nhịp trúng'); eq(o.pf, 3, 'ba hoàn mỹ'); eq(o.xp, 44, 'kinh nghiệm 8 + 4×9'); ok(Math.abs(S.lt.b.bond - b0 - 6.5) < 1e-9, 'độ thân +6,5');
  eq(TD.ltResFinish([2]), null, 'không có buổi nào đang mở thì kết thúc là vô nghĩa');
  TD.ltResStart(); TD.ltResFinish([]); TD.ltResStart(); TD.ltResFinish([]); ok(/còn mệt/.test(TD.ltResStart().err), 'hết lượt thì phải chờ'); let i = TD.ltInfo(); ok(i.ch === 0 && i.next > 0 && i.next <= 600, 'hiện giờ chờ');
  TD.tick(601, false); eq(TD.ltInfo().ch, 1, 'mười phút hồi một lượt'); TD.tick(1300, false); eq(TD.ltInfo().ch, 3, 'trữ tối đa ba lượt');
  TD.ltResStart(); const d = JSON.parse(JSON.stringify(TD.dump())); const T2 = mk(); T2.load(d); eq(T2.S.lt.ch, 3, 'buổi cộng minh bị ngắt giữa chừng: trả lại lượt'); eq(T2.S.lt.cur, null, 'và không kẹt');
  S.lt.cur = null; S.lt.b.hurt = 50; ok(/dưỡng thương/.test(TD.ltResStart().err), 'đang bị thương thì không cộng minh');
}
/* 6. Hóa hình */
{ const TD = born(12); hatch(TD, 'ho', [1, 1, 1, 1, 1, 0]); const S = TD.S; let e = TD.ltInfo().b.evo; ok(e && !e.ok && /Cần cấp 10/.test(e.why) && e.to === 'Tam Vĩ Linh Hồ', 'chưa đủ cấp');
  S.lt.b.lv = 10; e = TD.ltInfo().b.evo; ok(/Kim Đan/.test(e.why), 'đủ cấp nhưng chủ chưa tới Kim Đan'); S.stage = 13; e = TD.ltInfo().b.evo; ok(/Thiếu yêu đan/.test(e.why), 'thiếu yêu đan'); S.mats.core = 6; e = TD.ltInfo().b.evo; ok(/Thiếu linh thạch/.test(e.why), 'thiếu linh thạch');
  ok(!!TD.ltEvoStart().err, 'chưa đủ điều kiện thì không hóa hình'); S.stones = e.stones + 5;
  let r = TD.ltEvoStart(); ok(r.ok && r.n === 8 && r.offs[1] < 0.5, 'hóa hình: tám vòng, dồn hơn lúc cộng minh');
  let o = TD.ltEvoFinish([1, 1, 1, 1, 1, 1, 1, 1]); ok(o && o.form === 'Tam Vĩ Linh Hồ' && o.st === 1 && !o.qUp, 'tám điểm: hóa hình thành công, tư chất giữ nguyên'); eq(S.mats.core, 0, 'trừ yêu đan'); eq(S.stones, 5, 'trừ linh thạch');
  ok(TD.chronicle().plain.includes('hóa hình thành Tam Vĩ Linh Hồ'), 'truyện ký chép hóa hình'); eq(TD.ltInfo().b.stName, 'thành thú', 'thành thú');
  S.lt.b.lv = 25; S.stage = 21; S.mats.core = 20; S.stones = 1e30; TD.ltEvoStart(); o = TD.ltEvoFinish([2, 2, 2, 1, 1, 1, 1, 0]); ok(o.qUp && o.qName === 'Huyền' && o.form === 'Lục Vĩ Yêu Hồ', 'mười điểm: tư chất lên một bậc');
  S.lt.b.lv = 45; S.stage = 33; S.mats.core = 60; TD.ltEvoStart(); o = TD.ltEvoFinish([2, 2, 2, 2, 2, 2, 2, 2]); ok(o.form === 'Cửu Vĩ Thiên Hồ' && o.qName === 'Địa', 'hình thái cuối'); eq(TD.ltInfo().b.evo, null, 'không còn gì để hóa hình'); ok(!!TD.ltEvoStart().err, 'và không hóa hình thêm được');
  S.lt.b.q = 4; S.lt.b.st = 2; S.mats.core = 60; TD.ltEvoStart(); o = TD.ltEvoFinish([2, 2, 2, 2, 2, 2, 2, 2]); ok(!o.qUp && o.qName === 'Thiên', 'tư chất Thiên là tột cùng');
}
/* 7. Sức của thú và phần cộng cho chủ */
{ const base = k => { const TD = born(13, 2); TD.S.path = null; const a = {r: TD.rate(), s: TD.stats()}; hatch(TD, k); const b = TD.S.lt.b; b.lv = 60; b.st = 3; b.q = 4; b.bond = 100; return {TD, a, b: {r: TD.rate(), s: TD.stats()}}; };
  let x = base('ho'); ok(Math.abs(x.b.s.atk / x.a.s.atk - 1.3) < 1e-9 && Math.abs(x.b.s.crit - x.a.s.crit - 0.08) < 1e-9 && x.b.s.hp === x.a.s.hp && x.b.r === x.a.r, 'Hồ tột bậc: công kích +30%, bạo kích +8%, không đụng thứ khác'); eq(x.TD.ltInfo().b.pow, 1, 'sức tột bậc bằng 1');
  ok(x.TD.ltInfo().b.fx.join() === 'Công kích +30%,Bạo kích +8%', 'con số hiện ra đúng: ' + x.TD.ltInfo().b.fx.join());
  x = base('quy'); ok(Math.abs(x.b.s.hp / x.a.s.hp - 1.3) < 1e-9 && x.b.s.atk === x.a.s.atk, 'Quy tột bậc: sinh mệnh +30%');
  x = base('loc'); ok(Math.abs(x.b.r / x.a.r - 1.18) < 1e-9 && x.b.s.atk === x.a.s.atk && x.b.s.hp === x.a.s.hp, 'Lộc tột bậc: tu luyện +18%');
  x.TD.S.lt.b.hurt = 100; ok(Math.abs(x.TD.rate() / x.a.r - 1.09) < 1e-9, 'bị thương: phần cộng còn một nửa');
  const TD = born(10, 2); hatch(TD, 'loc', [1, 1, 1, 1, 1, 0]); const p0 = TD.ltInfo().b.pow; ok(p0 > 0.05 && p0 < 0.08, 'mới nở, Linh phẩm: sức chừng 0,06: ' + p0.toFixed(3));
  const b = TD.S.lt.b; b.lv = 25; b.st = 2; b.bond = 60; const p1 = TD.ltInfo().b.pow; ok(p1 > 0.4 && p1 < 0.45, 'giữa đường (cấp 25, linh thú, độ thân 60): chừng 0,42: ' + p1.toFixed(3));
}
/* 8. Trợ chiến */
{ const T0 = born(14, 2), S0 = T0.S; S0.zone = 4; S0.zoneMax = 4; hatch(T0, 'ho');   /* cùng một nhân vật, Kim Đan trung kỳ ở Vạn Yêu Lĩnh, để so cho công bằng */
  const wins = (k, bond) => { S0.lt.b = k ? {k, name: 'Thú', q: 4, lv: 60, xp: 0, bond, st: 3, hurt: 0, full: 0, re: 0} : null; let lost = 0, tag = ''; for (let i = 0; i < 4000; i++) { S0.hpf = 1; S0.resting = false; const r = T0.hunt('mob'); lost += r.lost; tag = r.lt; } return {lost: lost / 4000, tag}; };
  const none = wins(null), far = wins('quy', 20), quy = wins('quy', 100), ho = wins('ho', 100), loc = wins('loc', 100);
  eq(far.tag, '', 'độ thân dưới 30 thì thú chưa ra trận'); eq(quy.tag, 'quy', 'kết quả trận ghi loài thú trợ chiến');
  ok(none.lost > 0.05, `vùng thử đủ khó để đo: mỗi trận mất ${none.lost.toFixed(3)} sinh mệnh`); ok(quy.lost < none.lost * 0.7, `Quy gánh bớt: mất ${quy.lost.toFixed(3)} so với ${none.lost.toFixed(3)} khi không có thú`); ok(ho.lost < none.lost * 0.8, `Hồ cắn trước nên trận ngắn hơn: mất ${ho.lost.toFixed(3)}`); ok(loc.lost < none.lost - 0.03, `Lộc liếm lành: mất ${loc.lost.toFixed(3)} so với ${none.lost.toFixed(3)}`);
  const TD = born(13, 2), S = TD.S; hatch(TD, 'ho'); Object.assign(S.lt.b, {bond: 50, lv: 5, xp: 0}); S.zone = 0; S.hpf = 1; TD.hunt('mob'); ok(Math.abs(S.lt.b.xp - 0.3) < 1e-9, 'thắng một trận cùng chủ: thú được 0,3 kinh nghiệm');
  S.zone = 9; S.zoneMax = 9; S.kills[9] = 99; S.hpf = 1; const r = TD.hunt('boss'); ok(!r.win && r.ltHurt === 1 && S.lt.b.hurt === 180, 'thua thủ lĩnh: thú bị thương ba phút'); S.zone = 0; S.hpf = 1; eq(TD.hunt('mob').lt, '', 'bị thương thì không ra trận');
  S.pills.hx = 0; ok(/Hồi Xuân Đan/.test(TD.ltHeal().err), 'không có Hồi Xuân Đan thì không chữa được'); S.pills.hx = 2; ok(TD.ltHeal().ok && S.lt.b.hurt === 0 && S.pills.hx === 1, 'một viên Hồi Xuân Đan chữa lành ngay'); ok(!!TD.ltHeal().err, 'không bị thương thì không cần chữa');
  S.lt.b.hurt = 30; TD.tick(31, false); eq(S.lt.b.hurt, 0, 'để yên thì tự lành');
}
/* 9. Hộ chủ lúc độ kiếp */
{ const kiep = (k, bond, blocks, tough) => { const TD = born(12, 2), S = TD.S; if (k) { hatch(TD, k); Object.assign(S.lt.b, {bond, lv: 10}); } if (tough) { S.pity = 5; S.insight = 20; S.attr.cot = 10; } S.tu = TD.stageInfo(12).need; S.hpf = 1; const bi = TD.breakInfo(); TD.kiepStart(); const notes = [], hp = []; for (const b of blocks) { const r = TD.kiepStrike(b); notes.push(r.note); hp.push(S.hpf); if (r.dead || r.done) break; } return {TD, S, notes, hp, bi}; };
  let a = kiep(null, 0, [0]), b = kiep('ho', 60, [0]), c = kiep('quy', 60, [0]), d = kiep('ho', 59, [0]);
  eq(a.bi.guard, '', 'không có thú thì không ai đỡ'); eq(b.bi.guard, 'A Hỏa', 'bảng độ kiếp báo tên thú sẽ hộ chủ'); eq(d.bi.guard, '', 'độ thân 59 thì chưa');
  eq(b.notes[0], 'lt', 'đạo lôi hụt nhịp đầu tiên: thú đỡ thay'); const near = (x, y) => x > y * 0.89 && x < y * 1.11;
  ok(near(1 - b.hp[0], b.bi.miss * 0.45), `Hồ đỡ: chỉ còn chịu 45% đạo lôi (mất ${(1 - b.hp[0]).toFixed(3)}, lẽ ra ${b.bi.miss.toFixed(3)})`); ok(near(1 - c.hp[0], c.bi.miss * 0.15), `Quy đỡ giỏi hơn: chỉ còn chịu 15% (mất ${(1 - c.hp[0]).toFixed(3)}, lẽ ra ${c.bi.miss.toFixed(3)})`); ok(a.bi.miss > 1 && a.S.kiep === null, 'không ai đỡ thì đạo lôi hụt ấy làm hỏng cả kiếp');
  eq(b.S.lt.b.hurt, 480, 'đỡ xong Hồ dưỡng thương tám phút'); eq(c.S.lt.b.hurt, 240, 'Quy chỉ bốn phút'); eq(Math.round(b.S.lt.b.bond), 63, 'đỡ lôi xong thân thêm 3'); ok(b.TD.chronicle().plain.includes('lao ra đỡ thay một đạo lôi'), 'truyện ký chép lần đỡ lôi đầu');
  b = kiep('ho', 100, [0, 0, 2], true); eq(b.notes.slice(0, 2).join(), 'lt,', 'mỗi kiếp chỉ đỡ một lần'); b = kiep('ho', 100, [1, 2, 0], true); eq(b.notes.join(), ',,lt', 'chỉ đỡ đạo lôi hụt nhịp, không đỡ đạo đã trúng nhịp');
  const TD = born(12, 2), S = TD.S; hatch(TD, 'quy'); Object.assign(S.lt.b, {bond: 100, lv: 60, st: 3, q: 4}); S.tu = TD.stageInfo(12).need; const p1 = TD.breakInfo().per; S.lt.b.k = 'ho'; const p0 = TD.breakInfo().per * TD.stats().hp; S.lt.b.k = 'quy'; ok(Math.abs(p1 * TD.stats().hp / p0 - 0.88) < 1e-9, 'Quy tột bậc: lôi kiếp nhẹ đi 12%');
}
/* 10. Quà tha về */
{ const TD = born(13, 2), S = TD.S; hatch(TD, 'loc'); Object.assign(S.lt.b, {bond: 40, st: 2}); S.cave.ld = 0; const h0 = S.mats.herb, s0 = S.stones; TD.tick(3600, false);
  const got = S.mats.herb - h0; ok(got >= 9 * 3 && got <= 9 * 8 + 1, `một giờ: Lộc hình thái ba tha về chừng 5 tới 8 lần, mỗi lần 9 gốc: ${got}`);
  const T2 = born(13, 2); hatch(T2, 'quy'); T2.S.lt.b.bond = 40; const sum = T2.offline(4 * 3600); ok(sum.lt >= 5 && sum.lt <= 12 && sum.ltName === 'Thạch Đầu' && sum.ltMat === 'khoáng thạch', 'vắng mặt bốn giờ: quà gom vào bảng tổng kết: ' + JSON.stringify([sum.lt, sum.ltName, sum.ltMat]));
  const T3 = born(13, 2); hatch(T3, 'quy'); T3.S.lt.b.bond = 5; T3.S.lt.b.hurt = 0; const o0 = T3.S.mats.ore; T3.tick(600, false); eq(T3.S.mats.ore, o0, 'chưa quen hơi thì chưa tha gì về');
}
/* 11. Luân hồi: thú ở lại chờ, đời sau nhận ra chủ */
{ const TD = born(38, 2), S = TD.S; hatch(TD, 'ho'); Object.assign(S.lt.b, {name: 'Lửa Nhỏ', lv: 50, st: 3, q: 3, bond: 100}); S.st.end = 'den'; S.meta.ends.den = 1;
  ok(TD.endingInfo(false).epi.some(x => /Lửa Nhỏ leo hết con đường đá/.test(x)), 'đoạn «về sau» của kết cục giữ đèn có linh thú'); S.st.end = 've'; ok(TD.endingInfo(false).epi.some(x => /theo ngươi xuống núi/.test(x)), 'kết cục về nhân gian có câu riêng');
  S.lt.b.bond = 10; ok(TD.endingInfo(false).epi.some(x => /trở lại rừng/.test(x)), 'chưa đủ thân thì nó trở lại rừng'); S.lt.b.bond = 100;
  ok(TD.reincarnate().ok, 'luân hồi'); const S2 = TD.S; ok(S2.meta.lt && S2.meta.lt.name === 'Lửa Nhỏ' && S2.meta.lt.lv === 50 && !S2.lt.b, 'đời mới: thú nằm trong ký ức, chưa ở bên');
  TD.rollChar(); TD.begin('Đời Hai'); const S3 = TD.S; S3.evT = 1e9; eq(TD.ltInfo().state, 'none', 'chưa có động phủ thì chưa gặp lại'); S3.stage = 3;
  let i = TD.ltInfo(); ok(i.open && i.state === 'old' && i.old.name === 'Lửa Nhỏ' && i.old.lv === 10 && i.old.bond === 60 && i.old.was === 'Cửu Vĩ Thiên Hồ' && i.old.form === 'Xích Hồ', 'Luyện Khí tầng 4: cố nhân chờ sẵn: ' + JSON.stringify(i.old));
  ok(!i.old.asked, 'chưa hỏi'); TD.ltAsked(); ok(TD.ltInfo().old.asked, 'đánh dấu đã hỏi');
  const r = TD.ltReunion(true); ok(r.ok && r.name === 'Lửa Nhỏ', 'nhận lại'); i = TD.ltInfo(); ok(i.state === 'beast' && i.b.lv === 10 && i.b.bond === 60 && i.b.st === 0 && i.b.qName === 'Địa' && i.b.re === 1 && i.b.guard, 'giữ tên, tư chất, ba phần mười cấp (không quá trần của cảnh giới), sáu phần mười độ thân; hộ chủ được ngay: ' + JSON.stringify([i.b.lv, i.b.bond, i.b.st, i.b.qName, i.b.re, i.b.guard]));
  eq(TD.ltInfo().b.cap, 10, 'Luyện Khí: trần cấp 10'); ok(TD.chronicle().plain.includes('ngồi chờ sẵn ở cửa'), 'truyện ký chép lần gặp lại'); ok(!!TD.ltReunion(true).err, 'không gặp lại hai lần');
  eq(i.b.grow, 50, 'theo chủ sang đời thứ hai: lớn nhanh hơn 50%'); S3.stage = 9; S3.lt.b.xp = 0; S3.mats.core = 5; const fr = TD.ltFeed('core', 1); eq(fr.xp, 18, 'một viên yêu đan (món ưa) cho 12 × 1,5 = 18 kinh nghiệm'); eq(TD.ltInfo().foods.find(f => f.id === 'core').xp, 18, 'bảng cho ăn ghi đúng con số ấy'); S3.stage = 3;
  TD.tick(2, false); ok(TD.achInfo().list.find(a => a.id === 'lt5').done, 'thành tựu ẩn «Cố nhân bốn chân»');
  S3.st.end = 'tat'; S3.stage = 38; TD.reincarnate(); eq(TD.S.meta.lt.n, 1, 'đếm số đời đã theo'); TD.rollChar(); TD.begin('Đời Ba'); TD.S.stage = 3; eq(TD.ltInfo().old.grow, 100, 'đời thứ ba: báo trước sẽ lớn nhanh gấp đôi'); eq(TD.ltInfo().old.n, 2, 'lần thứ hai nó tìm lại');
  ok(TD.ltReunion(false).left, 'từ chối cố nhân'); eq(TD.ltInfo().state, 'none', 'từ chối rồi thì đời này nó không chờ nữa'); TD.S.stage = 4; eq(TD.ltInfo().state, 'offer', 'tới Luyện Khí tầng 5 vẫn có ba quả trứng');
  TD.S.st.end = 'den'; TD.S.stage = 38; TD.reincarnate(); eq(TD.S.meta.lt.name, 'Lửa Nhỏ', 'đời ấy không nuôi con nào thì cố nhân vẫn chờ ở đời kế');
  TD.rollChar(); TD.begin('Đời Bốn'); TD.S.stage = 10; eq(TD.ltInfo().state, 'old', 'tới lúc có trứng mà cố nhân còn chờ thì hỏi cố nhân trước'); ok(TD.ltPick('quy').ok, 'chọn trứng mới'); eq(TD.ltInfo().state, 'egg', 'có trứng mới thì thôi chờ');
}
/* 12. Mã bóng mang theo linh thú; bản lưu cũ */
{ const TD = born(13, 2); hatch(TD, 'quy'); TD.S.lt.b.st = 2; TD.ltName('Đá Tảng'); const p = TD.ldParse(TD.ldCode().code); ok(p.ok && p.g.lt && p.g.lt.k === 'quy' && p.g.lt.st === 2 && p.g.lt.n === 'Đá Tảng', 'mã bóng có linh thú: ' + JSON.stringify(p.g.lt));
  const T2 = born(13, 2); eq(T2.ldParse(T2.ldCode().code).g.lt, null, 'không có thú thì trường ấy rỗng'); const g = T2.ldAdd(TD.ldCode().code); ok(g.ok, 'nhận bóng có thú'); const row = T2.ldInfo().list.find(x => x.id === g.id); ok(row.pet && row.pet.name === 'Đá Tảng' && row.pet.form === 'Bối Sơn Linh Quy', 'bảng Lôi Đài hiện linh thú của bóng');
  const old = JSON.parse(JSON.stringify(TD.dump())); delete old.lt; delete old.meta.lt; const T3 = mk(); T3.load(old); ok(T3.S.lt && T3.S.lt.b === null && T3.S.lt.ch === 3 && T3.S.meta.lt === null, 'bản lưu 0.8 không có linh thú: nạp được, trạng thái trống'); T3.tick(5, false); eq(T3.ltInfo().state, 'offer', 'bản lưu cũ đã qua Trúc Cơ trung kỳ: có trứng ngay');
  const bad = JSON.parse(JSON.stringify(TD.dump())); bad.lt.b.k = 'rong'; bad.lt.cur = 'evo'; const T4 = mk(); T4.load(bad); ok(T4.S.lt.b === null && T4.S.lt.cur === null, 'dữ liệu thú hỏng thì bỏ, không làm hỏng game');
  const q = born(10); const qi = () => q.questInfo(); for (let k = 0; k < 40 && qi() && qi().id !== 'lt'; k++) q.S.qd[qi().id] = 1; ok(qi() && qi().id === 'lt' && !qi().done && qi().tab === 'cave', 'chuỗi nhập môn có mục Linh thú'); hatch(q, 'ho'); ok(qi().done, 'ấp nở xong thì mục tiêu hoàn thành');
}
/* 13. Kỳ ngộ của người có linh thú, thành tựu */
{ const TD = born(13, 2), S = TD.S; hatch(TD, 'loc'); S.lt.b.bond = 50; const seen = {}; for (let i = 0; i < 4000 && Object.keys(seen).length < 3; i++) { S.evPending = true; S.lastEv = ''; const ev = TD.nextEvent(); if (/Vật lạ tha về|Đòi chơi|Kẻ lạ hỏi mua/.test(ev.title)) { seen[ev.title] = 1; ok(ev.text.includes('Tiểu Lộc') && ev.opts.length === 2, 'kỳ ngộ gọi đúng tên thú: ' + ev.title); const t = TD.chooseEvent(0); ok(typeof t === 'string' && t.length > 20 && !/undefined|NaN/.test(t), 'kết quả đọc được: ' + t.slice(0, 40)); } else TD.chooseEvent(1); }
  eq(Object.keys(seen).length, 3, 'gặp đủ ba kỳ ngộ của linh thú');
  const T2 = born(13, 2); let hit = 0; for (let i = 0; i < 300; i++) { T2.S.evPending = true; T2.S.lastEv = ''; const ev = T2.nextEvent(); if (/Vật lạ tha về|Đòi chơi|Kẻ lạ hỏi mua/.test(ev.title)) hit++; T2.chooseEvent(1); } eq(hit, 0, 'không có thú thì không gặp các kỳ ngộ ấy');
  const T3 = born(13, 2); hatch(T3, 'ho'); T3.tick(2, false); let a = T3.achInfo(); eq(a.total, 41, 'bốn mươi mốt thành tựu'); ok(a.list.find(x => x.id === 'lt1').done && !a.list.find(x => x.id === 'lt2').done, '«Có bạn đồng hành» đạt ngay khi nở'); ok(a.list.find(x => x.id === 'lt5').hid, '«Cố nhân bốn chân» là mốc ẩn');
  Object.assign(T3.S.lt.b, {st: 3, bond: 100}); T3.tick(2, false); a = T3.achInfo(); ok(['lt2', 'lt3', 'lt4'].every(id => a.list.find(x => x.id === id).done) && a.titles.some(t => t.title === 'Ngự thú sư'), 'thần thú, bản mệnh, danh hiệu Ngự thú sư');
}
/* 14. Lõi báo cho giao diện khi thú làm gì đó lúc người chơi đang xem, và im lặng lúc tính bù thời gian vắng mặt */
{ const TD = born(10), S = TD.S, calls = []; TD.hook.lt = (k, v) => calls.push(k + (v == null ? '' : ':' + v));
  TD.ltPick('ho'); TD.tick(170, false); ok(calls.join() === 'ready', 'trứng đủ ấm: báo một lần: ' + calls); TD.tick(30, false); eq(calls.length, 1, 'không báo lặp');
  TD.ltHatchStart(); TD.ltHatchFinish([2, 2, 2, 2, 2, 2]); calls.length = 0; S.lt.b.bond = 9.99; TD.tick(5, false); ok(calls.includes('bond:10'), 'mốc độ thân 10 có báo: ' + calls);
  calls.length = 0; S.lt.gT = 0.5; TD.tick(1, false); ok(calls.some(x => /^gift/.test(x)), 'tha quà về có báo: ' + calls);
  calls.length = 0; S.mats.core = 200; for (let i = 0; i < 12 && S.lt.b.lv < 10; i++) { S.lt.b.full = 0; TD.ltFeed('core', 12); } ok(S.lt.b.lv >= 10 && calls.includes('grown'), 'đủ cấp hóa hình có báo: cấp ' + S.lt.b.lv + ', ' + calls);
  calls.length = 0; S.lt.b.bond = 29.5; S.lt.gT = 5; const sum = TD.offline(3 * 3600); ok(S.lt.b.bond >= 30 && sum.lt > 0 && calls.length === 0, 'vắng mặt ba giờ: có quà, qua mốc 30, nhưng không gọi giao diện: ' + calls + ' · ' + sum.lt);
  const T2 = born(10), c2 = []; T2.hook.lt = k => c2.push(k); T2.ltPick('quy'); T2.offline(1800); eq(c2.length, 0, 'trứng đủ ấm lúc vắng mặt thì không gọi giao diện'); ok(T2.ltInfo().egg.ready && T2.S.log.some(l => /sắp nở/.test(l.x)), 'nhưng nhật ký vẫn ghi');
}
console.log(bad ? `HỎNG ${bad}/${n} phép thử về Linh thú.` : `Ổn: ${n} phép thử về Linh thú đều qua.`);
process.exit(bad ? 1 : 0);
