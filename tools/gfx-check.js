// Chạy thử cảnh 3D (three.js) ngay trong game: ép dựng bằng ?gfx=3d, đi qua các hình tướng, hiệu ứng, vòng nhịp; chụp ảnh và bắt lỗi console.
// Dùng: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tools/gfx-check.js index.html <thư mục ảnh> [3d|low]
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const path = require('path');
(async () => {
  const file = 'file://' + path.resolve(process.argv[2]), out = process.argv[3], mode = process.argv[4] || '3d';
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 390, height: 740 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), page = await ctx.newPage();
  const errs = []; let fails = 0, n = 0;
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  page.on('console', m => { const t = m.text(); if ((m.type() === 'error' || /THREE\.|WebGL: INVALID|shader/i.test(t)) && !/fonts\.g|ERR_|Failed to load resource|GL Driver Message|GPU stall|Context (Lost|Restored)/.test(t)) errs.push('CONSOLE ' + m.type() + ' ' + t.slice(0, 400)); });
  const shot = name => page.screenshot({ path: path.join(out, 'g-' + name + '.png') });
  const step = async (name, fn) => { n++; try { await fn(); console.log('ok   ' + name); } catch (e) { fails++; console.log('FAIL ' + name + ': ' + e.message.split('\n')[0]); } if (process.env.GFX_DBG) console.log('      bảng đang mở:', await page.evaluate(() => { const s = document.querySelector('#sheet'); return s.classList.contains('on') ? (s.querySelector('h2') || {}).textContent : '-'; })); };
  const tapScene = async () => { const b = await page.locator('#cv').boundingBox(); await page.touchscreen.tap(b.x + b.width * 0.3, b.y + b.height * 0.6); };
  /* Máy thử dựng hình bằng phần mềm nên cú chạm gửi từ ngoài vào tới trễ thất thường. Vì vậy vòng nhịp được chạm ngay trong trang, đúng khung hình vòng sáng chạm vòng vàng. */
  const ride = () => page.evaluate(() => new Promise(ok => { let k = 0; const cv = document.querySelector('#cv'), loop = () => { const p = DTL_DEBUG.Scene.debug.pulse; if (!p) return ok(k); if (p.eta != null && p.eta < 0.03) { cv.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true})); k++; } requestAnimationFrame(loop); }; loop(); }));

  await page.goto(file + '?gfx=' + mode); await page.waitForTimeout(500);
const skipCm = async pg => { for (let i = 0; i < 12 && !(await pg.locator('#comic.on').count()); i++) await pg.waitForTimeout(50); if (await pg.locator('#comic.on').count()) { await pg.locator('#cm-skip').tap(); await pg.waitForTimeout(350); } };   // bản 0.10: truyện mở đầu hiện trước và sau màn tạo nhân vật; các bài thử cũ bỏ qua nó (tools/intro-flow.js thử riêng)
  await step('màn tạo nhân vật: cảnh 3D hiện trong khung tranh, không vòng nhịp; trắc linh căn thì hào quang đổi theo; vào game thì cảnh về lại chỗ cũ', async () => {
    await skipCm(page); await page.waitForTimeout(900);
    const a = await page.evaluate(() => { const art = document.querySelector('.cr-art'), cv3 = document.querySelector('#cv3'), cv = document.querySelector('#cv'), r = cv3.getBoundingClientRect(), ar = art.getBoundingClientRect();
      const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let ink = 0; for (let i = 3; i < px.length; i += 64) if (px[i] > 8) ink++;
      return [art.classList.contains('g3'), cv3.parentNode === art, cv.parentNode === art, Math.round(r.width) === Math.round(ar.width) && Math.round(r.height) === Math.round(ar.height), getComputedStyle(document.querySelector('#cv0')).display, ink]; });
    if (a.slice(0, 5).join() !== 'true,true,true,true,none') throw new Error('cảnh 3D chưa lên khung tranh: ' + a); if (a[5] > 0) throw new Error('màn tạo nhân vật còn vẽ vòng nhịp: ' + a[5]);
    await shot('00-tao-nhan-vat'); await page.fill('#in-name', 'Thử Cảnh'); await page.tap('#btn-roll'); await page.waitForTimeout(700); await shot('00-tao-nhan-vat-2');
    await page.touchscreen.tap(195, 120); await page.waitForTimeout(200); if (await page.evaluate(() => TD.S.stat.taps)) throw new Error('chạm vào khung tranh lúc tạo nhân vật mà vẫn tính điểm');
    await page.tap('#btn-go'); await skipCm(page); await page.waitForTimeout(1500);
    const b = await page.evaluate(() => { const sc = document.querySelector('#scene'), cv3 = document.querySelector('#cv3'), cv = document.querySelector('#cv'); return [cv3.parentNode === sc, cv.parentNode === sc, sc.firstElementChild === cv3, cv3.nextElementSibling === cv, document.querySelector('.cr-art').classList.contains('g3')]; });
    if (b.join() !== 'true,true,true,true,false') throw new Error('vào game mà cảnh chưa về chỗ cũ: ' + b);
  });
  await step('vào game, cảnh 3D dựng được', async () => {
    const k = await page.evaluate(() => [DTL_DEBUG.Scene.kind, DTL_DEBUG.Scene.quality, document.querySelector('#cv3').hidden, document.querySelector('#cv3').width > 100]);
    if (k[0] !== '3d' || k[2] || !k[3]) throw new Error('không phải cảnh 3D: ' + k); if (mode === 'low' && k[1] !== 'low') throw new Error('không phải bản nhẹ');
    if (await page.locator('[data-act="coachSkip"]').count()) { await page.locator('[data-act="coachSkip"]').first().tap(); await page.waitForTimeout(300); }   // bỏ phần hướng dẫn để nó khỏi phủ mờ lên cảnh
    await page.evaluate(() => { const S = TD.S; S.tut = 1; S.st.cd = 1e12; S.evT = 999; }); await shot('01-vao');
  });
  await step('xung quan: ba vòng nhịp chạy trên cảnh 3D, có kết quả', async () => {
    await page.evaluate(() => { DTL_DEBUG.Scene.pulse('break', 3, 0.9, 1, () => {}); }); await page.waitForTimeout(700); await shot('03-xung-quan'); await page.evaluate(() => DTL_DEBUG.Scene.cancelPulse());   // chụp ảnh làm khựng trang, nên chụp ở một lượt riêng
    await page.evaluate(() => { window.__res = null; DTL_DEBUG.Scene.pulse('break', 3, 0.9, 1, r => { window.__res = r; }); }); const k = await ride(); await page.waitForTimeout(300);
    const r = await page.evaluate(() => window.__res); console.log('      chạm', k, '| kết quả', JSON.stringify(r)); if (!r || r.length !== 3 || r.filter(x => x > 0).length < 2) throw new Error('vòng nhịp không chấm được: ' + JSON.stringify(r));
  });
  await step('chạm theo nhịp thổ nạp: có điểm, có chuỗi hoàn mỹ', async () => {
    const t0 = await page.evaluate(() => TD.S.stat.taps); let perfect = 0;
    for (let i = 0; i < 14 && perfect < 2; i++) { await tapScene(); await page.waitForTimeout(330); perfect = await page.evaluate(() => { TD.S.tu = 0; return TD.S.stat.perfect; }); }
    const t1 = await page.evaluate(() => TD.S.stat.taps); if (t1 <= t0) throw new Error('chạm không được tính'); await shot('02-cham');
  });
  await step('các hình tướng và đạo lộ', async () => {
    for (const [r, p] of [[1, null], [2, 'kiem'], [3, 'dan'], [4, 'the'], [5, 'tran'], [6, 'kiem'], [7, 'dan'], [8, 'the'], [9, 'kiem']]) { await page.evaluate(([r, p]) => { DTL_DEBUG.Scene.setRealm(r); DTL_DEBUG.Scene.path = p; }, [r, p]); await page.waitForTimeout(700); await shot('04-canh-gioi-' + r); }
  });
  await step('đột phá, thất bại, thiên kiếp, đỡ lôi, giao chiến', async () => {
    await page.evaluate(() => { const S = TD.S; S.tu = 0; S.autoMinor = false; const s = document.querySelector('#sheet'); if (s) s.classList.remove('on'); document.querySelectorAll('.shade,.scrim').forEach(e => e.remove()); });
    await page.evaluate(() => { DTL_DEBUG.Scene.setRealm(3); DTL_DEBUG.Scene.path = 'kiem'; DTL_DEBUG.Scene.breakFx(true); }); await page.waitForTimeout(260); await shot('05-dot-pha');
    await page.evaluate(() => DTL_DEBUG.Scene.failFx()); await page.waitForTimeout(700);
    await page.evaluate(() => DTL_DEBUG.Scene.storm(true)); await page.waitForTimeout(1300); await page.evaluate(() => DTL_DEBUG.Scene.bolt(0)); await page.waitForTimeout(90); await shot('06-loi-danh');
    await page.waitForTimeout(700); await page.evaluate(() => DTL_DEBUG.Scene.bolt(2)); await page.waitForTimeout(110); await shot('07-do-loi'); await page.evaluate(() => DTL_DEBUG.Scene.storm(false)); await page.waitForTimeout(1200);
    await page.evaluate(() => DTL_DEBUG.Scene.fight({type: 'b', boss: true, win: true, zone: 3})); await page.waitForTimeout(300); await shot('08-giao-chien'); await page.waitForTimeout(1200);
    await page.evaluate(() => DTL_DEBUG.Scene.fight({type: 'f', boss: false, win: false, zone: 1})); await page.waitForTimeout(700); await shot('09-thua'); await page.waitForTimeout(900);
  });
  await step('hình của các hệ thống về sau: tông môn, đệ tử, pháp tắc, ngọn đèn, bí cảnh, đối thủ lúc tỷ thí', async () => {
    await page.evaluate(() => { const S = TD.S; S.tm.on = true; S.tm.halls = {kinh: 3, vo: 3, dan: 2, tran: 2}; S.mh.list = [{}, {}, {}]; S.pt.lv = {a: 1, b: 2, c: 1}; S.st.seen = {1: 0}; DTL_DEBUG.Scene.setRealm(5); DTL_DEBUG.Scene.path = 'tran'; });
    await page.waitForTimeout(900); const sh = await page.evaluate(() => { const s = document.querySelector('#sheet'); if (s) s.classList.remove('on'); return 1; }); await shot('12-tong-mon-de-tu');
    await page.evaluate(() => { TD.S.bc.run = {}; }); await page.waitForTimeout(1600); await shot('13-bi-canh'); await page.evaluate(() => { TD.S.bc.run = null; }); await page.waitForTimeout(900);
    await page.evaluate(() => { DTL_DEBUG.Scene.pulse('duel', 3, 0.95, 1, () => {}); }); await page.waitForTimeout(900); await shot('14-ty-thi'); await page.evaluate(() => DTL_DEBUG.Scene.cancelPulse());
    await page.evaluate(() => { const S = TD.S; S.tm.on = false; S.mh.list = []; S.pt.lv = {}; S.st.seen = {}; }); await page.waitForTimeout(400);
  });
  await step('linh thú: trứng rồi thú hiện trên cảnh 3D, lớn hơn sau khi hóa hình, lao ra lúc giao chiến', async () => {
    const st = () => page.evaluate(() => { const m = DTL_DEBUG.Scene.debug.three.scene.getObjectByName('pet'); if (!m) return null; const cv = m.material.map.image, d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let k = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 60) k++; return [m.visible, k, +m.position.x.toFixed(2), +m.scale.y.toFixed(2)]; });
    let a = await st(); if (!a) throw new Error('cảnh 3D không có tấm hình linh thú'); if (a[0]) throw new Error('chưa có thú mà tấm hình đã hiện: ' + a);
    await page.evaluate(() => { const S = TD.S; S.stage = Math.max(S.stage, 10); TD.ltPick('ho'); S.lt.egg.w = 80; DTL_DEBUG.Scene.setRealm(1); DTL_DEBUG.Scene.path = null; }); await page.waitForTimeout(1200);
    a = await st(); if (!a[0] || a[1] < 120) throw new Error('trứng không hiện trên cảnh: ' + a); await shot('17-trung');
    await page.evaluate(() => { const S = TD.S; S.lt.egg.w = 100; TD.ltHatchStart(); TD.ltHatchFinish([2, 2, 2, 2, 2, 2]); }); await page.waitForTimeout(1200);
    const b = await st(); if (!b[0] || b[1] < 300 || !(b[3] > a[3])) throw new Error('thú không hiện, hoặc không lớn hơn quả trứng: ' + b + ' so với ' + a); await shot('18-linh-thu');
    await page.evaluate(() => { Object.assign(TD.S.lt.b, {st: 3, lv: 50, bond: 100}); DTL_DEBUG.Scene.setRealm(6); }); await page.waitForTimeout(1200);
    const c = await st(); if (!(c[3] > b[3]) || !(c[1] > b[1])) throw new Error('hóa hình xong mà hình không lớn hơn: ' + c + ' so với ' + b); await shot('19-than-thu');
    const xs = await page.evaluate(() => new Promise(ok => { const m = DTL_DEBUG.Scene.debug.three.scene.getObjectByName('pet'), x0 = m.position.x; let lo = x0, k = 0; DTL_DEBUG.Scene.fight({type: 'b', win: true, zone: 2, lt: 'ho'}); const loop = () => { lo = Math.min(lo, m.position.x); if (++k < 70) requestAnimationFrame(loop); else ok([+x0.toFixed(2), +lo.toFixed(2)]); }; requestAnimationFrame(loop); }));
    console.log('      tấm hình: trứng', a.join('/'), '| ấu thú', b.join('/'), '| thần thú', c.join('/'), '| lúc lao ra x từ', xs[0], 'tới', xs[1]); if (!(xs[1] < xs[0] - 0.4)) throw new Error('giao chiến mà hồ không lao ra: ' + xs);
    await page.waitForTimeout(1300);
  });
  await step('đổi cỡ khung (mở rộng cảnh) không vỡ hình', async () => {
    await page.evaluate(() => { document.querySelector('#app').classList.add('big'); DTL_DEBUG.Scene.resize(); }); await page.waitForTimeout(700); await shot('10-khung-lon');
    await page.evaluate(() => { document.querySelector('#app').classList.remove('big'); DTL_DEBUG.Scene.resize(); }); await page.waitForTimeout(400);
    await page.setViewportSize({ width: 320, height: 568 }); await page.waitForTimeout(600); await page.evaluate(() => DTL_DEBUG.Scene.resize()); await page.waitForTimeout(400); await shot('11-man-hep'); await page.setViewportSize({ width: 390, height: 740 }); await page.waitForTimeout(400);
  });
  await step('mất ngữ cảnh WebGL giữa chừng: vòng nhịp vẫn chạy và vẫn chấm điểm; có lại ngữ cảnh thì cảnh vẽ lại', async () => {
    const clip = async () => (await page.screenshot({clip: await page.locator('#scene').boundingBox()})).length;
    await page.evaluate(() => { DTL_DEBUG.Scene.setRealm(4); DTL_DEBUG.Scene.path = 'kiem'; const s = document.querySelector('#sheet'); if (s) s.classList.remove('on'); }); await page.waitForTimeout(900); const a = await clip();
    await page.evaluate(() => DTL_DEBUG.Scene.debug.three.renderer.forceContextLoss()); await page.waitForTimeout(700); const b = await clip();
    await page.evaluate(() => { window.__res = null; DTL_DEBUG.Scene.pulse('break', 3, 0.9, 1, r => { window.__res = r; }); }); await ride(); await page.waitForTimeout(300);
    const r = await page.evaluate(() => window.__res); if (!r || r.filter(x => x > 0).length < 2) throw new Error('mất ngữ cảnh thì vòng nhịp không chấm được: ' + JSON.stringify(r));
    await page.evaluate(() => DTL_DEBUG.Scene.debug.three.renderer.forceContextRestore()); await page.waitForTimeout(1600); const c = await clip(); await shot('15-co-lai-ngu-canh');
    console.log('      cỡ ảnh chụp khung cảnh (byte): trước', a, '| lúc mất', b, '| sau khi có lại', c);
    if (!(c > a * 0.6)) throw new Error('có lại ngữ cảnh mà cảnh không vẽ lại');
  });
  await step('đo tốc độ khung hình (máy thử không có card đồ họa nên chỉ để so tương đối)', async () => {
    const f = await page.evaluate(() => new Promise(ok => { let k = 0; const t0 = performance.now(); const loop = () => { k++; if (performance.now() - t0 < 2000) requestAnimationFrame(loop); else ok(k / 2); }; requestAnimationFrame(loop); }));
    console.log('      khung hình mỗi giây:', f.toFixed(0)); if (f < 5) throw new Error('quá chậm: ' + f);
  });
  await step('máy chậm ngay từ màn tạo nhân vật: đổi sang tranh Cổ điển tại chỗ, tạo nhân vật và vào game bình thường', async () => {
    const c2 = await browser.newContext({ viewport: { width: 390, height: 740 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p2 = await c2.newPage();
    p2.on('pageerror', e => errs.push('PAGEERROR(2) ' + e.message));
    await p2.goto(file + '?gfx=' + mode); await p2.waitForTimeout(1200);
    await skipCm(p2); await p2.evaluate(() => DTL_DEBUG.slow()); await p2.waitForTimeout(500);
    const a = await p2.evaluate(() => { const art = document.querySelector('.cr-art'), sc = document.querySelector('#scene'); return [DTL_DEBUG.Scene.kind, art.classList.contains('g3'), document.querySelector('#cv3').parentNode === sc, document.querySelector('#cv').parentNode === sc, getComputedStyle(document.querySelector('#cv0')).display, getComputedStyle(document.querySelector('#cv3')).display]; });
    if (a.join() !== '2d,false,true,true,block,none') throw new Error('đổi cảnh ở màn tạo nhân vật sai: ' + a);
    await p2.screenshot({ path: path.join(out, 'g-16-tao-nhan-vat-co-dien.png') });
    await p2.fill('#in-name', 'Máy Chậm'); await p2.tap('#btn-roll'); await p2.waitForTimeout(100); await p2.tap('#btn-go'); await skipCm(p2); await p2.waitForTimeout(1200);
    const t0 = await p2.evaluate(() => TD.S.stat.taps), b = await p2.locator('#cv').boundingBox(); await p2.touchscreen.tap(b.x + b.width * 0.3, b.y + b.height * 0.6); await p2.waitForTimeout(300);
    if (!((await p2.evaluate(() => TD.S.stat.taps)) > t0)) throw new Error('vào game bằng cảnh Cổ điển mà chạm không ăn');
    await c2.close();
  });
  console.log(errs.length ? 'LỖI:\n' + [...new Set(errs)].slice(0, 12).join('\n') : 'Không có lỗi console.');
  console.log(fails ? `HỎNG ${fails}/${n}` : `Cả ${n} bước đều qua.`);
  await browser.close(); process.exit(fails || errs.length ? 1 : 0);
})();
