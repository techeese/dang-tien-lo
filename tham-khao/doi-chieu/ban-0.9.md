# Đối chiếu bản 0.9 "Linh thú" với kho tham khảo

Ngày 2026-12-09. Tệp này ghi vì sao bản 0.9 được làm như vậy: từng ý đem ra so với kho, rồi các số đo sau khi làm xong.

Lộ trình ban đầu dừng ở bản 0.8. Cong bảo làm tiếp 0.9 mà không chỉ định chủ đề, nên chủ đề là mình chọn: **linh thú**, vì trong bảng `rut-ra/tan-suat-he-thong.md` đó là hệ thống phổ biến nhất mà game còn thiếu (49% trong 725 game; ba dòng "chưa có" còn lại là đạo lữ 35%, NPC già chết 31%, gia tộc 25%).

Cách đọc cột bằng chứng: "x game" là số game trong 725 game đã xác nhận mà các tệp của nó nhắc tới ý đó từ 3 lần trở lên. Đếm bằng `cong-cu/dem_y.py`, kết quả đầy đủ ở `rut-ra/y-ban-0.9.json`. Đây là dò từ khóa nên chỉ nên hiểu là "nhiều, vừa, hiếm". Hai ý dễ bắt nhầm đã được mở chỗ khớp ra đọc bằng `cong-cu/soi_y.py`, ghi rõ ở cột kết luận.

## Kết luận từng ý

| Ý | Bằng chứng | Kết luận |
|---|---|---|
| Nuôi linh thú nói chung | 344 game (47%) với mẫu tìm hẹp hơn bảng tần suất | **Làm** |
| Trứng và ấp nở | 103 game (14%) | **Làm.** Trong kho, ấp là chờ hết giờ. Ở đây trứng ấm dần nhờ hơi thở lúc thổ nạp rồi nở bằng sáu vòng nhịp; phần nhịp là tự nghĩ |
| Tiến hóa, hóa hình | 139 game (19%) | **Làm**: ba lần, bốn hình thái, mỗi lần một dáng mới trên tranh |
| Cho ăn | 114 game (16%) | **Làm**, dùng luôn linh thảo, yêu đan, khoáng thạch sẵn có; mỗi loài ưa một món |
| Độ thân mật, khế ước nhận chủ | 146 game (20%). Mở 7 chỗ khớp thì chỉ 3 chỗ nói về thú, còn lại là đạo lữ và NPC, nên con số thật thấp hơn | **Làm**, gọi là độ thân. Chỉ tăng, không giảm |
| Thú ra trận cùng chủ | 99 game (14%) | **Làm ở mức trợ chiến.** Thú không có lượt đánh riêng để điều khiển |
| Bắt, thuần phục thú hoang | 201 game (28%), ý phổ biến thứ hai | **Không làm.** Bắt thú kéo theo kho thú, đội hình, và việc so con này với con kia. Game này chỉ có một con |
| Sai thú đi tìm bảo | 40 game (6%) | **Làm nhẹ**: thú đủ thân thì tự tha quà về, không có bảng phái đi |
| Thú cưỡi | 56 game (8%) | Không làm |
| Thú theo chủ qua luân hồi | 14 game (2%). Mở 7 chỗ khớp thì không chỗ nào đúng nghĩa: ba game ghi rõ luân hồi là mất thú, ba game khác chỉ có "chuyển sinh" của riêng con thú để tăng chỉ số | **Làm, và đây là chỗ riêng của bản này.** Xem mục dưới |
| Cây kỹ năng của thú | 32 game (4%) | Không làm. Mỗi loài một vai cố định, đọc một dòng là hiểu |
| Thú chết | 2 game (gần như không ai làm) | **Không làm.** Thú chỉ bị thương rồi lành |

## Những gì lấy từ kho, những gì tự viết

Lấy từ kho ba bài học, là nguyên tắc chứ không phải mã.

1. Tài liệu thiết kế `docs/0.8.8-design/T2-灵宠玩法扩展.md` của `ztkedou__moyuwang-xiuxian` mở đầu bằng lời người chơi hỏi "nuôi thú để làm gì": hệ thống thú của họ không khép thành một vòng, nuôi lớn rồi không dùng vào đâu. Tài liệu rút ra hai nguyên tắc: mọi phần cộng phải hiện ra bằng con số cụ thể, và không dùng tỷ lệ may rủi. Bản 0.9 theo cả hai: thẻ Linh thú lúc nào cũng ghi phần cộng đang có bằng số, bảng hóa hình ghi trước con số sau khi hóa hình, tư chất lúc nở do số nhịp trúng quyết định với ngưỡng nói rõ, và không có rút thăm.
2. `src/data/beasts.js` của `whouare-dot__xiantu` chia thú theo ba vai công, thủ, trợ; có chuỗi tiến hóa; độ thân mật 0 tới 100 mở dần kỹ năng; có kỹ năng hộ chủ đỡ một đòn chí mạng. Bản 0.9 giữ ý ba vai và ý mốc độ thân. Khác ở hai chỗ: ở game ấy tư chất cố định từ lúc sinh, ở đây tư chất nâng được qua mỗi lần hóa hình và ở mốc bản mệnh, để một lần ấp vụng không thành cái tiếc mãi; và ở game ấy luân hồi là mất thú.
3. Cách gọi tiếng Việt (linh thú, trứng linh thú, ấp trứng) theo `js/lang.js` của `traxanhnet6__tu-tien-online`.

Không chép mã, hình hay tiếng của game nào. Ba loài và các hình thái của chúng (Cửu Vĩ Thiên Hồ, Huyền Vũ, Kỳ Lân) là hình tượng chung của truyền thuyết, không lấy từ một game cụ thể. Hình vẽ tự viết bằng nét trên Canvas 2D trong `beast.js`. Bản này không thêm thư viện ngoài nào.

**Vì sao thú theo chủ qua luân hồi.** Kho gần như không có ai làm, nên không có bằng chứng người chơi thích hay không. Lý do làm là từ chính game này: luân hồi của Đăng Tiên Lộ bỏ lại gần hết (cảnh giới, động phủ, môn hạ, tông môn, cả lứa đồng đạo), và mạch truyện xoay quanh chuyện nhớ và quên. Một con thú nhận ra chủ ở đời sau hợp với mạch ấy, và cho người chơi một thứ để mong lúc bắt đầu lại. Rủi ro là nó làm các đời sau nhanh thêm; số đo ở dưới cho thấy mức thêm nhỏ.

## Hình dạng đã chốt

**Một con, ba loài.** Mở ở Trúc Cơ trung kỳ: ba quả trứng, nhận một. Hồ thiên về công (công kích, bạo kích; lúc giao chiến cắn trước một đòn). Quy thiên về thủ (sinh mệnh, lôi kiếp nhẹ đi; gánh bớt sát thương; đỡ lôi giỏi nhất). Lộc thiên về tu (tốc độ tu luyện, kỳ ngộ tới dày hơn; mỗi trận thắng hồi chút sinh mệnh). Loài thứ ba là lộc chứ không phải hạc vì chuỗi kỳ ngộ của bản 0.6 đã có một con hạc trắng. Trước khi nhận, bảng của mỗi quả trứng cho xem cả bốn hình thái về sau.

**Nhịp.** Mỗi loài một nhịp thở: Hồ nhanh và dồn từng đôi, Quy chậm và nặng, Lộc dài ngắn xen nhau. Ấp nở (6 vòng), cộng minh (8 vòng) và hóa hình (8 vòng, dồn hơn) đều chạm theo nhịp ấy, trên chính cảnh tu luyện.

**Các con số.**

- Trứng: ấm thêm 0,4 điểm mỗi giây khi đang chơi, 0,2 khi vắng mặt, mỗi nhịp thổ nạp hoàn mỹ thêm 2. Đủ 100 thì ấp. Trúng nhịp 1 điểm, hoàn mỹ 2 điểm: từ 5 điểm nở ra Linh phẩm, từ 9 điểm Huyền phẩm, dưới đó Phàm phẩm.
- Cấp: tối đa 60, trần lúc này bằng 10 cộng 6 cho mỗi đại cảnh giới của chủ. Lên cấp L cần 12 + 5L kinh nghiệm (tới cấp 10 cần 333 cả thảy, cấp 25 cần 1.788, cấp 45 cần 5.478, cấp 60 cần 9.558). Nguồn: ở cạnh chủ 0,1 mỗi giây (vắng mặt 0,04), thắng một trận 0,3, hạ thủ lĩnh 4, cho ăn 3 tới 25 mỗi phần (món ưa nhân rưỡi), cộng minh 8 tới 72 mỗi buổi. Bụng chứa 100, tiêu hết trong mười phút. Cộng minh mỗi lượt hồi 10 phút, trữ được 3.
- Hóa hình: ở cấp 10, 25, 45, khi chủ đã tới Kim Đan, Hóa Thần, Đại Thừa; tốn 6, 20, 60 yêu đan và linh thạch. Không bao giờ hỏng. Được 10 trên 16 điểm thì tư chất lên một bậc.
- Sức: một số từ 0 tới 1, bằng (cấp/60 × 0,5 + hệ số hình thái 0,1 / 0,25 / 0,4 / 0,5) × (1 + 0,1 × bậc tư chất) / 1,4 × (0,7 + 0,3 × độ thân/100), giảm một nửa khi bị thương. Phần cộng tối đa khi sức bằng 1: Hồ công kích +30%, bạo kích +8%; Quy sinh mệnh +30%, lôi kiếp nhẹ 12%; Lộc tu luyện +18%, kỳ ngộ nhanh hơn 25%.
- Độ thân: tự tăng 1 điểm mỗi 4 phút bên nhau (vắng mặt 15 phút, và mỗi lần vắng không quá 6 điểm), cộng minh thêm 2 tới 10, món ưa và mỗi lần đỡ lôi thêm chút ít. 10: tha quà về chừng mười phút một lần. 30: theo ra trận. 60: mỗi kiếp đỡ thay đạo lôi hụt nhịp đầu tiên (chủ chỉ chịu 45% đạo ấy, với Quy là 15%), rồi dưỡng thương 8 phút (Quy 4 phút). 100: bản mệnh, tư chất tính cao thêm một bậc.
- Bị thương: do đỡ lôi, hoặc khi chủ thua thủ lĩnh vùng. Tự lành, hoặc chữa ngay bằng một viên Hồi Xuân Đan.

**Luân hồi.** Thú ở lại trong phần lưu qua các đời. Đời sau, khi chủ có động phủ (Luyện Khí tầng 4), nó chờ ở cửa: giữ tên và tư chất, cấp còn ba phần mười, độ thân còn sáu phần mười, hình thái trở về ban đầu. Bù lại, mỗi đời đã theo chủ thì nó lớn nhanh hơn 50%, tối đa gấp ba. Khoản bù này thêm vào sau khi đo: các đời sau ngắn dần (đời thứ tư chưa bằng một nửa đời đầu), nên nếu chỉ giữ ba phần mười cấp thì càng luân hồi con thú càng khó lớn lại, và hình thái cuối thành ra không bao giờ tới được. Người chơi có thể xua nó đi (bấm hai lần); khi ấy tới Trúc Cơ trung kỳ vẫn nhận trứng mới, và con cũ vẫn chờ ở đời kế.

**Chỗ thú hiện ra.**

- Trên cảnh: ngồi bên trái nhân vật, ở cả cảnh 3D lẫn cảnh Cổ điển. Mỗi lần hóa hình nó lớn thêm một chút. Nó nhún theo mỗi nhịp thổ nạp hoàn mỹ, nhảy lên đỡ lôi, lao ra lúc giao chiến (Hồ), có băng khi bị thương, ngủ gà khi no. Quả trứng nằm trong ổ rơm, sáng dần khi ấm, lắc và nứt khi sắp nở.
- Một bộ vẽ dùng chung: `beast.js` vẽ bằng nét và mảng màu, viền mực như nhân vật. Cảnh Cổ điển vẽ thẳng. Cảnh 3D vẽ lên một canvas 320×256 rồi dán lên tấm phẳng quay mặt về máy quay, vẽ lại chừng 12 lần mỗi giây lúc yên. Thẻ trong Động phủ và các bảng cũng dùng bộ vẽ ấy, nên ở đâu cũng là cùng một con.
- Ở cảnh Cổ điển mỏm đá rộng thêm về bên trái cho nó ngồi. Đan tu có đan lô lơ lửng bên trái, nên thú của Đan tu ngồi lùi ra.
- Ở mục Tu luyện, tên cảnh giới nằm góc dưới bên trái, đúng chỗ con thú ngồi. Vì vậy khi có thú (hoặc trứng), tên cảnh giới xếp thành hai dòng, mỗi chữ một dòng, cho gọn về mép trái.
- Chỗ khác: chiến báo ghi nó giúp gì, bảng thiên kiếp báo trước nó sẽ đỡ, bảng xuất quan ghi quà tha về, bảng luân hồi ghi nó sẽ tìm lại, Truyện ký chép sáu việc về nó, mỗi kết cục thêm một câu về nó ở đoạn "Về sau", bóng trên Lôi Đài mang theo tên và hình thái của nó, ba kỳ ngộ mới chỉ gặp khi có thú, năm thành tựu mới (một mốc ẩn), hai tiếng mới.

## Số đo sau khi làm

**Nhịp độ đời đầu gần như không đổi.** Số phút tới lúc phi thăng, trung vị của 60 lượt mỗi cấu hình (`node tools/sim.js core.js 38 60 ...`, người chơi giả lập có nuôi thú so với cấu hình `nolt`):

| Kiểu người chơi | Loài | Có thú | Không có thú |
|---|---|---|---|
| Kiếm tu, tay nghề vừa, chủ động | Hồ | 342 phút | 348 phút |
| Đan tu, tay nghề vừa, chủ động | Lộc | 347 | 358 |
| Thể tu, tay nghề vừa, để tự chạy | Quy | 436 | 432 |
| Trận tu, tay nghề vừa, để tự chạy | Quy | 421 | 419 |
| Không chọn đạo lộ, chủ động (40 lượt) | Lộc | 582 | 614 |

Chênh lệch từ 0 tới 5%, ngang mức nhiễu giữa các đợt đo (cùng một cấu hình đo hai đợt 40 tới 60 lượt đã lệch nhau tới 5%). Chỉ Lộc, loài cộng thẳng vào tốc độ tu luyện, là nhanh hơn rõ: chừng 3 tới 5%. Vì vậy không chỉnh lại thanh tu vi nào. Hai bảng sức của đồng đạo trên Thiên Kiêu Bảng (`TH_CL`, `TH_CH`) cũng để nguyên, tức người nuôi Hồ hay Quy sẽ nhỉnh hơn đồng đạo một chút so với bản 0.8.

**Các đời sau** (40 lượt): Kiếm tu đời thứ hai 236 phút có thú, 247 phút không; Đan tu đời thứ tư 177 và 188. Tức thêm 4 tới 6%.

**Con thú lớn tới đâu trong đời đầu** (lượt đầu của mỗi cấu hình, và số lượt hóa hình đủ ba lần trong 60 lượt):

| Cấu hình | Nở | Hóa hình lần 1, 2, 3 | Đủ ba lần | Cuối đời |
|---|---|---|---|---|
| Kiếm tu, Hồ | phút 15 | phút 29, 103, 288 | 48/60 lượt | cấp 52, Cửu Vĩ Thiên Hồ |
| Đan tu, Lộc | phút 13 | phút 35, 91, 268 | 53/60 | cấp 57, Kỳ Lân |
| Thể tu, Quy | phút 19 | phút 47, 130, 313 | 60/60 | cấp 56, Huyền Vũ |
| Trận tu, Quy | phút 23 | phút 63, 163, 318 | 60/60 | cấp 57, Huyền Vũ |

Tức hình thái cuối tới ở chặng chót của đời đầu với người có chăm, và chừng một phần năm số lượt của Kiếm tu phải sang đời hai mới thấy. Ở các đời sau, nhờ khoản lớn nhanh hơn: Kiếm tu đời hai hóa hình đủ ba lần trong 37/40 lượt (lượt đầu ở phút 14, 69, 202 trên 236 phút); Đan tu đời bốn 32/40 lượt (phút 17, 42, 123 trên 177 phút). Trước khi thêm khoản bù và hạ đường kinh nghiệm (lúc đó lên cấp L cần 20 + 8L), lượt đầu của hai cấu hình ấy kết thúc ở cấp 31 và cấp 34, thấp hơn cả đời đầu và không tới được cấp 45 của lần hóa hình cuối.

Người chơi giả lập là người có chăm: dùng hết lượt cộng minh, cho ăn món ưa khi dư, và khi thú đã đủ cấp hóa hình mà thiếu yêu đan thì tạm ngừng luyện những đan tốn yêu đan. Người thật không để ý tới thú sẽ chậm hơn các số trên. Giá hóa hình không nặng: cả ba lần tốn 86 yêu đan, trong khi một đời kiếm được chừng 950 tới 2.100 viên (trung vị theo cấu hình).

**Phần cộng thật lúc cuối đời đầu.** Tính theo công thức sức, lúc lành lặn: Hồ cấp 52, hình thái cuối, tư chất Huyền, độ thân 100 thì sức 0,87, tức công kích +26%, bạo kích +7%. Lộc cấp 57 cùng điều kiện: sức 0,91, tu luyện +16%. Các dòng "cuối đời" mà bộ mô phỏng in ra chỉ bằng một nửa thế, vì nó chụp ngay sau thiên kiếp cuối, lúc con thú vừa đỡ lôi và đang bị thương.

**Dung lượng tải.** Nén gzip: `index.html` 8 KB, `core.js` 92 KB (bản 0.8 là 83), `beast.js` 9 KB (tệp mới), `scene.js` 21 KB, `scene3d.js` 180 KB, `audio.js` 4 KB, `ui.js` 52 KB (bản 0.8 là 43). Tổng khoảng 365 KB, so với 336 KB của bản 0.8.

**Kiểm thử.** Tất cả chạy trên đúng các tệp được phát hành.

- `tools/lt-check.js` (mới): chừng 190 phép thử về Linh thú trong Node, đều qua. Con số xê dịch vài đơn vị giữa các lượt vì một phần đi qua kỳ ngộ ngẫu nhiên. Gồm mở khóa, chọn trứng, độ ấm, tư chất theo nhịp, đặt tên (lọc ký tự HTML), cho ăn và no bụng, trần cấp theo cảnh giới, các mốc độ thân, lượt cộng minh, ba lần hóa hình, phần cộng của từng loài, trợ chiến, hộ chủ lúc độ kiếp, quà, luân hồi và gặp lại và xua đi, mã bóng có thêm trường linh thú, bản lưu 0.8, dữ liệu hỏng, kỳ ngộ, thành tựu, và việc lõi chỉ gọi giao diện khi người chơi đang xem.
- `tools/lt-flow.js` (mới): 14 bước trên giao diện thật, chạy ở cảnh Cổ điển và cảnh 3D bản nhẹ, đều qua, không lỗi console. Đi từ bảng mở khóa tới gặp lại ở đời sau, có cả tải lại trang giữa buổi cộng minh.
- `tools/ld-check.js`: 104 phép thử về Lôi Đài, đều qua. `tools/story-check.js`: 682 dòng lời văn, không chỗ nào hỏng. `tools/story-flow.js`: sạch.
- `tools/smoke.js`: 39 bước, đều qua trên cảnh Cổ điển và cảnh 3D bản nhẹ.
- `tools/gfx-check.js`: 12 bước ở cả hai mức đồ họa, đều qua. Bước mới: quả trứng rồi con thú hiện trên cảnh 3D, lớn hơn sau khi hóa hình, lao ra lúc giao chiến; con thú vẫn còn sau khi mất rồi có lại ngữ cảnh WebGL.

Trong lúc thử, bộ chạy giao diện bắt được một chỗ sai: luân hồi xong, ở màn tạo nhân vật, cảnh vẫn giữ trạng thái con thú của đời trước cho tới khi vào game. Màn ấy không vẽ thú nên người chơi không thấy, nhưng trạng thái thì sai. Đã sửa, và thêm cả cho trường hợp xóa bản lưu.

## Những gì chưa kiểm được

- Chưa ai chơi bản này trên điện thoại thật. Hình con thú, cỡ của nó cạnh nhân vật, và việc tên cảnh giới xếp hai dòng có còn chạm vào chóp đuôi nó trên màn hình hẹp hay không, mình chỉ xem qua ảnh chụp từ máy thử ở vài cỡ màn hình.
- Hai tiếng mới (tiếng kêu của thú, tiếng vỏ trứng nứt) chưa ai nghe. Bộ thử chỉ xác nhận chúng dựng và phát được mà không lỗi.
- Nhịp riêng của ba loài (nhất là nhịp dồn từng đôi của Hồ) chưa có người thật bắt thử. Bộ thử chạm đúng từng khung hình nên không nói được nhịp ấy dễ hay khó với tay người.
- Chưa mở trong khung artifact của ứng dụng Claude.
