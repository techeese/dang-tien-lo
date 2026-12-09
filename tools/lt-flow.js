// Chạy thử Linh thú (bản 0.9) trong Chromium khung điện thoại: chọn trứng, ấp, đặt tên, cho ăn, cộng minh, hóa hình, trợ chiến, hộ chủ lúc độ kiếp, luân hồi rồi gặp lại.
// Dùng: node tools/lt-flow.js <index.html> <thư mục ảnh> [2d|3d|low]
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const path = require('path');
const mode = /^(2d|3d|low)$/.test(process.argv[4] || '') ? process.argv[4] : '2d';
const file = 'file://' + path.resolve(process.argv[2]) + '?gfx=' + mode, out = path.resolve(process.argv[3] || '.');

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 740 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); const errs = []; let bad = 0;
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource|Context Lost|Context Restored/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  const step = async (name, fn) => { try { await tidy(); await fn(); console.log('ok  ', name); } catch (e) { bad++; console.log('FAIL', name, '::', e.message.split('\n')[0]); await page.screenshot({ path: path.join(out, 'lt-FAIL-' + bad + '.png') }).catch(() => {}); } };
  const shot = n => page.screenshot({ path: path.join(out, n + '.png') });
  const tidy = async () => { if (!(await page.locator('#sheet.on').count())) return; for (let i = 0; i < 40 && await page.evaluate(() => DTL_DEBUG.Scene.busy); i++) await page.waitForTimeout(500); await page.waitForTimeout(450); for (let i = 0; i < 5 && await page.locator('#sheet.on').count(); i++) { const c = page.locator('#sheet [data-act="close"]'); if (await c.count()) await c.first().tap(); else await page.evaluate(() => { const b = document.querySelector('#sheet .seal:not([disabled])'); if (b) b.click(); }); await page.waitForTimeout(400); } };
  const must = (c, msg) => { if (!c) throw new Error(msg); };
  const txt = sel => page.locator(sel).first().innerText();
  const sheetOn = () => page.locator('#sheet.on').count();
  const head = async () => (await sheetOn()) ? await txt('#sheet h2') : '';
  const tap = async sel => { await page.waitForTimeout(390); await page.locator(sel).first().tap(); await page.waitForTimeout(300); };
  const closeAll = async () => { for (let i = 0; i < 6 && await sheetOn(); i++) { await page.waitForTimeout(390); const c = page.locator('#sheet [data-act="close"]'); if (await c.count()) await c.first().tap(); else break; await page.waitForTimeout(250); } };
  const quiet = () => page.evaluate(() => { const S = TD.S; S.evPending = false; S.evT = 1e9; S.st.cd = 1e12; S.autoHunt = false; });
  // chạm đúng lúc vòng nhịp chạm vòng vàng, từ bên trong trang theo từng khung hình; skip: số vòng cố ý bỏ lỡ ở đầu
  const ride = (maxMs, skip) => page.evaluate(([maxMs, skip]) => new Promise(res => {
    const cv = document.querySelector('#cv'), t0 = performance.now(); let n = 0, last = -1e9, seen = 0, lastLeft = -1;
    const f = () => {
      const now = performance.now(); if (now - t0 > maxMs) return res(n);
      const p = DTL_DEBUG.Scene.debug.pulse;
      if (p) { if (p.left !== lastLeft) { lastLeft = p.left; seen++; }
        if (seen > (skip || 0) && p.eta != null && p.eta < 0.035 && p.eta > -0.1 && now - last > 160) { const b = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, clientX: b.left + b.width * 0.3, clientY: b.top + b.height * 0.6, pointerType: 'touch', isPrimary: true})); n++; last = now; } }
      else if (n || seen) return res(n);
      requestAnimationFrame(f);
    }; requestAnimationFrame(f);
  }), [maxMs, skip || 0]);
  const petOnScene = () => page.evaluate(() => DTL_DEBUG.Scene._pk || '');
  const cardDrawn = () => page.evaluate(() => { const cv = document.querySelector('#lt-box canvas[data-pet]'); if (!cv || !cv.width) return 0; const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 40) n++; return n; });

  const skipCm = async pg => { for (let i = 0; i < 12 && !(await pg.locator('#comic.on').count()); i++) await pg.waitForTimeout(50); if (await pg.locator('#comic.on').count()) { await pg.locator('#cm-skip').tap(); await pg.waitForTimeout(350); } };   // bản 0.10: truyện mở đầu hiện trước và sau màn tạo nhân vật; bài thử này bỏ qua nó (tools/intro-flow.js thử riêng)
  await page.goto(file); await page.waitForTimeout(500);
  await step('tạo nhân vật, tới Luyện Khí tầng 5: bảng mở Linh thú', async () => {
    await skipCm(page); await page.fill('#in-name', 'Lâm Thanh'); await page.tap('#btn-roll'); await page.waitForTimeout(100); await page.tap('#btn-go'); await skipCm(page); await page.waitForTimeout(900);
    await page.tap('[data-act="coachSkip"]'); await page.waitForTimeout(300); await quiet();
    must(await page.evaluate(() => typeof Beast === 'object' && typeof Beast.actor === 'function'), 'beast.js chưa nạp');
    await page.evaluate(() => { const S = TD.S; TD.QUESTS.forEach(q => { S.qd[q.id] = 1; }); delete S.qd.lt; S.stage = 3; S.caveOpen = true; S.tu = TD.stageInfo(3).need; S.stones = 5e7; S.insight = 60; S.pity = 9; S.hpf = 1; S.pills.hx = 6; S.mats.herb = 200; S.mats.core = 80; S.mats.ore = 60; for (const n of ['v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10', 'v11', 'v12', 'v13']) S.flags[n] = 1; });
    must(!(await page.evaluate(() => TD.ltInfo().open)), 'chưa tới Luyện Khí tầng 5 mà Linh thú đã mở');
    await page.tap('#tab-tu'); await page.waitForTimeout(400); await page.tap('#b-break'); await ride(7000); await page.waitForTimeout(1200);
    must(await page.evaluate(() => TD.S.stage) === 4, 'chưa lên được Luyện Khí tầng 5');
    const h = await head(); must(/Linh thú/.test(h), 'không thấy bảng mở Linh thú: ' + h); await shot('lt-1-unlock');
    await page.evaluate(() => { const S = TD.S; S.stage = 10; S.path = 'kiem'; S.tu = 0; DTL_DEBUG.Scene.setRealm(1); });   // phần còn lại của bài thử chạy ở Trúc Cơ trung kỳ như bản 0.9
    await tap('#sheet [data-act="goTab"]'); must(await page.locator('#tab-cave[aria-selected="true"]').count(), 'không chuyển sang Động phủ');
    must(/ba quả trứng/i.test(await txt('#lt-box')), 'thẻ Linh thú chưa mời chọn trứng');
  });
  await step('mục tiêu nhập môn chỉ tới thẻ Linh thú', async () => {
    const q = await page.evaluate(() => { const q = TD.questInfo(); return q && [q.id, q.tab, q.done]; }); must(q && q[0] === 'lt' && q[1] === 'cave' && !q[2], 'mục tiêu hiện tại không phải Linh thú: ' + JSON.stringify(q));
  });
  await step('xem ba quả trứng, xem một loài, chọn Hồ', async () => {
    await tap('#lt-box [data-act="ltPickOpen"]'); must(/Ba quả trứng/.test(await head()), 'bảng chọn trứng không mở'); must(await page.locator('#sheet canvas[data-pet]').count() === 3, 'thiếu hình ba quả trứng'); await page.waitForTimeout(300); await shot('lt-2-eggs');
    await tap('#sheet [data-act="ltPickSee"][data-id="quy"]'); must(/Trứng xám/.test(await head()), 'bảng loài Quy không mở'); must(await page.locator('#sheet canvas[data-pet]').count() === 4, 'thiếu hình bốn hình thái'); await page.waitForTimeout(300); await shot('lt-3-kind-quy');
    await tap('#sheet [data-act="ltPickOpen"]'); await tap('#sheet [data-act="ltPickSee"][data-id="ho"]'); must(/Cửu Vĩ Thiên Hồ/.test(await txt('#sheet-box')), 'không ghi hình thái cuối của Hồ'); await page.waitForTimeout(300); await shot('lt-3b-kind-ho');
    await tap('#sheet [data-act="ltPick"]'); must(!(await sheetOn()), 'bảng không đóng sau khi chọn');
    must(await page.evaluate(() => TD.ltInfo().state) === 'egg', 'chưa có trứng'); must(/"egg":true/.test(await petOnScene()), 'trứng chưa lên cảnh: ' + await petOnScene());
    must(/Trứng đỏ vân lửa/.test(await txt('#lt-box')) && await page.locator('#lt-box [data-act="ltHatch"][disabled]').count(), 'thẻ trứng sai'); await page.waitForTimeout(250);
    must(await cardDrawn() > 200, 'hình quả trứng ở thẻ còn trống'); await shot('lt-4-egg-cold');
  });
  await step('thổ nạp hoàn mỹ sưởi ấm trứng; đủ ấm thì ấp theo nhịp', async () => {
    const w0 = await page.evaluate(() => TD.S.lt.egg.w); await page.evaluate(() => { TD.tap(true, 0); TD.tap(true, 1); }); must(Math.abs(await page.evaluate(() => TD.S.lt.egg.w) - w0 - 4) < 0.6, 'thổ nạp hoàn mỹ không sưởi trứng');
    await page.evaluate(() => { TD.tick(260, false); }); await page.waitForTimeout(600);
    must(await page.evaluate(() => TD.ltInfo().egg.ready), 'trứng chưa đủ ấm sau bốn phút'); must(await page.locator('#lt-box [data-act="ltHatch"]:not([disabled])').count(), 'nút Truyền linh khí chưa bật'); await shot('lt-5-egg-ready');
    await tap('#lt-box [data-act="ltHatch"]'); must(/Nhịp nhanh/.test(await head()), 'bảng ấp trứng không mở: ' + await head());
    must(await page.evaluate(() => DTL_DEBUG.Scene.debug.pulse && DTL_DEBUG.Scene.debug.pulse.mode) === 'ap', 'cảnh không vào nhịp ấp trứng');
    const n = await ride(12000, 1); await page.waitForTimeout(900); must(n === 5, 'chạm ' + n + ' lần, chờ 5 (cố ý bỏ vòng đầu)');
    const b = await page.evaluate(() => TD.S.lt.b); must(b && b.k === 'ho' && b.st === 0 && b.q >= 1, 'chưa nở, hoặc tư chất thấp bất thường: ' + JSON.stringify(b));
    must(/Xích Hồ/.test(await head()) && await page.locator('#lt-name').count(), 'bảng đặt tên không mở'); await page.waitForTimeout(400); await shot('lt-7-hatched');
    await page.fill('#lt-name', 'Lửa <i>N</i>'); /* ô tên chỉ nhận 12 ký tự */ await tap('#sheet [data-act="ltNameGo"]'); must(!(await sheetOn()), 'bảng đặt tên không đóng');
    const nm = await page.evaluate(() => TD.S.lt.b.name); must(nm === 'Lửa iN/i', 'tên chưa được lọc: ' + nm);
    must(!(await page.locator('#lt-box').innerHTML()).includes('<i>'), 'tên lọt thẻ HTML vào thẻ Linh thú'); must(/"k":"ho","st":0/.test(await petOnScene()), 'thú chưa lên cảnh');
    must(await page.evaluate(() => TD.questInfo() && TD.questInfo().id === 'lt' && TD.questInfo().done), 'mục tiêu Linh thú chưa hoàn thành');
    await page.evaluate(() => { TD.ltName('Lửa Nhỏ'); TD.S.qd.lt = 1; }); await page.waitForTimeout(500); must(await cardDrawn() > 300, 'hình con thú ở thẻ còn trống'); await shot('lt-8-card');
  });
  await step('cho ăn: món ưa, no bụng, lên cấp', async () => {
    await tap('#lt-box [data-act="ltFeedOpen"]'); must(/nhìn tay ngươi/.test(await head()), 'bảng cho ăn không mở: ' + await head()); must(/món ưa/.test(await txt('#sheet-box')), 'không đánh dấu món ưa'); await shot('lt-9-feed');
    const l0 = await page.evaluate(() => TD.S.lt.b.lv); await tap('#sheet [data-act="ltFeed"][data-id="core"][data-n="1"]');
    must(await page.evaluate(() => TD.S.mats.core) === 79, 'không trừ yêu đan'); must(/kinh nghiệm/.test(await txt('#toast')), 'không báo kết quả cho ăn');
    await tap('#sheet [data-act="ltFeed"][data-id="core"]:not([data-n="1"])'); for (let k = 0; k < 3 && await page.locator('#sheet [data-act="ltFeed"][data-id="herb"][data-n="1"]:not([disabled])').count(); k++) await tap('#sheet [data-act="ltFeed"][data-id="herb"][data-n="1"]');
    const b = await page.evaluate(() => TD.S.lt.b); must(b.lv > l0 && b.full > 96, 'ăn hết mức mà chưa no hoặc chưa lên cấp: ' + JSON.stringify(b));
    must(/no rồi/i.test(await head()), 'bảng không báo no: ' + await head()); must(await page.locator('#sheet [data-act="ltFeed"]:not([disabled])').count() === 0, 'no rồi mà nút cho ăn còn bấm được'); await shot('lt-10-full');
    await closeAll(); must(/ngủ gà/.test(await txt('#lt-box')), 'thẻ không ghi nó đang ngủ');
  });
  await step('cộng minh: tám vòng theo nhịp của Hồ, tốn lượt', async () => {
    await page.evaluate(() => { TD.S.lt.b.full = 0; }); await page.waitForTimeout(400);
    await tap('#lt-box [data-act="ltRes"]'); must(await page.evaluate(() => DTL_DEBUG.Scene.debug.pulse && DTL_DEBUG.Scene.debug.pulse.mode) === 'thu', 'cảnh không vào nhịp cộng minh'); must(await page.evaluate(() => TD.S.lt.ch) === 2, 'không trừ lượt');
    const n = await ride(14000); await page.waitForTimeout(900); must(n === 8, 'chạm ' + n + ' lần, chờ 8');   /* không chụp ảnh giữa buổi: chụp làm khựng trang, ở cảnh 3D dễ lỡ mất vòng đầu */
    must(/8\/8 nhịp/.test(await txt('#sheet-box')), 'bảng kết quả không ghi 8/8: ' + (await txt('#sheet-box')).slice(0, 120)); await shot('lt-12-res-done');
    await closeAll(); must(/cộng minh 2\/3/.test(await txt('#lt-box')), 'thẻ không ghi còn 2/3 lượt');
  });
  await step('độ thân 30: theo chủ ra trận, chiến báo có tên nó', async () => {
    await page.evaluate(() => { TD.S.lt.b.bond = 29.99; TD.tick(3, false); }); await page.waitForTimeout(500);
    must(await page.evaluate(() => TD.ltInfo().b.aid.length > 5), 'độ thân 30 mà chưa trợ chiến'); await page.tap('#tab-hunt'); await page.waitForTimeout(300);
    await page.evaluate(() => { TD.S.zone = 0; TD.S.hpf = 1; }); await page.tap('#b-hunt'); await page.waitForTimeout(350);
    must(/Lửa Nhỏ cắn trước một đòn/.test(await txt('#fbox')), 'chiến báo không nhắc tới linh thú: ' + await txt('#fbox')); await shot('lt-13-hunt');
  });
  await step('hóa hình: xem trước, thiếu điều kiện thì khóa, đủ thì tám vòng nhịp', async () => {
    await page.tap('#tab-cave'); await page.waitForTimeout(300); await tap('#lt-box [data-act="ltEvoOpen"]'); must(/thành Tam Vĩ Linh Hồ/.test(await head()), 'bảng hóa hình không mở: ' + await head());
    must(await page.locator('#sheet [data-act="ltEvo"][disabled]').count(), 'chưa đủ điều kiện mà nút hóa hình bật'); must(await page.locator('#sheet canvas[data-pet]').count() === 2, 'thiếu hình trước và sau'); await page.waitForTimeout(300); await shot('lt-14-evo-locked'); await closeAll();
    await page.evaluate(() => { const S = TD.S; S.lt.b.lv = 10; S.stage = 13; S.stones = 1e12; S.mats.core = 30; DTL_DEBUG.Scene.setRealm(2); }); await page.waitForTimeout(500);
    must(await page.locator('#lt-box [data-act="ltEvoOpen"].hot').count(), 'đủ điều kiện mà nút Hóa hình không sáng'); await tap('#lt-box [data-act="ltEvoOpen"]'); await page.waitForTimeout(300); await shot('lt-15-evo-ready');
    await tap('#sheet [data-act="ltEvo"]'); must(await page.evaluate(() => DTL_DEBUG.Scene.debug.pulse && DTL_DEBUG.Scene.debug.pulse.mode) === 'hoa', 'cảnh không vào nhịp hóa hình');
    const n = await ride(14000); await page.waitForTimeout(1000); must(n === 8, 'chạm ' + n + ' lần, chờ 8');
    const b = await page.evaluate(() => TD.S.lt.b); must(b.st === 1 && b.q >= 2, 'chưa hóa hình hoặc tư chất không lên: ' + JSON.stringify(b)); must(/Tam Vĩ Linh Hồ/.test(await head()), 'bảng kết quả hóa hình sai: ' + await head());
    must(/"st":1/.test(await petOnScene()), 'cảnh chưa đổi sang hình thái mới'); await page.waitForTimeout(500); await shot('lt-16-evolved'); await closeAll();
    must(await page.evaluate(() => TD.S.mats.core) === 24, 'không trừ yêu đan lúc hóa hình');
  });
  await step('xem kỹ: các mốc độ thân, đổi tên, chữa thương', async () => {
    await page.evaluate(() => { TD.S.lt.b.hurt = 200; }); await page.waitForTimeout(500); must(/dưỡng thương/.test(await txt('#lt-box')), 'thẻ không báo bị thương'); must(/"hurt":true/.test(await petOnScene()), 'cảnh chưa vẽ thú bị thương');
    await tap('#lt-box [data-act="ltOpen"]'); must(/Lửa Nhỏ/.test(await head()), 'bảng xem kỹ không mở'); const t = await txt('#sheet-box'); must(/Ra trận/.test(t) && /Độ kiếp/.test(t) && /Tha quà/.test(t) && /Món ưa: yêu đan/.test(t), 'bảng xem kỹ thiếu mục'); await page.waitForTimeout(300); await shot('lt-17-detail');
    await tap('#sheet [data-act="ltHeal"]'); must(await page.evaluate(() => TD.S.lt.b.hurt) === 0 && await page.evaluate(() => TD.S.pills.hx) === 5, 'chữa thương sai'); must(!(await page.locator('#sheet [data-act="ltHeal"]').count()), 'lành rồi mà còn nút chữa');
    await page.fill('#lt-name', 'A Hỏa'); await tap('#sheet [data-act="ltNameGo"]'); must(await page.evaluate(() => TD.S.lt.b.name) === 'A Hỏa', 'đổi tên không được'); must(/A Hỏa/.test(await txt('#lt-box')), 'thẻ chưa đổi tên');
  });
  await step('độ kiếp: bảng báo trước, hụt nhịp thì nó đỡ thay rồi bị thương', async () => {
    await page.evaluate(() => { const S = TD.S; S.lt.b.bond = 70; S.lt.b.hurt = 0; S.stage = 16; S.tu = TD.stageInfo(16).need; S.hpf = 1; S.pity = 9; S.attr.cot = 12; }); await page.tap('#tab-tu'); await page.waitForTimeout(500);
    await page.tap('#b-break'); await page.waitForTimeout(400); must(/A Hỏa đang nằm sát chân ngươi/.test(await txt('#sheet-box')), 'bảng thiên kiếp không báo linh thú hộ chủ'); await shot('lt-18-kiep-note');
    await tap('#sheet [data-act="kiep"]'); await page.waitForTimeout(3200);   // để hụt đạo lôi đầu
    const st = await txt('#k-st'); must(/A Hỏa lao ra đỡ thay/.test(st), 'không báo thú đỡ lôi: ' + st); must(await page.evaluate(() => TD.S.lt.b.hurt) > 400, 'đỡ lôi xong mà không bị thương'); await shot('lt-19-kiep-guard');
    for (let i = 0; i < 12 && await page.evaluate(() => !!TD.S.kiep); i++) { await ride(4000); await page.waitForTimeout(700); }
    await page.waitForTimeout(800); must(await page.evaluate(() => !TD.S.kiep), 'thiên kiếp chưa xong'); await closeAll();
    must(await page.evaluate(() => TD.chronicle().plain.includes('lao ra đỡ thay một đạo lôi')), 'truyện ký không chép lần đỡ lôi');
  });
  await step('quà tha về và mốc độ thân có báo lên giao diện', async () => {
    await quiet(); await page.evaluate(() => { const S = TD.S; S.lt.b.hurt = 0; S.lt.gT = 0.5; }); const c0 = await page.evaluate(() => TD.S.mats.core + TD.S.stones); await page.evaluate(() => { TD.tick(1, false); });
    must(await page.evaluate(() => TD.S.mats.core + TD.S.stones) > c0, 'không tha quà về'); must(await page.evaluate(() => TD.S.log.some(l => /tha về/.test(l.x))), 'nhật ký không ghi quà');
  });
  await step('luân hồi: bảng ghi rõ thú sẽ tìm lại; đời sau nó chờ ở cửa động', async () => {
    await page.evaluate(() => { const S = TD.S; S.lt.b.lv = 40; S.lt.b.bond = 100; S.lt.b.st = 2; S.stage = 38; S.st.end = 'den'; S.meta.ends.den = 1; }); await page.tap('#tab-tu'); await page.waitForTimeout(400);
    await page.evaluate(() => { document.querySelector('[data-act="ckOpen"]').click(); }); await page.waitForTimeout(500);
    const re = page.locator('#sheet [data-act="reAsk"]'); must(await re.count(), 'không thấy nút luân hồi trong Truyện ký'); await page.waitForTimeout(390); await re.first().tap(); await page.waitForTimeout(400);
    must(/A Hỏa sẽ tìm lại ngươi/.test(await txt('#sheet-box')), 'bảng luân hồi không nhắc tới linh thú'); await shot('lt-20-reincarnate');
    await tap('#sheet [data-act="reDo"]'); await tap('#sheet [data-act="reDo"]'); await page.waitForTimeout(600);
    must(await page.locator('#creator.on').count(), 'không về màn tạo nhân vật'); must(await petOnScene() === 'null' || await petOnScene() === '', 'màn tạo nhân vật mà cảnh còn thú: ' + await petOnScene());
    await page.fill('#in-name', 'Lâm Thanh'); await page.tap('#btn-roll'); await page.waitForTimeout(100); await page.tap('#btn-go'); await skipCm(page); await page.waitForTimeout(900); await quiet(); await closeAll();
    must(await page.evaluate(() => TD.ltInfo().state) === 'none', 'chưa có động phủ mà cố nhân đã tới');
    await page.evaluate(() => { TD.S.stage = 3; TD.S.flags.v12 = 1; TD.S.flags.v13 = 1; }); await page.waitForTimeout(2600);
    must(/A Hỏa/.test(await head()) && /Cố nhân/i.test(await txt('#sheet .kick')), 'bảng cố nhân không tự mở: ' + await head()); await page.waitForTimeout(300); await shot('lt-21-reunion');
    await tap('#sheet [data-act="close"]'); await page.evaluate(() => { document.querySelector('#tab-cave').click(); }); await page.waitForTimeout(500); must(/có kẻ đang chờ/.test(await txt('#lt-box')), 'để sau thì thẻ phải còn mời ra xem');
    await page.waitForTimeout(2200); must(!(await sheetOn()), 'bảng cố nhân tự mở lại lần hai');
    await tap('#lt-box [data-act="ltOldOpen"]'); await tap('#sheet [data-act="ltReYes"]'); const b = await page.evaluate(() => TD.S.lt.b);
    must(b && b.name === 'A Hỏa' && b.st === 0 && b.lv === 10 && Math.floor(b.bond) === 60 && b.re === 1, 'nhận lại sai: ' + JSON.stringify(b)); await page.waitForTimeout(500); await shot('lt-22-back');
    await page.evaluate(() => { TD.tick(2, false); }); must(await page.evaluate(() => TD.achInfo().list.find(a => a.id === 'lt5').done), 'thiếu thành tựu ẩn «Cố nhân bốn chân»');
  });
  await step('bản lưu: tải lại trang vẫn còn thú, đang cộng minh dở thì trả lượt', async () => {
    await closeAll(); await page.evaluate(() => { TD.S.lt.ch = 3; }); await page.evaluate(() => { document.querySelector('#tab-cave').click(); }); await page.waitForTimeout(400);
    await tap('#lt-box [data-act="ltRes"]'); must(await page.evaluate(() => TD.S.lt.cur) === 'res', 'chưa vào buổi cộng minh');
    await page.evaluate(() => { localStorage.setItem('dang-tien-lo.save.v1', JSON.stringify(TD.dump())); }); await page.reload(); await page.waitForTimeout(1200); await closeAll();
    const L = await page.evaluate(() => TD.S.lt); must(L.b && L.b.name === 'A Hỏa' && L.cur === null && L.ch === 3, 'nạp lại sai: ' + JSON.stringify(L)); must(/"k":"ho"/.test(await petOnScene()), 'tải lại xong cảnh không có thú');
  });
  await step('âm thanh: hai tiếng mới phát được', async () => {
    await page.tap('#tab-tu'); await page.waitForTimeout(300);
    const r = await page.evaluate(() => { Sfx.resume(); return [Sfx.names.includes('pet'), Sfx.names.includes('hatch'), Sfx.ready ? Sfx.check().join() : 'chưa sẵn']; }); must(r[0] && r[1] && r[2] === '', 'tiếng linh thú lỗi: ' + JSON.stringify(r));
  });

  console.log(errs.length ? 'LỖI TRANG:\n' + errs.slice(0, 12).join('\n') : 'không lỗi console');
  console.log(bad || errs.length ? `HỎNG ${bad} bước.` : 'Ổn: luồng Linh thú chạy trọn.');
  await browser.close(); process.exit(bad || errs.length ? 1 : 0);
})();
