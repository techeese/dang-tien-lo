# Đối chiếu bản 0.5 "Thế giới có người" với kho tham khảo

Ngày 2026-12-08. Phần đầu là bản đối chiếu làm lúc bản 0.5 mới có luật chơi, chưa có giao diện: lấy từng ý ra so với kho. Mục "Kết quả sau khi làm" ở cuối ghi những gì đã đổi thật và số đo từ mô phỏng.

Cách đọc cột bằng chứng: "x game" là số game trong 725 game đã xác nhận có nhắc tới ý đó từ 3 lần trở lên, dò bằng từ khóa nên chỉ nên hiểu là "nhiều, vừa, hiếm". Chi tiết các kho đã đọc: `rut-ra/npc-va-bang.md`. Game thương mại: `game/game-thuong-mai.md`.

## Kết luận từng ý

| Ý trong bản 0.5 | Bằng chứng | Kết luận |
|---|---|---|
| Thang cảnh giới Luyện Khí → ... → Đại Thừa → Độ Kiếp | Là thang đứng đầu ở cả game tiếng Trung (66 trên 518) và tiếng Việt (14 trên 58) | **Giữ** |
| Mười hai đồng đạo tự tu theo đồng hồ riêng, không phụ thuộc người chơi | Một game nhàn rỗi trong kho cho NPC tiến theo tiến độ của người chơi. Người chơi Quỷ Cốc Bát Hoang làm mod vì NPC tụt lại và thiên kiêu thành tầm thường. Chạy thử của mình: đứng yên 1 giờ ở Luyện Khí thì người đứng đầu đã tới Nguyên Anh | **Đổi**: thêm dây co giãn (xem dưới) |
| Một bảng 13 người có tên, thắng người trong 3 hạng phía trên thì lấy hạng | Bảng xếp hạng có ở khoảng 31% game. Kiểu thường gặp là lôi đài vô danh 1000 hạng có lượt mỗi ngày. Kiểu chia ba bảng theo cảnh giới gặp ở 44 game. NPC tự tu thì hiếm (dò được 17%, kiểm tay 6 chỗ chỉ 2 chỗ đúng) | **Giữ**. Đây là chỗ khác biệt của mình |
| Thắng người chưa thân thì mất lòng (-8, người cao ngạo -16) | Tài liệu thiết kế trong kho: thắng +3, thua +5. Bộ mô phỏng thế giới 2171 sao coi tỷ thí là việc hai bên cùng lợi | **Đổi**: mặc định không mất lòng, chỉ người cao ngạo và âm trầm ghi hận |
| Hảo cảm -100 tới 100, năm bậc; tặng lễ có thời gian chờ; luận đạo phải đủ thân | Gần như trùng với tài liệu `T0025-npc-system.md` (bảy bậc, tặng lễ giới hạn theo năm, luận đạo cần bậc chí giao) | **Giữ** |
| Tặng lễ chỉ bằng linh thạch | Tài liệu trên cho mỗi NPC một danh sách món thích, món ghét | **Giữ cho 0.5**, ghi ý "quà hợp sở thích" cho sau |
| Ba nhịp chạm lấy khí thế trước trận | Chỉ 10 game nhắc tới thao tác kiểu này | **Giữ**, nhưng không có tiền lệ để dựa: phải có người chơi thử mới biết |
| Kỳ ngộ với đồng đạo: ghé thăm, hỏi vay, phục kích, chiến thư | Cướp và phục kích: khoảng 27% game. Chiến thư: 34 game. Vay nợ: 109 game | **Giữ** |
| Tri kỷ hộ đạo, giảm sát thương thiên kiếp | Bạn hộ đạo lúc độ kiếp: 80 game | **Giữ** |
| Bổng lộc theo hạng, thưởng lần đầu lên hạng 10, 7, 5, 3, 1 | Lôi đài trong kho cũng thưởng theo mốc hạng và thưởng định kỳ | **Giữ** |
| Tin thiên hạ báo mọi lần đồng đạo đột phá | Game nhàn rỗi trong kho chỉ bật thông báo khi NPC là bạn, còn lại chỉ ghi nhật ký | **Chỉnh**: tin của người lạ gom lại, tin của bạn và kẻ thù mới nổi lên |

## Hai thay đổi rút ra từ đối chiếu

**1. Dây co giãn cho tốc độ tu của đồng đạo.** Đồng đạo vẫn tu theo đồng hồ riêng và tư chất vẫn quyết định ai dẫn đầu. Nhưng ai dẫn người chơi quá xa thì chậm lại, ai tụt quá xa thì nhanh lên, để cả bảng luôn nằm quanh người chơi từ Luyện Khí tới Độ Kiếp.

**2. Tỷ thí không còn mặc định gây thù.** Muốn lên hạng thì buộc phải thắng người đứng trên, nên phạt mọi trận thắng là phạt đúng việc game muốn người chơi làm. Ân oán chuyển thành chuyện của tính cách: cao ngạo thua thì ghi hận, âm trầm thua thì không nói gì rồi chờ dịp, còn lại thì thua vẫn phục.

## Ý ghi lại cho các bản sau

- Bảng theo cảnh giới (Nhân bảng, Địa bảng, Thiên bảng): dùng nếu dây co giãn không đủ giữ cho bảng còn ý nghĩa.
- Đồng đạo phi thăng trước người chơi thì gửi truyền âm, người chơi phi thăng sau thì có cảnh trùng phùng. Hợp với phần kết của bản 0.6.
- Ghi "sự thật" trước rồi mới viết thành đoạn truyện: cách làm của bộ mô phỏng thế giới, hợp với Truyện ký của bản 0.6.
- Giúp đồng đạo đột phá bằng cách tặng đan dược.

## Khoảng trống so với thể loại (ngoài bản 0.5)

Trong các hệ thống có ở khoảng một nửa số game trở lên, Đăng Tiên Lộ thiếu hai thứ và chưa có trong lộ trình:

- **Luân hồi, chuyển sinh** (khoảng 54% game). Đây cũng là câu hỏi "phi thăng xong thì làm gì" mà lộ trình chưa trả lời.
- **Linh thú, linh sủng** (khoảng 49%).

Thấp hơn: đạo lữ (35%), NPC già chết (31%), gia tộc (25%).

## Bài học từ game thương mại

Bốn game lớn bị chê ở cùng mấy chỗ: giữa và cuối game lặp lại, cuối game mỏng nội dung, khó học. Bản 0.4 (mỗi cảnh giới một việc mới) và chuỗi nhiệm vụ dẫn đường là đi đúng hướng để tránh hai lỗi đầu và lỗi cuối. Lỗi "cuối game mỏng" thì mình chưa có câu trả lời, trùng với khoảng trống luân hồi ở trên.

## Giới hạn của lần đối chiếu này

- Kho cho biết ý tưởng đã có ai làm chưa và làm thế nào. Nó không cho biết ý tưởng có vui trong game của mình không.
- Mã nguồn mở phần lớn là dự án nhỏ, nhiều cái do AI viết trong năm 2026, không đại diện cho game thành công. Tỉ lệ ở đây là "người làm game tu tiên thường nghĩ tới gì", không phải "người chơi thích gì".
- Phần game thương mại mới đọc lượt đầu qua bài đánh giá, chưa đọc dữ liệu đánh giá gốc của người chơi.

## Kết quả sau khi làm (bản 0.5 đã xuất bản)

Số đo lấy từ `tools/sim.js`, mỗi kiểu người chơi 7 lượt, lấy trung vị.

**Dây co giãn.** Đã làm. Thử ở Luyện Khí tầng 8, người chơi đứng yên một giờ: đồng đạo đi trước từ 1 tới 7 tiểu cảnh giới rồi dừng. Trước khi sửa, người đứng đầu đã vượt 13 tiểu cảnh giới và còn đi tiếp.

**Tỷ thí không mặc định gây thù.** Đã làm. Trong mô phỏng gần như không còn ai "có oán" (0 tới 1 người mỗi lượt), vì người chơi giả lập tặng lễ cho tất cả. Ân oán giờ đến từ người cao ngạo, người âm trầm và các kỳ ngộ: từ chối cho vay, thoái thác chiến thư, bị quỵt nợ.

**Sức đánh của đồng đạo.** Bảng ước chừng ban đầu sai xa: từ Kim Đan trở đi người chơi thắng dễ cả 12 người. Đã đổi sang đo sức người chơi thật ở từng tiểu cảnh giới (hai bảng `TH_CL`, `TH_CH` trong `core.js`). Kiếm tu và thể tu trong bảng đánh ngang người chơi đi đường chiến đấu, đan tu và trận tu yếu hơn.

**Hạng của người chơi theo từng mốc.** Thay cho mục tiêu "luôn có ba người thắng được, ba người chưa thắng nổi", mình chọn một đường đi lên: lúc mở bảng cả lứa đi trước người chơi 2 tới 3 tiểu cảnh giới, khoảng cách ấy co dần về 0 ở Đại Thừa.

| Kiểu người chơi | Trúc Cơ | Kim Đan | Nguyên Anh | Hóa Thần | Luyện Hư | Hợp Thể | Đại Thừa | Độ Kiếp | Lúc phi thăng |
|---|---|---|---|---|---|---|---|---|---|
| Kiếm tu, tay nghề thường | 11 | 8 | 5 | 5 | 5 | 5 | 3 | 4 | 1 |
| Kiếm tu, tay nghề giỏi | 13 | 8 | 5 | 3 | 3 | 3 | 3 | 2 | 1 |
| Thể tu, tay nghề giỏi | 12 | 9 | 6 | 6 | 4 | 4 | 4 | 3 | 1 |
| Đan tu, tay nghề thường | 11 | 8 | 8 | 8 | 7 | 7 | 7 | 7 | 6 |
| Trận tu, treo máy | 12 | 11 | 11 | 11 | 9 | 8 | 8 | 8 | 8 |
| Không đạo lộ, treo máy, linh căn kém | 13 | 11 | 11 | 11 | 11 | 10 | 10 | 10 | 9 |

Điều rút ra: bảng này là bảng đánh nhau, nên người đi đường đan và trận chỉ lên được giữa bảng. Lúc mới mở bảng thường chỉ có một người ngang ngửa và hai ba người "lép vế", còn lại "quá sức": trận đầu dễ thua. Nhiệm vụ dẫn đường vì thế chỉ đòi "tỷ thí một trận, thắng thua đều được".

**Thêm ngoài kế hoạch, cũng từ kho:**

- Cả lứa dừng ở Độ Kiếp cho tới khi người chơi phi thăng, nên ngôi đầu bảng được định ở đó. Ai đang đứng ở đỉnh Độ Kiếp thì phi thăng cùng người chơi (ý trùng phùng của game nhàn rỗi trong kho).
- Lễ vật chỉ đưa quan hệ tới mức quen thân. Muốn thành tri kỷ phải luận đạo, tỷ thí, giúp nhau trong kỳ ngộ.
- Luận đạo trữ được 2 buổi, 10 phút hồi một buổi, để không phải canh từng phút.
- Tin thiên hạ: tin của bạn và kẻ thù mới hiện nổi và mới ghi vào nhật ký.

**Chưa kiểm được:**

- Cảm giác thật khi chơi: trận đầu thua có nản không, ba nhịp trước trận có đáng không, leo hạng có vui không. Phải có người chơi thử.
- Nhịp độ cả game: mô phỏng ra 345 tới 400 phút tới phi thăng cho người chơi tích cực, cùng khoảng với bản 0.4, nhưng sai số giữa các lượt chạy cỡ 10% nên không kết luận được bản 0.5 làm nhanh hay chậm đi.
- Đường đi của người chơi đan tu, trận tu dừng ở giữa bảng. Nếu thấy thiếu thì cần một lối leo hạng không qua đánh nhau, ví dụ đấu đan, đấu trận.
