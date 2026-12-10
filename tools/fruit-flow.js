// Chạy thử đạo quả của bản 0.11 trong Chromium khung điện thoại: đời đầu không có gì; đời có đủ sáu quả thì có màn thức tỉnh, bốn chấm giữ nhịp,
// đột phá tiểu cảnh giới một chạm, tiên hỏa lúc săn, người bên suối nhận ra, thẻ ở mục Nhân vật, thiên kiếp còn nửa số đạo lôi và lôi ấn, hạt lửa tiền kiếp,
// tri kỷ canh lò lúc vắng mặt; rồi bảng kết cục và bảng luân hồi ghi đủ đạo quả mang theo.
// Dùng: node tools/fruit-flow.js <index.html> <thư mục ảnh> [2d|low]
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const path = require('path');
const mode = /^(2d|low)$/.test(process.argv[4] || '') ? process.argv[4] : '2d';
const file = 'file://' + path.resolve(process.argv[2]) + '?gfx=' + mode, out = path.resolve(process.argv[3] || '.');
const KEY = 'dang-tien-lo.save.v1';

(async () => {
  const browser = await chromium.launch(); const errs = []; let bad = 0, n = 0;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 740 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), page = await ctx.newPage();
  if (process.env.DTL_FONTS) {   // máy thử không ra được Google Fonts: muốn ảnh chụp đúng phông của game thì trỏ DTL_FONTS tới thư mục node_modules/@fontsource (có charm và be-vietnam-pro)
    const fs = require('fs'), FS = process.env.DTL_FONTS;
    const css = ['charm/400.css', 'charm/700.css', 'be-vietnam-pro/400.css', 'be-vietnam-pro/500.css', 'be-vietnam-pro/600.css', 'be-vietnam-pro/400-italic.css'].map(f => fs.existsSync(path.join(FS, f)) ? fs.readFileSync(path.join(FS, f), 'utf8').replace(/url\(\.\/files\//g, `url(https://fonts.local/${f.split('/')[0]}/`) : '').join('\n');
    await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', headers: { 'access-control-allow-origin': '*' }, body: css }));
    await page.route('https://fonts.local/**', r => { const u = new URL(r.request().url()), f = path.join(FS, u.pathname.split('/')[1], 'files', u.pathname.split('/').slice(2).join('/')); return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }) : r.abort(); });
    await page.route('https://fonts.gstatic.com/**', r => r.abort());
  }
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource|Context Lost|Context Restored/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  await page.goto(file); await page.waitForTimeout(700);
  const step = async (name, fn) => { n++; try { await fn(); console.log('ok  ', name); } catch (e) { bad++; console.log('FAIL', name, '::', e.message.split('\n')[0]); await page.screenshot({ path: path.join(out, 'fruit-FAIL-' + bad + '.png') }).catch(() => {}); } };
  const shot = name => page.screenshot({ path: path.join(out, name + '.png') });
  const must = (c, msg) => { if (!c) throw new Error(msg); };
  const sheetOpen = () => page.locator('#sheet.on').count();
  const sheetTxt = () => page.locator('#sheet-box').innerText();
  const closeSheet = async () => { for (let i = 0; i < 5 && await sheetOpen(); i++) { await page.waitForTimeout(380); const b = page.locator('#sheet [data-act="close"]'); if (await b.count()) await b.first().tap(); await page.waitForTimeout(250); } };
  const skipCm = async () => { for (let i = 0; i < 12 && !(await page.locator('#comic.on').count()); i++) await page.waitForTimeout(50); if (await page.locator('#comic.on').count()) { await page.locator('#cm-skip').tap(); await page.waitForTimeout(350); } };
  const quiet = () => page.evaluate(() => { const S = TD.S; S.evPending = false; S.evT = 1e9; S.st.cd = 1e12; S.autoHunt = false; });
  const wide = () => page.evaluate(() => { const b = document.querySelector('#sheet-box'), v = document.querySelector('#view'); return [document.documentElement.scrollWidth - innerWidth, b ? b.scrollWidth - b.clientWidth : 0, v ? v.scrollWidth - v.clientWidth : 0]; });
  const ride = (maxMs, want) => page.evaluate(([maxMs, want]) => new Promise(res => {   // chạm đúng lúc vòng nhịp chạm vòng vàng, ngay trong trang
    const cv = document.querySelector('#cv'), t0 = performance.now(); let k = 0, last = -1e9;
    const f = () => {
      const now = performance.now(); if (now - t0 > maxMs) return res(k);
      const p = DTL_DEBUG.Scene.debug.pulse;
      if (p && p.eta != null && p.eta < 0.035 && p.eta > -0.1 && (want == null || k < want)) { if (now - last > 160) { const b = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, clientX: b.left + b.width * 0.3, clientY: b.top + b.height * 0.6, pointerType: 'touch', isPrimary: true})); k++; last = now; } }
      else if (!p && k) return res(k);
      requestAnimationFrame(f);
    }; requestAnimationFrame(f);
  }), [maxMs, want]);
  const reload = async () => { await page.evaluate(k => { localStorage.setItem(k, JSON.stringify(TD.dump())); }, KEY); await page.reload(); await page.waitForTimeout(900); };

  await step('đời đầu: không có đạo quả nào, năm chấm giữ nhịp, đột phá vẫn phải xung quan', async () => {
    await skipCm(); await page.fill('#in-name', 'Lâm Thanh'); await page.tap('#btn-roll'); await page.waitForTimeout(150); await page.tap('#btn-go'); await skipCm(); await page.waitForTimeout(700);
    if (await page.locator('[data-act="coachSkip"]').count()) { await page.tap('[data-act="coachSkip"]'); await page.waitForTimeout(250); }
    await quiet(); must(!(await sheetOpen()), 'đời đầu mà có bảng tự mở');
    const s = await page.evaluate(() => ({fr: TD.fruitInfo().length, n: TD.tapState().n, vis: [...document.querySelectorAll('#pips i')].filter(x => getComputedStyle(x).display !== 'none').length, n4: document.querySelector('#pips').classList.contains('n4'), fw: TD.S.st.f.fw}));
    must(s.fr === 0 && s.n === 5 && s.vis === 5 && !s.n4 && !s.fw, 'đời đầu sai: ' + JSON.stringify(s));
    await page.evaluate(() => { const S = TD.S; S.stage = 4; S.tu = TD.stageInfo(4).need; S.tut = 1; }); await page.waitForTimeout(400);   // chưa lên tầng 7 vội: Thiên Kiêu Bảng mà dựng rồi thì người bên suối không tới nữa
    must(/tỷ lệ/.test(await page.locator('#b-break-s').innerText()), 'đời đầu: nút đột phá phải ghi tỷ lệ'); await page.evaluate(() => { const S = TD.S; S.stage = 0; S.tu = 0; });
  });

  await step('đời ba với đủ sáu quả: mở game là màn thức tỉnh, sáu thẻ đúng thứ tự, đúng bậc', async () => {
    await page.evaluate(() => { const S = TD.S, m = S.meta; m.lives = 2; m.fruit = {den: 1, ve: 1, doat: 1, dong: 2, tat: 2, van: 2}; m.ends = {den: 2, ve: 1, doat: 1, dong: 1, tat: 1, van: 1}; m.clues = {1: 1, 2: 1, 3: 1};
      m.past = [{n: 1, name: 'Mạc Vấn', g: 2, path: 'kiem', age: 900, end: 'den', rank: 3, sect: ''}, {n: 2, name: 'Tạ Vân', g: 3, path: 'dan', age: 1200, end: 'tat', rank: 1, sect: ''}];
      S.stage = 0; S.tu = 0; S.stat.play = 3; S.last = Date.now(); delete S.st.f.fw; delete S.st.f.t13; });
    await reload(); must(await sheetOpen(), 'không có màn thức tỉnh'); const t = await sheetTxt();
    must(/ĐỜI THỨ BA/i.test(t) && /Đạo quả thức tỉnh/.test(t), 'tiêu đề màn thức tỉnh sai: ' + t.slice(0, 80));
    const cards = await page.evaluate(() => [...document.querySelectorAll('#sheet-box .fr')].map(x => ({id: x.className.split(' ')[1], name: x.querySelector('h3').textContent.trim(), lv: x.querySelectorAll('.fr-lv i.on').length, li: x.querySelectorAll('li').length, svg: x.querySelectorAll('svg.fr-ic *').length, now: (x.querySelector('.fr-now') || {}).textContent || '', lore: (x.querySelector('.fr-lore') || {}).textContent || ''})));
    must(cards.map(c => c.id).join() === 'den,ve,doat,dong,tat,van', 'thứ tự thẻ sai: ' + cards.map(c => c.id)); must(cards.map(c => c.name).join() === 'Tĩnh tâm,Nhân duyên,Tiên hỏa,Tri âm,Vô lộ,Vạn đăng', 'tên thẻ sai: ' + cards.map(c => c.name));
    must(cards.map(c => c.lv).join() === '2,1,1,1,1,1', 'bậc sai: ' + cards.map(c => c.lv)); must(cards.every(c => c.li >= 2 && c.svg >= 2 && c.lore.length > 30), 'thẻ thiếu dòng tác dụng, hình ấn hoặc lời dẫn: ' + JSON.stringify(cards.map(c => [c.li, c.svg])));
    must(/Tu luyện \+18%/.test(t) && /bốn hơi là nhập định/.test(t) && /một nửa số đạo lôi/.test(t) && /Đang giữ 1 lôi ấn: tu luyện và công kích \+4%/.test(t) && /Đang sáng 6 ngọn đèn: tu luyện, công kích và sinh mệnh \+30%/.test(t) && /thiêu ngay 30% sinh mệnh yêu thú/.test(t) && /gấp 3 lần tu vi/.test(t), 'màn thức tỉnh thiếu nội dung');
    must(/Di sản 2 đời: tu luyện \+100%/.test(t), 'thiếu dòng di sản'); const w = await wide(); must(w[0] <= 0 && w[1] <= 0, 'màn thức tỉnh tràn ngang: ' + w); await page.waitForTimeout(1300); await shot('fruit-01-thuc-tinh');
    await page.evaluate(() => { const b = document.querySelector('#sheet-box'); b.scrollTop = b.scrollHeight * 0.36; }); await page.waitForTimeout(200); await shot('fruit-02-thuc-tinh-giua');
    await page.evaluate(() => { const b = document.querySelector('#sheet-box'); b.scrollTop = b.scrollHeight; }); await page.waitForTimeout(200); await shot('fruit-03-thuc-tinh-cuoi');
    await closeSheet(); must(await page.evaluate(() => TD.S.st.f.fw) === 1, 'chưa ghi nhớ là đã xem màn thức tỉnh'); await quiet();
    await reload(); await page.waitForTimeout(400); must(!(await sheetOpen()), 'mở lại game mà màn thức tỉnh hiện lần nữa'); await quiet();
    must(await page.evaluate(() => TD.S.log.some(l => /cả làng ra tiễn/.test(l.x))) === false, 'đời tạo từ trước khi có quả thì không có hành trang (đúng: quả bật giữa chừng)');
  });

  await step('Tĩnh tâm: chỉ còn bốn chấm, giữ nhịp bốn hơi là nhập định', async () => {
    const s = await page.evaluate(() => ({n: TD.tapState().n, vis: [...document.querySelectorAll('#pips i')].filter(x => getComputedStyle(x).display !== 'none').length, n4: document.querySelector('#pips').classList.contains('n4'), tip: document.querySelector('#pips').title}));
    must(s.n === 4 && s.vis === 4 && s.n4 && /bốn chấm/.test(s.tip), 'hàng chấm sai: ' + JSON.stringify(s));
    const r = await page.evaluate(() => { const o = []; for (let i = 1; i <= 4; i++) { TD.tick(3.2, false); DTL_DEBUG.tap('perfect', i); o.push(TD.tapState().pips + ':' + (TD.tapState().zen ? 1 : 0)); } return o.join(' '); });
    must(r === '1:0 2:0 3:0 0:1', 'chuỗi giữ nhịp sai: ' + r); must(await page.locator('#zen.on').count(), 'không hiện chữ Nhập định'); await page.waitForTimeout(250); await shot('fruit-04-bon-cham');
    must(/Tĩnh tâm: tu luyện \+18%/.test(await page.locator('#chips').innerText()), 'thiếu thẻ Tĩnh tâm ở mục Tu luyện: ' + await page.locator('#chips').innerText());
  });

  await step('Tĩnh tâm: tiểu cảnh giới một chạm là qua, không xung quan', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 4; S.tu = TD.stageInfo(4).need; delete S.st.f.tt; }); await page.waitForTimeout(450);
    must(/Tĩnh tâm: chắc chắn thành/.test(await page.locator('#b-break-s').innerText()), 'nút đột phá không báo chắc chắn thành: ' + await page.locator('#b-break-s').innerText());
    await page.tap('#b-break'); await page.waitForTimeout(350);
    const s = await page.evaluate(() => ({st: TD.S.stage, pulse: !!DTL_DEBUG.Scene.debug.pulse, toast: document.querySelector('#toast').textContent}));
    must(s.st === 5 && !s.pulse && /Tĩnh tâm/.test(s.toast), 'đột phá một chạm sai: ' + JSON.stringify(s)); await closeSheet();
    await page.evaluate(() => { const S = TD.S; S.stage = 3; S.tu = 0; });
  });

  await step('Nhân duyên: người rửa kiếm bên suối nhận ra, thành tri kỷ ngay', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 3; S.evPending = true; }); await page.waitForTimeout(900); must(await sheetOpen(), 'kỳ ngộ không mở'); let t = await sheetTxt();
    must(/Người rửa kiếm bên suối/.test(t) && /như vừa gặp lại người quen cũ/.test(t), 'người bên suối không nhận ra: ' + t.slice(0, 140)); await shot('fruit-05-ben-suoi');
    await page.waitForTimeout(380); await page.locator('#sheet .opt').nth(1).tap(); await page.waitForTimeout(500); t = await sheetTxt(); must(/Từ hôm ấy hai người là tri kỷ/.test(t), 'lời kết không nhắc tri kỷ: ' + t.slice(0, 160)); await closeSheet(); await quiet();
    must(await page.evaluate(() => TD.S.th.seed && TD.S.th.seed.rel) === 60, 'chưa gieo 60 hảo cảm');
    const s = await page.evaluate(() => { const S = TD.S; S.stage = 6; S.tu = 0; TD.tick(0.5, false); const h = TD.thInfo(), m = h.list.find(x => x.id === 'n12'); return {tier: m.tier, met: m.met, soul: h.soul, tkMax: h.tkMax, chips: TD.fruitChips().join(' | ')}; });
    must(s.tier === 'tri kỷ' && s.met && s.soul === 1 && s.tkMax === 3 && /Nhân duyên 1 người: tu luyện \+1%/.test(s.chips), 'lên bảng sai: ' + JSON.stringify(s));
    await page.evaluate(() => { const S = TD.S; S.stage = 8; S.tu = TD.stageInfo(8).need; }); await page.tap('#tab-tu'); await page.waitForTimeout(450); must(/tỷ lệ/.test(await page.locator('#b-break-s').innerText()), 'Tĩnh tâm không được miễn xung quan cho đại cảnh giới: ' + await page.locator('#b-break-s').innerText());
    await page.evaluate(() => { const S = TD.S; S.stage = 6; S.tu = 0; });
  });

  await step('Tiên hỏa: săn yêu thú thì thiêu trước 30%', async () => {
    await closeSheet(); await page.tap('#tab-hunt'); await page.waitForTimeout(400); await page.evaluate(() => { TD.S.hpf = 1; }); await page.tap('#b-hunt'); await page.waitForTimeout(350);
    const f = await page.locator('#fbox').innerText(); must(/tiên hỏa thiêu trước 30%/.test(f), 'trận đánh không nhắc tiên hỏa: ' + f); await shot('fruit-06-tien-hoa');
  });

  await step('mục Nhân vật: thẻ Đạo quả đủ sáu dòng, mở ra xem được từng quả', async () => {
    await page.tap('#tab-me'); await page.waitForTimeout(450); const box = page.locator('#fr-box'); must(await box.count(), 'không có thẻ Đạo quả'); const t = await box.innerText();
    must(await box.locator('.rw').count() === 6 && /Vô lộ/.test(t) && /Đang giữ 1 lôi ấn/.test(t) && /Đang sáng 6 ngọn đèn/.test(t) && /6 quả/.test(t), 'thẻ Đạo quả sai: ' + t.slice(0, 200));
    await box.scrollIntoViewIfNeeded(); await page.waitForTimeout(200); await shot('fruit-07-nhan-vat'); const w0 = await wide(); must(w0[0] <= 0 && w0[2] <= 0, 'mục Nhân vật tràn ngang: ' + w0);
    await page.locator('[data-act="frOpen"]').tap(); await page.waitForTimeout(450); must(await sheetOpen() && await page.locator('#sheet-box .fr').count() === 6, 'bảng đạo quả không đủ sáu thẻ'); must(/Gặp lại kết cục cũ thì quả ấy chín thêm một bậc/.test(await sheetTxt()), 'bảng đạo quả thiếu lời giải thích');
    await page.setViewportSize({ width: 320, height: 640 }); await page.waitForTimeout(350); const w = await wide(); must(w[0] <= 0 && w[1] <= 0, 'bảng đạo quả tràn ngang ở màn 320: ' + w); await shot('fruit-08-bang-320');
    await page.setViewportSize({ width: 390, height: 740 }); await page.waitForTimeout(300); await closeSheet();
  });

  await step('Vô lộ: kiếp Kim Đan chỉ còn hai đạo, vượt xong giữ lôi ấn thứ hai; Vạn đăng: hạt lửa tiền kiếp chờ ở bậc mới', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 12; S.tu = TD.stageInfo(12).need; S.hpf = 1; S.pills.hx = 6; S.insight = 20; S.pity = 0; S.evPending = false; S.evT = 1e9; });
    await page.tap('#tab-tu'); await page.waitForTimeout(500); const sub = await page.locator('#b-break-s').innerText(); must(/2 đạo lôi kiếp \(Vô lộ: bớt 1\)/.test(sub), 'nút độ kiếp không báo Vô lộ: ' + sub);
    await page.tap('#b-break'); await page.waitForTimeout(500); let t = await sheetTxt(); must(/Vượt qua 2 đạo lôi kiếp/.test(t) && /Lẽ ra là 3 đạo/.test(t), 'bảng thiên kiếp sai: ' + t.slice(0, 200)); await shot('fruit-09-thien-kiep');
    await page.evaluate(() => { window.__blk = []; const o = TD.kiepStrike; TD.kiepStrike = b => { window.__blk.push(b); return o(b); }; });
    await page.locator('#sheet [data-act="kiep"]').tap(); await page.waitForTimeout(1200); await ride(4500, 1); await page.waitForTimeout(600); await ride(4500, 1); await page.waitForTimeout(1600);
    const s = await page.evaluate(() => ({blk: window.__blk, st: TD.S.stage, kiep: !!TD.S.kiep, chips: TD.fruitChips().join(' | '), seen: TD.S.loiSeen[1]}));
    must(s.blk.length === 2 && s.st === 13 && !s.kiep, 'kiếp không xong sau hai đạo: ' + JSON.stringify(s)); must(/Lôi ấn ×2: tu luyện \+8%/.test(s.chips), 'chưa có lôi ấn thứ hai: ' + s.chips);
    t = await sheetTxt(); must(/Kim Đan/.test(t) && /lôi ấn thứ 2/.test(t) && /\+8% tới hết đời này/.test(t), 'bảng Kim Đan thiếu dòng lôi ấn: ' + t.slice(0, 260)); must(/hạt lửa đang chờ/.test(t) && /(Mạc Vấn|Tạ Vân) của một đời trước gửi lại/.test(t) && /Tu vi \+/.test(t), 'bảng Kim Đan thiếu hạt lửa tiền kiếp: ' + t.slice(0, 400));
    await shot('fruit-10-kim-dan'); await closeSheet(); await quiet(); await page.waitForTimeout(300); must(/Lôi ấn ×2/.test(await page.locator('#chips').innerText()), 'mục Tu luyện thiếu thẻ Lôi ấn');
  });

  await step('Tri âm: vắng mặt hai giờ, bảng xuất quan ghi tri kỷ canh lò', async () => {
    await page.evaluate(() => { const S = TD.S; S.th.npcs.forEach((x, i) => { if (i < 2) x.rel = 80; }); const o = TD.dump; TD.dump = () => { const d = o(); d.last = d.savedAt = Date.now() - 7200 * 1000; return d; }; });   // lúc trang đóng game tự lưu lại, nên phải vặn giờ ngay trong hàm lưu
    await reload(); await page.waitForTimeout(300);
    must(await sheetOpen(), 'không có bảng xuất quan'); const t = await sheetTxt(); must(/Bế quan/.test(t) && /Đạo quả Tri âm: 3 tri kỷ thay phiên canh lò, tu luyện lúc vắng mặt \+30%/.test(t), 'bảng xuất quan thiếu dòng Tri âm: ' + t.slice(0, 300)); await shot('fruit-11-xuat-quan'); await closeSheet(); await quiet();
  });

  await step('bản lưu đang dở đời mà có quả: mở game thấy tin bản 0.11 rồi một lần bảng «Đạo quả đã đổi khác»', async () => {
    await page.evaluate(() => { const S = TD.S; TD.choosePath('kiem'); delete S.flags.v14; delete S.st.f.fw; S.stat.play = 999; }); await reload(); await page.waitForTimeout(400);   // chọn sẵn đạo lộ, kẻo mỗi lần mở game lại có bảng chọn đạo lộ chen vào
    must(await sheetOpen(), 'không có bảng tin bản mới'); let t = await sheetTxt(); must(/Có gì mới/.test(t) && /Bản 0\.11: đạo quả/.test(t) && /chín thêm một bậc/.test(t), 'tin bản 0.11 sai: ' + t.slice(0, 160)); must(!(await page.locator('#sheet [data-act="endView"]').count()), 'chưa tới kết cục mà đã có nút xem lại kết cục');
    await page.waitForTimeout(380); await page.locator('#sheet [data-act="close"]').first().tap(); await page.waitForTimeout(500); must(await sheetOpen(), 'sau tin bản mới không có bảng đạo quả'); t = await sheetTxt();
    must(/Đạo quả đã đổi khác/.test(t) && /Từ bản 0\.11/.test(t) && await page.locator('#sheet-box .fr').count() === 6 && /Đang giữ 2 lôi ấn/.test(t), 'bảng «đã đổi khác» sai: ' + t.slice(0, 200)); await shot('fruit-11b-da-doi-khac');
    await closeSheet(); await quiet(); await reload(); await page.waitForTimeout(400); must(!(await sheetOpen()), 'bảng «đã đổi khác» hiện lần hai'); await quiet();
  });

  await step('bảng kết cục: quả cũ chín thêm một bậc, ghi đủ những gì theo sang đời sau', async () => {
    await page.tap('#tab-tu'); await page.waitForTimeout(250);
    await page.evaluate(() => { const S = TD.S; S.stage = TD.LAST + 1; S.tu = 0; S.kiep = null; S.evPending = false; S.evT = 1e9; S.autoHunt = false; S.autoMinor = false; for (let i = 1; i <= 9; i++) S.st.seen[i] = 1; S.st.end = null; S.st.cd = 0; });
    await page.waitForTimeout(2400); must(await sheetOpen(), 'hồi mười không tự mở'); const opts = await page.evaluate(() => [...document.querySelectorAll('#sheet .opt')].map(x => x.textContent.slice(0, 14) + (x.disabled ? ' (khóa)' : '')));
    const i = opts.findIndex(x => /^Thổi tắt đèn/.test(x)); must(i >= 0 && !/khóa/.test(opts[i]), 'không chọn được Thổi tắt đèn: ' + opts.join(' | ')); await page.waitForTimeout(380); await page.locator('#sheet .opt').nth(i).tap(); await page.waitForTimeout(600);
    const t = await sheetTxt(); must(/Dập đèn/.test(t) && /Đạo quả chín thêm: bậc 1 lên bậc 2/.test(t), 'bảng kết cục không báo quả chín thêm: ' + t.slice(-700, -350));
    const c = await page.evaluate(() => { const x = document.querySelector('#sheet-box .fr'); return {id: x.className.split(' ')[1], lv: x.querySelectorAll('.fr-lv i.on').length, t: x.textContent}; }); must(c.id === 'tat' && c.lv === 2 && /\+6% tới hết đời ấy/.test(c.t) && /một nửa số đạo lôi/.test(c.t), 'thẻ Vô lộ trên bảng kết cục sai: ' + JSON.stringify(c).slice(0, 300));
    must(/Cùng theo ngươi sang đời thứ tư/i.test(t) && /Di sản 3 đời: tu luyện \+150%/.test(t) && /Các đạo quả đã có: Tĩnh tâm bậc 2, Nhân duyên, Tiên hỏa, Tri âm, Vạn đăng/.test(t) && /Kết cục đã thấy 6\/6/.test(t), 'bảng kết cục thiếu phần mang sang đời sau: ' + t.slice(-520));
    await page.evaluate(() => { const b = document.querySelector('#sheet-box'), f = b.querySelector('.fr'); b.scrollTop = f.offsetTop - 70; }); await page.waitForTimeout(900); await shot('fruit-12-ket-cuc'); const w = await wide(); must(w[0] <= 0 && w[1] <= 0, 'bảng kết cục tràn ngang: ' + w);
  });

  await step('người đang đứng ở cuối một đời: tin bản mới có nút mở lại bảng kết cục', async () => {
    await closeSheet(); await page.evaluate(() => { delete TD.S.flags.v14; }); await reload(); await page.waitForTimeout(400); must(await sheetOpen() && /Có gì mới/.test(await sheetTxt()), 'không có bảng tin bản mới ở cuối đời');
    const b = page.locator('#sheet [data-act="endView"]'); must(await b.count() === 1 && /Xem lại kết cục và đạo quả/.test(await b.innerText()), 'tin bản mới thiếu nút xem lại kết cục'); await page.waitForTimeout(380); await b.tap(); await page.waitForTimeout(500);
    const t = await sheetTxt(); must(/Dập đèn/.test(t) && /một nửa số đạo lôi/.test(t) && await page.locator('#sheet-box .fr.tat').count() === 1, 'nút xem lại không mở đúng bảng kết cục: ' + t.slice(0, 100));
  });

  await step('bảng luân hồi: sáu thẻ đạo quả mang theo, quả vừa chín thêm có ghi rõ', async () => {
    await page.evaluate(() => { const b = document.querySelector('#sheet-box'); b.scrollTop = b.scrollHeight; }); await page.waitForTimeout(380); await page.locator('#sheet [data-act="reAsk"]').tap(); await page.waitForTimeout(500);
    const t = await sheetTxt(); must(/đời thứ tư/i.test(t) && /Đạo quả mang theo/i.test(t) && /Bỏ lại/i.test(t), 'bảng luân hồi thiếu nội dung');
    const cards = await page.evaluate(() => [...document.querySelectorAll('#sheet-box .fr')].map(x => ({id: x.className.split(' ')[1], kick: x.querySelector('.kick').textContent, lv: x.querySelectorAll('.fr-lv i.on').length, lore: !!x.querySelector('.fr-lore')})));
    must(cards.length === 6 && cards.every(c => !c.lore), 'bảng luân hồi phải có sáu thẻ gọn: ' + JSON.stringify(cards)); const tat = cards.find(c => c.id === 'tat'), den = cards.find(c => c.id === 'den');
    must(/Chín thêm ở đời này/i.test(tat.kick) && tat.lv === 2 && /Đã có từ trước/i.test(den.kick) && den.lv === 2, 'nhãn trên thẻ sai: ' + JSON.stringify([tat, den]));
    await page.evaluate(() => { const b = document.querySelector('#sheet-box'), f = b.querySelector('.fr'); b.scrollTop = f.offsetTop - 60; }); await page.waitForTimeout(250); await shot('fruit-13-luan-hoi'); const w = await wide(); must(w[0] <= 0 && w[1] <= 0, 'bảng luân hồi tràn ngang: ' + w);
  });

  await step('luân hồi thật: đời tư mở đầu bằng hành trang của người làng và màn thức tỉnh, Vô lộ đã lên bậc 2', async () => {
    await page.evaluate(() => { const b = document.querySelector('#sheet-box'); b.scrollTop = b.scrollHeight; }); await page.waitForTimeout(300);
    await page.locator('#sheet [data-act="reDo"]').tap(); await page.waitForTimeout(300); await page.locator('#sheet [data-act="reDo"]').tap(); await page.waitForTimeout(700); must(await page.locator('#creator.on').count(), 'không về màn tạo nhân vật');
    const meta = await page.locator('#cr-meta').innerText(); must(/Đời thứ tư/.test(meta) && /Tĩnh tâm bậc 2/.test(meta) && /Vô lộ bậc 2/.test(meta) && /Vạn đăng/.test(meta), 'màn tạo nhân vật thiếu đạo quả: ' + meta); await shot('fruit-14-tao-nhan-vat');
    await page.tap('#btn-roll'); await page.waitForTimeout(150); await page.tap('#btn-go'); await skipCm(); await page.waitForTimeout(1000);
    must(await sheetOpen(), 'đời tư không có màn thức tỉnh'); const t = await sheetTxt(); must(/ĐỜI THỨ TƯ/i.test(t) && /Đạo quả thức tỉnh/.test(t) && /\+6% tới hết đời ấy/.test(t), 'màn thức tỉnh đời tư sai: ' + t.slice(0, 120));
    const s = await page.evaluate(() => { const S = TD.S; return {stones: S.stones, tk: S.pills.tk, log: S.log.map(l => l.x).join(' # '), lv: TD.fruitInfo().map(f => f.id + f.lv).join(), n: TD.tapState().n}; });
    must(s.stones === 220 && s.tk === 2 && /cả làng ra tiễn/.test(s.log) && /Đạo quả tiền kiếp thức tỉnh: Tĩnh tâm bậc 2, Nhân duyên, Tiên hỏa, Tri âm, Vô lộ bậc 2, Vạn đăng/.test(s.log), 'đầu đời tư sai: ' + JSON.stringify(s).slice(0, 400));
    must(s.lv === 'den2,ve1,doat1,dong1,tat2,van1' && s.n === 4, 'bậc quả ở đời tư sai: ' + s.lv); await page.waitForTimeout(1200); await shot('fruit-15-doi-tu'); await closeSheet();
    must(/Lôi ấn ×1: tu luyện \+6%/.test(await page.locator('#chips').innerText()), 'đời tư: thiếu thẻ Lôi ấn bậc 2');
  });

  await browser.close();
  if (errs.length) { console.log('LỖI TRÊN TRANG:'); [...new Set(errs)].slice(0, 12).forEach(e => console.log('  ' + e)); }
  console.log(bad || errs.length ? `HỎNG: ${bad}/${n} bước sai, ${errs.length} lỗi trên trang.` : `Ổn: ${n} bước về đạo quả đều qua, không lỗi trên trang.`);
  process.exit(bad || errs.length ? 1 : 0);
})();
