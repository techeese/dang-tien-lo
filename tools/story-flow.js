// Chạy thử luồng tự nhiên của bản 0.6, không tắt hồi truyện: người mới vào game, hồi một tự mở ở tầng 3; lên Trúc Cơ thì hồi hai chờ các bảng khác đóng hết rồi mới mở.
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const path = require('path');
const file = 'file://' + path.resolve(process.argv[2]), out = path.resolve(process.argv[3] || '.');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 740 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  const shot = n => page.screenshot({ path: path.join(out, n + '.png') });
  const sheet = async () => (await page.locator('#sheet.on').count()) ? ((await page.locator('#sheet .kick').count()) ? (await page.locator('#sheet .kick').innerText()) + ' | ' : '') + (await page.locator('#sheet h2').innerText()) : '';
  const tapScene = async () => { const b = await page.locator('#cv').boundingBox(); await page.touchscreen.tap(b.x + b.width * 0.3, b.y + b.height * 0.6); };
  const ride = async (maxMs, want) => { let n = 0; const t0 = Date.now(); while (Date.now() - t0 < maxMs) { const p = await page.evaluate(() => DTL_DEBUG.Scene.debug.pulse); if (p && p.eta != null && p.eta < 0.045 && p.eta > -0.1 && (want == null || n < want)) { await tapScene(); n++; await page.waitForTimeout(160); } else if (!p && n) break; else await page.waitForTimeout(12); } return n; };
const skipCm = async pg => { for (let i = 0; i < 12 && !(await pg.locator('#comic.on').count()); i++) await pg.waitForTimeout(50); if (await pg.locator('#comic.on').count()) { await pg.locator('#cm-skip').tap(); await pg.waitForTimeout(350); } };   // bản 0.10: truyện mở đầu hiện trước và sau màn tạo nhân vật; các bài thử cũ bỏ qua nó (tools/intro-flow.js thử riêng)
  await page.goto(file); await page.waitForTimeout(400);
  await skipCm(page); await page.fill('#in-name', 'Lâm Thanh'); await page.tap('#btn-roll'); await page.waitForTimeout(100); await page.tap('#btn-go'); await skipCm(page); await page.waitForTimeout(900);
  // bỏ qua hướng dẫn, rồi cho thời gian trôi tới tầng 3 mà không đụng gì tới cốt truyện
  await page.tap('[data-act="coachSkip"]'); await page.waitForTimeout(300);
  const log = [];
  for (let i = 0; i < 40; i++) {
    const s = await sheet();
    if (s) { log.push(`tầng ${await page.evaluate(() => TD.S.stage + 1)}: ${s}`); if (/hồi một/i.test(s)) break; await page.waitForTimeout(380); const c = page.locator('#sheet [data-act="close"]'); if (await c.count()) await c.first().tap(); else { const o = page.locator('#sheet .opt:not([disabled])'); await o.first().tap(); } await page.waitForTimeout(1900); continue; }   // bản 0.10: mấy tầng đầu tới dồn dập; chờ gần hai giây sau mỗi bảng để hồi truyện kịp chen vào như lúc chơi thật
    await page.evaluate(() => { TD.tick(20, false); const b = TD.breakInfo(); if (b.ready && b.type !== 'kiep') { const r = TD.tryBreak(false, 0.18); if (r && r.ok && TD.hook.up) TD.hook.up(r); } });
    await page.waitForTimeout(350);
  }
  console.log(log.join('\n')); await shot('f1-hoi1');
  const s1 = await sheet(); if (!/hồi một/i.test(s1)) throw new Error('hồi một không tự mở trong luồng tự nhiên: ' + s1);
  await page.waitForTimeout(380); await page.locator('#sheet .opt').nth(1).tap(); await page.waitForTimeout(400); await shot('f1b-hoi1-kq'); await page.locator('#sheet [data-act="close"]').tap(); await page.waitForTimeout(300);
  // lên Trúc Cơ qua giao diện: bảng chương, bảng chọn đạo, bảng mở mục, rồi mới tới hồi hai
  const clear = async () => { for (let i = 0; i < 6 && await page.locator('#sheet.on').count(); i++) { await page.waitForTimeout(380); const c = page.locator('#sheet [data-act="close"]'); if (await c.count()) await c.first().tap(); else await page.locator('#sheet .opt:not([disabled])').first().tap(); await page.waitForTimeout(300); } };
  await page.evaluate(() => { TD.S.evPending = false; TD.S.evT = 999; }); await clear();
  await page.evaluate(() => { const S = TD.S; S.stage = 8; S.tu = TD.stageInfo(8).need; S.hpf = 1; S.insight = 30; S.pity = 5; S.evPending = false; S.evT = 999; S.st.cd = 0; });   // pity = 5: lần xung quan này chắc chắn thành dù ngộ tính thấp và các nhịp chạm từ ngoài trang có hụt (trước đây bài thử này thỉnh thoảng hỏng vì đúng chỗ đó)
  await clear(); await page.tap('#tab-tu'); await page.waitForTimeout(500); await page.tap('#b-break'); await ride(6000, 3); await page.waitForTimeout(1000);
  const seq = [];
  for (let i = 0; i < 8; i++) {
    const s = await sheet(); if (!s) { await page.waitForTimeout(2400); const s2 = await sheet(); if (!s2) break; continue; }
    seq.push(s.replace(/\s+/g, ' ')); if (/hồi hai/i.test(s)) break;
    await page.waitForTimeout(380);
    const pth = page.locator('#sheet [data-act="path"][data-id="kiem"]'), c = page.locator('#sheet [data-act="close"]');
    if (await pth.count()) await pth.tap(); else if (await c.count()) await c.first().tap();
    await page.waitForTimeout(500);
  }
  console.log('Các bảng sau khi lên Trúc Cơ:\n  ' + seq.join('\n  ')); await shot('f2-hoi2');
  if (!/hồi hai/i.test(seq[seq.length - 1] || '')) throw new Error('hồi hai không mở sau các bảng khác');
  await page.waitForTimeout(380); await page.locator('#sheet .opt').first().tap(); await page.waitForTimeout(400); await shot('f2b-hoi2-kq'); await page.locator('#sheet [data-act="close"]').tap(); await page.waitForTimeout(300);
  await page.evaluate(() => { TD.S.evPending = false; TD.S.evT = 999; }); await clear(); await page.tap('#tab-tu'); await page.waitForTimeout(300); await page.evaluate(() => document.querySelector('#b-ck').scrollIntoView({block: 'center'})); await page.waitForTimeout(200); await shot('f3-tu-tab');
  console.log(errs.length ? 'LỖI:\n' + errs.join('\n') : 'Không có lỗi console.');
  await browser.close();
})().catch(e => { console.log('HỎNG:', e.message); process.exit(1); });
