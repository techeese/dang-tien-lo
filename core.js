/* ===== Lõi trò chơi: không đụng tới DOM, chạy được trong Node để mô phỏng cân bằng ===== */
const TD = (() => {
'use strict';
const R = Math.random, rf = (a, b) => a + R() * (b - a), ri = (a, b) => a + Math.floor(R() * (b - a + 1));
const pick = a => a[Math.floor(R() * a.length)], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const trim = v => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)).replace('.', ',');
function fmt(x) {
  if (!isFinite(x)) return '∞';
  if (x < 0) return '-' + fmt(-x);
  if (x < 10) { const s = (Math.floor(x * 10) / 10).toFixed(1); return (s.slice(-2) === '.0' ? s.slice(0, -2) : s).replace('.', ','); }
  if (x < 1e4) return String(Math.floor(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (x < 1e8) return trim(x / 1e4) + ' vạn';
  if (x < 1e12) return trim(x / 1e8) + ' ức';
  if (x < 1e16) return trim(x / 1e12) + ' vạn ức';
  return trim(x / 1e16) + ' ức ức';
}

/* Cảnh giới: life = thọ nguyên (năm), ypm = số năm trôi qua mỗi phút đang chơi (lúc vắng mặt tuổi không tăng), base/g = tu vi cần cho từng tiểu cảnh giới */
const REALMS = [
  /* Bản 0.10: chín thanh của Luyện Khí ngắn lại và dài dần (trước là 40 rồi mỗi tầng gấp rưỡi, tầng 9 cần 1.025); bốn thanh của Trúc Cơ thấp đi từ một nửa (sơ kỳ, trước là 7.300)
     tới một phần ba (viên mãn, trước là 29.901) để nối liền mạch từ Luyện Khí sang Kim Đan; từ Kim Đan trở đi giữ nguyên. Số đo ở tools/first5.js và tham-khao/doi-chieu/ban-0.10.md.
     Mấy phút đầu vì thế tầng nào cũng tới nhanh, mỗi tầng mở một thứ mới, và không có bức tường nào ngay sau Luyện Khí. Tuổi ở Luyện Khí trôi nhanh hơn cho khớp: người chơi trung bình vẫn Trúc Cơ quanh tuổi bốn mươi. */
  {name: 'Luyện Khí', subs: 9, life: 100, ypm: 4, base: 40, g: 1.5, needs: [18, 40, 52, 68, 92, 120, 158, 200, 250]},
  {name: 'Trúc Cơ', subs: 4, life: 200, ypm: 2.5, base: 7300, g: 1.6, needs: [3600, 6500, 11500, 20000]},
  {name: 'Kim Đan', subs: 4, life: 500, ypm: 3, base: 150e3, g: 1.6},
  {name: 'Nguyên Anh', subs: 4, life: 1000, ypm: 4, base: 2.2e6, g: 1.6},
  {name: 'Hóa Thần', subs: 4, life: 2000, ypm: 5, base: 20e6, g: 1.6},
  {name: 'Luyện Hư', subs: 4, life: 3500, ypm: 7, base: 280e6, g: 1.6},
  {name: 'Hợp Thể', subs: 4, life: 5000, ypm: 5, base: 2.4e9, g: 1.6},
  {name: 'Đại Thừa', subs: 4, life: 8000, ypm: 9, base: 30e9, g: 1.6},
  {name: 'Độ Kiếp', subs: 1, life: 10000, ypm: 7, base: 0.95e12, g: 1},   // bản 0.8: bớt 30% (trước là 1.35e12), để thanh tu vi cuối không dài gấp ba thanh trước nó
  {name: 'Chân Tiên', subs: Infinity, life: Infinity, ypm: 5, base: 3.4e12, g: 1.7}];
const SUB4 = ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Viên mãn'];
const STAGES = [];
for (let r = 0; r < 9; r++) for (let k = 0; k < REALMS[r].subs; k++) STAGES.push({r, k, need: REALMS[r].needs ? REALMS[r].needs[k] : Math.round(REALMS[r].base * Math.pow(REALMS[r].g, k))});
const LAST = STAGES.length - 1;
const stageInfo = s => s <= LAST ? STAGES[s] : {r: 9, k: s - LAST - 1, need: Math.round(REALMS[9].base * Math.pow(REALMS[9].g, s - LAST - 1))};
function stageName(s) {
  const i = stageInfo(s), realm = REALMS[i.r].name;
  const sub = i.r === 0 ? 'Tầng ' + (i.k + 1) : i.r === 8 ? 'Chờ phi thăng' : i.r === 9 ? (i.k + 1) + ' trọng thiên' : SUB4[i.k];
  return {realm, sub, full: i.r === 8 ? realm : realm + ' ' + sub.charAt(0).toLowerCase() + sub.slice(1)};
}
const power = s => { const i = stageInfo(s); return Math.pow(5, i.r) * (1 + (i.r === 0 ? 0.15 : 0.3) * i.k); };
const econ = s => 5 * Math.pow(1.45, Math.min(s, 60));
const TIER_ST = [0, 9, 13, 17, 21, 25, 29, 33, 37];

const CHAPTER = [null,
  'Chân khí hóa lỏng, ngưng thành đạo cơ trong đan điền. Từ nay ngươi không còn là phàm nhân: ngự kiếm phi hành chẳng còn là chuyện trong mộng.',
  'Lôi vân tan đi. Một viên kim đan tròn trịa xoay chậm trong đan điền, sáng như một mặt trời nhỏ. Người đời từ nay gọi ngươi một tiếng chân nhân.',
  'Kim đan vỡ ra, một hài nhi bé xíu mang gương mặt ngươi mở mắt. Nguyên anh đã thành: thân xác có hủy, thần hồn vẫn còn đường sống.',
  'Nguyên anh hòa cùng thần thức, một ý niệm phủ khắp ngàn dặm. Ngươi bắt đầu chạm tới pháp tắc của trời đất.',
  'Ngươi xé mở hư không như vén một tấm rèm. Núi sông dưới chân nhỏ lại thành bàn cờ.',
  'Thần và thể hợp nhất, mỗi cử động đều kéo theo linh khí đất trời. Cả giới này, người sánh vai với ngươi đếm trên đầu ngón tay.',
  'Đạo của ngươi đã thành hình. Chỉ còn một bước cuối, cũng là bước mà vạn cổ tới nay mười người thì chín kẻ ngã xuống.',
  'Kiếp vân tụ nơi chân trời và không tan nữa. Trời đất đang chờ xem ngươi có xứng rời khỏi giới này hay không.',
  'Cửu trọng lôi kiếp tan. Một cột sáng từ trời cao rọi xuống, tiên nhạc văng vẳng. Ngươi bước lên, không ngoảnh lại. Phàm giới từ nay chỉ còn truyền thuyết về ngươi.'];

/* Linh căn */
const ROOTS = [
  {n: 5, name: 'Ngũ linh căn', mult: 0.8, p: 0.22, say: '«Ngũ hành lẫn lộn. Đường xa đấy, nhưng có còn hơn không.»'},
  {n: 4, name: 'Tứ linh căn', mult: 0.9, p: 0.28, say: '«Tứ linh căn. Chịu khó thì vẫn có đường.»'},
  {n: 3, name: 'Tam linh căn', mult: 1, p: 0.28, say: '«Tam linh căn, không tệ, cũng không nổi bật.»'},
  {n: 2, name: 'Song linh căn', mult: 1.2, p: 0.15, say: '«Song linh căn! Tông môn nào cũng sẵn lòng thu nhận.»'},
  {n: 1, name: 'Thiên linh căn', mult: 1.5, p: 0.06, say: '«Thiên linh căn... trăm năm khó gặp một người!»'},
  {n: 0, name: 'Dị linh căn', mult: 1.8, p: 0.01, say: '«Dị linh căn?! Đi khắp thiên hạ bấy lâu, ta mới thấy lần đầu.»'}];
const EL = {
  kim: ['Kim', 'Công kích +10%'], moc: ['Mộc', 'Linh thảo và hồi phục +25%'], thuy: ['Thủy', 'Hiệu lực đan dược +10%'],
  hoa: ['Hỏa', 'Bạo kích +5%, luyện đan +10%'], tho: ['Thổ', 'Sinh mệnh +10%'],
  loi: ['Lôi', 'Công kích +15%, lôi kiếp nhẹ đi 30%'], bang: ['Băng', 'Sinh mệnh +20%'], phong: ['Phong', 'Né tránh +12%']};

/* Công pháp, pháp bảo */
const TIERS = ['Hoàng', 'Huyền', 'Địa', 'Thiên', 'Tiên'], TIER_MULT = [1, 2, 4, 8, 16], TECH_ST = [0, 9, 17, 25, 33];
const TECH_C0 = [30, 850, 16600, 325e3, 6.4e6];
const TECH_NAMES = [['Dẫn Khí Quyết'], ['Thanh Mộc Trường Sinh Quyết', 'Huyền Thủy Chân Kinh', 'Xích Dương Luyện Khí Công'],
  ['Cửu Chuyển Ngưng Nguyên Quyết', 'Thái Âm Luyện Thần Kinh'], ['Chu Thiên Tinh Đấu Quyết', 'Hỗn Nguyên Nhất Khí Công'], ['Thái Sơ Đạo Kinh', 'Vô Cực Tiên Điển']];
const RAR = ['Phàm', 'Linh', 'Bảo', 'Địa', 'Thiên'];
const GPRE = [['Thiết', 'Thanh Đồng', 'Trúc Văn', 'Thạch'], ['Thanh Phong', 'Bích Thủy', 'Xích Viêm', 'Hàn Sương'], ['Huyền Thiết', 'Lưu Vân', 'Tử Điện', 'Kim Ô'],
  ['Long Lân', 'Cửu U', 'Thái Âm', 'Phần Thiên'], ['Hỗn Nguyên', 'Thái Cổ', 'Vô Cực', 'Tinh Thần']];
const GTYPE = {w: ['Kiếm', 'Đao', 'Thương', 'Phi Kiếm', 'Trượng'], a: ['Giáp', 'Pháp Y', 'Bào', 'Thuẫn'], c: ['Ngọc Bội', 'Linh Châu', 'Mộc Bài', 'Hương Nang']};

/* Vùng lịch luyện: st = tiểu cảnh giới mà vùng được cân theo, ge = mức pháp bảo người chơi thường có lúc đó */
const ZONES = [
  {name: 'Rừng Trúc Sương Mù', ty: 'sbbb', ge: 0.8, st: 1, mobs: ['Thanh Trúc Xà', 'Sơn Trư Nanh Dài', 'Sói Xám'], boss: 'Lang Vương Một Mắt'},
  {name: 'Hắc Phong Cốc', ty: 'fitb', ge: 1.2, st: 4, mobs: ['Hắc Phong Điểu', 'Độc Hạt', 'Thạch Giáp Thú'], boss: 'Hắc Phong Hùng'},
  {name: 'Đầm Lôi Trạch', ty: 'sttd', ge: 1.45, st: 7, mobs: ['Lôi Ngư', 'Bích Thiềm', 'Cự Ngạc Đầm Lầy'], boss: 'Lôi Giao', tech: 1},
  {name: 'Hoang Mạc Xích Sa', ty: 'sbfi', ge: 1.9, st: 10, mobs: ['Sa Trùng', 'Xích Diễm Tích', 'Hỏa Vân Ưng'], boss: 'Xích Sa Vương Hạt'},
  {name: 'Vạn Yêu Lĩnh', ty: 'bgfb', ge: 2.25, st: 14, mobs: ['Tam Vĩ Hồ', 'Thiết Bối Viên', 'Huyết Bức'], boss: 'Kim Tình Bạch Hổ'},
  {name: 'Hàn Băng Uyên', ty: 'sbtd', ge: 2.6, st: 18, mobs: ['Băng Tàm', 'Tuyết Lang', 'Hàn Ngọc Quy'], boss: 'Băng Phách Giao Long', tech: 2},
  {name: 'Cổ Chiến Trường', ty: 'gfgg', ge: 2.95, st: 22, mobs: ['Oán Hồn Giáp Sĩ', 'Cốt Ưng', 'Huyết Sát Khôi Lỗi'], boss: 'Vô Đầu Tướng Quân'},
  {name: 'Khe Nứt Hư Không', ty: 'ibft', ge: 3.3, st: 26, mobs: ['Hư Không Trùng', 'Ảnh Thú', 'Liệt Không Điểu'], boss: 'Thôn Không Cự Thú', tech: 3},
  {name: 'Di Tích Thái Cổ', ty: 'gggg', ge: 3.65, st: 30, mobs: ['Thạch Linh Canh Gác', 'Cổ Trận Khôi Lỗi', 'Man Hoang Cự Viên'], boss: 'Thái Cổ Thủ Hộ Giả'},
  {name: 'Biển Cửu U', ty: 'tstd', ge: 4, st: 34, mobs: ['U Minh Thủy Quái', 'Vong Xuyên Xà', 'Minh Hải Cự Kình'], boss: 'Cửu U Minh Long', tech: 4},
  {name: 'Thiên Ngoại Thiên', ty: 'gbgg', ge: 4.35, st: 37, mobs: ['Thiên Ma Ảo Ảnh', 'Tinh Không Cự Thú', 'Kiếp Lôi Tinh Linh'], boss: 'Vực Ngoại Thiên Ma'}];
const BOSS_KILLS = 8;

const PILLS = {
  hx: {name: 'Hồi Xuân Đan', desc: 'Hồi 50% sinh mệnh', price: 4},
  tk: {name: 'Tụ Khí Đan', desc: 'Tu vi bằng 1 phút tu luyện, tăng đan độc', price: 12},
  pc: {name: 'Phá Cảnh Đan', desc: 'Lần đột phá kế: tỷ lệ +20%, lôi kiếp nhẹ đi 20%', price: 60},
  dt: {name: 'Diên Thọ Đan', desc: 'Thọ nguyên +10%, mỗi đại cảnh giới dùng được 3 viên', price: 150},
  tt: {name: 'Tẩy Tủy Đan', desc: 'Linh căn tăng một bậc', price: 2500},
  bn: {name: 'Bồi Nguyên Đan', desc: 'Vĩnh viễn +1% tốc độ tu luyện, chỉ Đan tu luyện và dùng được', price: 0}};
const RECIPES = [{id: 'hx', herb: 2, core: 0, lv: 1}, {id: 'tk', herb: 3, core: 1, lv: 1}, {id: 'pc', herb: 6, core: 3, lv: 2}, {id: 'dt', herb: 12, core: 6, lv: 4}, {id: 'bn', herb: 8, core: 4, lv: 2, need: 'd4'}];

/* ----- Đạo lộ: bốn con đường tu, mỗi đường một cách chơi. Mỗi tâm pháp có 3 bậc, mỗi bậc tốn 1 đạo điểm ----- */
const c1 = x => String(x).replace('.', ',');
const PATHS = {
  kiem: {name: 'Kiếm tu', motto: 'Lấy chiến dưỡng đạo', innate: 'Công kích +20%. Thắng yêu thú ngang sức thì tích Kiếm ý: mỗi tầng +2% tốc độ tu luyện và +1% công kích.',
    more: 'Kiếm ý tích tối đa 10 tầng: thắng một trận ở vùng hợp cảnh giới được 1 tầng, hạ thủ lĩnh được 3. Vùng thấp hơn một bậc chỉ mài được nửa số tầng, thấp nữa thì không. Thua trận mất nửa số tầng, nửa phút không thắng trận nào thì tan 1 tầng. Lúc vắng mặt Kiếm ý giữ nguyên.', fit: 'Hợp với người thích lịch luyện, săn thủ lĩnh.', skills: [
    {id: 'k1', t: 1, name: 'Kiếm Ý Thông Thần', d: r => `Kiếm ý tích được tối đa ${10 + 10 * r} tầng thay vì 10.`},
    {id: 'k2', t: 1, name: 'Khoái Kiếm', d: r => `Công kích +${5 * r}%. Tự săn nhanh hơn: ${c1([2.6, 2.2, 1.8][r - 1])} giây một trận.`},
    {id: 'k3', t: 1, name: 'Dưỡng Kiếm', d: r => `Kiếm ý bền hơn: ${[60, 90, 120][r - 1]} giây không thắng trận mới tan 1 tầng, thua trận chỉ mất ${[40, 30, 20][r - 1]}% số tầng.`},
    {id: 'k4', t: 2, name: 'Nhất Kiếm Phá Vạn Pháp', d: r => `Bạo kích +${6 * r}%, sát thương bạo kích gấp ${c1((2 + 0.2 * r).toFixed(1))} lần.`},
    {id: 'k5', t: 2, name: 'Trảm Lôi', d: r => `Đỡ lôi trúng nhịp chỉ còn chịu ${[50, 42, 35][r - 1]}% sát thương. Đỡ hoàn mỹ thì chém ngược lôi kiếp, hồi ${3 * r}% sinh mệnh.`},
    {id: 'k6', t: 2, name: 'Kiếm Trận', d: r => `Sát thương lên thủ lĩnh +${15 * r}%. Thủ lĩnh đánh lại được sau ${[45, 30, 20][r - 1]} giây.`},
    {id: 'k7', t: 3, name: 'Vạn Kiếm Quy Tông', d: r => `Mở đầu mỗi trận bằng một đòn vạn kiếm gây ${r} lần công kích.`},
    {id: 'k8', t: 3, name: 'Kiếm Tâm Thông Minh', d: r => `Thổ nạp trúng nhịp cũng được 1 tầng Kiếm ý, ở vùng nào cũng vậy, và cho thêm ${15 * r}% tu vi.`}]},
  dan: {name: 'Đan tu', motto: 'Lấy đan nhập đạo', innate: 'Thành đan +10%. Đan độc tan nhanh hơn 50%.', fit: 'Hợp với người thích gom nguyên liệu, luyện đan, buôn bán.', skills: [
    {id: 'd1', t: 1, name: 'Khống Hỏa', d: r => `Thành đan +${5 * r}%. ${15 * r}% số mẻ ra thêm một viên.`},
    {id: 'd2', t: 1, name: 'Dược Lý', d: r => `Tụ Khí Đan mạnh thêm ${10 * r}%. Hồi Xuân Đan hồi ${50 + 10 * r}% sinh mệnh.`},
    {id: 'd3', t: 1, name: 'Bách Thảo Viên', d: r => `Linh Điền sản lượng +${40 * r}%. Yêu thú rơi linh thảo và yêu đan nhiều hơn ${20 * r}%.`},
    {id: 'd4', t: 2, name: 'Bồi Nguyên Đan', d: r => `Mở đan phương Bồi Nguyên Đan: mỗi viên vĩnh viễn +1% tốc độ tu luyện, uống tối đa ${10 * r} viên.`},
    {id: 'd5', t: 2, name: 'Hóa Độc Vi Dược', d: r => `Đan độc không còn làm đan kém đi. Cứ mỗi 10% đan độc lại cho +${r}% tốc độ tu luyện.`},
    {id: 'd6', t: 2, name: 'Đan Thương', d: r => `Bán được đan dược ở phường thị với ${[50, 65, 80][r - 1]}% giá mua.`},
    {id: 'd7', t: 3, name: 'Cửu Chuyển', d: r => `Phá Cảnh Đan cho +${20 + 8 * r}% tỷ lệ thay vì 20%, và làm lôi kiếp nhẹ thêm ${5 * r}%.`},
    {id: 'd8', t: 3, name: 'Đan Linh', d: r => `Lúc ngươi vắng mặt, lò tự luyện mỗi giờ ${2 * r} mẻ Tụ Khí Đan nếu đủ nguyên liệu.`}]},
  the: {name: 'Thể tu', motto: 'Lấy thân chứng đạo', innate: 'Sinh mệnh +25%. Hồi phục nhanh gấp đôi.', fit: 'Hợp với người muốn độ kiếp chắc tay, đánh lâu không ngại.', skills: [
    {id: 't1', t: 1, name: 'Đồng Bì Thiết Cốt', d: r => `Sinh mệnh +${10 * r}%. Yêu thú gây ít sát thương hơn ${8 * r}%.`},
    {id: 't2', t: 1, name: 'Khổ Tu', d: r => `Mở thế Khổ tu: ngừng tự hồi phục, mỗi giây hao 1% sinh mệnh, đổi lấy tu luyện nhanh thêm ${20 * r}%. Sinh mệnh dưới 30% thì tự nghỉ dưỡng sức, hồi lên 90% lại tu tiếp.`},
    {id: 't3', t: 1, name: 'Huyết Khí Như Long', d: r => `Hồi phục nhanh thêm ${50 * r}%. Mỗi trận thắng hồi ${2 * r}% sinh mệnh.`},
    {id: 't4', t: 2, name: 'Lôi Tôi Thể', d: r => `Mỗi đạo lôi kiếp ngươi từng chịu được để lại một vết lôi văn trên thân. Mỗi vết cho +${c1(0.5 * r)}% sinh mệnh và +${c1(0.3 * r)}% tốc độ tu luyện.`},
    {id: 't5', t: 2, name: 'Kim Cương Bất Hoại', d: r => `Lôi kiếp nhẹ đi ${8 * r}%. Mỗi lần độ kiếp, đòn chí mạng đầu tiên để lại cho ngươi 1% sinh mệnh.`},
    {id: 't6', t: 2, name: 'Lực Phá Thiên Quân', d: r => `Công kích +${12 * r}%.`},
    {id: 't7', t: 3, name: 'Nhục Thân Thành Thánh', d: r => `Hộ giáp càng tốt tu càng nhanh: tốc độ tu luyện tăng thêm bằng ${2 * r}% chỉ số của hộ giáp.`},
    {id: 't8', t: 3, name: 'Bất Diệt', d: r => `Thua trận vẫn còn ${[30, 45, 60][r - 1]}% sinh mệnh. Đột phá thất bại không mất sinh mệnh.`}]},
  tran: {name: 'Trận tu', motto: 'Lấy trận dưỡng đạo', innate: 'Tụ Linh Trận mỗi cấp +15% thay vì 12%. Vắng mặt tính tối đa 12 giờ thay vì 8.', fit: 'Hợp với người bận, thích để game tự chạy.', skills: [
    {id: 'r1', t: 1, name: 'Tụ Linh Đại Trận', d: r => `Lúc vắng mặt tu luyện nhanh thêm ${20 * r}%.`},
    {id: 'r2', t: 1, name: 'Khôi Lỗi Thuật', d: r => `Lúc vắng mặt, khôi lỗi tự săn ở vùng đang chọn: mỗi phút ${r} trận, miễn là yêu thú vùng đó không quá sức ngươi.`},
    {id: 'r3', t: 1, name: 'Địa Mạch Thuật', d: r => `Linh Điền và Linh Mạch +${30 * r}%. Nâng công trình rẻ hơn ${8 * r}%.`},
    {id: 'r4', t: 2, name: 'Hộ Sơn Đại Trận', d: r => `Trận pháp nuốt trọn ${r === 3 ? 2 : 1} đạo lôi kiếp đầu tiên${r >= 2 ? ', các đạo sau nhẹ đi 10%' : ''}.`},
    {id: 'r5', t: 2, name: 'Tinh Đấu Trận', d: r => `Tụ Linh Trận mỗi cấp thêm ${3 * r}% nữa.`},
    {id: 'r6', t: 2, name: 'Thuận Thiên', d: r => `Tự đột phá tiểu cảnh giới thất bại không còn hao tu vi${r >= 2 ? `, tỷ lệ +${5 * (r - 1)}%` : ''}.`},
    {id: 'r7', t: 3, name: 'Càn Khôn Na Di', d: r => `Vắng mặt tính tối đa ${12 + 4 * r} giờ.`},
    {id: 'r8', t: 3, name: 'Vạn Trận Quy Nhất', d: r => `Tốc độ tu luyện và mọi sản lượng động phủ +${6 * r}%.`}]}};

let S = null, curEv = null;
const hook = {up: null, fight: null, mis: null, rank: null, ach: null};

function fresh() {
  return {v: 1, created: false, name: '', root: null, attr: null, rerolls: 3, stage: 0, tu: 0, age: 16, lifeBonus: 0, dtUsed: 0,
    stones: 0, hpf: 1, pills: {hx: 0, tk: 0, pc: 0, dt: 0, tt: 0, bn: 0}, mats: {herb: 0, core: 0, ore: 0},
    gear: {w: null, a: null, c: null}, glv: {w: 0, a: 0, c: 0}, tech: {tier: 0, lvl: 1, name: 'Dẫn Khí Quyết'},
    cave: {tl: 0, ld: 0, lm: 0, dl: 0}, caveOpen: false, tox: 0, pcReady: false, pity: 0, insight: 0, buffs: [],
    zone: 0, zoneMax: 0, kills: {}, bossDone: {}, bossCd: 0, autoHunt: false, huntT: 0, resting: false,
    market: {t: 0, stock: {}, gear: [], tech: null}, evT: 30, evPending: false, lastEv: '', autoMinor: false, kiep: null,
    log: [], logN: 0, stat: {taps: 0, perfect: 0, fights: 0, wins: 0, fails: 0, play: 0, tk: 0, events: 0, crafted: 0, bought: 0}, flags: {}, quest: 0, qd: {}, tut: 0, path: null, sk: {}, ki: 0, kiT: 0, khotu: false, ktRest: false, loiSeen: {}, boiNguyen: 0, pupT: 0, dlT: 0, bc: {tok: 2, tokT: 0, best: 0, jade: 0, perks: {}, runs: 0, clears: 0, got: {}, offer: null, run: null}, mh: {pt: 'tu', ptT: 0, list: [], cand: null, candT: 0, seq: 0, alch: 'tk'}, pt: {ch: 3, cT: 0, main: null, lv: {}, pp: {}, sw: 0, pas: 0, n: 0, cur: null}, th: {npcs: [], order: [], news: [], t: 0, pay: 0, best: 99, got: {}, wins: 0, losses: 0, debts: [], first: false, tk: 2, tkT: 0, asc: false}, tm: {on: false, name: '', rep: 0, mem: 0, memT: 0, halls: {kinh: 0, vo: 0, dan: 0, tran: 0}, board: [], boardT: 0, log: [], done: 0}, ld: {ch: 3, cT: 0}, lt: {egg: null, b: null, ch: 3, cT: 0, cur: null, gT: 0, re: 0, asked: 0, n: 0, fed: 0, res: 0}, ck: [], st: {seen: {}, ax: {t: 0, d: 0, c: 0}, f: {}, end: null, endTxt: null, cd: 0, hacT: 0, c: {a: 0, b: 0, c: 0, bid: null, ta: 0, tb: 0, tc: 0}}, meta: {lives: 0, ends: {}, fruit: {}, clues: {}, past: [], ld: {pid: '', list: [], msg: '', w: 0, l: 0}, ach: {}, title: '', lt: null}, ascended: false, savedAt: 0, last: 0};
}
const QUEST_V02 = ['tap', 'break', 'pill', 'tech', 'hunt', 'auto', 'event', 'cave', 'field', 'boss', 'enh', 'furnace', 'market', 'lk9', 'tc', 'tech2', 'kiep'];
function fill(dst, def) {
  for (const k in def) {
    if (dst[k] === undefined) dst[k] = def[k];
    else if (def[k] && dst[k] && typeof def[k] === 'object' && typeof dst[k] === 'object' && !Array.isArray(def[k])) fill(dst[k], def[k]);
  }
  return dst;
}
function load(data) {
  S = fresh(); let noAch = false;
  if (data && typeof data === 'object' && data.v === 1) {
    try {
      const d = JSON.parse(JSON.stringify(data)); noAch = !(d.meta && d.meta.ach);
      if (!d.loiSeen) { d.loiSeen = {}; const r = stageInfo(d.stage | 0).r; for (let i = 1; i < r; i++) d.loiSeen[i] = Math.min(9, i + 2); }
      if (!d.qd) { d.qd = {}; QUEST_V02.slice(0, d.quest | 0).forEach(id => { d.qd[id] = 1; }); }   // bản 0.2 lưu mục tiêu theo số thứ tự
      S = fill(d, fresh());
    } catch (e) { S = fresh(); }
  }
  S.kiep = null; curEv = null; curSt = null;
  if (!Array.isArray(S.ck)) S.ck = [];
  if (!Array.isArray(S.meta.past)) S.meta.past = [];
  if (!S.meta.ach || typeof S.meta.ach !== 'object') S.meta.ach = {};
  if (!S.meta.ld || !Array.isArray(S.meta.ld.list)) S.meta.ld = {pid: '', list: [], msg: '', w: 0, l: 0};
  ldCache = null;
  if (S.pt.cur) { S.pt.cur = null; S.pt.ch = Math.min(3, S.pt.ch + 1); }
  if (!S.lt || typeof S.lt !== 'object') S.lt = fresh().lt;
  if (S.lt.cur) { if (S.lt.cur === 'res') S.lt.ch = Math.min(3, S.lt.ch + 1); S.lt.cur = null; }
  if (S.lt.b && !LT_KINDS[S.lt.b.k]) S.lt.b = null; if (S.lt.egg && !LT_KINDS[S.lt.egg.k]) S.lt.egg = null; if (S.meta.lt && !LT_KINDS[S.meta.lt.k]) S.meta.lt = null;   // buổi ngộ đạo bị ngắt giữa chừng: trả lại đạo tâm
  if (!Array.isArray(S.log)) S.log = [];
  if (!Array.isArray(S.buffs)) S.buffs = [];
  if (!S.market || !Array.isArray(S.market.gear)) S.market = {t: 0, stock: {}, gear: [], tech: null};
  stBackfill();
  achOld = noAch && S.created ? achBackfill() : 0;
  return S;
}
function log(x, k) { S.log.push({a: Math.floor(S.age), x, k: k || ''}); if (S.log.length > 80) S.log.splice(0, S.log.length - 80); S.logN++; }
function dump() { S.savedAt = S.last = Date.now(); return S; }

/* ----- Tạo nhân vật ----- */
function makeRoot(g) {
  if (g >= 5) return {g: 5, els: [], v: pick(['loi', 'bang', 'phong'])};
  const keys = ['kim', 'moc', 'thuy', 'hoa', 'tho'];
  for (let i = keys.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [keys[i], keys[j]] = [keys[j], keys[i]]; }
  return {g, els: keys.slice(0, ROOTS[g].n), v: null};
}
function rollChar() {
  if (S.created) return false;
  if (S.root) { if (S.rerolls <= 0) return false; S.rerolls--; }
  let x = R(), g = 0;
  for (; g < ROOTS.length - 1; g++) { x -= ROOTS[g].p; if (x < 0) break; }
  S.root = makeRoot(g);
  S.attr = {ngo: Math.min(10, ri(2, 9) + Math.min(2, metaLives())), van: ri(2, 9), cot: ri(2, 9)};   // mỗi đời đã qua để lại 1 điểm ngộ tính, tối đa 2
  return true;
}
function begin(name) {
  if (!S.root) rollChar();
  S.created = true; S.name = name || 'Vô Danh'; S.stones = 20; S.pills.hx = 2; S.last = Date.now();
  S.th.names = thNames();
  log(`Trắc linh thạch sáng lên: ${ROOTS[S.root.g].name}. Vị tu sĩ để lại một quyển Dẫn Khí Quyết rồi rời đi. Đường tu tiên của ${S.name} bắt đầu từ đây.`, 'ch');
  S.ck = []; ck('born', S.root.g, metaLives() + 1, 1);
  if (metaLives()) log(`Đời thứ ${thuW(metaLives() + 1)}. Ký ức tiền kiếp không còn, nhưng tay ngươi cầm quyển Dẫn Khí Quyết quen như cầm vật cũ: ${legacyText(metaLives())}.`, 'ch');
  if (fruit('ve')) { const L = fruitLv('ve'); S.stones += FR.veKit[L]; S.pills.tk += 1 + L; log(`Sáng ngươi lên núi, cả làng ra tiễn tới tận gốc đa, chẳng ai nói rõ được vì sao. Trong tay nải có ${FR.veKit[L]} linh thạch và ${1 + L} viên Tụ Khí Đan mà người làng góp lại.`, 'ch'); }   // đạo quả Nhân duyên
  { const fr = END_ORDER.filter(fruit).map(k => ENDS[k].fruit + (fruitLv(k) > 1 ? ' bậc ' + fruitLv(k) : '')); if (fr.length) log(`Đạo quả tiền kiếp thức tỉnh: ${fr.join(', ')}. Xem từng quả ở mục Nhân vật.`, 'ch'); }
  log('Chạm vào bức tranh đúng lúc vòng sáng nở tới vòng ngoài để thổ nạp. Trúng nhịp liên tiếp thì tu vi tăng càng nhanh.', 'tip');
}
function upRoot() { const g = Math.min(5, S.root.g + 1); S.root = g >= 5 ? {g: 5, els: [], v: pick(['loi', 'bang', 'phong'])} : {g, els: S.root.els.slice(0, ROOTS[g].n), v: null}; }

/* ----- Chỉ số ----- */
const has = k => S.root.els.includes(k);
const itemBonus = it => it.slot === 'c' ? 0.05 + 0.04 * it.rar + 0.03 * it.tier : 0.2 + 0.15 * it.rar + 0.25 * it.tier;
const gearBonus = k => S.gear[k] ? itemBonus(S.gear[k]) * (1 + 0.1 * S.glv[k]) : 0;
const techMult = () => TIER_MULT[S.tech.tier] * (1 + 0.08 * (S.tech.lvl - 1));
const techCost = () => Math.round(TECH_C0[S.tech.tier] * Math.pow(1.9, S.tech.lvl - 1));
const lifeMax = () => REALMS[stageInfo(S.stage).r].life * (ptPk('moc', 3) ? 1.15 : 1) + S.lifeBonus;
const expired = () => stageInfo(S.stage).r < 9 && S.age >= lifeMax() - 1e-6;
const bcP = id => S.bc.perks[id] | 0;   // cấp của một bí thuật
const tmH = k => S.tm.on ? (S.tm.halls[k] | 0) : 0;   // cấp một điện đường của tông môn
let duelBuff = 0;
const thOpen = () => S.stage >= 6;
const thSoul = () => thOpen() ? Math.min(fruit('dong') ? 3 : 2, S.th.npcs.filter(n => n.rel >= 60).length) : 0;   // số tri kỷ hộ đạo lúc độ kiếp, tính tối đa hai (có đạo quả Tri âm thì ba)
const ptOpen = () => S.stage >= 21;
const ptL = k => ptOpen() ? (S.pt.lv[k] | 0) * (S.pt.main === k ? 1 : 0.5) : 0;   // tầng hữu hiệu của một pháp tắc: chủ tu trọn vẹn, còn lại một nửa
const ptPk = (k, n) => ptOpen() && S.pt.main === k && (S.pt.lv[k] | 0) >= n;        // ngộ cảnh (mốc tầng 3, 6, 9) chỉ pháp tắc chủ tu mới dùng được
const sk = id => (S.path && S.sk[id]) | 0;   // bậc của một tâm pháp thuộc đạo lộ đang theo
const isP = p => S.path === p;
const tlPer = () => isP('tran') ? 0.15 + 0.03 * sk('r5') : 0.12;
const kiCap = () => isP('kiem') ? 10 + 10 * sk('k1') : 0;
const kiNow = () => Math.min(S.ki, kiCap());
const kiZone = () => { let z = 0; for (let i = 0; i < ZONES.length; i++) if (ZONES[i].st <= S.stage + 1) z = i; return z; };   // vùng hợp cảnh giới hiện tại
const kiCapAt = zi => { const t = kiZone(); return zi >= t ? kiCap() : zi === t - 1 ? Math.floor(kiCap() / 2) : 0; };   // vùng thấp hơn một bậc chỉ mài được nửa, thấp nữa thì không
const loiVan = () => { let n = 0; for (const k in S.loiSeen) n += S.loiSeen[k]; return n; };   // số đạo lôi kiếp từng chịu được, tính mọi cảnh giới
const ktOn = () => isP('the') && sk('t2') > 0 && S.khotu && !S.ktRest && !S.kiep && !S.bc.run;   // đang thật sự khổ tu (không phải đang nghỉ dưỡng sức)
function rate(off) {
  let m = Math.pow(4, stageInfo(S.stage).r) * ROOTS[S.root.g].mult * techMult() * (1 + tlPer() * S.cave.tl) * (1 + gearBonus('c'));
  for (const b of S.buffs) m *= b.mult;
  if (isP('kiem')) m *= 1 + 0.02 * kiNow();
  else if (isP('dan')) m *= (1 + 0.01 * Math.min(S.boiNguyen, 10 * sk('d4'))) * (1 + 0.01 * sk('d5') * Math.floor(S.tox / 10));
  else if (isP('the')) m *= (1 + 0.003 * sk('t4') * loiVan()) * (ktOn() && !off ? 1 + 0.2 * sk('t2') : 1) * (1 + 0.02 * sk('t7') * gearBonus('a'));
  else if (isP('tran')) m *= (1 + 0.06 * sk('r8')) * (off ? 1 + 0.2 * sk('r1') : 1);
  if (S.path) m *= 1 + 0.02 * Math.max(0, pathPoints() - pathSpent());   // đạo điểm chưa dùng không uổng
  m *= 1 + 0.03 * bcP('tu');
  if (mhOpen() && S.mh.pt === 'tu') m *= 1.15;
  m *= (1 + 0.02 * ptL('hoa') + (ptPk('hoa', 6) ? 0.06 : 0)) * (1 + 0.02 * tmH('kinh')) * (S.th.first ? 1.1 : 1);
  m *= (1 + legacy()) * (1 + frv('den')) * vanMul() * loiMul();   // di sản và đạo quả các đời trước
  if (fruit('ve')) m *= duyenMul();
  if (off && fruit('dong')) m *= 1 + 0.1 * Math.min(3, triN());   // Tri âm: lúc ngươi vắng mặt, tri kỷ thay phiên canh lò
  if (ltIs('loc')) m *= 1 + 0.18 * ltPow();   // linh lộc
  return expired() ? m * 0.7 : m;
}
function stats() {
  const P = power(S.stage), cot = 1 + 0.05 * (S.attr.cot - 5), v = S.root.v;
  let hp = 100 * P * cot * (1 + gearBonus('a')) * (has('tho') ? 1.1 : 1) * (v === 'bang' ? 1.2 : 1);
  let atk = 12 * P * cot * (1 + gearBonus('w')) * (has('kim') ? 1.1 : 1) * (v === 'loi' ? 1.15 : 1) * (expired() ? 0.8 : 1);
  let crit = 0.05 + (has('hoa') ? 0.05 : 0) + (S.gear.c ? 0.02 * S.gear.c.rar : 0), critMul = 2, taken = 1, boss = 1, first = 0;
  if (isP('kiem')) { atk *= 1.2 * (1 + 0.05 * sk('k2')) * (1 + 0.01 * kiNow()); crit += 0.06 * sk('k4'); critMul += 0.2 * sk('k4'); boss += 0.15 * sk('k6'); first = sk('k7'); }
  else if (isP('the')) { hp *= 1.25 * (1 + 0.1 * sk('t1')) * (1 + 0.005 * sk('t4') * loiVan()); atk *= 1 + 0.12 * sk('t6'); taken -= 0.08 * sk('t1'); }
  hp *= (1 + 0.05 * bcP('hp')) * (1 + 0.03 * ptL('tho')); atk *= (1 + 0.05 * bcP('atk')) * (1 + 0.03 * ptL('kim') + (ptPk('kim', 9) ? 0.1 : 0));
  if (ptPk('kim', 3)) crit += 0.04; if (ptPk('kim', 6)) critMul += 0.3; if (ptPk('tho', 3)) taken -= 0.06;
  { const q = (1 + frv('doat')) * vanMul(); hp *= q; atk *= q * loiMul(); }   // đạo quả đời trước
  { const pw = ltPow(); if (ltIs('ho')) { atk *= 1 + 0.3 * pw; crit += 0.08 * pw; } else if (ltIs('quy')) hp *= 1 + 0.3 * pw; }   // linh thú
  if (S.bc.run) { const g = mhGuard(); hp *= 1 + g; atk *= 1 + g; }   // hộ pháp theo vào bí cảnh
  atk *= 1 + duelBuff;   // khí thế lúc tỷ thí, chỉ có trong trận ấy
  return {hp, atk, crit, critMul, taken, boss, first, dodge: 0.04 + (v === 'phong' ? 0.12 : 0)};
}
function addTu(g) { S.tu = Math.min(stageInfo(S.stage).need * 2, S.tu + g); }
/* Bản 0.10: ở hai cảnh giới đầu, một nhịp chạm phải thấy được trên thanh tu vi. Một nhịp hoàn mỹ bằng 3 giây tu luyện ở Luyện Khí, 2,25 giây ở Trúc Cơ,
   từ Kim Đan trở đi 1,5 giây như các bản trước (đều nhân thêm theo chuỗi hoàn mỹ, tối đa gấp đôi). Thanh của Luyện Khí ngắn, nên ở đó mỗi nhịp trúng là vài phần trăm thanh.
   Chạm sớm hoặc trễ một chút được một phần ba chỗ ấy. Mỗi hơi thở chỉ tính một lần chạm, chạm dồn không lợi gì.
   Giữ nhịp: mỗi hơi thở có một lần chạm trúng hoặc lệch chút ít thì chuỗi giữ nhịp tăng một; bỏ lỡ một hơi hoặc chạm sai hẳn thì về không.
   Cứ đủ năm hơi liền là một lần «nhập định»: được thêm ngay hai nhịp hoàn mỹ (ở Luyện Khí và Trúc Cơ; về sau còn một nhịp). Giao diện vẽ năm chấm đếm chuỗi này. */
const TAP_SEC = [3, 2.25], TAP_BASE = 1.5, TAP_GAP = 5.2;
let tapZen = false;
function tap(kind, streak) {
  const perfect = kind === true || kind === 'perfect', near = kind === 'near', r = stageInfo(S.stage).r, M = TAP_SEC[r] || TAP_BASE;
  const now = S.stat.play, last = S.tapT == null ? -99 : S.tapT, kept = (perfect || near) && now - last >= 1.5, sb = 1 + 0.1 * Math.min(streak | 0, 10);
  let g = perfect ? rate() * M * sb * (1 + 0.03 * ptL('hoa')) : rate() * (kept ? M / 3 : 0.15);
  if (perfect && isP('kiem') && sk('k8')) { g *= 1 + 0.15 * sk('k8'); S.ki = Math.min(kiCap(), S.ki + 1); S.kiT = 0; }
  tapZen = false;
  if (kept) {
    S.combo = (now - last > TAP_GAP ? 0 : S.combo | 0) + 1; S.tapT = now;
    if (S.combo % zenN() === 0) { tapZen = true; g += rate() * (TAP_SEC[r] ? M * 2 : TAP_BASE); S.stat.zen = (S.stat.zen | 0) + 1; }
    if (S.lt.egg) S.lt.egg.w = Math.min(100, S.lt.egg.w + (perfect ? 4 : 1));
  } else if (kind === 'off') S.combo = 0;
  addTu(g); S.stat.taps++;
  if (perfect) { S.stat.perfect++; S.stat.streak = Math.max(S.stat.streak || 0, (streak | 0) + 1); }
  return g;
}
/* cho giao diện: chuỗi giữ nhịp đang ở đâu (0 tới 4 chấm), nhịp vừa rồi có phải nhập định không, đã nhập định mấy lần liền */
function tapState() { const live = S.tapT != null && S.stat.play - S.tapT <= TAP_GAP, c = live ? S.combo | 0 : 0, n = zenN(); return {combo: c, pips: c % n, n, zen: tapZen, zens: Math.floor(c / n), sec: TAP_SEC[stageInfo(S.stage).r] || TAP_BASE}; }

/* ----- Đột phá và thiên kiếp ----- */
function kiepDmg() {
  const cur = stageInfo(S.stage), n = Math.min(9, cur.r + 2);
  const q = cur.r === 8 ? 0.24 : {3: 0.3, 4: 0.3, 5: 0.28, 6: 0.27, 7: 0.26, 8: 0.25, 9: 0.24}[n];   // bản 0.10: kiếp Kim Đan nhẹ đi một phần mười (trước là 0,33). Luyện Khí và Trúc Cơ ngắn lại nên người chơi tới kiếp đầu sớm hơn chừng mười phút, hộ giáp mỏng hơn; không bù thì số đời có độ kiếp hỏng của người không đỡ được nhịp nào tăng từ 32 lên 59 trên 150. Bù ở mức này thì về 24, ngang bản 0.9
  let m = (S.root.v === 'loi' ? 0.7 : 1) * (1 - Math.min(0.3, S.pity * 0.06)) * (1 - clamp(S.insight, -20, 20) / 100);
  if (S.pcReady) m *= 0.8 - (isP('dan') ? 0.05 * sk('d7') : 0);
  if (isP('the')) m *= 1 - 0.08 * sk('t5');
  if (isP('tran') && sk('r4') >= 2) m *= 0.9;
  m *= (1 - mhGuard()) * (1 - 0.015 * ptL('tho') - (ptPk('tho', 9) ? 0.08 : 0)) * (1 - 0.01 * tmH('tran')) * (1 - 0.04 * thSoul()) * (fruit('tat') ? 0.9 : 1) * (ltIs('quy') ? 1 - 0.12 * ltPow() : 1);
  return 100 * power(S.stage) * (3.6 + 0.84 * (cur.r - 1)) * q * m;
}
/* Hệ số sát thương của một đạo lôi theo cách đỡ: 0 hụt nhịp, 1 trúng nhịp, 2 hoàn mỹ */
const blockMul = b => b === 2 ? 0.3 : b === 1 ? Math.min(isP('kiem') && sk('k5') ? [0.5, 0.42, 0.35][sk('k5') - 1] : 0.6, ptPk('tho', 6) ? 0.5 : 0.6) : 1.25;
const surgeBonus = res => res.reduce((a, x) => a + (x === 2 ? 0.06 : x === 1 ? 0.04 : 0) + (x > 0 && ptPk('hoa', 3) ? 0.01 : 0), 0);   // tỷ lệ thêm nhờ xung quan
function breakInfo(auto) {
  const cur = stageInfo(S.stage), nx = stageInfo(S.stage + 1), major = nx.r !== cur.r;
  const o = {major, ready: S.tu >= cur.need, type: 'minor', chance: 0.9, strikes: 0, per: 0, good: 0, miss: 0, absorb: 0, next: stageName(S.stage + 1)};
  if (major && nx.r >= 2) {
    const per = kiepDmg() / stats().hp;
    o.type = 'kiep'; o.strikes = Math.min(9, nx.r + 1); o.per = per;
    if (fruit('tat')) { o.full = o.strikes; o.strikes = Math.ceil(o.strikes / 2); }   // Vô lộ: trời chỉ còn giáng một nửa số đạo lôi
    o.guard = ltGuardOk() ? S.lt.b.name : ''; o.good = per * blockMul(1); o.miss = per * blockMul(0); o.absorb = isP('tran') && sk('r4') ? (sk('r4') === 3 ? 2 : 1) : 0;
    return o;
  }
  if (major) { o.type = 'major'; o.chance = 0.6; }
  if (S.stage === 0) o.chance = 1;
  o.chance += 0.02 * (S.attr.ngo - 5) + 0.08 * S.pity;
  if (!auto) o.chance += (S.pcReady ? 0.2 + (isP('dan') ? 0.08 * sk('d7') : 0) : 0) + S.insight / 100;
  else if (isP('tran') && sk('r6') >= 2) o.chance += 0.05 * (sk('r6') - 1);
  o.chance = clamp(o.chance, 0.05, 1);
  if (S.stage <= 2 && !major) o.chance = 1;   // bản 0.10: ba lần đột phá đầu đời không bao giờ hỏng, người mới cần thấy vòng lặp chạy trọn trước đã
  if (!major && fruit('den')) { o.chance = 1; o.sure = true; }   // Tĩnh tâm: tiểu cảnh giới không còn thất bại, cũng không cần xung quan
  return o;
}
function advance() {
  const cur = stageInfo(S.stage), left = S.tu - cur.need;
  S.stage++;
  const nx = stageInfo(S.stage), major = nx.r !== cur.r, nm = stageName(S.stage);
  S.tu = clamp(left, 0, nx.need * 0.5); S.pity = 0;
  if (ptPk('hoa', 9)) { S.buffs = S.buffs.filter(b => b.name !== 'Dư hỏa'); S.buffs.push({name: 'Dư hỏa', mult: 1.2, left: 300}); }
  if (major) {
    S.dtUsed = 0; S.hpf = 1;
    if (nx.r === 9) S.ascended = true;
    log(CHAPTER[nx.r], 'ch');
    { const f = S.st.f, fails = f.kf | 0, late = nx.r < 9 && S.age >= (REALMS[cur.r].life + S.lifeBonus) * 0.9, early = nx.r < 9 && !f.early && S.age < REALMS[cur.r].life * 0.45; f.kf = 0; if (early) f.early = 1; ck('realm', nx.r, late ? 2 : early ? 1 : 0, fails); }   // «sớm hơn người thường» chỉ chép một lần mỗi đời
    if (nx.r < 9 && S.age < REALMS[cur.r].life * 0.45) log(`Mới ${Math.floor(S.age)} tuổi đã bước vào ${nm.realm}. Thiên kiêu một đời cũng chỉ đến thế.`, 'up');
  } else log(`Đột phá thành công: ${nm.full}.`, 'up');
  let lamp = null;
  if (major && nx.r < 9 && fruit('van')) {   // Vạn đăng: bậc đá mới trả lại hạt lửa mà một tiền kiếp gửi ở đó
    const past = S.meta.past, who = past.length ? past[(nx.r - 1) % past.length].name || '' : '', tu = rate() * 180, gear = giveGear(genGear(nx.r, 2, 0.05));
    addTu(tu); lamp = {who, tu, gear};
    log(`Ở bậc đá đầu tiên của ${nm.realm} có một hạt lửa đang chờ${who ? `, do ${who} của một đời trước gửi lại` : ''}. Tu vi +${fmt(tu)}. ${gear}`, 'up');
  }
  if (S.stage === 1) log('Đã có sức tự vệ. Mục Lịch luyện mở: xuống núi săn yêu thú lấy linh thạch và nguyên liệu.', 'tip');
  if (S.stage === 3) { S.caveOpen = true; log('Sau thác nước có một hang đá kín gió, ngươi dọn vào làm động phủ. Mục Động phủ mở.', 'tip'); }
  if (S.stage === 5) { restock(); log('Dưới chân núi có phường thị của tán tu, họp quanh năm. Mục Phường thị mở.', 'tip'); }
  if (S.stage === 6) log(Array.isArray(S.th.names) ? 'Mười hai cái tên khắc trên bậc đá đầu tiên, ngươi gặp lại đủ cả trên một tấm bảng dựng giữa lưng núi: Thiên Kiêu Bảng. Tên ngươi nằm cuối bảng. Mục Nhân vật có thêm Thiên Kiêu Bảng.' : 'Tên ngươi đã được khắc vào cuối Thiên Kiêu Bảng, bên dưới mười hai người cùng lứa. Mục Nhân vật có thêm Thiên Kiêu Bảng.', 'tip');
  if (S.stage === 29) log('Hợp Thể rồi, danh ngươi đủ vang để khai tông lập phái. Mục Động phủ có thêm Tông môn.', 'tip');
  if (S.stage === 21) log('Hóa Thần rồi, thần thức ngươi chạm được vào pháp tắc của thiên địa. Mục Nhân vật có thêm Pháp tắc.', 'tip');
  if (S.stage === 17) log('Nguyên Anh đã thành, có thể xuất khiếu làm phân thân. Danh tiếng ngươi cũng đủ để người ta tìm tới bái sư. Mục Động phủ có thêm Môn hạ.', 'tip');
  if (S.stage === 13) log('Kim Đan đã kết, thần thức ngươi chạm tới những bí cảnh ẩn trong thiên địa. Mục Lịch luyện có thêm Bí cảnh.', 'tip');
  if (S.stage === LT_AT && !S.lt.b && !S.lt.egg && !ltOld()) log('Sau một trận mưa lớn, trong hốc đá sau động phủ có ba quả trứng linh thú bị nước cuốn tới. Linh khí của ngươi chỉ đủ sưởi một quả. Mục Động phủ có thêm Linh thú.', 'tip');
  if (S.stage === 9 && !S.path) log('Đạo cơ đã thành. Đã tới lúc chọn đạo lộ của riêng ngươi: Kiếm, Đan, Thể hay Trận.', 'tip');
  return {major, r: nx.r, name: nm, lamp};
}
function tryBreak(auto, bonus) {   // bonus: phần tỷ lệ cộng thêm nhờ xung quan đúng nhịp
  const b = breakInfo(auto);
  if (!b.ready || b.type === 'kiep' || (auto && b.major)) return null;
  const ok = R() < Math.min(1, b.chance + (bonus || 0));
  if (!auto && !b.sure) { S.pcReady = false; S.insight = 0; }   // đã chắc thành (Tĩnh tâm) thì không uổng viên Phá Cảnh Đan đã uống, minh ngộ cũng để dành cho lần cần tới
  if (ok) return Object.assign({ok: true}, advance());
  if (!(auto && isP('tran') && sk('r6'))) S.tu = Math.max(0, S.tu - 0.25 * stageInfo(S.stage).need);
  if (!(isP('the') && sk('t8'))) S.hpf = Math.max(0.1, S.hpf - 0.3);
  S.pity++; S.stat.fails++; if (b.major) stFail(b.next.realm, false);
  log(`Đột phá ${b.next.full} thất bại, chân khí phản phệ. Lần sau sẽ dễ hơn.`, 'bad');
  return {ok: false, major: b.major};
}
function kiepStart() {
  const b = breakInfo();
  if (!b.ready || b.type !== 'kiep' || S.kiep || S.bc.run) return null;
  S.kiep = {i: 0, n: b.strikes, full: b.full || 0, dmg: kiepDmg(), pill: false, absorb: b.absorb, saved: isP('the') && sk('t5') ? 1 : 0, r: stageInfo(S.stage).r};
  S.pcReady = false; S.insight = 0;
  return S.kiep;
}
function kiepStrike(block) {   // block: 0 hụt nhịp, 1 trúng nhịp, 2 hoàn mỹ
  const k = S.kiep; if (!k) return null;
  block = block | 0; let f = blockMul(block), note = ''; k.perf = (k.perf || 0) + (block === 2 ? 1 : 0);
  if (k.absorb > 0) { k.absorb--; f = 0; note = 'tran'; }
  else if (block === 0 && !k.lt && ltGuardOk()) {   // hụt nhịp: linh thú lao ra đỡ thay, mỗi kiếp một lần, rồi phải dưỡng thương
    const b = S.lt.b; k.lt = 1; f *= b.k === 'quy' ? 0.15 : 0.45; note = 'lt';
    if (!S.st.f.ltg) { S.st.f.ltg = 1; ck('ltg', b.name); }
  }
  S.hpf -= k.dmg * f * rf(0.9, 1.1) / stats().hp; k.i++; k.pill = false;
  if (note === 'lt') { const b = S.lt.b; b.hurt = b.k === 'quy' ? 240 : 480; ltBond(3); }   // đỡ xong mới gục: nó dưỡng thương một lúc, và thân với ngươi hơn
  if (S.hpf <= 0 && k.saved) { k.saved = 0; S.hpf = 0.01; note = 'kimcuong'; }
  if (S.hpf <= 0) {
    S.hpf = 0.1; S.kiep = null; S.tu = Math.max(0, S.tu - 0.3 * stageInfo(S.stage).need); S.pity++; S.stat.fails++; stFail(stageName(S.stage + 1).realm, true);
    log(`Độ kiếp thất bại ở đạo lôi thứ ${k.i}. Kinh mạch tổn thương, tu vi hao hụt ba phần.`, 'bad');
    return {dead: true, i: k.i, n: k.n, block, note};
  }
  if (block === 2 && isP('kiem') && sk('k5')) S.hpf = Math.min(1, S.hpf + 0.03 * sk('k5'));
  { const seen = k.full ? Math.min(k.full, k.i * 2) : k.i; if (f > 0 && seen > (S.loiSeen[k.r] || 0)) S.loiSeen[k.r] = seen; }   // lôi văn: ghi lại cho mọi người, chỉ Thể tu dùng được. Có Vô lộ thì mỗi đạo tính bằng hai, kẻo Thể tu thiệt vì kiếp ngắn lại
  if (k.i >= k.n) { S.stat.kiep = (S.stat.kiep || 0) + 1; if ((k.perf || 0) >= k.n) S.stat.kiepP = 1; S.kiep = null; tmRep(150); const adv = advance(), an = loiAn(); if (an && !S.ascended) log(`Lôi kiếp tan, một tia còn nán lại trong kinh mạch: lôi ấn thứ ${an}. Tu luyện và công kích +${Math.round(100 * frv('tat') * an)}% tới hết đời này.`, 'up'); return {done: true, i: k.i, n: k.n, block, note, adv, an, anPct: frv('tat') * an}; }
  return {i: k.i, n: k.n, block, note};
}

/* ----- Đạo lộ ----- */
const pathPoints = () => S.stage < 9 ? 0 : S.stage - 8 + stageInfo(S.stage).r - 1;
const pathSpent = () => Object.keys(S.sk).reduce((a, k) => a + S.sk[k], 0);
const pathSwitchCost = () => Math.round(150 * econ(S.stage));
const respecCost = () => Math.round(30 * econ(S.stage));
function choosePath(p) {
  if (!PATHS[p] || S.stage < 9 || S.path === p) return false;
  if (S.path) { const c = pathSwitchCost(); if (S.stones < c) return false; S.stones -= c; }
  ck('path', PATHS[p].name, S.path ? PATHS[S.path].name : '');
  S.path = p; S.sk = {}; S.khotu = false; S.ktRest = false; S.ki = 0; S.kiT = 0;
  log(`Ngươi bước lên con đường ${PATHS[p].name}: ${PATHS[p].motto.toLowerCase()}.`, 'ch');
  return true;
}
function learn(id) {
  if (!S.path) return false;
  const s = PATHS[S.path].skills.find(x => x.id === id), r = sk(id);
  if (!s || r >= 3 || stageInfo(S.stage).r < s.t || pathPoints() - pathSpent() < 1) return false;
  S.sk[id] = r + 1; return true;
}
function respec() { const c = respecCost(); if (!S.path || !pathSpent() || S.stones < c) return false; S.stones -= c; S.sk = {}; S.khotu = false; S.ktRest = false; S.ki = kiNow(); return true; }
function toggleKhoTu() { if (!isP('the') || !sk('t2')) return false; S.khotu = !S.khotu; S.ktRest = S.khotu && S.hpf < 0.3; return true; }
function pathInfo() {
  if (!S.path) return null;
  const P = PATHS[S.path], r = stageInfo(S.stage).r, free = pathPoints() - pathSpent();
  return {id: S.path, name: P.name, motto: P.motto, innate: P.innate, more: P.more || '', total: pathPoints(), free, maxed: P.skills.every(x => sk(x.id) >= 3), respec: respecCost(), swap: pathSwitchCost(), spent: pathSpent(),
    skills: P.skills.map(s => { const k = sk(s.id); return {id: s.id, name: s.name, t: s.t, rank: k, now: k ? s.d(k) : '', next: k < 3 ? s.d(k + 1) : '', locked: r < s.t, can: k < 3 && r >= s.t && free > 0}; })};
}

/* ----- Pháp bảo, công pháp ----- */
const tierNow = () => Math.min(8, stageInfo(S.stage).r);
const gearLabel = it => `${it.name} (${RAR[it.rar]} phẩm, bậc ${it.tier + 1})`;
const itemValue = it => Math.round(econ(TIER_ST[it.tier]) * (3 + 4 * it.rar));
const gearPrice = it => itemValue(it) * 6;
function genGear(tier, minRar, bonus, slot) {
  slot = slot || pick(['w', 'a', 'c']);
  const x = R() - 0.02 * (S.attr.van - 5) - (bonus || 0);
  const rar = Math.max(minRar || 0, x < 0.02 ? 4 : x < 0.08 ? 3 : x < 0.25 ? 2 : x < 0.6 ? 1 : 0);
  return {slot, tier: clamp(tier, 0, 8), rar, name: pick(GPRE[rar]) + ' ' + pick(GTYPE[slot])};
}
function giveGear(it) {
  const cur = S.gear[it.slot];
  if (!cur || itemBonus(it) > itemBonus(cur)) {
    S.gear[it.slot] = it;
    if (!cur) return `${gearLabel(it)}: lập tức trang bị.`;
    const v = itemValue(cur); S.stones += v;
    return `${gearLabel(it)}: mạnh hơn đồ đang dùng nên trang bị ngay, bán ${cur.name} được ${fmt(v)} linh thạch.`;
  }
  const v = itemValue(it); S.stones += v;
  return `${gearLabel(it)}: không bằng đồ đang dùng, bán được ${fmt(v)} linh thạch.`;
}
function enhCost(k) { const it = S.gear[k], L = S.glv[k]; return {stones: Math.round(econ(TIER_ST[it ? it.tier : 0]) * 8 * Math.pow(1.7, L)), ore: 1 + Math.floor(L / 2)}; }
function enhance(k) {
  if (!S.gear[k] || S.glv[k] >= 9) return false;
  const c = enhCost(k); if (S.stones < c.stones || S.mats.ore < c.ore) return false;
  S.stones -= c.stones; S.mats.ore -= c.ore; S.glv[k]++; return true;
}
function learnTech(tier) { S.tech = {tier, lvl: Math.max(1, Math.floor(S.tech.lvl / 2)), name: pick(TECH_NAMES[tier])}; }
function techUp() { const c = techCost(); if (S.tech.lvl >= 9 || S.stones < c) return false; S.stones -= c; S.tech.lvl++; return true; }

/* ----- Chiến đấu ----- */
function enemy(kind, zi) {
  const z = ZONES[zi], P = power(z.st) * z.ge;
  if (kind === 'boss') return {name: z.boss, hp: 200 * P, atk: 9 * P, boss: true, type: z.ty[3]};
  const i = Math.floor(R() * z.mobs.length);
  if (kind === 'elite') return {name: z.mobs[i] + ' tinh anh', hp: 110 * P, atk: 8 * P, type: z.ty[i]};
  const v = rf(0.9, 1.1); return {name: z.mobs[i], hp: 50 * P * v, atk: 5 * P * v, type: z.ty[i]};
}
function duel(e) {
  const ps = stats(), start = S.hpf, am = e.boss ? ps.boss : 1, lt = ltHelp(), pw = lt ? ltPow() : 0, tk = ps.taken * (lt && lt.k === 'quy' ? 1 - (0.06 + 0.14 * pw) : 1);
  const fire = fireOf(e.boss, e.pvp);
  let php = S.hpf * ps.hp, ehp = e.hp * (1 - fire) - ps.first * ps.atk * am - (lt && lt.k === 'ho' ? ps.atk * am * (0.2 + 0.6 * pw) : 0);   // tiên hỏa thiêu trước, linh hồ cắn trước một đòn, linh quy gánh bớt sát thương
  for (let i = 0; i < 80 && php > 0 && ehp > 0; i++) {
    let d = ps.atk * am * rf(0.85, 1.15); if (R() < ps.crit) d *= ps.critMul;
    ehp -= d; if (ehp <= 0) break;
    if (R() >= ps.dodge) php -= e.atk * tk * rf(0.85, 1.15);
  }
  const win = ehp <= 0 && php > 0, keep = isP('the') && sk('t8') ? [0.3, 0.45, 0.6][sk('t8') - 1] : 0.05;
  S.hpf = win ? Math.max(0.01, php / ps.hp) : Math.max(0.05, Math.min(start, keep));
  if (win && lt && lt.k === 'loc') S.hpf = Math.min(1, S.hpf + 0.01 + 0.03 * pw);   // linh lộc liếm lành
  S.stat.fights++; if (win) S.stat.wins++;
  return {win, lost: start - S.hpf, lt: lt ? lt.k : '', fire};
}
function threatOf(hp0, atk0, boss, pvp) {   // ước lượng phần sinh mệnh sẽ mất khi đánh một kẻ địch
  const ps = stats(), am = boss ? ps.boss : 1, hp = hp0 * (1 - fireOf(boss, pvp)) - ps.first * ps.atk * am, atk = atk0 * ps.taken;
  return Math.max(0, Math.ceil(hp / (ps.atk * am * (1 + ps.crit * (ps.critMul - 1)))) - 1) * atk * (1 - ps.dodge) / ps.hp;
}
function threat(kind, zi) { const z = ZONES[zi == null ? S.zone : zi], P = power(z.st) * z.ge, boss = kind === 'boss'; return threatOf(boss ? 200 * P : 50 * P, boss ? 9 * P : 5 * P, boss); }
function hunt(kind) {
  if (S.kiep) return null;
  if (S.bc.run) return {err: 'Ngươi đang ở trong bí cảnh. Ra khỏi đó rồi hãy đi săn.'};
  if (S.hpf < 0.1) return {err: 'Ngươi đang trọng thương. Hãy dưỡng thương một lát hoặc uống Hồi Xuân Đan.'};
  const zi = S.zone, z = ZONES[zi], boss = kind === 'boss';
  if (boss && ((!S.bossDone[zi] && (S.kills[zi] || 0) < BOSS_KILLS) || S.bossCd > 0)) return {err: 'Thủ lĩnh chưa xuất hiện.'};
  const e = enemy(boss ? 'boss' : 'mob', zi), r = duel(e), ec = econ(z.st), loot = [];
  const out = {win: r.win, name: e.name, boss, lost: r.lost, loot, type: e.type, zone: zi, lt: r.lt, fire: r.fire};
  if (r.lt) { if (r.win) ltAddXp(boss ? 4 : 0.3); else if (boss) { S.lt.b.hurt = 180; out.ltHurt = 1; log(`${S.lt.b.name} bị ${e.name} hất văng, phải dưỡng thương một lúc.`, 'bad'); } }
  if (!r.win) { S.resting = true; if (isP('kiem')) S.ki = Math.floor(kiNow() * (sk('k3') ? [0.6, 0.7, 0.8][sk('k3') - 1] : 0.5)); log(`Thua ${e.name} ở ${z.name}, ngươi trọng thương rút lui.`, 'bad'); return out; }
  if (isP('kiem')) {   // lấy chiến dưỡng đạo: thắng yêu thú ngang sức thì Kiếm ý dày thêm
    const cz = kiCapAt(zi);
    if (cz > 0 && S.ki <= cz) { const k0 = S.ki; S.ki = Math.min(cz, S.ki + (boss ? 3 : 1)); S.kiT = 0; if (S.ki > k0) out.ki = S.ki; }
  }
  if (isP('the') && sk('t3')) S.hpf = Math.min(1, S.hpf + 0.02 * sk('t3'));
  if (boss) {
    const first = !S.bossDone[zi]; S.bossCd = isP('kiem') && sk('k6') ? [45, 30, 20][sk('k6') - 1] : 60;
    const st = Math.round(ec * (first ? 25 : 8)); S.stones += st; loot.push(`+${fmt(st)} linh thạch`);
    S.mats.core += first ? 3 : 1; loot.push(`+${first ? 3 : 1} yêu đan`);
    if (first || R() < 0.4) loot.push(giveGear(genGear(stageInfo(z.st).r, first ? 2 : 1, 0.05)));
    if (first) {
      S.bossDone[zi] = 1; tmRep(25); ck('boss', e.name, z.name); if (r.lt) ltBond(1);
      if (zi + 1 < ZONES.length) { S.zoneMax = Math.max(S.zoneMax, zi + 1); out.unlocked = ZONES[zi + 1].name; }
      if (z.tech != null && z.tech > S.tech.tier) { learnTech(z.tech); out.tech = S.tech.name; loot.push(`Trong hang ổ của nó có ngọc giản ${S.tech.name} (${TIERS[S.tech.tier]} phẩm)`); }
      log(`Hạ ${e.name}, thủ lĩnh ${z.name}! ${loot.join(' · ')}`, 'up');
    }
    return out;
  }
  S.kills[zi] = (S.kills[zi] || 0) + 1;
  const st = Math.round(ec * rf(0.8, 1.2)), dm = isP('dan') ? 1 + 0.2 * sk('d3') : 1; S.stones += st; loot.push(`+${fmt(st)} linh thạch`);
  const h = R() < 0.1 * dm ? 2 : R() < (has('moc') ? 0.5 : 0.4) * dm ? 1 : 0;
  if (h) { S.mats.herb += h; loot.push(`+${h} linh thảo`); }
  if (R() < 0.18 * dm) { S.mats.core++; loot.push('+1 yêu đan'); }
  if (R() < 0.12) { S.mats.ore++; loot.push('+1 khoáng thạch'); }
  if (R() < 0.05 + 0.005 * (S.attr.van - 5)) { const s = giveGear(genGear(stageInfo(z.st).r)); loot.push(s); log('Yêu thú rơi ra ' + s, 'loot'); }
  if (S.kills[zi] === BOSS_KILLS && !S.bossDone[zi]) log(`Mùi máu dụ ${z.boss} rời hang. Có thể khiêu chiến thủ lĩnh ${z.name}.`, 'tip');
  return out;
}
function puppet(sum) {   // khôi lỗi của Trận tu săn hộ lúc vắng mặt: không hao sinh mệnh, không rơi pháp bảo
  const zi = S.zone, z = ZONES[zi]; if (threat('mob', zi) >= 0.45) return;
  const st = Math.round(econ(z.st) * rf(0.8, 1.2)); S.stones += st; sum.stones += st; sum.fights = (sum.fights || 0) + 1;
  S.kills[zi] = (S.kills[zi] || 0) + 1; S.stat.fights++; S.stat.wins++;
  if (R() < 0.45) { S.mats.herb++; sum.herb++; } if (R() < 0.18) S.mats.core++; if (R() < 0.12) S.mats.ore++;
}

/* ----- Đan dược, động phủ, phường thị ----- */
function usePill(id) {
  if (!(S.pills[id] > 0)) return {err: 'Không còn viên nào.'};
  const th = has('thuy') ? 1.1 : 1, dan = isP('dan'), res = {};
  if (id === 'hx') {
    if (S.hpf >= 0.999) return {err: 'Sinh mệnh đang đầy.'};
    if (S.kiep) { if (S.kiep.pill) return {err: 'Dược lực chưa kịp tan, chờ qua đạo lôi kế tiếp.'}; S.kiep.pill = true; }
    if (S.bc.run) { if (S.bc.run.hx >= BC_HX) return {err: `Mỗi chuyến bí cảnh chỉ kịp uống ${BC_HX} viên Hồi Xuân Đan.`}; S.bc.run.hx++; }
    S.hpf = Math.min(1, S.hpf + (0.5 + (dan ? 0.1 * sk('d2') : 0) + (ptPk('moc', 6) ? 0.15 : 0)) * th); if (S.hpf >= 0.35) S.resting = false;
  }
  else if (S.kiep) return {err: 'Giữa thiên kiếp chỉ kịp uống Hồi Xuân Đan.'};
  else if (id === 'tk') {
    if (S.tox >= 90) return {err: 'Đan độc quá nặng, chờ tan bớt rồi hãy uống.'};
    const g = rate() * 60 * (dan ? 1 + 0.1 * sk('d2') : 1) * (dan && sk('d5') ? 1 : 1 - S.tox / 100) * th * (1 + 0.03 * ptL('thuy') + (ptPk('thuy', 9) ? 0.15 : 0));
    addTu(g); if (!(ptPk('thuy', 6) && R() < 0.2)) S.tox = Math.min(100, S.tox + 12); S.stat.tk++; res.text = `Tụ Khí Đan hóa thành dòng ấm: tu vi +${fmt(g)}.`;
  } else if (id === 'pc') { if (S.pcReady) return {err: 'Dược lực Phá Cảnh Đan vẫn còn, chưa cần uống thêm.'}; S.pcReady = true; res.text = 'Dược lực Phá Cảnh Đan lắng trong kinh mạch, chờ lần đột phá kế tiếp.'; }
  else if (id === 'dt') {
    const r = stageInfo(S.stage).r;
    if (r >= 9) return {err: 'Tiên nhân thọ cùng trời đất.'};
    if (S.dtUsed >= 3) return {err: 'Cảnh giới này đã uống đủ 3 viên, thêm nữa cũng vô ích.'};
    const y = Math.round(REALMS[r].life * 0.1); S.lifeBonus += y; S.dtUsed++; res.text = `Thọ nguyên +${y} năm.`;
  } else if (id === 'tt') {
    if (S.root.g >= 5) return {err: 'Linh căn đã tới cực hạn.'};
    upRoot(); res.text = `Tạp chất trong linh căn bị gột đi một tầng: ${ROOTS[S.root.g].name}.`; log(res.text, 'up');
  } else if (id === 'bn') {
    if (!dan || !sk('d4')) return {err: 'Chỉ Đan tu đã học Bồi Nguyên Đan mới hóa giải nổi dược lực này.'};
    if (S.boiNguyen >= 10 * sk('d4')) return {err: `Đã uống đủ ${10 * sk('d4')} viên. Nâng tâm pháp Bồi Nguyên Đan để uống thêm.`};
    S.boiNguyen++; res.text = `Căn cơ dày thêm một phần: tốc độ tu luyện vĩnh viễn +1% (${S.boiNguyen}/${10 * sk('d4')}).`;
  }
  S.pills[id]--; return res;
}
/* Sản lượng động phủ mỗi phút, đã tính linh căn và đạo lộ */
const yieldMul = () => isP('tran') ? (1 + 0.3 * sk('r3')) * (1 + 0.06 * sk('r8')) : 1;
const ldRate = L => 0.4 * L * (has('moc') ? 1.25 : 1) * (isP('dan') ? 1 + 0.4 * sk('d3') : 1) * yieldMul() * (1 + 0.05 * ptL('moc'));
const lmRate = L => 0.6 * L * econ(S.stage) * yieldMul();
const CAVE = {
  tl: {name: 'Tụ Linh Trận', c0: 40, g: 1.6, desc: L => `tu luyện +${Math.round(tlPer() * 100 * L)}%`},
  ld: {name: 'Linh Điền', c0: 60, g: 1.7, desc: L => `${fmt(ldRate(L))} linh thảo mỗi phút`},
  lm: {name: 'Linh Mạch', c0: 100, g: 1.75, desc: L => `${fmt(lmRate(L))} linh thạch mỗi phút`},
  dl: {name: 'Đan Lô', c0: 150, g: 2.2, max: 10, desc: L => L ? `thành đan ${Math.round(alchChance(L) * 100)}%` : 'chưa dựng'}};
const caveCost = k => Math.round(CAVE[k].c0 * Math.pow(CAVE[k].g, S.cave[k]) * (isP('tran') ? 1 - 0.08 * sk('r3') : 1));
function caveUp(k) { const c = caveCost(k); if (S.stones < c || (CAVE[k].max && S.cave[k] >= CAVE[k].max)) return false; S.stones -= c; S.cave[k]++; return true; }
function alchChance(L) { if (fruit('doat')) return 1;   /* Tiên hỏa: lò không còn hỏng mẻ */
  return Math.min(0.95, 0.6 + 0.05 * (L == null ? S.cave.dl : L) + (has('hoa') ? 0.1 : 0) + (isP('dan') ? 0.1 + 0.05 * sk('d1') : 0) + (ptPk('thuy', 3) ? 0.06 : 0) + 0.01 * tmH('dan')); }
function craft(id, quiet) {
  const rc = RECIPES.find(x => x.id === id);
  if (!rc || S.cave.dl < rc.lv || (rc.need && !sk(rc.need))) return {ok: false, text: 'Chưa luyện được đan này.'};
  if (S.mats.herb < rc.herb || S.mats.core < rc.core) return {ok: false, text: 'Thiếu nguyên liệu.'};
  S.mats.herb -= rc.herb; S.mats.core -= rc.core;
  if (R() >= alchChance()) return {ok: false, text: 'Lửa quá tay, cả mẻ thành tro.'};
  const two = isP('dan') && R() < 0.15 * sk('d1'); S.pills[id] += two ? 2 : 1; if (!quiet) S.stat.crafted++;
  return {ok: true, n: two ? 2 : 1, text: two ? `Mở lò: song đan! Hai viên ${PILLS[id].name}.` : `Mở lò: một viên ${PILLS[id].name} tròn trịa.`};
}
function restock() {
  const nt = S.tech.tier + 1;
  S.market = {t: 300, stock: {hx: 5, tk: 3, pc: 1, dt: R() < 0.35 ? 1 : 0, tt: R() < 0.06 ? 1 : 0}, gear: [genGear(tierNow(), 0, 0.05), genGear(tierNow(), 0, 0.05)],
    tech: nt <= 4 && S.stage >= TECH_ST[nt] - 4 && R() < 0.15 ? nt : null};
}
const price = id => Math.round(PILLS[id].price * econ(S.stage));
const techPrice = t => Math.round(300 * econ(TECH_ST[t]));
function buy(id) { const p = price(id); if (!(S.market.stock[id] > 0) || S.stones < p) return false; S.stones -= p; S.market.stock[id]--; S.pills[id]++; S.stat.bought++; return true; }
function buyGear(i) {
  const it = S.market.gear[i]; if (!it) return '';
  const cur = S.gear[it.slot], p = gearPrice(it);
  if (S.stones < p || (cur && itemBonus(it) <= itemBonus(cur))) return '';
  S.stones -= p; S.market.gear.splice(i, 1); S.stat.bought++; return giveGear(it);
}
function buyTech() { const t = S.market.tech; if (t == null || t <= S.tech.tier || S.stones < techPrice(t)) return false; S.stones -= techPrice(t); learnTech(t); S.market.tech = null; S.stat.bought++; return true; }
const sellPrice = id => isP('dan') && sk('d6') && PILLS[id].price ? Math.round(price(id) * [0.5, 0.65, 0.8][sk('d6') - 1]) : 0;
function sell(id) { const p = sellPrice(id); if (!p || !(S.pills[id] > 0)) return false; S.pills[id]--; S.stones += p; return true; }

/* ----- Bí cảnh (mở ở Kim Đan): mỗi chuyến xuống từng tầng, mỗi tầng chọn một cửa. Càng sâu càng lời; gục thì rơi nửa đồ đang mang ----- */
const BC_FLOORS = 9, BC_TOK = 900, BC_HX = 2, BC_COST = [3, 6, 12, 20, 30], BC_MILE = {3: 3, 6: 6, 9: 12};
const BC_THEMES = {
  kiem: {name: 'Kiếm Trủng', desc: 'Mộ kiếm của một kiếm tiên. Nhiều kẻ canh giữ, pháp bảo dễ rơi.', ty: 'g', mobs: ['Kiếm Linh', 'Thủ Mộ Khôi Lỗi', 'Oán Kiếm Hồn'], boss: 'Kiếm Trủng Chi Chủ', w: {thu: 1.5, tinh: 1.5, ruong: 0.8}, gear: 2.5},
  duoc: {name: 'Dược Viên Thượng Cổ', desc: 'Vườn thuốc bỏ hoang vạn năm. Nhiều linh thảo, yêu đan và đan dược, lắm cấm chế.', ty: 'i', mobs: ['Thực Nhân Hoa', 'Độc Phong', 'Mộc Yêu'], boss: 'Vạn Niên Dược Vương', w: {cam: 1.4, thu: 0.8}, herb: 2.5, pill: 2},
  loi: {name: 'Lôi Trì', desc: 'Hồ sét sót lại sau một trận thiên kiếp. Cấm chế đau hơn, nhưng ngộ được nhiều tu vi.', ty: 's', mobs: ['Lôi Thú', 'Điện Xà', 'Lôi Linh'], boss: 'Lôi Trì Giao Long', w: {cam: 1.5, bia: 2, tuyen: 0.6}, tu: 2, dmg: 1.2},
  kho: {name: 'Cổ Tu Động Phủ', desc: 'Động phủ của một cổ tu đã tọa hóa. Nhiều rương báu và cổ ngọc, cũng nhiều rương giả.', ty: 't', mobs: ['Thạch Tượng Canh Gác', 'Trận Linh', 'Thi Khôi'], boss: 'Tàn Hồn Cổ Tu', w: {ruong: 1.7}, stones: 1.8, jade: 1.6, mimic: 0.3}};
const BC_DOORS = {
  thu: {name: 'Yêu khí', hint: 'Có kẻ canh giữ. Thắng thì lấy được thứ nó giữ.', w: 34},
  tinh: {name: 'Sát khí nặng', hint: 'Kẻ canh giữ tinh anh: khó hơn, lời hơn, chắc chắn có cổ ngọc.', w: 9, min: 4},
  ruong: {name: 'Bảo quang', hint: 'Rương báu. Thỉnh thoảng là rương giả.', w: 22},
  cam: {name: 'Cấm chế', hint: 'Phá bằng nhịp chạm: trúng càng nhiều nhịp thì lời càng nhiều, đau càng ít.', w: 20},
  tuyen: {name: 'Linh tuyền', hint: 'Suối linh khí, hồi 35% sinh mệnh.', w: 10},
  bia: {name: 'Cổ bia', hint: 'Cảm ngộ của tiền nhân: được tu vi và minh ngộ, không mất gì.', w: 8, min: 2}};
const BC_PERKS = {
  tu: {name: 'Ngộ Đạo Tâm Đắc', d: L => `Tốc độ tu luyện +${3 * L}%`},
  atk: {name: 'Sát Phạt Quyết', d: L => `Công kích +${5 * L}%`},
  hp: {name: 'Hộ Thể Chân Ngôn', d: L => `Sinh mệnh +${5 * L}%`},
  loot: {name: 'Tầm Bảo Thuật', d: L => `Chiến lợi phẩm bí cảnh +${8 * L}%`},
  eye: {name: 'Thiên Nhãn', d: L => `Nhìn thấu ${20 * L}% số cửa bị sương che${L >= 3 ? ', mỗi tầng có 3 cửa' : ''}`},
  tok: {name: 'Thông Thạo Lệnh Bài', d: L => `Lệnh bài hồi nhanh hơn ${10 * L}%${L >= 5 ? ', trữ được 5 lệnh' : L >= 3 ? ', trữ được 4 lệnh' : ''}`}};
const BC_FL = {
  thu: ['Trong màn bụi có thứ gì đó chuyển mình.', 'Tiếng gầm dội lại từ cuối hành lang.', 'Kẻ canh giữ đã chờ sẵn sau cánh cửa.'],
  ruong: ['Một chiếc rương đồng phủ bụi nằm giữa gian đá.', 'Bảo quang hắt ra từ khe nứt trên vách.', 'Trên bệ đá đặt một hộp ngọc còn nguyên phong ấn.'],
  mimic: ['Nắp rương bật mở, bên trong toàn là răng.', 'Bảo quang vụt tắt. Đây là bẫy.'],
  cam: ['Những đường phù văn sáng lên dưới chân.', 'Cấm chế cổ xưa vẫn còn vận hành.', 'Linh áp ép xuống từ bốn phía.'],
  tuyen: ['Một mạch suối linh khí rỉ ra từ vách đá.', 'Hơi nước mát lạnh thấm vào kinh mạch.'],
  bia: ['Tấm bia đá khắc kín chữ cổ.', 'Nét khắc trên bia như còn mang ý cảnh của người xưa.', 'Ngươi ngồi xuống trước cổ bia, tâm thần lắng lại.'],
  boss: ['Tầng cuối chỉ có một cánh cửa, và một kẻ đứng chắn trước nó.']};
const bcOpen = () => S.stage >= 13;
const bcTokMax = () => 3 + (bcP('tok') >= 3 ? 1 : 0) + (bcP('tok') >= 5 ? 1 : 0);
const bcTokSec = () => BC_TOK * (1 - 0.1 * bcP('tok'));
const bcBase = () => { const z = ZONES[kiZone()]; return power(z.st) * z.ge * 0.7 * Math.pow(1.18, S.bc.run.f - 1); };   // sức kẻ canh giữ: theo vùng hợp cảnh giới, mạnh dần theo tầng
const pc100 = x => Math.round(x * 100) + '%';
function bcFoe(kind) {
  const t = BC_THEMES[S.bc.run.th], P = bcBase();
  if (kind === 'boss') return {name: t.boss, hp: 200 * P, atk: 9 * P, boss: true, type: 'd'};
  const nm = pick(t.mobs);
  if (kind === 'tinh') return {name: nm + ' tinh anh', hp: 110 * P, atk: 8 * P, type: t.ty};
  const v = rf(0.9, 1.1); return {name: nm, hp: 50 * P * v, atk: 5 * P * v, type: t.ty};
}
function bcThreat(kind) { const P = bcBase(); return kind === 'boss' ? threatOf(200 * P, 9 * P, true) : kind === 'tinh' || kind === 'ai' ? threatOf(110 * P, 8 * P, false) : threatOf(50 * P, 5 * P, false); }
function bcOffer() {   // hai bí cảnh đang mở; giữ nguyên cho tới khi vào một cái
  if (!S.bc.offer) { const ks = Object.keys(BC_THEMES), a = pick(ks), b = pick(ks.filter(k => k !== a)); S.bc.offer = [a, b]; }
  return S.bc.offer;
}
function bcGen() {
  const run = S.bc.run, t = BC_THEMES[run.th];
  if (run.f >= BC_FLOORS) { run.doors = [{k: 'boss'}]; return; }
  if (run.f % 3 === 0) { run.doors = [{k: 'ai'}]; return; }   // tầng 3 và 6 là ải: chỉ một cửa, phải thắng kẻ trấn giữ mới xuống tiếp được
  const n = bcP('eye') >= 3 ? 3 : 2, pool = [];
  for (const k in BC_DOORS) { const d = BC_DOORS[k]; if (d.min && run.f < d.min) continue; pool.push([k, d.w * ((t.w && t.w[k]) || 1) / (k === 'tuyen' ? 1 + 1.5 * run.springs : 1)]); }
  run.doors = [];
  while (run.doors.length < n && pool.length) {
    let x = R() * pool.reduce((a, p) => a + p[1], 0), i = 0;
    for (; i < pool.length - 1; i++) { x -= pool[i][1]; if (x <= 0) break; }
    const k = pool.splice(i, 1)[0][0], fog = R() < 0.3;
    run.doors.push({k, fog, seen: fog && R() < 0.2 * bcP('eye')});
  }
}
function bcEnter(th) {
  if (!bcOpen() || S.bc.run || S.kiep) return {err: 'Chưa vào được bí cảnh.'};
  if (S.bc.tok < 1) return {err: 'Hết lệnh bài. Chờ lệnh bài hồi lại.'};
  if (S.hpf < 0.3) return {err: 'Sinh mệnh dưới 30%. Dưỡng thương rồi hãy vào.'};
  if (!BC_THEMES[th] || !bcOffer().includes(th)) return {err: 'Bí cảnh này đã đóng.'};
  if (S.bc.tok >= bcTokMax()) S.bc.tokT = 0;
  S.bc.tok--; S.bc.offer = null; S.autoHunt = false;
  S.bc.run = {th, f: 1, doors: [], phase: 'pick', pend: -1, hx: 0, springs: 0, last: null, loot: {stones: 0, herb: 0, core: 0, ore: 0, jade: 0, pills: {}, gear: []}};
  bcGen(); return {ok: true};
}
const BC_UNIT = {stones: 'linh thạch', herb: 'linh thảo', core: 'yêu đan', ore: 'khoáng thạch', jade: 'cổ ngọc'};
function bcLootText(L) {
  const a = [];
  for (const k in BC_UNIT) if (L[k] > 0) a.push(`${fmt(L[k])} ${BC_UNIT[k]}`);
  for (const k in L.pills) if (L.pills[k] > 0) a.push(`${L.pills[k]} ${PILLS[k].name}`);
  for (const it of L.gear) a.push(gearLabel(it));
  return a;
}
function bcPick(i) {
  const run = S.bc.run; if (!run || run.phase !== 'pick' || !run.doors[i]) return null;
  if (run.doors[i].k === 'cam') { run.phase = 'trap'; run.pend = i; return {trap: true}; }   // cấm chế: chờ kết quả nhịp chạm rồi mới tính
  return bcResolve(i, null);
}
function bcTrap(hits) { const run = S.bc.run; if (!run || run.phase !== 'trap') return null; return bcResolve(run.pend, hits || [0, 0, 0]); }
function bcResolve(i, hits) {
  const run = S.bc.run, d = run.doors[i], t = BC_THEMES[run.th], f = run.f, L = run.loot, ec = econ(S.stage), lm = bcLootMul() * (d.fog ? 1.25 : 1);
  const lines = [], got = [], out = {kind: d.k, floor: f, lines, got, fight: null, dead: false, done: false};
  const add = (k, n) => { n = Math.round(n); if (n > 0) { L[k] += n; got.push(`+${fmt(n)} ${BC_UNIT[k]}`); } };
  const tu = sec => { const g = rate() * sec * (t.tu || 1); addTu(g); got.push(`+${fmt(g)} tu vi`); };
  const gear = (ch, minRar) => { if (R() < ch * (t.gear || 1)) { const it = genGear(tierNow(), minRar, 0.03 * f); L.gear.push(it); got.push(gearLabel(it)); } };
  const jade = n => add('jade', Math.floor(n * (t.jade || 1)) + (R() < (n * (t.jade || 1)) % 1 ? 1 : 0));
  const chest = q => {
    add('stones', ec * (4 + 1.2 * f) * (t.stones || 1) * lm * q); add('herb', ri(1, 3) * (t.herb || 1) * lm * q); add('core', ri(0, 2) * lm * q); add('ore', ri(0, 2) * lm * q);
    if (R() < 0.25 * (t.pill || 1) * q) { const p = R() < 0.08 ? 'pc' : R() < 0.5 ? 'tk' : 'hx'; L.pills[p] = (L.pills[p] || 0) + 1; got.push(`+1 ${PILLS[p].name}`); }
    if (f >= 6) jade(q); else if (f >= 3 && R() < 0.35 * q) jade(1);
  };
  const fight = kind => {
    const e = bcFoe(kind), r = duel(e); out.fight = {win: r.win, name: e.name, type: e.type, boss: !!e.boss};
    if (!r.win) { lines.push(`${e.name} quá mạnh, ngươi gục xuống.`); if (isP('kiem')) S.ki = Math.floor(kiNow() * (sk('k3') ? [0.6, 0.7, 0.8][sk('k3') - 1] : 0.5)); return false; }
    lines.push(`Ngươi hạ ${e.name}, mất ${pc100(Math.max(0, r.lost))} sinh mệnh.`);
    if (isP('kiem')) { S.ki = Math.min(kiCap(), kiNow() + (kind === 'thu' ? 1 : kind === 'tinh' ? 2 : 3)); S.kiT = 0; }
    if (isP('the') && sk('t3')) S.hpf = Math.min(1, S.hpf + 0.02 * sk('t3'));
    return true;
  };
  let alive = true;
  if (d.k === 'thu') {
    lines.push(pick(BC_FL.thu));
    if ((alive = fight('thu'))) { add('stones', ec * (2 + 0.6 * f) * (t.stones || 1) * lm); if (R() < 0.6) add('herb', ri(1, 2) * (t.herb || 1) * lm); if (R() < 0.35) add('core', lm); if (R() < 0.25) add('ore', lm); gear(0.08, 1); }
  } else if (d.k === 'tinh') {
    lines.push(pick(BC_FL.thu));
    if ((alive = fight('tinh'))) { add('stones', ec * (5 + 1.2 * f) * (t.stones || 1) * lm); add('core', ri(1, 2) * lm); add('ore', lm); jade(f >= 7 ? 2 : 1); gear(0.3, 2); }
  } else if (d.k === 'ai') {
    lines.push(`Ải tầng ${f}: không còn đường nào khác.`);
    if ((alive = fight('tinh'))) { add('stones', ec * (6 + 1.5 * f) * (t.stones || 1) * lm); add('core', ri(1, 3) * lm); add('ore', ri(1, 2) * lm); jade(f >= 6 ? 3 : 2); gear(0.5, 2); }
  } else if (d.k === 'boss') {
    lines.push(BC_FL.boss[0]);
    if ((alive = fight('boss'))) { add('stones', ec * 40 * (t.stones || 1) * lm); add('core', 5 * lm); jade(5); gear(9, 3); tu(300); out.done = true; }
  } else if (d.k === 'ruong') {
    if (R() < (t.mimic || 0.15)) {
      lines.push(pick(BC_FL.mimic)); S.hpf -= 0.08;
      if (S.hpf <= 0) { S.hpf = 0; alive = false; lines.push('Cú đớp ấy là quá sức với ngươi lúc này.'); }
      else if ((alive = fight('tinh'))) { lines.push('Trong bụng nó vẫn còn nguyên đồ của những kẻ đến trước.'); chest(1.2); }
    } else { lines.push(pick(BC_FL.ruong)); chest(1); }
  } else if (d.k === 'cam') {
    const q = hits.filter(x => x > 0).length, pf = hits.filter(x => x === 2).length, dmg = (0.16 + 0.02 * f) * (t.dmg || 1) * (1 - 0.3 * q);
    lines.push(pick(BC_FL.cam)); S.hpf -= dmg; out.hits = q;
    lines.push(`Trúng ${q}/3 nhịp${pf ? ', ' + pf + ' nhịp hoàn mỹ' : ''}. Cấm chế phản phệ, mất ${pc100(dmg)} sinh mệnh.`);
    if (S.hpf <= 0) { S.hpf = 0; alive = false; lines.push('Phản phệ đánh tan hộ thể chân khí.'); }
    else { chest(0.4 + 0.3 * q); if (q) tu(6 * f * q * (1 + 0.2 * pf)); }
  } else if (d.k === 'tuyen') {
    lines.push(pick(BC_FL.tuyen)); S.hpf = Math.min(1, S.hpf + 0.35); run.springs++; got.push('+35% sinh mệnh');
  } else if (d.k === 'bia') {
    lines.push(pick(BC_FL.bia)); tu(30 + 15 * f); S.insight = clamp(S.insight + 3, -20, 30); got.push('minh ngộ +3%');
    if (f >= 5 && R() < 0.06 + luck()) { const k = pick(['ngo', 'van', 'cot'].filter(x => S.attr[x] < 10)); if (k) { S.attr[k]++; got.push({ngo: 'ngộ tính', van: 'khí vận', cot: 'căn cốt'}[k] + ' +1'); log(`Trước cổ bia ở ${t.name}, ngươi chợt thông một lẽ: ${{ngo: 'ngộ tính', van: 'khí vận', cot: 'căn cốt'}[k]} tăng 1.`, 'up'); } }
  }
  if (!alive) { out.dead = true; out.end = bcEnd(true); return out; }
  if (f > S.bc.best) { S.bc.best = f; if (BC_MILE[f] && !S.bc.got[f]) { S.bc.got[f] = 1; L.jade += BC_MILE[f]; got.push(`lần đầu tới tầng ${f}: +${BC_MILE[f]} cổ ngọc`); } }
  run.last = {lines, got}; run.phase = 'after'; run.pend = -1;
  if (out.done) { S.bc.clears++; tmRep(40); out.end = bcEnd(false); }
  return out;
}
const bcLootMul = () => 1 + 0.08 * bcP('loot');
function bcDown() { const run = S.bc.run; if (!run || run.phase !== 'after' || run.f >= BC_FLOORS) return false; run.f++; run.phase = 'pick'; if (ptPk('moc', 9)) S.hpf = Math.min(1, S.hpf + 0.04); bcGen(); return true; }
function bcLeave() { const run = S.bc.run; if (!run || run.phase === 'trap') return null; return bcEnd(false); }
function bcEnd(dead) {   // ra khỏi bí cảnh: đồ đang mang về túi; gục thì rơi mất một nửa
  const run = S.bc.run, L = run.loot, t = BC_THEMES[run.th], clear = !dead && run.f >= BC_FLOORS && run.phase === 'after';
  if (dead) { for (const k in BC_UNIT) L[k] = Math.floor(L[k] / 2); for (const k in L.pills) L.pills[k] = Math.floor(L.pills[k] / 2); L.gear = L.gear.slice(0, Math.ceil(L.gear.length / 2)); }
  const lines = bcLootText({stones: L.stones, herb: L.herb, core: L.core, ore: L.ore, jade: L.jade, pills: L.pills, gear: []});
  S.stones += L.stones; S.mats.herb += L.herb; S.mats.core += L.core; S.mats.ore += L.ore; S.bc.jade += L.jade;
  for (const k in L.pills) S.pills[k] += L.pills[k];
  for (const it of L.gear) lines.push(giveGear(it));
  S.bc.runs++; S.bc.run = null;
  if (dead) { S.hpf = Math.max(S.hpf, 0.05); S.resting = true; }
  if (clear && S.bc.clears === 1) ck('bc', t.name);
  if (dead && !S.st.f.bcd) { S.st.f.bcd = 1; ck('bcdie', t.name, run.f); }
  log(dead ? `Ngươi gục ở tầng ${run.f} của ${t.name}. Tỉnh lại ngoài cửa bí cảnh, đồ mang theo rơi mất một nửa.` : clear ? `Thông ${t.name}! ${t.boss} đã bại dưới tay ngươi.` : `Rời ${t.name} ở tầng ${run.f}${lines.length ? ', mang về ' + lines.slice(0, 3).join(', ') : ''}.`, dead ? 'bad' : clear ? 'up' : 'loot');
  return {dead, clear, floor: run.f, name: t.name, lines};
}
function bcBuyPerk(id) { const L = bcP(id); if (!BC_PERKS[id] || L >= 5 || S.bc.jade < BC_COST[L]) return false; S.bc.jade -= BC_COST[L]; S.bc.perks[id] = L + 1; return true; }
function bcInfo() {
  const b = S.bc, run = b.run, lvl = x => x < 0.15 ? 'dễ' : x < 0.45 ? 'vừa sức' : x < 0.95 ? 'nguy hiểm' : 'quá sức';
  const o = {open: bcOpen(), tok: b.tok, max: bcTokMax(), next: b.tok < bcTokMax() ? Math.max(1, Math.ceil(bcTokSec() - b.tokT)) : 0, best: b.best, jade: b.jade, runs: b.runs, clears: b.clears, hxMax: BC_HX, run: null, offer: [],
    perks: Object.keys(BC_PERKS).map(id => { const L = bcP(id); return {id, name: BC_PERKS[id].name, lv: L, now: L ? BC_PERKS[id].d(L) : '', next: L < 5 ? BC_PERKS[id].d(L + 1) : '', cost: L < 5 ? BC_COST[L] : 0}; })};
  if (!o.open) return o;
  if (!run) { o.offer = bcOffer().map(k => ({id: k, name: BC_THEMES[k].name, desc: BC_THEMES[k].desc})); return o; }
  const t = BC_THEMES[run.th];
  o.run = {th: run.th, name: t.name, floor: run.f, floors: BC_FLOORS, phase: run.phase, hx: BC_HX - run.hx, last: run.last, loot: bcLootText(run.loot),
    doors: run.doors.map(d => {
      const hid = d.fog && !d.seen, k = d.k, fight = k === 'thu' || k === 'tinh' || k === 'boss' || k === 'ai';
      return {k: hid ? 'fog' : k, name: hid ? 'Sương mù' : k === 'boss' ? t.boss : k === 'ai' ? 'Ải trấn giữ' : BC_DOORS[k].name, danger: !hid && fight ? lvl(bcThreat(k)) : '',
        hint: hid ? 'Không nhìn ra bên trong có gì. Chiến lợi phẩm nhiều hơn một phần tư.' : k === 'boss' ? 'Kẻ trấn giữ tầng cuối. Thắng là thông bí cảnh.' : k === 'ai' ? 'Muốn xuống sâu hơn phải thắng kẻ tinh anh này. Chắc chắn có cổ ngọc.' : BC_DOORS[k].hint + (d.fog ? ' Sương đã tan nhưng đồ vẫn nhiều hơn một phần tư.' : '')};
    })};
  return o;
}

/* ----- Môn hạ (mở ở Nguyên Anh): phân thân của chính ngươi và các đệ tử. Mỗi người một việc, vắng mặt vẫn làm ----- */
const MH_JOBS = {
  study: {name: 'Bế quan', d: 'Không làm việc gì, lên cấp nhanh gấp ba.'},
  field: {name: 'Canh linh điền', d: 'Sinh linh thảo.'},
  mine: {name: 'Trấn linh mạch', d: 'Sinh linh thạch.'},
  hunt: {name: 'Xuống núi lịch luyện', d: 'Nhiều linh thạch và nguyên liệu nhất, nhưng có thể bị thương phải nghỉ.'},
  alch: {name: 'Canh đan lô', d: 'Tự luyện đan bằng nguyên liệu của ngươi.'},
  guard: {name: 'Hộ pháp', d: 'Lôi kiếp nhẹ đi, trong bí cảnh ngươi mạnh hơn. Tính hai hộ pháp giỏi nhất.'}};
const MH_TRAITS = {
  cham: {name: 'Chăm chỉ', d: 'Sản lượng +15%.'},
  ngo: {name: 'Sáng dạ', d: 'Lên cấp nhanh hơn 40%.'},
  lieu: {name: 'Liều lĩnh', d: 'Lịch luyện thu hoạch +40%, dễ bị thương gấp đôi.'},
  ranh: {name: 'Tinh ranh', d: 'Linh thạch làm ra +25%, linh thảo −25%.'},
  luoi: {name: 'Lười mà có tài', d: 'Sản lượng −15%, riêng việc sở trường thì gấp đôi thay vì gấp rưỡi.'},
  trung: {name: 'Trung hậu', d: 'Hộ pháp hiệu quả +50%, không bao giờ gây chuyện.'},
  kieu: {name: 'Kiêu ngạo', d: 'Sản lượng +25%, thỉnh thoảng gây chuyện.'}};
const MH_PT = {
  tu: {name: 'Song tu', d: 'Phân thân cùng ngồi thổ nạp: tốc độ tu luyện +15%.'},
  san: {name: 'Thế thân lịch luyện', d: 'Phân thân tự săn ở vùng đang chọn, 4 giây một trận, không hao sinh mệnh của ngươi.'},
  dan: {name: 'Canh lò', d: 'Phân thân tự luyện Tụ Khí Đan khi đủ nguyên liệu và tự đưa ngươi uống khi đan độc đủ thấp.'}};
const MH_HO = ['Lý', 'Trần', 'Mộ Dung', 'Tiêu', 'Diệp', 'Lâm', 'Hàn', 'Bạch', 'Tô', 'Vương', 'Cố', 'Thẩm', 'Lục', 'Giang', 'Tần', 'Thượng Quan'];
const MH_TEN = ['Thanh', 'Vân', 'Phong', 'Nguyệt', 'Viêm', 'Tuyết', 'Minh', 'Dao', 'Nhiên', 'Ly', 'Tịch', 'Linh', 'Hạo', 'Yên', 'Trúc', 'Kiếm Tâm', 'Bất Phàm', 'Như Sương', 'Vô Ưu', 'Thiên Hành', 'Tiểu Man', 'A Ngưu', 'Tử Y', 'Trường Sinh', 'Vong Xuyên', 'Thập Tam', 'Hồng Liên', 'Mặc'];
const mhOpen = () => S.stage >= 17;
const mhSlots = () => (S.stage >= 29 ? 6 : S.stage >= 25 ? 5 : S.stage >= 21 ? 4 : S.stage >= 19 ? 3 : 2) + (S.tm.on ? (tmRank() >= 2 ? 1 : 0) + (tmRank() >= 4 ? 1 : 0) : 0);
const dtCap = () => 10 + 5 * Math.max(0, Math.min(8, stageInfo(S.stage).r) - 3);   // đệ tử không vượt được sư phụ: trần cấp theo cảnh giới của ngươi
const dtNeed = lv => 240 * Math.pow(1.22, lv - 1);
const dtXpMul = d => [0.7, 0.85, 1, 1.2, 1.5, 1.8][d.g] * (d.tr === 'ngo' ? 1.4 : 1);
const dtRealm = lv => lv <= 9 ? 'Luyện Khí tầng ' + lv : lv === 10 ? 'Luyện Khí viên mãn' : ['Trúc Cơ', 'Kim Đan', 'Nguyên Anh', 'Hóa Thần', 'Luyện Hư', 'Hợp Thể'][Math.min(5, Math.floor((lv - 11) / 5))];
function dtPow(d, job) {   // sức làm việc của một đệ tử ở một việc
  return (1 + 0.25 * (d.lv - 1)) * (0.9 + 0.05 * d.g) * (d.tr === 'cham' ? 1.15 : d.tr === 'luoi' ? 0.85 : d.tr === 'kieu' ? 1.25 : 1) * (d.sp === job ? (d.tr === 'luoi' ? 2 : 1.5) : 1) * (1 + 0.1 * (d.loyal | 0)) * (job === 'hunt' ? 1 + 0.06 * tmH('vo') : 1);
}
function dtXp(d, sec) { const cap = dtCap(); if (d.lv >= cap) return; d.xp += sec * dtXpMul(d) * (1 + 0.1 * tmH('kinh')); while (d.lv < cap && d.xp >= dtNeed(d.lv)) { d.xp -= dtNeed(d.lv); d.lv++; } if (d.lv >= cap) d.xp = 0; }
function mhGuard() {
  if (!S.mh.list.length) return 0;
  const a = S.mh.list.filter(d => d.job === 'guard' && !(d.hurt > 0) && !d.mis).map(d => (0.02 + 0.004 * d.lv) * (1 + 0.06 * tmH('vo')) * (d.sp === 'guard' ? (d.tr === 'luoi' ? 2 : 1.5) : 1) * (d.tr === 'trung' ? 1.5 : 1)).sort((x, y) => y - x);
  return Math.min(0.2, (a[0] || 0) + (a[1] || 0));
}
const mhCost = () => Math.round(25 * econ(S.stage));
function mhGen() {
  let x = R() - luck() - (S.tm.on ? 0.03 * tmRank() : 0), g = x < 0.01 ? 5 : x < 0.06 ? 4 : x < 0.18 ? 3 : x < 0.4 ? 2 : x < 0.7 ? 1 : 0, name;
  const used = S.mh.list.concat(S.mh.cand || []).map(d => d.name.split(' ').slice(-2).join(' '));   // tránh trùng tên gọi trong cùng môn hạ
  do { name = pick(MH_HO) + ' ' + pick(MH_TEN); } while (used.some(u => name.endsWith(u) || u.endsWith(name.split(' ').slice(-1)[0])));
  return {name, g, sp: pick(['field', 'mine', 'hunt', 'alch', 'guard']), tr: pick(Object.keys(MH_TRAITS))};
}
function mhRecruit() {
  const m = S.mh; if (!mhOpen() || m.cand) return {err: 'Chưa thu đồ được.'};
  if (m.candT > 0) return {err: 'Người cầu đạo chưa tới. Chờ thêm một lát.'};
  const c = mhCost(); if (S.stones < c) return {err: 'Không đủ linh thạch mở hội thu đồ.'};
  S.stones -= c; m.cand = []; for (let i = 0; i < 3; i++) m.cand.push(mhGen()); return {ok: true};
}
function mhTake(i) {
  const m = S.mh, c = m.cand && m.cand[i]; if (!c) return {err: 'Người ấy đã đi rồi.'};
  if (m.list.length >= mhSlots()) return {err: 'Môn hạ đã đủ người. Cho một đệ tử xuất sư trước đã.'};
  const d = {id: ++m.seq, name: c.name, g: c.g, sp: c.sp, tr: c.tr, lv: 1, xp: 0, job: c.sp, hurt: 0, t: 0, loyal: 0};
  m.list.push(d); m.cand = null; m.candT = 300; if (!S.st.f.mh1) { S.st.f.mh1 = 1; ck('mh', d.name); } log(`${d.name} dập đầu bái sư, từ nay là đệ tử của ngươi.`, 'up'); return {ok: true, id: d.id};
}
function mhPass() { const m = S.mh; if (!m.cand) return false; m.cand = null; m.candT = 120; return true; }
const mhGet = id => S.mh.list.find(d => d.id === +id);
function mhAssign(id, job) { const d = mhGet(id); if (!d || !MH_JOBS[job]) return false; d.job = job; d.t = 0; return true; }
function mhDismiss(id) { const d = mhGet(id); if (!d) return false; S.mh.list = S.mh.list.filter(x => x !== d); log(`${d.name} bái biệt xuất sư, một mình xuống núi.`, 'tip'); return true; }
const mhTeachCost = () => rate() * 60;
function mhTeach(id) {
  const d = mhGet(id), c = mhTeachCost(); if (!d) return {err: 'Không có đệ tử này.'};
  if (d.lv >= dtCap()) return {err: `${d.name} đã tới trần. Ngươi lên đại cảnh giới mới thì nó mới tiến thêm được.`};
  if (S.tu < c) return {err: 'Tu vi của ngươi không đủ để truyền công.'};
  const l0 = d.lv; S.tu -= c; dtXp(d, 600); return {ok: true, up: d.lv - l0};
}
function mhHeal(id) { const d = mhGet(id); if (!d || !(d.hurt > 0) || S.pills.hx < 1) return false; S.pills.hx--; d.hurt = 0; return true; }
function mhSetPt(k) { if (!mhOpen() || !MH_PT[k]) return false; S.mh.pt = k; S.mh.ptT = 0; return true; }
function mhSetAlch(k) { if (k !== 'tk' && k !== 'hx') return false; S.mh.alch = k; return true; }
function mhStep(dt, off, sum) {
  const m = S.mh; if (m.candT > 0) m.candT -= dt;
  if (m.pt === 'san' && !S.kiep && !S.bc.run) { m.ptT += dt; while (m.ptT >= 4) { m.ptT -= 4; puppet(sum); } }
  else if (m.pt === 'dan') {
    m.ptT += dt; if (m.ptT >= 20) { m.ptT = 0; if (S.cave.dl >= 1 && S.pills.tk < 3) craft('tk', true); }
    if (!S.kiep && S.pills.tk > 0 && S.tox < (isP('dan') && sk('d5') ? 86 : 30)) usePill('tk');
  }
  const ec = econ(S.stage), cap = dtCap();
  for (const d of m.list) {
    if (d.hurt > 0) { d.hurt -= dt; continue; }
    if (d.mis) continue;   // đang đi làm nhiệm vụ tông môn, tmStep lo
    if (d.lv < cap) dtXp(d, dt * (d.job === 'study' ? 3 : 1));
    const p = dtPow(d, d.job), ranh = d.tr === 'ranh';
    if (d.job === 'field') { const h = 0.5 * p * (ranh ? 0.75 : 1) / 60 * dt; S.mats.herb += h; sum.herb += h; }
    else if (d.job === 'mine') { const st = 0.5 * p * ec * (ranh ? 1.25 : 1) / 60 * dt; S.stones += st; sum.stones += st; }
    else if (d.job === 'hunt') {
      const k = p * (d.tr === 'lieu' ? 1.4 : 1) / 60 * dt, st = 1.2 * k * ec * (ranh ? 1.25 : 1), h = 0.3 * k * (ranh ? 0.75 : 1);
      S.stones += st; sum.stones += st; S.mats.herb += h; sum.herb += h; S.mats.core += 0.15 * k; S.mats.ore += 0.1 * k;
      if (R() < 0.02 / 60 * dt * (d.tr === 'lieu' ? 2 : 1)) { d.hurt = 300; if (!off) log(`${d.name} bị thương lúc lịch luyện, phải nghỉ dưỡng.`, 'bad'); }
    } else if (d.job === 'alch') {
      d.t = (d.t || 0) + dt; const gap = 90 / p / (1 + 0.1 * tmH('dan'));
      while (d.t >= gap) { d.t -= gap; if (S.cave.dl >= 1) { const r = craft(m.alch, true); if (r.ok && off) sum.pills = (sum.pills || 0) + r.n; } }
    }
  }
}
function mhInfo() {
  const m = S.mh, cap = dtCap(), ec = econ(S.stage);
  const out = d => { const p = dtPow(d, d.job), ranh = d.tr === 'ranh';
    return d.job === 'field' ? `${fmt(0.5 * p * (ranh ? 0.75 : 1))} linh thảo mỗi phút` : d.job === 'mine' ? `${fmt(0.5 * p * ec * (ranh ? 1.25 : 1))} linh thạch mỗi phút`
      : d.job === 'hunt' ? `${fmt(1.2 * p * (d.tr === 'lieu' ? 1.4 : 1) * ec * (ranh ? 1.25 : 1))} linh thạch mỗi phút, kèm nguyên liệu` : d.job === 'alch' ? `${Math.round(90 / p / (1 + 0.1 * tmH('dan')))} giây một mẻ ${PILLS[m.alch].name}`
      : d.job === 'guard' ? 'lôi kiếp nhẹ đi, bí cảnh mạnh hơn' : 'lên cấp nhanh gấp ba'; };
  return {open: mhOpen(), pt: m.pt, pts: Object.keys(MH_PT).map(k => ({id: k, name: MH_PT[k].name, d: MH_PT[k].d, on: m.pt === k})), slots: mhSlots(), cap, cost: mhCost(), wait: Math.max(0, Math.ceil(m.candT)), alch: m.alch, guard: mhGuard(), teach: mhTeachCost(),
    cand: m.cand ? m.cand.map(c => ({name: c.name, root: ROOTS[c.g].name, g: c.g, sp: MH_JOBS[c.sp].name, tr: MH_TRAITS[c.tr].name, trd: MH_TRAITS[c.tr].d})) : null,
    list: m.list.map(d => ({id: d.id, mis: d.mis ? {name: TM_MIS[d.mis.k].name, min: Math.max(1, Math.ceil(d.mis.left / 60))} : null, name: d.name, lv: d.lv, realm: dtRealm(d.lv), max: d.lv >= cap, xp: d.lv >= cap ? 1 : d.xp / dtNeed(d.lv), root: ROOTS[d.g].name, g: d.g, sp: d.sp, spn: MH_JOBS[d.sp].name, tr: MH_TRAITS[d.tr].name, trd: MH_TRAITS[d.tr].d,
      job: d.job, jobn: MH_JOBS[d.job].name, out: out(d), hurt: d.hurt > 0 ? Math.ceil(d.hurt / 60) : 0, loyal: d.loyal | 0})),
    jobs: Object.keys(MH_JOBS).map(k => ({id: k, name: MH_JOBS[k].name, d: MH_JOBS[k].d}))};
}

/* ----- Pháp tắc (mở ở Hóa Thần): mỗi buổi ngộ đạo là tám vòng nhịp, mỗi pháp tắc một nhịp riêng. Trúng càng nhiều, cảm ngộ càng sâu ----- */
const PT_CH = 600, PT_MAX = 10, PT_SW = 180, PT_AT = [3, 6, 9];
const pn = x => c1(+x.toFixed(1));
const PT_LAWS = {
  kim: {name: 'Canh Kim', sub: 'sát phạt', beat: 'đều và gấp', gaps: [0.62, 0.62, 0.62, 0.62, 0.62, 0.62, 0.62], dur: 0.8, fx: L => `Công kích +${pn(3 * L)}%`, perks: ['Bạo kích +4%', 'Sát thương bạo kích thêm 0,3 lần', 'Công kích thêm 10%']},
  moc: {name: 'Sinh Mộc', sub: 'sinh cơ', beat: 'chậm rồi nhanh dần', gaps: [1.15, 1.05, 0.95, 0.85, 0.75, 0.68, 0.6], dur: 1, fx: L => `Hồi phục +${pn(10 * L)}%, Linh Điền +${pn(5 * L)}%`, perks: ['Thọ nguyên +15%', 'Hồi Xuân Đan hồi thêm 15% sinh mệnh', 'Trong bí cảnh, xuống mỗi tầng hồi 4% sinh mệnh']},
  thuy: {name: 'Nhu Thủy', sub: 'dược lực', beat: 'dài ngắn xen kẽ', gaps: [1, 0.6, 1, 0.6, 1, 0.6, 1], dur: 0.95, fx: L => `Tụ Khí Đan +${pn(3 * L)}%, đan độc tan nhanh +${pn(5 * L)}%`, perks: ['Thành đan +6%', 'Một phần năm số Tụ Khí Đan không sinh đan độc', 'Tụ Khí Đan mạnh thêm 15%']},
  hoa: {name: 'Liệt Hỏa', sub: 'tinh tiến', beat: 'từng chùm ba nhịp dồn', gaps: [0.56, 0.56, 1.3, 0.56, 0.56, 1.3, 0.56], dur: 0.8, fx: L => `Tốc độ tu luyện +${pn(2 * L)}%, tu vi thổ nạp +${pn(3 * L)}%`, perks: ['Xung quan: mỗi nhịp trúng thêm 1% tỷ lệ', 'Tốc độ tu luyện thêm 6%', 'Mỗi lần đột phá thành công, 5 phút kế tiếp tu luyện nhanh thêm 20%']},
  tho: {name: 'Hậu Thổ', sub: 'trấn thủ', beat: 'chậm và nặng', gaps: [1.25, 1.25, 1.25, 1.25, 1.25, 1.25, 1.25], dur: 1.3, fx: L => `Sinh mệnh +${pn(3 * L)}%, lôi kiếp nhẹ đi ${pn(1.5 * L)}%`, perks: ['Yêu thú gây ít sát thương hơn 6%', 'Đỡ lôi trúng nhịp chỉ còn chịu 50% thay vì 60%', 'Lôi kiếp nhẹ thêm 8%']}};
const ptNeed = L => 10 + 6 * L;
const ptAff = k => has(k) || (({loi: ['kim', 'hoa'], bang: ['thuy'], phong: ['moc']})[S.root.v] || []).includes(k);   // pháp tắc hợp linh căn thì ngộ nhanh gấp rưỡi
const ptCk = k => { if (!S.st.f.pt1) { S.st.f.pt1 = 1; ck('pt', PT_LAWS[k].name); } };   // truyện ký chỉ chép pháp tắc chủ tu đầu tiên
function ptAdd(k, pts) {
  let L = S.pt.lv[k] | 0, p = (S.pt.pp[k] || 0) + pts, up = 0;
  while (L < PT_MAX && p >= ptNeed(L)) { p -= ptNeed(L); L++; up++; }
  if (L >= PT_MAX) p = 0;
  S.pt.lv[k] = L; S.pt.pp[k] = p;
  if (up && L >= PT_MAX) ck('pt9', PT_LAWS[k].name);
  if (up) log(`Pháp tắc ${PT_LAWS[k].name} lên tầng ${L}${PT_AT.includes(L) ? ', mở ngộ cảnh: ' + PT_LAWS[k].perks[PT_AT.indexOf(L)] : L >= PT_MAX ? ', viên mãn' : ''}.`, 'up');
  return up;
}
function ptStart(k) {
  if (!ptOpen() || !PT_LAWS[k] || S.pt.cur) return {err: 'Chưa ngộ đạo được.'};
  if (S.kiep || S.bc.run) return {err: 'Lúc này tâm không tĩnh được.'};
  if ((S.pt.lv[k] | 0) >= PT_MAX) return {err: `${PT_LAWS[k].name} đã viên mãn.`};
  if (S.pt.ch < 1) return {err: 'Đạo tâm chưa lắng lại. Chờ thêm một lát.'};
  if (S.pt.ch >= 3) S.pt.cT = 0;
  S.pt.ch--; S.pt.cur = k;
  const offs = [0]; for (const g of PT_LAWS[k].gaps) offs.push(offs[offs.length - 1] + g * rf(0.95, 1.05));
  return {ok: true, offs, dur: PT_LAWS[k].dur, n: offs.length};
}
function ptFinish(hits) {
  const k = S.pt.cur; if (!k) return null;
  S.pt.cur = null; hits = hits || [];
  const good = hits.filter(x => x > 0).length, pf = hits.filter(x => x === 2).length, aff = ptAff(k);
  const pts = (good + pf) * (aff ? 1.5 : 1) * (1 + 0.04 * (S.attr.ngo - 5)), l0 = S.pt.lv[k] | 0, up = ptAdd(k, pts);
  S.pt.n++; if (!S.pt.main) { S.pt.main = k; ptCk(k); }
  return {law: k, name: PT_LAWS[k].name, good, pf, n: hits.length, pts, aff, up, lv: S.pt.lv[k], perk: up && PT_AT.some(a => a > l0 && a <= S.pt.lv[k]) ? PT_LAWS[k].perks[PT_AT.findIndex(a => a > l0 && a <= S.pt.lv[k])] : ''};
}
function ptSetMain(k) {
  if (!ptOpen() || !PT_LAWS[k] || S.pt.main === k) return {err: 'Không đổi được.'};
  if (S.pt.main && S.pt.sw > 0) return {err: `Đạo tâm vừa chuyển. Còn ${Math.ceil(S.pt.sw / 60)} phút nữa mới đổi chủ tu được.`};
  if (S.pt.main) S.pt.sw = PT_SW;
  S.pt.main = k; ptCk(k); return {ok: true};
}
function ptStep(dt) {
  const p = S.pt;
  if (p.ch < 3) { p.cT += dt; while (p.cT >= PT_CH && p.ch < 3) { p.cT -= PT_CH; p.ch++; } if (p.ch >= 3) p.cT = 0; }
  if (p.sw > 0) p.sw -= dt;
  if (p.main && (p.lv[p.main] | 0) < PT_MAX) { p.pas += dt; while (p.pas >= 480) { p.pas -= 480; ptAdd(p.main, ptAff(p.main) ? 1.5 : 1); } }   // chủ tu tự thấm dần, vắng mặt cũng tính
}
function ptInfo() {
  const p = S.pt;
  return {open: ptOpen(), ch: p.ch, max: 3, next: p.ch < 3 ? Math.max(1, Math.ceil(PT_CH - p.cT)) : 0, main: p.main, sw: Math.max(0, Math.ceil(p.sw)), n: p.n,
    laws: Object.keys(PT_LAWS).map(k => { const d = PT_LAWS[k], L = p.lv[k] | 0, w = p.main === k ? 1 : 0.5;
      return {id: k, name: d.name, sub: d.sub, beat: d.beat, lv: L, top: L >= PT_MAX, pp: p.pp[k] || 0, need: ptNeed(L), main: p.main === k, aff: ptAff(k), now: L ? d.fx(L * w) : '', full: d.fx(Math.max(1, L)), one: d.fx(1),
        perks: d.perks.map((t, i) => ({at: PT_AT[i], text: t, have: L >= PT_AT[i], on: p.main === k && L >= PT_AT[i]}))}; })};
}

/* ----- Tông môn (mở ở Hợp Thể): môn nhân cống nạp, điện đường, nhiệm vụ cho đệ tử, danh vọng lên thì mọi thứ mở rộng ----- */
const TM_RANK = [['Tân lập', 0], ['Tam lưu', 100], ['Nhị lưu', 400], ['Nhất lưu', 1500], ['Đỉnh cấp', 5000], ['Thánh địa', 15000]];
const TM_HALL = {
  kinh: {name: 'Tàng Kinh Các', c0: 60, d: L => `Đệ tử lên cấp nhanh +${10 * L}%, ngươi tu luyện +${2 * L}%`},
  vo: {name: 'Diễn Võ Trường', c0: 60, d: L => `Nhiệm vụ dễ thành hơn ${3 * L}%, đệ tử lịch luyện và hộ pháp +${6 * L}%`},
  dan: {name: 'Luyện Đan Đường', c0: 50, d: L => `Đệ tử canh lò nhanh +${10 * L}%, thành đan +${L}%`},
  tran: {name: 'Hộ Sơn Đại Trận', c0: 80, d: L => `Môn nhân tối đa +${10 * L}, lôi kiếp nhẹ đi ${L}%, vắng mặt tính thêm ${c1(0.5 * L)} giờ`}};
const TM_MIS = {
  hotong: {name: 'Hộ tống thương đội', go: 'áp tải thương đội qua Hắc Phong Lĩnh', rep: 1, st: 1.6},
  truta: {name: 'Trừ tà ở thôn trấn', go: 'đi trừ ổ tà tu quấy nhiễu phàm nhân', rep: 2, st: 0.5},
  duoc: {name: 'Hái linh dược nơi cấm địa', go: 'vào cấm địa hái linh dược', rep: 0.6, st: 0.3, herb: 1},
  khoang: {name: 'Giữ mỏ linh khoáng', go: 'đi giữ mỏ linh khoáng trước một tông môn khác', rep: 1, st: 0.8, ore: 1},
  bicanh: {name: 'Thám bí cảnh ngoại vực', go: 'đi dò đường trong một bí cảnh ngoại vực', rep: 0.8, st: 0.4, jade: 1, risk: 1.5},
  luanvo: {name: 'Dự hội luận võ', go: 'thay mặt tông môn dự hội luận võ', rep: 1.6, st: 0.2, xp: 1}};
const TM_TIER = [{name: 'dễ', diff: 8, dur: 300, rep: 20, st: 15, n: 1}, {name: 'vừa', diff: 14, dur: 900, rep: 60, st: 40, n: 2}, {name: 'khó', diff: 20, dur: 2400, rep: 180, st: 120, n: 4}];
const tmOpen = () => S.stage >= 29;
const tmRank = () => { let r = 0; for (let i = 0; i < TM_RANK.length; i++) if (S.tm.rep >= TM_RANK[i][1]) r = i; return r; };
const tmHallCap = () => Math.min(10, 2 + 2 * tmRank());
const tmMemCap = () => 20 + 20 * tmRank() + 10 * tmH('tran');
const tmFoundCost = () => Math.round(200 * econ(S.stage));
const tmHallCost = k => ({stones: Math.round(TM_HALL[k].c0 * econ(S.stage) * Math.pow(1.6, S.tm.halls[k] | 0)), ore: 4 + 2 * (S.tm.halls[k] | 0)});
function tmRep(n) { if (!S.tm.on) return; const r0 = tmRank(); S.tm.rep += n; const r1 = tmRank(); if (r1 > r0) { ck('tmr', S.tm.name, TM_RANK[r1][0].toLowerCase()); log(`${S.tm.name} được công nhận là tông môn ${TM_RANK[r1][0].toLowerCase()}. Điện đường xây cao hơn được, người tìm tới cũng nhiều hơn.`, 'up'); if (hook.rank) hook.rank(r1); } }
function tmFound(name) {
  if (!tmOpen() || S.tm.on) return {err: 'Chưa khai tông được.'};
  name = String(name || '').replace(/[<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 18); if (name.length < 2) return {err: 'Tên tông môn cần ít nhất 2 chữ.'};
  const c = tmFoundCost(); if (S.stones < c) return {err: 'Không đủ linh thạch dựng sơn môn.'};
  S.stones -= c; S.tm.on = true; S.tm.name = name; S.tm.mem = 5; ck('tm', name); if (S.st.f.tonRep) { S.st.f.tonRep = 0; S.tm.rep += 60; } tmBoard(); log(`Chuông khai sơn vang chín hồi: ${name} lập phái, ngươi là tông chủ đời thứ nhất.`, 'ch'); return {ok: true};
}
function tmHallUp(k) {
  if (!S.tm.on || !TM_HALL[k]) return false;
  const c = tmHallCost(k); if ((S.tm.halls[k] | 0) >= tmHallCap() || S.stones < c.stones || S.mats.ore < c.ore) return false;
  S.stones -= c.stones; S.mats.ore -= c.ore; S.tm.halls[k] = (S.tm.halls[k] | 0) + 1; return true;
}
function tmBoard() { const ks = Object.keys(TM_MIS); S.tm.board = TM_TIER.map((t, i) => ({k: pick(ks), tier: i, taken: false})); S.tm.boardT = 600; }
const tmChance = (d, m) => clamp(0.6 + 0.06 * (d.lv - TM_TIER[m.tier].diff) + 0.03 * tmH('vo') + (d.tr === 'lieu' ? 0.08 : d.tr === 'cham' ? 0.04 : 0), 0.08, 0.95);
function tmSend(i, id) {
  const m = S.tm.board[i], d = mhGet(id); if (!S.tm.on || !m || m.taken || !d) return {err: 'Không phái đi được.'};
  if (d.hurt > 0) return {err: `${d.name} đang dưỡng thương.`}; if (d.mis) return {err: `${d.name} đang làm nhiệm vụ khác.`};
  m.taken = true; d.mis = {k: m.k, tier: m.tier, left: TM_TIER[m.tier].dur, p: tmChance(d, m)}; return {ok: true};
}
function tmResolve(d, off, sum) {
  const q = d.mis, M = TM_MIS[q.k], T = TM_TIER[q.tier], ec = econ(S.stage), ok = R() < q.p, got = []; d.mis = null;
  dtXp(d, T.dur * (1 + (ok && M.xp ? 2 : 0)));
  let txt;
  if (ok) {
    const rp = Math.round(T.rep * M.rep), st = Math.round(T.st * ec * M.st); tmRep(rp); S.stones += st; if (sum) sum.stones += st; got.push(`Danh vọng +${rp}`, `+${fmt(st)} linh thạch`);
    if (M.herb) { const n = 8 * T.n; S.mats.herb += n; S.mats.core += 3 * T.n; got.push(`+${n} linh thảo`, `+${3 * T.n} yêu đan`); }
    if (M.ore) { S.mats.ore += 4 * T.n; got.push(`+${4 * T.n} khoáng thạch`); }
    if (M.jade) { S.bc.jade += T.n; got.push(`+${T.n} cổ ngọc`); }
    txt = `${d.name} ${M.go} trở về, việc thành. ${got.join(', ')}.`;
  } else { const rp = Math.round(T.rep * M.rep * 0.1); tmRep(rp); d.hurt = 600 * (M.risk || 1) * (d.tr === 'lieu' ? 1.5 : 1); txt = `${d.name} ${M.go} nhưng thất bại, mang thương tích trở về.`; }
  S.tm.done++; S.tm.log.unshift(txt); if (S.tm.log.length > 4) S.tm.log.length = 4;
  log(txt, ok ? 'loot' : 'bad'); if (sum) sum.mis = (sum.mis || 0) + 1; if (!off && hook.mis) hook.mis(txt, ok);
}
function tmStep(dt, off, sum) {
  const t = S.tm, cap = tmMemCap(), ec = econ(S.stage);
  if (t.mem < cap) { t.memT += dt; const gap = 40 / (1 + 0.5 * tmRank()); while (t.memT >= gap && t.mem < cap) { t.memT -= gap; t.mem++; } } else t.memT = 0;
  const st = 0.04 * ec * t.mem / 60 * dt, h = 0.01 * t.mem / 60 * dt; S.stones += st; sum.stones += st; S.mats.herb += h; sum.herb += h;   // cống nạp của môn nhân
  t.boardT -= dt; if (t.boardT <= 0) tmBoard();
  for (const d of S.mh.list) if (d.mis && !(d.hurt > 0)) { d.mis.left -= dt; if (d.mis.left <= 0) tmResolve(d, off, sum); }
}
function tmInfo() {
  const t = S.tm, o = {open: tmOpen(), on: t.on, cost: tmFoundCost()};
  if (!t.on) return o;
  const r = tmRank(), ec = econ(S.stage), hc = tmHallCap();
  return Object.assign(o, {name: t.name, rank: TM_RANK[r][0], rankI: r, rep: Math.floor(t.rep), nextAt: r + 1 < TM_RANK.length ? TM_RANK[r + 1][1] : 0, mem: t.mem, memCap: tmMemCap(), tribute: 0.04 * ec * t.mem, refresh: Math.max(1, Math.ceil(t.boardT / 60)), done: t.done, log: t.log,
    halls: Object.keys(TM_HALL).map(k => { const L = t.halls[k] | 0, c = tmHallCost(k); return {id: k, name: TM_HALL[k].name, lv: L, now: L ? TM_HALL[k].d(L) : 'Chưa xây', next: TM_HALL[k].d(L + 1), top: L >= 10, cap: L < hc, cost: c.stones, ore: c.ore}; }),
    board: t.board.map((m, i) => { const M = TM_MIS[m.k], T = TM_TIER[m.tier];
      return {i, name: M.name, tier: T.name, min: T.dur / 60, diff: T.diff, taken: m.taken, rw: [`danh vọng ${Math.round(T.rep * M.rep)}`, `${fmt(Math.round(T.st * ec * M.st))} linh thạch`].concat(M.herb ? ['linh thảo, yêu đan'] : [], M.ore ? ['khoáng thạch'] : [], M.jade ? [T.n + ' cổ ngọc'] : [], M.xp ? ['đệ tử tiến bộ nhiều'] : []).join(' · '),
        who: S.mh.list.map(d => ({id: d.id, name: d.name, lv: d.lv, p: tmChance(d, m), busy: d.hurt > 0 ? 'đang dưỡng thương' : d.mis ? 'đang làm nhiệm vụ khác' : ''}))}; })});
}

/* ----- Thiên hạ (mở ở Luyện Khí tầng 7): mười hai đồng đạo cùng lứa tự tu theo thời gian. Thiên Kiêu Bảng là một thang đấu: muốn lên phải thắng người đứng trên ----- */
const TH_TREF = [67, 195, 390, 495, 600, 795, 900, 1140, 3540, 4800];   // giây cho một tiểu cảnh giới của đồng đạo tư chất 1,0, theo từng đại cảnh giới
// Hệ số sức chiến đấu c theo tiểu cảnh giới: đối thủ có 100·P·c máu và 12·P·c công thì ngang ngửa với một người chơi vừa tới tiểu cảnh giới ấy.
// Đo bằng `TH_CAL=1 node tools/sim.js core.js 38 5 ...` (trung vị 5 lần chạy). TH_CL: người đi đường đan, trận hoặc không chọn đạo lộ. TH_CH: kiếm tu, thể tu.
// Đổi cân bằng sức đánh của người chơi thì phải đo lại hai bảng này.
const TH_CL = [[1, 1.13], [5, 1.46], [9, 1.94], [13, 2.5], [17, 3.5], [21, 4.5], [25, 5.2], [29, 6.25], [33, 6.7], [37, 7.9], [38, 9]];
const TH_CH = [[1, 1.18], [5, 1.5], [9, 2], [13, 3.1], [17, 4.6], [21, 6.9], [25, 11], [29, 14.9], [33, 16.9], [37, 21], [38, 23.9]];
const thCurve = (tb, st) => {   // nội suy theo thang log; quá bảng thì mỗi tiểu cảnh giới thêm 12%
  if (st <= tb[0][0]) return tb[0][1];
  for (let i = 1; i < tb.length; i++) if (st <= tb[i][0]) { const [a, ya] = tb[i - 1], [b, yb] = tb[i]; return ya * Math.pow(yb / ya, (st - a) / (b - a)); }
  const [e, ye] = tb[tb.length - 1]; return ye * Math.pow(1.12, st - e);
};
const TH_TAL = [1.15, 1.05, 0.98, 0.92, 0.86, 0.8, 0.75, 0.7, 0.64, 0.58, 0.52, 0.45];
const TH_PERS = {
  hao: {name: 'Hào sảng', d: 'Rộng rãi với bạn. Tặng lễ dễ được lòng, vay thì trả có thêm.'},
  ngao: {name: 'Cao ngạo', d: 'Coi trời bằng vung. Thua thì ghi hận, lễ vật khó lay.'},
  tram: {name: 'Âm trầm', d: 'Ít nói, tính kỹ. Có oán thì không báo ngay mà chờ dịp.'},
  chinh: {name: 'Chính trực', d: 'Trọng chữ tín. Vay thì trả, thua thì phục.'},
  si: {name: 'Si võ', d: 'Chỉ mê đánh. Tỷ thí với kẻ này, thắng thua gì cũng thêm thân.'},
  tham: {name: 'Tham tài', d: 'Thấy lợi thì cười. Lễ vật rất hiệu nghiệm, cho vay thì liệu mà đòi.'}};
const TH_PATH = {   // w: thiên về chiến đấu tới đâu (1 = mạnh như kiếm tu, thể tu; 0 = như đan tu, trận tu); hp·atk giữ quanh 1 để chỉ đổi dáng đánh
  kiem: {name: 'Kiếm tu', hp: 0.85, atk: 1.18, w: 0.9}, the: {name: 'Thể tu', hp: 1.3, atk: 0.77, w: 0.85}, dan: {name: 'Đan tu', hp: 1, atk: 1, w: 0.1}, tran: {name: 'Trận tu', hp: 1.1, atk: 0.91, w: 0.2}};
const TH_MILE = {10: 'một túi linh thạch', 7: '2 viên Phá Cảnh Đan', 5: '1 viên Tẩy Tủy Đan', 3: 'ngộ tính, khí vận, căn cốt mỗi thứ +1', 1: 'danh hiệu Thiên kiêu đệ nhất: tốc độ tu luyện vĩnh viễn +10%'};
const thGet = id => S.th.npcs.find(n => n.id === id);
const thRank = () => S.th.order.indexOf('me') + 1;
const thTier = r => r < -60 ? 'tử thù' : r < -25 ? 'có oán' : r < 25 ? 'sơ giao' : r < 60 ? 'đạo hữu' : 'tri kỷ';
const thRel = (n, d) => thRelSet(n, n.rel + d);
function thRelSet(n, v) {   // đổi hảo cảm; lần đầu thành đạo hữu, tri kỷ hay kẻ thù thì chép vào truyện ký (mỗi loại chỉ chép ba người đầu, kẻo truyện ký thành danh bạ)
  const r0 = n.rel; n.rel = clamp(v, -100, 100); n.ck = n.ck | 0;
  if (r0 < 60 && n.rel >= 60 && !(n.ck & 2)) { n.ck |= 3; if ((S.st.f.tk = (S.st.f.tk | 0) + 1) <= 3) ck('thtk', n.name); }
  else if (r0 < 25 && n.rel >= 25 && !(n.ck & 1)) { n.ck |= 1; if ((S.st.f.fr = (S.st.f.fr | 0) + 1) <= 3) ck('thfr', n.name); }
  else if (r0 > -25 && n.rel <= -25 && !(n.ck & 4)) { n.ck |= 4; if ((S.st.f.foe = (S.st.f.foe | 0) + 1) <= 3) ck('thfoe', n.name); }
}
const thTkMax = () => fruit('dong') ? 3 : 2;   // số buổi luận đạo trữ được
const thTkSec = () => fruit('dong') ? 300 : 600;   // bao lâu hồi một buổi
const thNear = n => !!n && Math.abs(n.rel) >= 25;   // bạn hoặc kẻ thù: tin về họ mới đáng nổi lên
const thPX = () => S.stage + clamp(S.tu / stageInfo(S.stage).need, 0, 1);   // vị trí của ngươi trên thang cảnh giới, tính cả phần lẻ
const thBias = px => clamp(2.6 * (1 - (px - 6) / 27), 0, 2.6);   // lúc mới lên bảng cả lứa đi trước ngươi chừng 2 đến 3 tiểu cảnh giới; tới Đại Thừa thì ngươi đã ở giữa đám đông
function thNews(x, hot) { const t = S.th; t.news.unshift({x, h: hot ? 1 : 0}); if (t.news.length > 16) t.news.length = 16; }
function thNames() {   // mười hai cái tên, không trùng chữ cuối, không trùng tên ngươi
  const used = [], out = [];
  for (let i = 0; i < TH_TAL.length; i++) { let name; do { name = pick(MH_HO) + ' ' + pick(MH_TEN); } while (used.includes(name.split(' ').pop()) || name === S.name); used.push(name.split(' ').pop()); out.push(name); }
  return out;
}
function thInit() {
  const t = S.th, pers = Object.keys(TH_PERS), paths = Object.keys(TH_PATH), k = S.stage < 9 ? 5 : 8;
  const names = Array.isArray(t.names) && t.names.length === TH_TAL.length ? t.names : thNames(), seed = t.seed || null;   // đời bắt đầu từ bản 0.10 thì tên đã có sẵn từ lúc nhập đạo
  t.npcs = TH_TAL.map((tal, i) => {
    const name = names[i];
    const off = (tal - 0.8) * 8;   // khoảng cách tự nhiên với ngươi, tính bằng tiểu cảnh giới: thiên tư cao thì đi trước
    return {id: 'n' + (i + 1), name, g: clamp(Math.round(4.6 - i * 0.4 + rf(-0.6, 0.6)), 0, 5), tr: pick(pers), path: i < 3 ? pick(['kiem', 'the', 'kiem', 'the', 'tran']) : pick(paths), tal, off, d: rf(-0.4, 0.4), x: Math.max(0, thPX() + off * k / 8 + thBias(thPX()) + rf(-0.4, 0.4)), rel: frv('ve', 'veRel') + (seed && seed.i === i ? seed.rel : 0), cdG: 0, cdT: 0, cdD: 0, w: 0, l: 0, pw: 0, pl: 0};
  });
  t.order = t.npcs.slice().sort((a, b) => b.x - a.x).map(n => n.id).concat(['me']); t.best = t.order.length; t.news = [];
  thNews('Thiên Kiêu Bảng đã khắc tên mười hai người cùng lứa. Tên ngươi được thêm vào cuối bảng.', 1);
  if (seed && t.npcs[seed.i]) { const n = t.npcs[seed.i]; n.ck = (n.rel >= 60 ? 3 : n.rel >= 25 ? 1 : 0) | (n.rel <= -25 ? 4 : 0); if (n.rel >= 60) S.st.f.tk = (S.st.f.tk | 0) + 1; }   // có Nhân duyên thì người gặp bên suối đã là tri kỷ từ trước khi lên bảng
}
/* Cho truyện mở đầu: tên ngươi, tên mười hai người cùng lứa theo thứ tự khắc trên bậc đá, và tên các đời trước */
function introInfo() {
  if (S.created && !S.th.npcs.length && !(Array.isArray(S.th.names) && S.th.names.length >= 12)) S.th.names = thNames();   // bản lưu cũ xem lại truyện: đặt tên luôn từ bây giờ, Thiên Kiêu Bảng về sau dùng đúng những tên này
  return {name: S.name, lives: metaLives(), names: (S.th.npcs.length ? S.th.npcs.map(n => n.name) : S.th.names || []).slice(0, 12), past: S.meta.past.map(p => p.name).filter(Boolean)};
}
function thFoe(n) {   // một đồng đạo lúc ra tay: sức theo tiểu cảnh giới, đạo lộ và thiên tư
  const st = Math.floor(n.x), pm = st >= 9 ? TH_PATH[n.path] : {hp: 1, atk: 1, w: 0.5};
  const c = thCurve(TH_CL, st) * Math.pow(thCurve(TH_CH, st) / thCurve(TH_CL, st), pm.w) * (0.6 + 0.55 * n.tal), P = power(st) * c;
  return {name: n.name, hp: 100 * P * pm.hp, atk: 12 * P * pm.atk, pvp: true};
}
const thEff = n => n.x + (Math.floor(n.x) >= 9 ? (TH_PATH[n.path].w - 0.5) * 2 : 0) + (n.tal - 0.8);   // sức đánh quy ra tiểu cảnh giới, dùng khi các đồng đạo đấu nhau
function thOdds(n) { const f = thFoe(n), x = threatOf(f.hp, f.atk, false, true); return x < 0.45 ? 'chắc thắng' : x < 0.8 ? 'nhỉnh hơn' : x < 1.2 ? 'ngang ngửa' : x < 1.8 ? 'lép vế' : 'quá sức'; }
function thNpcDuel() {   // các đồng đạo tự thách đấu nhau: kẻ đứng dưới mà cảnh giới cao hơn thì dễ thắng
  const o = S.th.order, i = ri(1, o.length - 1); if (o[i] === 'me' || o[i - 1] === 'me') return;
  const lo = thGet(o[i]), hi = thGet(o[i - 1]);
  if (R() < 1 / (1 + Math.exp(-(thEff(lo) - thEff(hi)) * 1.5)) - 0.12) { o[i - 1] = lo.id; o[i] = hi.id; lo.w++; hi.l++; thNews(`${lo.name} thắng ${hi.name}, lên hạng ${i}.`, thNear(lo) || thNear(hi)); }
}
function thReward(k) {
  if (k === 10) { const st = Math.round(15 * econ(S.stage)); S.stones += st; return `${fmt(st)} linh thạch`; }
  if (k === 7) { S.pills.pc += 2; return TH_MILE[7]; }
  if (k === 5) { S.pills.tt += 1; return TH_MILE[5]; }
  if (k === 3) { for (const a of ['ngo', 'van', 'cot']) S.attr[a] = Math.min(10, S.attr[a] + 1); return TH_MILE[3]; }
  S.th.first = true; return TH_MILE[1];
}
const TH_SAY = {   // lời sau trận, theo tính người: [ngươi thắng, ngươi thua]
  hao: ['«Thua tâm phục khẩu phục! Hôm nào uống với ta một chén.»', '«Đạo hữu còn non tay, nhưng có gan. Ta thích.»'],
  ngao: ['«Lần sau sẽ không như vậy.» Đối phương phất tay áo bỏ đi, không nhìn ngươi lấy một lần.', '«Biết lượng sức thì tốt.» Đối phương không buồn nhìn lại.'],
  tram: ['Đối phương chỉ gật đầu, không nói một lời. Ánh mắt ấy ngươi không đọc được.', 'Đối phương thu chiêu, lặng lẽ rời đi.'],
  chinh: ['«Đạo hữu thắng đường đường chính chính. Bội phục.»', '«Đa tạ đã nhường. Mong ngày tái đấu.»'],
  si: ['«Sảng khoái! Đánh nữa, đánh nữa!»', '«Chưa đã! Luyện thêm rồi tìm ta.»'],
  tham: ['«Thua thì thua, miễn không mất linh thạch.»', '«Hạng này có bổng lộc đấy, ta không nhường đâu.»']};
function thFeel(n, win) {   // hảo cảm đổi bao nhiêu sau một trận: đa số thua vẫn phục, chỉ kẻ cao ngạo và âm trầm mới ghi hận
  const d = {hao: [3, 4], ngao: [-10, 0], tram: [-6, 0], chinh: [4, 3], si: [6, 6], tham: [0, 2]}[n.tr][win ? 0 : 1];
  return d < 0 && n.rel >= 25 ? Math.ceil(d / 3) : d;   // đã là bạn thì chỉ hơi mất mặt
}
function thDuelCheck(id) {
  const n = thGet(id), now = S.stat.play; if (!thOpen() || !n) return {err: 'Không tìm thấy người này.'};
  if (S.kiep || S.bc.run) return {err: 'Lúc này không tỷ thí được.'};
  if (now < n.cdD) return {err: `${n.name} vừa đấu xong, chừng ${Math.ceil((n.cdD - now) / 60)} phút nữa mới nhận lời.`};
  if (S.hpf < 0.5) return {err: 'Sinh mệnh dưới 50%. Dưỡng thương rồi hãy tỷ thí.'};
  return {ok: true};
}
function thDuel(id, hits) {   // hits: kết quả ba nhịp chạm lấy khí thế trước trận
  const c = thDuelCheck(id); if (c.err) return c;
  const n = thGet(id), t = S.th, friendly = n.rel >= 25, q = (hits || []).filter(x => x > 0).length, pf = (hits || []).filter(x => x === 2).length, bonus = 0.08 * (q - pf) + 0.12 * pf;
  duelBuff = bonus; const r = duel(thFoe(n)); duelBuff = 0;
  n.cdD = S.stat.play + 180;
  const r0 = thRank(), ni = t.order.indexOf(n.id) + 1; let up = 0;
  if (r.win) { n.l++; n.pw++; t.wins++; if (ni < r0 && r0 - ni <= 3) { t.order.splice(r0 - 1, 1); t.order.splice(ni - 1, 0, 'me'); up = r0 - ni; } S.insight = clamp(S.insight + 2, -20, 30); tmRep(up ? 20 : 8); }
  else { n.w++; n.pl++; t.losses++; S.hpf = Math.max(S.hpf, friendly ? 0.3 : 0.12); }
  const dr = thFeel(n, r.win), say = TH_SAY[n.tr][r.win ? 0 : 1];
  thRel(n, dr);
  const rank = thRank(), miles = [];
  if (rank < t.best) { let mk = 0; for (let k = t.best - 1; k >= rank; k--) if (TH_MILE[k] && !t.got[k]) { t.got[k] = 1; mk = k; miles.push(`Lần đầu lên hạng ${k}: ${thReward(k)}.`); } t.best = rank; if (mk) ck('thup', mk); }
  if (r.win && !S.st.f.w1) { S.st.f.w1 = 1; ck('thwin', n.name); }
  const line = r.win ? (up ? `Ngươi thắng ${n.name}, lên hạng ${rank} Thiên Kiêu Bảng.` : `Ngươi thắng ${n.name} trong một trận tỷ thí.`) : `Ngươi thua ${n.name} trong một trận tỷ thí.`;
  thNews(line, 1); log(line + (miles.length ? ' ' + miles.join(' ') : ''), r.win ? 'up' : 'bad');
  return {win: r.win, name: n.name, up, rank, dr, say, tier: thTier(n.rel), bonus, miles, friendly, lost: r.lost};
}
const thGiftCost = () => Math.round(6 * econ(S.stage));
function thGift(id) {
  const n = thGet(id), now = S.stat.play, c = thGiftCost(); if (!thOpen() || !n) return {err: 'Không tìm thấy người này.'};
  if (n.rel >= 40) return {err: 'Lễ vật chỉ mua được chữ quen. Muốn thân hơn nữa thì phải cùng luận đạo, tỷ thí, giúp nhau lúc khó.'};
  if (now < n.cdG) return {err: `Vừa tặng lễ xong. Chừng ${Math.ceil((n.cdG - now) / 60)} phút nữa hãy tặng tiếp.`};
  if (S.stones < c) return {err: 'Không đủ linh thạch sắm lễ.'};
  S.stones -= c; n.cdG = now + 120;
  const d = Math.max(1, Math.round(8 * ({hao: 1.25, tham: 1.75, ngao: 0.5}[n.tr] || 1) * (n.rel < -25 ? 0.5 : 1) * (1 + frv('ve', 'veGift')))), t0 = thTier(n.rel); thRelSet(n, Math.min(Math.max(n.rel, 40), n.rel + d));
  const up = thTier(n.rel) !== t0;
  return {ok: true, d, tier: up ? thTier(n.rel) : '', duyen: up && fruit('ve') && n.rel >= 25 && t0 === 'sơ giao' ? String(100 * frv('ve', 'veTu')).replace('.', ',') + '%' : ''};
}
function thTalk(id) {
  const n = thGet(id), now = S.stat.play; if (!thOpen() || !n) return {err: 'Không tìm thấy người này.'};
  if (n.rel < 25) return {err: 'Chưa đủ thân để luận đạo. Phải là đạo hữu trở lên.'};
  if (S.th.tk < 1) return {err: `Vừa luận đạo xong, tâm trí chưa lắng. Chừng ${Math.ceil((thTkSec() - S.th.tkT) / 60)} phút nữa mới luận tiếp được.`};
  if (now < n.cdT) return {err: `Vừa luận đạo với người này. Chừng ${Math.ceil((n.cdT - now) / 60)} phút nữa hãy tìm lại.`};
  n.cdT = now + 600; S.th.tk--; const g = rate() * 60 * (1 + 0.15 * clamp(n.x - thPX(), -2, 4)) * (1 + frv('dong')); addTu(g); S.insight = clamp(S.insight + 2, -20, 30); thRel(n, 3);
  return {ok: true, tu: g};
}
function thStep(dt, off, sum) {
  const t = S.th; if (!t.npcs.length) thInit();
  const k = off ? 0.4 : 1, now = S.stat.play, px = thPX();
  if (S.stage > LAST && !t.asc) {   // ngươi phi thăng: những ai đã đứng ở đỉnh Độ Kiếp cũng vượt kiếp theo
    t.asc = true; const up = t.npcs.filter(n => n.x >= LAST + 0.9); for (const n of up) n.x = LAST + 1 + rf(0, 0.3);
    if (up.length) { const names = up.slice(0, 3).map(n => n.name).join(', ') + (up.length > 3 ? ` cùng ${up.length - 3} người nữa` : ''); thNews(`${names} cũng vượt kiếp phi thăng.`, 1); log(`Ngươi không phải kẻ duy nhất của lứa này vượt được kiếp cuối: ${names} cũng đã qua.`, 'ev'); }
  }
  if (t.tk < thTkMax()) { const T = thTkSec(); t.tkT += dt; if (t.tkT >= T) { t.tkT -= T; t.tk++; } } else t.tkT = 0;   // sức luận đạo: 10 phút hồi một buổi, trữ được 2 (có đạo quả Tri âm thì 5 phút một buổi, trữ được 3)
  for (const n of t.npcs) {
    if (n.off == null) { n.off = (n.tal - 0.8) * 8; n.d = 0; }
    const st = Math.floor(n.x), cur = stageInfo(st), m = clamp(1 + 0.5 * (n.off + n.d + thBias(px) - (n.x - px)), 0, 4);
    const x1 = n.x + dt * k * m * rf(0.7, 1.3) / TH_TREF[Math.min(9, cur.r)];
    if (Math.floor(x1) > st) {
      const nx = stageInfo(st + 1);
      if (nx.r !== cur.r) {
        const hot = thNear(n);
        if (nx.r >= 2 && R() > clamp(0.7 + 0.3 * (n.tal - 0.8), 0.45, 0.92)) {
          n.x = st + 0.5; n.d = Math.max(-1.2, n.d - 0.2); thNews(`${n.name} độ kiếp thất bại, phải bế quan dưỡng thương.`, hot);
          if (n.rel >= 25) log(`Nghe tin ${n.name} độ kiếp thất bại, đang bế quan dưỡng thương.`, 'ev');
          continue;
        }
        const rn = nx.r >= 9 ? 'phi thăng thành Chân Tiên' : REALMS[nx.r].name;
        thNews(`${n.name} đột phá ${rn}.`, hot);
        if (hot) log(n.rel > 0 ? `Tin vui: ${n.name} đột phá ${rn}.` : `Kẻ có oán với ngươi, ${n.name}, vừa đột phá ${rn}.`, 'ev');
      }
    }
    n.x = Math.min(x1, S.stage > LAST ? LAST + 8 : LAST + 0.99);   // chưa ai trong lứa này phi thăng trước ngươi: tới Độ Kiếp thì cả bảng dồn lại, ngôi đầu định ở đó
  }
  t.t += dt * k;
  if (t.t >= 240) {
    t.t = 0; thNpcDuel();
    for (const z of t.npcs) z.d *= 0.85;   // chuyện cũ nguôi dần
    const n = pick(t.npcs); n.d = clamp(n.d + rf(-0.4, 0.4), -1.2, 1.2);   // phong độ lên xuống
    if (R() < 0.1) {   // thỉnh thoảng có người gặp kỳ ngộ hoặc gặp nạn
      const z = pick(t.npcs), up = R() < 0.6; z.d = clamp(z.d + (up ? 0.9 : -0.9), -1.2, 1.2);
      thNews(up ? `Nghe đồn ${z.name} gặp kỳ ngộ trong một bí cảnh, tu vi tăng vọt.` : `${z.name} luyện công nóng vội, khí huyết nghịch hành, phải tĩnh dưỡng một thời gian.`, thNear(z));
    }
  }
  t.pay += dt; if (t.pay >= 600) { t.pay -= 600; const st = Math.round(econ(S.stage) * 3 * (t.order.length + 1 - thRank())); S.stones += st; sum.stones += st; }   // bổng lộc theo hạng
  for (const d of t.debts.slice()) if (now >= d.due) {   // nợ tới hạn: trả hay quỵt là ở tính người
    t.debts.splice(t.debts.indexOf(d), 1); const n = thGet(d.id); if (!n) continue;
    const m = n.tr === 'chinh' || n.tr === 'hao' || n.tr === 'si' ? 1.5 : n.tr === 'ngao' ? 1.2 : R() < 0.5 ? 1 : 0;
    if (m) { const st = Math.round(d.amt * m); S.stones += st; thRel(n, 4); log(`${n.name} mang ${fmt(st)} linh thạch tới trả nợ${m > 1 ? ', có thêm phần tạ ơn' : ''}.`, 'loot'); }
    else { thRel(n, -6); if (!S.st.f.debt) { S.st.f.debt = 1; ck('thdebt', n.name); } log(`${n.name} biệt tăm cùng ${fmt(d.amt)} linh thạch ngươi cho vay. Hỏi thăm thì chỉ nhận được một nụ cười.`, 'bad'); }
  }
}
function thInfo() {
  if (!thOpen()) return {open: false};
  const t = S.th; if (!t.npcs.length) thInit();
  const now = S.stat.play, rank = thRank(), wait = x => Math.max(0, Math.ceil((x - now) / 60));
  let next = 0; for (const k of [10, 7, 5, 3, 1]) if (!t.got[k] && k < t.best) { next = k; break; }
  return {open: true, rank, total: t.order.length, best: t.best, wins: t.wins, losses: t.losses, gift: thGiftCost(), first: !!t.first, news: t.news.slice(0, 12).map(x => typeof x === 'string' ? {x, h: 0} : x), soul: thSoul(), next, nextRw: next ? TH_MILE[next] : '', tk: t.tk, tkMax: thTkMax(), tkWait: t.tk < thTkMax() ? Math.ceil((600 - t.tkT) / 60) : 0, debts: t.debts.length,
    stipend: Math.round(econ(S.stage) * 3 * (t.order.length + 1 - rank)),
    list: t.order.map((id, i) => {
      if (id === 'me') return {me: true, name: S.name, rank: i + 1, realm: stageName(S.stage).full, path: S.path ? PATHS[S.path].name : ''};
      const n = thGet(id), st = Math.floor(n.x);
      return {id, name: n.name, rank: i + 1, stage: st, realm: stageName(st).full, path: st >= 9 ? TH_PATH[n.path].name : '', pers: TH_PERS[n.tr].name, persd: TH_PERS[n.tr].d, root: ROOTS[n.g].name, g: n.g,
        rel: n.rel, tier: thTier(n.rel), pw: n.pw, pl: n.pl, odds: thOdds(n), cdD: wait(n.cdD), cdG: wait(n.cdG), cdT: wait(n.cdT), takes: i + 1 < rank && rank - (i + 1) <= 3, above: i + 1 < rank,
        giftMax: n.rel >= 40, canTalk: n.rel >= 25, met: !!(t.seed && id === 'n' + (t.seed.i + 1)), owes: t.debts.some(d => d.id === id), lead: Math.floor(n.x) - S.stage};
    })};
}

/* ----- Truyện ký, cốt truyện, kết cục, luân hồi (bản 0.6) -----
   Nguyên tắc: ghi sự thật trước, lời văn tính sau. Mọi việc lớn của đời tu được ghi vào S.ck, lúc xem mới viết thành câu.
   Cốt truyện có mười hồi, mỗi đại cảnh giới một hồi; lựa chọn cộng vào ba hướng (tình, đạo, chấp) và để lại cờ trong S.st.f.
   Hồi truyện và chuỗi kỳ ngộ không bao giờ hết hạn: tới chậm thì vẫn gặp, chỉ là gặp muộn.
   S.meta sống qua các đời: số đời đã qua, kết cục đã thấy, đạo quả, manh mối. */
const NUM_HOI = ['một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười'], NUM_THU = ['nhất', 'hai', 'ba', 'tư', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười'];
const numW = n => NUM_HOI[n - 1] || String(n), thuW = n => NUM_THU[n - 1] || String(n);   // «quyển ba», «đời thứ tư»
const nYear = a => String(Math.floor(a)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');   // tuổi viết đủ số, không rút gọn thành vạn
const ST_AT = [2, 9, 13, 17, 21, 25, 29, 33, 37];   // hồi 1 tới 9 mở ở tiểu cảnh giới nào; hồi 10 mở lúc phi thăng
const AX_NAME = {t: 'Tình', d: 'Đạo', c: 'Chấp'}, CLUE_NAME = {1: 'lời dặn ở trang cuối', 2: 'bí mật của tấm bia', 3: 'nét chữ'};
const metaLives = () => (S.meta && S.meta.lives) | 0;
const legacy = () => Math.min(1.5, 0.5 * metaLives());   // mỗi đời đã qua: tu luyện nhanh thêm 50%, tối đa 150%
const fruit = k => !!S.meta.fruit[k] && S.meta.fruit[k] <= S.meta.lives;   // đạo quả chỉ có tác dụng từ đời sau đời hái được nó
/* Đạo quả (bản 0.11). Mỗi kết cục để lại một đạo quả đổi cách chơi của các đời sau, không chỉ cộng vài phần trăm. Gặp lại kết cục cũ thì quả ấy chín thêm một bậc, tối đa bậc 3.
   Mọi con số theo bậc nằm ở FR (ô đầu là «chưa có»). Bậc 1 không thấp hơn bản 0.10 ở chỗ nào, nên bản lưu cũ chỉ được thêm chứ không mất. */
const FR = {den: [0, 0.1, 0.18, 0.26], doat: [0, 0.12, 0.2, 0.28], veRel: [0, 15, 25, 35], veGift: [0, 0.25, 0.5, 0.75], veKit: [0, 200, 400, 600], veTu: [0, 0.01, 0.015, 0.02], dong: [0, 2, 2.5, 3], tat: [0, 0.04, 0.06, 0.08], van: [0, 0.05, 0.06, 0.07]};
const fruitLv = k => fruit(k) ? clamp((S.meta.ends[k] | 0) - (S.st.end === k ? 1 : 0), 1, 3) : 0;   // bậc đang có tác dụng: số đời trước đã khép lại bằng kết cục ấy
const fruitNextLv = k => S.meta.fruit[k] ? clamp(S.meta.ends[k] | 0, 1, 3) : 0;                       // bậc sẽ có ở đời sau, tính cả kết cục của đời này
const frv = (k, t) => FR[t || k][fruitLv(k)];
const zenN = () => fruit('den') ? 4 : 5;                       // Tĩnh tâm: giữ nhịp bốn hơi là nhập định
const loiAn = () => fruit('tat') ? 1 + (S.stat.kiep | 0) : 0;   // Vô lộ: ấn đầu có sẵn từ lúc nhập đạo, mỗi kiếp vượt qua giữ thêm một ấn
const loiMul = () => 1 + frv('tat') * loiAn();
const lamps = () => fruit('van') ? Math.max(2, END_ORDER.filter(fruit).length) : 0;   // Vạn đăng: mỗi kết cục từng đi tới là một ngọn đèn; đã có Vạn đăng thì ít nhất là hai ngọn
const vanMul = () => 1 + frv('van') * lamps();
const triN = () => thOpen() ? S.th.npcs.filter(n => n.rel >= 60).length : 0;
const friendN = () => thOpen() ? S.th.npcs.filter(n => n.rel >= 25).length : 0;   // đạo hữu trở lên (tính cả tri kỷ)
const duyenMul = () => 1 + frv('ve', 'veTu') * friendN();                          // Nhân duyên: càng nhiều người thân, tu càng nhanh
const fireOf = (boss, pvp) => fruit('doat') ? (boss || pvp ? 0.12 : 0.3) : 0;   // Tiên hỏa: phần sinh mệnh đối thủ bị thiêu ngay ở đòn mở đầu
const clue = k => !!S.meta.clues[k];
const ins = x => { S.insight = clamp(S.insight + x, -20, 30); };
const stTri = () => S.th.npcs.filter(n => n.rel >= 60);
const stKeep = (a, b, c, d) => ({ten: a, chep: b, dot: c})[S.st.f.keep] || d || '';
const CK_MINOR = {boss: 1, thup: 1, bcdie: 1, kfail: 1, thamb: 1, thfr: 1};
function ck(k, ...v) {
  if (!Array.isArray(S.ck)) S.ck = [];
  S.ck.push({a: Math.round(S.age * 10) / 10, s: S.stage, k, v});
  if (S.ck.length > 240) { const i = S.ck.findIndex((e, j) => j > 1 && CK_MINOR[e.k]); S.ck.splice(i > 1 ? i : 2, 1); }   // đầy thì bỏ bớt việc nhỏ, cũ nhất trước
}
function stFail(name, kiep) { const f = S.st.f; f.kf = (f.kf | 0) + 1; if (f.kf === 1) ck('kfail', name, kiep ? 1 : 0); }   // chỉ chép lần vấp đầu ở mỗi cửa ải; số lần vấp ghi vào dòng đột phá
const CK_REALM = [null, 'trúc cơ thành công, chân khí hóa lỏng', 'kết thành kim đan, người đời từ đó gọi một tiếng chân nhân', 'phá đan thành anh', 'bước vào Hóa Thần, thần thức phủ ngàn dặm',
  'xé mở hư không, bước vào Luyện Hư', 'thần thể hợp nhất, bước vào Hợp Thể', 'đạo thành hình, bước vào Đại Thừa', 'kiếp vân tụ lại không tan: bắt đầu Độ Kiếp', 'vượt cửu trọng lôi kiếp, rời khỏi phàm giới'];
function ckLine(e) {   // một việc đã ghi thành một vế câu, chưa có năm tháng; {raw} là câu đứng riêng
  const v = e.v || [];
  switch (e.k) {
    case 'born': return {raw: `${v[1] > 1 ? `Đời thứ ${thuW(v[1])}. ` : ''}${S.name} mang ${ROOTS[v[0]].name.toLowerCase()}. Năm mười sáu tuổi, ${v[2] ? 'một đêm mưa, có người áo xám xách đèn đồng ghé trú dưới hiên' : 'một tu sĩ vân du ghé qua thôn'}, trắc linh căn cho, để lại quyển Dẫn Khí Quyết rồi đi.${v[1] > 1 ? ' Lúc đặt tay lên trắc linh thạch, có cảm giác như đã từng làm việc này.' : ''}${v[2] ? ' Hết mùa đông thì lên núi, và thấy tên mình đã khắc sẵn trên bậc đá đầu tiên, dưới mười hai cái tên khác.' : ''}`};
    case 'gap': return {raw: `Quãng đời từ đó tới năm ${nYear(v[0])} tuổi không ai chép lại. Khi truyện ký này bắt đầu, ${S.name} đã ở ${v[1]}${v[2] ? ', theo đường ' + v[2] : ''}${v[3] ? ', là tông chủ ' + v[3] : ''}.`};
    case 'realm': return CK_REALM[v[0]] + (v[2] >= 2 ? ` sau ${v[2]} lần thất bại` : '') + (v[1] === 1 ? ', sớm hơn người thường cả một đời' : v[1] === 2 ? ', khi thọ nguyên đã gần cạn' : '');
    case 'kfail': return v[1] ? `độ kiếp ${v[0]} thất bại, trọng thương` : `xung kích ${v[0]} thất bại, chân khí phản phệ`;
    case 'path': return v[1] ? `bỏ đường ${v[1]}, chuyển sang ${v[0]}` : `chọn con đường ${v[0]}`;
    case 'boss': return `hạ ${v[0]} ở ${v[1]}`;
    case 'bc': return `lần đầu đi hết chín tầng ${v[0]}`;
    case 'bcdie': return `gục ở tầng ${v[1]} của ${v[0]}, tỉnh lại ngoài cửa bí cảnh`;
    case 'mh': return `thu đệ tử đầu tiên, ${v[0]}`;
    case 'tm': return `khai tông lập phái, đặt tên ${v[0]}`;
    case 'tmr': return `${v[0]} được công nhận là tông môn ${v[1]}`;
    case 'pt': return `lấy ${v[0]} làm pháp tắc chủ tu`;
    case 'pt9': return `pháp tắc ${v[0]} viên mãn`;
    case 'thwin': return `lần đầu thắng tỷ thí, hạ ${v[0]}`;
    case 'thup': return v[0] === 1 ? 'đứng đầu Thiên Kiêu Bảng' : `lên hạng ${v[0]} Thiên Kiêu Bảng`;
    case 'thfr': return `kết giao với ${v[0]}`;
    case 'thtk': return `cùng ${v[0]} thành tri kỷ`;
    case 'thfoe': return `kết oán với ${v[0]}`;
    case 'thamb': return v[1] ? `bị ${v[0]} phục kích giữa đường, đánh lui được` : `bị ${v[0]} phục kích giữa đường, mất sạch linh thạch mang theo`;
    case 'thdebt': return `cho ${v[0]} vay linh thạch, bị quỵt`;
    case 'ach': return `đạt thành tựu «${v[0]}»`;
    case 'lt0': return `sau một trận mưa, nhặt được ba quả trứng linh thú trong hốc đá; giữ lại quả ${v[0]}`;
    case 'lt1': return `ấp nở một con ${v[0]}, tư chất ${v[1]} phẩm${S.lt.b ? ', đặt tên là ' + S.lt.b.name : ''}`;
    case 'ltev': return `${S.lt.b ? S.lt.b.name : 'linh thú'} hóa hình thành ${v[0]}`;
    case 'ltg': return `lúc độ kiếp, ${v[0]} lao ra đỡ thay một đạo lôi`;
    case 'ltb': return `${v[0]} nhận ngươi làm bản mệnh chi chủ`;
    case 'ltre': return `mới dọn vào động phủ đã thấy một con ${v[1]} ngồi chờ sẵn ở cửa, như biết trước ngươi sẽ tới; gọi thử «${v[0]}» thì nó vẫy đuôi`;
    case 'ldwin': return `lần đầu lên Lôi Đài, thắng bóng của ${v[0]}, một tu sĩ ở giới khác`;
    case 'ldpast': return 'gặp bóng tiền kiếp của chính mình trên Lôi Đài, và thắng';
    case 'st': case 'ch': return v[0];
    case 'end': return ENDS[v[0]] ? `đứng trước ngọn đèn ở tận cùng con đường, và ${ENDS[v[0]].ck}` : '';
  }
  return '';
}
function chronicle() {   // viết truyện ký từ các việc đã ghi: mỗi đại cảnh giới một quyển
  const books = []; let cur = null, prev = -1, same = 0;
  for (const e of S.ck || []) {
    const c = ckLine(e); if (!c) continue;
    const r = Math.min(9, stageInfo(e.s).r);
    if (!cur || cur.r !== r) { cur = {r, title: `Quyển ${numW(books.length + 1)} · ${REALMS[r].name}`, lines: []}; books.push(cur); prev = -1; }
    if (c.raw) { cur.lines.push(c.raw); continue; }
    const a = Math.floor(e.a); same = a === prev ? same + 1 : 0; prev = a;
    cur.lines.push((same === 0 ? `Năm ${nYear(a)} tuổi, ` : ['Cũng năm ấy, ', 'Ít lâu sau, ', 'Trong năm, '][(same - 1) % 3]) + c + '.');
  }
  const m = S.meta, past = m.past.map(p => `Đời thứ ${thuW(p.n)}: ${p.name}, ${ROOTS[p.g].name.toLowerCase()}${p.path && PATHS[p.path] ? ', ' + PATHS[p.path].name.toLowerCase() : ''}${p.sect ? ', tông chủ ' + p.sect : ''}. Phi thăng năm ${nYear(p.age)} tuổi. Kết cục: ${ENDS[p.end] ? ENDS[p.end].title : 'không rõ'}.`);
  const head = `${S.name} · đời thứ ${thuW(m.lives + 1)}`, end = S.st.end && ENDS[S.st.end] ? ENDS[S.st.end].title : '';
  let plain = `ĐĂNG TIÊN LỘ · TRUYỆN KÝ\n${head}\n`;
  for (const b of books) plain += `\n${b.title}\n${b.lines.join(' ')}\n`;
  if (end) plain += `\nKết cục: ${end}.\n`;
  if (S.st.endTxt && S.st.endTxt.epi && S.st.endTxt.epi.length) plain += `\nVề sau\n${S.st.endTxt.epi.join('\n')}\n`;
  if (past.length) plain += `\nTiền kiếp\n${past.join('\n')}\n`;
  plain += '\nChơi tại: https://techeese.github.io/dang-tien-lo/';
  return {head, books, past, end, plain, n: (S.ck || []).length};
}

/* Mười hồi truyện. Mỗi hồi là một hàm dựng cảnh theo tình trạng lúc mở: {title, paras, opts}.
   Mỗi lựa chọn: ax (tình t, đạo d, chấp c), run() trả {text, fx}, ck là vế câu cho truyện ký. */
let curSt = null;
const ST_ORD = {3: [2, 1, 0], 4: [1, 2, 0], 7: [2, 0, 1], 8: [1, 2, 0], 9: [2, 0, 1]};   // thứ tự bày lựa chọn của vài hồi, để không hướng nào (tình, đạo, chấp) luôn nằm ở một vị trí
const STORY = [null,
() => { const P = ['Quyển Dẫn Khí Quyết mà vị tu sĩ vân du để lại, ngươi đã thuộc từng chữ. Chỉ còn trang cuối là chưa đọc được: nó dày gấp đôi các trang khác, hai tờ dính vào nhau bằng một lớp sáp xám, mép sáp còn in nửa dấu ngón tay.',
  'Có người đã giấu thứ gì đó ở đây, và không muốn nó bị đọc vội.'];
  if (metaLives() >= 1) P.push('Lạ một điều: ngươi chưa mở, mà đã lờ mờ biết bên trong viết gì.');
  return {title: 'Trang cuối', paras: P, opts: [
  {label: 'Cạy ra xem ngay', hint: 'Muốn biết thì biết liền', ax: 'c', ck: 'nóng lòng cạy trang cuối quyển Dẫn Khí Quyết, làm nát mất nửa tờ',
    run: () => { S.st.f.h1 = 'tear'; const g = tuMin(3); return {text: 'Sáp cứng hơn ngươi tưởng. Tờ giấy rách làm đôi, một luồng linh khí mỏng thoát ra, chui thẳng vào kinh mạch. Nửa trên nát vụn trong tay, ngươi chỉ kịp thấy mấy chữ «…tới nơi, ngươi sẽ…» trước khi nó thành bụi. Nửa dưới vẫn dính chặt vào bìa, chưa đọc được.', fx: `Tu vi +${g}.`}; }},
  {label: 'Để yên', hint: 'Người giấu ắt có lý do', ax: 'd', ck: 'thấy trang cuối quyển Dẫn Khí Quyết bị dán kín, quyết định để yên',
    run: () => { S.st.f.h1 = 'keep'; ins(3); return {text: 'Ngươi vuốt phẳng trang giấy rồi gấp sách lại. Đêm ấy thổ nạp trôi chảy lạ thường, như thể có ai vừa gật đầu ở một nơi rất xa.', fx: 'Minh ngộ +3%.'}; }},
  {label: 'Mang xuống núi hỏi người biết chữ', hint: 'Dưới chân núi có một lão chép sách', ax: 't', ck: 'mang quyển Dẫn Khí Quyết xuống núi, hỏi một lão chép sách về trang cuối bị dán kín',
    run: () => { S.st.f.h1 = 'ask'; if (!S.st.c.a) chNext('a', 1); const st = Math.round(3 * econ(S.stage)); S.stones += st; return {text: 'Lão chép sách soi tờ giấy dưới đèn rất lâu. «Sáp trộn tro linh mộc. Chưa Trúc Cơ thì đừng mong mở cho lành lặn.» Lão đẩy về phía ngươi mấy viên linh thạch, tiền công ngươi chép hộ lão một bộ kinh. «Mà này. Người đưa sách cho ngươi, lúc đi trông có buồn không?»', fx: `Linh thạch +${fmt(st)}. Quen được lão chép sách dưới chân núi.`}; }}]}; },

() => { const tear = S.st.f.h1 === 'tear', again = metaLives() >= 1, P = ['Đạo cơ vừa thành, chân khí trong người ngươi đổi chất. Lớp sáp xám trên trang cuối tự chảy ra như gặp lửa.'];
  P.push(tear ? 'Nửa tờ còn dính ở bìa bong ra. Trên đó là dòng thứ hai, nét mực đã cũ: «Hãy để lại cho mình một thứ gì để nhớ.» Dòng thứ nhất thì chính tay ngươi đã làm nát từ năm nào; ngươi chỉ còn nhớ mấy chữ «tới nơi, ngươi sẽ».' : 'Tờ giấy bong ra nguyên vẹn. Chỉ có hai dòng, nét mực đã cũ: «Lên tới nơi, ngươi sẽ quên. Hãy để lại cho mình một thứ gì để nhớ.»');
  if (again) P.push('Ngươi nhìn nét mực và thấy lạnh sống lưng. Cái tật kéo dài nét cuối ở chữ «nhớ», ngươi biết nó. Ngươi cầm bút viết thử bên cạnh: giống như đúc. Đây là chữ của ngươi.');
  P.push('Quên cái gì, vì sao phải quên, tờ giấy không nói. Nhưng lời dặn thì rõ.');
  const got = () => { const a = []; if (!tear && !clue(1)) { S.meta.clues[1] = 1; a.push(CLUE_NAME[1]); } if (again && !clue(3)) { S.meta.clues[3] = 1; a.push(CLUE_NAME[3]); } return a.length ? ' Manh mối mới: ' + a.join(', ') + '.' : ''; };
  return {title: 'Hai dòng chữ', paras: P, opts: [
  {label: 'Khắc tên những người thân lên vách động phủ', hint: 'Để nhớ mình từ đâu tới', ax: 't', ck: 'mở được trang cuối quyển Dẫn Khí Quyết; khắc tên người thân lên vách động phủ để khỏi quên mình từ đâu tới',
    run: () => { const c = got(); S.st.f.keep = 'ten'; ins(4); return {text: 'Ngươi khắc từng cái tên lên vách đá, nét nào cũng sâu. Khắc xong mới thấy danh sách ngắn hơn mình tưởng. Ngươi ngồi nhìn nó cho tới sáng.', fx: 'Minh ngộ +4%.' + c}; }},
  {label: tear ? 'Chép dòng còn sót lên trang đầu' : 'Chép hai dòng ấy lên trang đầu', hint: 'Cho kẻ nào tới sau', ax: 'd', ck: 'mở được trang cuối quyển Dẫn Khí Quyết; chép lời dặn lên trang đầu, cho kẻ nào tới sau',
    run: () => { const c = got(); S.st.f.keep = 'chep'; const g = tuMin(5); return {text: 'Ngươi chép lại bằng nét chữ của mình, ngay trang đầu, chỗ không ai bỏ sót được. Chép xong ngươi mới tự hỏi: mình chép cho ai? Câu hỏi ấy theo ngươi vào tận lúc nhập định.', fx: `Tu vi +${g}.` + c}; }},
  {label: 'Đốt tờ giấy', hint: 'Việc của ta, ta tự nhớ', ax: 'c', ck: 'mở được trang cuối quyển Dẫn Khí Quyết; đọc xong thì đốt, không để lại gì',
    run: () => { const c = got(); S.st.f.keep = 'dot'; S.buffs = S.buffs.filter(b => b.name !== 'Dứt khoát'); S.buffs.push({name: 'Dứt khoát', mult: 1.1, left: 600}); return {text: 'Tờ giấy cháy rất chậm, lửa màu xanh. Tro không rơi xuống mà bay lên, lọt qua khe đá rồi mất hút. Ngươi phủi tay. Thứ gì đáng nhớ thì tự khắc ở lại.', fx: 'Trong 10 phút, tu luyện +10%.' + c}; }}]}; },

() => ({title: 'Người làng', paras: [
  'Một người hái thuốc tìm lên tận động phủ, áo rách vì leo vách. Hắn đặt trước mặt ngươi một cái lục lạc bằng đồng đã xỉn: thứ ngươi đeo ở cổ chân thuở mới biết đi.',
  '«Làng mất mùa ba năm rồi, thưa chân nhân. Các cụ bảo trong làng từng có một đứa trẻ được tiên nhân chọn. Bảo tôi mang cái này lên, may ra người còn nhớ.»'], opts: [
  {label: 'Xuống núi một chuyến', hint: 'Chậm việc tu hành, được lòng thanh thản', ax: 't', ck: 'nghe tin làng cũ mất mùa, xuống núi dẫn nước cứu ruộng',
    run: () => { S.st.f.lang = 've'; const lost = Math.min(S.tu, rate() * 180); S.tu -= lost; ins(5); S.mats.herb += 12; return {text: 'Ngươi dẫn mạch nước ngầm lên ruộng, trừ con rắn yêu chiếm giếng, rồi ngồi ăn một bữa cơm độn khoai với những người không còn ai nhận ra ngươi. Lúc về, dân làng dúi vào tay ngươi một bọc thảo dược phơi khô, thứ quý nhất họ có. Tu vi có hụt đi, nhưng tâm cảnh sáng như vừa lau.', fx: `${lost >= 1 ? `Tu vi −${fmt(lost)}. ` : ''}Minh ngộ +5%. Linh thảo +12.`}; }},
  {label: 'Gửi linh thạch và đan dược về', hint: 'Việc phàm trần, giải quyết bằng vật ngoài thân', ax: 'd', need: Math.round(8 * econ(S.stage)), ck: 'nghe tin làng cũ mất mùa, gửi linh thạch và đan dược về cứu đói',
    run: () => { S.st.f.lang = 'gui'; ins(2); return {text: 'Ngươi gói linh thạch và mấy bình đan cho hắn mang về, dặn đổi lấy thóc giống. Người hái thuốc lạy ba lạy rồi xuống núi. Cái lục lạc hắn để lại, ngươi cất vào đáy túi trữ vật.', fx: `Linh thạch −${fmt(Math.round(8 * econ(S.stage)))}. Minh ngộ +2%.`}; }},
  {label: '«Tiên phàm đã khác đường.»', hint: 'Không để việc phàm trần vướng tâm', ax: 'c', ck: 'người làng cũ lên núi cầu cứu, không nhận lời',
    run: () => { S.st.f.lang = 'khong'; const g = tuMin(4); return {text: 'Người hái thuốc nhìn ngươi một lúc, cúi đầu, rồi đi. Cái lục lạc vẫn nằm trên phiến đá. Ngươi nhập định ngay đêm ấy, tu vi tinh tiến. Chỉ thỉnh thoảng, trong gió, nghe như có tiếng đồng khua.', fx: `Tu vi +${g}.`}; }}]}),

() => ({title: 'Đứa trẻ ngoài cửa động', paras: [
  'Tiếng tăm Nguyên Anh kéo người tới bái sư. Hôm nay ngoài cửa động chỉ còn một đứa trẻ quỳ; những kẻ khác ngươi đã cho về cả. Trắc linh thạch đặt vào tay nó chỉ lóe lên một tia mờ: linh căn hạng bét.' + (S.root.g <= 1 ? ' Ngươi nhớ rất rõ tia sáng mờ ấy. Năm xưa, khối đá trong tay ngươi cũng chỉ sáng được đến thế.' : ''),
  '«Con không cần thành tiên,» nó nói. «Con chỉ muốn biết trên kia có gì.»'], opts: [
  {label: 'Thu nhận, tự tay dạy dỗ', hint: 'Thêm một đệ tử, nếu môn hạ còn chỗ', ax: 't', ck: () => S.st.f.treTen ? `nhận ${S.st.f.treTen}, một đứa trẻ linh căn hạng bét, làm đệ tử` : 'giữ một đứa trẻ linh căn hạng bét lại động phủ, tự tay dạy dỗ',
    run: () => { S.st.f.tre = 'thu'; const m = S.mh; let fx;
      if (mhOpen() && m.list.length < mhSlots()) { const d = {id: ++m.seq, name: mhGen().name, g: 0, sp: 'guard', tr: 'trung', lv: 1, xp: 0, job: 'guard', hurt: 0, t: 0, loyal: 1}; m.list.push(d); S.st.f.treTen = d.name; S.st.f.mh1 = 1; fx = `${d.name} trở thành đệ tử của ngươi: trung hậu, hợp làm hộ pháp.`; }
      else { ins(3); fx = 'Môn hạ đã đủ người, nó ở lại làm đồng tử quét động. Minh ngộ +3%.'; }
      return {text: 'Ngươi đỡ nó dậy. Nó học chậm, ba tháng mới dẫn được một tia khí, nhưng chưa bỏ một buổi nào. Có hôm ngươi bắt gặp nó lau bụi trên quyển Dẫn Khí Quyết của ngươi, lau rất kỹ, kể cả trang cuối.', fx}; }},
  {label: 'Trao cho nó một quyển Dẫn Khí Quyết rồi bảo về', hint: 'Như người xưa đã làm với ngươi', ax: 'd', ck: 'trao cho một đứa trẻ quyển Dẫn Khí Quyết rồi bảo nó về, như người xưa từng làm',
    run: () => { S.st.f.tre = 'sach'; ins(4); return {text: 'Ngươi chép một bản Dẫn Khí Quyết, đặt vào tay nó, rồi quay vào động. Đi được mấy bước ngươi mới sững lại: năm xưa, vị tu sĩ vân du cũng trao sách rồi đi đúng như thế. Lần đầu tiên ngươi tự hỏi người ấy vội đi đâu.', fx: 'Minh ngộ +4%.'}; }},
  {label: 'Giữ nó lại làm việc vặt, đổi công lấy khẩu quyết', hint: 'Linh điền đang thiếu người', ax: 'c', ck: 'giữ một đứa trẻ tới xin học lại làm việc vặt, đổi công lấy khẩu quyết',
    run: () => { S.st.f.tre = 'viec'; S.mats.herb += 30; S.mats.ore += 10; return {text: 'Nó cuốc linh điền từ tinh mơ tới tối, mỗi tháng đổi lấy một trang khẩu quyết. Ruộng thuốc năm ấy tốt chưa từng thấy. Nó không than một tiếng. Chỉ có điều nó không còn hỏi ngươi trên kia có gì nữa.', fx: 'Linh thảo +30, khoáng thạch +10.'}; }}]}),

() => ({title: 'Tấm bia ở tận cùng', paras: [
  'Thần thức Hóa Thần phủ được ngàn dặm, và ở mép ngoài cùng của ngàn dặm ấy ngươi chạm phải một vật không thuộc về giới này: một tấm bia đá dựng giữa hư không, cao bằng cả ngọn núi.',
  'Trên bia khắc kín những cái tên, hàng nối hàng. Tên nào cũng bị một vết đục gạch ngang, trừ cái dưới cùng. Cái dưới cùng thì đang mờ dần, như chữ viết bằng nước.'], opts: [
  {label: 'Ở lại, dùng thần thức dò từng vết khắc', hint: 'Dốc hết đạo tâm đang có', ax: 'd', ck: 'tìm thấy tấm bia ở tận cùng thần thức, bỏ bảy ngày dò ra bí mật của những người phi thăng',
    run: () => { S.st.f.bia = 'do'; const nw = !clue(2); S.meta.clues[2] = 1; S.pt.ch = 0; S.pt.cT = 0; return {text: 'Bảy ngày bảy đêm. Những cái tên không còn đọc được, nhưng dưới mỗi tên có một dòng nhỏ chưa ai đục: «giữ đèn, đời thứ nhất», «giữ đèn, đời thứ hai»… cho tới dòng cuối cùng: «giữ đèn, đời này». Người phi thăng không thành tiên. Họ thành người giữ đèn, và tên họ bị gạch khỏi bia.', fx: 'Đạo tâm cạn, phải chờ hồi lại.' + (nw ? ' Manh mối mới: ' + CLUE_NAME[2] + '.' : '')}; }},
  {label: 'Khắc tên các đồng đạo của ngươi lên mặt sau', hint: 'Bia sinh ra là để giữ tên', ax: 't', ck: 'tìm thấy tấm bia ở tận cùng thần thức, khắc tên các đồng đạo lên mặt sau',
    run: () => { S.st.f.bia = 'khac'; for (const n of S.th.npcs) thRelSet(n, n.rel + 5); return {text: 'Ngươi không biết tấm bia này dựng cho ai, nhưng một tấm bia thì sinh ra để giữ tên. Ngươi khắc tên từng người trên Thiên Kiêu Bảng, bạn cũng như thù, vào mặt sau. Chuyện ấy chẳng hiểu sao lan đi; mấy tháng sau có người gửi rượu tới động phủ.', fx: 'Hảo cảm của mọi đồng đạo +5.'}; }},
  {label: 'Đục lấy một mảnh bia', hint: 'Đá này thấm đẫm pháp tắc', ax: 'c', ck: 'tìm thấy tấm bia ở tận cùng thần thức, đục lấy một mảnh để luyện pháp tắc',
    run: () => { S.st.f.bia = 'duc'; const k = S.pt.main || Object.keys(PT_LAWS).find(ptAff) || 'kim'; ptAdd(k, 12); return {text: 'Mảnh đá lạnh buốt, nặng như cầm cả một ngọn núi. Pháp tắc trong nó chảy vào ngươi suốt ba ngày. Khi ngươi nhìn lại, chỗ vừa đục đã liền như cũ. Chỉ có cái tên dưới cùng mờ thêm một chút.', fx: `Pháp tắc ${PT_LAWS[k].name} +12 điểm cảm ngộ.`}; }}]}),

() => { const t = S.th, top = t.order.find(x => x !== 'me'), real = top && thGet(top), R0 = real || {name: 'Kẻ đứng đầu Thiên Kiêu Bảng', x: S.stage + 1, tal: 1.1, path: 'kiem', rel: 0}, N = R0.name;
  const first = t.order[0] === 'me', fr = R0.rel >= 25, who = first ? 'kẻ đứng ngay sau ngươi trên Thiên Kiêu Bảng' : 'kẻ đứng đầu Thiên Kiêu Bảng';
  return {title: 'Quyển sách thứ hai', paras: [
  (fr ? `${N}, ${who}, lại ghé động phủ của ngươi, nhưng lần này không mang rượu.` : `${N}, ${who}, tìm tới động phủ của ngươi mà không mang binh khí.`) + ` Trên bàn đá, ${N} đặt xuống một quyển sách cũ. Ngươi không cần lật cũng nhận ra: Dẫn Khí Quyết, cùng một nét chữ, cùng một trang cuối dày gấp đôi.`,
  '«Cả mười ba chúng ta đều được cùng một người trao sách. Ta đã hỏi từng kẻ một. Người ấy gieo cả một lứa, rồi chờ xem ai lên tới nơi. Ngươi nghĩ người ấy cần mấy người?»'], opts: [
  {label: '«Vậy thì cùng tìm cho ra lẽ.»', hint: fr ? 'Đã là bạn, nay thêm một lời hẹn' : `Kết minh với ${N}`, ax: 't', ck: `biết cả lứa đều được một người trao sách, ${fr ? 'hẹn' : 'kết minh'} với ${N} cùng tìm cho ra lẽ`,
    run: () => { S.st.f.rival = 'minh'; if (real) { S.st.f.rid = real.id; thRelSet(real, real.rel + 20); } return {text: `Hai người đối chiếu hai quyển sách suốt đêm. Không khác một chữ. Lúc gà gáy, ${fr ? `${N} rót thêm trà: «Hóa ra hai ta chung một thầy từ trước khi biết mặt nhau.»` : `${N} đứng dậy: «Ta chưa từng nghĩ sẽ có ngày ngồi uống trà với ngươi.» Rồi đi, để quên chén trà còn ấm.`}`, fx: `Hảo cảm của ${N} +20.`}; }},
  {label: '«Chỉ cần một. Phân cao thấp đi.»', hint: 'Đấu một trận, kẻ thắng cầm cả hai quyển', ax: 'c', ck: () => `đấu với ${N} giành quyển Dẫn Khí Quyết thứ hai, ${S.st.f.rivalWin ? 'thắng' : 'thua'} nửa chiêu`,
    run: () => { S.st.f.rival = 'dau'; if (real) S.st.f.rid = real.id; S.hpf = Math.max(S.hpf, 0.6); const r = duel(thFoe(R0)), d = fr ? 4 : 10; if (real) thRelSet(real, real.rel - d);
      if (r.win) { S.st.f.rivalWin = 1; const g = tuMin(8); return {text: `Trận ấy san phẳng ba ngọn núi. ${N} thua nửa chiêu, ${fr ? 'ném quyển sách cho ngươi, vừa thở vừa cười: «Lần sau ta lấy lại.»' : 'ném quyển sách cho ngươi rồi bỏ đi không ngoảnh lại.'} Hai quyển Dẫn Khí Quyết chồng lên nhau, khẩu quyết bỗng hiện thêm một tầng nghĩa.`, fx: `Tu vi +${g}. Hảo cảm của ${N} −${d}.`}; }
      S.hpf = Math.max(S.hpf, 0.15); return {text: `Trận ấy san phẳng ba ngọn núi. Ngươi thua nửa chiêu. ${N} cầm cả hai quyển sách lên, ${fr ? 'cân thử, rồi đặt quyển của ngươi xuống. «Giữ lấy. Thắng bạn thì có gì vui.»' : 'nhìn ngươi, rồi đặt quyển của ngươi xuống. «Giữ lấy. Ta không cần thứ của kẻ thua.»'}`, fx: `Trọng thương. Hảo cảm của ${N} −${d}.`}; }},
  {label: '«Ai lên tới nơi thì tự biết.»', hint: 'Đường ai nấy đi', ax: 'd', ck: 'biết cả lứa đều được một người trao sách, vẫn chọn đường ai nấy đi',
    run: () => { S.st.f.rival = 'rieng'; if (real) S.st.f.rid = real.id; ins(4); return {text: `${N} nhìn ngươi rất lâu, rồi bật cười. «Phải. Hỏi ngươi cũng bằng thừa.» Quyển sách được cất lại vào tay áo. Từ hôm đó, mỗi lần đột phá ngươi lại nghĩ: bên kia chắc cũng vừa bước lên một bậc.`, fx: 'Minh ngộ +4%.'}; }}]}; },

() => ({title: 'Tu để làm gì', paras: [
  S.tm.on ? `${S.tm.name} đã có nóc điện, có chuông, có người quét lá. Đêm trước lễ thu đồ, đám đệ tử mới quỳ kín sân, chờ tông chủ ban tôn chỉ.` : 'Người muốn theo ngươi đã đông tới mức phải dựng lều kín chân núi. Lập tông hay không là việc của ngươi, nhưng đêm nay họ quỳ kín sườn núi, chờ một câu.',
  'Đứa nhỏ nhất đánh bạo hỏi to: «Thưa, chúng con tu để làm gì ạ?» Bốn bề im phăng phắc. Ngươi nhận ra mình chưa từng trả lời câu ấy thành lời.'], opts: [
  {label: '«Để che cho kẻ đi sau.»', hint: 'Tôn chỉ: hộ đạo', ax: 't', ck: 'định tôn chỉ cho môn hạ: tu để che cho kẻ đi sau',
    run: () => { S.st.f.ton = 'ho'; ins(3); let fx = 'Minh ngộ +3%. '; if (S.tm.on) { tmRep(60); fx += 'Danh vọng tông môn +60.'; } else { S.st.f.tonRep = 1; fx += 'Ngày khai tông, tông môn có sẵn 60 danh vọng.'; } return {text: '«Người đi trước che cho người đi sau. Chừng nào các ngươi còn nhớ điều đó, chừng ấy còn là người của ta.» Đêm ấy không ai về lều sớm. Chúng chia nhau canh lửa cho nhau ngủ.', fx}; }},
  {label: '«Để hỏi trời đất cho ra lẽ.»', hint: 'Tôn chỉ: cầu đạo', ax: 'd', ck: 'định tôn chỉ cho môn hạ: tu để hỏi trời đất cho ra lẽ',
    run: () => { S.st.f.ton = 'cau'; ins(6); return {text: '«Trời đất không nợ các ngươi câu trả lời. Muốn biết thì tự lên mà hỏi.» Có đứa gật gù, có đứa ngơ ngác. Còn ngươi thì nghĩ tới trang sách cuối, tới những câu chính mình còn chưa hỏi xong.', fx: 'Minh ngộ +6%.'}; }},
  {label: '«Để không ai định đoạt được các ngươi.»', hint: 'Tôn chỉ: tự cường', ax: 'c', ck: 'định tôn chỉ cho môn hạ: tu để không ai định đoạt được mình',
    run: () => { S.st.f.ton = 'cuong'; const st = Math.round(20 * econ(S.stage)); S.stones += st; return {text: '«Yếu thì bị người khác quyết thay. Chỉ có thế thôi.» Đám đệ tử dập đầu rầm rập. Sáng hôm sau, lễ vật bái sư chất cao hơn cả cổng núi: người đời xưa nay vẫn theo kẻ mạnh.', fx: `Linh thạch +${fmt(st)}.`}; }}]}),

() => { const P = ['Vị tu sĩ vân du trở lại. Ngươi nhận ra dáng đi trước khi nhận ra người: vẫn tấm áo xám năm ấy, chỉ có điều bây giờ nắng chiếu xuyên qua. Đó là một đạo tàn ảnh, tay xách một ngọn đèn đồng, lửa chỉ còn bằng hạt đậu.',
  'Người ấy nhìn ngươi như nhìn một kẻ lạ. «Ta đi tìm người. Ta có trao cho ai đó một quyển sách, lâu lắm rồi. Ngươi có biết kẻ ấy không?»'];
  if (clue(3)) P.push('Ngươi nhìn gương mặt ấy thật lâu. Dưới lớp bụi của vạn năm, đó là gương mặt ngươi vẫn thấy trong những giấc mơ về tiền kiếp.');
  return {title: 'Người về', paras: P, opts: [
  {label: 'Ngồi xuống, kể cho người ấy nghe chuyện của chính người ấy', hint: 'Những gì ngươi đã chắp nối được', ax: 't', ck: 'gặp lại vị tu sĩ vân du, nay chỉ còn là tàn ảnh; ngồi kể cho người ấy nghe chuyện của chính người ấy',
    run: () => { S.st.f.ve = 'ke'; ins(5); return {text: 'Ngươi kể về quyển sách, về trang cuối, về đứa trẻ mười sáu tuổi năm nào. Tàn ảnh nghe như nghe chuyện của ai khác, nhưng ngọn lửa trong đèn cháy đều hơn. Lúc tan đi, người ấy nói: «Vậy là ta đã từng có một cái tên.» Trên phiến đá chỉ còn lại một vệt ấm, như chỗ vừa có người ngồi.', fx: 'Minh ngộ +5%.'}; }},
  {label: 'Hỏi cho rõ: trên kia có gì, và giá bao nhiêu', hint: 'Câu trả lời có thể không dễ nghe', ax: 'd', ck: 'gặp lại vị tu sĩ vân du, nay chỉ còn là tàn ảnh; hỏi ra cái giá của việc phi thăng',
    run: () => { S.st.f.ve = 'hoi'; const nw = !clue(2); S.meta.clues[2] = 1; ins(2); return {text: '«Trên kia có một con đường và một ngọn đèn. Đèn phải có người giữ thì đường mới sáng cho kẻ dưới này thấy mà lên. Giữ đèn thì quên, quên hết mọi thứ của mình, chỉ còn nhớ mỗi việc giữ đèn. Tới khi dầu cạn mới được xuống tìm người thay.» Tàn ảnh giơ ngọn đèn lên ngang mặt. «Ta xuống hơi muộn.»', fx: 'Minh ngộ +2%.' + (nw ? ' Manh mối mới: ' + CLUE_NAME[2] + '.' : '')}; }},
  {label: 'Đoạt lấy ngọn đèn', hint: 'Lửa ấy là tu vi vạn năm', ax: 'c', ck: 'gặp lại vị tu sĩ vân du, nay chỉ còn là tàn ảnh; đoạt lấy hạt lửa trong ngọn đèn của người ấy',
    run: () => { S.st.f.ve = 'doat'; const g = tuMin(20); return {text: 'Tàn ảnh không chống cự, chỉ nhìn bàn tay ngươi siết lấy quai đèn. «Ờ. Ta cũng từng nóng lòng như thế.» Hạt lửa chui vào lòng bàn tay ngươi, bỏng rát, rồi hóa thành một dòng tu vi cuồn cuộn. Lúc ngươi mở mắt, trên phiến đá không còn gì, kể cả tấm áo xám.', fx: `Tu vi +${g}.`}; }}]}; },

() => ({title: 'Đêm cuối', paras: [
  'Kiếp vân đã tụ đủ chín tầng. Sáng mai, hoặc ngươi rời khỏi giới này, hoặc giới này không còn ngươi.',
  stKeep('Ngươi về động phủ cũ, soi đèn lên vách đá. Những cái tên khắc năm Trúc Cơ vẫn còn, rêu đã mọc đầy trong nét chữ.', 'Ngươi giở quyển Dẫn Khí Quyết ra. Mấy dòng chép ở trang đầu, mực đã ngả màu, vẫn là nét chữ của ngươi.', 'Ngươi chợt nhớ tờ giấy đã đốt năm Trúc Cơ, và tàn tro bay ngược lên trời. Thứ gì đáng nhớ thì tự khắc ở lại: đêm nay ngươi thử đếm xem còn lại những gì.', 'Ngươi về động phủ cũ, nơi mọi chuyện bắt đầu.'),
  'Còn một đêm.'], opts: [
  {label: 'Ở bên những người sẽ ở lại', hint: 'Đệ tử, bằng hữu, người của tông môn', ax: 't', ck: 'đêm trước lôi kiếp cuối, ở bên những người sẽ ở lại',
    run: () => { S.st.f.dem = 'nguoi'; for (const n of S.th.npcs) if (n.rel >= 25) thRelSet(n, n.rel + 5); ins(3); return {text: 'Không ai nhắc chuyện tu hành. Kẻ thì nấu, kẻ thì kể lại chuyện ngươi hồi còn Luyện Khí, thêm mắm thêm muối tới mức chính ngươi cũng bật cười. Gần sáng, từng người một tìm cớ ra ngoài, để ngươi khỏi phải thấy họ khóc.', fx: 'Hảo cảm của bằng hữu +5. Minh ngộ +3%.'}; }},
  {label: 'Một mình lên đỉnh núi, ngồi tới sáng', hint: 'Tĩnh tâm trước kiếp', ax: 'd', ck: 'đêm trước lôi kiếp cuối, một mình ngồi trên đỉnh núi tới sáng',
    run: () => { S.st.f.dem = 'minh'; ins(8); return {text: 'Ngươi ngồi nhìn kiếp vân xoay như nhìn một bài toán cũ. Lần đầu tiên ngươi không cầu nó nhẹ tay. Gió lạnh, sao thưa, còn đan điền thì tĩnh như mặt giếng.', fx: 'Minh ngộ +8%.'}; }},
  {label: 'Luyện hóa nốt số đan dược cuối cùng', hint: 'Thêm được phần thắng nào hay phần ấy', ax: 'c', ck: 'đêm trước lôi kiếp cuối, vùi đầu luyện hóa đan dược tới sáng',
    run: () => { S.st.f.dem = 'dan'; if (S.pcReady) S.pity++; else S.pcReady = true; return {text: 'Ngươi nuốt sạch mọi thứ còn trong túi trữ vật, luyện tới khi kinh mạch căng như dây đàn. Thêm được một phần thắng. Trời hửng lúc nào ngươi không hay, vì cả đêm chưa ngẩng lên nhìn lấy một lần.', fx: 'Lôi kiếp sắp tới nhẹ đi.'}; }}]}),

() => { const ax = S.st.ax, tri = stTri(), disc = S.mh.list.length, canVe = ax.t >= 3 || S.tm.on || tri.length >= 1 || disc >= 1, bond = tri.length >= 2 || (S.tm.on && tmRank() >= 2) || disc >= 3;
  const up = S.th.npcs.filter(n => n.x >= LAST + 1).sort((a, b) => b.rel - a.rel);
  const P = ['Cột sáng tắt. Không có cung vàng điện ngọc, không có tiên nhạc. Chỉ có một con đường đá hẹp treo giữa trời, dốc xuống phía phàm giới, mỗi bậc là một phiến đá mòn vẹt dấu chân.',
    'Ở đầu đường có một cái trụ, trên trụ đặt một ngọn đèn đồng. Lửa đèn rọi xuống tận phàm giới: thứ ánh sáng mà kẻ tu hành dưới kia gọi là tiên duyên. Không cần ai nói ngươi cũng hiểu: đèn đang chờ người cầm. Và người cầm đèn sẽ quên.'];
  if (up.length) P.push(`Cách ngươi vài trăm bậc về phía dưới có bóng người đang leo: ${up[0].name}${up.length > 1 ? ` và ${up.length - 1} người nữa` : ''} cũng vừa vượt kiếp. Nhưng trên trụ chỉ có một ngọn đèn, và ngươi tới trước.`);
  P.push(stKeep('Ngươi lẩm nhẩm lại những cái tên trên vách động phủ. Vẫn còn đủ.', 'Ngươi lẩm nhẩm lại mấy dòng chữ ở trang đầu. Vẫn còn thuộc.', 'Ngươi thử nhớ xem mình đã để lại gì ở dưới kia. Không có gì cả, đúng như ngươi muốn.', 'Ngươi đứng rất lâu.'));
  if (clue(3)) P.push('Giờ thì ngươi biết ai đã viết mấy dòng ấy, và viết cho ai.');
  const o = [
    {label: 'Cầm lấy ngọn đèn', hint: 'Giữ cho con đường còn sáng', end: 'den'},
    {label: 'Để đèn lại, quay về', hint: canVe ? 'Dưới kia còn người chờ ngươi' : 'Dưới kia chẳng còn ai chờ ngươi', off: !canVe, end: 've'},
    {label: 'Nuốt lấy ngọn lửa', hint: ax.c >= 3 ? 'Vạn năm tu vi của những người giữ đèn' : 'Lòng ngươi chưa đủ dứt khoát', off: ax.c < 3, end: 'doat'},
    {label: 'Gọi tên những người đã cùng đi', hint: tri.length >= 2 ? 'Thay phiên nhau giữ, để không ai phải quên hết' : 'Phải có ít nhất hai tri kỷ', off: tri.length < 2, end: 'dong'},
    {label: 'Thổi tắt đèn', hint: clue(1) && clue(2) ? 'Để không ai phải lên đây nữa' : 'Ngươi chưa hiểu đủ về ngọn đèn', off: !(clue(1) && clue(2)), end: 'tat'}];
  if (metaLives() >= 1) { const miss = [1, 2, 3].filter(k => !clue(k)).map(k => CLUE_NAME[k]); if (!bond) miss.push('người cùng giữ lửa');
    o.push({label: 'Chia lửa cho từng bậc đá', hint: miss.length ? 'Còn thiếu: ' + miss.join(', ') : 'Cả con đường tự sáng, không cần ai giữ', off: miss.length > 0, end: 'van'}); }
  const frHint = k => { const n = S.meta.ends[k] | 0; return !n ? 'đạo quả chưa từng hái' : n >= 3 ? `đạo quả ${ENDS[k].fruit} đã chín hết bậc` : `đạo quả ${ENDS[k].fruit} sẽ lên bậc ${n + 1}`; };   // bản 0.11: lựa chọn nào còn mở thì ghi luôn nó để lại gì cho đời sau (quả chưa hái thì không lộ tên)
  return {title: 'Ngọn đèn', paras: P, opts: o.map(x => Object.assign(x, {hint: x.off ? x.hint : `${x.hint} · ${frHint(x.end)}`, run: () => ({text: ''})}))}; }];

function stDueId() {   // hồi nào đang chờ được kể (0 = chưa có)
  const st = S.st; if (!S.created || st.end) return 0;
  for (let i = 1; i <= 10; i++) {
    if (st.seen[i] != null) continue;
    if (i === 10) return S.stage > LAST ? 10 : 0;
    if (i === 9) { if (S.stage > LAST) continue; return S.stage >= ST_AT[8] && S.tu >= stageInfo(S.stage).need * 0.999 ? 9 : 0; }   // đêm cuối chỉ kể ngay trước lôi kiếp cuối; lỡ mất thì thôi
    return S.stage >= ST_AT[i - 1] ? i : 0;
  }
  return 0;
}
const stLate = id => id < 9 && S.stage >= ST_AT[id];   // đã qua cả mốc của hồi sau: đây là chuyện cũ kể lại (bản lưu từ trước bản 0.6)
const stKick = id => `Hồi ${numW(id)} · ${id === 10 ? 'Tận cùng' : REALMS[stageInfo(ST_AT[id - 1]).r].name}`;
function storyInfo() {
  const id = stDueId(), seen = Object.keys(S.st.seen).length, nx = id ? 0 : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find(i => S.st.seen[i] == null && !(i === 9 && S.stage > LAST));
  return {seen, total: 10, id, due: !!id && S.stat.play >= S.st.cd && !S.kiep && !S.bc.run, title: id ? stKick(id) : '', ax: S.st.ax, end: S.st.end, clues: [1, 2, 3].filter(clue).map(k => CLUE_NAME[k]), lives: metaLives(), legacy: Math.round(100 * legacy()),
    next: S.st.end || id || !nx ? '' : nx === 10 ? 'Hồi cuối mở lúc phi thăng.' : nx === 9 ? 'Hồi chín mở ngay trước lôi kiếp cuối cùng.' : `Hồi ${numW(nx)} mở ở ${REALMS[stageInfo(ST_AT[nx - 1]).r].name}${nx === 1 ? ' tầng 3' : ''}.`};
}
function storyOpen() {
  const id = stDueId(); if (!id || S.kiep || S.bc.run) return null;
  const h = STORY[id](); if (ST_ORD[id]) h.opts = ST_ORD[id].map(i => h.opts[i]);
  curSt = {id, h};
  return {id, kick: stKick(id) + (stLate(id) ? ' · chuyện cũ kể lại' : ''), title: h.title, paras: h.paras, opts: h.opts.map(o => ({label: o.label, hint: o.hint || '', off: !!o.off || (o.need != null && S.stones < o.need), ax: o.ax || '', end: o.end || ''}))};
}
function storyDefer() { curSt = null; S.st.cd = S.stat.play + 120; }   // «đọc sau»: hai phút nữa hồi này tự mở lại, hoặc mở tay từ Truyện ký
function storyChoose(i) {
  if (!curSt) return null;
  const {id, h} = curSt, o = h.opts[i]; if (!o || o.off) return null;
  if (o.need != null) { if (S.stones < o.need) return {err: 'Ngươi sờ túi trữ vật: không đủ linh thạch.'}; S.stones -= o.need; }
  curSt = null; if (o.ax) S.st.ax[o.ax]++;
  const res = o.run();
  S.st.seen[id] = i + 1;
  if (o.ck) ck('st', typeof o.ck === 'function' ? o.ck() : o.ck);
  log(`${stKick(id)}, «${h.title}»: ${o.label.replace(/[«».]/g, '')}.`, 'ch');
  S.st.cd = S.stat.play + (stDueId() ? 90 : 20);   // còn hồi đang chờ thì kể thưa ra cho kịp đọc
  if (id === 10) return {end: endApply(o.end)};
  return {id, kick: stKick(id), title: h.title, text: res.text, fx: (res.fx ? res.fx + ' ' : '') + (o.ax ? AX_NAME[o.ax] + ' +1.' : '')};
}

/* Sáu kết cục. Mỗi kết cục để lại một đạo quả cho các đời sau.
   Bản 0.11: đạo quả không còn là một dòng cộng phần trăm. Mỗi quả có một lời dẫn (lore), vài dòng tác dụng viết theo bậc (fx) và, nếu cần, một dòng «đang có gì» ở đời này (now). */
const pc = x => Math.round(100 * x) + '%';
const ENDS = {
  den: {title: 'Người giữ đèn', fruit: 'Tĩnh tâm', ck: 'cầm lấy nó, trở thành người giữ đèn', hint: 'Lựa chọn nào cũng dẫn tới được.',
    lore: 'Vạn năm cầm đèn, lòng ngươi lặng tới mức không gì khuấy nổi. Cái lặng ấy theo ngươi sang đời khác.',
    fx: L => ['Giữ nhịp thổ nạp bốn hơi là nhập định, không cần đủ năm.', 'Đột phá tiểu cảnh giới không còn thất bại và không cần xung quan.', `Tu luyện +${pc(FR.den[L])}.`]},
  ve: {title: 'Về lại nhân gian', fruit: 'Nhân duyên', ck: 'để nó lại, quay về nhân gian', hint: 'Phải có người chờ ngươi ở dưới.',
    lore: 'Ngươi từng bỏ cả con đường để quay về với người. Chẳng ai còn nhớ chuyện ấy, nhưng gặp ngươi là họ thấy quen.',
    fx: L => ['Kẻ rửa kiếm bên suối đầu đời nhận ra ngươi: hai người là tri kỷ ngay từ lần gặp đầu.', `Mỗi đạo hữu hay tri kỷ trên Thiên Kiêu Bảng cho tu luyện +${String(100 * FR.veTu[L]).replace('.', ',')}%. Đồng đạo có sẵn ${FR.veRel[L]} hảo cảm, lễ vật hiệu nghiệm hơn ${pc(FR.veGift[L])}.`, `Hôm lên núi, người làng góp cho ${FR.veKit[L]} linh thạch và ${1 + L} viên Tụ Khí Đan.`],
    now: () => thOpen() ? `Đang có ${friendN()} đạo hữu và tri kỷ: tu luyện +${pc(frv('ve', 'veTu') * friendN())}.` : 'Thiên Kiêu Bảng mở ở Luyện Khí tầng 7.'},
  doat: {title: 'Độc chiếm tiên hỏa', fruit: 'Tiên hỏa', ck: 'nuốt lấy ngọn lửa, thành tiên một mình', hint: 'Dành cho kẻ dứt khoát tới cùng.',
    lore: 'Ngọn lửa ngươi nuốt năm ấy chưa tắt hẳn. Một đốm vẫn theo ngươi qua từng lần đầu thai.',
    fx: L => ['Đòn mở đầu mỗi trận mang tiên hỏa: thiêu ngay 30% sinh mệnh yêu thú, 12% với thủ lĩnh và người tỷ thí.', 'Lò đan cháy bằng tiên hỏa: luyện đan không còn hỏng mẻ.', `Công kích và sinh mệnh +${pc(FR.doat[L])}.`]},
  dong: {title: 'Thay nhau giữ đèn', fruit: 'Tri âm', ck: 'gọi các tri kỷ lên, thay phiên nhau giữ đèn', hint: 'Phải có ít nhất hai tri kỷ.',
    lore: 'Từng có người ngồi kể lại cho ngươi nghe mọi thứ ngươi quên. Đời nào ngươi cũng tìm ra họ nhanh hơn kẻ khác.',
    fx: L => [`Luận đạo trữ được 3 buổi, hồi nhanh gấp đôi, mỗi buổi cho gấp ${String(1 + FR.dong[L]).replace('.', ',')} lần tu vi.`, 'Lúc ngươi vắng mặt, tri kỷ thay phiên canh lò: tu luyện ngoại tuyến +10% mỗi người, tối đa ba người.', 'Lúc độ kiếp, hộ đạo tính tới ba tri kỷ thay vì hai.'],
    now: () => thOpen() ? `Đang có ${triN()} tri kỷ.` : 'Thiên Kiêu Bảng mở ở Luyện Khí tầng 7.'},
  tat: {title: 'Dập đèn', fruit: 'Vô lộ', ck: 'thổi tắt nó, đóng lại con đường', hint: 'Phải hiểu ngọn đèn là gì.',
    lore: 'Đèn tắt rồi, con đường thôi mời gọi, và trời cũng thôi canh nó. Sấm vẫn giáng, nhưng chỉ còn cho có lệ.',
    fx: L => ['Thiên kiếp chỉ còn một nửa số đạo lôi, mỗi đạo nhẹ đi 10%.', `Mỗi lần vượt kiếp, ngươi giữ lại một lôi ấn: mỗi ấn cho tu luyện và công kích +${pc(FR.tat[L])} tới hết đời ấy.`, 'Ấn đầu tiên có sẵn từ lúc nhập đạo.'],
    now: () => `Đang giữ ${loiAn()} lôi ấn: tu luyện và công kích +${pc(frv('tat') * loiAn())}.`},
  van: {title: 'Vạn đăng', fruit: 'Vạn đăng', ck: 'chia lửa cho từng bậc đá, để cả con đường tự sáng', hint: 'Chỉ mở cho kẻ đã sống hơn một đời, hiểu hết về ngọn đèn và không đi một mình.',
    lore: 'Mỗi bậc đá giữ một hạt lửa, và hạt nào cũng nhớ bàn tay đã chia nó ra.',
    fx: L => [`Mỗi kết cục ngươi từng đi tới là một ngọn đèn: mỗi ngọn cho tu luyện, công kích và sinh mệnh +${pc(FR.van[L])}.`, 'Mỗi lần lên đại cảnh giới, bậc đá mới trả lại hạt lửa một tiền kiếp gửi ở đó: ba phút tu vi và một món pháp bảo hợp cảnh giới.'],
    now: () => `Đang sáng ${lamps()} ngọn đèn: tu luyện, công kích và sinh mệnh +${pc(frv('van') * lamps())}.`}};
const fruitCard = (k, L, was) => { const e = ENDS[k], lv = clamp(L | 0, 1, 3), lines = e.fx(lv); return {id: k, name: e.fruit, end: e.title, lv, was: was | 0, lore: e.lore, lines, fd: lines.join(' ')}; };   // một đạo quả ở một bậc, đủ để giao diện vẽ thành thẻ
function fruitChips() {   // dòng ngắn cho hàng thẻ ở mục Tu luyện: đạo quả nào đang cộng bao nhiêu vào tốc độ tu luyện
  const out = [];
  if (fruit('den')) out.push(`Tĩnh tâm: tu luyện +${pc(frv('den'))}`);
  if (fruit('ve') && friendN()) out.push(`Nhân duyên ${friendN()} người: tu luyện +${pc(frv('ve', 'veTu') * friendN())}`);
  if (fruit('tat')) out.push(`Lôi ấn ×${loiAn()}: tu luyện +${pc(frv('tat') * loiAn())}`);
  if (fruit('van')) out.push(`Vạn đăng ${lamps()} ngọn: tu luyện +${pc(frv('van') * lamps())}`);
  return out;
}
function fruitInfo() { return END_ORDER.filter(fruit).map(k => Object.assign(fruitCard(k, fruitLv(k), fruitLv(k)), {now: ENDS[k].now ? ENDS[k].now() : ''})); }   // các đạo quả đang có tác dụng ở đời này
const END_ORDER = ['den', 've', 'doat', 'dong', 'tat', 'van'];
function epilogue() {   // những dòng «về sau», lấy từ chính những việc ngươi đã làm
  const f = S.st.f, c = S.st.c, L = [], R0 = f.rid && thGet(f.rid), U = c.bid && thGet(c.bid), H = f.hacten;
  if (f.lang === 've') L.push('Làng cũ dựng một cái miếu nhỏ bên giếng, thờ một vị tiên không ai còn nhớ mặt.');
  else if (f.lang === 'gui') L.push('Làng cũ qua được nạn đói. Lũ trẻ lớn lên bằng thóc giống năm ấy không biết ai đã gửi.');
  else if (f.lang === 'khong') L.push('Làng cũ dời đi nơi khác sau năm mất mùa thứ tư. Cái lục lạc đồng vẫn nằm đâu đó trong động phủ.');
  if (f.tre === 'thu') L.push(`${f.treTen || 'Đứa trẻ linh căn hạng bét năm nào'} về sau trúc cơ thành công, chậm hơn người ta bốn mươi năm, và chưa bỏ một buổi tu nào.`);
  else if (f.tre === 'sach') L.push('Đứa trẻ nhận quyển Dẫn Khí Quyết năm nào về sau cũng tới được Trúc Cơ, và cũng tự hỏi người trao sách cho mình vội đi đâu.');
  else if (f.tre === 'viec') L.push('Đứa trẻ cuốc linh điền năm nào về sau thành một dược nông có tiếng, và không bao giờ ngẩng nhìn trời.');
  if (R0 && f.rival === 'minh') L.push(`${R0.name} vẫn giữ quyển sách thứ hai, và thỉnh thoảng vẫn pha hai chén trà.`);
  else if (R0 && f.rival === 'dau') L.push(R0.rel >= 60 ? `${R0.name} về sau thành tri kỷ của ngươi, và là người cười to nhất mỗi khi có ai nhắc lại trận tranh sách năm nào.` : `${R0.name} bế quan trăm năm sau trận ấy. Việc đầu tiên lúc xuất quan là hỏi tin ngươi.`);
  else if (R0 && f.rival === 'rieng') L.push(`${R0.name} về sau vẫn đi con đường của riêng mình, không nhờ ai, cũng không nợ ai.`);
  if (S.tm.on) L.push(`${S.tm.name} còn đứng đó nhiều đời sau. Trên cổng núi khắc ${f.ton ? 'mấy chữ «' + {ho: 'Che cho kẻ đi sau', cau: 'Hỏi trời đất cho ra lẽ', cuong: 'Không ai định đoạt được ta'}[f.ton] + '»' : 'tên người khai sơn'}.`);
  if (f.sach === 'giu') L.push('Hiệu sách dưới chân núi vẫn mở. Đứa trẻ nào mang sách tới hỏi cũng được mời một chén trà.');
  else if (f.sach === 'dot') L.push('Chỗ hiệu sách cũ nay là bãi đất trống. Đứa trẻ nào mang sách xuống núi hỏi cũng không còn ai để hỏi.');
  else if (f.sach === 'mang') L.push('Cả giá Dẫn Khí Quyết chép tay nằm lại trong động phủ, chờ người tới sau.');
  if (U && f.doi === 'ngan') L.push(`${U.name}, kẻ cuối bảng năm nào, về sau lên tới giữa bảng. Mỗi tháng vẫn để dành một buổi, dù chẳng còn ai tới luyện cùng.`);
  else if (U && f.doi === 'mac') L.push(`${U.name} tu lại từ đầu sau lần tẩu hỏa, chậm rãi, và không bao giờ hỏi đường tắt nữa.`);
  else if (U && f.doi === 'xem') L.push(`${U.name} không bao giờ nhắc lại môn cấm thuật ấy. Ngươi cũng vậy.`);
  if (H && f.hac3 === 'lang') L.push(f.lang === 'khong' ? `${H} mỗi năm vẫn bay qua bên kia núi một lần, đậu trên nóc đình của một ngôi làng không còn nhớ tên ngươi.` : `${H} vẫn về đậu trên nóc đình làng cũ, mỗi năm một lần.`);
  else if (H && f.hac3 === 'canh') L.push(`${H} đứng trên cành tùng trước cổng núi thêm ba trăm năm nữa.`);
  else if (H && f.hac3 === 'tudo') L.push(`${H} bay khắp bốn biển, gặp tu sĩ nào cũng hỏi có biết tin ngươi không.`);
  else if (H) L.push(`${H} vẫn đặt một chùm linh quả trước cửa động mỗi đầu tháng.`);
  else if (f.hac === 'xua') L.push('Con hạc trắng năm nào thỉnh thoảng vẫn lượn một vòng trên động phủ, rất cao.');
  if (thOpen() && S.th.order.length && thRank() === 1) L.push(`Thiên Kiêu Bảng lứa ấy, cái tên trên cùng là ${S.name}.`);
  if (S.lt.b) { const b = S.lt.b, n = b.name, fm = LT_KINDS[b.k].forms[b.st];
    L.push(b.bond < 30 ? `${n} trở lại rừng. Có người bảo từng thấy một con ${fm} ngồi trên bãi đá cũ, nhìn lên đỉnh núi.`
      : ({den: `${n} leo hết con đường đá, nằm xuống dưới chân trụ đèn. Người giữ đèn không còn nhớ nó là ai, nhưng đêm nào cũng để tay lên đầu nó.`,
        ve: `${n} theo ngươi xuống núi, và là kẻ duy nhất không hỏi vì sao ngươi về.`,
        doat: `${n} không lên theo. Nó ngồi ở bậc đá cuối cùng nhìn lên rất lâu, rồi quay xuống.`,
        dong: `Những đêm tới phiên ngươi giữ đèn, ${n} nằm canh ở bậc đá dưới cùng.`,
        tat: `Đèn tắt rồi, ${n} là thứ ấm nhất còn lại trên đỉnh núi.`,
        van: `${n} chạy dọc con đường, qua từng bậc đá vừa sáng, như đếm hộ ngươi.`})[S.st.end] || `${n} ở lại giữ động phủ.`); }
  return L;
}
function endBuild(id) {
  const tri = stTri().map(n => n.name), P = [];
  if (id === 'den') P.push('Quai đèn lạnh, rồi ấm dần trong tay. Ánh lửa bừng lên, chạy dọc con đường đá, rọi xuống tận những mái nhà dưới phàm giới. Ở đâu đó có một đứa trẻ ngẩng đầu, lần đầu thấy trời đêm có một vì sao không nhấp nháy.',
    'Ngươi bắt đầu quên. Trước tiên là những con số, rồi tới mặt người, rồi tới tên. ' + stKeep('Thứ quên sau cùng là mấy cái tên khắc trên vách đá. Quên rồi, ngực ngươi vẫn thấy ấm ở đúng chỗ ấy.', 'Thứ quên sau cùng là mấy dòng chữ ở trang đầu. Quên rồi, tay ngươi vẫn giữ thói quen kéo dài nét cuối.', 'Ngươi quên rất nhanh, vì chẳng có gì níu lại.', 'Ngươi quên rất chậm, và cố nhớ từng thứ một trước khi nó đi.'),
    'Vạn năm sau, khi dầu cạn, sẽ có một tu sĩ vô danh mặc áo xám xuống núi, tay cầm một quyển sách cũ.');
  else if (id === 've') P.push('Ngươi không chạm vào ngọn đèn. Ngươi cúi chào nó như chào một vị trưởng bối, rồi quay lưng. Con đường đá dốc xuống, vậy mà mỗi bậc đi xuống nặng hơn cả vạn bậc đi lên. Sau lưng ngươi, lửa đèn lụi dần.',
    'Phàm giới năm ấy mất một vì sao. Kẻ tu hành bảo nhau tiên duyên đã đứt; có người khóc, có người thôi không tu nữa. Còn ngươi về tới nơi vào một buổi chiều có khói bếp. ' + (S.tm.on ? `Chuông ${S.tm.name} gióng chín hồi: tông chủ đã về.` : tri.length ? `${tri[0]} đứng chờ ở cổng núi, mắng ngươi một trận rồi mới chịu cười.` : S.mh.list.length ? 'Đám đệ tử ùa ra, đứa nào cũng tưởng mình hoa mắt.' : 'Dân làng dưới núi vẫn nấu cơm chiều như mọi ngày.'),
    'Không còn đèn, con đường lên trời tối lại. Nhưng dưới này có một người đã từng lên tới nơi, và còn nhớ hết.');
  else if (id === 'doat') P.push('Ngươi không cầm quai đèn. Ngươi thò tay vào giữa ngọn lửa, bóp lấy nó, và nuốt. Tu vi của mọi đời giữ đèn, vạn năm chồng lên vạn năm, đổ vào ngươi như biển đổ vào một cái giếng.',
    'Giếng không vỡ. Ngươi thành thứ mà dưới kia vẫn kể trong truyện: tiên, thật sự, không cần quên một điều gì. Sau lưng ngươi con đường đá tối om, từng bậc từng bậc rụng xuống biển mây.',
    'Phàm giới từ đó không còn ai phi thăng. Người ta vẫn tu, vẫn ngẩng đầu tìm, và thỉnh thoảng thấy rất cao trên kia có một đốm lửa đi lại một mình.');
  else if (id === 'dong') P.push(`Ngươi chưa cầm đèn vội. Ngươi quay xuống con đường đá và gọi tên từng người: ${tri.slice(0, 3).join(', ')}${tri.length > 3 ? ' và những người còn lại' : ''}. Tiếng gọi lăn theo từng bậc đá xuống tận phàm giới.`,
    'Họ lên, kẻ trước người sau; có người vừa tới đã mắng ngươi sao giờ mới gọi. Đèn chỉ bắt một người quên. Vậy thì chia phiên: mỗi người giữ một trăm năm, hết phiên thì những người còn lại ngồi kể cho nghe mọi thứ vừa quên.',
    'Trí nhớ được kể lại không bằng trí nhớ của chính mình. Nhưng trên đỉnh con đường ấy, từ đó về sau, lúc nào cũng có tiếng người nói chuyện.');
  else if (id === 'tat') P.push('Ngươi đã thấy tấm bia, đã thấy những cái tên bị gạch. Ngươi cúi xuống ngọn đèn và thổi. Lửa chờn vờn một nhịp, như không tin, rồi tắt.',
    'Bóng tối trên này hóa ra không đáng sợ. Con đường đá vẫn ở đó, chỉ là không còn mời gọi ai. Dưới phàm giới, người ta mất một vì sao, rồi quen dần. Có kẻ vẫn tu, vì thích; không còn ai tu vì một lời hứa mà chẳng ai kiểm chứng được.',
    'Ngươi là cái tên cuối cùng trên tấm bia, và là cái tên duy nhất không bị gạch.');
  else P.push('Ngươi cầm ngọn đèn lên, nhưng không giữ. Ngươi đi ngược xuống con đường đá, tới mỗi bậc thì sẻ lại một hạt lửa. Hạt lửa nhỏ như hạt đậu, bằng đúng hạt lửa trong ngọn đèn tàn mà một tàn ảnh áo xám từng xách tới tìm ngươi.',
    'Đèn chỉ bắt người ta quên khi một người phải gánh cả con đường. Chia ra thì mỗi hạt lửa chỉ xin một chút: một câu chuyện, một cái tên, một buổi chiều. ' + (tri.length >= 2 ? `${tri[0]} và ${tri[1]} đi sau ngươi, châm lại những bậc lửa bị gió tạt.` : S.tm.on ? `Đệ tử ${S.tm.name} nối nhau đứng dọc đường, mỗi đứa giữ một bậc.` : 'Đám đệ tử của ngươi nối nhau đứng dọc đường, mỗi đứa giữ một bậc.') + ' Ai đi qua thì góp một chút, và nhận lại một chút của người đi trước.',
    'Tới bậc cuối cùng, ngươi gặp lại tàn ảnh áo xám, lần này đứng chờ. ' + (S.st.f.ve === 'doat' ? 'Ngươi trả lại hạt lửa đã lấy của người ấy năm nào. ' : '') + 'Người ấy nhìn con đường sáng từ dưới lên trên, rồi nhìn ngươi, và nhớ ra. «Chữ của ta xấu thật,» người ấy nói. Hai người cùng cười, bằng cùng một giọng.',
    'Từ đó, chữ Đăng trong Đăng Tiên Lộ có thêm một nghĩa: đèn.');
  return {paras: P, epi: epilogue()};
}
function endApply(id) {
  if (!ENDS[id]) id = 'den';
  const m = S.meta, first = !m.ends[id];
  S.st.end = id; S.st.endTxt = endBuild(id); m.ends[id] = (m.ends[id] | 0) + 1; if (!m.fruit[id]) m.fruit[id] = m.lives + 1; ck('end', id);
  log(`Kết cục: ${ENDS[id].title}.`, 'ch');
  return endingInfo(first);
}
function endingInfo(first) {
  const id = S.st.end; if (!id) return null;
  const t = S.st.endTxt || endBuild(id), e = ENDS[id];
  const c = fruitCard(id, fruitNextLv(id), fruitLv(id));   // quả của kết cục này ở bậc sẽ mang sang đời sau; was = bậc đang có (0 là quả mới)
  return {id, title: e.title, paras: t.paras, epi: t.epi, fruit: e.fruit, fd: c.fd, card: c, grew: c.lv > c.was, first: !!first, seen: END_ORDER.filter(k => S.meta.ends[k]).length, total: END_ORDER.length};
}
const legacyText = n => n > 0 ? `tu luyện +${Math.round(100 * Math.min(1.5, 0.5 * n))}%, ngộ tính +${Math.min(2, n)}, thêm ${Math.min(3, n)} lần đổi mệnh` : '';
function metaInfo() {
  const m = S.meta, lv = m.lives;
  return {lives: lv, life: lv + 1, lifeW: thuW(lv + 1), legacy: legacyText(lv), nextLegacy: legacyText(lv + 1), nextW: thuW(lv + 2), clues: [1, 2, 3].filter(clue).map(k => CLUE_NAME[k]),
    ends: END_ORDER.map(k => { const c = fruitCard(k, fruitLv(k) || fruitNextLv(k) || 1); return {id: k, seen: m.ends[k] | 0, title: m.ends[k] ? ENDS[k].title : k === 'van' ? 'Kết cục thứ sáu' : 'Chưa thấy', fruit: ENDS[k].fruit, fd: c.fd, lines: c.lines, lv: fruitLv(k), nextLv: fruitNextLv(k), on: fruit(k), hint: m.ends[k] ? '' : ENDS[k].hint}; }),
    fruits: END_ORDER.filter(fruit).map(k => ENDS[k].fruit + (fruitLv(k) > 1 ? ' bậc ' + fruitLv(k) : '')), nextFruits: END_ORDER.filter(k => m.fruit[k]).map(k => fruitCard(k, fruitNextLv(k), fruitLv(k))),
    seen: END_ORDER.filter(k => m.ends[k]).length, total: END_ORDER.length, canRe: !!S.st.end && !S.kiep && !S.bc.run, past: m.past.length};
}
function reincarnate() {   // luân hồi: giữ ký ức và đạo quả, bỏ lại mọi thứ khác
  if (!S.st.end) return {err: 'Đời này chưa tới hồi kết.'};
  if (S.kiep || S.bc.run) return {err: 'Lúc này chưa thể luân hồi.'};
  const old = S, m = old.meta;
  m.past.push({n: m.lives + 1, name: old.name, g: old.root.g, path: old.path, age: Math.floor(old.age), end: old.st.end, rank: thOpen() && old.th.order.length ? thRank() : 0, sect: old.tm.on ? old.tm.name : ''});
  if (m.past.length > 12) m.past.shift();
  ldPast();
  if (old.lt.b) { const b = old.lt.b; m.lt = {k: b.k, name: b.name, q: b.q, lv: b.lv, bond: Math.round(b.bond), st: b.st, n: b.re | 0}; }   // đời sau nó còn nhận ra ngươi
  m.lives++;
  S = fresh(); S.meta = m; S.flags = old.flags; S.tut = old.tut; S.autoMinor = old.autoMinor; S.rerolls = 3 + Math.min(3, m.lives); S.last = Date.now();
  curEv = null; curSt = null;
  return {ok: true, lives: m.lives, name: old.name};
}
const chOk = (k, n, st) => S.st.c[k] === n && S.stage >= st && S.stat.play >= (S.st.c['t' + k] || 0);   // chuỗi kỳ ngộ: bước n của chuỗi k đã tới lúc chưa
const chNext = (k, n) => { S.st.c[k] = n; S.st.c['t' + k] = S.stat.play + 300; };
function stStep(dt) { if (S.st.f.hacten) { S.st.hacT = (S.st.hacT || 0) + dt; if (S.st.hacT >= 900) { S.st.hacT -= 900; S.mats.herb += 3; } } }
function stBackfill() {   // bản lưu từ trước bản 0.6: dựng lại vài dòng đầu của truyện ký và đánh dấu những «lần đầu» đã qua
  if (!S.created || (Array.isArray(S.ck) && S.ck.length)) return;
  const f = S.st.f; S.ck = [{a: 16, s: 0, k: 'born', v: [S.root.g, metaLives() + 1]}];
  if (S.stage >= 2 || S.age >= 20) ck('gap', Math.floor(S.age), stageName(S.stage).full, S.path && PATHS[S.path] ? PATHS[S.path].name : '', S.tm.on ? S.tm.name : '');
  if (S.th.wins > 0) f.w1 = 1; if (S.mh.seq > 0) f.mh1 = 1; if (S.pt.main) f.pt1 = 1; if (S.bc.runs > 0) f.bcd = 1;
  for (const n of S.th.npcs) n.ck = (n.rel >= 25 ? 1 : 0) | (n.rel >= 60 ? 2 : 0) | (n.rel <= -25 ? 4 : 0);
}

/* ----- Lôi Đài: đấu với bóng của người chơi thật (bản 0.7) -----
   Không có máy chủ. Mỗi người chép «mã bóng» của mình (đạo hiệu, cảnh giới, một hệ số sức đánh) gửi cho người khác; người kia dán vào là có đối thủ.
   Sức của một bóng gói trong hai số: tiểu cảnh giới s và hệ số c, nghĩa là «một đối thủ chuẩn 100·P(s)·c máu, 12·P(s)·c công thì ngang ngửa với chủ của bóng».
   Đấu đồng cảnh: giữ tỉ lệ giữa c và sức người chơi điển hình ở cảnh giới của bóng, rồi đem tỉ lệ ấy về cảnh giới của người thách đấu.
   Mã không chống sửa được: đây là trò chơi giữa bạn bè. Vì thế phần thưởng nhỏ, có hạn lượt, và bóng càng yếu thì thưởng càng ít.
   Danh sách bóng nằm trong S.meta.ld nên sống qua các đời; lượt có thưởng nằm trong S.ld của từng đời. */
const LD_MAX = 30, LD_CD = 300, LD_CH = 3, LD_CHT = 600;
const ldOpen = () => S.stage >= 6;
const ldM = () => S.meta.ld;
const ldRef = st => Math.sqrt(thCurve(TH_CL, st) * thCurve(TH_CH, st));   // hệ số sức của người chơi điển hình ở tiểu cảnh giới st
const ldStr = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);   // chữ đi theo mã bóng: bỏ ký tự điều khiển và ký tự dùng được làm mã HTML
let ldCache = null;
function ldCoef() {   // hệ số sức của ngươi lúc này, chưa tính khí thế từ nhịp chạm
  const ps = stats(), key = [S.stage, ps.hp, ps.atk, ps.crit, ps.critMul, ps.taken, ps.dodge, ps.first].join('|');
  if (ldCache && ldCache.key === key) return ldCache.c;
  const P = power(S.stage), b0 = duelBuff; duelBuff = 0; let lo = 0.02, hi = 4000;
  for (let i = 0; i < 40; i++) { const c = Math.sqrt(lo * hi); if (threatOf(100 * P * c, 12 * P * c, false, true) < 1) lo = c; else hi = c; }
  duelBuff = b0; ldCache = {key, c: Math.sqrt(lo * hi)}; return ldCache.c;
}
const ldK = () => S.stat.taps >= 20 ? Math.round(100 * clamp(S.stat.perfect / S.stat.taps, 0, 1)) / 100 : 0.5;   // tay nghề bắt nhịp của ngươi; bóng mang theo
const ldPow = (s, c) => 100 * power(s) * c;   // «chiến lực», dùng để xếp bảng
function ldPid() { const L = ldM(); if (!L.pid) L.pid = Math.floor(R() * 60466176).toString(36).padStart(5, '0') + Date.now().toString(36).slice(-4); return L.pid; }
function ldSelf() {   // bóng của ngươi lúc này, xếp thành mảng cho mã ngắn: [bản, dấu nhận dạng, đạo hiệu, tiểu cảnh giới, linh căn, đạo lộ, hệ số sức, tay nghề nhịp, đời thứ, số kết cục đã thấy, kết cục đời này, tông môn, hạng Thiên Kiêu Bảng, lời nhắn, lúc khắc]
  const L = ldM();
  return [1, ldPid(), ldStr(S.name, 16) || 'Vô Danh', S.stage, S.root.g, S.path || '', Math.round(ldCoef() * 1000) / 1000, ldK(), metaLives() + 1, END_ORDER.filter(x => S.meta.ends[x]).length, S.st.end || '',
    S.tm.on ? ldStr(S.tm.name, 18) : '', thOpen() && S.th.order.length ? thRank() : 0, ldStr(L.msg, 60), Math.floor(Date.now() / 1000), ldStr(achTitle(), 24), ltTag()];
}
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function b64e(str) {   // chuỗi bất kỳ (qua UTF-8) thành base64 dùng được trong đường link
  const b = unescape(encodeURIComponent(str)); let o = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b.charCodeAt(i) << 16) | ((i + 1 < b.length ? b.charCodeAt(i + 1) : 0) << 8) | (i + 2 < b.length ? b.charCodeAt(i + 2) : 0);
    o += B64[n >> 18] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : '') + (i + 2 < b.length ? B64[n & 63] : '');
  }
  return o;
}
function b64d(s) {
  let b = '', n = 0, k = 0;
  for (let i = 0; i < s.length; i++) { const v = B64.indexOf(s[i]); if (v < 0) throw new Error('b64'); n = ((n << 6) | v) & 0xffffff; k += 6; if (k >= 8) { k -= 8; b += String.fromCharCode((n >> k) & 255); } }
  return decodeURIComponent(escape(b));
}
const ldSum = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36).padStart(7, '0').slice(-5); };   // chỉ để bắt lỗi chép thiếu, chép sai; không phải chữ ký
const ldEnc = arr => { const b = b64e(JSON.stringify(arr)); return 'DTL1.' + b + '.' + ldSum(b); };
function ldParse(code) {   // tìm mã trong bất cứ đoạn chữ nào (cả tin nhắn, cả đường link), kiểm tra rồi ép từng trường về khoảng hợp lệ
  const RE = /DTL1\.([A-Za-z0-9_-]{16,1500})\.([a-z0-9]{5})/, txt = String(code || ''), m = txt.match(RE) || txt.replace(/\s+/g, '').match(RE);   // tin nhắn bị ngắt dòng giữa mã thì thử ghép lại
  if (!m) return {err: 'Không thấy mã bóng trong đoạn vừa dán. Mã bắt đầu bằng DTL1.'};
  if (ldSum(m[1]) !== m[2]) return {err: 'Mã bóng bị thiếu hoặc sai ký tự. Hãy chép lại cho đủ.'};
  let a; try { a = JSON.parse(b64d(m[1])); } catch (e) { return {err: 'Mã bóng không đọc được.'}; }
  if (!Array.isArray(a) || a[0] !== 1 || a.length < 15) return {err: 'Mã bóng này thuộc một bản game khác.'};
  const num = (x, lo, hi, d) => { x = typeof x === 'number' ? x : NaN; return isFinite(x) ? clamp(x, lo, hi) : d; };
  const g = {i: ldStr(a[1], 16).replace(/[^a-z0-9]/gi, ''), n: ldStr(a[2], 16) || 'Vô Danh', s: Math.round(num(a[3], 0, LAST + 60, 0)), g: Math.round(num(a[4], 0, 5, 2)), p: typeof a[5] === 'string' && Object.prototype.hasOwnProperty.call(PATHS, a[5]) ? a[5] : '',
    c: num(a[6], 0.02, 4000, 1), k: num(a[7], 0, 1, 0.5), lf: Math.round(num(a[8], 1, 999, 1)), e: Math.round(num(a[9], 0, 6, 0)), d: typeof a[10] === 'string' && Object.prototype.hasOwnProperty.call(ENDS, a[10]) ? a[10] : '',
    tm: ldStr(a[11], 18), rk: Math.round(num(a[12], 0, 13, 0)), m: ldStr(a[13], 60), t: Math.round(num(a[14], 0, 4e9, 0)), tt: ldStr(a[15], 24), lt: ltUntag(a[16])};
  if (g.i.length < 4) return {err: 'Mã bóng thiếu dấu nhận dạng.'};
  return {ok: true, g};
}
function ldCode() {   // mã bóng của ngươi lúc này
  if (!S.created) return {err: 'Chưa có nhân vật.'};
  if (S.bc.run || S.kiep) return {err: 'Xong việc đang dở rồi hãy chép mã bóng.'};
  return {code: ldEnc(ldSelf()), name: ldStr(S.name, 16) || 'Vô Danh', realm: stageName(S.stage).full};   // tên trong lời mời giống hệt tên người nhận sẽ thấy trên đài
}
function ldAdd(code) {   // nhận một bóng; cùng người gửi bản mới hơn thì thay bản cũ, giữ nguyên thành tích đã đấu
  const p = ldParse(code); if (p.err) return p;
  const L = ldM(), g = p.g, old = L.list.find(x => x.i === g.i && x.src === 'code'), mine = g.i === L.pid;
  if (old) {
    if (g.t < old.t) return {ok: true, id: old.i, name: old.n, stale: true, mine};
    if (g.t === old.t) return {ok: true, id: old.i, name: old.n, same: true, mine};   // đúng bản đang có
    Object.assign(old, g); return {ok: true, id: g.i, name: g.n, upd: true, mine};
  }
  if (L.list.filter(x => x.src === 'code').length >= LD_MAX) return {err: `Lôi Đài chỉ giữ được ${LD_MAX} bóng. Xóa bớt rồi hãy nhận thêm.`};
  L.list.push(Object.assign(g, {w: 0, l: 0, cd: 0, src: 'code'})); return {ok: true, id: g.i, name: g.n, isNew: true, mine, open: ldOpen()};
}
function ldRemove(id) { const L = ldM(), i = L.list.findIndex(x => x.i === id); if (i < 0) return false; L.list.splice(i, 1); return true; }
function ldSetMsg(s) { ldM().msg = ldStr(s, 60); return ldM().msg; }
function ldSample() {   // ba bóng mẫu để thử khi chưa có ai gửi mã: do game dựng ra, không phải người thật. Sức của chúng đặt theo mặt bằng người chơi cùng cảnh giới (0,6; 0,95; 1,4 lần) để lối tu nào cũng có đối thủ vừa tầm. Dấu nhận dạng của bóng mẫu và bóng tiền kiếp có dấu hai chấm, nên mã nhận từ ngoài (chỉ gồm chữ và số) không bao giờ trùng được
  const L = ldM(), now = Math.floor(Date.now() / 1000), st = clamp(S.stage + 2, 9, LAST);
  const DEF = [['mau:1', 'Bóng mẫu Giáp', 'the', 0.6, 0.3, 'kém mặt bằng'], ['mau:2', 'Bóng mẫu Ất', 'tran', 0.95, 0.5, 'ngang mặt bằng'], ['mau:3', 'Bóng mẫu Bính', 'kiem', 1.4, 0.8, 'hơn hẳn mặt bằng']];
  let n = 0;
  for (const d of DEF) if (!L.list.some(x => x.i === d[0])) {
    L.list.push({i: d[0], n: d[1], s: st, g: 2, p: d[2], c: Math.round(1000 * d[3] * ldRef(st)) / 1000, k: d[4], lf: 1, e: 0, d: '', tm: '', rk: 0, m: `Bóng do game dựng ra để thử, sức ${d[5]}. Không phải người thật.`, t: now, w: 0, l: 0, cd: 0, src: 'sample'}); n++;
  }
  return n;
}
function ldPast() {   // lúc luân hồi: đời vừa qua thành một bóng trên Lôi Đài của chính ngươi, giữ ba đời gần nhất
  const L = ldM(), a = ldSelf(), g = ldParse(ldEnc(a)).g;
  g.i = 'doi:' + (metaLives() + 1); g.m = ''; L.list = L.list.filter(x => x.i !== g.i);
  L.list.push(Object.assign(g, {w: 0, l: 0, cd: 0, src: 'past'}));
  const past = L.list.filter(x => x.src === 'past'); if (past.length > 3) L.list.splice(L.list.indexOf(past[0]), 1);
  for (const x of L.list) x.cd = 0;   // đồng hồ của đời mới chạy lại từ đầu
}
function ldFoe(g, same) {   // một bóng lúc ra tay. same: ép về cảnh giới của ngươi, giữ nguyên độ «hơn người» của chủ bóng
  const pm = g.p && TH_PATH[g.p] && g.s >= 9 ? TH_PATH[g.p] : {hp: 1, atk: 1}, rho = clamp(g.c / ldRef(g.s), 0.25, 4);
  const st = same ? S.stage : g.s, c = same ? rho * ldRef(S.stage) : g.c, P = power(st);
  return {name: g.n, hp: 100 * P * c * pm.hp, atk: 12 * P * c * pm.atk * (1 + 0.3 * g.k), st, rho, pvp: true};
}
const ldThreat = (g, same, buff) => { const f = ldFoe(g, same), b0 = duelBuff; duelBuff = buff; const x = threatOf(f.hp, f.atk, false, true); duelBuff = b0; return x; };   // 1 = ngang ngửa
const ldOdds = (g, same) => { const x = ldThreat(g, same, 0.3 * ldK()); return x < 0.45 ? 'chắc thắng' : x < 0.8 ? 'nhỉnh hơn' : x < 1.2 ? 'ngang ngửa' : x < 1.8 ? 'lép vế' : 'quá sức'; };
function ldInfo() {
  const L = ldM(), now = S.stat.play, me = {me: true, name: S.name, stage: S.stage, realm: stageName(S.stage).full, path: S.path ? PATHS[S.path].name : '', pow: ldPow(S.stage, ldCoef())};
  const list = L.list.map(g => ({id: g.i, name: g.n, stage: g.s, realm: stageName(g.s).full, path: g.p ? PATHS[g.p].name : '', life: g.lf, ends: g.e, end: g.d ? ENDS[g.d].title : '', sect: g.tm, title: g.tt || '', pet: g.lt && LT_KINDS[g.lt.k] ? {name: g.lt.n, form: LT_KINDS[g.lt.k].forms[g.lt.st], k: g.lt.k, st: g.lt.st} : null, rk: g.rk, msg: g.m, t: g.t,
    pow: ldPow(g.s, g.c), w: g.w, l: g.l, cd: Math.max(0, Math.ceil((g.cd - now) / 60)), src: g.src, mine: g.src === 'code' && g.i === L.pid, lead: g.s - S.stage, oddsSame: ldOdds(g, true), oddsRaw: ldOdds(g, false)}));
  const all = list.concat([me]).sort((a, b) => b.pow - a.pow); all.forEach((x, i) => { x.rank = i + 1; });
  return {open: ldOpen(), list: all, n: list.length, real: list.filter(x => x.src === 'code' && !x.mine).length, rank: me.rank, total: all.length, w: L.w, l: L.l, msg: L.msg || '', ch: S.ld.ch, chMax: LD_CH, chWait: S.ld.ch < LD_CH ? Math.ceil((LD_CHT - S.ld.cT) / 60) : 0, max: LD_MAX, hpLow: S.hpf < 0.5};
}
function ldDuelCheck(id) {
  const g = ldM().list.find(x => x.i === id), now = S.stat.play; if (!ldOpen() || !g) return {err: 'Không tìm thấy bóng này.'};
  if (S.kiep || S.bc.run) return {err: 'Lúc này không lên Lôi Đài được.'};
  if (now < g.cd) return {err: `Vừa đấu với bóng này. Chừng ${Math.ceil((g.cd - now) / 60)} phút nữa hãy đấu lại.`};
  if (S.hpf < 0.5) return {err: 'Sinh mệnh dưới 50%. Dưỡng thương rồi hãy lên đài.'};
  return {ok: true};
}
function ldDuel(id, same, hits) {   // hits: ba nhịp chạm tụ khí thế, như lúc tỷ thí trên Thiên Kiêu Bảng. Chỉ người thách đấu được, mất; bóng thì không đổi gì
  const c = ldDuelCheck(id); if (c.err) return c;
  const L = ldM(), g = L.list.find(x => x.i === id), q = (hits || []).filter(x => x > 0).length, pf = (hits || []).filter(x => x === 2).length, bonus = 0.08 * (q - pf) + 0.12 * pf;
  const diff = ldThreat(g, !!same, 0);   // độ khó của trận này khi chưa tính khí thế của ngươi; 1 là ngang ngửa
  duelBuff = bonus; const r = duel(ldFoe(g, !!same)); duelBuff = 0;
  g.cd = S.stat.play + LD_CD;
  if (r.win) { g.w++; L.w++; } else { g.l++; L.l++; S.hpf = Math.max(S.hpf, 0.3); }
  let tu = 0, gotIns = 0, paid = false; const weak = diff < 0.3;
  if (r.win && !weak && S.ld.ch > 0) {   // thắng một trận đáng mặt thì được thưởng, mỗi lượt có thưởng hồi lại sau 10 phút
    S.ld.ch--; paid = true; tu = rate() * 45 * clamp(diff, 0.3, 1.5); addTu(tu); tmRep(6);
    if (diff >= 0.6) { gotIns = 2; ins(2); }
  }
  if (r.win && g.src === 'code' && g.i !== L.pid && !S.st.f.ld1) { S.st.f.ld1 = 1; ck('ldwin', g.n); }
  if (r.win && g.src === 'past' && !S.st.f.ldp) { S.st.f.ldp = 1; ck('ldpast'); }
  const mode = same ? 'đấu đồng cảnh' : 'đấu đúng sức', rep = `${ldStr(S.name, 16)} (${stageName(S.stage).full}) vừa ${r.win ? 'thắng' : 'thua'} bóng của ${g.n} (${stageName(g.s).full}) trên Lôi Đài, ${mode}. Tính tới giờ: thắng ${g.w}, thua ${g.l}.`;
  log(`Lôi Đài, ${mode}: ngươi ${r.win ? 'thắng' : 'thua'} bóng của ${g.n}.${paid ? ` Tu vi +${fmt(tu)}.` : ''}`, r.win ? 'up' : 'bad');
  return {win: r.win, id, name: g.n, same: !!same, bonus, lost: r.lost, tu, ins: gotIns, paid, weak: r.win && weak, noCh: r.win && !weak && !paid, w: g.w, l: g.l, rep, ch: S.ld.ch, src: g.src};
}
const ldProbe = () => ({c: ldCoef(), ref: ldRef(S.stage), k: ldK()});   // cho công cụ mô phỏng: sức của ngươi so với mặt bằng cùng cảnh giới
function ldStep(dt) { const d = S.ld; if (d.ch < LD_CH) { d.cT += dt; if (d.cT >= LD_CHT) { d.cT -= LD_CHT; d.ch++; } } else d.cT = 0; }

/* ----- Linh thú (bản 0.9; từ bản 0.10 mở ở Luyện Khí tầng 5, ngay sau khi có động phủ): một con thú theo ngươi cả đời. Ấp bằng hơi thở, nuôi bằng linh vật, cộng minh bằng nhịp.
   Nó trợ chiến, đỡ lôi thay lúc độ kiếp, tha quà về, và đời sau còn nhận ra ngươi. Chỉ nuôi một con: đây là bạn đồng hành, không phải bộ sưu tập.
   Sức của nó gói trong một số ltPow() từ 0 tới 1 (cấp, hình thái, tư chất, độ thân); mọi phần cộng cho chủ đều nhân với số ấy và đều hiện ra bằng con số ở thẻ Linh thú. ----- */
const LT_AT = 4, LT_RE = 3, LT_CH = 600, LT_MAX = 60;
const LT_EVO = [{lv: 10, r: 2, core: 6, e: 10}, {lv: 25, r: 4, core: 20, e: 15}, {lv: 45, r: 7, core: 60, e: 20}];
const LT_Q = ['Phàm', 'Linh', 'Huyền', 'Địa', 'Thiên'], LT_STN = ['ấu thú', 'thành thú', 'linh thú', 'thần thú'], LT_STW = [0.1, 0.25, 0.4, 0.5];
const LT_BOND = [[0, 'còn lạ hơi'], [10, 'quen hơi'], [30, 'quấn chủ'], [60, 'hộ chủ'], [100, 'bản mệnh']];
const LT_KINDS = {
  ho: {name: 'Hồ', egg: 'Trứng đỏ vân lửa', eggD: 'Vỏ ấm như than ủ, thỉnh thoảng tự nảy lên một cái.', forms: ['Xích Hồ', 'Tam Vĩ Linh Hồ', 'Lục Vĩ Yêu Hồ', 'Cửu Vĩ Thiên Hồ'], def: 'A Hỏa', food: 'core', role: 'Công', beat: 'nhanh, dồn từng đôi', gaps: [0.5, 0.95, 0.5, 0.95, 0.5, 0.95, 0.5], dur: 0.8, gift: ['core', 1],
    d: 'Loài hồ lanh và dữ. Nó lớn thì công kích và bạo kích của ngươi tăng theo; lúc giao chiến nó lao ra cắn trước một đòn.'},
  quy: {name: 'Quy', egg: 'Trứng xám như đá cuội', eggD: 'Nặng trịch, gõ vào nghe đặc như đá.', forms: ['Thạch Quy', 'Huyền Giáp Quy', 'Bối Sơn Linh Quy', 'Huyền Vũ'], def: 'Thạch Đầu', food: 'ore', role: 'Thủ', beat: 'chậm và nặng', gaps: [1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2], dur: 1.25, gift: ['ore', 1],
    d: 'Loài quy chậm mà lì. Nó lớn thì sinh mệnh của ngươi dày thêm, lôi kiếp nhẹ đi; lúc giao chiến nó gánh bớt sát thương, lúc độ kiếp nó đỡ lôi giỏi hơn mọi loài.'},
  loc: {name: 'Lộc', egg: 'Trứng trắng lấm tấm sao', eggD: 'Áp tai vào nghe như có gió qua rừng.', forms: ['Linh Lộc', 'Bạch Lộc', 'Cửu Sắc Lộc', 'Kỳ Lân'], def: 'Tiểu Lộc', food: 'herb', role: 'Tu', beat: 'dài ngắn xen nhau', gaps: [1.05, 0.6, 1.05, 0.6, 1.05, 0.6, 1.05], dur: 0.95, gift: ['herb', 3],
    d: 'Loài lộc hiền, ưa chỗ linh khí trong. Nó lớn thì ngươi tu luyện nhanh hơn, kỳ ngộ tới dày hơn; mỗi trận thắng nó liếm lành cho ngươi một phần vết thương.'}};
const LT_FOOD = {herb: {xp: 3, full: 4}, core: {xp: 8, full: 8}, ore: {xp: 8, full: 8}, tk: {xp: 25, full: 20, pill: 1}};
const ltOpen = () => S.stage >= LT_AT || !!S.lt.b || !!S.lt.egg || !!ltOld();
const ltQ = b => Math.min(4, b.q + (b.bond >= 100 ? 1 : 0));   // thân tới mức bản mệnh thì bù được một bậc tư chất
const ltCap = () => Math.min(LT_MAX, 10 + 6 * Math.min(9, stageInfo(S.stage).r));   // thú không vượt được chủ quá xa
const ltNeed = L => 12 + 5 * L;   // lên cấp 10 cần 333 kinh nghiệm cả thảy, cấp 25 cần 1.788, cấp 45 cần 5.478, cấp 60 cần 9.558
const ltGrow = () => { const b = S.lt.b; return 1 + 0.5 * Math.min(4, b ? b.re | 0 : 0); };   // mỗi đời nó đã theo ngươi, nó lớn nhanh hơn một nửa (tối đa gấp ba): đời sau ngắn hơn đời trước, thú vẫn kịp lớn lại
const ltPowAt = (b, st, q) => (b.lv / LT_MAX * 0.5 + LT_STW[st]) * (1 + 0.1 * q) / 1.4 * (0.7 + 0.3 * b.bond / 100) * (b.hurt > 0 ? 0.5 : 1);
const ltPow = () => { const b = S.lt.b; return b ? ltPowAt(b, b.st, ltQ(b)) : 0; };
const ltIs = k => !!S.lt.b && S.lt.b.k === k;
const ltHelp = () => { const b = S.lt.b; return b && b.bond >= 30 && !(b.hurt > 0) ? b : null; };   // đủ thân, không bị thương thì theo chủ ra trận
const ltGuardOk = () => { const b = S.lt.b; return !!b && b.bond >= 60 && !(b.hurt > 0); };
const ltBeat = (k, n, sp) => { const d = LT_KINDS[k], offs = [0]; for (let i = 0; i < n - 1; i++) offs.push(offs[i] + d.gaps[i % d.gaps.length] * sp * rf(0.96, 1.04)); return {offs, dur: d.dur * sp, n}; };
const ltBusy = () => S.kiep || S.bc.run;
function ltOld() { const o = S.meta.lt; return o && !S.lt.re && !S.lt.b && !S.lt.egg && S.stage >= LT_RE && LT_KINDS[o.k] ? o : null; }   // linh thú đời trước đang chờ
function ltAddXp(x) {
  const b = S.lt.b; if (!b || !(x > 0)) return 0; const cap = ltCap(), l0 = b.lv, E = LT_EVO[b.st];
  x *= ltGrow(); b.xp += x;
  while (b.lv < cap && b.xp >= ltNeed(b.lv)) { b.xp -= ltNeed(b.lv); b.lv++; }
  if (b.lv >= cap) b.xp = Math.min(b.xp, ltNeed(b.lv) - 1);   // chạm trần theo cảnh giới của chủ: giữ gần đầy, chủ đột phá là lên tiếp
  if (E && l0 < E.lv && b.lv >= E.lv) { log(`${b.name} đã lên cấp ${b.lv}, đủ lớn để hóa hình thành ${LT_KINDS[b.k].forms[b.st + 1]}.`, 'tip'); if (!ltOff && hook.lt) hook.lt('grown'); }
  return x;   // số kinh nghiệm thật sự nhận được
}
let ltOff = false;   // đang tính bù lúc vắng mặt: không gọi giao diện
function ltBond(x) {
  const b = S.lt.b; if (!b || !(x > 0)) return; const b0 = b.bond; b.bond = Math.min(100, b.bond + x);
  for (const [at, msg] of [[10, 'đã quen hơi ngươi, bắt đầu tha quà về'], [30, 'quấn ngươi không rời, từ nay theo ngươi ra trận'], [60, 'đã coi ngươi là chủ: lúc độ kiếp nó sẽ đỡ thay ngươi một đạo lôi'], [100, 'nhận ngươi làm bản mệnh chi chủ. Tư chất của nó tính cao thêm một bậc']])
    if (b0 < at && b.bond >= at) { log(`${b.name} ${msg}.`, 'up'); if (at === 100) ck('ltb', b.name); if (!ltOff && hook.lt) hook.lt('bond', at); }
}
function ltPick(k) {
  if (!LT_KINDS[k] || S.lt.b || S.lt.egg || S.stage < LT_AT) return {err: 'Chưa chọn được.'};
  S.lt.re = 1;   // đã chọn trứng mới thì thôi không chờ cố nhân nữa
  S.lt.egg = {k, w: 0}; ck('lt0', LT_KINDS[k].egg.toLowerCase());
  log(`Ngươi mang quả ${LT_KINDS[k].egg.toLowerCase()} về động phủ, đặt cạnh bồ đoàn. Hơi thở lúc thổ nạp sẽ sưởi ấm nó.`, 'ev');
  return {ok: true};
}
function ltHatchStart() {
  const e = S.lt.egg; if (!e || S.lt.cur) return {err: 'Chưa có trứng để ấp.'};
  if (e.w < 100) return {err: 'Trứng chưa đủ ấm.'};
  if (ltBusy()) return {err: 'Lúc này không yên tâm ấp trứng được.'};
  S.lt.cur = 'hatch'; return Object.assign({ok: true, k: e.k}, ltBeat(e.k, 6, 1));
}
function ltHatchFinish(hits) {
  const e = S.lt.egg; if (!e || S.lt.cur !== 'hatch') return null; S.lt.cur = null; hits = hits || [];
  const sc = hits.reduce((a, x) => a + (x | 0), 0), q = sc >= 9 ? 2 : sc >= 5 ? 1 : 0, d = LT_KINDS[e.k];
  S.lt.egg = null; S.lt.b = {k: e.k, name: d.def, q, lv: 1, xp: 0, bond: 5, st: 0, hurt: 0, full: 0, re: 0};
  S.lt.n++; ck('lt1', d.forms[0], LT_Q[q]);
  log(`Vỏ trứng nứt. Một con ${d.forms[0]} chui ra, tư chất ${LT_Q[q]} phẩm, và thứ đầu tiên nó nhìn thấy là ngươi.`, 'ch');
  return {k: e.k, form: d.forms[0], q, qName: LT_Q[q], sc, good: hits.filter(x => x > 0).length, n: hits.length, name: d.def};
}
function ltName(name) {
  const b = S.lt.b; if (!b) return {err: 'Chưa có linh thú.'};
  name = ldStr(name, 12); if (name.length < 1) return {err: 'Tên cần ít nhất một chữ.'};
  b.name = name; return {ok: true, name};
}
function ltFeed(id, n) {
  const b = S.lt.b, f = LT_FOOD[id]; if (!b || !f) return {err: 'Không cho ăn được.'};
  const nm = f.pill ? PILLS[id].name : MAT_NAME[id], have = Math.floor(f.pill ? S.pills[id] : S.mats[id]), room = Math.floor((100 - b.full) / f.full);
  if (have < 1) return {err: `Ngươi không còn ${nm}.`};
  n = Math.min(Math.max(1, n | 0), have, room); if (n < 1) return {err: `${b.name} no rồi, quay mặt đi. Lát nữa hãy cho ăn tiếp.`};
  const fav = LT_KINDS[b.k].food === id, xp = n * f.xp * (fav ? 1.5 : 1), l0 = b.lv;
  if (f.pill) S.pills[id] -= n; else S.mats[id] -= n;
  b.full += n * f.full; const got = ltAddXp(xp); if (fav) ltBond(Math.min(1, 0.2 * n)); S.lt.fed += n;
  return {ok: true, n, xp: Math.round(got * 10) / 10, fav, up: b.lv - l0, lv: b.lv, food: nm};
}
function ltResStart() {   // cộng minh: tám vòng theo nhịp thở riêng của loài
  const b = S.lt.b; if (!b || S.lt.cur) return {err: 'Chưa cộng minh được.'};
  if (ltBusy()) return {err: 'Lúc này tâm không tĩnh được.'};
  if (b.hurt > 0) return {err: `${b.name} đang dưỡng thương.`};
  if (S.lt.ch < 1) return {err: `${b.name} còn mệt. Chờ thêm một lát.`};
  if (S.lt.ch >= 3) S.lt.cT = 0;
  S.lt.ch--; S.lt.cur = 'res'; return Object.assign({ok: true, k: b.k}, ltBeat(b.k, 8, 1));
}
function ltResFinish(hits) {
  const b = S.lt.b; if (!b || S.lt.cur !== 'res') return null; S.lt.cur = null; hits = hits || [];
  const good = hits.filter(x => x > 0).length, pf = hits.filter(x => x === 2).length, l0 = b.lv, b0 = b.bond, xp = 8 + 4 * (good + pf);
  const got = ltAddXp(xp); ltBond(2 + 0.5 * (good + pf)); S.lt.res++;
  return {good, pf, n: hits.length, xp: Math.round(got * 10) / 10, bond: Math.round((b.bond - b0) * 10) / 10, up: b.lv - l0, lv: b.lv, name: b.name};
}
function ltEvoInfo() {
  const b = S.lt.b; if (!b || b.st >= 3) return null;
  const E = LT_EVO[b.st], st = Math.round(E.e * econ(S.stage));
  const why = b.lv < E.lv ? `Cần cấp ${E.lv}` : stageInfo(S.stage).r < E.r ? `Ngươi phải tới ${REALMS[E.r].name} mới hộ pháp nổi` : S.mats.core < E.core ? `Thiếu yêu đan (${Math.floor(S.mats.core)}/${E.core})` : S.stones < st ? 'Thiếu linh thạch' : b.hurt > 0 ? 'Nó đang dưỡng thương' : '';
  return {to: LT_KINDS[b.k].forms[b.st + 1], lv: E.lv, lvOk: b.lv >= E.lv, realm: REALMS[E.r].name, realmOk: stageInfo(S.stage).r >= E.r, core: E.core, coreOk: S.mats.core >= E.core, stones: st, stonesOk: S.stones >= st, ok: !why, why,
    fx: ltFx(b, ltPowAt(Object.assign({}, b, {hurt: 0}), b.st + 1, ltQ(b)))};   // phần cộng sau khi hóa hình, tính lúc lành lặn và tư chất giữ nguyên
}
function ltEvoStart() {
  const i = ltEvoInfo(); if (!i || S.lt.cur) return {err: 'Chưa hóa hình được.'};
  if (!i.ok) return {err: i.why + '.'};
  if (ltBusy()) return {err: 'Lúc này không hộ pháp cho nó được.'};
  S.lt.cur = 'evo'; return Object.assign({ok: true, k: S.lt.b.k}, ltBeat(S.lt.b.k, 8, 0.88));
}
function ltEvoFinish(hits) {   // hóa hình không bao giờ hỏng; nhịp tốt thì tư chất lên một bậc
  const b = S.lt.b, i = ltEvoInfo(); if (!b || S.lt.cur !== 'evo' || !i) return null; S.lt.cur = null; hits = hits || [];
  if (!i.ok) return {err: i.why + '.'};
  const sc = hits.reduce((a, x) => a + (x | 0), 0), up = sc >= 10 && b.q < 4;
  S.mats.core -= i.core; S.stones -= i.stones; b.st++; if (up) b.q++;
  ck('ltev', i.to); ltBond(5); log(`${b.name} hóa hình thành ${i.to}${up ? `, tư chất lên ${LT_Q[b.q]} phẩm` : ''}.`, 'ch');
  return {form: i.to, st: b.st, qUp: up, qName: LT_Q[b.q], sc, good: hits.filter(x => x > 0).length, n: hits.length, name: b.name, k: b.k};
}
function ltHeal() {
  const b = S.lt.b; if (!b || !(b.hurt > 0)) return {err: 'Nó không bị thương.'};
  if (S.pills.hx < 1) return {err: 'Ngươi không còn Hồi Xuân Đan.'};
  S.pills.hx--; b.hurt = 0; ltBond(1); return {ok: true, name: b.name};
}
function ltReunion(yes) {
  const o = ltOld(); if (!o) return {err: 'Không có ai chờ ngươi.'};
  S.lt.re = 1;
  if (!yes) { log(`${o.name} nhìn theo ngươi rất lâu rồi lặng lẽ bỏ đi.`, 'ev'); return {ok: true, left: true, name: o.name}; }
  S.lt.b = {k: o.k, name: o.name, q: o.q, lv: Math.max(1, Math.min(ltCap(), Math.floor(o.lv * 0.3))), xp: 0, bond: Math.floor(o.bond * 0.6), st: 0, hurt: 0, full: 0, re: (o.n | 0) + 1};
  S.lt.n++; ck('ltre', o.name, LT_KINDS[o.k].forms[0]); log(`${o.name} theo ngươi vào động phủ, nằm xuống đúng chỗ cạnh bồ đoàn, như thể chưa từng rời đi.`, 'ch');
  return {ok: true, name: o.name, lv: S.lt.b.lv, bond: S.lt.b.bond};
}
function ltGift(off, sum) {
  const b = S.lt.b, id = LT_KINDS[b.k].gift[0], n = LT_KINDS[b.k].gift[1] * (1 + b.st);
  if (!off && R() < 0.06) { const st = Math.round(econ(S.stage) * 6); S.stones += st; log(`${b.name} tha về một cái túi vải cũ, bên trong có ${fmt(st)} linh thạch. Không rõ nó nhặt ở đâu.`, 'loot'); if (hook.lt) hook.lt('gift', 0); return; }
  S.mats[id] += n; if (sum) sum.lt = (sum.lt || 0) + n;
  if (!off) { log(`${b.name} tha về ${n} ${MAT_NAME[id]}, đặt trước mặt ngươi rồi ngồi chờ.`, 'loot'); if (hook.lt) hook.lt('gift', n); }
}
function ltStep(dt, off, sum) {
  const L = S.lt, e = L.egg, b = L.b; ltOff = !!off;
  if (L.ch < 3) { L.cT += dt; while (L.cT >= LT_CH && L.ch < 3) { L.cT -= LT_CH; L.ch++; } if (L.ch >= 3) L.cT = 0; }
  if (e) { if (e.w < 100) e.w = Math.min(100, e.w + dt * (off ? 0.3 : 0.6)); if (e.w >= 100 && !e.rdy) { e.rdy = 1; log(`${LT_KINDS[e.k].egg} rung lên từng hồi: sắp nở. Vào Động phủ truyền linh khí cho nó.`, 'tip'); if (!off && hook.lt) hook.lt('ready'); } }
  if (!b) { ltOff = false; return; }
  if (b.hurt > 0) { b.hurt -= dt; if (b.hurt <= 0) { b.hurt = 0; if (!off) log(`${b.name} đã lành.`, 'ev'); } }
  b.full = Math.max(0, b.full - dt / 6);
  ltAddXp(dt * (off ? 0.04 : 0.1)); ltBond(dt / (off ? 900 : 240));   // ở cạnh nhau là lớn, là thân; vắng mặt thì chậm hơn
  if (b.bond >= 10 && !(b.hurt > 0)) { L.gT -= dt * (off ? 0.34 : 1); if (L.gT <= 0) { L.gT = rf(480, 720); ltGift(off, sum); } }
  ltOff = false;
}
function ltFx(b, pw) {   // phần cộng đang có, viết ra bằng con số
  const p = x => pn(Math.round(x * 10) / 10);
  return b.k === 'ho' ? [`Công kích +${p(30 * pw)}%`, `Bạo kích +${p(8 * pw)}%`] : b.k === 'quy' ? [`Sinh mệnh +${p(30 * pw)}%`, `Lôi kiếp nhẹ đi ${p(12 * pw)}%`] : [`Tốc độ tu luyện +${p(18 * pw)}%`, `Kỳ ngộ tới nhanh hơn ${p(25 * pw)}%`];
}
const ltAid = (b, pw) => b.k === 'ho' ? `mở trận cắn một đòn bằng ${Math.round(100 * (0.2 + 0.6 * pw))}% công kích của ngươi` : b.k === 'quy' ? `gánh ${Math.round(100 * (0.06 + 0.14 * pw))}% sát thương ngươi phải chịu` : `mỗi trận thắng hồi cho ngươi ${pn(Math.round(1000 * (0.01 + 0.03 * pw)) / 10)}% sinh mệnh`;
function ltInfo() {
  const L = S.lt, o = {open: ltOpen(), at: stageName(LT_AT).full, state: 'none', ch: L.ch, max: 3, next: L.ch < 3 ? Math.max(1, Math.ceil(LT_CH - L.cT)) : 0, busy: !!ltBusy()};
  const old = ltOld();
  o.kinds = Object.keys(LT_KINDS).map(k => { const d = LT_KINDS[k]; return {id: k, name: d.name, egg: d.egg, eggD: d.eggD, d: d.d, role: d.role, forms: d.forms, beat: d.beat, food: MAT_NAME[d.food]}; });
  if (L.b) {
    const b = L.b, d = LT_KINDS[b.k], pw = ltPow(), cap = ltCap(), tier = LT_BOND.filter(x => b.bond >= x[0]).pop(), nx = LT_BOND.find(x => x[0] > b.bond);
    o.state = 'beast';
    o.b = {k: b.k, name: b.name, kind: d.name, form: d.forms[b.st], st: b.st, stName: LT_STN[b.st], role: d.role, q: ltQ(b), qName: LT_Q[ltQ(b)], qBase: LT_Q[b.q], lv: b.lv, cap, top: b.lv >= LT_MAX, capped: b.lv >= cap && b.lv < LT_MAX, xp: Math.floor(b.xp), need: ltNeed(b.lv),
      bond: Math.floor(b.bond), bondName: tier[1], bondNext: nx ? nx[0] : 0, hurt: Math.max(0, Math.ceil(b.hurt)), full: Math.round(b.full), re: b.re | 0, grow: Math.round((ltGrow() - 1) * 100), beat: d.beat, pow: pw,
      fx: ltFx(b, pw), aid: b.bond >= 30 ? ltAid(b, pw) : '', aidAt: 30, guard: b.bond >= 60, guardAt: 60, gift: b.bond >= 10, favId: d.food, fav: MAT_NAME[d.food], evo: ltEvoInfo()};
    o.foods = Object.keys(LT_FOOD).map(id => { const f = LT_FOOD[id], have = Math.floor(f.pill ? S.pills[id] : S.mats[id]), fav = d.food === id; return {id, name: f.pill ? PILLS[id].name : MAT_NAME[id], have, xp: Math.round(f.xp * (fav ? 1.5 : 1) * ltGrow() * 10) / 10, fav, max: Math.max(0, Math.min(have, Math.floor((100 - b.full) / f.full)))}; });
  } else if (L.egg) { const d = LT_KINDS[L.egg.k]; o.state = 'egg'; o.egg = {k: L.egg.k, name: d.egg, kind: d.name, w: Math.floor(L.egg.w), ready: L.egg.w >= 100, beat: d.beat}; }
  else if (old) { o.state = 'old'; o.old = {k: old.k, name: old.name, form: LT_KINDS[old.k].forms[0], was: LT_KINDS[old.k].forms[old.st | 0], qName: LT_Q[old.q | 0], lv: Math.max(1, Math.min(ltCap(), Math.floor(old.lv * 0.3))), bond: Math.floor(old.bond * 0.6), n: (old.n | 0) + 1, grow: Math.round(50 * Math.min(4, (old.n | 0) + 1)), asked: !!L.asked}; }
  else if (S.stage >= LT_AT) o.state = 'offer';
  return o;
}
const ltAsked = () => { S.lt.asked = 1; };
const ltTag = () => { const b = S.lt.b; return b ? b.k[0] + b.st + ldStr(b.name, 12) : ''; };   // linh thú đi theo mã bóng: chữ đầu của loài, hình thái, tên
const ltUntag = x => { const t = ldStr(x, 14), k = ({h: 'ho', q: 'quy', l: 'loc'})[t[0]], st = t.charCodeAt(1) - 48; return k && st >= 0 && st <= 3 && t.length > 2 ? {k, st, n: t.slice(2)} : null; };

/* ----- Thành tựu: những cái mốc được ghi lại qua mọi đời. Thưởng chỉ là chút minh ngộ và danh hiệu, không cho thứ gì đẩy thẳng cảnh giới ----- */
const ACH_C = {tu: 'Tu hành', kiep: 'Kiếp nạn', chien: 'Chiến đấu', nhan: 'Nhân gian', thu: 'Linh thú', truyen: 'Chuyện đời', ld: 'Lôi Đài', la: 'Chuyện lạ'};
const ACH = [
  {id: 'tc', c: 'tu', k: 1, t: 'Trúc Cơ thành', d: 'Đạt Trúc Cơ.', n: 9, cur: () => S.stage},
  {id: 'kd', c: 'tu', k: 1, t: 'Kim Đan đại đạo', d: 'Kết thành Kim Đan.', n: 13, cur: () => S.stage},
  {id: 'na', c: 'tu', k: 1, t: 'Nguyên Anh xuất khiếu', d: 'Đạt Nguyên Anh.', n: 17, cur: () => S.stage},
  {id: 'ht', c: 'tu', k: 2, t: 'Thần hóa', d: 'Đạt Hóa Thần.', n: 21, cur: () => S.stage},
  {id: 'lh', c: 'tu', k: 2, t: 'Luyện hư hợp đạo', d: 'Đạt Luyện Hư.', n: 25, cur: () => S.stage},
  {id: 'hth', c: 'tu', k: 2, t: 'Thiên nhân hợp thể', d: 'Đạt Hợp Thể.', n: 29, cur: () => S.stage},
  {id: 'dth', c: 'tu', k: 3, t: 'Đại Thừa', d: 'Đạt Đại Thừa.', n: 33, cur: () => S.stage},
  {id: 'dk', c: 'tu', k: 3, t: 'Đứng trước thiên môn', d: 'Đạt Độ Kiếp.', n: 37, cur: () => S.stage},
  {id: 'pth', c: 'tu', k: 3, t: 'Phi thăng', d: 'Vượt kiếp cuối, thành Chân Tiên.', n: LAST + 1, cur: () => S.stage, h: 'Chân Tiên'},
  {id: 'nh1', c: 'tu', k: 1, t: 'Hơi thở đầu', d: 'Chạm trúng nhịp 100 lần trong một đời.', n: 100, cur: () => S.stat.perfect},
  {id: 'nh2', c: 'tu', k: 2, t: 'Thổ nạp thành thói', d: 'Chạm trúng nhịp 1.000 lần trong một đời.', n: 1000, cur: () => S.stat.perfect, h: 'Người giữ nhịp'},
  {id: 'ch', c: 'tu', k: 2, t: 'Mười hơi liền', d: 'Trúng nhịp mười lần liên tiếp.', n: 10, cur: () => S.stat.streak || 0},
  {id: 'kp', c: 'kiep', k: 1, t: 'Qua lôi kiếp', d: 'Độ xong một thiên kiếp.', n: 1, cur: () => S.stat.kiep || 0},
  {id: 'kpp', c: 'kiep', k: 3, t: 'Đỡ trọn', d: 'Đỡ hoàn mỹ mọi đạo lôi trong một thiên kiếp.', n: 1, cur: () => S.stat.kiepP || 0, h: 'Lôi bất nhập'},
  {id: 'bai', c: 'kiep', k: 1, t: 'Bại không nản', d: 'Đột phá hỏng năm lần trong một đời mà vẫn tu tiếp.', n: 5, cur: () => S.stat.fails},
  {id: 'tr1', c: 'chien', k: 1, t: 'Trăm trận', d: 'Thắng 100 trận trong một đời.', n: 100, cur: () => S.stat.wins},
  {id: 'tr2', c: 'chien', k: 2, t: 'Ngàn trận', d: 'Thắng 1.000 trận trong một đời.', n: 1000, cur: () => S.stat.wins, h: 'Bách chiến'},
  {id: 'bc1', c: 'chien', k: 1, t: 'Vào bí cảnh', d: 'Phá xong một bí cảnh.', n: 1, cur: () => S.bc.clears},
  {id: 'bc2', c: 'chien', k: 2, t: 'Quen đường bí cảnh', d: 'Phá xong mười bí cảnh trong một đời.', n: 10, cur: () => S.bc.clears},
  {id: 'dt', c: 'nhan', k: 1, t: 'Vi sư', d: 'Thu đồ đệ đầu tiên.', n: 1, cur: () => S.mh.list.length},
  {id: 'tm', c: 'nhan', k: 2, t: 'Khai tông lập phái', d: 'Dựng tông môn của riêng mình.', n: 1, cur: () => (S.tm.on ? 1 : 0), h: 'Tông chủ'},
  {id: 'tk', c: 'nhan', k: 3, t: 'Đầu bảng', d: 'Đứng đầu Thiên Kiêu Bảng.', n: 1, cur: () => (thOpen() && S.th.order.length && thRank() === 1 ? 1 : 0), h: 'Thiên kiêu'},
  {id: 'tri', c: 'nhan', k: 1, t: 'Tri kỷ', d: 'Có một người trên Thiên Kiêu Bảng coi ngươi là tri kỷ.', n: 1, cur: () => (S.th.npcs || []).filter(x => x.rel >= 60).length},
  {id: 'ptv', c: 'nhan', k: 3, t: 'Pháp tắc viên mãn', d: 'Luyện một pháp tắc tới tầng chín.', n: 9, cur: () => Math.max(0, ...Object.keys(S.pt.lv).map(x => S.pt.lv[x] | 0))},
  {id: 'lt1', c: 'thu', k: 1, t: 'Có bạn đồng hành', d: 'Ấp nở một linh thú.', n: 1, cur: () => (S.lt.b ? 1 : 0)},
  {id: 'lt2', c: 'thu', k: 2, t: 'Hóa hình', d: 'Linh thú hóa hình lần đầu.', n: 1, cur: () => (S.lt.b ? S.lt.b.st : 0)},
  {id: 'lt3', c: 'thu', k: 3, t: 'Thần thú', d: 'Nuôi linh thú tới hình thái cuối.', n: 3, cur: () => (S.lt.b ? S.lt.b.st : 0), h: 'Ngự thú sư'},
  {id: 'lt4', c: 'thu', k: 3, t: 'Bản mệnh', d: 'Thân với linh thú tới mức bản mệnh.', n: 100, cur: () => (S.lt.b ? S.lt.b.bond : 0)},
  {id: 'lt5', c: 'thu', k: 2, x: 1, t: 'Cố nhân bốn chân', d: 'Gặp lại linh thú của đời trước.', n: 1, cur: () => (S.lt.b && S.lt.b.re ? 1 : 0), h: 'Người được chờ'},
  {id: 'ck', c: 'truyen', k: 1, t: 'Có chuyện để kể', d: 'Truyện ký dài ba mươi dòng.', n: 30, cur: () => S.ck.length},
  {id: 'kc1', c: 'truyen', k: 2, t: 'Một kết cục', d: 'Đi tới một kết cục của cốt truyện.', n: 1, cur: () => END_ORDER.filter(x => S.meta.ends[x]).length},
  {id: 'kc3', c: 'truyen', k: 3, t: 'Ba ngả đường', d: 'Thấy ba kết cục khác nhau.', n: 3, cur: () => END_ORDER.filter(x => S.meta.ends[x]).length},
  {id: 'kc6', c: 'truyen', k: 3, t: 'Tận cùng mọi ngả', d: 'Thấy đủ sáu kết cục.', n: 6, cur: () => END_ORDER.filter(x => S.meta.ends[x]).length, h: 'Người đi hết mọi ngả'},
  {id: 'lh2', c: 'truyen', k: 2, t: 'Đời thứ hai', d: 'Luân hồi một lần.', n: 1, cur: () => metaLives(), h: 'Người trở lại'},
  {id: 'lh4', c: 'truyen', k: 3, t: 'Bốn đời tu', d: 'Luân hồi ba lần.', n: 3, cur: () => metaLives()},
  {id: 'ld1', c: 'ld', k: 1, t: 'Lên đài', d: 'Đấu một trận trên Lôi Đài.', n: 1, cur: () => S.meta.ld.w + S.meta.ld.l},
  {id: 'ldn', c: 'ld', k: 2, t: 'Thắng người thật', d: 'Thắng bóng của một người chơi khác.', n: 1, cur: () => S.meta.ld.list.filter(g => g.src === 'code' && g.i !== S.meta.ld.pid && g.w > 0).length, h: 'Đài chủ'},
  {id: 'ldp', c: 'ld', k: 3, t: 'Thắng chính mình', d: 'Thắng bóng tiền kiếp của ngươi.', n: 1, cur: () => S.meta.ld.list.filter(g => g.src === 'past' && g.w > 0).length},
  {id: 'ld10', c: 'ld', k: 2, t: 'Mười trận thắng', d: 'Thắng mười trận trên Lôi Đài.', n: 10, cur: () => S.meta.ld.w},
  {id: 'ky', c: 'la', k: 2, x: 1, t: 'Duyên dày', d: 'Gặp một trăm kỳ ngộ trong một đời.', n: 100, cur: () => S.stat.events},
  {id: 'tho', c: 'la', k: 2, x: 1, t: 'Nghìn năm tuổi', d: 'Sống qua tuổi một nghìn.', n: 1000, cur: () => S.age}];
let achT = 0, achOld = 0;
const achTitle = () => { const a = ACH.find(x => x.id === S.meta.title); return a && a.h && S.meta.ach[a.id] ? a.h : ''; };
function achStep(dt, off) {
  achT += dt; if (achT < 1) return; achT = 0; if (!S.created) return;
  for (const a of ACH) { if (S.meta.ach[a.id] || !(a.cur() >= a.n)) continue; const g = [3, 6, 10][a.k - 1]; S.meta.ach[a.id] = metaLives() + 1; ins(g); log(`Thành tựu: ${a.t}. Minh ngộ +${g}%.`, 'loot'); if (a.k === 3) ck('ach', a.t); if (!off && hook.ach) hook.ach({id: a.id, t: a.t, d: a.d, k: a.k, ins: g, title: a.h || ''}); }
}
function achBackfill() { let n = 0; for (const a of ACH) if (!S.meta.ach[a.id] && a.cur() >= a.n) { S.meta.ach[a.id] = metaLives() + 1; n++; } return n; }   // bản lưu cũ: ghi nhận những mốc đã đạt, không thưởng lại
function achInfo() {
  const m = S.meta.ach, list = ACH.map(a => ({id: a.id, c: a.c, t: a.t, d: a.d, k: a.k, ins: [3, 6, 10][a.k - 1], done: !!m[a.id], life: m[a.id] || 0, cur: Math.min(a.n, Math.max(0, Math.floor(a.cur()))), need: a.n, title: a.h || '', hid: !!a.x && !m[a.id]}));
  return {list, cats: ACH_C, n: list.filter(x => x.done).length, total: list.length, titles: list.filter(x => x.done && x.title).map(x => ({id: x.id, title: x.title})), title: achTitle(), tid: achTitle() ? S.meta.title : '', old: achOld};
}
function achSetTitle(id) { const a = ACH.find(x => x.id === id); if (id && !(a && a.h && S.meta.ach[a.id])) return {err: 'Chưa có danh hiệu này.'}; S.meta.title = id || ''; return {ok: true, title: achTitle()}; }
const achSeen = () => { achOld = 0; };

/* ----- Kỳ ngộ ----- */
const tuMin = m => { const g = rate() * 60 * m; addTu(g); return fmt(g); };
const hurt = f => { S.hpf = Math.max(0.05, S.hpf - f); };
const luck = () => 0.03 * (S.attr.van - 5);
const fairZone = () => { let z = 0; for (let i = 0; i <= S.zoneMax; i++) if (ZONES[i].st <= S.stage + 1) z = i; return z; };
const EVENTS = [
/* Ba chuỗi kỳ ngộ nhiều bước (bản 0.6): lão chép sách (a), kẻ cuối bảng (b), hạc trắng (c). Mỗi chuỗi nhớ mình đang ở bước nào trong S.st.c; bước kế chỉ hiện khi đã đủ cảnh giới và đã cách bước trước ít nhất 5 phút. Không bước nào hết hạn. */
{id: 'la0', w: 12, cond: () => chOk('a', 0, 3), title: 'Lão chép sách', text: 'Dưới chân núi có một hiệu sách nhỏ, cả hiệu chỉ có một lão già ngồi chép kinh thuê. Thấy ngươi đi qua, lão gọi giật lại: «Này, tu sĩ. Quyển sách dắt ở lưng ngươi, cho lão xem một chút được không?»', opts: () => [
  {label: 'Đưa lão xem', run: () => { chNext('a', 1); return `Lão lật tới trang cuối, ${S.st.seen[2] ? 'miết ngón tay lên chỗ từng có lớp sáp' : 'sờ lớp sáp'}, gật gù như gặp người quen. «Giữ cho kỹ. Bao giờ rảnh thì ghé lão uống trà.»`; }},
  {label: 'Rảo bước đi', run: () => { S.st.c.ta = S.stat.play + 600; return 'Ngươi rảo bước. Sau lưng, lão chép sách lẩm bẩm: «Đứa nào cũng vội.»'; }}]},
{id: 'la1', w: 18, cond: () => chOk('a', 1, 6), title: 'Mực của lão chép sách', text: 'Lão chép sách nhờ ngươi một việc: tìm cho lão ít linh thảo già để nấu mực. «Mực thường chép kinh thì được, chép thứ này thì không ăn giấy.» Lão không nói «thứ này» là thứ gì.', opts: () => [
  {label: 'Đưa lão 15 linh thảo', hint: S.mats.herb < 15 ? 'Ngươi chưa có đủ' : 'Lão sẽ nhớ ơn', off: S.mats.herb < 15, run: () => { S.mats.herb -= 15; chNext('a', 2); ins(3); return 'Lão nấu mực ngay trong đêm, mùi thơm như gỗ cháy. Xong, lão chép tặng ngươi một lá bùa tĩnh tâm, nét chữ già mà chắc. Minh ngộ +3%.'; }},
  {label: 'Lên núi hái giúp lão', hint: 'Mất chừng hai phút tu luyện', run: () => { const lost = Math.min(S.tu, rate() * 120); S.tu -= lost; chNext('a', 2); ins(3); return `Ngươi mất ba ngày lùng khắp sườn núi mới gom đủ thứ linh thảo đủ tuổi. Lão nấu mực ngay trong đêm, mùi thơm như gỗ cháy, rồi chép tặng ngươi một lá bùa tĩnh tâm. Minh ngộ +3%.${lost >= 1 ? ` Tu vi −${fmt(lost)}.` : ''}`; }},
  {label: 'Hẹn lão dịp khác', run: () => { S.st.c.ta = S.stat.play + 420; return '«Không sao,» lão nói, mắt không rời trang giấy. «Lão chờ được.»'; }}]},
{id: 'la2', w: 18, cond: () => chOk('a', 2, 9) && S.st.seen[2] != null, title: 'Cái giá sách',
  text: 'Lão chép sách dẫn ngươi ra gian sau, phất tay một cái, bụi trên giá tự bay sạch. Thủ pháp ấy không phải của phàm nhân. Trên giá xếp thẳng hàng mấy chục quyển Dẫn Khí Quyết, quyển nào trang cuối cũng dày gấp đôi. «Cứ vài năm lại có một đứa trẻ mang một quyển y hệt tới hỏi lão. Lão chép lại hết. Quyển đầu tiên trên giá là của lão.» Lão đọc thuộc lòng, không cần giở: «Lên tới nơi, ngươi sẽ quên. Hãy để lại cho mình một thứ gì để nhớ.»',
  opts: () => { const got = () => { chNext('a', 3); ck('ch', 'được lão chép sách dưới chân núi cho xem cả một giá Dẫn Khí Quyết giống hệt quyển của mình'); if (clue(1)) return ''; S.meta.clues[1] = 1; return ' Manh mối mới: ' + CLUE_NAME[1] + '.'; }; return [
  {label: '«Vậy sao lão còn ngồi đây?»', run: () => { const c = got(); ins(3); return '«Đọc xong hai dòng ấy, lão kết đan rồi thôi, không tu thêm ngày nào. Lão sợ quên.» Lão cười, vuốt gáy quyển sách của mình. «Nên lão ngồi chép. Chép thì nhớ.» Minh ngộ +3%.' + c; }},
  {label: 'Hỏi những đứa trẻ ấy giờ ở đâu', run: () => { const c = got(), g = tuMin(3); return `«Đứa thì chết, đứa thì bỏ, đứa thì lên cao tới mức không xuống đây nữa.» Lão nhìn ngươi. «Ngươi là đứa thứ hai còn quay lại.» Lão không nói đứa thứ nhất là ai, mà quay sang sửa cho ngươi một chỗ ngắt câu sai trong khẩu quyết. Tu vi +${g}.` + c; }}]; }},
{id: 'la3', w: 18, cond: () => chOk('a', 3, 13), title: 'Giá sách không người coi', text: 'Một đứa bé chạy lên núi báo tin: lão chép sách sắp đi. Kim đan của lão nứt đã lâu, thọ nguyên chỉ còn tính bằng ngày. Lão nằm trên chõng tre, tay vẫn dính mực. «Cái giá sách. Lão không có con cháu. Ngươi tính sao thì tính.»', opts: () => [
  {label: 'Giữ hiệu sách lại, thuê người trông', hint: 'Để đứa trẻ sau này còn chỗ hỏi', need: Math.round(5 * econ(S.stage)), run: () => { chNext('a', 9); S.st.f.sach = 'giu'; ins(4); ck('ch', 'lão chép sách dưới chân núi qua đời; giữ hiệu sách lại cho những đứa trẻ tới sau'); return 'Ngươi thuê một người trông hiệu, dặn: ai mang sách tới hỏi thì pha trà, đừng đuổi. Lão chép sách nhắm mắt lúc gà gáy, miệng còn cười. Minh ngộ +4%.'; }},
  {label: 'Đốt hết', hint: 'Để không đứa trẻ nào bị dụ lên nữa', run: () => { chNext('a', 9); S.st.f.sach = 'dot'; S.buffs = S.buffs.filter(b => b.name !== 'Dứt khoát'); S.buffs.push({name: 'Dứt khoát', mult: 1.1, left: 600}); ck('ch', 'lão chép sách dưới chân núi qua đời; đốt cả giá Dẫn Khí Quyết của lão'); return 'Cả giá sách cháy thành một đống lửa xanh. Riêng những trang cuối thì không cháy: chúng bay lên như một đàn chim giấy, khuất vào mây. Trong 10 phút, tu luyện +10%.'; }},
  {label: 'Mang cả giá sách về động phủ', hint: 'Mấy chục bản chép tay của cùng một bài khẩu quyết', run: () => { chNext('a', 9); S.st.f.sach = 'mang'; const g = tuMin(10); ck('ch', 'lão chép sách dưới chân núi qua đời; mang cả giá Dẫn Khí Quyết của lão về động phủ'); return `Mấy chục bản chép tay, mấy chục cách ngắt câu khác nhau của cùng một bài khẩu quyết. Đọc hết, ngươi hiểu Dẫn Khí Quyết hơn cả người viết ra nó. Tu vi +${g}.`; }}]},
{id: 'kd1', w: 18, cond: () => thOpen() && S.th.npcs.length > 0 && chOk('b', 0, 10), pre: () => { const o = S.th.order.filter(x => x !== 'me'); return thGet(o[o.length - 1]); }, title: 'Kẻ cuối bảng',
  text: n => S.th.order[S.th.order.length - 1] === 'me' ? `${n.name}, kẻ chỉ đứng trên mỗi mình ngươi ở cuối Thiên Kiêu Bảng, chặn ngươi ở cổng phường thị. Không phải để gây sự. «Hai ta đứng cuối bảng. Ta hỏi thật: làm thế nào mà ngươi chưa bỏ?»` : `${n.name}, kẻ đang xếp chót Thiên Kiêu Bảng, chặn ngươi ở cổng phường thị. Không phải để gây sự. «Nghe nói ngươi cũng bắt đầu từ chỗ đứng sau tất cả. Làm thế nào mà ngươi leo lên được?»`, opts: n => [
  {label: 'Chỉ cho vài chỗ sai trong cách vận khí', run: () => { S.st.c.bid = n.id; chNext('b', 1); thRelSet(n, n.rel + 12); n.d = clamp((n.d || 0) + 0.6, -1.2, 1.2); return `Ngươi sửa cho ${n.name} ba chỗ. Chỗ nào cũng là lỗi chính ngươi từng mắc. ${n.name} tập tới khi trời tối, cúi đầu chào rồi mới đi.`; }},
  {label: 'Tặng một viên Tụ Khí Đan', hint: S.pills.tk < 1 ? 'Ngươi không còn viên nào' : 'Mất 1 viên đan', off: S.pills.tk < 1, run: () => { S.pills.tk--; S.st.c.bid = n.id; chNext('b', 1); thRelSet(n, n.rel + 18); return `«Ta sẽ trả,» ${n.name} nói, giọng rất nghiêm. Ngươi không nghĩ nhiều. Nhưng ${n.name} thì ghi vào sổ thật.`; }},
  {label: '«Tự mà tìm.»', run: () => { S.st.c.bid = n.id; chNext('b', 8); thRelSet(n, n.rel - 6); return `${n.name} gật đầu, không giận. «Cũng phải.» Cái bóng gầy gò khuất sau dãy sạp hàng.`; }}]},
{id: 'kd2', w: 18, cond: () => chOk('b', 1, 17) && !!thGet(S.st.c.bid), pre: () => thGet(S.st.c.bid), title: 'Cấm thuật',
  text: n => `${n.name} lại tìm ngươi, lần này mắt trũng sâu. «Ta kiếm được một môn cấm thuật. Đốt thọ nguyên đổi lấy tu vi: ba trăm năm thọ, đổi một lần đột phá.» ${n.name} cười nhạt. «Đứng dưới mãi, ta chịu hết nổi rồi.»`, opts: n => [
  {label: 'Bóp nát ngọc giản, hứa mỗi tháng cùng luyện một buổi', hint: 'Tốn công của ngươi', run: () => { chNext('b', 2); S.st.f.doi = 'ngan'; thRelSet(n, n.rel + 15); n.d = clamp((n.d || 0) + 0.8, -1.2, 1.2); const lost = Math.min(S.tu, rate() * 180); S.tu -= lost; ck('ch', `ngăn ${n.name} luyện cấm thuật đốt thọ nguyên, nhận mỗi tháng cùng luyện một buổi`); return `${n.name} sững người, rồi ngồi thụp xuống. Từ đó mỗi tháng một buổi, hai người luyện tới khi một trong hai gục. Thường là ${n.name}. Nhưng mỗi tháng lại gục muộn hơn một chút.${lost >= 1 ? ` Tu vi −${fmt(lost)}.` : ''}`; }},
  {label: '«Đường của ngươi, ngươi tự chọn.»', run: () => { chNext('b', 2); S.st.f.doi = 'mac'; n.x += 2; thNews(`${n.name} bất ngờ nhảy liền hai tiểu cảnh giới. Không ai rõ vì sao.`, 1); ck('ch', `biết ${n.name} định luyện cấm thuật đốt thọ nguyên, không ngăn`); return `${n.name} nhìn ngươi, gật đầu, rồi đi. Nửa năm sau Thiên Kiêu Bảng rúng động: ${n.name} nhảy liền hai tiểu cảnh giới. Không ai biết cái giá, trừ ngươi.`; }},
  {label: 'Xin xem môn cấm thuật ấy', hint: 'Thọ nguyên đổi tu vi', run: () => { chNext('b', 2); S.st.f.doi = 'xem'; S.lifeBonus -= 30; const g = tuMin(12); thRelSet(n, n.rel - 5); ck('ch', `xem môn cấm thuật của ${n.name}, tự đốt ba mươi năm thọ nguyên đổi tu vi`); return `Ngươi đọc một lượt là thuộc. Cấm thuật thật, và hiệu nghiệm thật: ngươi thử một lần nhỏ, mất ba mươi năm thọ nguyên. ${n.name} đứng nhìn ngươi thử, rồi lặng lẽ cất ngọc giản đi. Tu vi +${g}, thọ nguyên −30 năm.`; }}]},
{id: 'kd3', w: 18, cond: () => chOk('b', 2, 25) && !!thGet(S.st.c.bid), pre: () => thGet(S.st.c.bid), title: 'Tin từ kẻ cuối bảng',
  text: n => S.st.f.doi === 'ngan' ? `${n.name} gõ cửa động phủ, lần đầu tiên đứng thẳng lưng. «Ta vừa thắng một trận. Thắng thật.» Trên bàn đá xuất hiện một bình đan niêm phong cẩn thận. «Trả ngươi. Cả vốn lẫn lời.»`
    : S.st.f.doi === 'mac' ? `Tin tới vào một buổi sáng mưa: ${n.name} tẩu hỏa giữa lúc đột phá, tu vi tán đi quá nửa, thọ nguyên chẳng còn bao nhiêu. Người mang tin đưa ngươi một phong thư. Chỉ có một dòng: «Không trách ngươi. Lần sau nếu có ai hỏi, hãy ngăn thử một lần.»`
    : `${n.name} tìm ngươi lần cuối về chuyện ấy. «Ngươi còn dùng nó không?» Ngươi không đáp. ${n.name} gật đầu, như đã biết trước. «Ta đốt ngọc giản rồi. Thấy ngươi thử xong, ta mới biết là mình sợ.»`,
  opts: n => S.st.f.doi === 'ngan' ? [
    {label: 'Nhận', run: () => { chNext('b', 9); S.pills.pc++; S.pills.tk += 3; thRelSet(n, n.rel + 10); return `Trong bình có một viên Phá Cảnh Đan và ba viên Tụ Khí Đan. ${n.name} đi rồi ngươi mới thấy dưới đáy bình khắc hai chữ: «Đa tạ».`; }},
    {label: '«Giữ lấy mà dùng.»', run: () => { chNext('b', 9); thRelSet(n, n.rel + 18); return `${n.name} đứng im một lúc, rồi cất bình đan đi, cúi đầu thật sâu. Có những món nợ người ta thích được nợ mãi.`; }}]
  : S.st.f.doi === 'mac' ? [
    {label: 'Mang đan dược tới thăm', hint: S.pills.hx < 2 ? 'Cần 2 viên Hồi Xuân Đan' : 'Tốn 2 viên Hồi Xuân Đan', off: S.pills.hx < 2, run: () => { chNext('b', 9); S.pills.hx -= 2; n.x = Math.max(0, n.x - 3); n.d = -1.2; thRelSet(n, n.rel + 12); return `${n.name} gầy rộc, nhưng mắt còn sáng. «Ta làm lại từ đầu. Lần này đi đường dài.» Hai người ngồi tới tối, không ai nhắc chuyện cũ.`; }},
    {label: 'Cất phong thư đi', run: () => { chNext('b', 9); n.x = Math.max(0, n.x - 3); n.d = -1.2; ins(-2); return 'Ngươi gấp phong thư làm tư, cất vào chỗ sâu nhất của túi trữ vật. Đêm ấy nhập định, tâm không tĩnh được. Minh ngộ −2%.'; }}]
  : [
    {label: '«Ngươi làm đúng.»', run: () => { chNext('b', 9); thRelSet(n, n.rel + 8); return `${n.name} cười, lần đầu tiên từ lâu lắm. «Còn ngươi thì sao?» Câu ấy ngươi mang về động phủ, nghĩ suốt một đêm.`; }},
    {label: 'Im lặng', run: () => { chNext('b', 9); return `${n.name} chờ một lúc, rồi đi. Ngọc giản đã thành tro, nhưng khẩu quyết thì ngươi vẫn thuộc.`; }}]},
{id: 'hac1', w: 18, cond: () => chOk('c', 0, 6), title: 'Hạc trắng gãy cánh', text: 'Trên bãi đá sau động phủ có một con hạc trắng non, cánh trái gãy gập, quanh mình vương mấy sợi lông đen của chim cắt. Nó không kêu. Nó chỉ nhìn ngươi, và giấu cái cánh gãy ra sau lưng.', opts: () => [
  {label: 'Chữa cho nó bằng một viên Hồi Xuân Đan', hint: S.pills.hx < 1 ? 'Ngươi không còn viên nào' : 'Mất 1 viên đan', off: S.pills.hx < 1, run: () => { S.pills.hx--; chNext('c', 1); S.st.f.hac = 'chua'; return 'Viên đan tan trong mỏ nó. Ba hôm sau nó đứng được, mười hôm sau nó bay, lượn trên động phủ ba vòng rồi mới đi. Trên bãi đá còn lại một sợi lông vũ trắng.'; }},
  {label: 'Nẹp cánh cho nó bằng cành trúc', run: () => { chNext('c', 1); S.st.f.hac = 'nep'; return 'Ngươi không giỏi việc này. Cái nẹp xấu, nhưng chắc. Con hạc ở lì trên bãi đá gần một tháng, ăn hết chỗ cá ngươi mang cho, rồi một sáng bay đi lúc ngươi đang nhập định.'; }},
  {label: 'Nhổ lấy mấy sợi lông vũ', hint: 'Lông hạc non luyện khí được', run: () => { chNext('c', 8); S.st.f.hac = 'nho'; S.mats.core += 2; return 'Lông hạc non mang linh khí thuần, đáng giá hai viên yêu đan. Ngươi nhổ ba sợi; nó không giãy, chỉ nhìn. Hôm sau quay lại, bãi đá trống trơn, không rõ nó tự đi hay bị con gì tha mất. Yêu đan +2.'; }}]},
{id: 'hac2', w: 18, cond: () => chOk('c', 1, 14), title: 'Hạc về', text: 'Một con hạc trắng lớn đáp xuống trước cửa động, sải cánh che kín nửa sân. Cánh trái của nó hơi lệch. Nó thả xuống chân ngươi một chùm linh quả còn đẫm sương, rồi đứng im chờ.', opts: () => [
  {label: 'Đặt cho nó một cái tên', run: () => { chNext('c', 2); const nm = pick(['Tuyết Y', 'Vân Ly', 'Bạch Lộ']); S.st.f.hacten = nm; S.mats.herb += 20; ck('ch', `con hạc trắng từng được cứu quay lại; đặt tên cho nó là ${nm}`); return `Ngươi gọi nó là ${nm}. Nó nghiêng đầu như nếm thử cái tên, rồi kêu một tiếng dài. Từ đó, thỉnh thoảng lại có một chùm linh quả đặt trước cửa động. Linh thảo +20.`; }},
  {label: 'Nhận quả rồi xua nó đi', hint: 'Thú hoang không nên quen người', run: () => { chNext('c', 9); S.st.f.hac = 'xua'; S.mats.herb += 20; return 'Nó đi, ngoái lại hai lần. Ngươi tự nhủ thế là tốt cho nó. Chùm linh quả ngọt hơn mọi thứ ngươi từng mua ở phường thị. Linh thảo +20.'; }}]},
{id: 'hac3', w: 18, cond: () => chOk('c', 2, 26) && !!S.st.f.hacten, title: 'Hạc khai linh trí', text: () => `${S.st.f.hacten} đã cao hơn đầu người, lông vũ ánh bạc, và một hôm nó mở miệng: «Ta bay được tới những chỗ ngươi không tiện tới. Muốn nhờ gì thì nói.» Giọng nó khàn, như người lâu ngày không nói.`, opts: () => { const H = S.st.f.hacten; return [
  {label: 'Nhờ nó thỉnh thoảng bay về thăm làng cũ', run: () => { chNext('c', 9); S.st.f.hac3 = 'lang'; ins(4); ck('ch', `${H} khai linh trí; nhờ nó mỗi năm bay về thăm làng cũ`); return S.st.f.lang === 'khong' ? `Nó đi ba tháng mới về. «Làng dời rồi. Ta lần theo dấu, tìm được họ ở bên kia núi. Không ai ở đó biết ngươi là ai.» Nó ngừng một lúc. «Ta vẫn sẽ ghé.» Minh ngộ +4%.` : 'Mỗi năm một lần, dân làng thấy một con hạc trắng đậu trên nóc đình, đứng tới chiều mới đi. Lũ trẻ bảo nhau đó là tiên hạc. Chúng không sai. Minh ngộ +4%.'; }},
  {label: 'Nhờ nó canh giữ sơn môn', run: () => { chNext('c', 9); S.st.f.hac3 = 'canh'; S.mats.herb += 40; if (S.tm.on) tmRep(40); ck('ch', `${H} khai linh trí; nhận canh giữ sơn môn`); return `${H} chọn cành tùng cao nhất trước cổng núi. Từ đó kẻ trộm linh điền tuyệt tích, còn đám đệ tử thì tranh nhau mang cá tới biếu. Linh thảo +40.${S.tm.on ? ' Danh vọng tông môn +40.' : ''}`; }},
  {label: 'Bảo nó cứ tự do mà bay', run: () => { chNext('c', 9); S.st.f.hac3 = 'tudo'; const g = tuMin(6); ck('ch', `${H} khai linh trí; bảo nó cứ tự do mà bay`); return `«Ta vẫn tự do đấy chứ,» ${H} nói. «Ta chỉ thích ở đây.» Nó ở lại. Nhưng từ hôm ấy nó hay bay xa hơn, có khi cả tháng mới về, kể cho ngươi nghe về những vùng biển ngươi chưa tới. Tu vi +${g}.`; }}]; }},
{id: 'th1', w: 6, cond: () => thOpen() && S.th.npcs.some(n => n.rel >= 25), pre: () => pick(S.th.npcs.filter(n => n.rel >= 25)), title: 'Đạo hữu ghé thăm', text: n => `${n.name} ghé qua động phủ, đặt lên bàn một bọc vải: «Tiện đường, mang cho đạo hữu ít đồ.»`, opts: n => [
  {label: 'Nhận và mời trà', run: () => { const st = Math.round(8 * econ(S.stage)); S.stones += st; S.pills.tk += 1; thRel(n, 2); return `Trong bọc có ${fmt(st)} linh thạch và một viên Tụ Khí Đan. Hai người ngồi tới khuya.`; }},
  {label: 'Đáp lễ gấp đôi', hint: 'Tình thân thêm sâu', need: Math.round(12 * econ(S.stage)), run: () => { thRel(n, 10); return `${n.name} cười lớn: «Đạo hữu khách khí quá.» Nhưng rõ là rất vui.`; }}]},
{id: 'th2', w: 6, cond: () => thOpen() && S.th.debts.length < 2 && S.th.npcs.some(n => n.rel > -25), pre: () => pick(S.th.npcs.filter(n => n.rel > -25)), title: 'Hỏi vay linh thạch',
  text: n => `${n.name} tìm tới, vẻ khó mở lời: «Ta đang kẹt một mẻ đan, thiếu chút linh thạch. Xong việc sẽ hoàn lại đủ, có thêm.»`, opts: n => { const c = Math.round(20 * econ(S.stage)); return [
  {label: `Cho vay ${fmt(c)} linh thạch`, hint: 'Trả hay không là ở tính người', need: c, run: () => { S.th.debts.push({id: n.id, amt: c, due: S.stat.play + rf(480, 900)}); thRel(n, 8); return `${n.name} ôm quyền: «Ơn này ta ghi.»`; }},
  {label: 'Từ chối khéo', run: () => { thRel(n, n.tr === 'ngao' ? -8 : -4); return `${n.name} gật đầu, không nói gì thêm.`; }}]; }},
{id: 'th3', w: 7, cond: () => thOpen() && S.th.npcs.some(n => n.rel <= -25 || (n.tr === 'tram' && n.rel < 0)), pre: () => pick(S.th.npcs.filter(n => n.rel <= -25 || (n.tr === 'tram' && n.rel < 0))), title: 'Bị phục kích',
  text: n => `Trên đường về, một bóng người chặn giữa lối: ${n.name}. «Món nợ cũ, hôm nay tính cho xong.»`, opts: n => { const c = Math.round(12 * econ(S.stage)); return [
  {label: 'Nghênh chiến', hint: 'Thắng thì lấy được đồ của đối phương', run: () => {
    const r = duel(thFoe(n)); if ((S.st.f.amb = (S.st.f.amb | 0) + 1) <= 2) ck('thamb', n.name, r.win ? 1 : 0);
    if (r.win) { const st = Math.round(15 * econ(S.stage)); S.stones += st; thRel(n, -5); n.l++; n.pw++; return `Ngươi đánh lui ${n.name}, nhặt được túi trữ vật rơi lại: ${fmt(st)} linh thạch.`; }
    const lost = Math.min(S.stones, c); S.stones -= lost; n.w++; n.pl++; S.hpf = Math.max(S.hpf, 0.1); S.resting = true; return `Ngươi thua. ${n.name} lấy đi ${fmt(lost)} linh thạch rồi bỏ đi, không buồn ngoảnh lại.`; }},
  {label: `Ném ${fmt(c)} linh thạch rồi đi`, hint: 'Mất tiền, giữ thân', need: c, run: () => `${n.name} nhặt túi linh thạch, cười khẩy. Hôm nay thế là xong.`},
  {label: 'Bỏ chạy', hint: 'Thoát hay không tùy vận', run: () => { if (R() < 0.55 + luck() * 3) return 'Ngươi độn thổ thoát thân, chỉ mất chút thể diện.'; S.hpf = Math.max(0.1, S.hpf - 0.4); return 'Chạy không kịp. Ngươi trúng một đòn sau lưng, lảo đảo thoát đi.'; }}]; }},
{id: 'th4', w: 7, cond: () => { if (!thOpen() || !S.th.npcs.length) return false; const o = S.th.order, i = o.indexOf('me'); return i < o.length - 1 && thGet(o[i + 1]).x >= S.stage + 0.5; }, pre: () => thGet(S.th.order[S.th.order.indexOf('me') + 1]), title: 'Chiến thư',
  text: n => `${n.name}, kẻ đứng ngay sau ngươi trên Thiên Kiêu Bảng, gửi chiến thư: «Hạng của đạo hữu, ta muốn thử.»`, opts: n => [
  {label: 'Nhận lời', hint: 'Thua thì đổi hạng cho nhau', run: () => {
    const r = duel(thFoe(n));
    if (r.win) { n.l++; n.pw++; S.th.wins++; thRel(n, thFeel(n, true)); return `Ngươi giữ được hạng. ${TH_SAY[n.tr][0]}`; }
    const o = S.th.order, i = o.indexOf('me'); o[i] = n.id; o[i + 1] = 'me'; n.w++; n.pl++; S.th.losses++; S.hpf = Math.max(S.hpf, 0.15); thRel(n, thFeel(n, false)); thNews(`${n.name} thắng ngươi, chiếm hạng ${i + 1}.`, 1); return `Ngươi thua. ${n.name} lên hạng ${i + 1}, ngươi lùi một bậc.`; }},
  {label: 'Thoái thác', hint: 'Giữ hạng, mất mặt', run: () => { thRel(n, -6); S.insight = clamp(S.insight - 3, -20, 30); return 'Ngươi cáo bận. Lời ra tiếng vào không ít, đạo tâm cũng gợn.'; }}]},
{id: 'dt1', w: 7, cond: () => S.mh.list.some(d => !d.mis), pre: () => pick(S.mh.list.filter(d => !d.mis)), title: 'Đệ tử cầu chỉ điểm', text: d => `${d.name} quỳ ngoài động phủ đã ba canh giờ: «Sư tôn, đệ tử kẹt ở bình cảnh, xin người chỉ điểm.»`, opts: d => [
  {label: 'Giảng giải cặn kẽ', hint: 'Ngươi hao chút tu vi, đệ tử tiến bộ lớn', run: () => { S.tu = Math.max(0, S.tu - rate() * 45); const l = d.lv; dtXp(d, 1500); return `Ngươi giảng suốt một đêm. ${d.name} nghe như uống cam lồ${d.lv > l ? ', ngay hôm sau đã lên cấp ' + d.lv : ''}.`; }},
  {label: 'Ném cho nó một viên Tụ Khí Đan', hint: 'Mất 1 viên đan', off: S.pills.tk < 1, run: () => { S.pills.tk--; dtXp(d, 700); return `${d.name} hai tay nâng viên đan, mắt đỏ hoe: «Tạ ơn sư tôn.»`; }},
  {label: 'Bảo nó tự ngộ', hint: 'Được hay không là ở nó', run: () => { if (R() < 0.4 + 0.08 * d.g) { dtXp(d, 1200); return `${d.name} ngồi dưới gốc tùng bảy ngày rồi bật cười thành tiếng: nó tự phá được bình cảnh.`; } return `${d.name} lủi thủi lui ra. Bình cảnh vẫn còn nguyên đó.`; }}]},
{id: 'dt2', w: 6, cond: () => S.mh.list.some(d => d.tr !== 'trung' && !d.mis), pre: () => { const a = S.mh.list.filter(d => d.tr === 'kieu' && !d.mis); return pick(a.length ? a : S.mh.list.filter(d => d.tr !== 'trung' && !d.mis)); }, title: 'Đệ tử gây chuyện',
  text: d => `Quản sự phường thị tìm tới tận cửa: ${d.name} vừa đánh trọng thương con cháu một thế gia, bên ấy đòi một lời công đạo.`, opts: d => { const c = Math.round(15 * econ(S.stage)); return [
  {label: `Bồi thường ${fmt(c)} linh thạch`, hint: 'Êm chuyện', need: c, run: () => `Linh thạch đổi lấy yên ổn. ${d.name} cúi đầu không dám nhìn ngươi.`},
  {label: 'Phạt nó bế quan sám hối', hint: 'Nó nghỉ việc 10 phút, bù lại có tiến bộ', run: () => { d.hurt = 600; dtXp(d, 900); return `${d.name} bị nhốt vào thạch thất. Bên thế gia thấy ngươi nghiêm, cũng thôi không truy nữa.`; }},
  {label: 'Bao che: người của ta, ta dạy', hint: 'Đạo tâm vẩn đục, đệ tử một lòng một dạ', run: () => { S.insight = clamp(S.insight - 6, -20, 30); d.loyal = Math.min(3, (d.loyal | 0) + 1); return `Ngươi phất tay đuổi khách. Từ hôm ấy ${d.name} làm việc gì cũng dốc sức hơn, còn ngươi thì lòng không thật yên.`; }}]; }},
{id: 'dt3', w: 6, cond: () => S.mh.list.some(d => d.job === 'hunt' && !(d.hurt > 0) && !d.mis), pre: () => pick(S.mh.list.filter(d => d.job === 'hunt' && !(d.hurt > 0) && !d.mis)), title: 'Lễ vật của đệ tử',
  text: d => `${d.name} lịch luyện trở về, hai tay dâng một túi trữ vật: «Đệ tử nhặt được ít đồ, xin hiếu kính sư tôn.»`, opts: d => [
  {label: 'Nhận lấy', run: () => { const st = Math.round(10 * econ(S.stage)), n = ri(1, 3); S.stones += st; S.mats.core += n; return `Trong túi có ${fmt(st)} linh thạch và ${n} yêu đan. ${d.name} cười ngây ngô.`; }},
  {label: 'Bảo nó giữ mà dùng', hint: 'Đệ tử tiến bộ', run: () => { dtXp(d, 1000); return `«Của ngươi kiếm được thì ngươi dùng.» ${d.name} đem số đồ ấy đổi lấy đan dược, tu vi tăng thấy rõ.`; }}]},
{id: 'lao', w: 10, title: 'Lão giả câu cá', text: 'Bên dòng suối vắng, một lão giả áo vải thả câu không mồi. Thấy ngươi, lão nheo mắt cười: «Tiểu hữu, có duyên thì ngồi xuống uống chén trà.»', opts: () => { const c = Math.round(10 * econ(S.stage)); return [
  {label: 'Kính cẩn thỉnh giáo', hint: 'Chắc chắn có thu hoạch', run: () => { const g = tuMin(2); if (S.tech.lvl < 9 && R() < 0.15 + luck()) { S.tech.lvl++; return `Lão điểm hóa một câu, chỗ bế tắc trong ${S.tech.name} bỗng thông suốt: công pháp lên tầng ${S.tech.lvl}, tu vi +${g}.`; } return `Lão giảng đạo lý thổ nạp suốt nửa ngày. Tu vi +${g}.`; }},
  {label: `Biếu lão ${fmt(c)} linh thạch`, hint: 'Được thì lớn, mất thì trắng tay', need: c, run: () => { if (R() < 0.55 + luck()) { S.insight = clamp(S.insight + 12, -20, 30); return 'Lão gật gù, chấm nước trà vẽ lên bàn một đạo phù văn. Ngươi nhìn mà như thấy cả con đường phía trước: lần đột phá kế tiếp thuận lợi hơn 12%.'; } return 'Lão cười ha hả, thu linh thạch vào tay áo rồi biến mất cùng cả cần câu. Ngươi đứng ngẩn người bên suối.'; }},
  {label: 'Chắp tay cáo từ', run: () => 'Ngươi chắp tay rời đi. Sau lưng, tiếng lão ngâm nga xa dần.'}]; }},
{id: 'thao', w: 10, title: 'Linh thảo trên vách đá', text: 'Trên vách đá cheo leo, một gốc linh thảo tỏa hương dìu dịu. Dưới gốc có dấu vảy rắn còn mới.', opts: () => [
  {label: 'Leo lên hái ngay', hint: 'Nhiều linh thảo, có thể bị rắn cắn', run: () => { if (R() < 0.65 + luck()) { const n = ri(4, 6); S.mats.herb += n; return `Ngươi hái trọn gốc linh thảo trước khi con rắn kịp quay về. Linh thảo +${n}.`; } hurt(0.3); S.mats.herb += 2; return 'Tay vừa chạm thân cây, một bóng xanh phóng ra cắn trúng cổ tay. Ngươi giật được nắm lá rồi lăn xuống dốc. Linh thảo +2, mất 30% sinh mệnh.'; }},
  {label: 'Dụ rắn ra xa rồi mới hái', hint: 'An toàn, hái được ít hơn', run: () => { const n = ri(2, 3); S.mats.herb += n; return `Ngươi ném đá dụ rắn rời tổ, tranh thủ hái mấy nhánh non. Linh thảo +${n}.`; }}]},
{id: 'thuong', w: 9, title: 'Tu sĩ trọng thương', text: 'Một tu sĩ áo xanh nằm gục bên đường, hơi thở yếu ớt, tay vẫn nắm chặt túi trữ vật.', opts: () => [
  {label: 'Cho một viên Hồi Xuân Đan', hint: S.pills.hx > 0 ? 'Tốn 1 Hồi Xuân Đan' : 'Ngươi không còn viên nào', off: S.pills.hx < 1, run: () => { S.pills.hx--; if (R() < 0.3 + luck()) return 'Người kia tỉnh lại, nhất quyết tặng ngươi một món pháp bảo tạ ơn. ' + giveGear(genGear(tierNow(), 1, 0.05)); const st = Math.round(20 * econ(S.stage)); S.stones += st; return `Người kia tỉnh lại, chắp tay tạ ơn cứu mạng và để lại ${fmt(st)} linh thạch.`; }},
  {label: 'Lấy túi trữ vật rồi đi', hint: 'Có linh thạch, nhưng đạo tâm vẩn đục', run: () => { const st = Math.round(12 * econ(S.stage)); S.stones += st; S.insight = clamp(S.insight - 10, -20, 30); return `Ngươi gỡ túi trữ vật khỏi tay người kia: ${fmt(st)} linh thạch. Suốt đêm ấy ngươi không sao nhập định được. Lần đột phá kế tiếp khó hơn 10%.`; }},
  {label: 'Lặng lẽ rời đi', run: () => 'Chuyện của người khác, ngươi không muốn dính vào. Ngươi đi vòng qua.'}]},
{id: 'dong', w: 8, title: 'Động phủ của tiền nhân', text: 'Sau thác nước lộ ra một cửa đá khắc đầy cấm chế đã mờ. Bên trong tối om, linh khí lại nồng đậm lạ thường.', opts: () => [
  {label: 'Xông thẳng vào', hint: 'Có thể được pháp bảo, có thể dính cấm chế', run: () => { if (R() < 0.55 + luck()) { const st = Math.round(15 * econ(S.stage)); S.stones += st; return `Cấm chế đã cạn linh lực từ lâu. Trên bệ đá còn ${fmt(st)} linh thạch và một món đồ phủ bụi. ` + giveGear(genGear(tierNow(), 2, 0.05)); } hurt(0.45); return 'Một lớp cấm chế còn sót bừng sáng, hất ngươi văng khỏi cửa động. Mất 45% sinh mệnh.'; }},
  {label: 'Phá giải cấm chế từng lớp', hint: 'Dựa vào ngộ tính, không nguy hiểm', run: () => { if (R() < 0.4 + 0.06 * S.attr.ngo) { S.mats.herb += 2; return `Ngươi lần theo từng nét khắc, hiểu ra cách tiền nhân bày trận. Tu vi +${tuMin(3)}, tiện tay hái 2 linh thảo mọc trong động.`; } return 'Ngươi mày mò nửa ngày vẫn không tìm ra mắt trận, đành quay về tay trắng.'; }},
  {label: 'Bỏ qua', run: () => 'Của tiền nhân chưa chắc đã dành cho ngươi. Ngươi ghi nhớ vị trí rồi rời đi.'}]},
{id: 'buon', w: 8, title: 'Thương nhân vân du', text: 'Một thương nhân béo tốt trải sạp bên đường, chỉ vào chiếc hộp gỗ niêm phong: «Hộp này bần đạo cũng chưa mở. Giá hữu nghị thôi.»', opts: () => {
  const c = Math.round(15 * econ(S.stage)), c2 = Math.round(8 * econ(S.stage));
  const open = () => { const x = R(); if (x < 0.4) { S.pills.tk += 2; return 'Trong hộp là 2 viên Tụ Khí Đan còn thơm mùi dược.'; } if (x < 0.65) return 'Trong hộp là một món pháp bảo. ' + giveGear(genGear(tierNow(), 1, 0.05)); if (x < 0.85) { S.mats.ore += 3; S.mats.core += 2; return 'Trong hộp có 3 khoáng thạch và 2 yêu đan.'; } return 'Hộp rỗng, chỉ có mảnh giấy ghi hai chữ: «Đa tạ».'; };
  return [
  {label: `Mua hộp gỗ, ${fmt(c)} linh thạch`, hint: 'Bên trong là gì thì tùy khí vận', need: c, run: open},
  {label: `Mặc cả còn ${fmt(c2)} linh thạch`, hint: 'Thương nhân có thể dỗi', need: c2, run: () => { if (R() < 0.45 + 0.05 * (S.attr.van - 5)) return 'Thương nhân nhăn nhó nhưng vẫn gật đầu. ' + open(); S.stones += c2; return 'Thương nhân hừ một tiếng, cuốn sạp bỏ đi. Ngươi giữ lại được linh thạch.'; }},
  {label: 'Không mua', run: () => 'Ngươi lắc đầu. Thương nhân nhún vai, tiếp tục rao hàng.'}]; }},
{id: 'trieu', w: 8, title: 'Linh khí triều tịch', text: 'Đất trời chợt rung nhẹ. Linh khí bốn phương dâng lên như thủy triều, trăm năm mới có một lần.', opts: () => [
  {label: 'Lập tức nhập định', hint: 'Tu luyện nhanh gấp đôi trong 90 giây', run: () => { S.buffs = S.buffs.filter(b => b.name !== 'Linh triều'); S.buffs.push({name: 'Linh triều', mult: 2, left: 90}); return 'Ngươi ngồi xuống ngay tại chỗ. Linh khí cuồn cuộn đổ vào kinh mạch: tu luyện nhanh gấp đôi trong 90 giây.'; }},
  {label: 'Hứng linh dịch ngưng tụ', hint: 'Được đan dược', run: () => { S.pills.tk++; S.pills.hx++; return 'Ngươi lấy bình ngọc hứng những giọt linh dịch ngưng trên lá. Về luyện lại được 1 Tụ Khí Đan và 1 Hồi Xuân Đan.'; }}]},
{id: 'tap', w: 9, title: 'Yêu thú tập kích', text: 'Bụi rậm xao động. Một đôi mắt đỏ ngầu khóa chặt lấy ngươi, sát khí ập tới.', opts: () => [
  {label: 'Nghênh chiến', hint: 'Yêu thú tinh anh, mạnh hơn thường lệ', run: () => { const e = enemy('elite', fairZone()), r = duel(e); if (!r.win) return `${e.name} quá hung hãn. Ngươi trọng thương, phải đốt một tấm độn phù mới thoát thân.`; const st = Math.round(6 * econ(S.stage)); S.stones += st; S.mats.core += 2; let s = `Ngươi hạ được ${e.name}: +${fmt(st)} linh thạch, +2 yêu đan.`; if (R() < 0.25 + luck()) s += ' ' + giveGear(genGear(tierNow(), 1)); return s; }},
  {label: 'Thi triển thân pháp bỏ chạy', hint: 'Thường thoát được', run: () => { if (R() < 0.7) return 'Ngươi lách qua mấy gốc cây, bỏ lại tiếng gầm sau lưng.'; hurt(0.2); return 'Chậm một nhịp, móng vuốt sượt qua lưng. Mất 20% sinh mệnh.'; }}]},
{id: 'ngo', w: 8, title: 'Ngộ đạo dưới trăng', text: 'Đêm thanh, trăng tròn vành vạnh. Ngươi ngồi trên mỏm đá, bỗng thấy vạn vật tĩnh lặng. Một tia minh ngộ lóe lên rồi sắp tắt.', opts: () => [
  {label: 'Nắm lấy tia minh ngộ', hint: 'Dựa vào ngộ tính', run: () => { if (R() < 0.35 + 0.07 * S.attr.ngo) { S.insight = clamp(S.insight + 12, -20, 30); return 'Ngươi giữ được nó. Một nút thắt trong lòng lặng lẽ mở ra: lần đột phá kế tiếp thuận lợi hơn 12%.'; } return `Tia sáng vụt mất, song tâm cảnh cũng lắng lại. Tu vi +${tuMin(1)}.`; }},
  {label: 'Thuận theo tự nhiên', hint: 'Chắc chắn được chút tu vi', run: () => `Ngươi không cưỡng cầu, chỉ lặng yên thổ nạp tới sáng. Tu vi +${tuMin(1.5)}.`}]},
{id: 'ma', w: 7, cond: () => S.stage >= 4, title: 'Tâm ma', text: 'Giữa lúc hành công, những tạp niệm cũ trỗi dậy: tham, sân, sợ hãi. Tâm ma thừa cơ thì thầm bên tai.', opts: () => [
  {label: 'Vận công trấn áp', hint: 'Dựa vào ngộ tính, thua thì hao tu vi', run: () => { if (R() < 0.45 + 0.05 * S.attr.ngo) { S.insight = clamp(S.insight + 8, -20, 30); return `Ngươi chém đứt từng sợi tạp niệm. Đạo tâm vững thêm một phần: tu vi +${tuMin(1)}, lần đột phá kế tiếp thuận lợi hơn 8%.`; } S.tu = Math.max(0, S.tu - 0.1 * stageInfo(S.stage).need); return 'Khí huyết nghịch chuyển, ngươi phun một ngụm máu. Tu vi tổn hao một phần mười.'; }},
  {label: 'Thu công, tĩnh tâm ít hôm', hint: 'An toàn', run: () => 'Ngươi dừng tu luyện, xuống suối ngồi nghe nước chảy ba ngày. Tạp niệm tự tan.'}]},
{id: 'sao', w: 8, title: 'Thiên thạch rơi', text: 'Một vệt lửa xé ngang trời đêm, rơi xuống khe núi gần đó.', opts: () => [
  {label: 'Chạy tới thu thập', hint: 'Nhiều khoáng thạch, có thể đụng kẻ khác', run: () => { if (R() < 0.8) { const n = ri(2, 4); S.mats.ore += n; return `Ngươi tới trước tiên, đào được ${n} khoáng thạch còn nóng.`; } hurt(0.2); S.mats.ore++; return 'Một tu sĩ khác cũng vừa tới. Hai bên giằng co mấy chiêu, ngươi chỉ giữ được 1 khoáng thạch và mất 20% sinh mệnh.'; }},
  {label: 'Đứng xa quan sát', hint: 'An toàn', run: () => { S.mats.ore++; return 'Chờ mọi người tản hết, ngươi mới xuống nhặt mảnh vụn còn sót. Khoáng thạch +1.'; }}]},
{id: 'tuyen', w: 7, title: 'Linh tuyền trong hang', text: 'Trong hang sâu có một mạch suối nhỏ, nước trong vắt tỏa linh khí ấm áp.', opts: () => [
  {label: 'Ngâm mình tu luyện', hint: 'Hồi đầy sinh mệnh, tan đan độc', run: () => { S.hpf = 1; S.tox = 0; S.lifeBonus += 2; return 'Nước suối thấm vào từng lỗ chân lông. Thương thế lành hẳn, đan độc tan sạch, thọ nguyên thêm 2 năm.'; }},
  {label: 'Hứng nước mang về', hint: 'Được 2 Hồi Xuân Đan', run: () => { S.pills.hx += 2; return 'Ngươi hứng đầy hai bình ngọc. Về pha thêm dược liệu, được 2 viên Hồi Xuân Đan.'; }}]},
{id: 'luan', w: 8, title: 'Đạo hữu luận đạo', text: 'Một tu sĩ trẻ chắp tay: «Tại hạ quan sát đạo hữu đã lâu. Chi bằng ngồi xuống luận đạo một phen?»', opts: () => [
  {label: 'Luận đạo ba ngày ba đêm', hint: 'Có thể thông suốt công pháp', run: () => { if (S.tech.lvl < 9 && R() < 0.5 + 0.03 * (S.attr.ngo - 5)) { S.tech.lvl++; return `Hai người càng nói càng hợp. Ngươi nhận ra một chỗ mình hiểu sai bấy lâu: ${S.tech.name} lên tầng ${S.tech.lvl}.`; } return `Mỗi người một lý, không ai thuyết phục được ai, nhưng cũng mở mang không ít. Tu vi +${tuMin(2)}.`; }},
  {label: 'Luận bàn quyền cước', hint: 'So tài một trận', run: () => { const e = enemy('mob', fairZone()); e.name = 'đạo hữu kia'; e.hp *= 1.4; e.atk *= 1.2; const r = duel(e); if (!r.win) return 'Đối phương cao tay hơn. Ngươi thua tâm phục khẩu phục, người kia còn đỡ ngươi dậy.'; const st = Math.round(5 * econ(S.stage)); S.stones += st; return `Ngươi thắng nửa chiêu. Đối phương cười lớn, tặng ${fmt(st)} linh thạch làm lễ kết giao.`; }},
  {label: 'Khéo léo từ chối', run: () => 'Ngươi viện cớ còn việc gấp. Người kia tiếc nuối chắp tay tiễn.'}]},
{id: 'gia', w: 5, cond: () => S.stage >= 6, title: 'Hội đấu giá ngầm', text: 'Một tấm thiệp đen được nhét qua khe cửa: đêm nay có hội đấu giá, vật áp chót là một pháp bảo không rõ lai lịch.', opts: () => { const c = Math.round(40 * econ(S.stage)); return [
  {label: `Ra giá ${fmt(c)} linh thạch`, hint: 'Chắc chắn được pháp bảo tốt', need: c, run: () => 'Búa gõ ba tiếng, món đồ thuộc về ngươi. ' + giveGear(genGear(tierNow(), 2, 0.12))},
  {label: 'Chỉ đến xem', hint: 'Mở mang kiến thức', run: () => `Ngươi ngồi hàng cuối, lặng lẽ ghi nhớ từng món đồ và cách người ta ra giá. Tu vi +${tuMin(0.5)}.`}]; }},
{id: 'tay', w: 1.5, cond: () => S.root.g < 5 && S.stage >= 5, title: 'Tẩy tủy linh trì', text: 'Ngươi lạc vào một sơn cốc không tên. Giữa cốc có một hồ nước trắng như sữa, mỗi giọt đều nặng tựa thủy ngân.', opts: () => [
  {label: 'Nhảy xuống hồ', hint: 'Đau đớn tột cùng, linh căn tăng một bậc', run: () => { S.hpf = Math.min(S.hpf, 0.2); upRoot(); return `Đau như róc xương lóc thịt. Khi ngươi bò được lên bờ, tạp chất trong linh căn đã bị gột đi một tầng: ${ROOTS[S.root.g].name}.`; }},
  {label: 'Chỉ dám uống một ngụm', hint: 'An toàn', run: () => `Một ngụm thôi cũng đủ khiến kinh mạch nóng rực. Tu vi +${tuMin(3)}.`}]},
{id: 'trom', w: 6, cond: () => S.cave.ld >= 1, title: 'Kẻ trộm linh điền', text: 'Trận pháp cảnh giới của động phủ rung lên. Có kẻ đang lén nhổ linh thảo trong linh điền của ngươi.', opts: () => { const c = Math.round(5 * econ(S.stage)); return [
  {label: 'Đuổi theo', hint: 'Phải đánh một trận', run: () => { const e = enemy('mob', fairZone()); e.name = 'tên trộm'; e.hp *= 1.2; const r = duel(e); if (!r.win) { S.mats.herb *= 0.5; return 'Tên trộm hóa ra không yếu. Ngươi bị thương, hắn ôm nửa số linh thảo chạy mất.'; } S.mats.herb += 3; S.stones += c; return `Ngươi tóm được hắn ở bìa rừng. Thu lại linh thảo, còn phạt thêm 3 gốc và ${fmt(c)} linh thạch.`; }},
  {label: `Gia cố trận pháp, ${fmt(c)} linh thạch`, hint: 'Đuổi được trộm, không mất gì', need: c, run: () => 'Ngươi kích hoạt tầng trận pháp thứ hai. Kẻ trộm bị hất văng ra ngoài, bỏ chạy thục mạng.'},
  {label: 'Mặc kệ', hint: 'Mất ba phần linh thảo', run: () => { S.mats.herb *= 0.7; return 'Ngươi đang lúc hành công, không tiện phân tâm. Sáng ra linh điền trụi mất một góc.'; }}]; }},
{id: 'bi', w: 6, cond: () => S.stage >= 9, title: 'Bí cảnh hé mở', text: 'Không gian trước mặt nứt ra một khe sáng. Lối vào bí cảnh chỉ tồn tại trong một nén nhang.', opts: () => [
  {label: 'Lao vào', hint: 'Mất 40% sinh mệnh, thu hoạch lớn', run: () => { hurt(0.4); const st = Math.round(20 * econ(S.stage)); S.stones += st; S.mats.core += 3; S.mats.herb += 5; let s = `Bên trong là một dược viên hoang phế có yêu thú canh giữ. Ngươi vừa đánh vừa hái: +${fmt(st)} linh thạch, +5 linh thảo, +3 yêu đan.`; if (R() < 0.35 + luck()) s += ' ' + giveGear(genGear(tierNow(), 2, 0.05)); return s; }},
  {label: 'Thăm dò ngoài rìa', hint: 'An toàn, thu hoạch ít', run: () => { S.mats.herb += 2; S.mats.core++; return 'Ngươi chỉ nhặt nhạnh quanh lối vào rồi lui ra trước khi khe nứt khép lại. Linh thảo +2, yêu đan +1.'; }}]}];
/* Ba kỳ ngộ nhỏ của người có linh thú (bản 0.9) */
EVENTS.push(
{id: 'lt_tha', w: 9, cond: () => !!S.lt.b && S.lt.b.bond >= 10 && !(S.lt.b.hurt > 0), title: 'Vật lạ tha về', text: () => { const b = S.lt.b; return `${b.name} đi đâu từ sáng, tới chiều mới về, miệng ngậm ${({ho: 'một cái túi gấm còn thơm mùi đan dược', quy: 'một phiến đá mỏng có khắc chữ', loc: 'một nhánh linh chi còn nguyên rễ'})[b.k]}. Nó đặt xuống trước mặt ngươi rồi ngồi chờ được khen.`; }, opts: () => { const b = S.lt.b; return [
  {label: 'Nhận lấy, xoa đầu nó', run: () => { ltBond(2); if (b.k === 'ho') { S.pills.tk += 2; return `Trong túi có hai viên Tụ Khí Đan. ${b.name} lim dim mắt, đuôi quét qua quét lại trên nền đá. Tụ Khí Đan +2.`; } if (b.k === 'quy') { S.mats.ore += 5; return `Phiến đá hóa ra là một mảnh khoáng mạch, chỗ nó đào còn nhiều nữa. ${b.name} rụt cổ vào mai, coi như đã xong việc. Khoáng thạch +5.`; } S.mats.herb += 10; return `Nhánh linh chi đủ luyện mấy lò đan. ${b.name} dụi đầu vào tay ngươi. Linh thảo +10.`; }},
  {label: 'Bảo nó mang trả chỗ cũ', hint: 'Của ai thì về tay người ấy', run: () => { ins(3); ltBond(1); return `${b.name} nhìn ngươi như nhìn kẻ ngốc, nhưng vẫn ngậm lên mang đi. Đêm ấy ngươi nhập định rất sâu. Minh ngộ +3%.`; }}]; }},
{id: 'lt_choi', w: 9, cond: () => !!S.lt.b && !(S.lt.b.hurt > 0), title: 'Đòi chơi', text: () => { const b = S.lt.b; return `Ngươi đang nhập định thì ${b.name} ${({ho: 'ngậm tay áo ngươi kéo ra cửa động', quy: 'bò tới húc mai vào đầu gối ngươi, từng cái một, rất kiên nhẫn', loc: 'ghé mũi thổi vào tai ngươi'})[b.k]}. Ngoài kia trời đang đẹp.`; }, opts: () => { const b = S.lt.b; return [
  {label: 'Gác việc tu, chơi với nó một buổi', hint: 'Không được tu vi', run: () => { ltBond(5); ltAddXp(20); return `Ngươi theo nó đi hết một sườn núi. Lúc về, cả hai nằm lăn ra trước cửa động mà thở. Không được chút tu vi nào, và ngươi không thấy tiếc.`; }},
  {label: 'Nhắm mắt tu tiếp', run: () => `${b.name} nằm xuống cạnh ngươi, thở dài rất to. Tu vi +${tuMin(2)}.`}]; }},
{id: 'lt_mua', w: 7, cond: () => !!S.lt.b && S.stage >= 13, title: 'Kẻ lạ hỏi mua', text: () => { const b = S.lt.b; return `Một tu sĩ áo gấm chặn ngươi giữa phường thị, mắt không rời ${b.name}. «Con ${LT_KINDS[b.k].forms[b.st]} này tư chất không tệ. Đạo hữu ra giá đi, bao nhiêu linh thạch ta cũng trả.»`; }, opts: () => { const b = S.lt.b; return [
  {label: 'Không bán', run: () => { ltBond(4); return `Ngươi gọi ${b.name} một tiếng rồi đi thẳng. Nó không hiểu tiếng người, nhưng từ hôm ấy bám ngươi hơn hẳn.`; }},
  {label: 'Hỏi lại: đạo lữ của ngươi thì bán bao nhiêu?', run: () => { ins(2); ltBond(2); return `Gã áo gấm đỏ mặt bỏ đi. Mấy tán tu bán hàng gần đó cười ồ. ${b.name} ngẩng đầu rất cao suốt đoạn đường về. Minh ngộ +2%.`; }}]; }});
/* Kỳ ngộ dựng sẵn (bản 0.10), nối truyện mở đầu vào game: người có tên khắc ngay trên tên ngươi. Cách ngươi đáp thành thiện cảm ban đầu của người ấy trên Thiên Kiêu Bảng. */
const EV13 = {id: 'ten13', w: 0, title: 'Người rửa kiếm bên suối',
  text: () => { const n = S.th.names[11];
    if (fruit('ve')) return `Dưới chân bậc đá có một khe suối. Một kẻ trạc tuổi ngươi đang ngồi rửa kiếm. Nghe tiếng chân, kẻ ấy ngẩng lên, định nói gì rồi khựng lại, nhìn ngươi rất lâu. «${S.name}, phải không? Tên ngươi khắc ngay dưới tên ta. Ta là ${n}.» Rồi nhỏ giọng hơn: «Lạ thật. Ta chưa gặp ngươi bao giờ, mà sao như vừa gặp lại người quen cũ.» Ngươi cũng thấy thế, và không hiểu vì sao mình mừng.`;   // đạo quả Nhân duyên: người này nhận ra ngươi
    return `Dưới chân bậc đá có một khe suối. Một kẻ trạc tuổi ngươi đang ngồi rửa kiếm, không ngẩng lên: «${S.name}, phải không? Tên ngươi khắc ngay dưới tên ta. Ta là ${n}.» Ngươi chưa kịp đáp, kẻ ấy nói thêm: «Ta lên núi trước ngươi ba ngày. Hôm ta tới, tên ngươi đã nằm sẵn ở đó rồi.»` + (metaLives() ? ' Ngươi nhìn bàn tay cầm kiếm kia và thấy quen, như đã từng thấy nó ở một đời nào khác.' : ''); },
  opts: () => { const n = S.th.names[11], duyen = fruit('ve'), seed = rel => { S.st.f.t13 = 1; S.th.seed = {i: 11, rel: duyen ? 60 : rel}; };
    const mark = x => ck('ch', duyen ? `gặp ${n} bên khe suối dưới bậc đá đầu tiên; chưa quen mà đã thân, hai người kết làm tri kỷ ngay hôm ấy` : x);
    const tail = duyen ? ` Lúc chia tay, ${n} dặn như dặn người đã quen mười năm: «Có việc gì cứ gọi ta.» Từ hôm ấy hai người là tri kỷ.` : '';
    return [
    {label: '«Vậy ai khắc?»', hint: 'Hỏi cho ra lẽ', run: () => { seed(8); ins(2); mark(`gặp ${n}, kẻ có tên khắc ngay trên tên mình ở bậc đá đầu tiên; hai người cùng không biết ai đã khắc`); return `${n} tra kiếm vào vỏ. «Ta cũng đang muốn biết. Mười ba cái tên, cùng một nét đục, mà hỏi quanh núi không ai thấy kẻ cầm đục.» Kẻ ấy nhìn ngươi một lúc rồi gật đầu, như vừa ghi nhớ một khuôn mặt. Minh ngộ +2%.` + tail; }},
    {label: 'Rủ đi chung một đoạn', hint: 'Đường núi dài', run: () => { seed(15); S.pills.tk++; mark(`gặp ${n}, kẻ có tên khắc ngay trên tên mình ở bậc đá đầu tiên; hai người leo chung một đoạn đường núi`); return `Hai người leo chung tới chỗ đường rẽ. ${n} ít lời, nhưng lúc chia tay dúi cho ngươi một viên Tụ Khí Đan: «Lên tới Thiên Kiêu Bảng thì tìm ta.» Ngươi chưa nghe tên tấm bảng ấy bao giờ.` + tail; }},
    {label: '«Khắc dưới chưa chắc đã lên sau.»', hint: 'Không chịu kém', run: () => { seed(-8); mark(`gặp ${n}, kẻ có tên khắc ngay trên tên mình ở bậc đá đầu tiên, và buông một câu không chịu kém`); return `${n} bật cười, lần đầu ngẩng lên nhìn ngươi. «Được. Ta chờ xem.» Ngươi leo một mạch tới tối, không nghỉ. Tu vi +${tuMin(1.5)}.` + tail; }}]; }};
const ev13 = () => !S.st.f.t13 && S.stage < 6 && !S.th.npcs.length && Array.isArray(S.th.names) && S.th.names.length >= 12;
function nextEvent() {
  const pool = EVENTS.filter(e => e.id !== S.lastEv && (!e.cond || e.cond()));
  let x = R() * pool.reduce((a, e) => a + e.w, 0), ev = pool[0];
  for (const e of pool) { x -= e.w; if (x < 0) { ev = e; break; } }
  if (ev13()) ev = EV13;   // kỳ ngộ đầu tiên của một đời: cái tên khắc ngay trên tên ngươi
  const who = ev.pre ? ev.pre() : null;
  curEv = {ev, opts: ev.opts(who)}; S.lastEv = ev.id; S.evPending = false; S.evT = (S.stage < 9 ? rf(50, 90) : rf(80, 160)) * (ltIs('loc') ? 1 - 0.25 * ltPow() : 1);
  return {title: ev.title, text: typeof ev.text === 'function' ? ev.text(who) : ev.text, opts: curEv.opts.map(o => ({label: o.label, hint: o.hint || '', off: !!o.off || (o.need != null && S.stones < o.need)}))};
}
function chooseEvent(i) {
  if (!curEv) return '';
  const o = curEv.opts[i], title = curEv.ev.title; curEv = null;
  if (!o) return '';
  if (o.need != null) { if (S.stones < o.need) return 'Ngươi sờ túi trữ vật: không đủ linh thạch.'; S.stones -= o.need; }
  const txt = o.run(); S.stat.events++; log(`${title}. ${txt}`, 'ev'); return txt;
}

/* ----- Nhập môn: chuỗi mục tiêu dạy từng tính năng. rw.e = thưởng linh thạch tính theo bội số thu nhập của cảnh giới hiện tại ----- */
const QUESTS = [
  {id: 'tap', t: 'Thổ nạp', goal: 'Chạm trúng nhịp 3 lần', tab: 'tu', n: 3, cur: () => S.stat.perfect, rw: {e: 3},
    how: 'Quanh nhân vật có một vòng sáng nở ra rồi thu vào theo hơi thở. Chạm vào tranh đúng lúc vòng sáng chạm vòng vàng bên ngoài. Trúng nhịp liên tiếp thì mỗi lần được thêm 10% tu vi, tối đa gấp đôi.'},
  {id: 'break', t: 'Đột phá', goal: 'Lên Luyện Khí tầng 2', tab: 'tu', sel: '#b-break', n: 1, cur: () => S.stage >= 1 ? 1 : 0, rw: {pills: {tk: 1}},
    how: 'Tu vi tự tăng theo thời gian, kể cả khi ngươi không chạm. Thanh tu vi đầy thì bấm Đột phá. Khi ấy ba vòng sáng lần lượt thu về: chạm đúng lúc mỗi vòng chạm vòng vàng để xung quan, mỗi lần trúng thêm 4% tỷ lệ, hoàn mỹ thêm 6%. Ba lần đột phá đầu tiên của một đời chắc chắn thành. Về sau tiểu cảnh giới gốc 90%; thất bại thì hao một phần tu vi nhưng lần sau dễ hơn 8%.'},
  {id: 'pill', t: 'Đan dược', goal: 'Uống 1 viên Tụ Khí Đan', tab: 'tu', sel: '#b-tk', n: 1, cur: () => S.stat.tk, rw: {e: 4},
    how: 'Tụ Khí Đan cho ngay lượng tu vi bằng 1 phút tu luyện. Mỗi viên thêm 12% đan độc. Đan độc càng cao thì viên sau càng kém hiệu lực, và tự tan dần theo thời gian.'},
  {id: 'tech', t: 'Công pháp', goal: 'Tham ngộ công pháp lên tầng 2', tab: 'tu', sel: '[data-act="tech"]', n: 1, cur: () => S.tech.lvl >= 2 || S.tech.tier > 0 ? 1 : 0, rw: {pills: {hx: 1}},
    how: 'Mỗi tầng công pháp cho thêm 8% tốc độ tu luyện. Công pháp phẩm cao hơn (Huyền, Địa, Thiên, Tiên) nhanh gấp đôi phẩm trước; thủ lĩnh một số vùng lịch luyện giữ chúng.'},
  {id: 'hunt', t: 'Xuống núi', goal: 'Hạ 3 yêu thú', tab: 'hunt', sel: '#b-hunt', n: 3, cur: () => S.stat.wins, rw: {e: 5},
    how: 'Ở mục Lịch luyện, bấm Săn yêu thú. Mỗi trận hao sinh mệnh; sinh mệnh tự hồi dần, hoặc hồi nhanh bằng Hồi Xuân Đan. Yêu thú rơi linh thạch, linh thảo, yêu đan, khoáng thạch, đôi khi cả pháp bảo.'},
  {id: 'auto', t: 'Tự săn', goal: 'Bật Tự săn', tab: 'hunt', sel: '#b-auto', n: 1, cur: () => S.autoHunt || S.flags.auto ? 1 : 0, rw: {pills: {hx: 2}},
    how: 'Bật Tự săn thì nhân vật tự đánh 3 giây một trận trong lúc ngươi mở game. Sinh mệnh xuống dưới 35% thì tự nghỉ, hồi trên 80% lại đánh tiếp.'},
  {id: 'event', t: 'Kỳ ngộ', goal: 'Trải qua 1 kỳ ngộ', tab: 'tu', n: 1, cur: () => S.stat.events, rw: {e: 6},
    how: 'Cứ một hai phút ngươi lại gặp kỳ ngộ và phải chọn cách ứng xử. Lựa chọn mạo hiểm cho nhiều hơn nhưng có thể mất sinh mệnh hay linh thạch. Ngộ tính và khí vận quyết định phần nào kết quả.'},
  {id: 'cave', t: 'Động phủ', goal: 'Dựng Tụ Linh Trận', tab: 'cave', sel: '[data-act="up"][data-id="tl"]', need: 3, n: 1, cur: () => S.cave.tl, rw: {e: 4},
    how: 'Động phủ là nơi ngươi bế quan. Tụ Linh Trận: mỗi cấp thêm 12% tốc độ tu luyện. Các công trình khác tự sinh linh thảo và linh thạch, kể cả lúc ngươi vắng mặt.'},
  {id: 'field', t: 'Linh điền, linh mạch', goal: 'Dựng Linh Điền và Linh Mạch', tab: 'cave', sel: '[data-act="up"][data-id="ld"]', need: 3, n: 2, cur: () => (S.cave.ld ? 1 : 0) + (S.cave.lm ? 1 : 0), rw: {mats: {herb: 3, core: 1}},
    how: 'Linh Điền mỗi cấp sinh 0,4 linh thảo một phút. Linh Mạch sinh linh thạch, lên cảnh giới càng cao càng nhiều. Cả hai vẫn chạy khi ngươi vắng mặt, tối đa 8 giờ một lần.'},
  {id: 'egg', t: 'Trứng linh thú', goal: 'Nhận một quả trứng linh thú', tab: 'cave', sel: '#lt-box', need: 4, n: 1, cur: () => (S.lt.egg || S.lt.b ? 1 : 0), rw: {e: 3},
    how: 'Từ Luyện Khí tầng 5, ở mục Động phủ có thêm Linh thú. Chọn một trong ba quả trứng: Hồ thiên về công, Quy thiên về thủ, Lộc giúp tu luyện. Chỉ nhận được một quả, và con thú nở ra sẽ theo ngươi cả đời.'},
  {id: 'boss', t: 'Thủ lĩnh', goal: 'Hạ Lang Vương Một Mắt', tab: 'hunt', sel: '#b-boss', n: 1, cur: () => S.bossDone[0] ? 1 : 0, rw: {mats: {ore: 3}},
    how: 'Hạ đủ 8 yêu thú trong vùng thì thủ lĩnh lộ diện. Thủ lĩnh mạnh hơn hẳn: xem dòng Mức độ trước khi đánh, nếu ghi quá sức thì tu thêm vài tầng hoặc kiếm pháp bảo đã. Hạ lần đầu chắc chắn rơi pháp bảo và mở vùng kế tiếp.'},
  {id: 'enh', t: 'Pháp bảo', goal: 'Cường hóa một pháp bảo', tab: 'me', sel: '[data-act="enh"]', n: 1, cur: () => S.glv.w + S.glv.a + S.glv.c > 0 ? 1 : 0, rw: {e: 5},
    how: 'Pháp bảo có ba ô: vũ khí tăng công kích, hộ giáp tăng sinh mệnh, linh bội tăng tốc độ tu luyện. Nhặt được món mạnh hơn thì tự trang bị, món yếu hơn tự bán. Cường hóa ở mục Nhân vật tốn linh thạch và khoáng thạch, mỗi cấp thêm 10%; cấp cường hóa giữ nguyên khi đổi món mới.'},
  {id: 'lt', t: 'Linh thú', goal: 'Ấp nở một linh thú', tab: 'cave', sel: '#lt-box', need: 4, n: 1, cur: () => (S.lt.b ? 1 : 0), rw: {mats: {herb: 6, core: 2}},
    how: 'Trứng ấm dần theo thời gian, và ấm nhanh hơn mỗi lần ngươi thổ nạp trúng nhịp. Đủ ấm thì truyền linh khí bằng sáu vòng nhịp: trúng càng nhiều, tư chất lúc nở càng cao.'},
  {id: 'furnace', t: 'Luyện đan', goal: 'Dựng Đan Lô, luyện thành 1 viên đan', tab: 'cave', sel: '[data-act="up"][data-id="dl"]', need: 3, n: 1, cur: () => S.stat.crafted, rw: {mats: {herb: 4, core: 2}},
    how: 'Dựng Đan Lô trong Động phủ rồi luyện đan từ linh thảo và yêu đan. Tỷ lệ thành đan 65% ở cấp 1, mỗi cấp thêm 5%. Luyện hỏng thì mất nguyên liệu. Đan Lô cấp 2 luyện được Phá Cảnh Đan, cấp 4 luyện được Diên Thọ Đan.'},
  {id: 'market', t: 'Phường thị', goal: 'Mua 1 món ở phường thị', tab: 'mk', need: 5, n: 1, cur: () => S.stat.bought, rw: {pills: {tk: 1}},
    how: 'Phường thị bán đan dược và pháp bảo, 5 phút đổi hàng một lần. Giá tăng theo cảnh giới của ngươi. Phá Cảnh Đan nên để dành cho đại cảnh giới.'},
  {id: 'th', t: 'Thiên Kiêu Bảng', goal: 'Tỷ thí một trận, thắng thua đều được', tab: 'me', sel: '[data-act="thOpen"]', need: 6, n: 1, cur: () => S.th.wins + S.th.losses, rw: {e: 3},
    how: 'Từ Luyện Khí tầng 7, tên ngươi nằm cuối Thiên Kiêu Bảng, dưới mười hai người cùng lứa. Họ cũng tu luyện, cũng đột phá, cũng thách đấu nhau, và lúc này đều đi trước ngươi. Mở bảng ở mục Nhân vật, chạm vào một người để xem cảnh giới, tính nết và ngươi so với họ ra sao. Thắng người đứng trên trong vòng ba hạng thì ngươi lấy hạng của họ. Trước trận có ba vòng nhịp: mỗi nhịp trúng cho thêm công kích trong trận ấy. Thua cũng không mất gì ngoài chút sinh mệnh.'},
  {id: 'lk9', t: 'Luyện Khí tầng 9', goal: 'Đạt Luyện Khí tầng 9', tab: 'tu', n: 1, cur: () => S.stage >= 8 ? 1 : 0, rw: {pills: {pc: 1}},
    how: 'Càng lên cao thanh tu vi càng dài. Muốn nhanh: nâng Tụ Linh Trận, tham ngộ công pháp, đeo linh bội, uống Tụ Khí Đan và thổ nạp đúng nhịp.'},
  {id: 'tc', t: 'Trúc Cơ', goal: 'Đột phá Trúc Cơ', tab: 'tu', sel: '#b-break', n: 1, cur: () => S.stage >= 9 ? 1 : 0, rw: {e: 3},
    how: 'Đại cảnh giới đầu tiên, tỷ lệ gốc 60%. Uống Phá Cảnh Đan trước khi bấm để thêm 20%. Thành công thì thọ nguyên lên 200 năm và linh khí hấp thu nhanh gấp 4.'},
  {id: 'ck', t: 'Truyện ký', goal: 'Mở Truyện ký', tab: 'tu', sel: '[data-act="ckOpen"]', need: 9, n: 1, cur: () => S.flags.ck ? 1 : 0, rw: {e: 3},
    how: 'Mọi việc lớn của đời tu được tự chép vào Truyện ký: đột phá, độ kiếp, thu đồ, kết giao, và lựa chọn của ngươi trong từng hồi truyện. Mở Truyện ký ở mục Tu luyện, ngay trên Nhật ký tu hành. Chép ra được để gửi cho người khác đọc.'},
  {id: 'ld', t: 'Lôi Đài', goal: 'Đấu một trận trên Lôi Đài', tab: 'me', sel: '[data-act="ldOpen"]', need: 9, n: 1, cur: () => S.meta.ld.w + S.meta.ld.l, rw: {e: 3},
    how: 'Lôi Đài ở mục Nhân vật là nơi đấu với bóng của người chơi thật. Game không có máy chủ: mỗi người bấm Chép lời mời rồi gửi tin nhắn cho bạn bè, người nhận mở đường link (hoặc dán tin nhắn vào ô Dán mã bóng) là bóng lên đài. Chưa có ai gửi thì bấm Thử với bóng mẫu. Đấu đồng cảnh ép bóng về cảnh giới của ngươi, nên người mới chơi vẫn đấu được với người đã tu lâu.'},
  {id: 'path', t: 'Đạo lộ', goal: 'Chọn đạo lộ', tab: 'me', sel: '[data-act="pathPick"]', need: 9, n: 1, cur: () => S.path ? 1 : 0, rw: {e: 3},
    how: 'Trúc Cơ xong, ngươi chọn con đường của riêng mình. Kiếm tu lấy chiến dưỡng đạo, Đan tu lấy đan nhập đạo, Thể tu lấy thân chứng đạo, Trận tu lấy trận dưỡng đạo. Mỗi đạo có cách tu, tâm pháp và hình tướng riêng. Về sau đổi đạo được nhưng tốn linh thạch.'},
  {id: 'skill', t: 'Tâm pháp', goal: 'Học 3 bậc tâm pháp', tab: 'me', sel: '[data-act="learn"]', need: 9, n: 3, cur: () => pathSpent(), rw: {pills: {pc: 1}},
    how: 'Mỗi tiểu cảnh giới từ Trúc Cơ cho 1 đạo điểm, lên đại cảnh giới được thêm 1. Mỗi tâm pháp có 3 bậc, mỗi bậc tốn 1 điểm. Tâm pháp tầng hai mở ở Kim Đan, tầng ba ở Nguyên Anh. Điểm không đủ học hết sớm, nên thứ tự học là lựa chọn của ngươi.'},
  {id: 'tech2', t: 'Công pháp Huyền phẩm', goal: 'Hạ Lôi Giao ở Đầm Lôi Trạch', tab: 'hunt', n: 1, cur: () => S.bossDone[2] || S.tech.tier >= 1 ? 1 : 0, rw: {mats: {ore: 4}},
    how: 'Thủ lĩnh Đầm Lôi Trạch giữ ngọc giản công pháp Huyền phẩm, nhanh gấp đôi Hoàng phẩm. Các vùng sau còn có Địa, Thiên và Tiên phẩm.'},
  {id: 'kiep', t: 'Thiên kiếp', goal: 'Vượt thiên kiếp, kết Kim Đan', tab: 'tu', sel: '#b-break', n: 1, cur: () => S.stage >= 13 ? 1 : 0, rw: {pills: {dt: 1}},
    how: 'Từ Kim Đan trở đi, mỗi đại cảnh giới phải độ thiên kiếp: 3 đạo lôi trở lên. Trước mỗi đạo có một vòng lôi quang thu về: chạm đúng lúc nó chạm vòng vàng để dựng hộ thể, chỉ còn chịu 60% sát thương, hoàn mỹ còn 30%; hụt nhịp thì chịu 125%. Chuẩn bị: hộ giáp tốt, sinh mệnh đầy, vài viên Hồi Xuân Đan (giữa hai đạo lôi uống được 1 viên). Phá Cảnh Đan làm lôi nhẹ đi 20%.'},
  {id: 'bc', t: 'Bí cảnh', goal: 'Đi một chuyến bí cảnh', tab: 'hunt', sel: '[data-act="bcOpen"]', need: 13, n: 1, cur: () => S.bc.runs, rw: {e: 4},
    how: 'Kết Kim Đan rồi, ngươi vào được bí cảnh ở mục Lịch luyện. Mỗi chuyến tốn một lệnh bài (15 phút hồi một lệnh). Mỗi tầng chọn một cửa: đánh kẻ canh giữ, mở rương, phá cấm chế bằng nhịp chạm, uống linh tuyền hay ngồi trước cổ bia. Xong mỗi tầng ngươi chọn xuống tiếp hoặc mang đồ về. Trong bí cảnh sinh mệnh không tự hồi, gục thì rơi mất nửa đồ đang mang.'},
  {id: 'bc5', t: 'Xuống sâu', goal: 'Tới tầng 5 của bí cảnh', tab: 'hunt', sel: '[data-act="bcOpen"]', need: 13, n: 5, cur: () => S.bc.best, rw: {pills: {pc: 1}},
    how: 'Càng xuống sâu, kẻ canh giữ càng mạnh và chiến lợi phẩm càng nhiều. Từ tầng 3 rương bắt đầu có cổ ngọc, từ tầng 6 thì rương nào cũng có. Cổ ngọc đổi lấy bí thuật: những lợi ích vĩnh viễn mà chỗ khác không có. Chuẩn bị: sinh mệnh đầy, vài viên Hồi Xuân Đan (mỗi chuyến uống được 2 viên), và luyện nhịp chạm để phá cấm chế cho gọn.'},
  {id: 'thf', t: 'Kết giao', goal: 'Kết giao với một đồng đạo tới bậc đạo hữu', tab: 'me', sel: '[data-act="thOpen"]', need: 9, n: 1, cur: () => S.th.npcs.some(n => n.rel >= 25) ? 1 : 0, rw: {pills: {pc: 1}},
    how: 'Mở Thiên Kiêu Bảng, chọn một người rồi tặng lễ vài lần là thành đạo hữu. Đạo hữu thì luận đạo được: mỗi buổi cho một lượng tu vi, người cảnh giới càng cao cho càng nhiều. Lễ vật chỉ đưa quan hệ tới mức quen thân; muốn thành tri kỷ phải cùng luận đạo, tỷ thí, giúp nhau lúc khó. Hai tri kỷ đầu tiên sẽ hộ đạo cho ngươi lúc độ kiếp, mỗi người bớt 4% sát thương lôi kiếp. Coi chừng tính người: kẻ cao ngạo thua thì ghi hận, kẻ âm trầm thua thì không nói gì rồi chờ dịp.'},
  {id: 'mh', t: 'Môn hạ', goal: 'Thu một đệ tử', tab: 'cave', sel: '[data-act="mhRecruit"]', need: 17, n: 1, cur: () => S.mh.list.length, rw: {e: 5},
    how: 'Thành Nguyên Anh rồi, ở mục Động phủ có thêm Môn hạ. Mở hội thu đồ tốn linh thạch, mỗi lần có ba người tới cầu đạo: xem linh căn, tính nết và sở trường rồi chọn một. Giao cho mỗi đệ tử một việc: canh linh điền, trấn linh mạch, lịch luyện, canh đan lô, hộ pháp hay bế quan. Vắng mặt chúng vẫn làm. Phân thân của chính ngươi cũng chọn được một việc.'},
  {id: 'pt', t: 'Pháp tắc', goal: 'Ngộ một pháp tắc tới tầng 1', tab: 'me', sel: '[data-act="ptOpen"]', need: 21, n: 1, cur: () => Math.max(0, ...Object.keys(S.pt.lv).map(k => S.pt.lv[k] | 0)), rw: {e: 5},
    how: 'Hóa Thần rồi, ở mục Nhân vật có thêm Pháp tắc. Mỗi buổi ngộ đạo tốn một phần đạo tâm (10 phút hồi một phần, trữ được 3) và là tám vòng nhịp trên tranh; mỗi pháp tắc có nhịp riêng. Trúng một nhịp được 1 điểm cảm ngộ, hoàn mỹ được 2. Pháp tắc hợp linh căn thì ngộ nhanh gấp rưỡi. Pháp tắc ngươi chọn làm chủ tu phát huy trọn vẹn, các pháp tắc khác chỉ còn một nửa.'},
  {id: 'tm', t: 'Tông môn', goal: 'Khai tông lập phái', tab: 'cave', sel: '[data-act="tmFound"]', need: 29, n: 1, cur: () => S.tm.on ? 1 : 0, rw: {e: 6},
    how: 'Hợp Thể rồi, ở mục Động phủ có thêm Tông môn. Khai tông tốn linh thạch và ngươi tự đặt tên. Môn nhân tự tìm tới và cống nạp linh thạch, linh thảo. Điện đường xây bằng linh thạch và khoáng thạch. Bảng nhiệm vụ có ba việc dễ, vừa, khó: phái đệ tử đi, việc thành thì được danh vọng và đồ. Danh vọng đủ thì tông môn lên hạng.'},
  {id: 'tm2', t: 'Nhiệm vụ tông môn', goal: 'Hoàn thành 3 nhiệm vụ tông môn', tab: 'cave', sel: '[data-act="tmPick"]', need: 29, n: 3, cur: () => S.tm.done, rw: {pills: {dt: 1}},
    how: 'Mỗi nhiệm vụ ghi sẵn cần đệ tử cỡ cấp bao nhiêu. Đệ tử cao hơn mức ấy thì dễ thành, thấp hơn thì dễ hỏng và bị thương. Đi làm nhiệm vụ thì đệ tử nghỉ việc đang làm. Bảng nhiệm vụ 10 phút đổi một lần. Diễn Võ Trường làm mọi nhiệm vụ dễ thành hơn.'},
  {id: 'end', t: 'Tận cùng con đường', goal: 'Phi thăng và đi tới một kết cục', tab: 'tu', n: 1, cur: () => S.st.end ? 1 : 0, rw: {e: 10},
    how: 'Cốt truyện có mười hồi, mỗi đại cảnh giới một hồi. Lựa chọn của ngươi cộng dần vào ba hướng Tình, Đạo, Chấp, và cùng với những người ngươi kết giao quyết định kết cục nào mở ra lúc phi thăng. Có sáu kết cục; mỗi kết cục để lại một đạo quả cho các đời sau. Xem tiến độ trong Truyện ký.'}];
const MAT_NAME = {herb: 'linh thảo', core: 'yêu đan', ore: 'khoáng thạch'};
function rewardText(rw) {
  const a = []; if (rw.e) a.push(fmt(Math.round(rw.e * econ(S.stage))) + ' linh thạch');
  for (const k in rw.pills || {}) a.push(rw.pills[k] + ' ' + PILLS[k].name);
  for (const k in rw.mats || {}) a.push(rw.mats[k] + ' ' + MAT_NAME[k]);
  return a.join(', ');
}
const UNLOCKS = [[1, 'Lịch luyện'], [3, 'Động phủ'], [4, 'Linh thú'], [5, 'Phường thị'], [6, 'Thiên Kiêu Bảng'], [9, 'Đạo lộ'], [13, 'Bí cảnh'], [17, 'Môn hạ'], [21, 'Pháp tắc'], [29, 'Tông môn']];
function nextUnlock() { const u = UNLOCKS.find(x => x[0] > S.stage); return u ? {at: u[0], name: u[1], where: stageName(u[0]).full, left: u[0] - S.stage} : null; }
function questInfo() {
  const q = QUESTS.find(x => !S.qd[x.id]); if (!q) return null;
  const cur = Math.min(q.n, Math.floor(+q.cur() || 0));
  return {i: QUESTS.filter(x => S.qd[x.id]).length, total: QUESTS.length, id: q.id, t: q.t, goal: q.goal, how: q.how, tab: q.tab, sel: q.sel || '', n: q.n, cur, done: cur >= q.n,
    lock: q.need != null && S.stage < q.need ? stageName(q.need).full : '', reward: rewardText(q.rw)};
}
function questClaim() {   // nhận thưởng mục tiêu hiện tại và mọi mục tiêu kế tiếp đã xong sẵn
  const got = [];
  for (;;) {
    const q = questInfo(); if (!q || !q.done) break;
    const rw = QUESTS.find(x => x.id === q.id).rw; if (rw.e) S.stones += Math.round(rw.e * econ(S.stage));
    for (const k in rw.pills || {}) S.pills[k] += rw.pills[k];
    for (const k in rw.mats || {}) S.mats[k] += rw.mats[k];
    got.push(q.reward); S.qd[q.id] = 1;
  }
  if (got.length) { const nx = questInfo(); if (nx && nx.id === 'event' && S.evT > 12) S.evT = 12; if (!nx) log('Đã xong chuỗi mục tiêu nhập môn. Từ đây đường tu là của riêng ngươi.', 'up'); }
  return got;
}

/* ----- Thời gian trôi ----- */
function step(dt, off, sum) {
  const st = stageInfo(S.stage), rm = REALMS[st.r];
  S.stat.play += dt;
  if (off) { /* quy tức bế quan: tuổi không tăng */ } else if (st.r < 9) {
    const lm = lifeMax();
    if (S.age < lm) {
      S.age = Math.min(lm, S.age + dt * rm.ypm / 60);
      if (S.age >= lm - 1e-6) log(`Tuổi đã ${Math.floor(lm)}, thọ nguyên của ${rm.name} cạn. Khí huyết suy bại: tu luyện chậm đi ba phần cho tới khi lên đại cảnh giới mới hoặc uống Diên Thọ Đan.`, 'bad');
    }
  } else S.age += dt * rm.ypm / 60;
  if (S.buffs.length) { for (const b of S.buffs) b.left -= dt; S.buffs = S.buffs.filter(b => b.left > 0); }
  if (S.tox > 0) S.tox = Math.max(0, S.tox - dt / 6 * (isP('dan') ? 1.5 : 1) * (1 + 0.05 * ptL('thuy')));
  const g = rate(off) * dt; addTu(g); sum.tu += g;
  if (S.stage >= 3) {
    const h = ldRate(S.cave.ld) / 60 * dt, s = lmRate(S.cave.lm) / 60 * dt;
    S.mats.herb += h; sum.herb += h; S.stones += s; sum.stones += s;
  }
  if (bcOpen() && S.bc.tok < bcTokMax()) {   // lệnh bài bí cảnh hồi theo thời gian, vắng mặt cũng tính
    S.bc.tokT += dt; const T = bcTokSec();
    while (S.bc.tokT >= T && S.bc.tok < bcTokMax()) { S.bc.tokT -= T; S.bc.tok++; }
    if (S.bc.tok >= bcTokMax()) S.bc.tokT = 0;
  }
  if (mhOpen()) mhStep(dt, off, sum);
  if (ptOpen()) ptStep(dt);
  if (S.tm.on) tmStep(dt, off, sum);
  if (thOpen()) thStep(dt, off, sum);
  stStep(dt);
  ldStep(dt);
  ltStep(dt, off, sum);
  achStep(dt, off);
  if (!S.kiep && !S.bc.run) {
    if (ktOn() && !off) { S.hpf -= 0.01 * dt; if (S.hpf < 0.3) S.ktRest = true; }   // khổ tu: không hồi phục, hao dần; cạn sức thì nghỉ
    else {
      S.hpf = Math.min(1, S.hpf + dt * 0.008 * (has('moc') ? 1.25 : 1) * (isP('the') ? 2 * (1 + 0.5 * sk('t3')) : 1) * (1 + 0.1 * ptL('moc')));
      if (S.ktRest && S.hpf >= 0.9) S.ktRest = false;
    }
  }
  if (!off && isP('kiem') && S.ki > 0) {   // Kiếm ý tan dần nếu không được mài; lúc vắng mặt thì giữ nguyên
    const D = sk('k3') ? [60, 90, 120][sk('k3') - 1] : 30; S.kiT += dt;
    if (S.kiT >= D) { S.kiT -= D; S.ki = Math.max(0, kiNow() - 1); }
  }
  if (S.bossCd > 0) S.bossCd -= dt;
  if (S.stage >= 5) { S.market.t -= dt; if (S.market.t <= 0) restock(); }
  if ((off || S.autoMinor) && !S.kiep && S.tu >= st.need) { const r = tryBreak(true); if (r && r.ok && !off && hook.up) hook.up(r); }
  if (off) {   // việc tự chạy lúc vắng mặt: khôi lỗi của Trận tu, lò đan của Đan tu
    if (isP('tran') && sk('r2') && S.stage >= 1) { S.pupT += dt; const gap = 60 / sk('r2'); while (S.pupT >= gap) { S.pupT -= gap; puppet(sum); } }
    if (isP('dan') && sk('d8') && S.cave.dl >= 1) { S.dlT += dt; const gap = 3600 / (2 * sk('d8')); while (S.dlT >= gap) { S.dlT -= gap; const r = craft('tk', true); if (r.ok) sum.pills = (sum.pills || 0) + r.n; } }
    return;
  }
  if (S.stage >= 1) { S.evT -= dt; if (S.evT <= 0) S.evPending = true; }
  if (S.autoHunt && !S.kiep && !S.bc.run && S.stage >= 1) {
    S.huntT -= dt;
    if (S.resting && S.hpf >= 0.8) S.resting = false;
    if (!S.resting && S.hpf < 0.35) S.resting = true;
    if (S.huntT <= 0 && !S.resting) { S.huntT = isP('kiem') && sk('k2') ? [2.6, 2.2, 1.8][sk('k2') - 1] : 3; const r = hunt('mob'); if (hook.fight) hook.fight(r); }
  }
}
function tick(dt, off) {
  const sum = {tu: 0, stones: 0, herb: 0}; let left = dt; const ch = off ? 5 : 1;
  while (left > 1e-9) { const d = Math.min(left, ch); step(d, off, sum); left -= d; }
  return sum;
}
const offlineCap = () => 3600 * ((isP('tran') ? 12 + 4 * sk('r7') : 8) + 0.5 * tmH('tran'));
function offline(sec) {
  const left = S.bc.run && sec > 600 ? bcLeave() : null;   // bỏ đi lâu giữa chừng thì coi như đã rời bí cảnh
  const cap = offlineCap(), dt = Math.min(sec, cap), a0 = S.age, s0 = S.stage, bd0 = S.lt.b ? S.lt.b.bond : 0, sum = tick(dt, true);
  if (S.lt.b) { S.lt.b.bond = Math.min(S.lt.b.bond, Math.max(bd0, Math.min(100, bd0 + 6))); if (sum.lt) sum.ltName = S.lt.b.name, sum.ltMat = MAT_NAME[LT_KINDS[S.lt.b.k].gift[0]]; }   // vắng mặt lâu mấy cũng chỉ thân thêm chừng ấy
  if (left) sum.bc = left;
  sum.sec = dt; sum.capped = sec > dt; sum.capH = cap / 3600; sum.years = S.age - a0; sum.ups = S.stage - s0;
  if (fruit('dong')) sum.tri = Math.min(3, triN());   // Tri âm: mấy tri kỷ đã canh lò thay
  return sum;
}

return {REALMS, STAGES, LAST, ZONES, PILLS, CAVE, RECIPES, TIERS, TIER_MULT, RAR, EL, ROOTS, CHAPTER, BOSS_KILLS, hook, fmt, stageInfo, stageName, power, econ,
  get S() { return S; }, load, dump, rollChar, begin, rate, stats, lifeMax, expired, tap, breakInfo, tryBreak, kiepStart, kiepStrike,
  itemBonus, gearBonus, gearPrice, enhCost, enhance, techMult, techCost, techUp, techPrice, threat, hunt, usePill, caveCost, caveUp, alchChance, craft,
  price, buy, buyGear, buyTech, nextEvent, chooseEvent, tick, offline, questInfo, questClaim, QUESTS,
  PATHS, choosePath, learn, respec, toggleKhoTu, pathInfo, sell, sellPrice, blockMul, offlineCap, kiCap, kiNow, kiZone, kiCapAt, khoTuOn: ktOn, loiVan,
  BC_THEMES, BC_PERKS, bcInfo, bcEnter, bcPick, bcTrap, bcDown, bcLeave, bcBuyPerk, bcThreat,
  mhInfo, mhRecruit, mhTake, mhPass, mhAssign, mhDismiss, mhTeach, mhHeal, mhSetPt, mhSetAlch,
  PT_LAWS, ptInfo, ptStart, ptFinish, ptSetMain, surgeBonus,
  tmInfo, tmFound, tmHallUp, tmSend,
  thInfo, thDuelCheck, thDuel, thGift, thTalk, thProbe: (hp, atk) => threatOf(hp, atk, false, true), power,
  storyInfo, storyOpen, storyChoose, storyDefer, chronicle, endingInfo, metaInfo, reincarnate, ENDS, END_ORDER,
  introInfo, nextUnlock, tapState, fruitInfo, fruitChips, FR,
  ldInfo, ldCode, ldParse, ldAdd, ldRemove, ldSetMsg, ldSample, ldDuelCheck, ldDuel, ldProbe,
  achInfo, achSetTitle, achSeen,
  LT_KINDS, ltInfo, ltPick, ltHatchStart, ltHatchFinish, ltName, ltFeed, ltResStart, ltResFinish, ltEvoStart, ltEvoFinish, ltHeal, ltReunion, ltAsked};
})();
