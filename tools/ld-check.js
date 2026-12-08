// Kiểm tra Lôi Đài (bản 0.7) trong Node: mã bóng đi và về, mã hỏng, mã giả, đấu đồng cảnh, phần thưởng, bóng tiền kiếp, bản lưu.
// Dùng: node tools/ld-check.js core.js
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(process.argv[2], 'utf8').replace('return {REALMS, STAGES,', 'globalThis.__INT = {ldEnc, ldRef, ldFoe, ldCoef, ldSum, b64e, b64d, ldThreat, get S() { return S; }, thInit}; return {REALMS, STAGES,');
const mk = () => { const ctx = {console, Date, Math, JSON}; vm.createContext(ctx); vm.runInContext(src + ';globalThis.TD = TD;', ctx); return {TD: ctx.TD, I: ctx.__INT}; };
let fails = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { fails++; console.log('SAI: ' + msg); } };
function start(name, stage, gear) {
  const g = mk(), TD = g.TD; TD.load(null); TD.S.rerolls = 9999; do { TD.rollChar(); } while (TD.S.root.g !== 2);
  TD.S.attr = {ngo: 5, van: 5, cot: 5}; TD.begin(name); const S = TD.S; S.stage = stage; S.stones = 1e12; S.stat.taps = 100; S.stat.perfect = 70;
  if (gear) { S.gear.w = {slot: 'w', tier: gear, rar: 3, name: 'Kiếm thử'}; S.gear.a = {slot: 'a', tier: gear, rar: 3, name: 'Giáp thử'}; S.glv.w = S.glv.a = 5; }
  return g;
}

// 1. Mã đi và về: mọi trường còn nguyên, kể cả chữ có dấu
{
  const a = start('Lâm Thanh Vân', 21, 3), TD = a.TD; TD.choosePath('kiem'); TD.ldSetMsg('  Thua thì đừng   khóc <b>nhé</b> "bạn" \n ');
  const c = TD.ldCode(); ok(!c.err && /^DTL1\.[A-Za-z0-9_-]+\.[a-z0-9]{5}$/.test(c.code), 'mã đúng dạng: ' + c.code);
  ok(c.code.length < 260, 'mã đủ ngắn để gửi tin nhắn: ' + c.code.length + ' ký tự');
  const p = TD.ldParse(c.code); ok(p.ok, 'đọc lại được mã của chính mình');
  ok(p.g.n === 'Lâm Thanh Vân' && p.g.s === 21 && p.g.p === 'kiem' && p.g.k === 0.7 && p.g.lf === 1 && p.g.m === 'Thua thì đừng khóc bnhé/b bạn', 'các trường còn nguyên, lời nhắn đã lọc: ' + JSON.stringify(p.g));
  ok(Math.abs(p.g.c - a.I.ldCoef()) < 0.001, 'hệ số sức khớp');
  // dán cả tin nhắn, cả đường link, cả khi tin nhắn bị ngắt dòng giữa mã
  ok(TD.ldParse('Lâm Thanh mời ngươi lên Lôi Đài: https://techeese.github.io/dang-tien-lo/#b=' + c.code + ' nhé').ok, 'tìm được mã trong tin nhắn có link');
  ok(TD.ldParse(c.code.slice(0, 40) + '\n  ' + c.code.slice(40)).ok, 'mã bị ngắt dòng vẫn đọc được');
  // mã hỏng
  const bad = c.code.slice(0, 20) + (c.code[20] === 'A' ? 'B' : 'A') + c.code.slice(21);
  ok(!!TD.ldParse(bad).err, 'đổi một ký tự thì bị bắt'); ok(!!TD.ldParse(c.code.slice(0, -9)).err, 'chép thiếu thì bị bắt');
  ok(!!TD.ldParse('xin chào').err && !!TD.ldParse('').err && !!TD.ldParse(null).err && !!TD.ldParse('DTL1.....').err, 'chữ linh tinh thì báo lỗi, không văng');
}

// 2. Mã giả: trường nào cũng bị ép về khoảng hợp lệ, chữ không mang được mã HTML
{
  const a = start('Người nhận', 12, 1), TD = a.TD, I = a.I;
  const evil = [1, '<img src=x onerror=alert(1)>abcd', '<script>alert(1)</script>', 9e9, -4, 'constructor', 1e300, 7, 0, 99, '__proto__', '<i>tông</i>' + 'x'.repeat(99), 400, '"><svg onload=alert(1)>' + 'y'.repeat(200), -5];
  const p = TD.ldParse(I.ldEnc(evil)); ok(p.ok, 'mã giả đúng dạng vẫn đọc được: ' + JSON.stringify(p));
  const g = p.g, all = JSON.stringify(g);
  ok(!/[<>&"'`\\]/.test(g.n + g.tm + g.m + g.i), 'không còn ký tự HTML trong chữ: ' + all);
  ok(g.s === TD.LAST + 60 && g.g === 0 && g.p === '' && g.c === 4000 && g.k === 1 && g.lf === 1 && g.e === 6 && g.d === '' && g.rk === 13 && g.t === 0, 'số bị ép về khoảng hợp lệ: ' + all);
  ok(g.n.length <= 16 && g.tm.length <= 18 && g.m.length <= 60 && g.i.length <= 16, 'chữ bị cắt đúng độ dài');
  for (const junk of [[1], [2, 'abcd1234', 'x', 1, 1, '', 1, 1, 1, 0, '', '', 0, '', 0], {a: 1}, 'chuỗi', [1, '', 'x', 1, 1, '', 1, 1, 1, 0, '', '', 0, '', 0], [1, 'abcd1234', null, 'x', null, 3, 'y', null, {}, [], 5, 6, '7', 8, 'z']]) {
    const r = TD.ldParse(I.ldEnc(junk)); ok(r.err || (r.g.n && isFinite(r.g.c) && isFinite(r.g.s)), 'rác có đúng tổng kiểm thì hoặc bị từ chối, hoặc ra bóng hợp lệ: ' + JSON.stringify(junk).slice(0, 40));
  }
  const r = TD.ldAdd(I.ldEnc(evil)); ok(r.ok && r.isNew, 'bóng giả vẫn nhận được');
  const info = TD.ldInfo(), x = info.list.find(y => y.id === r.id); ok(x && x.oddsRaw === 'quá sức' && isFinite(x.pow), 'bóng giả mạnh vô lý thì chỉ là quá sức, không làm hỏng bảng');
  TD.S.hpf = 1; const d = TD.ldDuel(r.id, false, [2, 2, 2]); ok(d && !d.err && !d.win && TD.S.hpf >= 0.3 && d.tu === 0, 'đấu đúng sức với bóng giả: thua, không mất gì ngoài sinh mệnh');
  const r4 = TD.ldAdd(I.ldEnc([1, 'khunglo01', 'Khủng lồ', 20, 2, 'kiem', 1e300, 1, 1, 0, '', '', 0, '', 5])), s0 = I.ldFoe(TD.S.meta.ld.list.find(y => y.i === r4.id), true); ok(s0.rho === 4 && s0.st === 12, 'đấu đồng cảnh: độ hơn người bị chặn ở 4 lần: ' + s0.rho);
}

// 3. Bóng của chính mình là một trận ngang ngửa, ở mọi cảnh giới, đồng cảnh hay đúng sức
for (const st of [6, 9, 13, 21, 30, 37, 39]) {
  const a = start('Soi gương', st, Math.min(8, Math.floor(st / 5))), TD = a.TD; if (st >= 9) TD.choosePath(['kiem', 'the', 'dan', 'tran'][st % 4]);
  const r = TD.ldAdd(TD.ldCode().code), x = TD.ldInfo().list.find(y => y.id === r.id);
  ok(r.mine && x.mine && x.oddsSame === 'ngang ngửa' && x.oddsRaw === 'ngang ngửa', `tiểu cảnh giới ${st}: bóng của chính mình phải ngang ngửa (${x.oddsSame}, ${x.oddsRaw})`);
  ok(Math.abs(a.I.ldThreat(TD.S.meta.ld.list[0], true, 0.3 * 0.7) - 1) < 0.25, 'độ khó soi gương gần 1');
}

// 4. Đấu đồng cảnh: người hơn mình bao nhiêu so với mặt bằng thì ở cảnh giới của mình vẫn hơn bấy nhiêu
{
  const hi = start('Người tu lâu', 33, 7), lo = start('Người mới', 10, 1);
  const rhoHi = hi.I.ldCoef() / hi.I.ldRef(33), rhoLo = lo.I.ldCoef() / lo.I.ldRef(10);
  const r = lo.TD.ldAdd(hi.TD.ldCode().code), g = lo.TD.S.meta.ld.list[0], x = lo.TD.ldInfo().list.find(y => y.id === r.id);
  ok(x.oddsRaw === 'quá sức', 'người mới gặp người tu lâu ở đúng sức: quá sức');
  const f = lo.I.ldFoe(g, true); ok(f.st === 10 && Math.abs(f.rho - Math.min(4, Math.max(0.25, rhoHi))) < 0.01, 'bóng về đúng cảnh giới người thách đấu, giữ nguyên độ hơn người');
  const thr = lo.I.ldThreat(g, true, 0.3 * 0.7), want = Math.pow(rhoHi / rhoLo, 2);   // độ khó tỉ lệ với bình phương tỉ số sức
  ok(thr / want > 0.6 && thr / want < 1.6, `độ khó đồng cảnh ${thr.toFixed(2)} phải gần ${(want).toFixed(2)}`);
  // và chiều ngược lại: người tu lâu gặp bóng người mới
  const r2 = hi.TD.ldAdd(lo.TD.ldCode().code), x2 = hi.TD.ldInfo().list.find(y => y.id === r2.id);
  ok(x2.oddsRaw === 'chắc thắng' && x2.lead === -23, 'người tu lâu gặp bóng người mới ở đúng sức: chắc thắng');
}

// 5. Thắng thua, lượt có thưởng, thời gian chờ, bóng quá yếu
{
  const a = start('Đấu sĩ', 17, 4), TD = a.TD, I = a.I, S = TD.S; TD.choosePath('kiem');
  const mkGhost = (id, rho) => I.ldEnc([1, id, 'Bóng ' + id, 17, 2, 'the', Math.round(1000 * rho * I.ldCoef()) / 1000, 0.5, 1, 0, '', '', 0, '', 1]);
  const weak = TD.ldAdd(mkGhost('yeuyeu01', 0.3)).id, even = TD.ldAdd(mkGhost('ngang001', 0.8)).id, hard = TD.ldAdd(mkGhost('manh0001', 6)).id;
  ok(TD.ldInfo().ch === 3, 'đời mới có 3 lượt thưởng');
  S.hpf = 1; let tu0 = S.tu; let r = TD.ldDuel(weak, false, [1, 1, 1]);
  ok(r.win && r.weak && !r.paid && r.tu === 0 && S.ld.ch === 3 && S.tu === tu0, 'thắng bóng quá yếu: không thưởng, không mất lượt');
  ok(!!TD.ldDuelCheck(weak).err && !!TD.ldDuel(weak, true, []).err, 'đấu xong phải chờ');
  S.hpf = 1; tu0 = S.tu; r = TD.ldDuel(even, false, [2, 2, 2]);
  ok(r.win && r.paid && r.tu > 0 && S.ld.ch === 2 && S.tu > tu0 && Math.abs(r.bonus - 0.36) < 1e-9 && r.w === 1 && r.l === 0, 'thắng bóng ngang sức: có thưởng, mất một lượt: ' + JSON.stringify(r));
  ok(r.tu <= TD.rate() * 45 * 1.5 + 1e-6 && r.tu >= TD.rate() * 45 * 0.3 - 1e-6, 'thưởng nằm trong khoảng 14 tới 68 giây tu luyện');
  ok(/Đấu sĩ \(Nguyên Anh sơ kỳ\) vừa thắng bóng của Bóng ngang001 \(Nguyên Anh sơ kỳ\) trên Lôi Đài, đấu đúng sức\. Tính tới giờ: thắng 1, thua 0\./.test(r.rep), 'chiến báo đủ ý: ' + r.rep);
  S.hpf = 1; const hp0 = S.hpf; r = TD.ldDuel(hard, false, [0, 0, 0]);
  ok(!r.win && !r.paid && S.ld.ch === 2 && S.hpf >= 0.3 && S.hpf < hp0 && r.l === 1, 'thua: không mất lượt, sinh mệnh không xuống dưới 30%');
  S.hpf = 0.4; S.stat.play += 400; ok(/Sinh mệnh/.test(TD.ldDuelCheck(even).err || ''), 'sinh mệnh dưới 50% thì không lên đài');
  // hết lượt vẫn đấu được nhưng không thưởng; lượt hồi theo thời gian
  S.ld.ch = 0; S.hpf = 1; r = TD.ldDuel(even, false, [2, 2, 2]); ok(r.win && r.noCh && r.tu === 0, 'hết lượt: thắng không thưởng');
  TD.tick(601, false); ok(S.ld.ch === 1, 'mười phút hồi một lượt: ' + S.ld.ch); TD.tick(3000, false); ok(S.ld.ch === 3, 'tối đa 3 lượt');
  const info = TD.ldInfo(); ok(info.w === 3 && info.l === 1 && info.total === 4 && info.list.filter(x => x.me).length === 1, 'bảng đếm đúng: ' + info.w + '/' + info.l);
  ok(info.list.every((x, i) => x.rank === i + 1 && (i === 0 || info.list[i - 1].pow >= x.pow)), 'bảng xếp theo chiến lực');
  // cùng người gửi mã mới: thay bóng, giữ thành tích; mã cũ hơn thì bỏ qua
  const newer = I.ldEnc([1, 'ngang001', 'Bóng đổi tên', 21, 2, 'the', 9, 0.5, 2, 1, 'den', 'Tông A', 3, 'chào', 50]);
  let u = TD.ldAdd(newer); const g = S.meta.ld.list.find(x => x.i === 'ngang001'); ok(u.upd && g.n === 'Bóng đổi tên' && g.s === 21 && g.w === 2 && g.lf === 2 && g.d === 'den', 'mã mới thay bóng cũ, giữ thành tích');
  u = TD.ldAdd(mkGhost('ngang001', 1)); ok(u.stale && g.n === 'Bóng đổi tên', 'mã cũ hơn thì giữ bản đang có');
  u = TD.ldAdd(newer); ok(u.same && !u.upd && g.w === 2, 'dán lại đúng mã đang có thì không đổi gì');
  ok(TD.ldRemove(weak) && !TD.ldRemove(weak) && TD.ldInfo().n === 2, 'xóa bóng');
  // truyện ký: chép lần thắng đầu trước người thật
  ok(S.ck.some(e => e.k === 'ldwin') && TD.chronicle().plain.includes('lần đầu lên Lôi Đài, thắng bóng của'), 'truyện ký có dòng Lôi Đài');
}

// 6. Giới hạn 30 bóng; bóng mẫu; bóng tiền kiếp lúc luân hồi; bản lưu
{
  const a = start('Giữ sổ', 20, 4), TD = a.TD, I = a.I, S = TD.S;
  ok(!TD.ldCode().err && S.meta.ld.pid.length === 9, 'chép mã lần đầu thì sinh dấu nhận dạng: ' + S.meta.ld.pid);
  for (let i = 0; i < 30; i++) ok(TD.ldAdd(I.ldEnc([1, 'nguoi' + String(i).padStart(3, '0'), 'N' + i, 10 + i, 2, '', 2 + i / 10, 0.5, 1, 0, '', '', 0, '', 100 + i])).isNew, 'nhận bóng thứ ' + (i + 1));
  ok(/30 bóng/.test(TD.ldAdd(I.ldEnc([1, 'nguoi999', 'Thừa', 10, 2, '', 2, 0.5, 1, 0, '', '', 0, '', 1])).err || ''), 'bóng thứ 31 bị từ chối');
  ok(TD.ldSample() === 3 && TD.ldSample() === 0 && TD.ldInfo().list.filter(x => x.src === 'sample').length === 3, 'bóng mẫu thêm một lần, không tính vào giới hạn');
  { const sm = TD.ldInfo().list.filter(x => x.src === 'sample').map(x => x.oddsSame + '/' + x.msg.includes('Không phải người thật')); ok(new Set(sm).size === 3, 'ba bóng mẫu ba mức sức: ' + sm.join(', ')); }
  ok(TD.ldAdd(I.ldEnc([1, 'mau1', 'Giả mẫu', 10, 2, '', 2, 0.5, 1, 0, '', '', 0, '', 1])).err, 'đầy rồi thì mã mang tên bóng mẫu cũng không chen được');
  // lưu và tải lại
  const g2 = mk(); g2.TD.load(JSON.parse(JSON.stringify(TD.dump()))); ok(g2.TD.ldInfo().n === 33 && g2.TD.S.meta.ld.pid === S.meta.ld.pid, 'tải lại còn nguyên danh sách bóng và dấu nhận dạng');
  // bản lưu 0.6 chưa có Lôi Đài
  const old = JSON.parse(JSON.stringify(TD.dump())); delete old.ld; delete old.meta.ld; const g3 = mk(); g3.TD.load(old);
  ok(g3.TD.ldInfo().n === 0 && g3.TD.S.ld.ch === 3 && !g3.TD.ldCode().err, 'bản lưu 0.6 tải được, Lôi Đài trống');
  // luân hồi: đời vừa qua thành bóng, đồng hồ chờ về 0, danh sách bóng đi theo
  S.meta.ld.list[0].cd = 99999; S.stage = TD.LAST + 1; for (let i = 1; i <= 9; i++) S.st.seen[i] = 1; S.st.cd = 0; TD.storyOpen(); TD.storyChoose(0);
  const pidOld = S.meta.ld.pid, cOld = I.ldCoef(); const re = TD.reincarnate(); ok(re.ok, 'luân hồi');
  const S2 = TD.S, past = S2.meta.ld.list.filter(x => x.src === 'past');
  ok(past.length === 1 && past[0].i === 'doi:1' && past[0].n === 'Giữ sổ' && past[0].s === TD.LAST + 1, 'tiền kiếp lên đài: ' + JSON.stringify(past));
  ok(Math.abs(past[0].c - cOld) < 0.002, `bóng tiền kiếp giữ đúng sức: ${past[0].c} so với ${cOld}`); ok(S2.meta.ld.list.every(x => x.cd === 0), 'đồng hồ chờ về 0'); ok(S2.meta.ld.pid === pidOld && S2.meta.ld.list.length === 34, 'danh sách bóng đi theo: ' + S2.meta.ld.list.length);
  do { TD.rollChar(); } while (!TD.S.root); TD.begin('Giữ sổ'); TD.S.stage = 8; TD.S.stat.taps = 100; TD.S.stat.perfect = 70;
  const x = TD.ldInfo().list.find(y => y.src === 'past'); ok(x && x.oddsRaw === 'quá sức' && ['ngang ngửa', 'lép vế', 'nhỉnh hơn', 'quá sức', 'chắc thắng'].includes(x.oddsSame), 'đời sau gặp bóng tiền kiếp: đúng sức thì quá sức');
  TD.S.hpf = 1; const d = TD.ldDuel('doi:1', true, [2, 2, 2]); ok(d && !d.err && d.src === 'past', 'đấu được với tiền kiếp: ' + JSON.stringify(d).slice(0, 120));
}

console.log(fails ? `HỎNG ${fails}/${n} chỗ` : `Ổn: ${n} phép thử về Lôi Đài đều qua.`);
process.exit(fails ? 1 : 0);
