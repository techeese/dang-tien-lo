// Chạy thử game trong Chromium khung điện thoại: bấm qua các luồng chính, gom lỗi console, chụp vài màn.
// Dùng: node smoke.js <index.html> <thư mục ảnh> [2d|3d|low]
// Mặc định chạy cảnh Cổ điển (2d): nhanh và ổn định trên máy thử không có GPU. Thêm 3d hoặc low để chạy cùng các bước ấy trên cảnh three.js.
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const path = require('path');
const mode = /^(2d|3d|low)$/.test(process.argv[4] || '') ? process.argv[4] : '2d';
const base = 'file://' + path.resolve(process.argv[2]), file = base + '?gfx=' + mode;
const out = path.resolve(process.argv[3] || '.');

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 740 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  const step = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '::', e.message.split('\n')[0]); } };
  const shot = n => page.screenshot({ path: path.join(out, n + '.png') });
  const ff = sec => page.evaluate(s => { TD.tick(s, false); }, sec);
  const sheetOpen = () => page.locator('#sheet.on').count();
  const closeSheet = async () => { for (let i = 0; i < 4 && await sheetOpen(); i++) { await page.waitForTimeout(380); const b = page.locator('#sheet [data-act="close"]'); if (await b.count()) await b.first().tap(); await page.waitForTimeout(250); } };
  const qn = () => page.evaluate(() => Object.keys(TD.S.qd).length);
  // chạm đúng lúc vòng nhịp chạm vòng vàng; trả về số lần đã chạm. Chạm từ bên trong trang (theo từng khung hình) để không lệ thuộc độ trễ của đường điều khiển từ ngoài.
  const ride = (maxMs, want) => page.evaluate(([maxMs, want]) => new Promise(res => {
    const cv = document.querySelector('#cv'), t0 = performance.now(); let n = 0, last = -1e9;
    const f = () => {
      const now = performance.now(); if (now - t0 > maxMs) return res(n);
      const p = DTL_DEBUG.Scene.debug.pulse;
      if (p && p.eta != null && p.eta < 0.035 && p.eta > -0.1 && (want == null || n < want)) { if (now - last > 160) { const b = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, clientX: b.left + b.width * 0.3, clientY: b.top + b.height * 0.6, pointerType: 'touch', isPrimary: true})); n++; last = now; } }
      else if (!p && n) return res(n);
      requestAnimationFrame(f);
    }; requestAnimationFrame(f);
  }), [maxMs, want]);
  const tapScene = async () => { const b = await page.locator('#cv').boundingBox(); await page.touchscreen.tap(b.x + b.width * 0.3, b.y + b.height * 0.6); };

const skipCm = async pg => { for (let i = 0; i < 12 && !(await pg.locator('#comic.on').count()); i++) await pg.waitForTimeout(50); if (await pg.locator('#comic.on').count()) { await pg.locator('#cm-skip').tap(); await pg.waitForTimeout(350); } };   // bản 0.10: truyện mở đầu hiện trước và sau màn tạo nhân vật; các bài thử cũ bỏ qua nó (tools/intro-flow.js thử riêng)
  await page.goto(file); await page.waitForTimeout(400);
  await step('trắc linh căn + nhập đạo', async () => {
    await skipCm(page); await page.fill('#in-name', 'Thanh <b>Vân</b>'); await page.tap('#btn-roll'); await page.waitForTimeout(100); await page.tap('#btn-go'); await skipCm(page); await page.waitForTimeout(900);
    if (await page.locator('#creator.on').count()) throw new Error('creator còn hiện');
    if ((await page.locator('#h-name').innerHTML()).includes('<b>')) throw new Error('tên chưa được escape');
  });
  await page.evaluate(() => { TD.S.st.cd = 1e12; });   // các bước cũ không muốn hồi truyện chen vào; cốt truyện có bước riêng ở dưới
  await step('hướng dẫn bước 1: chờ chạm trúng nhịp', async () => {
    if (await page.locator('#coach[hidden]').count()) throw new Error('không hiện hướng dẫn'); await shot('1-coach');
    if (!(await page.locator('#coach-next[hidden]').count())) throw new Error('bước 1 lẽ ra phải chờ chạm');
    for (let i = 0; i < 40; i++) { await tapScene(); await page.waitForTimeout(180); if ((await page.evaluate(() => TD.S.stat.perfect)) > 0) break; }
    await page.waitForTimeout(1100); const n = await page.locator('#coach-n').innerText(); if (n !== '2/3') throw new Error('không sang bước 2: ' + n);
  });
  await step('hướng dẫn bước 2, 3 rồi kết thúc', async () => {
    await page.tap('#coach-next'); await page.waitForTimeout(250); await shot('2-coach3'); await page.tap('#coach-next'); await page.waitForTimeout(250);
    if (!(await page.locator('#coach[hidden]').count())) throw new Error('hướng dẫn chưa tắt'); if ((await page.evaluate(() => TD.S.tut)) !== 1) throw new Error('tut chưa ghi');
    await shot('3-main');
  });
  await step('mục tiêu: xem, nhận thưởng, sang mục tiêu kế', async () => {
    await page.tap('#quest'); await page.waitForTimeout(450); if (!(await sheetOpen())) throw new Error('bảng mục tiêu không mở'); await shot('4-quest'); await closeSheet();
    await page.evaluate(() => { TD.S.stat.perfect = 3; }); await page.waitForTimeout(400);
    if ((await page.locator('#q-p').innerText()) !== 'Nhận thưởng') throw new Error('không báo nhận thưởng');
    const s0 = await page.evaluate(() => TD.S.stones); await page.tap('#quest'); await page.waitForTimeout(450); await page.locator('#sheet [data-act="qclaim"]').tap(); await page.waitForTimeout(450);
    const st = [await page.evaluate(() => TD.S.stones), await qn()]; if (!(st[0] > s0) || st[1] !== 1) throw new Error('chưa nhận thưởng ' + st);
    if (!(await page.locator('#sheet h2').innerText()).includes('Đột phá')) throw new Error('không hiện mục tiêu kế'); await closeSheet();
  });
  await step('đột phá tầng 2 có xung quan + bảng mở Lịch luyện', async () => {
    await page.evaluate(() => { window.__bonus = null; const o = TD.tryBreak; TD.tryBreak = (a, b) => { if (!a) window.__bonus = b; return o(a, b); }; });
    await ff(80); await page.waitForTimeout(400); await page.tap('#b-break'); await page.waitForTimeout(300);
    if (!(await page.locator('#b-break[disabled]').count())) throw new Error('nút đột phá chưa khóa lúc xung quan'); await page.waitForTimeout(600); await shot('4b-surge');
    const n = await ride(6000, 3); await page.waitForTimeout(900);
    const bonus = await page.evaluate(() => window.__bonus); console.log('      xung quan: chạm', n, 'lần, thêm', bonus);
    if (!(bonus >= 0.08)) throw new Error('xung quan không cộng tỷ lệ: ' + bonus);
    if ((await page.evaluate(() => TD.S.stage)) !== 1) throw new Error('chưa lên tầng 2');
    if (!(await page.locator('#sheet h2').innerText()).includes('Lịch luyện')) throw new Error('không có bảng mở mục'); await page.waitForTimeout(380);
    await page.locator('#sheet [data-act="goTab"]').tap(); await page.waitForTimeout(400);
    if (!(await page.locator('#tab-hunt[aria-selected="true"]').count())) throw new Error('không chuyển sang Lịch luyện');
  });
  await step('lịch luyện: săn, hình giao chiến, tự săn', async () => {
    await page.tap('#b-hunt'); await page.waitForTimeout(260); await shot('5-hunt'); for (let i = 0; i < 3; i++) { await page.tap('#b-hunt'); await page.waitForTimeout(150); }
    const f = await page.evaluate(() => TD.S.stat.fights); if (f < 3) throw new Error('fights=' + f);
    await page.evaluate(() => { TD.S.hpf = 1; TD.S.resting = false; }); await page.tap('#b-auto'); await page.waitForTimeout(3500); if ((await page.evaluate(() => TD.S.stat.fights)) <= f) throw new Error('tự săn không chạy');
    if (!(await page.evaluate(() => TD.S.flags.auto))) throw new Error('chưa ghi cờ tự săn'); await page.tap('#b-auto');
  });
  await step('mục tiêu: chỉ tới nút cần bấm', async () => {
    await page.evaluate(() => { TD.QUESTS.slice(0, 7).forEach(q => { TD.S.qd[q.id] = 1; }); TD.S.stage = 4; TD.S.stones = 5000; }); await ff(0.3); await page.waitForTimeout(350);
    await page.tap('#quest'); await page.waitForTimeout(450); await page.locator('#sheet [data-act="qgo"]').tap(); await page.waitForTimeout(450);
    if (!(await page.locator('#tab-cave[aria-selected="true"]').count())) throw new Error('không chuyển sang Động phủ');
    if (!(await page.locator('[data-act="up"][data-id="tl"].pulse').count())) throw new Error('không làm nổi nút'); await shot('6-cave');
  });
  await step('cẩm nang', async () => { await page.tap('#btn-help'); await page.waitForTimeout(450); const n = await page.locator('#sheet details').count(); if (n < 9) throw new Error('thiếu mục: ' + n); await page.locator('#sheet details').nth(1).locator('summary').tap(); await page.waitForTimeout(200); await shot('7-help'); await closeSheet(); });
  await step('kỳ ngộ: mọi sự kiện, mọi lựa chọn', async () => {
    console.log('     ', await page.evaluate(() => { const S = TD.S; const seen = new Set(); let n = 0; S.stage = 10; S.cave.ld = 1; S.stones = 1e6; S.pills.hx = 5;
      for (let i = 0; i < 600; i++) { S.evPending = true; const ev = TD.nextEvent(); seen.add(ev.title); const t = TD.chooseEvent(i % ev.opts.length); if (typeof t !== 'string' || !t) throw new Error('kết quả rỗng: ' + ev.title); n++; if (S.stones < 1e5) S.stones = 1e6; }
      S.buffs = []; return [...seen].length + ' sự kiện, ' + n + ' lần chọn'; }));
  });
  await step('kỳ ngộ qua giao diện', async () => {
    await page.tap('#tab-tu'); await page.evaluate(() => { TD.S.evPending = true; }); await page.waitForTimeout(700); if (!(await sheetOpen())) throw new Error('bảng kỳ ngộ không mở');
    await page.locator('#sheet .opt:not([disabled])').first().tap(); await page.waitForTimeout(500); await closeSheet(); if (await sheetOpen()) throw new Error('bảng không đóng');
  });
  await step('các mục + bố cục không tràn ngang', async () => {
    for (const t of ['me', 'cave', 'mk', 'hunt', 'tu']) {
      await page.evaluate(() => { TD.S.market.t = 0; }); await ff(1); await page.tap('#tab-' + t); await page.waitForTimeout(250);
      if (!(await page.locator('#view > *').count())) throw new Error('mục rỗng: ' + t);
      const o = await page.evaluate(() => { const v = document.querySelector('#view'); return [document.documentElement.scrollWidth, innerWidth, v.scrollWidth, v.clientWidth]; }); if (o[0] > o[1] || o[2] > o[3]) throw new Error(t + ' tràn ngang ' + o.join('/'));
    }
    await page.tap('#tab-me'); await page.waitForTimeout(250); await shot('8-me');
  });
  await step('động phủ + phường thị + cường hóa', async () => {
    await page.tap('#tab-cave'); await page.evaluate(() => { TD.S.stones = 1e7; TD.S.mats.herb = 50; TD.S.mats.core = 20; TD.S.mats.ore = 30; }); await page.waitForTimeout(400);
    for (const k of ['tl', 'ld', 'lm', 'dl', 'dl']) { await page.locator(`[data-act="up"][data-id="${k}"]`).tap(); await page.waitForTimeout(80); }
    for (let i = 0; i < 6; i++) { await page.locator('[data-act="craft"][data-id="hx"]').tap(); await page.waitForTimeout(60); }
    if (!(await page.evaluate(() => TD.S.stat.crafted))) throw new Error('chưa đếm luyện đan');
    await page.tap('#tab-mk'); await page.waitForTimeout(300); await page.locator('[data-act="buy"][data-id="hx"]').tap(); await page.waitForTimeout(100);
    if (!(await page.evaluate(() => TD.S.stat.bought))) throw new Error('chưa đếm mua hàng');
    await page.tap('#tab-me'); await page.waitForTimeout(300); const e = page.locator('[data-act="enh"]:not([disabled])'); if (await e.count()) { await e.first().tap(); await page.waitForTimeout(100); }
  });
  await step('pháp bảo: món hết cường hóa được thì ghi rõ, món Thiên phẩm bậc 9 +9 ghi Kịch trần', async () => {
    const keep = await page.evaluate(() => { const S = TD.S, k = JSON.stringify([S.gear, S.glv]); S.gear.w = {slot: 'w', tier: 8, rar: 4, name: 'Vô Cực Đao'}; S.glv.w = 9; S.gear.a = {slot: 'a', tier: 2, rar: 2, name: 'Huyền Thiết Giáp'}; S.glv.a = 9; S.gear.c = {slot: 'c', tier: 8, rar: 4, name: 'Vô Cực Ngọc Bội'}; S.glv.c = 8; return k; });
    await page.tap('#tab-tu'); await page.waitForTimeout(200); await page.tap('#tab-me'); await page.waitForTimeout(400);
    const r = await page.evaluate(() => ({max: [...document.querySelectorAll('#view .chip.max')].map(x => x.textContent), cap: [...document.querySelectorAll('#view .chip:not(.max)')].map(x => x.textContent).filter(x => /tối đa/.test(x)), enh: document.querySelectorAll('#view [data-act="enh"]').length, w: Math.round(TD.gearBonus('w') * 100), txt: document.querySelector('#view').innerText}));
    await page.evaluate(k => { const S = TD.S, v = JSON.parse(k); S.gear = v[0]; S.glv = v[1]; }, keep); await page.tap('#tab-tu'); await page.waitForTimeout(200);
    if (r.max.join() !== 'Kịch trần' || r.cap.join() !== '+9 tối đa' || r.enh !== 1) throw new Error('nhãn pháp bảo sai: ' + JSON.stringify([r.max, r.cap, r.enh]));
    if (r.w !== 532 || !/công kích \+532%/.test(r.txt)) throw new Error('món kịch trần phải là +532%: ' + r.w);
  });
  await step('thiết lập: sao chép + nhập lại mã', async () => {
    await page.tap('#btn-set'); await page.waitForTimeout(450); await page.locator('[data-act="export"]').tap(); await page.waitForTimeout(200);
    if ((await page.inputValue('#io')).length < 200) throw new Error('mã ngắn bất thường');
    await page.locator('[data-act="import"]').tap(); await page.waitForTimeout(500);
    if ((await page.evaluate(() => TD.S.name)) !== 'Thanh <b>Vân</b>') throw new Error('tên sai sau khi nhập'); await closeSheet();
  });
  await step('Luyện Khí → Trúc Cơ: xung quan, bảng chương, rồi mời chọn đạo lộ', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 8; S.tu = TD.stageInfo(8).need; S.hpf = 1; S.insight = 30; S.evPending = false; S.evT = 999; S.autoHunt = false; S.path = null; S.sk = {}; });
    await page.tap('#tab-tu'); await page.waitForTimeout(500); await shot('8b-ready'); await page.tap('#b-break'); const n = await ride(6000, 3); await page.waitForTimeout(1000);
    if ((await page.evaluate(() => TD.S.stage)) !== 9) throw new Error('chưa lên Trúc Cơ (chạm ' + n + ' lần)');
    const h1 = (await page.locator('#sheet h2').innerText()).trim(); if (!h1.includes('Trúc Cơ')) throw new Error('thiếu bảng chương: ' + h1);
    await page.waitForTimeout(400); await page.locator('#sheet [data-act="close"]').first().tap(); await page.waitForTimeout(450);
    const h2 = (await page.locator('#sheet h2').innerText()).trim(); if (!h2.includes('Đường nào')) throw new Error('không mời chọn đạo: ' + h2);
    await page.locator('#sheet [data-act="path"][data-id="dan"]').tap(); await page.waitForTimeout(500);
    const st = await page.evaluate(() => [TD.S.path, TD.pathInfo().free, TD.questInfo().id]); console.log('      sau khi chọn:', st.join(' | ')); if (st[0] !== 'dan' || st[1] !== 1) throw new Error('chọn đạo sau Trúc Cơ sai: ' + st);
    if (!(await page.locator('#tab-me[aria-selected="true"]').count())) throw new Error('không chuyển sang Nhân vật'); await shot('8c-path-dan');
  });
  await step('thiên kiếp (Trúc Cơ → Kim Đan)', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 12; S.tu = TD.stageInfo(12).need; S.hpf = 1; S.pills.hx = 6; S.evPending = false; S.evT = 999; S.autoHunt = false; S.insight = 20; S.pity = 0; });
    await page.tap('#tab-tu'); await page.waitForTimeout(500); await page.tap('#b-break'); await page.waitForTimeout(500);
    await page.evaluate(() => { window.__blk = []; const o = TD.kiepStrike; TD.kiepStrike = b => { window.__blk.push(b); return o(b); }; });
    await shot('9a-kiep-sheet'); await page.locator('#sheet [data-act="kiep"]').tap(); await page.waitForTimeout(1500); await shot('9-kiep');
    await page.tap('#btn-help'); await page.waitForTimeout(200); if (await page.locator('#sheet details').count()) throw new Error('giữa kiếp vẫn mở được cẩm nang');
    const n1 = await ride(4000, 1); await page.waitForTimeout(500); await shot('9b-kiep-shield');
    const hx = page.locator('#k-hx:not([disabled])'); if (await hx.count()) await hx.tap();
    await page.waitForTimeout(4200);   // đạo thứ hai: cố ý không chạm
    const n3 = await ride(4000, 1); await page.waitForTimeout(1500); await shot('10-chapter');
    const blk = await page.evaluate(() => window.__blk); console.log('      đỡ lôi:', blk.join(','), '| sau kiếp:', await page.evaluate(() => TD.S.stage + '|' + (TD.S.kiep ? 'đang kiếp' : 'xong')));
    if (blk.length !== 3 || !(blk[0] > 0) || blk[1] !== 0 || !(blk[2] > 0)) throw new Error('đỡ lôi không như kịch bản: ' + blk);
    if ((await page.evaluate(() => TD.S.stage)) !== 13) throw new Error('chưa lên Kim Đan'); await closeSheet();
  });
  await step('đạo lộ: chọn Kiếm tu, học tâm pháp, Kiếm ý', async () => {
    await page.evaluate(() => { TD.S.stones = 1e9; TD.S.zoneMax = 4; TD.S.zone = 4; }); await page.tap('#tab-me'); await page.waitForTimeout(300);
    if (!(await page.locator('#tab-me.dot').count()) && false) throw new Error('x');
    await page.locator('[data-act="pathPick"]').first().tap(); await page.waitForTimeout(450); await shot('14-path-pick');
    if ((await page.locator('#sheet [data-act="path"]').count()) !== 4) throw new Error('không đủ 4 đạo');
    await page.locator('#sheet [data-act="path"][data-id="kiem"]').tap(); await page.waitForTimeout(500);
    if ((await page.evaluate(() => TD.S.path)) !== 'kiem') throw new Error('chưa chọn được đạo'); if (await sheetOpen()) throw new Error('bảng chọn đạo chưa đóng');
    const free0 = await page.evaluate(() => TD.pathInfo().free); await page.locator('[data-act="learn"][data-id="k1"]').tap(); await page.waitForTimeout(200); await page.locator('[data-act="learn"][data-id="k5"]').tap(); await page.waitForTimeout(200);
    const pi = await page.evaluate(() => { const p = TD.pathInfo(); return [p.free, TD.S.sk.k1, TD.S.sk.k5, TD.kiCap()]; }); if (pi[0] !== free0 - 2 || pi[1] !== 1 || pi[2] !== 1 || pi[3] !== 20) throw new Error('học tâm pháp sai: ' + pi);
    if (!(await page.locator('[data-act="learn"][data-id="k7"][disabled]').count())) throw new Error('tầng 3 lẽ ra còn khóa ở Kim Đan'); await shot('15-path-card');
    const o = await page.evaluate(() => { const v = document.querySelector('#view'); return [document.documentElement.scrollWidth, innerWidth, v.scrollWidth, v.clientWidth]; }); if (o[0] > o[1] || o[2] > o[3]) throw new Error('thẻ đạo lộ tràn ngang ' + o.join('/'));
    await page.tap('#tab-hunt'); await page.waitForTimeout(300); for (let i = 0; i < 4; i++) { await page.evaluate(() => { TD.S.hpf = 1; }); await page.tap('#b-hunt'); await page.waitForTimeout(140); }
    const ki = await page.evaluate(() => [TD.S.ki, TD.S.stat.wins]); const note = await page.locator('#ki-note').innerText(); console.log('      Kiếm ý', ki[0], '|', note); if (!note.includes('Kiếm ý')) throw new Error('thiếu dòng Kiếm ý'); await shot('16-hunt-kiem');
    await page.tap('#tab-tu'); await page.waitForTimeout(400); if (!(await page.locator('#chips').innerText()).includes('Kiếm ý')) throw new Error('thiếu nhãn Kiếm ý ở Tu luyện'); await shot('17-tu-kiem');
  });
  await step('đạo lộ: tẩy tâm pháp, đổi sang Thể tu, Khổ tu', async () => {
    await page.tap('#tab-me'); await page.waitForTimeout(300); await page.locator('[data-act="respec"]').tap(); await page.waitForTimeout(250);
    if ((await page.evaluate(() => Object.keys(TD.S.sk).length)) !== 0) throw new Error('tẩy tâm pháp không sạch');
    await page.locator('[data-act="pathPick"]').first().tap(); await page.waitForTimeout(450); if (!(await page.locator('#sheet [data-act="path"][data-id="kiem"][disabled]').count())) throw new Error('đạo đang theo lẽ ra không chọn lại được');
    await page.locator('#sheet [data-act="path"][data-id="the"]').tap(); await page.waitForTimeout(500); if ((await page.evaluate(() => TD.S.path)) !== 'the') throw new Error('chưa đổi được đạo');
    await page.locator('[data-act="learn"][data-id="t2"]').tap(); await page.waitForTimeout(200); await page.tap('#tab-tu'); await page.waitForTimeout(400);
    await page.evaluate(() => { TD.S.hpf = 1; }); await page.tap('#b-kt'); await page.waitForTimeout(700); const kt = await page.evaluate(() => [TD.S.khotu, TD.khoTuOn()]); if (!kt[0] || !kt[1]) throw new Error('Khổ tu không bật: ' + kt);
    const r1 = await page.evaluate(() => TD.rate()); await page.tap('#b-kt'); await page.waitForTimeout(300); const r0 = await page.evaluate(() => TD.rate()); if (!(r1 > r0 * 1.15)) throw new Error('Khổ tu không tăng tốc: ' + r1 + ' / ' + r0); await shot('18-tu-the');
  });
  await step('đạo lộ: Đan tu có đan phương riêng và bán được đan; Trận tu vắng mặt lâu hơn', async () => {
    await page.evaluate(() => { TD.choosePath('dan'); TD.S.sk = {d4: 1, d6: 1}; TD.S.cave.dl = 3; TD.S.pills.hx = 5; TD.S.market.t = 0; TD.tick(1, false); }); await page.tap('#tab-cave'); await page.waitForTimeout(300);
    if (!(await page.locator('[data-act="craft"][data-id="bn"]').count())) throw new Error('thiếu đan phương Bồi Nguyên Đan');
    await page.tap('#tab-mk'); await page.waitForTimeout(300); const s0 = await page.evaluate(() => TD.S.stones); await page.locator('[data-act="sell"][data-id="hx"]').tap(); await page.waitForTimeout(200);
    const s1 = await page.evaluate(() => [TD.S.stones, TD.S.pills.hx]); if (!(s1[0] > s0) || s1[1] !== 4) throw new Error('bán đan không được: ' + s1); await shot('19-mk-dan');
    const o = await page.evaluate(() => { const v = document.querySelector('#view'); return [document.documentElement.scrollWidth, innerWidth, v.scrollWidth, v.clientWidth]; }); if (o[0] > o[1] || o[2] > o[3]) throw new Error('phường thị tràn ngang ' + o.join('/'));
    const cap = await page.evaluate(() => { TD.choosePath('tran'); TD.S.sk = {r7: 2}; return TD.offlineCap() / 3600; }); if (cap !== 20) throw new Error('trần vắng mặt của Trận tu sai: ' + cap);
    await page.evaluate(() => { TD.choosePath('kiem'); TD.S.sk = {k1: 2}; }); await page.tap('#tab-tu'); await page.waitForTimeout(300);
  });
  const over = async what => { const o = await page.evaluate(() => { const v = document.querySelector('#view'), b = document.querySelector('#sheet-box'); return [document.documentElement.scrollWidth, innerWidth, v.scrollWidth, v.clientWidth, b.scrollWidth, b.clientWidth]; }); if (o[0] > o[1] || o[2] > o[3] || o[4] > o[5]) throw new Error(what + ' tràn ngang ' + o.join('/')); };
  const h2 = async () => (await page.locator('#sheet h2').innerText()).trim();
  await step('bí cảnh: chọn nơi, phá cấm chế bằng nhịp, đánh, uống đan, mang đồ về', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 14; S.hpf = 1; S.pills.hx = 5; S.bc.tok = 3; S.bc.run = null; S.evT = 999; S.autoHunt = false; S.gear.a = {slot: 'a', tier: 2, rar: 3, name: 'Giáp thử'}; S.gear.w = {slot: 'w', tier: 2, rar: 3, name: 'Kiếm thử'}; S.glv.a = S.glv.w = 5; });
    await page.tap('#tab-hunt'); await page.waitForTimeout(400); if ((await page.locator('#b-bc').innerText()).trim() !== 'Vào bí cảnh') throw new Error('thẻ bí cảnh sai: ' + await page.locator('#b-bc').innerText());
    await page.locator('#b-bc').scrollIntoViewIfNeeded(); await shot('20-bc-card'); await page.tap('#b-bc'); await page.waitForTimeout(450);
    if ((await page.locator('#sheet [data-act="bcEnter"]').count()) !== 2) throw new Error('không có hai bí cảnh để chọn'); await shot('21-bc-offer'); await over('bảng chọn bí cảnh');
    await page.locator('#sheet [data-act="bcEnter"]').first().tap(); await page.waitForTimeout(450);
    if ((await h2()) !== 'Chọn một cửa') throw new Error('không vào được: ' + await h2()); if ((await page.evaluate(() => TD.S.bc.tok)) !== 2) throw new Error('chưa trừ lệnh bài');
    await page.evaluate(() => { TD.S.bc.run.doors = [{k: 'cam'}, {k: 'ruong', fog: true}]; }); await page.waitForTimeout(380); await page.locator('#sheet [data-act="bcLater"]').tap(); await page.waitForTimeout(300);
    if (await sheetOpen()) throw new Error('tạm lui không đóng bảng'); if (!(await page.locator('#b-bc').innerText()).includes('Tiếp tục tầng 1')) throw new Error('thẻ không báo đang dở'); if (!(await page.locator('#b-hunt[disabled]').count())) throw new Error('đang ở bí cảnh mà vẫn săn được');
    await page.tap('#b-bc'); await page.waitForTimeout(450); await shot('22-bc-pick'); await over('bảng chọn cửa');
    await page.locator('#sheet [data-act="bcDoor"]').first().tap(); await page.waitForTimeout(700); if ((await h2()) !== 'Phá cấm chế') throw new Error('không vào cấm chế: ' + await h2()); await shot('23-bc-trap');
    const n = await ride(6000, 3); await page.waitForTimeout(900); const t1 = await page.locator('#sheet-box').innerText(); if (!(await h2()).includes('Qua tầng 1') || !/Trúng [23]\/3 nhịp/.test(t1)) throw new Error('cấm chế không ra kết quả (chạm ' + n + '): ' + t1.slice(0, 120)); await shot('24-bc-after');
    await page.locator('#sheet [data-act="bcDown"]').tap(); await page.waitForTimeout(450); await page.evaluate(() => { TD.S.bc.run.doors = [{k: 'thu'}, {k: 'tuyen'}]; TD.S.hpf = 0.6; }); await page.locator('#sheet [data-act="bcLater"]').tap(); await page.waitForTimeout(300); await page.tap('#b-bc'); await page.waitForTimeout(450);
    await page.locator('#sheet [data-act="bcDoor"]').first().tap(); await page.waitForTimeout(500); if (!(await h2()).includes('Qua tầng 2')) throw new Error('đánh xong không ra kết quả: ' + await h2());
    const hx0 = await page.evaluate(() => TD.S.pills.hx); await page.locator('#sheet [data-act="pill"]').tap(); await page.waitForTimeout(350); const hx1 = await page.evaluate(() => [TD.S.pills.hx, TD.S.bc.run.hx]); if (hx1[0] !== hx0 - 1 || hx1[1] !== 1) throw new Error('uống đan trong bí cảnh sai: ' + hx1);
    const st0 = await page.evaluate(() => TD.S.stones); await page.locator('#sheet [data-act="bcLeave"]').tap(); await page.waitForTimeout(450); if ((await h2()) !== 'Rời bí cảnh') throw new Error('không ra bảng tổng kết: ' + await h2()); await shot('25-bc-end'); await over('bảng tổng kết');
    const e = await page.evaluate(() => [TD.S.bc.runs, !!TD.S.bc.run, TD.S.stones, TD.S.bc.best]); console.log('      sau chuyến: ', e.join(' | '), '(linh thạch trước', Math.round(st0) + ')'); if (e[0] !== 1 || e[1] || !(e[2] > st0) || e[3] !== 2) throw new Error('kết chuyến sai: ' + e);
    await closeSheet();
  });
  await step('bí cảnh: ải tầng 3, gục thì rơi nửa, bí thuật, tải lại giữa chừng', async () => {
    await page.evaluate(() => { const S = TD.S; S.hpf = 1; S.bc.tok = 3; S.bc.jade = 40; });
    await page.locator('[data-act="bcPerks"]').tap(); await page.waitForTimeout(450); await shot('26-bc-perks'); await over('bảng bí thuật');
    const r0 = await page.evaluate(() => TD.rate()); await page.locator('#sheet [data-act="bcPerk"][data-id="tu"]').tap(); await page.waitForTimeout(450); const pk = await page.evaluate(() => [TD.S.bc.perks.tu, TD.S.bc.jade, TD.rate()]); if (pk[0] !== 1 || pk[1] !== 37 || !(pk[2] > r0 * 1.02)) throw new Error('học bí thuật sai: ' + pk); await closeSheet();
    await page.tap('#b-bc'); await page.waitForTimeout(450); await page.locator('#sheet [data-act="bcEnter"]').first().tap(); await page.waitForTimeout(450);
    await page.evaluate(() => { const r = TD.S.bc.run; r.f = 2; r.phase = 'after'; r.loot.stones = 1000; r.loot.jade = 4; }); await page.locator('#sheet [data-act="bcLater"]').tap(); await page.waitForTimeout(300);
    await page.evaluate(() => { const S = TD.dump(); localStorage.setItem('dang-tien-lo.save.v1', JSON.stringify(S)); }); await page.reload(); await page.waitForTimeout(900); await closeSheet();
    await page.tap('#tab-hunt'); await page.waitForTimeout(400); if (!(await page.locator('#b-bc').innerText()).includes('Tiếp tục tầng 2')) throw new Error('tải lại mất chuyến bí cảnh đang dở');
    await page.tap('#b-bc'); await page.waitForTimeout(450); await page.locator('#sheet [data-act="bcDown"]').tap(); await page.waitForTimeout(450); if ((await h2()) !== 'Ải tầng 3') throw new Error('tầng 3 không phải ải: ' + await h2());
    if ((await page.locator('#sheet [data-act="bcDoor"]').count()) !== 1) throw new Error('ải phải chỉ có một cửa'); await shot('27-bc-gate');
    await page.evaluate(() => { TD.S.hpf = 0.02; TD.S.gear.w = null; TD.S.gear.a = null; }); const j0 = await page.evaluate(() => TD.S.bc.jade);
    await page.locator('#sheet [data-act="bcDoor"]').first().tap(); await page.waitForTimeout(500); if ((await h2()) !== 'Gục trong bí cảnh') throw new Error('gục mà không báo: ' + await h2()); await shot('28-bc-dead');
    const d = await page.evaluate(() => [TD.S.bc.jade, !!TD.S.bc.run, TD.S.bc.runs]); if (d[0] !== j0 + 2 || d[1] || d[2] !== 2) throw new Error('gục: cổ ngọc lẽ ra còn nửa (' + (j0 + 2) + '): ' + d); await closeSheet();
    await page.evaluate(() => { const S = TD.S; S.hpf = 1; S.gear.a = {slot: 'a', tier: 2, rar: 3, name: 'Giáp thử'}; S.gear.w = {slot: 'w', tier: 2, rar: 3, name: 'Kiếm thử'}; });
  });
  await step('môn hạ: phân thân, thu đồ, giao việc, truyền công, xuất sư', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 18; S.stones = 1e9; S.tu = 0; S.pills.hx = 3; S.evT = 999; S.mh.list = []; S.mh.cand = null; S.mh.candT = 0; });
    await page.tap('#tab-cave'); await page.waitForTimeout(500); if (!/môn hạ/i.test(await page.locator('#mh-box h3').innerText())) throw new Error('thiếu thẻ Môn hạ'); await shot('30-mh-empty');
    if ((await page.locator('#mh-box [data-act="mhPt"]').count()) !== 3) throw new Error('phân thân phải có 3 việc');
    const r0 = await page.evaluate(() => TD.rate()); await page.locator('#mh-box [data-act="mhPt"][data-id="san"]').tap(); await page.waitForTimeout(400);
    const pt = await page.evaluate(() => [TD.S.mh.pt, TD.rate()]); if (pt[0] !== 'san' || !(pt[1] < r0 * 0.9)) throw new Error('đổi việc phân thân sai: ' + pt + ' / ' + r0);
    if (!(await page.locator('#mh-box [data-act="mhPt"][data-id="san"][aria-pressed="true"]').count())) throw new Error('nút phân thân không sáng');
    await page.locator('#mh-box [data-act="mhRecruit"]').tap(); await page.waitForTimeout(450); if ((await page.locator('#sheet [data-act="mhTake"]').count()) !== 3) throw new Error('không có ba người cầu đạo'); await shot('31-mh-cand'); await over('bảng thu đồ');
    await page.locator('#sheet [data-act="mhTake"]').first().tap(); await page.waitForTimeout(500);
    if ((await page.evaluate(() => TD.S.mh.list.length)) !== 1) throw new Error('chưa thu được đệ tử'); if ((await page.locator('#sheet [data-act="mhJob"]').count()) !== 6) throw new Error('bảng giao việc thiếu việc'); await shot('32-mh-sheet'); await over('bảng đệ tử');
    await page.waitForTimeout(380); await page.locator('#sheet [data-act="mhJob"][data-id="hunt"]').tap(); await page.waitForTimeout(350); if ((await page.evaluate(() => TD.S.mh.list[0].job)) !== 'hunt') throw new Error('giao việc không ăn');
    await page.evaluate(() => { TD.S.tu = TD.rate() * 200; }); await page.waitForTimeout(380); await page.locator('#sheet [data-act="mhTeach"]').tap(); await page.waitForTimeout(350); const lv = await page.evaluate(() => TD.S.mh.list[0].lv); if (!(lv >= 2)) throw new Error('truyền công không lên cấp: ' + lv);
    await closeSheet(); await page.waitForTimeout(350); const row = await page.locator('#mh-box').innerText(); if (!/lịch luyện/i.test(row) || !/cấp \d/.test(row)) throw new Error('thẻ không hiện đệ tử: ' + row.slice(0, 160));
    if (!(await page.locator('#mh-box [data-act="mhRecruit"][disabled]').count())) throw new Error('vừa thu đồ xong mà mở hội lại được ngay'); await page.locator('#mh-box').scrollIntoViewIfNeeded(); await shot('33-mh-card'); await over('thẻ môn hạ');
    const s0 = await page.evaluate(() => TD.S.stones); await ff(60); const s1 = await page.evaluate(() => TD.S.stones); if (!(s1 > s0)) throw new Error('đệ tử lịch luyện không mang gì về');
    await page.evaluate(() => { TD.S.mh.list[0].hurt = 200; }); await page.waitForTimeout(500); await page.locator('#mh-box [data-act="mhOpen"]').tap(); await page.waitForTimeout(450); await page.locator('#sheet [data-act="mhHeal"]').tap(); await page.waitForTimeout(350);
    if ((await page.evaluate(() => TD.S.mh.list[0].hurt)) !== 0) throw new Error('chữa thương không được');
    await page.waitForTimeout(380); await page.locator('#sheet [data-act="mhOut"]').tap(); await page.waitForTimeout(450); if ((await page.evaluate(() => TD.S.mh.list.length)) !== 1) throw new Error('xuất sư lẽ ra phải bấm hai lần');
    await page.locator('#sheet [data-act="mhOut"]').tap(); await page.waitForTimeout(450); if ((await page.evaluate(() => TD.S.mh.list.length)) !== 0) throw new Error('không cho xuất sư được'); if (await sheetOpen()) throw new Error('bảng đệ tử chưa đóng');
    await page.evaluate(() => { TD.mhSetPt('tu'); TD.S.stage = 14; }); await page.tap('#tab-tu'); await page.waitForTimeout(300);
  });
  await step('pháp tắc: ngộ đạo bằng tám nhịp, lên tầng, đổi chủ tu', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 22; S.hpf = 1; S.evT = 999; S.autoHunt = false; S.attr.ngo = 5; S.pt = {ch: 3, cT: 0, main: null, lv: {}, pp: {}, sw: 0, pas: 0, n: 0, cur: null}; });
    await page.tap('#tab-me'); await page.waitForTimeout(500); if ((await page.locator('#pt-box [data-act="ptOpen"]').count()) !== 5) throw new Error('thẻ Pháp tắc phải có 5 pháp tắc');
    await page.locator('#pt-box').scrollIntoViewIfNeeded(); await shot('34-pt-card'); await over('thẻ pháp tắc');
    await page.locator('#pt-box [data-act="ptOpen"][data-id="kim"]').tap(); await page.waitForTimeout(450); if ((await h2()) !== 'Canh Kim') throw new Error('không mở được pháp tắc: ' + await h2()); await shot('35-pt-sheet'); await over('bảng pháp tắc');
    const a0 = await page.evaluate(() => TD.stats().atk); await page.locator('#sheet [data-act="ptGo"]').tap(); await page.waitForTimeout(600); if (!(await h2()).startsWith('Nhịp')) throw new Error('không vào buổi ngộ đạo: ' + await h2()); await shot('36-pt-run');
    const n = await ride(16000, 8); await page.waitForTimeout(1100); const st = await page.evaluate(() => [TD.S.pt.n, TD.S.pt.lv.kim | 0, TD.S.pt.main, TD.S.pt.ch, TD.S.pt.cur]); console.log('      ngộ đạo: chạm', n, '| buổi', st[0], '| Canh Kim tầng', st[1], '| chủ tu', st[2], '| đạo tâm', st[3], '|', (await h2()));
    if (st[0] !== 1 || !(st[1] >= 1) || st[2] !== 'kim' || st[3] !== 2 || st[4]) throw new Error('kết quả ngộ đạo sai: ' + st); if (!(await page.evaluate(() => TD.stats().atk) > a0 * 1.02)) throw new Error('Canh Kim không tăng công kích'); await shot('37-pt-result'); await over('bảng kết quả ngộ đạo');
    await closeSheet(); await page.waitForTimeout(350); if (!/chủ tu/i.test(await page.locator('#pt-box').innerText())) throw new Error('thẻ không ghi chủ tu');
    await page.locator('#pt-box [data-act="ptOpen"][data-id="tho"]').tap(); await page.waitForTimeout(450); await page.locator('#sheet [data-act="ptMain"]').tap(); await page.waitForTimeout(400); if ((await page.evaluate(() => TD.S.pt.main)) !== 'tho') throw new Error('không đổi được chủ tu');
    await closeSheet(); await page.locator('#pt-box [data-act="ptOpen"][data-id="kim"]').tap(); await page.waitForTimeout(450); if (!(await page.locator('#sheet [data-act="ptMain"][disabled]').count())) throw new Error('vừa đổi chủ tu mà đổi lại được ngay'); await closeSheet();
    await page.evaluate(() => { TD.S.stage = 14; }); await page.tap('#tab-tu'); await page.waitForTimeout(300);
  });
  await step('tông môn: khai tông đặt tên, xây điện, phái đệ tử làm nhiệm vụ, tin báo về', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 30; S.stones = 1e13; S.mats.ore = 200; S.evT = 999; S.tm = {on: false, name: '', rep: 0, mem: 0, memT: 0, halls: {kinh: 0, vo: 0, dan: 0, tran: 0}, board: [], boardT: 0, log: [], done: 0}; S.mh.list = []; S.mh.cand = null;
      for (let i = 0; i < 2; i++) { S.mh.candT = 0; TD.mhRecruit(); TD.mhTake(0); } S.mh.list[0].lv = 22; S.mh.list[1].lv = 9; S.mh.list.forEach(d => { d.job = 'mine'; }); });
    await page.tap('#tab-cave'); await page.waitForTimeout(500); if (!(await page.locator('#tm-box [data-act="tmFound"]').count())) throw new Error('thiếu nút khai tông'); await shot('38-tm-none');
    await page.locator('#tm-box [data-act="tmFound"]').tap(); await page.waitForTimeout(450); if ((await page.locator('#sheet [data-act="tmName"]').count()) !== 3) throw new Error('thiếu tên gợi ý');
    await page.locator('#sheet [data-act="tmName"]').first().tap(); await page.waitForTimeout(200); if (!(await page.inputValue('#tm-name')).length) throw new Error('bấm gợi ý không điền tên'); await shot('39-tm-found'); await over('bảng khai tông');
    await page.fill('#tm-name', 'Thử <Kiếm> Tông'); await page.waitForTimeout(250); await page.locator('#sheet [data-act="tmFoundGo"]').tap(); await page.waitForTimeout(600);
    const f = await page.evaluate(() => [TD.S.tm.on, TD.S.tm.name, TD.questInfo() && TD.questInfo().id]); if (!f[0] || f[1] !== 'Thử Kiếm Tông') throw new Error('khai tông sai: ' + f); if (await sheetOpen()) throw new Error('bảng khai tông chưa đóng');
    await page.waitForTimeout(400); const card = await page.locator('#tm-box').innerText(); if (!/thử kiếm tông/i.test(card) || (await page.locator('#tm-box [data-act="tmPick"]').count()) !== 3 || (await page.locator('#tm-box [data-act="tmHall"]').count()) !== 4) throw new Error('thẻ tông môn thiếu phần: ' + card.slice(0, 200)); await shot('40-tm-card'); await over('thẻ tông môn');
    const r0 = await page.evaluate(() => TD.rate()); await page.locator('#tm-box [data-act="tmHall"][data-id="kinh"]').tap(); await page.waitForTimeout(450); const h = await page.evaluate(() => [TD.S.tm.halls.kinh, TD.rate()]); if (h[0] !== 1 || !(h[1] > r0 * 1.015)) throw new Error('xây Tàng Kinh Các sai: ' + h);
    await page.locator('#tm-box [data-act="tmPick"]').first().tap(); await page.waitForTimeout(450); if ((await page.locator('#sheet [data-act="tmSend"]').count()) !== 2) throw new Error('bảng phái đi phải có 2 đệ tử'); await shot('41-tm-pick'); await over('bảng phái đi');
    await page.locator('#sheet [data-act="tmSend"]').first().tap(); await page.waitForTimeout(500); const ms = await page.evaluate(() => [!!TD.S.mh.list[0].mis, TD.S.tm.board[0].taken, TD.S.mh.list[0].mis && TD.S.mh.list[0].mis.p]); if (!ms[0] || !ms[1] || !(ms[2] >= 0.9)) throw new Error('phái đi sai: ' + ms);
    if (!/đang làm nhiệm vụ/i.test(await page.locator('#mh-box').innerText())) throw new Error('thẻ môn hạ không báo đệ tử đi nhiệm vụ'); if (!/đã có người nhận/i.test(await page.locator('#tm-box').innerText())) throw new Error('bảng nhiệm vụ không báo đã nhận');
    await page.evaluate(() => { TD.S.mh.list[0].mis.p = 1; }); await ff(320); await page.waitForTimeout(600); const d = await page.evaluate(() => [TD.S.tm.done, TD.S.tm.rep, !!TD.S.mh.list[0].mis, TD.S.tm.log[0]]); console.log('      nhiệm vụ:', d[3]); if (d[0] !== 1 || !(d[1] > 0) || d[2]) throw new Error('nhiệm vụ không kết thúc đúng: ' + d);
    if (!/tin báo về/i.test(await page.locator('#tm-box').innerText())) throw new Error('thiếu tin báo về'); await page.locator('#tm-box').scrollIntoViewIfNeeded(); await shot('42-tm-report'); await over('thẻ tông môn sau nhiệm vụ');
    await page.evaluate(() => { TD.S.stage = 14; TD.S.mh.list = []; }); await page.tap('#tab-tu'); await page.waitForTimeout(300);
  });
  await step('thiên kiêu bảng: thẻ, bảng, tặng lễ, tỷ thí bằng ba nhịp, luận đạo', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 14; S.tu = 0; S.hpf = 1; S.evT = 999; S.autoHunt = false; S.stones = 1e9; S.th = {npcs: [], order: [], news: [], t: 0, pay: 0, best: 99, got: {}, wins: 0, losses: 0, debts: [], first: false, tk: 2, tkT: 0}; TD.tick(1, false); });
    await page.tap('#tab-me'); await page.waitForTimeout(500);
    const card = await page.locator('#th-box').innerText(); if (!/thiên kiêu bảng/i.test(card) || !/hạng 13\/13/i.test(card)) throw new Error('thẻ Thiên Kiêu Bảng sai: ' + card.slice(0, 90));
    await page.locator('#th-box').scrollIntoViewIfNeeded(); await shot('44-th-card'); await over('thẻ thiên kiêu');
    await page.locator('#th-box [data-act="thOpen"]').tap(); await page.waitForTimeout(450); if ((await h2()) !== 'Thiên Kiêu Bảng') throw new Error('không mở được bảng: ' + await h2());
    if ((await page.locator('#sheet [data-act="thNpc"]').count()) !== 12) throw new Error('bảng phải có 12 đồng đạo'); await shot('45-th-board'); await over('bảng thiên kiêu');
    const id = await page.evaluate(() => { const t = TD.S.th, id = t.order[t.order.indexOf('me') - 1], n = t.npcs.find(x => x.id === id); n.x = 2; n.tr = 'ngao'; n.rel = 0; return id; });
    await page.locator(`#sheet [data-act="thNpc"][data-id="${id}"]`).tap(); await page.waitForTimeout(450); await shot('46-th-npc'); await over('trang đồng đạo');
    if (!(await page.locator('#sheet [data-act="thTalk"][disabled]').count())) throw new Error('chưa thân mà luận đạo được');
    await page.locator('#sheet [data-act="thGift"]').tap(); await page.waitForTimeout(400); const rel1 = await page.evaluate(i => TD.S.th.npcs.find(x => x.id === i).rel, id); if (!(rel1 > 0)) throw new Error('tặng lễ không tăng hảo cảm');
    if (!(await page.locator('#sheet [data-act="thGift"][disabled]').count())) throw new Error('tặng lễ xong không có thời gian chờ');
    await page.locator('#sheet [data-act="thDuel"]').tap(); await page.waitForTimeout(600); if (!/tụ khí thế/i.test(await page.locator('#sheet-box').innerText())) throw new Error('không vào tỷ thí'); await shot('47-th-duel');
    const n = await ride(9000, 3); await page.waitForTimeout(1100);
    const st = await page.evaluate(i => { const t = TD.S.th, n = t.npcs.find(x => x.id === i); return [t.wins, t.order.indexOf('me') + 1, n.rel, t.news[0].x]; }, id);
    console.log('      tỷ thí: chạm', n, '| thắng', st[0], '| hạng', st[1], '| hảo cảm kẻ cao ngạo', rel1, '→', st[2], '|', await h2(), '|', st[3]);
    if (st[0] !== 1 || st[1] !== 12 || !(st[2] < rel1)) throw new Error('kết quả tỷ thí sai: ' + st); if (!/Thắng, lên hạng 12/.test(await h2())) throw new Error('bảng kết quả sai: ' + await h2()); await shot('48-th-result'); await over('bảng kết quả tỷ thí');
    await page.locator('#sheet [data-act="thOpen"]').tap(); await page.waitForTimeout(450); if ((await h2()) !== 'Thiên Kiêu Bảng') throw new Error('không về được bảng');
    const id2 = await page.evaluate(() => { const n = TD.S.th.npcs.find(x => x.rel === 0); n.rel = 30; return n.id; });
    await page.locator(`#sheet [data-act="thNpc"][data-id="${id2}"]`).tap(); await page.waitForTimeout(450); const tu0 = await page.evaluate(() => TD.S.tu); await page.locator('#sheet [data-act="thTalk"]').tap(); await page.waitForTimeout(400);
    const tk = await page.evaluate(() => [TD.S.tu, TD.S.th.tk]); if (!(tk[0] > tu0) || tk[1] !== 1) throw new Error('luận đạo sai: ' + tk);
    if (!(await page.locator('#sheet [data-act="thTalk"][disabled]').count())) throw new Error('luận đạo xong vẫn luận tiếp được với cùng người');
    await closeSheet(); await page.waitForTimeout(300); if (!/hạng 12\/13/i.test(await page.locator('#th-box').innerText())) throw new Error('thẻ chưa cập nhật hạng');
    const ev = await page.evaluate(() => { const S = TD.S, seen = {}; S.th.npcs.find(x => x.rel === 0).rel = -40; for (let i = 0; i < 400; i++) { S.evPending = true; const e = TD.nextEvent(); if (/Đạo hữu ghé thăm|Hỏi vay|Bị phục kích|Chiến thư/.test(e.title)) seen[e.title] = 1; TD.chooseEvent(i % e.opts.length); S.stones = 1e9; S.hpf = 1; } S.resting = false; S.buffs = []; return Object.keys(seen).length; });
    if (ev < 3) throw new Error('kỳ ngộ với đồng đạo không xuất hiện đủ: ' + ev);
    await page.evaluate(() => { TD.S.stage = 14; TD.S.hpf = 1; }); await page.tap('#tab-tu'); await page.waitForTimeout(300);
  });
  await step('lôi đài: thẻ, bảng trống, bóng mẫu, đấu đồng cảnh bằng ba nhịp, thời gian chờ', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 14; S.tu = 0; S.hpf = 1; S.evT = 999; S.evPending = false; S.autoHunt = false; });
    await page.tap('#tab-me'); await page.waitForTimeout(500);
    await page.locator('#ld-box [data-act="ldOpen"]').tap(); await page.waitForTimeout(450); if (await page.locator('#sheet [data-act="ldShare"]').count()) throw new Error('máy không có bảng chia sẻ mà vẫn hiện nút gửi'); await closeSheet();
    await page.evaluate(() => { window.__shared = null; Object.defineProperty(navigator, 'share', {configurable: true, writable: true, value: d => { window.__shared = d.text; return Promise.resolve(); }}); });   // giả làm điện thoại có bảng chia sẻ
    const card = await page.locator('#ld-box').innerText(); if (!/lôi đài/i.test(card) || !/chưa có ai/i.test(card) || !/thưởng 3\/3/i.test(card)) throw new Error('thẻ Lôi Đài sai: ' + card.slice(0, 140));
    await page.locator('#ld-box').scrollIntoViewIfNeeded(); await shot('50-ld-card'); await over('thẻ lôi đài');
    await page.locator('#ld-box [data-act="ldOpen"]').tap(); await page.waitForTimeout(450); if ((await h2()) !== 'Lôi Đài') throw new Error('không mở được Lôi Đài: ' + await h2());
    if (!/Chưa có bóng nào/.test(await page.locator('#sheet-box').innerText())) throw new Error('bảng trống thiếu lời dẫn'); await shot('51-ld-empty'); await over('bảng lôi đài trống');
    await page.locator('#sheet [data-act="ldSample"]').tap(); await page.waitForTimeout(450);
    if ((await page.locator('#sheet [data-act="ldG"]').count()) !== 3 || (await page.locator('#sheet [data-act="ldSample"]').count()) !== 0) throw new Error('bóng mẫu không lên đủ'); await shot('52-ld-board'); await over('bảng lôi đài');
    await page.locator('#sheet [data-act="ldG"][data-id="mau:1"]').tap(); await page.waitForTimeout(450);
    const gh = await page.locator('#sheet-box').innerText(); if ((await h2()) !== 'Bóng mẫu Giáp' || !/bóng mẫu/i.test(gh) || !/sức kém mặt bằng\. Không phải người thật/.test(gh) || !/Đấu đồng cảnh/.test(gh) || !/Đấu đúng sức/.test(gh)) throw new Error('trang bóng mẫu sai: ' + gh.slice(0, 160));
    await shot('53-ld-ghost'); await over('trang bóng');
    await page.locator('#sheet [data-act="ldDuel"][data-m="1"]').tap(); await page.waitForTimeout(600); if (!/tụ khí thế/i.test(await page.locator('#sheet-box').innerText())) throw new Error('không vào trận'); await shot('54-ld-duel');
    const n = await ride(9000, 3); await page.waitForTimeout(1100);
    const st = await page.evaluate(() => { const L = TD.S.meta.ld, g = L.list.find(x => x.i === 'mau:1'); return [L.w + L.l, g.w + g.l, g.cd > TD.S.stat.play, TD.S.hpf >= 0.3]; });
    console.log('      lôi đài, bóng mẫu, đồng cảnh: chạm', n, '|', await h2(), '|', (await page.locator('#sheet-box').innerText()).split('\n').slice(2, 5).join(' / '));
    if (st.join() !== '1,1,true,true' || !/^(Thắng|Thua)$/.test(await h2())) throw new Error('kết quả trận sai: ' + st + ' ' + await h2());
    if (await page.locator('#sheet [data-act="ldCopy"]').count()) throw new Error('bóng mẫu không được có chiến báo'); await shot('55-ld-result'); await over('kết quả lôi đài');
    await page.locator('#sheet [data-act="ldOpen"]').tap(); await page.waitForTimeout(450); await page.locator('#sheet [data-act="ldG"][data-id="mau:1"]').tap(); await page.waitForTimeout(450);
    if ((await page.locator('#sheet [data-act="ldDuel"][disabled]').count()) !== 2 || !/chờ 5 phút/.test(await page.locator('#sheet-box').innerText())) throw new Error('đấu xong không có thời gian chờ');
    await page.locator('#sheet [data-act="ldOpen"]').tap(); await page.waitForTimeout(450);
  });
  await step('lôi đài: chép lời mời, dán tin nhắn của bạn, thắng có thưởng, chép chiến báo, lời nhắn, xóa bóng', async () => {
    await page.evaluate(() => { window.__clip = null; Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: t => { window.__clip = t; return Promise.resolve(); }}}); });
    await page.locator('#sheet [data-act="ldCopy"][data-id="link"]').tap(); await page.waitForTimeout(300);
    const inv = await page.evaluate(() => { const p = TD.ldParse(window.__clip || ''); return [window.__clip, document.querySelector('#toast').textContent, TD.S.meta.ld.pid.length, !!p.ok && p.g.i === TD.S.meta.ld.pid && p.g.s === 14 && p.g.n === 'Thanh bVân/b']; });
    if (!/mời ngươi lên Lôi Đài trong Đăng Tiên Lộ/.test(inv[0]) || !/: https:\/\/techeese\.github\.io\/dang-tien-lo\/#b=DTL1\.[A-Za-z0-9_-]+\.[a-z0-9]{5}$/.test(inv[0]) || !/Đã chép lời mời/.test(inv[1]) || inv[2] !== 9 || !inv[3]) throw new Error('lời mời sai: ' + inv);
    console.log('      lời mời:', inv[0].length, 'ký tự |', inv[0].slice(0, 96) + '…');
    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('bị chặn')); });   // trình duyệt chặn bộ nhớ tạm: phải hiện ô chữ
    await page.locator('#sheet [data-act="ldCopy"][data-id="link"]').tap(); await page.waitForTimeout(300);
    const fb = await page.evaluate(() => { const io = document.querySelector('#ld-io'); return [io.hidden, io.value.includes('#b=DTL1.')]; }); if (fb.join() !== 'false,true') throw new Error('không hiện ô chữ khi bộ nhớ tạm bị chặn: ' + fb);
    await page.evaluate(() => { window.__clip = null; navigator.clipboard.writeText = t => { window.__clip = t; return Promise.resolve(); }; });
    await page.locator('#sheet [data-act="ldShare"][data-id="link"]').tap(); await page.waitForTimeout(300);
    const sh = await page.evaluate(() => [window.__shared, window.__clip]); if (!/mời ngươi lên Lôi Đài/.test(sh[0] || '') || !/#b=DTL1\./.test(sh[0] || '') || sh[1] !== null) throw new Error('gửi qua bảng chia sẻ sai: ' + sh);
    await page.evaluate(() => { navigator.share = () => Promise.reject(Object.assign(new Error('hủy'), {name: 'AbortError'})); }); await page.locator('#sheet [data-act="ldShare"][data-id="link"]').tap(); await page.waitForTimeout(300);
    if ((await page.evaluate(() => window.__clip)) !== null) throw new Error('người chơi hủy bảng chia sẻ mà vẫn chép');
    await page.evaluate(() => { navigator.share = () => { throw new Error('bị cấm'); }; }); await page.locator('#sheet [data-act="ldShare"][data-id="link"]').tap(); await page.waitForTimeout(300);
    if (!/#b=DTL1\./.test((await page.evaluate(() => window.__clip)) || '')) throw new Error('bảng chia sẻ bị cấm mà không quay về chép');
    await page.evaluate(() => { navigator.share = () => Promise.reject(new Error('không gửi được')); window.__clip = null; }); await page.locator('#sheet [data-act="ldShare"][data-id="link"]').tap(); await page.waitForTimeout(300);
    if (!/#b=DTL1\./.test((await page.evaluate(() => window.__clip)) || '')) throw new Error('bảng chia sẻ lỗi mà không quay về chép');
    const friend = await page.evaluate(() => { const S = TD.S, L = S.meta.ld, keep = [S.name, L.pid, L.msg]; S.name = 'Hữu <i>Bằng</i>'; L.pid = 'banhuu001'; L.msg = 'Thua thì mời trà'; const c = TD.ldCode().code; S.name = keep[0]; L.pid = keep[1]; L.msg = keep[2]; return c; });
    await page.locator('#sheet [data-act="ldPaste"]').tap(); await page.waitForTimeout(450);
    await page.fill('#ld-in', 'chào đạo hữu'); await page.locator('#sheet [data-act="ldTake"]').tap(); await page.waitForTimeout(300);
    const toastTxt = () => page.evaluate(() => document.querySelector('#toast').textContent);
    if (!/Không thấy mã bóng/.test(await toastTxt())) throw new Error('dán chữ linh tinh mà không báo lỗi');
    await page.fill('#ld-in', friend.slice(0, -3) + 'zzz'); await page.locator('#sheet [data-act="ldTake"]').tap(); await page.waitForTimeout(300);
    if (!/thiếu hoặc sai/.test(await toastTxt())) throw new Error('mã hỏng mà không báo lỗi');
    await page.fill('#ld-in', `Hữu Bằng (Kim Đan trung kỳ) mời ngươi lên Lôi Đài trong Đăng Tiên Lộ. Mở link để nhận bóng của ta rồi đấu thử: https://techeese.github.io/dang-tien-lo/#b=${friend}`);
    await shot('56-ld-paste'); await page.locator('#sheet [data-act="ldTake"]').tap(); await page.waitForTimeout(450);
    const g1 = [await h2(), await page.locator('#sheet-box').innerText(), await page.locator('#sheet-box i').count()];
    if (g1[0] !== 'Hữu iBằng/i' || g1[2] !== 0 || !/người thật/i.test(g1[1]) || !/«Thua thì mời trà»/.test(g1[1]) || !/đời thứ 1/.test(g1[1]) || !/ngang ngửa/i.test(g1[1])) throw new Error('trang bóng của bạn sai: ' + g1[0] + ' | ' + g1[1].slice(0, 200));
    await shot('57-ld-friend'); await over('trang bóng của bạn');
    const b0 = await page.evaluate(() => { const S = TD.S; S.meta.ld.list.find(x => x.i === 'banhuu001').c *= 0.62; S.hpf = 1; return [S.ld.ch, S.tu]; });   // cho bóng yếu đi để trận này chắc thắng mà vẫn đáng mặt
    await page.locator('#sheet [data-act="ldDuel"][data-m="0"]').tap(); await page.waitForTimeout(600); const n = await ride(9000, 3); await page.waitForTimeout(1100);
    const b1 = await page.evaluate(() => { const S = TD.S; return [S.ld.ch, S.tu, S.ck.some(e => e.k === 'ldwin'), TD.chronicle().plain.includes('lần đầu lên Lôi Đài, thắng bóng của Hữu iBằng/i')]; });
    const res = await page.locator('#sheet-box').innerText(); console.log('      lôi đài, người thật, đúng sức: chạm', n, '|', await h2(), '|', res.split('\n').slice(2, 5).join(' / '));
    if ((await h2()) !== 'Thắng' || b1[0] !== b0[0] - 1 || !(b1[1] > b0[1]) || !b1[2] || !b1[3] || !/Tu vi \+/.test(res)) throw new Error('thắng mà không có thưởng hoặc truyện ký không chép: ' + b0 + ' → ' + b1);
    await shot('58-ld-win'); await page.locator('#sheet [data-act="ldCopy"][data-id="rep"]').tap(); await page.waitForTimeout(300);
    const rp = await page.evaluate(() => window.__clip);
    if (!/^Thanh bVân\/b \(Kim Đan trung kỳ\) vừa thắng bóng của Hữu iBằng\/i \(Kim Đan trung kỳ\) trên Lôi Đài, đấu đúng sức\. Tính tới giờ: thắng 1, thua 0\. Bóng của ta đây, mời đấu lại: https:\/\/techeese\.github\.io\/dang-tien-lo\/#b=DTL1\./.test(rp)) throw new Error('chiến báo sai: ' + rp);
    console.log('      chiến báo:', rp.slice(0, 150) + '…');
    await page.locator('#sheet [data-act="ldOpen"]').tap(); await page.waitForTimeout(450);
    const bd = await page.locator('#sheet-box').innerText(); if ((await page.locator('#sheet [data-act="ldG"]').count()) !== 4 || !/đang có 1 người thật/i.test(bd) || !new RegExp(`Còn ${b1[0]}/3 lượt thưởng`).test(bd)) throw new Error('bảng sau trận sai: ' + bd.slice(0, 200));
    await shot('59-ld-board2'); await over('bảng lôi đài có người thật');
    await page.locator('#sheet [data-act="ldMsg"]').tap(); await page.waitForTimeout(450); await page.fill('#ld-msg', 'Ta <b>chờ</b> ở đỉnh núi'); await page.locator('#sheet [data-act="ldMsgSave"]').tap(); await page.waitForTimeout(450);
    const ms = await page.evaluate(() => [TD.S.meta.ld.msg, document.querySelector('#sheet-box').innerText.includes('«Ta bchờ/b ở đỉnh núi»'), document.querySelectorAll('#sheet-box b').length]);
    if (ms[0] !== 'Ta bchờ/b ở đỉnh núi' || !ms[1]) throw new Error('lời nhắn không lưu hoặc chưa lọc: ' + ms);
    await page.locator('#sheet [data-act="ldG"][data-id="mau:2"]').tap(); await page.waitForTimeout(450); await page.locator('#sheet [data-act="ldDel"]').tap(); await page.waitForTimeout(250);
    if ((await page.evaluate(() => TD.S.meta.ld.list.length)) !== 4 || !/Bấm lần nữa/.test(await page.locator('#sheet [data-act="ldDel"]').innerText())) throw new Error('xóa bóng phải bấm hai lần');
    await page.locator('#sheet [data-act="ldDel"]').tap(); await page.waitForTimeout(450);
    if ((await page.evaluate(() => TD.S.meta.ld.list.map(x => x.i).join())) !== 'mau:1,mau:3,banhuu001' || (await h2()) !== 'Lôi Đài') throw new Error('xóa bóng sai');
    await closeSheet(); await page.waitForTimeout(300); const card = await page.locator('#ld-box').innerText(); if (!/Hữu iBằng\/i/.test(card) || !/hạng \d\/4/i.test(card) || !new RegExp(`thưởng ${b1[0]}/3`, 'i').test(card)) throw new Error('thẻ chưa cập nhật: ' + card.slice(0, 160));
    await shot('60-ld-card2'); await page.evaluate(() => { TD.S.stage = 14; TD.S.hpf = 1; }); await page.tap('#tab-tu'); await page.waitForTimeout(300);
  });
  await step('cốt truyện: hồi một tự mở, chọn xong có kết quả, Truyện ký chép lại và chép ra được', async () => {
    await page.tap('#tab-tu'); await page.waitForTimeout(300); await closeSheet();
    await page.evaluate(() => { const S = TD.S; S.stage = 2; S.tu = 0; S.evPending = false; S.evT = 999; S.autoHunt = false; S.ck = S.ck.slice(0, 1); S.st = {seen: {}, ax: {t: 0, d: 0, c: 0}, f: {}, end: null, endTxt: null, cd: 0, hacT: 0, c: {a: 0, b: 0, c: 0, bid: null, ta: 0, tb: 0, tc: 0}}; });
    await page.waitForTimeout(2400); if (!(await sheetOpen())) throw new Error('hồi một không tự mở');
    const kick = (await page.locator('#sheet .kick').innerText()).toLowerCase(); if (!kick.includes('hồi một')) throw new Error('sai hồi: ' + kick);
    if ((await page.locator('#sheet .opt').count()) !== 3) throw new Error('hồi một phải có ba lựa chọn'); if (await page.locator('#sheet [data-act="close"]').count()) throw new Error('bảng hồi truyện không được có nút đóng'); await shot('30-story');
    await page.waitForTimeout(380); await page.locator('#sheet .opt').nth(2).tap(); await page.waitForTimeout(450);
    const res = await page.locator('#sheet-box').innerText(); if (!/Tình \+1/.test(res) || !/Lão chép sách/.test(res)) throw new Error('thiếu kết quả lựa chọn: ' + res.slice(0, 80)); await shot('30b-story-result'); await closeSheet();
    const st = await page.evaluate(() => [TD.S.st.seen[1], TD.S.st.ax.t, TD.S.st.c.a, TD.S.ck.filter(e => e.k === 'st').length, TD.storyInfo().id]); if (st.join() !== '3,1,1,1,0') throw new Error('trạng thái sau hồi một sai: ' + st);
    await page.waitForTimeout(2200); if (await sheetOpen()) throw new Error('hồi hai mở khi chưa tới Trúc Cơ');
    if ((await page.locator('#b-ck').innerText()).trim() !== 'Truyện ký') throw new Error('nhãn nút Truyện ký sai');
    await page.tap('#b-ck'); await page.waitForTimeout(450); const ck = await page.locator('#sheet-box').innerText();
    if (!/Quyển một · Luyện Khí/.test(ck) || !/mang quyển Dẫn Khí Quyết xuống núi/.test(ck) || !/1\/10 hồi/.test(ck) || !/Tình 1/.test(ck)) throw new Error('truyện ký thiếu nội dung'); await shot('31-chronicle');
    await page.locator('#sheet [data-act="ckCopy"]').tap(); await page.waitForTimeout(500);
    const cp = await page.evaluate(() => [document.querySelector('#toast').textContent, document.querySelector('#ck-io').hidden, document.querySelector('#ck-io').value.length]);
    if (!/chép/i.test(cp[0]) || (cp[1] && !/Đã chép/.test(cp[0])) || (!cp[1] && cp[2] < 100)) throw new Error('chép truyện ký không chạy: ' + cp);
    console.log('      chép truyện ký:', cp[1] ? 'vào bộ nhớ tạm' : 'hiện ô chữ để chép tay (' + cp[2] + ' ký tự)');
    if ((await page.evaluate(() => TD.S.flags.ck)) !== 1) throw new Error('chưa ghi cờ đã mở truyện ký'); await closeSheet();
  });
  await step('cốt truyện: hồi kể bù đọc được ngay từ Truyện ký; kỳ ngộ theo chuỗi chạy qua giao diện', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 14; S.tu = 0; S.st.cd = 1e12; }); await page.waitForTimeout(2200);
    if (await sheetOpen()) throw new Error('hồi truyện mở dù đang chờ');
    if (!(await page.locator('#b-ck').innerText()).includes('có hồi mới')) throw new Error('nút Truyện ký không báo hồi mới');
    await page.tap('#b-ck'); await page.waitForTimeout(450); await page.locator('#sheet [data-act="stRead"]').tap(); await page.waitForTimeout(450);
    const kick = (await page.locator('#sheet .kick').innerText()).toLowerCase(); if (!kick.includes('hồi hai') || !kick.includes('chuyện cũ')) throw new Error('sai hồi kể bù: ' + kick);
    await page.waitForTimeout(380); await page.locator('#sheet [data-act="stLater"]').tap(); await page.waitForTimeout(400);
    const lt = await page.evaluate(() => [document.querySelector('#sheet').classList.contains('on'), TD.storyInfo().id, TD.storyInfo().due, TD.S.st.seen[2] == null]); if (lt.join() !== 'false,2,false,true') throw new Error('đọc sau không hoãn đúng: ' + lt);
    await page.tap('#b-ck'); await page.waitForTimeout(450); await page.locator('#sheet [data-act="stRead"]').tap(); await page.waitForTimeout(450);
    await page.waitForTimeout(380); await page.locator('#sheet .opt:not([disabled])').first().tap(); await page.waitForTimeout(450); await closeSheet();
    const r = await page.evaluate(() => { const S = TD.S, out = [S.st.seen[2] != null, !!S.meta.clues[1], S.st.cd - S.stat.play > 60]; S.st.cd = 1e12; return out; });
    if (r.join() !== 'true,true,true') throw new Error('sau hồi hai: ' + r);
    const ev = await page.evaluate(() => { const S = TD.S, seen = {}; S.mats.herb = 500; S.pills.hx = 50; S.pills.tk = 50; S.stones = 1e12; S.stage = 30;
      for (let i = 0; i < 1500; i++) { for (const k of ['ta', 'tb', 'tc']) S.st.c[k] = 0; S.evPending = true; const e = TD.nextEvent(); const j = e.opts.findIndex(o => !o.off); const t = TD.chooseEvent(j < 0 ? 0 : j); if (/chép sách|cuối bảng|Cấm thuật|Hạc|giá sách/i.test(e.title)) seen[e.title] = t.length; }
      S.stage = 14; S.evPending = false; S.evT = 999; return [Object.keys(seen).length, S.st.c.a, S.st.c.b, S.st.c.c, TD.chronicle().plain.length]; });
    console.log('      chuỗi kỳ ngộ: gặp', ev[0], 'bước; lão chép sách', ev[1], '· kẻ cuối bảng', ev[2], '· hạc trắng', ev[3], '· truyện ký', ev[4], 'ký tự');
    if (ev[0] < 8 || ev[1] !== 9 || ev[2] !== 9 || ev[3] !== 9) throw new Error('chuỗi kỳ ngộ không đi hết: ' + ev);
    await page.tap('#b-ck'); await page.waitForTimeout(450); await shot('31b-chronicle-long'); await closeSheet();
  });
  await step('lưu + tải lại + bế quan vắng mặt', async () => {
    await page.evaluate(() => { const S = TD.dump(); S.last -= 3600 * 1000; TD.dump = () => TD.S; localStorage.setItem('dang-tien-lo.save.v1', JSON.stringify(S)); });
    await page.goto(file); await page.waitForTimeout(800);
    if (await page.locator('#creator.on').count()) throw new Error('tải lại mất bản lưu'); if (!(await sheetOpen())) throw new Error('không có bảng xuất quan');
    if (!(await page.locator('#coach[hidden]').count())) throw new Error('hướng dẫn hiện lại với bản lưu cũ'); await closeSheet();
  });
  await step('bản lưu v0.1 cũ: tải được, báo có gì mới, nhận thưởng dồn', async () => {
    await page.evaluate(() => { const S = JSON.parse(JSON.stringify(TD.S)); delete S.quest; delete S.qd; delete S.loiSeen; delete S.path; delete S.sk; delete S.tut; delete S.flags.v2; delete S.flags.v3; delete S.flags.v4; delete S.flags.v5; delete S.flags.v6; delete S.flags.v7; delete S.flags.v8; delete S.flags.v9; delete S.flags.v10; delete S.flags.v11; delete S.ck; delete S.ld; delete S.meta.ld; delete S.meta.ach; delete S.st; delete S.meta; delete S.bc; delete S.mh; delete S.pt; delete S.tm; delete S.th; delete S.flags.auto; for (const k of ['tk', 'events', 'crafted', 'bought']) delete S.stat[k]; S.stat.play = 4000; S.last = Date.now();
      localStorage.setItem('dang-tien-lo.save.v1', JSON.stringify(S)); Storage.prototype.setItem = () => {}; });
    await page.reload(); await page.waitForTimeout(900); await page.evaluate(() => { TD.S.st.cd = 1e12; });
    if (await page.locator('#creator.on').count()) throw new Error('không tải được bản lưu cũ');
    if (!(await page.locator('#sheet h2').innerText()).includes('Có gì mới')) throw new Error('không báo bản mới');
    const nw = await page.locator('#sheet-box').innerText(); if (!/đạo lộ/i.test(nw) || !/bí cảnh/i.test(nw) || !/môn hạ/i.test(nw) || !/pháp tắc/i.test(nw) || !/tông môn/i.test(nw) || !/thiên kiêu/i.test(nw) || !/truyện ký/i.test(nw) || !/lôi đài/i.test(nw) || !/thành tựu/i.test(nw) || !/âm thanh/i.test(nw)) throw new Error('bảng có gì mới thiếu mục');
    const ach0 = await page.evaluate(() => TD.achInfo().n); if (!(ach0 >= 3)) throw new Error('bản lưu cũ: chưa ghi nhận lại thành tựu: ' + ach0);
    const ld0 = await page.evaluate(() => { const i = TD.ldInfo(); return [i.n, i.ch, TD.S.meta.ld.pid]; }); if (ld0.join() !== '0,3,') throw new Error('bản lưu cũ: Lôi Đài phải trống: ' + ld0); await shot('29-news');
    const seen = []; for (let i = 0; i < 4 && await sheetOpen(); i++) { seen.push((await page.locator('#sheet h2').innerText()).trim()); await page.waitForTimeout(380); await page.locator('#sheet [data-act="close"]').first().tap(); await page.waitForTimeout(300); }
    console.log('      các bảng khi mở bản lưu cũ:', seen.join(' → ')); if (seen.length !== 2 || !seen[1].includes('Đường nào')) throw new Error('thiếu bảng có gì mới hoặc bảng chọn đạo');
    if (!(await page.locator('#coach[hidden]').count())) throw new Error('hướng dẫn chen vào bản lưu cũ');
    const lv = await page.evaluate(() => [TD.loiVan(), TD.S.path]); if (lv[0] !== 3 || lv[1] !== null) throw new Error('bản lưu cũ: lôi văn/đạo lộ sai ' + lv);
    const q0 = await qn(); await page.tap('#quest'); await page.waitForTimeout(450); await page.locator('#sheet [data-act="qclaim"]').tap(); await page.waitForTimeout(450);
    console.log('      mục tiêu của bản lưu cũ:', q0, '→', await qn(), '(' + await page.evaluate(() => TD.questInfo() ? TD.questInfo().goal : 'xong') + ')'); await closeSheet();
  });
  await step('bản lưu cũ: truyện ký có dòng nối, hồi một được kể bù', async () => {
    const c = await page.evaluate(() => { const S = TD.S; return [S.ck.length, S.ck[0].k, S.ck[1] && S.ck[1].k, TD.chronicle().plain.includes('không ai chép lại'), S.meta.lives]; });
    if (c.join() !== '2,born,gap,true,0') throw new Error('truyện ký bản lưu cũ sai: ' + c);
    await page.evaluate(() => { TD.S.st.cd = 0; TD.S.evPending = false; TD.S.evT = 999; }); await page.waitForTimeout(2400); if (!(await sheetOpen())) throw new Error('hồi kể bù không tự mở');
    const kick = (await page.locator('#sheet .kick').innerText()).toLowerCase(); if (!kick.includes('hồi một') || !kick.includes('chuyện cũ')) throw new Error('sai hồi kể bù: ' + kick);
    await page.waitForTimeout(380); await page.locator('#sheet .opt').first().tap(); await page.waitForTimeout(450); await closeSheet(); await page.evaluate(() => { TD.S.st.cd = 1e12; });
  });
  await step('các hình tướng cao: không lỗi khi vẽ', async () => {
    for (const s of [17, 21, 25, 29, 33, 37, 38]) { await page.evaluate(st => { TD.S.stage = st; TD.S.tu = 0; }, s); await page.goto(file + '#' + s); await page.evaluate(st => { TD.S.stage = st; }, s); await ff(0.3); await page.waitForTimeout(100); }
    await page.evaluate(() => { TD.S.stage = 21; TD.dump(); localStorage.setItem('dang-tien-lo.save.v1', JSON.stringify(TD.S)); }); await page.reload(); await page.waitForTimeout(900); await closeSheet(); await shot('11-hoathan');
  });
  await step('màn hẹp 320px', async () => {
    await page.setViewportSize({ width: 320, height: 568 }); await page.waitForTimeout(500); await shot('12-narrow');
    await page.evaluate(() => { TD.S.path = 'tran'; TD.S.sk = {r3: 3, r5: 2}; TD.S.tu = TD.stageInfo(TD.S.stage).need; TD.S.autoMinor = false; TD.S.evT = 999; }); await page.tap('#tab-me'); await page.waitForTimeout(300); await shot('12b-narrow-path');
    const o2 = await page.evaluate(() => { const v = document.querySelector('#view'); return [document.documentElement.scrollWidth, innerWidth, v.scrollWidth, v.clientWidth]; }); if (o2[0] > o2[1] || o2[2] > o2[3]) throw new Error('thẻ đạo lộ tràn ngang ở màn hẹp ' + o2.join('/'));
    await page.tap('#tab-tu'); await page.waitForTimeout(400); await shot('12b2-narrow-ready'); await page.tap('#b-break'); await page.waitForTimeout(1150); await shot('12c-narrow-surge'); await page.waitForTimeout(3600); await page.tap('#tab-hunt'); await page.waitForTimeout(300); await page.tap('#b-hunt'); await page.waitForTimeout(250); await shot('13-narrow-hunt');
    const o = await page.evaluate(() => { const v = document.querySelector('#view'); return [document.documentElement.scrollWidth, innerWidth, v.scrollWidth, v.clientWidth]; }); if (o[0] > o[1] || o[2] > o[3]) throw new Error('tràn ngang ' + o.join('/'));
  });
  await step('kết cục và luân hồi: hồi mười, đoạn kết, xác nhận hai lần, đời thứ hai có di sản', async () => {
    await page.setViewportSize({ width: 390, height: 740 }); await page.waitForTimeout(400); await closeSheet(); await page.tap('#tab-tu'); await page.waitForTimeout(300);
    const name = await page.evaluate(() => { const S = TD.S; S.stage = TD.LAST + 1; S.tu = 0; S.kiep = null; S.evPending = false; S.evT = 999; S.autoHunt = false; S.autoMinor = false; for (let i = 1; i <= 9; i++) S.st.seen[i] = 1; S.st.ax.t = 3; S.st.end = null; S.st.cd = 0; return S.name; });
    await page.waitForTimeout(2400); if (!(await sheetOpen())) throw new Error('hồi mười không tự mở');
    const kick = (await page.locator('#sheet .kick').innerText()).toLowerCase(); if (!kick.includes('hồi mười')) throw new Error('sai hồi: ' + kick);
    const n = await page.locator('#sheet .opt').count(), off = await page.locator('#sheet .opt[disabled]').count(); if (n !== 5 || off < 1) throw new Error(`hồi mười: ${n} lựa chọn, ${off} khóa`); await shot('32-final');
    await page.waitForTimeout(380); await page.locator('#sheet .opt').first().tap(); await page.waitForTimeout(500);
    const end = await page.locator('#sheet-box').innerText(); if (!/1\/6/.test(end) || !/Người giữ đèn/.test(end) || !/Tĩnh tâm/.test(end)) throw new Error('bảng kết cục thiếu nội dung'); await shot('33-ending');
    if (!/Đời này kết được một đạo quả/.test(end) || !/Đột phá tiểu cảnh giới không còn thất bại/.test(end) || !/Cùng theo ngươi sang đời thứ hai/i.test(end) || !/Di sản 1 đời: tu luyện \+50%/.test(end) || await page.locator('#sheet-box .fr.den').count() !== 1) throw new Error('bảng kết cục thiếu thẻ đạo quả hoặc phần mang sang đời sau');   // bản 0.11
    await page.waitForTimeout(380); await page.locator('#sheet [data-act="reAsk"]').tap(); await page.waitForTimeout(450);
    const ask = await page.locator('#sheet-box').innerText(); if (!/đời thứ hai/i.test(ask) || !/tu luyện \+50%/.test(ask) || !/Bỏ lại/i.test(ask)) throw new Error('bảng luân hồi thiếu nội dung'); await shot('34-reincarnate');
    if (!/Đạo quả mang theo/i.test(ask) || !/Mới kết ở đời này/i.test(ask) || await page.locator('#sheet-box .fr.den').count() !== 1) throw new Error('bảng luân hồi thiếu thẻ đạo quả mang theo');   // bản 0.11
    await page.waitForTimeout(380); await page.locator('#sheet [data-act="reDo"]').tap(); await page.waitForTimeout(300); if (await page.locator('#creator.on').count()) throw new Error('luân hồi ngay từ lần bấm đầu');
    await page.locator('#sheet [data-act="reDo"]').tap(); await page.waitForTimeout(600); if (!(await page.locator('#creator.on').count())) throw new Error('không về màn tạo nhân vật');
    const cr = await page.evaluate(() => [document.querySelector('#in-name').value, document.querySelector('#cr-meta').hidden, document.querySelector('#cr-meta').textContent, document.querySelector('#cr-lead').textContent.startsWith('Lại một đêm mưa'), TD.S.meta.lives, TD.S.created, TD.S.rerolls]);
    if (cr[0] !== name || cr[1] || !/Đời thứ hai/.test(cr[2]) || !/Tĩnh tâm/.test(cr[2]) || !cr[3] || cr[4] !== 1 || cr[5] || cr[6] !== 4) throw new Error('màn tạo nhân vật đời hai sai: ' + cr); await shot('35-creator2');
    await page.tap('#btn-roll'); await page.waitForTimeout(150); await page.tap('#btn-go'); await skipCm(page); await page.waitForTimeout(900);
    if (await page.locator('#creator.on').count()) throw new Error('không vào được đời hai'); if (!(await page.locator('#coach[hidden]').count())) throw new Error('hướng dẫn hiện lại ở đời hai');
    const s2 = await page.evaluate(() => { const S = TD.S; return [S.stage, S.meta.lives, S.meta.past.length, S.ck[0].v[1], TD.storyInfo().legacy, Object.keys(S.qd).length, document.querySelector('#chips').textContent.includes('Di sản 1 đời')]; });
    if (s2.join() !== '0,1,1,2,50,0,true') throw new Error('đời hai sai: ' + s2);
    const wk = await sheetOpen() ? await page.locator('#sheet-box').innerText() : ''; if (!/Đạo quả thức tỉnh/.test(wk) || !/Tĩnh tâm/.test(wk) || !/bốn hơi là nhập định/.test(wk) || !/Tu luyện \+10%/.test(wk)) throw new Error('đời hai không có màn đạo quả thức tỉnh: ' + wk.slice(0, 120));   // bản 0.11
    const fr = await page.evaluate(() => [TD.tapState().n, document.querySelector('#pips').classList.contains('n4'), document.querySelectorAll('#h-fr .fr-n').length, TD.S.st.f.fw, document.querySelector('#chips').textContent.includes('Tĩnh tâm: tu luyện +10%')]); if (fr.join() !== '4,true,1,1,true') throw new Error('dấu hiệu đạo quả ở đời hai sai: ' + fr);
    await page.waitForTimeout(900); await shot('36-life2'); await closeSheet(); await shot('36b-life2-game');
  });
  await step('lôi đài: sau luân hồi, tiền kiếp lên đài và đấu được', async () => {
    const p = await page.evaluate(() => { const S = TD.S; S.tut = 1; S.stage = 6; S.tu = 0; S.hpf = 1; S.evT = 999; S.evPending = false; S.st.cd = 1e12; TD.tick(0.5, false); const i = TD.ldInfo(); return [i.open, i.list.filter(x => x.src === 'past').map(x => x.id + '|' + x.realm + '|' + x.oddsRaw + '|' + x.life).join(), i.list.every(x => !x.cd)]; });
    if (p.join() !== 'true,doi:1|Chân Tiên 1 trọng thiên|quá sức|1,true') throw new Error('bóng tiền kiếp sai: ' + p);
    await closeSheet(); await page.tap('#tab-me'); await page.waitForTimeout(500); const card = await page.locator('#ld-box').innerText(); if (!/tiền kiếp của ngươi/i.test(card)) throw new Error('thẻ không có tiền kiếp: ' + card.slice(0, 160));
    await page.locator('#ld-box').scrollIntoViewIfNeeded(); await shot('61-ld-past-card');
    await page.locator('#ld-box [data-act="ldG"][data-id="doi:1"]').tap(); await page.waitForTimeout(450);
    const gh = await page.locator('#sheet-box').innerText(); if (!/tiền kiếp của ngươi/i.test(gh) || !/đời thứ 1/.test(gh) || !/kết cục «/.test(gh)) throw new Error('trang tiền kiếp sai: ' + gh.slice(0, 200)); await shot('62-ld-past');
    await page.locator('#sheet [data-act="ldDuel"][data-m="1"]').tap(); await page.waitForTimeout(600); const n = await ride(9000, 3); await page.waitForTimeout(1100);
    console.log('      đấu đồng cảnh với tiền kiếp: chạm', n, '|', await h2()); if (!/^(Thắng|Thua)$/.test(await h2()) || await page.locator('#sheet [data-act="ldCopy"]').count()) throw new Error('trận với tiền kiếp sai');
    await closeSheet(); await page.tap('#tab-tu'); await page.waitForTimeout(300);
  });
  await step('lôi đài: người mới mở link mời thì bóng chờ tới khi tạo xong nhân vật; người cũ mở link thì bóng hiện ngay', async () => {
    const codes = await page.evaluate(() => { const S = TD.S, L = S.meta.ld, keep = [S.name, L.pid]; const out = ['Cố Nhân', 'Tân Khách', 'Lữ Khách', 'Viễn Khách'].map((n, i) => { S.name = n; L.pid = 'khach000' + i; return TD.ldCode().code; }); S.name = keep[0]; L.pid = keep[1]; return out; });
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 740 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const p2 = await ctx2.newPage();
    p2.on('pageerror', e => errs.push('PAGEERROR(2) ' + e.message)); p2.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errs.push('CONSOLE(2) ' + m.text()); });
    await p2.goto(file + '#b=' + codes[0]); await p2.waitForTimeout(500); await skipCm(p2);
    const c1 = await p2.evaluate(() => [document.querySelector('#creator').classList.contains('on'), document.querySelector('#cr-inv').hidden, document.querySelector('#cr-inv').textContent, location.hash, localStorage.getItem('dang-tien-lo.inbox.v1') != null]);
    if (!c1[0] || c1[1] || !/^Cố Nhân \(Luyện Khí tầng 7\) mời ngươi lên Lôi Đài/.test(c1[2]) || c1[3] !== '' || !c1[4]) throw new Error('màn tạo nhân vật không báo lời mời: ' + c1);
    await p2.screenshot({ path: path.join(out, '63-ld-invite-creator.png') });
    await p2.reload(); await p2.waitForTimeout(500); await skipCm(p2); if (await p2.evaluate(() => document.querySelector('#cr-inv').hidden)) throw new Error('tải lại trước khi tạo nhân vật thì mất lời mời');
    await p2.tap('#btn-roll'); await p2.waitForTimeout(150); await p2.tap('#btn-go'); await skipCm(p2); await p2.waitForTimeout(900);
    const c2 = await p2.evaluate(() => [TD.S.created, TD.S.meta.ld.list.map(x => x.n + ':' + x.src).join(), localStorage.getItem('dang-tien-lo.inbox.v1'), document.querySelector('#toast').textContent, document.querySelector('#coach').hidden, document.querySelector('#sheet').classList.contains('on')]);
    if (c2[0] !== true || c2[1] !== 'Cố Nhân:code' || c2[2] !== null || !/Đã nhận bóng của Cố Nhân\. Lên Luyện Khí tầng 7/.test(c2[3]) || c2[4] || c2[5]) throw new Error('tạo xong nhân vật mà bóng không chờ sẵn, hoặc hướng dẫn bị chen: ' + c2);
    await p2.screenshot({ path: path.join(out, '64-ld-invite-entered.png') });
    // người đã có nhân vật ở tầng 7 mở một link khác: bóng hiện ngay lúc vào game
    await p2.evaluate(() => { const S = TD.S; S.tut = 1; S.stage = 6; S.stat.perfect = 9; S.stat.play = 900; S.hpf = 1; S.evT = 999; S.st.cd = 1e12; localStorage.setItem('dang-tien-lo.save.v1', JSON.stringify(TD.dump())); });
    await p2.goto('about:blank'); await p2.goto(file + '#b=' + codes[1]); await p2.waitForTimeout(900);
    const c3 = await p2.evaluate(() => [document.querySelector('#creator').classList.contains('on'), TD.S.meta.ld.list.map(x => x.n).join(), document.querySelector('#sheet').classList.contains('on') && document.querySelector('#sheet h2').textContent, document.querySelector('#sheet .kick') && document.querySelector('#sheet .kick').textContent, location.hash, document.querySelector('#toast').textContent]);
    if (c3[0] || c3[1] !== 'Cố Nhân,Tân Khách' || c3[2] !== 'Tân Khách' || !/người thật/.test(c3[3]) || c3[4] !== '' || !/Đã nhận bóng của Tân Khách/.test(c3[5])) throw new Error('người cũ mở link: ' + c3);
    await p2.screenshot({ path: path.join(out, '65-ld-invite-open.png') });
    // đang mở game mà bấm thêm một link (chỉ đổi đuôi địa chỉ), rồi link kiểu ?b=, rồi mở lại đúng link cũ
    await p2.evaluate(c => { location.hash = '#b=' + c; }, codes[2]); await p2.waitForTimeout(400);
    const c4 = await p2.evaluate(() => [TD.S.meta.ld.list.map(x => x.n).join(), location.hash]); if (c4.join('|') !== 'Cố Nhân,Tân Khách,Lữ Khách|') throw new Error('đổi đuôi địa chỉ không nhận bóng: ' + c4);
    await p2.goto('about:blank'); await p2.goto(file + '&b=' + codes[3]); await p2.waitForTimeout(900);
    const c5 = await p2.evaluate(() => [TD.S.meta.ld.list.map(x => x.n).join(), location.search, document.querySelector('#sheet h2') && document.querySelector('#sheet h2').textContent]); if (c5.join('|') !== 'Cố Nhân,Tân Khách,Lữ Khách,Viễn Khách||Viễn Khách') throw new Error('link kiểu ?b= không nhận bóng: ' + c5);
    await p2.goto('about:blank'); await p2.goto(file + '#b=' + codes[3]); await p2.waitForTimeout(900);
    const c6 = await p2.evaluate(() => [TD.S.meta.ld.list.length, document.querySelector('#sheet').classList.contains('on'), document.querySelector('#toast').textContent]); if (c6[0] !== 4 || c6[1] || !/đã có trên Lôi Đài/.test(c6[2])) throw new Error('mở lại link cũ: ' + c6);
    await p2.tap('#tab-me'); await p2.waitForTimeout(500); const card = await p2.locator('#ld-box').innerText(); if (!/hạng \d\/5/i.test(card) || !/người thật/i.test(card)) throw new Error('thẻ Lôi Đài của người được mời sai: ' + card.slice(0, 160));
    await p2.locator('#ld-box').scrollIntoViewIfNeeded(); await p2.screenshot({ path: path.join(out, '66-ld-invite-card.png') });
    await ctx2.close();
  });
  await step('bản 0.8: cảnh đúng với lựa chọn; Thiết lập có Đồ họa và Âm thanh; mọi tiếng phát được; bật tắt có lưu', async () => {
    const k = await page.evaluate(() => [DTL_DEBUG.Scene.kind, getComputedStyle(document.querySelector('#cv3')).display, typeof makeScene3D]);
    if (k.join() !== (mode === '2d' ? '2d,none,function' : '3d,block,function')) throw new Error('cảnh không đúng với lựa chọn ' + mode + ': ' + k);
    await closeSheet(); await page.tap('[data-act="set"]'); await page.waitForTimeout(450);
    const t = await page.locator('#sheet-box').innerText(); if (!/Đồ họa/.test(t) || !(mode === '2d' ? /cảnh Cổ điển/ : /cảnh 3D/).test(t) || !/Âm thanh/.test(t)) throw new Error('Thiết lập thiếu mục: ' + t.slice(0, 200));
    if ((await page.locator('#sheet [data-act="gfx"]').count()) !== 3 || (await page.locator('#sheet [data-act="snd"]').count()) !== 2) throw new Error('thiếu nút đồ họa hoặc âm thanh');
    const a = await page.evaluate(() => { Sfx.resume(); return [Sfx.ready, Sfx.names.length, Sfx.on.fx, Sfx.on.music, Sfx.check().join()]; });
    if (!a[0] || a[1] < 15 || !a[2] || !a[3] || a[4]) throw new Error('âm thanh chưa sẵn sàng hoặc có tiếng lỗi: ' + a);
    await page.locator('#sheet [data-act="snd"][data-id="music"]').tap(); await page.waitForTimeout(200);
    const s1 = await page.evaluate(() => [Sfx.on.music, JSON.parse(localStorage.getItem('dang-tien-lo.snd.v1')).music, document.querySelector('#sheet [data-act="snd"][data-id="music"]').textContent]);
    if (s1[0] !== false || s1[1] !== false || !/tắt/i.test(s1[2])) throw new Error('tắt nhạc nền không lưu: ' + s1);
    await page.locator('#sheet [data-act="snd"][data-id="music"]').tap(); await page.waitForTimeout(200); if (!(await page.evaluate(() => Sfx.on.music))) throw new Error('bật lại nhạc nền không được');
    await shot('70-thiet-lap'); await over('thiết lập 0.8'); await closeSheet();
  });
  await step('thành tựu: thẻ, mốc mới có báo và thưởng minh ngộ, sổ, chọn danh hiệu, danh hiệu đi theo mã bóng', async () => {
    await page.evaluate(() => { const S = TD.S; S.tut = 1; S.stage = 6; S.insight = 0; S.stat.perfect = 99; S.evT = 999; S.evPending = false; S.st.cd = 1e12; });
    await page.tap('#tab-me'); await page.waitForTimeout(500);
    const card = await page.locator('#ach-box').innerText(); if (!/thành tựu/i.test(card) || !/\d+\/41/.test(card)) throw new Error('thẻ thành tựu sai: ' + card.slice(0, 120));
    const n0 = await page.evaluate(() => TD.achInfo().n);
    await page.evaluate(() => { TD.S.stat.perfect = 1000; }); await page.waitForTimeout(1700);
    const r = await page.evaluate(() => [TD.achInfo().n, TD.S.insight, document.querySelector('#toast').textContent, TD.achInfo().titles.map(x => x.id).join()]);
    if (r[0] < n0 + 1 || !(r[1] >= 6) || !/Thành tựu: /.test(r[2]) || !/nh2/.test(r[3])) throw new Error('mốc mới không báo hoặc không thưởng: ' + n0 + ' → ' + r);
    await page.locator('#ach-box').scrollIntoViewIfNeeded(); await shot('71-ach-card'); await over('thẻ thành tựu');
    await page.locator('#ach-box [data-act="achOpen"]').tap(); await page.waitForTimeout(450); if (!/^Thành tựu \d+\/41$/.test(await h2())) throw new Error('không mở được sổ thành tựu: ' + await h2());
    await shot('72-ach-sheet'); await over('sổ thành tựu');
    await page.locator('#sheet [data-act="achTitle"][data-id="nh2"]').tap(); await page.waitForTimeout(450);
    const t = await page.evaluate(() => [TD.achInfo().title, TD.ldParse(TD.ldCode().code).g.tt]); if (t.join('|') !== 'Người giữ nhịp|Người giữ nhịp') throw new Error('danh hiệu không đi theo mã bóng: ' + t);
    await closeSheet(); await page.waitForTimeout(300); const c2 = await page.locator('#ach-box').innerText(); if (!/«Người giữ nhịp»/.test(c2)) throw new Error('thẻ không hiện danh hiệu: ' + c2.slice(0, 120));
    await page.tap('#tab-tu'); await page.waitForTimeout(200);
  });
  await step('đồ họa: cảnh 3D chậm thì tự xuống bản nhẹ rồi đổi sang Cổ điển giữa lúc chơi, ghi nhớ cho lần sau; chọn lại 3D thì thử lại', async () => {
    await page.evaluate(() => { TD.dump(); localStorage.setItem('dang-tien-lo.save.v1', JSON.stringify(TD.S)); localStorage.removeItem('dang-tien-lo.gfx.v1'); localStorage.removeItem('dang-tien-lo.gfxslow.v1'); });
    await page.goto('about:blank'); await page.goto(base); await page.waitForTimeout(1500); await closeSheet();   // không có ?gfx: để game tự chọn
    let k = await page.evaluate(() => [DTL_DEBUG.Scene.kind, DTL_DEBUG.Scene.quality]);
    if (k[0] !== '3d') { console.log('      máy thử không dựng được WebGL: bỏ qua phần tự hạ mức'); return; }
    await page.evaluate(() => DTL_DEBUG.Scene.debug.pace(0.05)); await page.waitForTimeout(300);
    k = await page.evaluate(() => [DTL_DEBUG.Scene.kind, DTL_DEBUG.Scene.quality]); if (k.join() !== '3d,low') throw new Error('khung hình chậm mà không xuống bản nhẹ: ' + k);
    await page.evaluate(() => { DTL_DEBUG.Scene.debug.pace(0.06); DTL_DEBUG.Scene.debug.pace(0.06); }); await page.waitForTimeout(900);
    const r = await page.evaluate(() => [DTL_DEBUG.Scene.kind, getComputedStyle(document.querySelector('#cv3')).display, localStorage.getItem('dang-tien-lo.gfxslow.v1'), document.querySelector('#toast').textContent]);
    if (r[0] !== '2d' || r[1] !== 'none' || r[2] !== '1' || !/Cổ điển/.test(r[3])) throw new Error('bản nhẹ vẫn chậm mà không đổi sang Cổ điển: ' + r);
    const t0 = await page.evaluate(() => TD.S.stat.taps); await tapScene(); await page.waitForTimeout(300); if (!((await page.evaluate(() => TD.S.stat.taps)) > t0)) throw new Error('đổi cảnh xong thì chạm không ăn');
    await shot('73-doi-canh'); await page.reload(); await page.waitForTimeout(1200); await closeSheet();
    if ((await page.evaluate(() => DTL_DEBUG.Scene.kind)) !== '2d') throw new Error('lần mở sau không nhớ là máy chậm');
    await page.tap('[data-act="set"]'); await page.waitForTimeout(450); const t = await page.locator('#sheet-box').innerText(); if (!/chạy chậm trên máy này/.test(t)) throw new Error('Thiết lập không nói vì sao đang dùng Cổ điển: ' + t.slice(0, 160));
    await page.locator('#sheet [data-act="gfx"][data-id="auto"]').tap(); await page.waitForTimeout(2600); await closeSheet();
    const z = await page.evaluate(() => [DTL_DEBUG.Scene.kind, localStorage.getItem('dang-tien-lo.gfxslow.v1')]); if (z[0] !== '3d' || z[1] !== null) throw new Error('chọn lại 3D mà không thử lại: ' + z);
  });
  console.log(errs.length ? 'LỖI:\n' + errs.join('\n') : 'Không có lỗi console.');
  await browser.close();
})();
