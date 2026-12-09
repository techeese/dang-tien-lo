// Chạy thử phần mở đầu của bản 0.10 trong Chromium khung điện thoại: truyện tranh hai nửa quanh màn tạo nhân vật, bỏ qua, xem lại, tắt máy giữa chừng,
// trang riêng của đời sau; rồi mấy phút đầu trong game: nhịp chạm, năm chấm giữ nhịp, nhập định, người rửa kiếm bên suối, trứng linh thú ở tầng 5, Thiên Kiêu Bảng dùng đúng mười hai cái tên.
// Dùng: node tools/intro-flow.js <index.html> <thư mục ảnh> [2d|3d|low]
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const path = require('path');
const mode = /^(2d|3d|low)$/.test(process.argv[4] || '') ? process.argv[4] : '2d';
const file = 'file://' + path.resolve(process.argv[2]) + '?gfx=' + mode, out = path.resolve(process.argv[3] || '.');

(async () => {
  const browser = await chromium.launch(); const errs = []; let bad = 0, n = 0;
  const open = async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 740 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), page = await ctx.newPage();
    page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource|Context Lost|Context Restored/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
    await page.goto(file); await page.waitForTimeout(700); return page;
  };
  let page = await open();
  const step = async (name, fn) => { n++; try { await fn(); console.log('ok  ', name); } catch (e) { bad++; console.log('FAIL', name, '::', e.message.split('\n')[0]); await page.screenshot({ path: path.join(out, 'intro-FAIL-' + bad + '.png') }).catch(() => {}); } };
  const shot = name => page.screenshot({ path: path.join(out, name + '.png') });
  const must = (c, msg) => { if (!c) throw new Error(msg); };
  const txt = sel => page.locator(sel).first().innerText();
  const cmOn = () => page.locator('#comic.on').count();
  const cmPage = () => page.evaluate(() => ({on: DTL_DEBUG.comic.on, i: DTL_DEBUG.comic.i, n: DTL_DEBUG.comic.pages.length, id: DTL_DEBUG.comic.on ? DTL_DEBUG.comic.pages[DTL_DEBUG.comic.i].id : ''}));
  const next = async () => { await page.waitForTimeout(300); await page.touchscreen.tap(195, 300); await page.waitForTimeout(300); };   // chạm vào giữa tranh
  const flip = async () => { await next(); await next(); };   // lần đầu cho hiện hết lời, lần hai lật trang
  const drawn = () => page.evaluate(() => { const cv = document.querySelector('#cm-cv'); if (!cv.width) return 0; const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; const seen = new Set(); for (let i = 0; i < d.length; i += 4 * 997) seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return seen.size; });   // số màu khác nhau trên tranh: tranh trống thì chỉ có một
  const quiet = () => page.evaluate(() => { const S = TD.S; S.evPending = false; S.evT = 1e9; S.st.cd = 1e12; S.autoHunt = false; });

  await step('mở game lần đầu: truyện tự hiện, trang 1 là đêm mưa', async () => {
    must(await cmOn(), 'truyện mở đầu không hiện'); const p = await cmPage(); must(p.id === 'mua' && p.n === 2, 'trang đầu sai: ' + JSON.stringify(p));
    await page.waitForTimeout(1900); must(await drawn() > 12, 'tranh trang 1 chưa vẽ'); must(/đêm mưa không dứt/.test(await txt('#cm-txt')), 'thiếu lời dẫn trang 1');
    must(await page.locator('#cm-dots i').count() === 6 && await page.locator('#cm-dots i.on').count() === 1 && await page.locator('#cm-skip').isVisible(), 'thiếu sáu chấm trang hoặc nút Bỏ qua'); await shot('intro-01-mua');
    must(!(await page.evaluate(() => TD.S.created)), 'chưa tạo nhân vật mà game đã chạy');
  });
  await step('chạm lần đầu chỉ cho hiện hết lời, chạm lần hai mới lật sang người áo xám', async () => {
    await page.evaluate(() => { DTL_DEBUG.comic.reveal = 1e9; }); await next(); must((await cmPage()).i === 0, 'lời chưa hiện hết mà đã lật trang'); must(await page.locator('#cm-txt.all').count(), 'chạm lần đầu không cho hiện hết lời');
    await next(); const p = await cmPage(); must(p.id === 'khach', 'không sang trang 2: ' + JSON.stringify(p)); await page.waitForTimeout(1900); must(await drawn() > 12, 'tranh trang 2 chưa vẽ'); must(/đèn đồng/.test(await txt('#cm-txt')), 'thiếu lời dẫn trang 2'); await shot('intro-02-khach');
  });
  await step('hết hai trang thì tới màn tạo nhân vật, lời dẫn nối tiếp truyện', async () => {
    await flip(); must(!(await cmOn()), 'truyện chưa đóng'); must(await page.locator('#creator.on').count(), 'không thấy màn tạo nhân vật');
    must(/đặt ngọn đèn xuống bàn/.test(await txt('#cr-lead')), 'lời dẫn màn tạo nhân vật chưa nối tiếp truyện: ' + await txt('#cr-lead')); await shot('intro-03-tao-nhan-vat');
  });
  await step('nhập đạo: nửa sau của truyện, người áo xám gọi đúng đạo hiệu vừa đặt', async () => {
    await page.fill('#in-name', 'Lâm Thanh'); await page.tap('#btn-roll'); await page.waitForTimeout(150); await page.tap('#btn-go'); await page.waitForTimeout(600);
    const p = await cmPage(); must(p.on && p.id === 'sach' && p.n === 4, 'nửa sau không bắt đầu bằng quyển sách: ' + JSON.stringify(p));
    must(/Thuộc hết thì lên núi, Lâm Thanh/.test(await txt('#cm-txt .say')), 'lời thoại không có đạo hiệu'); must(await page.evaluate(() => [...document.querySelectorAll('#cm-dots i')].findIndex(x => x.classList.contains('on'))) === 2, 'hàng chấm phải chỉ trang thứ ba'); await page.waitForTimeout(2600); must(/chưa nói với ai/.test(await txt('#cm-txt')), 'thiếu câu bất ngờ'); must(await drawn() > 12, 'tranh quyển sách chưa vẽ'); await shot('intro-04-sach');
    must(await page.evaluate(() => TD.S.created && TD.S.stat.play === 0), 'game chạy trong lúc đang xem truyện');
  });
  await step('sáng hôm sau, đường lên núi, rồi bậc đá khắc mười ba cái tên', async () => {
    await flip(); must((await cmPage()).id === 'sang', 'không tới trang sáng hôm sau'); await page.waitForTimeout(1900); must(/sáp xám/.test(await txt('#cm-txt')) && await drawn() > 12, 'trang sáng hôm sau hỏng'); await shot('intro-05-sang');
    await flip(); must((await cmPage()).id === 'duong', 'không tới trang đường lên núi'); await page.waitForTimeout(1900); must(/Đăng Tiên Lộ/.test(await txt('#cm-txt')) && await drawn() > 12, 'trang đường lên núi hỏng'); await shot('intro-06-duong');
    await flip(); must((await cmPage()).id === 'bac', 'không tới trang bậc đá'); await page.waitForTimeout(2200); must(/mười ba cái tên/.test(await txt('#cm-txt')) && await drawn() > 12, 'trang bậc đá hỏng');
    must(await page.locator('#cm-go').isVisible() && /Bước lên/.test(await txt('#cm-go')), 'trang cuối thiếu nút Bước lên'); await shot('intro-07-bac');
    const d = await page.evaluate(() => ({names: DTL_DEBUG.comic.data.names, name: DTL_DEBUG.comic.data.name, core: TD.S.th.names})); must(d.names.length === 12 && d.name === 'Lâm Thanh' && d.names.join() === d.core.join(), 'tên khắc trên bậc đá không khớp tên trong game');
  });
  await step('bước lên: vào game, thời gian chưa trôi, hướng dẫn hiện', async () => {
    await page.tap('#cm-go'); await page.waitForTimeout(900); must(!(await cmOn()), 'truyện chưa đóng'); must(!(await page.locator('#creator.on').count()), 'màn tạo nhân vật chưa đóng');
    const s = await page.evaluate(() => ({play: TD.S.stat.play, cm: TD.S.st.f.cm, tu: TD.S.tu, need: TD.stageInfo(0).need})); must(s.cm === 1 && s.play < 2, 'trạng thái sau truyện sai: ' + JSON.stringify(s)); must(s.need === 18, 'thanh tu vi tầng 1 phải là 18, đang là ' + s.need);
    must(await page.locator('#coach:not([hidden])').count(), 'không thấy hướng dẫn'); must(/vòng vàng/.test(await txt('#coach-txt')), 'lời hướng dẫn bước 1 sai'); await shot('intro-08-vao-game');
    await page.tap('[data-act="coachSkip"]'); await page.waitForTimeout(300); await quiet();
  });
  await step('nhịp chạm: thanh nhảy ngay, năm chấm giữ nhịp, đủ năm là nhập định', async () => {
    const r = await page.evaluate(async () => { const S = TD.S, out = []; for (let k = 1; k <= 5; k++) { TD.tick(3.2, false); S.tu = 0; const t0 = S.tu; const s = DTL_DEBUG.tap(k % 2 ? 'perfect' : 'early', k); out.push({s, d: S.tu - t0, pips: document.querySelectorAll('#pips i.on').length, zen: document.querySelector('#zen').classList.contains('on'), bar: document.querySelector('#tu-bar').className}); await new Promise(r => setTimeout(r, 60)); } return out; });
    must(r[0].pips === 1 && r[3].pips === 4, 'năm chấm không đếm chuỗi giữ nhịp: ' + r.map(x => x.pips).join()); must(/hit/.test(r[0].bar), 'thanh tu vi không sáng lên lúc trúng nhịp');
    must(Math.abs(r[0].d - 3 * 1) / r[0].d < 0.5 && r[1].d < r[0].d, 'nhịp hoàn mỹ ở Luyện Khí phải bằng chừng 3 giây tu luyện, chạm lệch thì ít hơn: ' + r.map(x => x.d.toFixed(2)).join());
    must(r[4].zen && /Nhập định/.test(r[4].s) && r[4].pips === 5 && r[4].d > r[2].d * 2, 'hơi thứ năm không nhập định: ' + JSON.stringify(r[4])); must(await page.locator('#pips.zen').count() && /Nhập định/.test(await txt('#zen')), 'năm chấm và chữ trên cảnh không báo nhập định'); await shot('intro-09-nhap-dinh');
    const off = await page.evaluate(() => { TD.tick(3.2, false); DTL_DEBUG.tap('perfect', 6); TD.tick(3.2, false); DTL_DEBUG.tap('off', 0); return TD.tapState().pips; }); must(off === 0, 'chạm sai hẳn mà chuỗi giữ nhịp không về không');
    const gap = await page.evaluate(() => { TD.tick(3.2, false); DTL_DEBUG.tap('perfect', 1); TD.tick(7, false); DTL_DEBUG.tap('perfect', 1); return TD.tapState().combo; }); must(gap === 1, 'bỏ lỡ một hơi mà chuỗi giữ nhịp vẫn nối: ' + gap);
    const spam = await page.evaluate(() => { TD.tick(3.2, false); const S = TD.S; S.tu = 0; const a = S.tu; DTL_DEBUG.tap('early', 0); const b = S.tu; DTL_DEBUG.tap('early', 0); DTL_DEBUG.tap('late', 0); return [(b - a), (S.tu - b) / 2]; }); must(spam[1] < spam[0] * 0.3, 'chạm dồn trong một hơi vẫn được tính đủ: ' + spam.map(x => x.toFixed(2)).join());
  });
  await step('số lớn tới mấy trang cũng không tràn ngang; dòng dưới nút Đột phá báo trước thứ sắp mở; ba lần đột phá đầu không hỏng', async () => {
    const wide = await page.evaluate(() => { const a = document.querySelector('#tu-num'), b = document.querySelector('#tu-rate'), oa = a.textContent, ob = b.textContent; a.textContent = 'Tu vi 1,23 nghìn tỷ / 3,4 nghìn tỷ'; b.textContent = '+123,4 tỷ/giây'; const r = [document.documentElement.scrollWidth, innerWidth, document.querySelector('.prog').scrollWidth, document.querySelector('.prog').clientWidth]; a.textContent = oa; b.textContent = ob; return r; });   // chữ dài như ở cảnh giới cuối
    must(wide[0] <= wide[1] && wide[2] <= wide[3], 'thanh tu vi tràn ngang khi số lớn: ' + wide.join(' | '));
    must(/mở Lịch luyện/.test(await txt('#b-break-s')), 'không báo trước Lịch luyện: ' + await txt('#b-break-s'));
    const ch = await page.evaluate(() => [0, 1, 2, 3].map(s => { TD.S.stage = s; TD.S.attr.ngo = 1; return TD.breakInfo().chance; })); await page.evaluate(() => { TD.S.stage = 0; });
    must(ch[0] === 1 && ch[1] === 1 && ch[2] === 1 && ch[3] < 1, 'tỷ lệ ba lần đột phá đầu: ' + ch.join());
  });
  await step('kỳ ngộ đầu tiên là người rửa kiếm bên suối, mang cái tên thứ mười hai', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 2; S.tu = 0; S.st.cd = 1e12; S.evT = 0; S.evPending = true; }); await page.waitForTimeout(900);
    must(await page.locator('#sheet.on').count(), 'kỳ ngộ không hiện'); const body = await txt('#sheet-box'), nm = await page.evaluate(() => TD.S.th.names[11]);
    must(/Người rửa kiếm bên suối/.test(body) && body.includes(nm) && /Lâm Thanh, phải không/.test(body), 'kỳ ngộ đầu không phải người rửa kiếm: ' + body.slice(0, 120)); await shot('intro-10-ben-suoi');
    await page.waitForTimeout(400); await page.locator('#sheet .opts button').nth(1).tap(); await page.waitForTimeout(500);
    const s = await page.evaluate(() => ({seed: TD.S.th.seed, f: TD.S.st.f.t13, tk: TD.S.pills.tk})); must(s.f === 1 && s.seed && s.seed.i === 11 && s.seed.rel === 15, 'lựa chọn không để lại dấu: ' + JSON.stringify(s));
    for (let i = 0; i < 4 && await page.locator('#sheet.on').count(); i++) { await page.waitForTimeout(400); const c = page.locator('#sheet [data-act="close"]'); if (await c.count()) await c.first().tap(); await page.waitForTimeout(300); }
    const again = await page.evaluate(() => { TD.S.evPending = true; const e = TD.nextEvent(); TD.chooseEvent(0); return e.title; }); must(again !== 'Người rửa kiếm bên suối', 'kỳ ngộ dựng sẵn lặp lại'); await quiet();
  });
  await step('Luyện Khí tầng 5: bảng mở Linh thú, nhận trứng ngay ở Động phủ', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 3; S.caveOpen = true; S.tu = TD.stageInfo(3).need; S.hpf = 1; S.pity = 9; S.insight = 20; for (const q of ['tap', 'break', 'pill', 'tech', 'hunt', 'auto', 'event', 'cave', 'field']) S.qd[q] = 1; });
    await page.tap('#tab-tu'); await page.waitForTimeout(400); must(/mở Linh thú/.test(await txt('#b-break-s')), 'không báo trước Linh thú: ' + await txt('#b-break-s'));
    await page.evaluate(() => { const r = TD.tryBreak(false, 1); if (r && r.ok) TD.hook.up(r); }); await page.waitForTimeout(700);
    must(await page.evaluate(() => TD.S.stage) === 4, 'chưa lên tầng 5'); must(/Linh thú/.test(await txt('#sheet h2')), 'không thấy bảng mở Linh thú: ' + await txt('#sheet h2')); await shot('intro-11-mo-linh-thu');
    await page.waitForTimeout(400); await page.tap('#sheet [data-act="goTab"]'); await page.waitForTimeout(500); must(/ba quả trứng/i.test(await txt('#lt-box')), 'thẻ Linh thú chưa mời chọn trứng');
    must(await page.evaluate(() => TD.questInfo().id) === 'egg', 'mục tiêu lúc này phải là Trứng linh thú, đang là ' + await page.evaluate(() => TD.questInfo().id));
    const w = await page.evaluate(() => { TD.ltPick('ho'); const e = TD.S.lt.egg, w0 = e.w; TD.tick(3.2, false); const w1 = e.w; DTL_DEBUG.tap('perfect', 1); return [w1 - w0, e.w - w1, TD.questInfo().done]; });
    must(Math.abs(w[0] - 1.92) < 0.2 && Math.abs(w[1] - 4) < 0.01 && w[2], 'trứng ấm sai nhịp hoặc mục tiêu chưa xong: ' + w.join());
  });
  await step('Luyện Khí tầng 7: Thiên Kiêu Bảng dùng đúng mười hai cái tên trên bậc đá, người bên suối có sẵn thiện cảm', async () => {
    await page.evaluate(() => { const S = TD.S; S.stage = 5; S.tu = TD.stageInfo(5).need; S.pity = 9; S.insight = 20; S.qd.egg = 1; const r = TD.tryBreak(false, 1); if (r && r.ok) TD.hook.up(r); }); await page.waitForTimeout(800);
    const h = await txt('#sheet h2'); must(/Thiên Kiêu Bảng/.test(h), 'không thấy bảng mở Thiên Kiêu Bảng: ' + h);
    const body = await txt('#sheet-box'), d = await page.evaluate(() => ({names: TD.S.th.names, npcs: TD.S.th.npcs.map(n => n.name), rel: TD.S.th.npcs[11].rel, met: TD.S.th.npcs[11].name}));
    must(d.npcs.join() === d.names.join(), 'Thiên Kiêu Bảng không dùng đúng tên trên bậc đá'); must(d.rel === 15, 'người bên suối không có thiện cảm ban đầu: ' + d.rel);
    must(/bậc đá đầu tiên/.test(body) && body.includes(d.met) && /bên suối/.test(body), 'bảng mở Thiên Kiêu Bảng không nhắc tới bậc đá và người bên suối'); await shot('intro-12-thien-kieu');
    for (let i = 0; i < 4 && await page.locator('#sheet.on').count(); i++) { await page.waitForTimeout(400); const c = page.locator('#sheet [data-act="close"]'); if (await c.count()) await c.first().tap(); await page.waitForTimeout(300); }
  });
  await step('Thiết lập: xem lại truyện đủ sáu trang, xem xong game không đổi gì', async () => {
    await page.tap('#btn-set'); await page.waitForTimeout(500); await page.tap('#sheet [data-act="cmReplay"]'); await page.waitForTimeout(600); const s0 = await page.evaluate(() => JSON.stringify([TD.S.stage, TD.S.tu, TD.S.stat.play]));
    let p = await cmPage(); must(p.on && p.n === 6 && p.id === 'mua', 'xem lại không đủ sáu trang: ' + JSON.stringify(p));
    for (let i = 0; i < 5; i++) await flip(); p = await cmPage(); must(p.id === 'bac' && /Trở về/.test(await txt('#cm-go')), 'trang cuối lúc xem lại: ' + JSON.stringify(p)); await page.waitForTimeout(1200); await shot('intro-13-xem-lai');
    const s1 = await page.evaluate(() => JSON.stringify([TD.S.stage, TD.S.tu, TD.S.stat.play])); await page.tap('#cm-go'); await page.waitForTimeout(500); must(!(await cmOn()), 'xem lại xong truyện không đóng'); must(s0 === s1, 'xem lại truyện mà game vẫn chạy: ' + s0 + ' → ' + s1);
  });
  await step('đời sau: không kể lại từ đầu, chỉ một trang bậc đá với tên đời trước đã bị gạch', async () => {
    await page.evaluate(() => { const S = TD.S; S.st.end = 'den'; S.meta.ends.den = 1; TD.reincarnate(); }); await page.evaluate(() => { TD.rollChar(); TD.begin('Lâm Thanh'); });
    const info = await page.evaluate(() => TD.introInfo()); must(info.lives === 1 && info.past.join() === 'Lâm Thanh' && info.names.length === 12, 'thông tin đời sau sai: ' + JSON.stringify(info));
    await page.evaluate(() => { localStorage.setItem('dang-tien-lo.save.v1', JSON.stringify(TD.dump())); }); await page.reload(); await page.waitForTimeout(900);
    const p = await cmPage(); must(p.on && p.n === 1 && p.id === 'bac', 'đời sau phải chỉ có một trang bậc đá: ' + JSON.stringify(p)); await page.waitForTimeout(2600);
    must(/đã bị gạch đi\. Nó cũng là tên ngươi/.test(await txt('#cm-txt')), 'lời dẫn đời sau sai: ' + await txt('#cm-txt')); must(await drawn() > 12, 'tranh đời sau chưa vẽ'); await shot('intro-14-doi-sau');
    await page.tap('#cm-skip'); await page.waitForTimeout(700); must(!(await cmOn()) && await page.evaluate(() => TD.S.st.f.cm === 1), 'bỏ qua xong chưa vào game');
  });
  await page.context().close(); page = await open();
  await step('người vội: bỏ qua cả hai nửa, vào game trong ba lần chạm', async () => {
    must(await cmOn(), 'truyện mở đầu không hiện'); await page.tap('#cm-skip'); await page.waitForTimeout(400); must(!(await cmOn()) && await page.locator('#creator.on').count(), 'bỏ qua nửa đầu không tới màn tạo nhân vật');
    must(/một đêm mưa, có người áo xám/.test(await txt('#cr-lead')), 'bỏ qua truyện thì lời dẫn phải tự đứng được: ' + await txt('#cr-lead'));
    await page.tap('#btn-roll'); await page.waitForTimeout(150); await page.tap('#btn-go'); await page.waitForTimeout(500); let p = await cmPage(); must(p.on && p.id === 'sach', 'nửa sau không hiện');
    must(/không hỏi tên ngươi/.test(await txt('#cm-txt')), 'không đặt đạo hiệu thì lời dẫn phải khác: ' + await txt('#cm-txt')); await page.tap('#cm-skip'); await page.waitForTimeout(800);
    must(!(await cmOn()) && await page.locator('#coach:not([hidden])').count() && await page.evaluate(() => TD.S.created && TD.S.name === 'Vô Danh' && TD.S.st.f.cm === 1), 'bỏ qua nửa sau không vào game');
  });
  await page.context().close(); page = await open();
  await step('tắt máy giữa nửa sau của truyện: mở lại thì kể nốt rồi mới vào game', async () => {
    await page.tap('#cm-skip'); await page.waitForTimeout(300); await page.fill('#in-name', 'Tô Hàn'); await page.tap('#btn-roll'); await page.waitForTimeout(150); await page.tap('#btn-go'); await page.waitForTimeout(500);
    must((await cmPage()).id === 'sach', 'nửa sau không hiện'); await page.reload(); await page.waitForTimeout(900);
    const p = await cmPage(); must(p.on && p.id === 'sach' && p.n === 4, 'mở lại không kể nốt: ' + JSON.stringify(p)); must(/Tô Hàn/.test(await txt('#cm-txt')), 'mở lại mất đạo hiệu');
    await page.tap('#cm-skip'); await page.waitForTimeout(800); must(!(await cmOn()) && await page.evaluate(() => TD.S.st.f.cm === 1 && TD.S.name === 'Tô Hàn'), 'kể nốt xong chưa vào game');
    await page.reload(); await page.waitForTimeout(900); must(!(await cmOn()), 'đã xem rồi mà mở lại vẫn hiện truyện');
  });
  await page.context().close();
  const short = await browser.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); page = await short.newPage();
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); await page.goto(file); await page.waitForTimeout(700);
  await step('màn hình nhỏ (320×568): lời dẫn dài nhất vẫn nằm trọn, không bị cắt', async () => {
    await page.tap('#cm-skip'); await page.waitForTimeout(300); await page.fill('#in-name', 'Thượng Quan Hạo'); await page.tap('#btn-roll'); await page.waitForTimeout(150); await page.tap('#btn-go'); await page.waitForTimeout(600);
    await page.touchscreen.tap(160, 200); await page.waitForTimeout(500); const fit = await page.evaluate(() => { const t = document.querySelector('#cm-txt'); return {sh: t.scrollHeight, ch: t.clientHeight, fs: getComputedStyle(t.querySelector('p')).fontSize, art: document.querySelector('.cm-art').getBoundingClientRect().height}; });
    must(fit.sh <= fit.ch + 1, 'lời dẫn bị cắt trên màn hình nhỏ: ' + JSON.stringify(fit)); must(/Thượng Quan Hạo/.test(await txt('#cm-txt')), 'thiếu đạo hiệu dài'); await shot('intro-15-man-hinh-nho');
    for (let i = 0; i < 3; i++) { await page.touchscreen.tap(160, 200); await page.waitForTimeout(350); await page.touchscreen.tap(160, 200); await page.waitForTimeout(350); } await page.waitForTimeout(1500); must((await cmPage()).id === 'bac', 'không tới trang cuối'); await shot('intro-16-bac-nho');
  });
  await browser.close();
  console.log(`\n${n - bad}/${n} bước qua` + (errs.length ? `, ${errs.length} lỗi console:\n` + errs.slice(0, 8).join('\n') : ', không có lỗi console'));
  process.exit(bad || errs.length ? 1 : 0);
})();
