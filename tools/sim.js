// Mô phỏng cân bằng: người chơi giả lập theo từng đạo lộ, có xung quan, đỡ lôi, bí cảnh, môn hạ, pháp tắc, tông môn, Thiên Kiêu Bảng, Lôi Đài.
// Dùng: node tools/sim.js <core.js> [stage đích] [số lần chạy] [danh sách cấu hình, vd none,kiem,dan,the,tran]
// Mỗi cấu hình: đạo[:tay nghề none|casual|good[:active|idle[:bậc linh căn[:all|bare|nobc|nomh|nopt|notm|noth|nold|nolt[:cốt truyện]]]]]
// Linh thú: Kiếm tu nuôi Hồ, Thể và Trận tu nuôi Quy, còn lại nuôi Lộc; đặt SIM_LT=ho|quy|loc để ép một loài. Đời sau (cốt truyện có chữ số) thì có cố nhân chờ sẵn.
// Cốt truyện: mix (chọn ngẫu nhiên), t, d hoặc c (luôn theo tình, đạo, chấp), kèm một chữ số là số đời đã qua. Ví dụ kiem:casual:active:2:all:t1 = đời thứ hai, thiên về tình.
// Đời sau mặc định mang đạo quả Tĩnh tâm bậc 1 (đời trước giữ đèn). Đặt SIM_FRUIT để đổi: SIM_FRUIT=tat, SIM_FRUIT=den:2,ve,doat (số sau dấu hai chấm là bậc), SIM_FRUIT=none là không có quả nào.
// Đặt TH_CAL=1 để in hệ số sức chiến đấu của người chơi theo từng tiểu cảnh giới (dùng cho hai bảng TH_CL, TH_CH trong core.js)
const fs = require('fs'), vm = require('vm');
const core = fs.readFileSync(process.argv[2], 'utf8');
const TARGET = +(process.argv[3] || 38), RUNS = +(process.argv[4] || 3), WHICH = (process.argv[5] || 'none,kiem,dan,the,tran').split(',');
const mk = () => { const ctx = {console, Date, Math, JSON}; vm.createContext(ctx); vm.runInContext(core + ';globalThis.TD = TD;', ctx); return ctx.TD; };
const ORDER = {
  kiem: ['k1', 'k1', 'k3', 'k2', 'k1', 'k3', 'k5', 'k4', 'k5', 'k6', 'k4', 'k2', 'k7', 'k8', 'k7', 'k8', 'k3', 'k5', 'k4', 'k6', 'k6', 'k2', 'k7', 'k8'],
  dan: ['d3', 'd1', 'd2', 'd3', 'd4', 'd5', 'd4', 'd5', 'd4', 'd5', 'd2', 'd1', 'd7', 'd2', 'd3', 'd1', 'd7', 'd7', 'd6', 'd8', 'd6', 'd8', 'd6', 'd8'],
  the: ['t2', 't1', 't2', 't3', 't2', 't5', 't4', 't5', 't4', 't5', 't4', 't1', 't3', 't7', 't1', 't7', 't3', 't7', 't6', 't8', 't6', 't8', 't6', 't8'],
  tran: ['r3', 'r3', 'r3', 'r5', 'r5', 'r5', 'r4', 'r8', 'r8', 'r8', 'r4', 'r4', 'r6', 'r6', 'r1', 'r2', 'r1', 'r2', 'r1', 'r2', 'r7', 'r6', 'r7', 'r7']};
// tay nghề bắt nhịp: [hụt, trúng, hoàn mỹ]
const SKILL = {none: [1, 0, 0], casual: [0.3, 0.5, 0.2], good: [0.08, 0.5, 0.42]};
const pick = p => { const x = Math.random(); return x < p[0] ? 0 : x < p[0] + p[1] ? 1 : 2; };

function run(cfg) {
  const TD = mk(); TD.load(null);
  let S = TD.S; S.rerolls = 9999;
  if (cfg.lives) { S.meta.lives = cfg.lives; S.meta.fruit = {den: 1}; S.meta.ends = {den: 1}; S.meta.clues = {1: 1, 2: 1}; if (cfg.lt !== false) S.meta.lt = {k: cfg.ltKind, name: 'Cố Nhân', q: 2, lv: 40, bond: 100, st: 2, n: cfg.lives - 1}; }   // đời trước: giữ đèn, đã tìm được hai manh mối
  if (cfg.lives && process.env.SIM_FRUIT != null) { S.meta.fruit = {}; S.meta.ends = {}; for (const x of process.env.SIM_FRUIT.split(',')) { const [k, n] = x.split(':'); if (!k || k === 'none') continue; S.meta.fruit[k] = 1; S.meta.ends[k] = +n || 1; } }
  do { TD.rollChar(); } while (S.root.g !== cfg.grade);
  S.attr = {ngo: 5 + Math.min(2, cfg.lives || 0), van: 5, cot: 5}; S.rerolls = 0; TD.begin('Sim'); S = TD.S;
  const sk = SKILL[cfg.skill], active = cfg.mode === 'active';
  const reached = {0: 0}, snap = {}, info = {coreIn: 0, ltRes: 0, ltFed: 0, ltEvo: [], ltHatch: 0, fails: 0, kiep: [], kiepFails: 0, kiSum: 0, kiN: 0, ktOn: 0, ktN: 0, tk: 0, bn: 0, bcRuns: 0, bcDead: 0, bcClear: 0, bcFloors: 0, thD: 0, thW: 0, thGift: 0, thTalk: 0, ldD: 0, ldW: 0, ldPaid: 0, ldSec: 0, endOpen: [], end: '', hoi: {}};
  let t = 0; const maxT = 70 * 3600; let oi = 0;
  let core0 = 0;
  while (t < maxT && S.stage < TARGET) {
    if (S.mats.core > core0) info.coreIn += S.mats.core - core0; core0 = S.mats.core;   // yêu đan kiếm được (để biết giá hóa hình nặng nhẹ ra sao)
    TD.tick(1, false); t++;
    if (S.evPending) { const ev = TD.nextEvent(); const i = ev.opts.findIndex(o => !o.off); TD.chooseEvent(i < 0 ? ev.opts.length - 1 : i); }
    if (TD.storyInfo().due) story(TD, S, cfg, info, t);   // cốt truyện: hồi nào tới lượt thì đọc và chọn
    if (active && t % 3 === 0 && Math.random() < 0.7) TD.tap(true, 6);
    // đạo lộ
    if (cfg.path && S.stage >= 9) {
      if (!S.path) TD.choosePath(cfg.path);
      const ord = ORDER[cfg.path]; while (oi < ord.length && TD.learn(ord[oi])) oi++;
      if (oi < ord.length && TD.pathInfo().free > 0) { const alt = ord.slice(oi).find(id => TD.learn(id)); if (alt) ord.splice(ord.indexOf(alt, oi), 1); }
    }
    const b = TD.breakInfo(), kiepSoon = b.type === 'kiep' && S.tu >= TD.stageInfo(S.stage).need * 0.97;
    if (S.path === 'the' && S.sk.t2) { if (S.khotu === kiepSoon) TD.toggleKhoTu(); info.ktN++; if (TD.khoTuOn()) info.ktOn++; }
    if (S.path === 'kiem') { info.kiSum += TD.kiNow() / TD.kiCap(); info.kiN++; }
    // đan dược
    if (S.pills.tk > 0 && S.tox < (S.path === 'dan' && S.sk.d5 ? 88 : 40)) { if (!TD.usePill('tk').err) info.tk++; }
    if (S.pills.bn > 0 && !TD.usePill('bn').err) info.bn++;
    if (t % 5 === 0) {
      const wantBn = S.path === 'dan' && S.sk.d4 && S.cave.dl >= 2 && S.boiNguyen + S.pills.bn < 10 * S.sk.d4;
      const ev0 = cfg.lt !== false && S.lt.b ? TD.ltInfo().b.evo : null, saveCore = !!ev0 && ev0.lvOk && ev0.realmOk && !ev0.coreOk;   // thú đã đủ lớn để hóa hình mà thiếu yêu đan: tạm ngừng luyện những thứ tốn yêu đan
      if (wantBn && !saveCore) TD.craft('bn');
      for (const id of ['tk', 'hx', 'pc']) { if (saveCore && id !== 'hx') continue; if (wantBn && id === 'tk' && t % 15 !== 0) continue; if (id === 'hx' && S.pills.hx >= 6) continue; if (id === 'pc' && S.pills.pc >= 1) continue; let n = 0; while (n++ < 3 && TD.craft(id).ok) {} }
      spend(TD, S, cfg);
    }
    // bí cảnh: có lệnh bài và đang khỏe thì đi
    if (cfg.bc !== false && S.stage >= 13 && !S.bc.run && S.bc.tok > 0 && S.hpf > 0.9 && !kiepSoon && t % 7 === 0) {
      runBc(TD, S, sk, info);
      for (const id of ['tu', 'loot', 'hp', 'atk', 'eye', 'tok']) while (TD.bcBuyPerk(id) && false) {}
      const ps = TD.bcInfo().perks.filter(p => p.cost && p.cost <= S.bc.jade).sort((a, b) => a.cost - b.cost); if (ps.length) TD.bcBuyPerk(ps[0].id);
    }
    // môn hạ: thu đồ khi có chỗ, chọn người linh căn tốt nhất, giao đúng sở trường
    if (cfg.mh !== false && S.stage >= 17 && t % 11 === 0) {
      const mi = TD.mhInfo();
      if (!S.mh.cand && mi.wait <= 0 && mi.list.length < mi.slots && S.stones > mi.cost * 3) TD.mhRecruit();
      if (S.mh.cand) { let bi = 0; S.mh.cand.forEach((c, i) => { if (c.g > S.mh.cand[bi].g) bi = i; }); const r = TD.mhTake(bi); if (r.ok) { const d = S.mh.list[S.mh.list.length - 1]; TD.mhAssign(d.id, d.sp === 'guard' ? 'mine' : d.sp === 'alch' && cfg.path !== 'dan' ? 'field' : d.sp); } else TD.mhPass(); }
      if (S.mh.pt !== (cfg.path === 'dan' ? 'dan' : 'tu')) TD.mhSetPt(cfg.path === 'dan' ? 'dan' : 'tu');
    }
    // pháp tắc: có đạo tâm thì ngộ pháp tắc hợp với đạo lộ
    if (cfg.pt !== false && S.stage >= 21 && S.pt.ch > 0 && t % 13 === 0 && !S.bc.run) {
      const law = {kiem: 'kim', the: 'tho', dan: 'thuy', tran: 'hoa'}[cfg.path] || 'hoa', st = TD.ptStart(law);
      if (st.ok) { const hits = []; for (let i = 0; i < st.n; i++) hits.push(pick(sk)); TD.ptFinish(hits); } else if (S.pt.cur == null && (S.pt.lv[law] | 0) >= 10) { const alt = ['hoa', 'kim', 'tho', 'moc', 'thuy'].find(k => (S.pt.lv[k] | 0) < 10); if (alt) { const s2 = TD.ptStart(alt); if (s2.ok) { const hits = []; for (let i = 0; i < s2.n; i++) hits.push(pick(sk)); TD.ptFinish(hits); } } }
    }
    // tông môn: lập phái khi đủ tiền, xây điện, phái đệ tử làm việc khó nhất còn nắm chắc
    if (cfg.tm !== false && S.stage >= 29 && t % 17 === 0) {
      const ti = TD.tmInfo();
      if (!ti.on) { if (S.stones > ti.cost * 2) TD.tmFound('Mô Phỏng Tông'); }
      else {
        for (const h of ti.halls) if (h.cap && !h.top && S.stones > h.cost * 4 && S.mats.ore >= h.ore) { TD.tmHallUp(h.id); break; }
        for (let i = ti.board.length - 1; i >= 0; i--) { const mm = ti.board[i]; if (mm.taken) continue; const w = mm.who.filter(x => !x.busy && x.p >= 0.6).sort((a, b) => a.p - b.p)[0]; if (w) { TD.tmSend(i, w.id); break; } }
      }
    }
    // thiên hạ: tặng lễ, luận đạo khi được, tỷ thí khi có cửa thắng
    if (cfg.th !== false && S.stage >= 6 && t % 13 === 0 && !S.kiep && !S.bc.run) {
      const hi = TD.thInfo();
      if (t % 39 === 0) { const g = hi.list.find(n => !n.me && !n.giftMax && n.cdG === 0 && n.rel > -25); if (g && S.stones > hi.gift * 6 && TD.thGift(g.id).ok) info.thGift++; }
      if (hi.tk > 0) { const f = hi.list.filter(n => !n.me && n.canTalk && n.cdT === 0).sort((a, b) => b.lead - a.lead)[0]; if (f && TD.thTalk(f.id).ok) info.thTalk++; }
      if (S.hpf > 0.9 && !kiepSoon) {
        const ok = active ? ['chắc thắng', 'nhỉnh hơn', 'ngang ngửa'] : ['chắc thắng', 'nhỉnh hơn'];
        const tg = hi.list.filter(n => !n.me && n.takes && n.cdD === 0 && ok.includes(n.odds)).sort((a, b) => a.rank - b.rank)[0];
        if (tg) { const r = TD.thDuel(tg.id, [pick(sk), pick(sk), pick(sk)]); info.thD++; if (r.win) info.thW++; }
      }
    }
    // lôi đài: dựng hai bóng mẫu, còn lượt thưởng và có cửa thắng thì đấu đồng cảnh với bóng khó nhất còn nắm được
    if (cfg.ld !== false && S.stage >= 6 && t % 13 === 6 && !S.kiep && !S.bc.run) {
      if (!S.meta.ld.list.length) TD.ldSample();
      const li = TD.ldInfo();
      if (li.ch > 0 && S.hpf > 0.9 && !kiepSoon) {
        const ok = active ? ['chắc thắng', 'nhỉnh hơn', 'ngang ngửa'] : ['chắc thắng', 'nhỉnh hơn'];
        const tg = li.list.filter(x => !x.me && !x.cd && ok.includes(x.oddsSame)).sort((a, b) => b.pow - a.pow)[0];
        if (tg) { const r = TD.ldDuel(tg.id, true, [pick(sk), pick(sk), pick(sk)]); info.ldD++; if (r.win) info.ldW++; if (r.paid) { info.ldPaid++; info.ldSec += r.tu / TD.rate(); } }
      }
    }
    // linh thú: nhận trứng (hoặc nhận lại cố nhân), ấp, cho ăn món ưa khi dư, cộng minh khi có lượt, hóa hình khi đủ điều kiện
    if (cfg.lt !== false && t % 7 === 3 && !S.kiep && !S.bc.run) {
      const li = TD.ltInfo();
      if (li.state === 'old') TD.ltReunion(true);
      else if (li.state === 'offer') TD.ltPick(cfg.ltKind);
      else if (li.state === 'egg' && li.egg.ready) { const st = TD.ltHatchStart(); if (st.ok) { const h = []; for (let i = 0; i < st.n; i++) h.push(pick(sk)); TD.ltHatchFinish(h); info.ltHatch = t; } }
      else if (li.state === 'beast') {
        const lb = li.b;
        if (lb.hurt && S.pills.hx >= 4) TD.ltHeal();
        if (lb.evo && lb.evo.ok) { const st = TD.ltEvoStart(); if (st.ok) { const h = []; for (let i = 0; i < st.n; i++) h.push(pick(sk)); const o = TD.ltEvoFinish(h); if (o && !o.err) info.ltEvo.push(Math.round(t / 60)); } }
        else if (li.ch > 0 && !lb.hurt && (active || t % 600 < 7)) { const st = TD.ltResStart(); if (st.ok) { const h = []; for (let i = 0; i < st.n; i++) h.push(pick(sk)); TD.ltResFinish(h); info.ltRes++; } }
        if (!lb.capped && !lb.top && lb.full < 40 && (active || t % 600 < 7)) {   // cho ăn món ưa, chừa lại phần cho hóa hình, luyện đan và xây điện
          const keep = {herb: 60, core: (lb.evo ? lb.evo.core : 0) + 20, ore: 60}[lb.favId], f = li.foods.find(x => x.id === lb.favId), n = Math.min(f.max, Math.floor(f.have - keep));
          if (n > 0) { const r = TD.ltFeed(lb.favId, n); if (r.ok) info.ltFed += r.n; }
        }
      }
    }
    // lịch luyện
    const gap = S.path === 'kiem' && S.sk.k2 ? (S.sk.k2 === 3 ? 2 : 3) : 3;
    if (S.stage >= 1 && t % gap === 0 && (active || t % 9 === 0) && !(kiepSoon && S.hpf < 0.97)) hunt(TD, S);
    // đột phá
    if (b.ready) {
      if (b.type === 'kiep') {
        if (S.pills.pc > 0 && !S.pcReady) TD.usePill('pc');
        const b2 = TD.breakInfo(), avg = sk[0] * TD.blockMul(0) + sk[1] * TD.blockMul(1) + sk[2] * TD.blockMul(2), heal = S.path === 'dan' ? 0.5 + 0.1 * (S.sk.d2 || 0) : 0.5;
        const need = b2.per * avg * (b2.strikes - b2.absorb), have = S.hpf + heal * Math.min(S.pills.hx, b2.strikes - 1) - 0.1;
        if (S.hpf > 0.95 && (need < have || S.tu >= TD.stageInfo(S.stage).need * 1.9)) {
          TD.kiepStart(); let r, used = 0; const hx0 = S.pills.hx;
          do { if (S.hpf < b2.per * TD.blockMul(0) * 1.1 && S.pills.hx > 0 && !TD.usePill('hx').err) used++; r = TD.kiepStrike(pick(sk)); } while (r && !r.dead && !r.done);
          info.kiep.push(`${r.dead ? TD.stageName(S.stage + 1).realm : TD.stageName(S.stage).realm}:${b2.strikes}x${(b2.per * 100).toFixed(0)}% giáp×${(1 + TD.gearBonus('a')).toFixed(1)} hx${used}/${hx0} ${r.dead ? 'CHẾT' : 'qua'}`);
          if (r.dead) info.kiepFails++;
        }
      } else {
        if (b.major && S.pills.pc > 0 && !S.pcReady) TD.usePill('pc');
        const bonus = [0, 1, 2].reduce(a => { const x = pick(sk); return a + (x === 2 ? 0.06 : x === 1 ? 0.04 : 0); }, 0);
        const r = TD.tryBreak(false, bonus); if (r && !r.ok) info.fails++;
      }
    }
    if (reached[S.stage] == null) { reached[S.stage] = t; snap[S.stage] = {mult: TD.rate() / Math.pow(4, TD.stageInfo(S.stage).r), age: S.age, life: TD.lifeMax(), cave: {...S.cave}, tech: {...S.tech}, zoneMax: S.zoneMax, zone: S.zone, kiz: TD.kiZone(), stones: S.stones, hx: S.pills.hx, lt: S.lt.b ? `${S.lt.b.lv}/${S.lt.b.st}/${Math.floor(S.lt.b.bond)}/${TD.ltInfo().b.pow.toFixed(2)}` : S.lt.egg ? 'trứng' : '-'}; }
    if (S.stage >= 6 && snap[S.stage] && snap[S.stage].rho == null) { const pr = TD.ldProbe(); snap[S.stage].rho = pr.c / pr.ref; snap[S.stage].k = pr.k; }   // sức của người chơi so với mặt bằng Lôi Đài lúc vừa tới tiểu cảnh giới này
    if (process.env.TH_CAL && snap[S.stage] && snap[S.stage].ce == null) {   // hệ số c để một đối thủ 100·P·c máu, 12·P·c công là ngang ngửa với người chơi lúc vừa tới tiểu cảnh giới này
      const P = TD.power(S.stage); let lo = 0.05, hi = 400; const hp0 = S.hpf; S.hpf = 1;
      for (let i = 0; i < 40; i++) { const c = Math.sqrt(lo * hi); if (TD.thProbe(100 * P * c, 12 * P * c) < 1) lo = c; else hi = c; }
      S.hpf = hp0; snap[S.stage].ce = Math.sqrt(lo * hi);
    }
    if (cfg.th !== false && S.stage >= 6 && snap[S.stage] && snap[S.stage].th == null) { const hi = TD.thInfo(), L = hi.list.filter(n => !n.me); snap[S.stage].th = {rank: hi.rank, easy: L.filter(n => n.odds === 'chắc thắng' || n.odds === 'nhỉnh hơn').length, even: L.filter(n => n.odds === 'ngang ngửa').length, hard: L.filter(n => n.odds === 'lép vế' || n.odds === 'quá sức').length, list: L.map(n => n.lead + ':' + n.odds).join(', ')}; }
  }
  if (S.stage > TD.LAST) for (let i = 0; i < 600 && !S.st.end; i++) { TD.tick(1, false); t++; if (TD.storyInfo().due) story(TD, S, cfg, info, t); }   // phi thăng rồi: chờ hồi cuối và chọn kết cục
  info.tEnd = t;
  return {reached, snap, info, TD};
}
const END_PREF = ['van', 'dong', 'tat', 've', 'doat', 'den'];   // kết cục nào mở thì ưu tiên cái khó hơn
function story(TD, S, cfg, info, t) {
  const h = TD.storyOpen(); if (!h) return; let i;
  if (h.id === 10) { info.endOpen = h.opts.filter(o => !o.off).map(o => o.end); const want = END_PREF.find(e => info.endOpen.includes(e)); i = h.opts.findIndex(o => o.end === want); }
  else { const ok = h.opts.map((o, j) => o.off ? -1 : j).filter(j => j >= 0), pref = cfg.story === 'mix' ? null : ok.find(j => h.opts[j].ax === cfg.story); i = pref != null ? pref : ok[Math.floor(Math.random() * ok.length)]; }
  info.hoi[h.id] = Math.round(t / 60);
  const r = TD.storyChoose(i); if (r && r.end) info.end = r.end.id;
}
function runBc(TD, S, sk, info) {
  const th = TD.bcInfo().offer[0].id; if (TD.bcEnter(th).err) return;
  for (let guard = 0; guard < 80; guard++) {
    const v = TD.bcInfo().run; if (!v) break;
    if (v.phase === 'pick') {
      const hp = S.hpf, score = d => {
        if (d.k === 'tuyen') return hp < 0.7 ? 5 : 1; if (d.k === 'bia') return 4; if (d.k === 'ruong') return 3.5; if (d.k === 'cam') return hp > 0.5 ? 3 : 0.5; if (d.k === 'fog') return hp > 0.6 ? 2.5 : 0.8;
        const thr = TD.bcThreat(d.k); return thr < hp * 0.35 ? 3.2 - thr : thr < hp * 0.7 ? 1 : -5; };
      if (v.doors.length === 1 && S.hpf < 0.75 && v.hx > 0 && S.pills.hx > 0) TD.usePill('hx');
      let bi = 0, bs = -99; v.doors.forEach((d, i) => { const sc = score(d); if (sc > bs) { bs = sc; bi = i; } });
      if (bs < 0) { info.bcFloors += v.floor - 1; info.bcRuns++; TD.bcLeave(); break; }
      let r = TD.bcPick(bi); if (r && r.trap) r = TD.bcTrap([pick(sk), pick(sk), pick(sk)]);
      if (!r) break;
      if (r.end) { if (r.dead) info.bcDead++; if (r.done) info.bcClear++; info.bcFloors += r.floor; info.bcRuns++; break; }
    } else if (v.phase === 'after') {
      if (S.hpf < 0.45 && v.hx > 0 && S.pills.hx > 0) TD.usePill('hx');
      if (S.hpf < 0.4 || v.floor >= 9) { info.bcFloors += v.floor; info.bcRuns++; TD.bcLeave(); break; }
      TD.bcDown();
    } else break;
  }
}
function spend(TD, S, cfg) {
  for (let guard = 0; guard < 20; guard++) {
    const opts = [];
    if (S.stage >= 3) {
      opts.push(['tl', TD.caveCost('tl'), () => TD.caveUp('tl')]);
      if (S.cave.lm < S.cave.tl + 1) opts.push(['lm', TD.caveCost('lm'), () => TD.caveUp('lm')]);
      if (S.cave.ld < (cfg.path === 'dan' ? 9 : 4)) opts.push(['ld', TD.caveCost('ld'), () => TD.caveUp('ld')]);
      if (S.cave.dl < (S.stage >= 9 ? (cfg.path === 'dan' ? 7 : 4) : 2)) opts.push(['dl', TD.caveCost('dl'), () => TD.caveUp('dl')]);
    }
    if (S.tech.lvl < 9) opts.push(['tech', TD.techCost(), () => TD.techUp()]);
    for (const k of ['w', 'a', 'c']) if (S.gear[k] && S.glv[k] < 9) { const c = TD.enhCost(k); if (S.mats.ore >= c.ore) opts.push(['enh' + k, c.stones * 1.5, () => TD.enhance(k)]); }
    if (S.stage >= 5) {
      S.market.gear.forEach((it, i) => { const cur = S.gear[it.slot]; if (!cur || TD.itemBonus(it) > TD.itemBonus(cur)) opts.push(['gear', TD.gearPrice(it), () => TD.buyGear(i)]); });
      if (S.market.stock.pc > 0 && S.pills.pc < 1) opts.push(['pc', TD.price('pc'), () => TD.buy('pc')]);
      if (S.market.tech != null && S.market.tech > S.tech.tier) opts.push(['mtech', TD.techPrice(S.market.tech), () => TD.buyTech()]);
    }
    opts.sort((a, b) => a[1] - b[1]);
    if (!opts.length || S.stones < opts[0][1]) return;
    if (!opts[0][2]()) return;
  }
}
function hunt(TD, S) {
  if (S.hpf < 0.45) { if (S.pills.hx > 3) TD.usePill('hx'); return; }
  for (let z = 0; z <= S.zoneMax; z++) {
    if (S.bossDone[z]) continue;
    if (TD.threat('mob', z) < 0.4) {
      S.zone = z;
      if ((S.kills[z] || 0) >= TD.BOSS_KILLS && S.bossCd <= 0 && TD.threat('boss', z) < 0.8 * S.hpf) { TD.hunt('boss'); return; }
      if ((S.kills[z] || 0) < TD.BOSS_KILLS) { TD.hunt('mob'); return; }
    }
    break;
  }
  let best = 0; for (let z = 0; z <= S.zoneMax; z++) if (TD.threat('mob', z) < 0.3) best = z;
  S.zone = best; TD.hunt('mob');
}
const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const MARK = [5, 9, 13, 17, 21, 25, 29, 33, 37, 38].filter(s => s <= TARGET);
const rows = [], steps = [];   // SIM_STEPS=1: in thêm số phút của từng tiểu cảnh giới, để soi quãng nào chậm bất thường
for (const w of WHICH) {
  const [p, skill = 'casual', mode = 'active', grade = '2', bc = 'bc', st = 'mix'] = w.split(':');
  const cfg = {path: p === 'none' ? null : p, skill, mode, grade: +grade, bc: bc !== 'nobc' && bc !== 'bare', mh: bc !== 'nomh' && bc !== 'bare', pt: bc !== 'nopt' && bc !== 'bare', tm: bc !== 'notm' && bc !== 'bare', th: bc !== 'noth' && bc !== 'bare', ld: bc !== 'nold' && bc !== 'bare', lt: bc !== 'nolt' && bc !== 'bare', ltKind: process.env.SIM_LT || ({kiem: 'ho', the: 'quy', tran: 'quy'})[p] || 'loc', story: st.replace(/\d/g, '') || 'mix', lives: +(st.match(/\d/) || [0])[0]};
  const runs = []; for (let i = 0; i < RUNS; i++) runs.push(run(cfg));
  const TD = runs[0].TD, r0 = runs[0];
  const times = MARK.map(s => { const ts = runs.map(r => r.reached[s]).filter(x => x != null); return ts.length === RUNS ? (med(ts) / 60).toFixed(0) : ts.length ? '(' + (med(ts) / 60).toFixed(0) + ')' : '—'; });
  rows.push([w.padEnd(22), ...times.map(x => String(x).padStart(6))].join(' '));
  if (process.env.SIM_STEPS) { const per = []; for (let st2 = 1; st2 <= TARGET; st2++) { const ds = runs.map(r => r.reached[st2] != null && r.reached[st2 - 1] != null ? r.reached[st2] - r.reached[st2 - 1] : null).filter(x => x != null); per.push(ds.length ? (med(ds) / 60).toFixed(1) : '—'); } steps.push(w + ': phút cho từng tiểu cảnh giới (1→' + TARGET + '): ' + per.join(' ')); }
  const ex = [];
  if (cfg.path === 'kiem') ex.push('Kiếm ý trung bình ' + (100 * r0.info.kiSum / Math.max(1, r0.info.kiN)).toFixed(0) + '% trần');
  if (cfg.path === 'the') ex.push('Khổ tu bật ' + (100 * r0.info.ktOn / Math.max(1, r0.info.ktN)).toFixed(0) + '% thời gian');
  if (cfg.path === 'dan') ex.push('Bồi nguyên ' + r0.info.bn + ' viên');
  if (r0.TD.S.tm.on) { const ti = r0.TD.tmInfo(); ex.push(`tông môn ${ti.rank}, danh vọng ${ti.rep}, ${ti.done} nhiệm vụ, môn nhân ${ti.mem}, điện ${ti.halls.map(h => h.lv).join('/')}`); }
  if (cfg.th && r0.TD.S.th.npcs.length) {
    const col = s => { const xs = runs.map(r => r.snap[s] && r.snap[s].th).filter(Boolean); return xs.length ? `${med(xs.map(x => x.rank))}(${med(xs.map(x => x.easy))}/${med(xs.map(x => x.even))}/${med(xs.map(x => x.hard))})` : '-'; };
    ex.push(`\n    thiên kiêu, hạng tại mốc (dễ/ngang/khó): ${MARK.map(col).join(' ')} | tỷ thí thắng ${runs.map(r => r.info.thW + '/' + r.info.thD).join(', ')} | tặng lễ ${r0.info.thGift}, luận đạo ${r0.info.thTalk}, tri kỷ ${r0.TD.S.th.npcs.filter(n => n.rel >= 60).length}, đạo hữu ${r0.TD.S.th.npcs.filter(n => n.rel >= 25).length}, có oán ${r0.TD.S.th.npcs.filter(n => n.rel <= -25).length}, hạng cuối ${r0.TD.thInfo().rank}`);
  }
  if (process.env.TH_CAL && cfg.th) for (const st of [6, 7, 9, 13, 21, 29, 33, 36, 37, 38]) if (r0.snap[st] && r0.snap[st].th) console.log(`BẢNG lúc tới ${TD.stageName(st).full} (hạng ${r0.snap[st].th.rank}; chênh tiểu cảnh giới:cửa thắng): ${r0.snap[st].th.list}`);
  if (process.env.TH_CAL) console.log('CAL ' + w + ' ' + Array.from({length: TARGET + 1}, (_, st) => { const xs = runs.map(r => r.snap[st] && r.snap[st].ce).filter(Boolean); return xs.length ? med(xs).toFixed(2) : '-'; }).join(' '));
  { const S0 = r0.TD.S, cnt = {}; for (const r of runs) for (const e of r.info.endOpen) cnt[e] = (cnt[e] || 0) + 1;
    ex.push(`\n    cốt truyện${cfg.lives ? ' (đời thứ ' + (cfg.lives + 1) + ')' : ''}: hồi ${Object.keys(S0.st.seen).length}/10 lúc phút ${Object.keys(r0.info.hoi).map(k => r0.info.hoi[k]).join(',')} · tình/đạo/chấp ${S0.st.ax.t}/${S0.st.ax.d}/${S0.st.ax.c} · manh mối ${Object.keys(S0.meta.clues).join('')} · chuỗi ${S0.st.c.a}/${S0.st.c.b}/${S0.st.c.c} · truyện ký ${S0.ck.length} việc, ${r0.TD.chronicle().plain.length} ký tự`
      + ` · kết cục mở trong ${runs.length} lần: ${END_PREF.filter(e => cnt[e]).map(e => e + ' ' + cnt[e]).join(', ') || 'chưa tới'} · đã chọn ${runs.map(r => r.info.end || '-').join(',')}`); }
  { const col = s => { const xs = runs.map(r => r.snap[s] && r.snap[s].rho).filter(x => x != null); return xs.length ? med(xs).toFixed(2) : '-'; };
    ex.push(`\n    lôi đài: sức so với mặt bằng tại mốc ${MARK.map(col).join(' ')} · tay nghề nhịp ${r0.TD.ldProbe().k}` + (cfg.ld ? ` · ${runs.map(r => r.info.ldW + '/' + r.info.ldD).join(', ')} trận thắng · có thưởng ${runs.map(r => r.info.ldPaid).join(', ')} · thưởng cả đời bằng ${runs.map(r => (r.info.ldSec / 60).toFixed(0)).join(', ')} phút tu luyện` : ' · không lên đài')); }
  if (cfg.lt) { const b = r0.TD.S.lt.b; ex.push(`\n    linh thú (${cfg.ltKind}): cấp/hình thái/độ thân/sức tại mốc ${MARK.map(s => r0.snap[s] ? r0.snap[s].lt : '-').join(' ')} · nở phút ${Math.round(r0.info.ltHatch / 60)} · hóa hình phút ${r0.info.ltEvo.join(',') || '—'} · cộng minh ${r0.info.ltRes} buổi · ăn ${r0.info.ltFed} phần · yêu đan kiếm được cả đời ${runs.map(r => Math.round(r.info.coreIn)).join(', ')} · số lần hóa hình ${runs.map(r => r.info.ltEvo.length).join('')} · cuối đời ${b ? 'cấp ' + b.lv + ', ' + r0.TD.ltInfo().b.form + ', tư chất ' + r0.TD.ltInfo().b.qName + ', ' + r0.TD.ltInfo().b.fx.join(', ') : 'không có'}`); }
  if (process.env.CK_DUMP) console.log('\n===== TRUYỆN KÝ ' + w + ' =====\n' + r0.TD.chronicle().plain + '\n');
  if (r0.TD.S.pt.n) ex.push('pháp tắc ' + JSON.stringify(r0.TD.S.pt.lv) + ' sau ' + r0.TD.S.pt.n + ' buổi');
  if (r0.TD.S.mh.list.length) ex.push('đệ tử ' + r0.TD.S.mh.list.map(d => d.lv + ':' + d.job).join(','));
  if (r0.info.bcRuns) ex.push(`bí cảnh ${r0.info.bcRuns} chuyến, tầng TB ${(r0.info.bcFloors / r0.info.bcRuns).toFixed(1)}, gục ${r0.info.bcDead}, thông ${r0.info.bcClear}, sâu nhất ${r0.TD.S.bc.best}, cổ ngọc còn ${r0.TD.S.bc.jade}, bí thuật ${JSON.stringify(r0.TD.S.bc.perks)}`);
  console.log(`\n--- ${w}: hệ số tu luyện lúc tới mốc: ${MARK.map(s => r0.snap[s] ? 'x' + r0.snap[s].mult.toFixed(1) : '-').join(' ')} | vùng/hợp: ${MARK.map(s => r0.snap[s] ? r0.snap[s].zoneMax + '/' + r0.snap[s].kiz : '-').join(' ')}`);
  console.log(`    TKĐ đã uống ${r0.info.tk} | đột phá hỏng ${runs.map(r => r.info.fails).join(',')} | kiếp hỏng ${runs.map(r => r.info.kiepFails + '/' + r.info.kiep.length).join(', ')} ${ex.join(' | ')}`);
  console.log('    kiếp:', r0.info.kiep.join(' | '));
}
console.log('\nPhút tới mốc (trung vị):\n' + 'cấu hình'.padEnd(22) + ' ' + MARK.map(s => mk().stageName(s).realm.split(' ').map(x => x[0]).join('').padStart(4) + String(s).padStart(2)).join(' '));
if (steps.length) console.log("\n" + steps.join("\n"));
console.log(rows.join('\n'));
