// Mấy phút đầu của một người mới: cái gì xảy ra, vào giây thứ mấy. Đo bằng lõi game, không cần trình duyệt.
// Dùng: node tools/first5.js <core.js> [số lượt, mặc định 200] [số giây theo dõi, mặc định 600]
// Ba kiểu người: «mới» đọc hướng dẫn 20 giây rồi chạm trúng 4/10 nhịp, bấm gì cũng chậm vài giây; «quen» trúng 7/10, bấm ngay; «ngồi nhìn» không chạm nhịp, chỉ bấm đột phá và nhận thưởng.
// Một «việc» là thứ người chơi nhìn thấy đổi khác: đột phá, mục tiêu xong, kỳ ngộ, hồi truyện, tính năng mới mở, nhận trứng, trứng nở, và mỗi lần nhập định (năm hơi giữ nhịp liền nhau).
// Quãng lặng in hai kiểu: có tính nhập định và không tính, vì nhập định là phần thưởng do chính tay người chơi làm ra, nhẹ hơn các việc kia.
// Chỉ tiêu của bản 0.10 (in ở cuối), tính cho người mới: trong 5 phút đầu không có quãng lặng nào quá 30 giây; có đồ chơi mới trong 3 phút; tới Trúc Cơ sau 4 tới 7 phút chơi
// (chưa kể chừng một phút xem truyện mở đầu và tạo nhân vật). Bản 0.9 đo bằng chính công cụ này: quãng lặng 59 giây, Trúc Cơ phút thứ 13. Bản 0.10: 32 giây, phút thứ 5.
const fs = require('fs'), vm = require('vm');
let src = fs.readFileSync(process.argv[2], 'utf8');
// để dò số: LK="16,22,..." TC="5100,..." thay thanh tu vi của Luyện Khí, Trúc Cơ mà không sửa tệp; OUT=json in gọn kết quả của người mới
for (const [env, name] of [['LK', 'Luyện Khí'], ['TC', 'Trúc Cơ']]) if (process.env[env]) { const re = new RegExp(`(name: '${name}'[^}]*needs: )\\[[^\\]]*\\]`); if (!re.test(src)) throw new Error('không thấy bảng needs của ' + name); src = src.replace(re, `$1[${process.env[env]}]`); }
const RUNS = +(process.argv[3] || 200), T_END = +(process.argv[4] || 600), CYC = 3.2;
const mk = () => { const ctx = {console, Date, Math, JSON}; vm.createContext(ctx); vm.runInContext(src + ';globalThis.TD = TD;', ctx); return ctx.TD; };
const KIND = {moi: {read: 20, hit: 0.4, near: 0.4, lag: 6, pulse: [0.4, 0.45, 0.15]}, quen: {read: 5, hit: 0.7, near: 0.25, lag: 2, pulse: [0.15, 0.5, 0.35]}, nhin: {read: 20, hit: 0, near: 0, lag: 8, pulse: [0.5, 0.4, 0.1]}};
const NAME = {moi: 'người mới', quen: 'người quen tay', nhin: 'người ngồi nhìn'};
const pick = p => { const r = Math.random(); return r < p[0] ? 0 : r < p[0] + p[1] ? 1 : 2; };
const OPEN = {1: 'Lịch luyện', 3: 'Động phủ', 5: 'Phường thị', 6: 'Thiên Kiêu Bảng', 9: 'Trúc Cơ'};
function run(kind, T) {
  const K = KIND[kind], TD = mk(); TD.load(null); TD.rollChar(); TD.begin('Người Mới'); const S = TD.S, ev = [], stageAt = {0: 0}, newTap = TD.tap.length === 2 && /kind/.test(String(TD.tap));
  let streak = 0, miss = 0, readyAt = -1, qAt = -1, qId = '', breath = 0, eggAt = -1, hatchAt = -1, lastStage = 0;
  const say = (t, k, x) => ev.push([t, k, x || '']);
  for (let t = 1; t <= T; t++) {
    TD.tick(1, false);
    const go = t > K.read;
    if (S.evPending && go) { const e = TD.nextEvent(); say(t, 'kỳ ngộ', e.title); const i = e.opts.findIndex(o => !o.off); TD.chooseEvent(i < 0 ? e.opts.length - 1 : i); }
    if (TD.storyInfo().due && go) { const h = TD.storyOpen(); if (h) { say(t, 'cốt truyện', 'hồi ' + h.id); const ok = h.opts.map((o, j) => o.off ? -1 : j).filter(j => j >= 0); TD.storyChoose(ok[Math.floor(Math.random() * ok.length)]); } }
    breath += 1;
    if (go && breath >= CYC) {   // mỗi hơi thở một lần chạm: trúng, lệch một chút, hoặc bỏ lỡ
      breath -= CYC; const r = Math.random();
      const z0 = S.stat.zen | 0;
      if (r < K.hit) { TD.tap(true, streak); streak++; miss = 0; }
      else { if (++miss >= 2) streak = 0; if (r < K.hit + K.near) TD.tap(newTap ? 'near' : false, 0); else if (newTap && r < K.hit + K.near + (1 - K.hit - K.near) / 2) TD.tap('off', 0); }   // phần còn lại: nửa chạm sai hẳn, nửa bỏ lỡ
      if ((S.stat.zen | 0) > z0) say(t, 'nhập định');
    }
    const b = TD.breakInfo();
    if (b.ready) { if (readyAt < 0) readyAt = t; if (t - readyAt >= K.lag && go) { const hits = [pick(K.pulse), pick(K.pulse), pick(K.pulse)], bonus = hits.reduce((a, h) => a + (h === 2 ? 0.06 : h === 1 ? 0.04 : 0), 0); const r = TD.tryBreak(false, bonus); say(t, r && r.ok ? 'đột phá' : 'đột phá hỏng', r && r.ok ? TD.stageName(S.stage).full : ''); readyAt = -1; } }
    if (S.stage !== lastStage) { for (let s = lastStage + 1; s <= S.stage; s++) { stageAt[s] = t; if (OPEN[s] && s !== 9) say(t, 'mở', OPEN[s]); } lastStage = S.stage; }
    const q = TD.questInfo();
    if (q && q.done) { if (qAt < 0 || qId !== q.id) { qAt = t; qId = q.id; } if (t - qAt >= Math.min(4, K.lag) && go) { say(t, 'mục tiêu', q.t); TD.questClaim(); qAt = -1; } } else qAt = -1;
    if (!go) continue;
    /* làm theo dòng Mục tiêu như một người chơi thật, mỗi việc chậm vài giây */
    const cur = q && !q.done && !q.lock ? q.id : '', lazy = kind === 'nhin';
    if (S.pills.tk > 0 && t % 9 === 0 && (!lazy || cur === 'pill')) TD.usePill('tk');
    if (S.stones >= TD.techCost() && S.tech.lvl < 9 && t % 7 === 0 && (!lazy || cur === 'tech')) TD.techUp();
    if (S.stage >= 1 && !S.autoHunt && t % 4 === 0 && S.hpf > 0.4 && (!lazy || cur === 'hunt')) { const r = TD.hunt('mob'); if (r && r.win && !ev.some(e => e[1] === 'thắng trận đầu')) say(t, 'thắng trận đầu'); }
    if (cur === 'auto' && t % 5 === 0) { S.autoHunt = true; S.flags.auto = 1; }
    if (S.stage >= 3 && t % 6 === 0) { for (const id of cur === 'cave' || S.cave.tl < 1 ? ['tl'] : cur === 'field' ? ['ld', 'lm'] : cur === 'furnace' ? ['dl'] : lazy ? [] : ['tl']) if (S.stones >= TD.caveCost(id) && (id === 'tl' ? S.cave.tl < 3 : !S.cave[id])) TD.caveUp(id); }
    if (cur === 'furnace' && S.cave.dl >= 1 && t % 8 === 0) TD.craft('tk');
    if (cur === 'boss' && t % 6 === 0 && S.hpf > 0.7 && (S.kills[S.zone] || 0) >= TD.BOSS_KILLS && S.bossCd <= 0) { const r = TD.hunt('boss'); if (r && r.win) say(t, 'hạ thủ lĩnh'); }
    if (cur === 'enh' && t % 6 === 0) for (const k of ['w', 'a', 'c']) if (S.gear[k] && !S.glv[k]) { TD.enhance(k); break; }
    if (cur === 'market' && t % 6 === 0) { for (const id of ['tk', 'hx']) if (S.market.stock[id] > 0 && S.stones >= TD.price(id)) { TD.buy(id); break; } }
    if (cur === 'th' && t % 10 === 0) { const ti = TD.thInfo(), tg = ti && ti.list && ti.list.find(x => x.takes); if (tg) TD.thDuel(tg.id, [pick(K.pulse), pick(K.pulse), pick(K.pulse)]); }
    if (TD.ltInfo) {   // trứng linh thú: thấy là nhận (chậm vài giây), đủ ấm là ấp
      const li = TD.ltInfo();
      if (li.state === 'offer') { if (eggAt < 0) { eggAt = t; say(t, 'mở', 'Linh thú'); } if (t - eggAt >= K.lag + 6) { TD.ltPick('loc'); say(t, 'nhận trứng'); } }
      else if (li.state === 'egg' && li.egg.ready) { if (hatchAt < 0) hatchAt = t; if (t - hatchAt >= K.lag + 4) { const st = TD.ltHatchStart(); if (st.ok) { const h = []; for (let i = 0; i < st.n; i++) h.push(pick(K.pulse)); TD.ltHatchFinish(h); say(t, 'trứng nở'); } } }
    }
    if (S.stage >= 9 && !S.path) { TD.choosePath('kiem'); say(t, 'chọn đạo lộ'); }
    if (cur === 'ck' && t % 5 === 0) S.flags.ck = 1;   // mở Truyện ký
    if (cur === 'ld' && t % 8 === 0 && S.hpf >= 0.5) { if (!S.meta.ld.list.length) TD.ldSample(); const g = TD.ldInfo().list.find(x => !x.me && !x.cd); if (g) { TD.ldDuel(g.id, true, [pick(K.pulse), pick(K.pulse), pick(K.pulse)]); say(t, 'lên Lôi Đài'); } }
    if (S.path && t % 7 === 0 && TD.pathInfo().free > 0) { for (const id of ['k1', 'k3', 'k2']) if (TD.learn(id)) { if (!ev.some(e => e[1] === 'học tâm pháp')) say(t, 'học tâm pháp'); break; } }
  }
  return {ev, stageAt, stage: S.stage, taps: S.stat.taps, perfect: S.stat.perfect, zen: S.stat.zen | 0, stones: S.stones, rate: TD.rate(), fails: S.stat.fails, age: S.age};
}
const med = a => { a = a.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : NaN; }, pct = (a, p) => { a = a.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * p))]; };
const mmss = s => s == null || isNaN(s) ? '—' : Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
if (process.env.OUT === 'json') { const o = {}; for (const kind of (process.env.KINDS || 'moi').split(',')) { const rs = []; for (let i = 0; i < RUNS; i++) rs.push(run(kind, T_END)); o[kind] = {bar: Array.from({length: 13}, (_, i) => i + 1).map(s => { const d = rs.map(r => r.stageAt[s] != null && r.stageAt[s - 1] != null ? r.stageAt[s] - r.stageAt[s - 1] : NaN).filter(x => !isNaN(x)); return d.length >= RUNS / 2 ? med(d) : null; }), at: Array.from({length: 13}, (_, i) => i + 1).map(s => { const d = rs.map(r => r.stageAt[s]).filter(x => x != null); return d.length >= RUNS / 2 ? med(d) : null; })}; } console.log(JSON.stringify(o)); process.exit(0); }
const T0 = mk(); T0.load(null); T0.rollChar(); T0.begin('x');
console.log('Thanh tu vi 14 tiểu cảnh giới đầu: ' + Array.from({length: 14}, (_, s) => T0.stageInfo(s).need).join(' · '));
const verdict = [];
for (const kind of Object.keys(KIND)) {
  const rs = []; for (let i = 0; i < RUNS; i++) rs.push(run(kind, T_END));
  const noZen = r => r.ev.filter(e => e[1] !== 'nhập định'), first = (r, k, x) => { const e = r.ev.find(e => e[1] === k && (x == null || e[2] === x)); return e ? e[0] : NaN; }, in5 = (r, k) => r.ev.filter(e => e[1] === k && e[0] <= 300).length;
  const at = s => med(rs.map(r => r.stageAt[s]).filter(x => x != null)), reach = s => rs.filter(r => r.stageAt[s] != null).length;
  const gapOf = evs => { const ts = [0, ...evs.map(e => e[0]).filter(x => x <= 300), 300]; let g = 0; for (let i = 1; i < ts.length; i++) g = Math.max(g, ts[i] - ts[i - 1]); return g; }, gapHard = rs.map(r => gapOf(noZen(r)));
  const gap5 = rs.map(r => { const ts = [0, ...r.ev.map(e => e[0]).filter(x => x <= 300), 300]; let g = 0; for (let i = 1; i < ts.length; i++) g = Math.max(g, ts[i] - ts[i - 1]); return g; });
  const gapLate = rs.map(r => { const ts = [60, ...r.ev.map(e => e[0]).filter(x => x > 60 && x <= 300), 300]; let g = 0; for (let i = 1; i < ts.length; i++) g = Math.max(g, ts[i] - ts[i - 1]); return g; });
  const s5 = med(rs.map(r => { let s = 0; for (const k in r.stageAt) if (r.stageAt[k] <= 300) s = Math.max(s, +k); return s; }));
  console.log(`\n[${NAME[kind]}] ${RUNS} lượt, theo dõi ${Math.round(T_END / 60)} phút`);
  console.log('  lên từng tầng lúc (trung vị): ' + Array.from({length: 13}, (_, i) => i + 1).map(s => reach(s) >= RUNS / 2 ? `${s < 9 ? 'T' + (s + 1) : s === 9 ? 'Trúc Cơ' : 'TC' + (s - 8)} ${mmss(at(s))}` : '').filter(Boolean).join(' · '));
  console.log('  mỗi thanh mất (giây): ' + Array.from({length: 13}, (_, i) => i + 1).map(s => reach(s) >= RUNS / 2 ? Math.round(med(rs.map(r => r.stageAt[s] != null && r.stageAt[s - 1] != null ? r.stageAt[s] - r.stageAt[s - 1] : NaN).filter(x => !isNaN(x)))) : '').filter(x => x !== '').join(' · '));
  console.log(`  sau 5 phút: tầng ${s5 + 1} · đột phá ${med(rs.map(r => in5(r, 'đột phá')))} lần (hỏng ${med(rs.map(r => in5(r, 'đột phá hỏng')))}) · mục tiêu ${med(rs.map(r => in5(r, 'mục tiêu')))} · kỳ ngộ ${med(rs.map(r => in5(r, 'kỳ ngộ')))} · tính năng mới ${med(rs.map(r => in5(r, 'mở')))} · tổng số việc ${med(rs.map(r => r.ev.filter(e => e[0] <= 300).length))}`);
  console.log(`  mốc (trung vị): đột phá đầu ${mmss(med(rs.map(r => first(r, 'đột phá'))))} · kỳ ngộ đầu ${mmss(med(rs.map(r => first(r, 'kỳ ngộ'))))} · Động phủ ${mmss(med(rs.map(r => first(r, 'mở', 'Động phủ'))))} · trứng ${mmss(med(rs.map(r => first(r, 'nhận trứng')).filter(x => !isNaN(x))))} · nở ${mmss(med(rs.map(r => first(r, 'trứng nở')).filter(x => !isNaN(x))))} · Trúc Cơ ${mmss(at(9))}`);
  console.log(`  quãng lặng dài nhất trong 5 phút đầu: trung vị ${med(gap5)} giây, 9 trên 10 lượt không quá ${pct(gap5, 0.9)} giây · không tính nhập định: ${med(gapHard)} / ${pct(gapHard, 0.9)} giây · nhịp trúng ${med(rs.map(r => r.perfect))}, nhập định ${med(rs.map(r => r.zen))} lần · tuổi lúc hết ${Math.round(T_END / 60)} phút: ${Math.round(med(rs.map(r => r.age)))}`);
  const r = rs[0]; console.log('  một lượt mẫu (5 phút đầu): ' + r.ev.filter(e => e[0] <= 300).map(e => `${mmss(e[0])} ${e[1]}${e[2] ? ' (' + e[2] + ')' : ''}`).join(' | '));
  verdict.push({kind, gap: med(gap5), gap90: pct(gap5, 0.9), hard: med(gapHard), egg: med(rs.map(r => first(r, 'nhận trứng')).filter(x => !isNaN(x))), cave: med(rs.map(r => first(r, 'mở', 'Động phủ'))), tc: at(9)});
}
const m = verdict[0], ok = x => x ? 'đạt' : 'CHƯA ĐẠT';
console.log(`\nChỉ tiêu (người mới): quãng lặng dài nhất ≤ 30 giây: ${m.gap} giây (không tính nhập định: ${m.hard} giây), ${ok(m.gap <= 30)} · đồ chơi mới trong 3 phút: Động phủ ${mmss(m.cave)}, ${ok(m.cave <= 180)} · Trúc Cơ sau 4 tới 7 phút chơi: ${mmss(m.tc)}, ${ok(m.tc >= 240 && m.tc <= 420)}`);
