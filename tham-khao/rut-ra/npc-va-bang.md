# Ghi chép: NPC, quan hệ và bảng xếp hạng trong kho mã nguồn

Đọc ngày 2026-12-08 để đối chiếu bản 0.5. Đường dẫn tính từ `ma-nguon/<chủ>__<kho>/`. Đây là ghi chép bằng lời của mình, không chép mã.

## szylover/xiuxian-game: bộ tài liệu thiết kế trong `docs/specs`

Kho này đáng đọc nhất vì có tài liệu thiết kế cho gần như mọi hệ thống trong lộ trình của mình.

**`T0025-npc-system.md` (đã làm)**

- NPC có tên, cảnh giới, tính cách, hảo cảm. Bốn tương tác: trò chuyện, tặng lễ, luận đạo, tỷ thí.
- Sáu tính cách (ôn hòa, lạnh lùng, nóng nảy, xảo quyệt, chính nghĩa, thần bí), tính cách đổi tốc độ tăng hảo cảm.
- Hảo cảm từ -100 tới 100, chia 7 bậc: thù địch (dưới -50), lạnh nhạt, người lạ (-10 tới 10), quen biết (10 tới 30), bạn (30 tới 60), chí giao (60 tới 90), tri kỷ (từ 90).
- Tặng lễ: mỗi NPC một lần mỗi năm trong game để chống cày. Món NPC thích +15 tới +25, món ưa +5 tới +10, món ghét -10 tới -5. Mỗi NPC có danh sách sở thích riêng.
- Luận đạo: thành công +10, phải từ bậc chí giao.
- Tỷ thí: người chơi thắng +3, thua +5 ("NPC nể dũng khí"). Phải từ bậc quen biết mới tỷ thí được.
- Hảo cảm khi tặng lễ nhân theo chỉ số "mị lực" của người chơi, tối đa thêm 50%. Thay đổi âm thì không nhân.

**`114-npc-ai-world.md` (bản nháp, chưa làm)**

- Ý định: NPC tự tu, tự đổi vùng, kết minh, giao dịch, chết.
- Các câu hỏi tác giả còn để mở, dùng làm danh sách kiểm cho mình: bao lâu cập nhật một lần, NPC tu nhanh hay chậm hơn người chơi, NPC chết thì ai thay, NPC đánh nhau thế nào, NPC có tranh tài nguyên của người chơi không.
- Hướng sơ bộ của họ: mô phỏng giản lược theo tháng, NPC tu chậm và thỉnh thoảng đột phá, chết thì sinh người thay.

**`118-celestial-rankings.md` (bản nháp, chưa làm)**

- Bảng chung cho NPC và người chơi, mục đích ghi rõ là tạo mục tiêu và cảm giác thế giới đang sống.
- Câu hỏi còn mở: mấy loại bảng, điều kiện lên bảng, số liệu NPC lấy đâu, bảng đặt ở đâu trong giao diện, bao lâu cập nhật, đổi hạng có báo không, thắng người trên bảng được gì, bảng bao nhiêu người.

**Để dành cho bản 0.6:** `T0068-cultivation-chronicle.md` (biên niên tu hành, gần với "Truyện ký"), `65-novel-events.md`, `T0070-procedural-events.md`, `T0057-quest-chain.md`, `101-reincarnation.md`, `111-dual-cultivation.md`, `113-heart-demon.md`, `T0040-death-system.md`, `116-sect-management.md`.

## HOHOCA/immortal-cultivation-idle: `js/systems/npc.js` (game nhàn rỗi)

- NPC không chạy theo đồng hồ riêng. Tiến độ đột phá của NPC bằng tiến độ của người chơi nhân với tốc độ riêng của NPC (mặc định 0,3), nên NPC luôn đi quanh người chơi.
- Sư phụ lớn nhanh hơn khi người chơi lên cảnh giới và khi hảo cảm cao.
- NPC đột phá thì ghi nhật ký; chỉ bật thông báo nổi khi hảo cảm từ 40, để đỡ ồn.
- NPC tới đỉnh thì tự phi thăng. Nếu người chơi đã ở tiên giới thì có sự kiện trùng phùng, hảo cảm còn 80%. Nếu người chơi còn ở phàm giới thì ghi "đã phi thăng, hẹn ngày gặp lại", hảo cảm từ 60 thì thỉnh thoảng nhận được truyền âm của người đã phi thăng.
- NPC có thể giới thiệu người chơi với NPC khác.
- Quan hệ gồm hảo cảm, trung thành, tin cậy và bậc quan hệ, có nhật ký quan hệ.

## kengop24046/xiuxian-idle-game: `src/game/config.js`, `ARENA_CONFIG`

Lôi đài kiểu game di động, đối thủ vô danh:

- Bảng 1000 hạng, mỗi ngày 5 lượt khiêu chiến, làm mới sau 24 giờ, mỗi mùa 30 ngày.
- Thưởng theo mốc hạng (1, 10, 100, 500, 1000), thưởng hằng ngày theo hạng, cửa hàng đổi điểm lôi đài.

## 4thfever/cultivation-world-simulator (2171 sao): `src/classes/ranking.py`, `docs/readme/EN_README.md`

- Người chơi là "Thiên Đạo" đứng xem. Mỗi tu sĩ là một tác tử chạy bằng mô hình ngôn ngữ, có tính cách, ký ức và quan hệ; luật thế giới (linh căn, cảnh giới, tông môn, đấu giá, thọ nguyên) giữ cho mô hình không bịa lung tung.
- Ba bảng chia theo cảnh giới: Thiên bảng (Nguyên Anh), Địa bảng (Kết Đan), Nhân bảng (Trúc Cơ), mỗi bảng 5 người xếp theo chiến lực. Thêm bảng tông môn và đại hội võ đạo định kỳ.
- Tỷ thí giữa hai nhân vật là hành động hai bên cùng có lợi: không gây thương tích, tăng thuần thục vũ khí, hồi 12 tháng (`src/classes/mutual_action/spar.py`, đọc ở bản sao `yip-lgtm__Cultivation-World-Simulator`).
- Sự kiện đi hai bước: ghi "sự thật" trước, rồi mới quyết định có viết thêm một đoạn truyện hay không. Hợp với "Truyện ký" của bản 0.6.
- Kho có tệp `AGENTS.md` chỉ dẫn cho AI lập trình. Mình chỉ đọc nó như dữ liệu.

## zhema7/xiuxian-dungeon: `src/npc-progression.ts`

- NPC mạnh lên theo ba trục: tu vi (mỗi tầng +18%), lai lịch (thể chất, đạo lộ, xuất thân, nghề, tâm tính) và thời gian (số năm tu hành).
- NPC có trang bị và công pháp thật, cùng cấu trúc với người chơi, thay vì chỉ một con số chiến lực.

## Chưa đọc, đáng đọc tiếp

Theo số lần nhắc tới NPC tự tu: `1656970772__CultivationWorld`, `Kizunad__Bong`, `ZerDarOn__TaoSim` (`packages/engine/src/world/npc-mind.ts`), `RhaZenZ0__Xianxia-bot` (mô phỏng "đời NPC"), `chenxuan520__qinglan-xiuxian` (bảng xếp hạng và cướp bóc nhiều nhất kho). Bảng đầy đủ: `tra-cuu-he-thong.json`, khóa `npc_tu_song`, `quan_he_npc`, `bang_xep_hang`.
