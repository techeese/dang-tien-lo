// Kiểm tra cốt truyện bản 0.6: đi qua mọi hồi, mọi lựa chọn, mọi chuỗi kỳ ngộ, mọi kết cục và một vòng luân hồi, không cần chơi thật.
// Dùng: node tools/story-check.js core.js [tệp ghi toàn bộ lời văn để đọc soát]
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(process.argv[2], 'utf8').replace('return {REALMS, STAGES,', 'globalThis.__INT = {EVENTS, STORY, ENDS, get S() { return S; }, thInit, tmFound, ck}; return {REALMS, STAGES,');
const mk = () => { const ctx = {console, Date, Math, JSON}; vm.createContext(ctx); vm.runInContext(src + ';globalThis.TD = TD;', ctx); return {TD: ctx.TD, I: ctx.__INT}; };
const out = [], bad = [];
const say = s => out.push(s);
const check = (s, where) => { if (typeof s !== 'string' || /undefined|NaN|\[object|null/.test(s)) bad.push(`${where}: ${String(s).slice(0, 120)}`); return s; };
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('SAI: ' + msg); } };

function start(lives, meta) {
  const g = mk(), TD = g.TD; TD.load(null);
  if (meta) Object.assign(TD.S.meta, JSON.parse(JSON.stringify(meta)));
  TD.S.rerolls = 9999; do { TD.rollChar(); } while (TD.S.root.g !== 1);
  TD.begin('Lâm Thanh'); TD.S.stones = 1e15; TD.S.pills.hx = 9; TD.S.pills.tk = 9; TD.S.mats.herb = 99;
  return g;
}
const GATE = [2, 9, 13, 17, 21, 25, 29, 33, 37];
const by = (...keys) => h => { for (const k of keys) { const i = h.opts.findIndex(o => o.label.includes(k)); if (i >= 0) return i; } return 0; };   // chọn theo chữ trong nhãn, không theo vị trí
function toStage(g, st) { const S = g.TD.S; S.stage = st; S.age = 16 + st * 60; if (st >= 6 && !S.th.npcs.length) g.I.thInit(); S.tu = 0; S.st.cd = 0; }
function playHoi(g, id, pickFn, quiet) {
  const TD = g.TD, S = TD.S;
  if (id <= 9) toStage(g, GATE[id - 1]); else { S.stage = TD.LAST + 1; S.st.cd = 0; }
  if (id === 9) S.tu = TD.stageInfo(S.stage).need;
  const info = TD.storyInfo(); ok(info.id === id && info.due, `hồi ${id} phải tới lượt (đang là ${info.id}, due ${info.due})`);
  const h = TD.storyOpen(); ok(h && h.id === id, `mở hồi ${id}`); if (!h) return null;
  if (!quiet) { say(`\n=== ${h.kick} · ${h.title} ===`); h.paras.forEach(p => say(check(p, `hồi ${id} lời dẫn`))); h.opts.forEach((o, i) => say(`  [${i + 1}] ${check(o.label, 'nhãn')}${o.off ? ' (khóa)' : ''} · ${check(o.hint, 'gợi ý')}`)); }
  const i = pickFn(h);
  const r = TD.storyChoose(i); ok(r && !r.err, `chọn ${i + 1} ở hồi ${id}`);
  if (r && !r.end && !quiet) { say(`  -> [${i + 1}] ${check(r.text, `hồi ${id} kết quả ${i + 1}`)}`); say(`     ${check(r.fx, `hồi ${id} hiệu ứng ${i + 1}`)}`); }
  return r;
}

// 1. Ba lối đi thuần (luôn chọn 1, 2 hoặc 3) qua chín hồi, rồi thử mọi kết cục mở được
for (const who of [0, 1, 2]) {
  say(`\n\n################ LỐI ${['MỘT (chấp, đạo, tình xen kẽ theo thứ tự lựa chọn đầu)', 'HAI', 'BA'][who]} ################`);
  const g = start(0), TD = g.TD;
  for (let id = 1; id <= 9; id++) playHoi(g, id, () => who);
  const S = TD.S; say(`\nBa hướng: ${JSON.stringify(S.st.ax)} · cờ: ${JSON.stringify(S.st.f)} · manh mối: ${JSON.stringify(S.meta.clues)}`);
  say('\n--- TRUYỆN KÝ ---\n' + check(TD.chronicle().plain, 'truyện ký'));
  const snap = JSON.stringify(TD.dump());
  S.stage = TD.LAST + 1; S.st.cd = 0; const h = TD.storyOpen(); ok(h && h.id === 10, 'hồi 10 mở sau phi thăng');
  say(`\n=== ${h.kick} · ${h.title} ===`); h.paras.forEach(p => say(check(p, 'hồi 10'))); h.opts.forEach((o, i) => say(`  [${i + 1}] ${o.label}${o.off ? ' (khóa)' : ''} · ${o.hint}`));
  const open = h.opts.map((o, i) => o.off ? -1 : i).filter(i => i >= 0); ok(open.includes(0), 'kết cục giữ đèn luôn mở');
  for (const i of open) {
    const g2 = mk(); g2.TD.load(JSON.parse(snap)); const S2 = g2.TD.S; S2.stage = g2.TD.LAST + 1; S2.st.cd = 0; g2.TD.storyOpen();
    const r = g2.TD.storyChoose(i); ok(r && r.end, `kết cục ${i + 1}`);
    say(`\n*** KẾT CỤC: ${r.end.title} (${r.end.seen}/${r.end.total}) · đạo quả ${r.end.fruit}: ${r.end.fd}`); r.end.paras.forEach(p => say(check(p, 'kết cục'))); say('Về sau:'); r.end.epi.forEach(p => say('  · ' + check(p, 'về sau')));
    ok(g2.TD.storyInfo().id === 0 && g2.TD.S.st.end, 'sau kết cục không còn hồi nào');
    ok(g2.TD.chronicle().plain.includes('Kết cục: '), 'truyện ký có dòng kết cục');
  }
}

// 2. Mở cho bằng hết sáu kết cục: đời một tìm đủ manh mối và kết thân, đời hai có nét chữ
{
  const g = start(0), TD = g.TD;
  const want = by('Mang xuống núi', 'Khắc tên những người thân', 'Xuống núi một chuyến', 'Thu nhận', 'Khắc tên các đồng đạo', 'cùng tìm cho ra lẽ', 'che cho kẻ đi sau', 'Hỏi cho rõ', 'Ở bên những người');   // giữ nguyên trang cuối (manh mối 1), hỏi cái giá ở hồi 8 (manh mối 2)
  for (let id = 1; id <= 9; id++) playHoi(g, id, want, true);
  const S = TD.S; S.th.npcs[0].rel = 70; S.th.npcs[1].rel = 65; S.st.ax.c = 3;
  S.stage = TD.LAST + 1; S.st.cd = 0; const h = TD.storyOpen();
  ok(h.opts.length === 5 && h.opts.every(o => !o.off), 'đời một: mở được cả năm kết cục thường, chưa thấy kết cục thứ sáu: ' + JSON.stringify(h.opts.map(o => [o.label, !!o.off])));
  const r = TD.storyChoose(0); ok(r.end.id === 'den', 'đời một kết thúc bằng giữ đèn');
  const mi = TD.metaInfo(); ok(mi.canRe && mi.seen === 1 && !mi.ends[0].on, 'đạo quả chưa có tác dụng trong chính đời hái được');
  const rate1 = TD.rate();
  const re = TD.reincarnate(); ok(re.ok && re.lives === 1, 'luân hồi');
  const S2 = TD.S; ok(!S2.created && S2.stage === 0 && S2.meta.lives === 1 && S2.meta.past.length === 1 && S2.rerolls === 4, 'đời mới: trắng tay, giữ meta, thêm lượt đổi mệnh');
  S2.rerolls = 9999; do { TD.rollChar(); } while (TD.S.root.g !== 1); TD.begin('Lâm Thanh'); TD.S.stones = 1e15;
  ok(TD.metaInfo().ends[0].on, 'đời hai: đạo quả Tĩnh tâm có tác dụng');
  say('\n\n################ ĐỜI HAI ################');
  const want2 = by('Để yên', 'Chép hai dòng', 'Gửi linh thạch', 'Thu nhận', 'Khắc tên các đồng đạo', 'Phân cao thấp', 'hỏi trời đất', 'Hỏi cho rõ', 'Một mình lên đỉnh núi');
  for (let id = 1; id <= 9; id++) playHoi(g, id, want2, id > 2 && id !== 8);
  ok(TD.S.meta.clues[3], 'đời hai: nhận ra nét chữ ở hồi 2');
  const S3 = TD.S; S3.th.npcs[0].rel = 70; S3.th.npcs[1].rel = 65;
  S3.stage = TD.LAST + 1; S3.st.cd = 0; const h2 = TD.storyOpen();
  say(`\n=== ${h2.kick} · ${h2.title} (đời hai) ===`); h2.paras.forEach(p => say(check(p, 'hồi 10 đời hai'))); h2.opts.forEach((o, i) => say(`  [${i + 1}] ${o.label}${o.off ? ' (khóa)' : ''} · ${o.hint}`));
  ok(h2.opts.length === 6 && !h2.opts[5].off, 'đời hai: kết cục thứ sáu mở: ' + JSON.stringify(h2.opts[5]));
  const r2 = TD.storyChoose(5); ok(r2.end.id === 'van', 'vạn đăng');
  say(`\n*** KẾT CỤC: ${r2.end.title} · đạo quả ${r2.end.fruit}: ${r2.end.fd}`); r2.end.paras.forEach(p => say(check(p, 'vạn đăng'))); r2.end.epi.forEach(p => say('  · ' + check(p, 'về sau')));
  say('\n--- TRUYỆN KÝ ĐỜI HAI ---\n' + check(TD.chronicle().plain, 'truyện ký đời hai'));
  say('\nmetaInfo: ' + JSON.stringify(TD.metaInfo(), null, 1));
}

// 3. Ba chuỗi kỳ ngộ: mọi bước, mọi lựa chọn
{
  const order = ['la0', 'la1', 'la2', 'la3', 'kd1', 'kd2', 'kd3', 'hac1', 'hac2', 'hac3'];
  const walk = (path, label) => {
    const g = start(0), TD = g.TD, I = g.I; toStage(g, 30); TD.S.st.seen[2] = 1; TD.S.st.f.lang = label.includes('làng dời') ? 'khong' : 've';
    say(`\n\n################ CHUỖI KỲ NGỘ, ${label} ################`);
    for (const id of order) {
      const ev = I.EVENTS.find(e => e.id === id); ok(!!ev, 'có kỳ ngộ ' + id); const S = TD.S;
      for (const k of ['ta', 'tb', 'tc']) S.st.c[k] = 0;
      if (!ev.cond()) { say(`(${id}: không tới lượt)`); continue; }
      const who = ev.pre ? ev.pre() : null, opts = ev.opts(who);
      say(`\n=== ${ev.title} [${id}] ===`); say(check(typeof ev.text === 'function' ? ev.text(who) : ev.text, id + ' lời dẫn'));
      opts.forEach((o, i) => say(`  [${i + 1}] ${check(o.label, id)}${o.off ? ' (khóa)' : ''}${o.hint ? ' · ' + o.hint : ''}`));
      const i = Math.min(opts.length - 1, path[id] == null ? 0 : path[id]), o = opts[i];
      if (o.need != null) S.stones -= o.need;
      say(`  -> [${i + 1}] ${check(o.run(), id + ' kết quả')}`);
    }
    say('\nCờ: ' + JSON.stringify(TD.S.st.f) + ' · chuỗi: ' + JSON.stringify(TD.S.st.c));
    say('Truyện ký:\n' + check(TD.chronicle().plain, 'truyện ký chuỗi'));
    return g;
  };
  walk({}, 'lối một');
  walk({la2: 1, la3: 1, kd1: 1, kd2: 1, kd3: 0, hac1: 1, hac2: 0, hac3: 1}, 'lối hai');
  walk({la3: 2, kd1: 0, kd2: 2, kd3: 0, hac1: 0, hac2: 0, hac3: 2}, 'lối ba');
  walk({kd1: 2, hac1: 2, la0: 1}, 'lối từ chối');
  walk({kd2: 1, kd3: 1, hac3: 0}, 'lối bốn, làng dời');
  walk({kd2: 2, kd3: 1, hac2: 1}, 'lối năm');
}

// 4. Bản lưu cũ (trước 0.6): dựng lại dòng đầu, kể bù các hồi theo thứ tự, không kể «đêm cuối» sau khi đã phi thăng
{
  const g = start(0), TD = g.TD; toStage(g, 22); TD.choosePath('kiem'); const old = JSON.parse(JSON.stringify(TD.dump())); delete old.ck; delete old.st; delete old.meta;
  const g2 = mk(); g2.TD.load(old); const T2 = g2.TD;
  const c = T2.chronicle(); say('\n\n################ BẢN LƯU CŨ ################\n' + check(c.plain, 'truyện ký bản lưu cũ'));
  ok(c.books.length === 2 && c.plain.includes('không ai chép lại'), 'bản lưu cũ có dòng nối');
  const seen = []; for (let n = 0; n < 12; n++) { T2.S.st.cd = 0; const h = T2.storyOpen(); if (!h) break; seen.push(h.id); if (n === 0) ok(h.kick.includes('chuyện cũ'), 'hồi kể bù có ghi chú'); T2.storyChoose(0); }
  ok(seen.join() === '1,2,3,4,5', 'bản lưu cũ ở Hóa Thần được kể bù hồi 1 tới 5: ' + seen.join());
  T2.S.stage = T2.LAST + 3; const rest = []; for (let n = 0; n < 12; n++) { T2.S.st.cd = 0; const h = T2.storyOpen(); if (!h) break; rest.push(h.id); T2.storyChoose(0); }
  ok(rest.join() === '6,7,8,10', 'đã phi thăng thì bỏ qua đêm cuối: ' + rest.join());
}

// 5. Di sản: đời sau không chậm hơn đời trước
{
  const a = start(0), b = start(2, {lives: 2, fruit: {den: 1, doat: 2}, ends: {den: 1, doat: 1}});
  for (const g of [a, b]) { g.TD.S.root = {g: 2, els: ['kim', 'moc', 'thuy'], v: null}; g.TD.S.attr = {ngo: 5, van: 5, cot: 5}; }
  const ra = a.TD.rate(), rb = b.TD.rate(); ok(Math.abs(rb / ra - 2 * 1.1) < 1e-9, `đời ba có Tĩnh tâm: tu luyện ×${(rb / ra).toFixed(3)}, phải là 2,2`);
  ok(Math.abs(b.TD.stats().atk / a.TD.stats().atk - 1.12) < 1e-9, 'Tiên hỏa: công kích ×1,12');
}

if (process.argv[3]) fs.writeFileSync(process.argv[3], out.join('\n') + '\n');
if (bad.length) { fails += bad.length; console.log('Lời văn có chỗ hỏng:\n  ' + bad.join('\n  ')); }
console.log(fails ? `HỎNG ${fails} chỗ` : `Ổn: ${out.length} dòng lời văn, không chỗ nào hỏng.`);
process.exit(fails ? 1 : 0);
