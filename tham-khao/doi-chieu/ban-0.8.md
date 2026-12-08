# Đối chiếu bản 0.8 "Hoàn thiện" với kho tham khảo

Ngày 2026-12-08. Tệp này ghi vì sao bản 0.8 được làm như vậy: từng ý đem ra so với kho, rồi các số đo sau khi làm xong.

Bản 0.8 là bước cuối của lộ trình ban đầu. Nó không thêm hệ thống chơi mới mà làm bốn việc: vẽ lại toàn bộ cảnh tu luyện bằng three.js, thêm âm thanh, thêm thành tựu và danh hiệu, và gọt chặng cuối của thang cảnh giới. Hai quyết định gốc là của Cong: "nếu làm three.js có thể bỏ hết đồ họa cũ nếu cần", và sau đó "đồ họa hình nhân nhìn vẫn quá basic, hãy làm đồ họa đẹp đẽ vào".

Cách đọc cột bằng chứng: "x game" là số game trong 725 game đã xác nhận mà các tệp của nó nhắc tới ý đó từ 3 lần trở lên. Đếm bằng `cong-cu/dem_y.py`, kết quả đầy đủ ở `rut-ra/y-ban-0.8.json`. Đây là dò từ khóa nên chỉ nên hiểu là "nhiều, vừa, hiếm".

## Kết luận từng ý

| Ý trong bản 0.8 | Bằng chứng | Kết luận |
|---|---|---|
| Dựng cảnh bằng three.js | 32 game (4%). Hiếm: phần lớn game tu tiên trên web chỉ có chữ và nút | **Làm**, theo lời Cong. Vì hiếm nên không có mẫu nào trong kho để noi theo về hình; phần hình tự nghĩ |
| Khung 2D chạy WebGL (Pixi, Phaser) | 37 game (5%) | Không dùng. Cảnh của game này chỉ có một nhân vật ngồi giữa một bức tranh, không cần bộ quản hình động |
| Bộ máy game lớn (Unity, Godot, Cocos, Unreal) | 60 game (8%) | Không dùng. Game phải chạy thẳng trong artifact và mở được bằng một tệp HTML |
| Tự vẽ bằng Canvas 2D | 103 game (14%), là cách phổ biến nhất trong số game có hình | **Giữ lại làm đường lui.** Cảnh Canvas của bảy bản trước vẫn nằm trong game cho máy không chạy nổi WebGL |
| Âm thanh, nhạc nền | 269 game (37%) | **Làm** |
| Âm thanh tự tổng hợp, không dùng tệp | 64 game (9%) | **Làm theo lối này.** Không có tệp tiếng thì không phải lo bản quyền, không tăng dung lượng tải, và chạy được trong artifact |
| Thành tựu | 310 game (43%), ý phổ biến nhất trong chín ý | **Làm** |
| Thành tựu có thưởng hoặc điểm | 38 game (5%) | **Làm, thưởng nhỏ.** Xem mục dưới |
| Danh hiệu, xưng hào | 176 game (24%) | **Làm**, gắn vào thành tựu và cho mang lên Lôi Đài |

## Những gì lấy từ kho, những gì tự viết

Lấy từ kho một thứ, là nguyên tắc chứ không phải mã: tài liệu thiết kế thành tựu của `HerSophia__xianxia-farmstead` (tệp `docs/游戏设计/绑定系统/成就设计.md`) viết rằng thành tựu là bản ghi các cột mốc chứ không phải danh sách việc phải làm mỗi ngày; nên chia bậc; phần thưởng chỉ nên mang tính phụ trợ và kỷ niệm (điểm, vật tư cơ bản, tăng ích tạm, vật lưu niệm, danh hiệu); và không được thưởng công pháp hay pháp bảo hàng đầu, chìa khóa của mạch truyện chính, tài nguyên đổi chác được, hay tài nguyên cốt lõi để đột phá. Bản 0.8 theo đúng các ý ấy.

Không chép mã, hình hay tiếng của game nào. Thư viện ngoài duy nhất là three.js 0.187.0 (giấy phép MIT), gộp sẵn vào `scene3d.js`; toàn văn giấy phép ở `licenses/three.js-LICENSE.txt`.

## Hình dạng đã chốt

**Cảnh 3D.** Hai canvas chồng nhau: canvas WebGL vẽ thế giới, canvas 2D nằm trên vẽ vòng nhịp, chữ và nhận chạm. Tách vậy để luật bắt nhịp giống hệt ở mọi mức đồ họa (các hằng số `CYC`, `WIN_G`, `WIN_P` chép nguyên từ cảnh cũ), và để mất ngữ cảnh WebGL giữa chừng vẫn chơi tiếp được. Cảnh 3D nhận đúng bộ lệnh của cảnh Canvas cũ nên giao diện không phải biết mình đang gọi cảnh nào.

Lối vẽ là tranh chứ không phải mô hình: cái gần thì tô bóng ba bậc có viền mực, cái xa thì vẽ phẳng.

- Núi xa: ba lớp, mỗi ngọn là một mảnh riêng có mép trên theo dáng chuông lệch. Shader tô đậm như mực ở đỉnh, nhạt dần thành sương ở chân, thêm ba nét vọng chạy song song với dáng núi, và tuyết trên chóp các ngọn cao ở lớp xa.
- Biển mây: tám dải phẳng xếp từ chân trời về, mép trên mỗi dải là một hàng cụm tròn tính ngay trong shader, trong mỗi cụm có các nét vòng đồng tâm (kiểu sóng vảy). Dải xa bẹt dần theo phối cảnh. Hai dải ngược sáng nằm trước đỉnh núi.
- Mây kiếp: cũng shader ấy nhưng lật ngược, ba dải treo từ đỉnh khung hình, hiện dần khi kiếp tới và lóe theo sét.
- Đỉnh núi, cây tùng, cỏ: tô bóng ba bậc và viền mực, cùng lối với nhân vật.
- Nhân vật: dựng từ các vòng điểm nối nhau (thân, vạt bào, tay áo, tóc, dải lụa), mặt và thân áo vẽ lên canvas rồi dán vào, vạt bào và tay áo có vân nếp vải. Tóc dài, hai lọn mai, dải buộc tóc và phiêu đới tính lại mỗi khung hình theo gió. Pháp tướng, nguyên anh, đệ tử và đối thủ lúc tỷ thí là ảnh chụp chính nhân vật vào một tấm vải vẽ.
- Yêu thú: vẫn là hình phẳng từ sáu dáng SVG của cảnh cũ, vẽ lại có khối (lưng hứng sáng, bụng tối), viền mực, quầng yêu khí, mắt sáng.
- Lầu các tông môn: tường son, mái đen xanh, cửa sổ sáng đèn, đặt trên một ngọn núi riêng lúc nào cũng có ở lớp núi gần.
- Màn tạo nhân vật: không dựng cảnh WebGL thứ hai. Hai canvas của cảnh chính được dời lên khung tranh ở đầu màn ấy, tắt vòng nhịp, vào game thì dời về.

**Ba mức đồ họa và chuỗi lùi.** Bản đầy đủ có quầng sáng (bloom), khử răng cưa 4 mẫu, vẽ ở tỉ lệ điểm ảnh tối đa 2. Bản nhẹ bỏ hai thứ đầu, tỉ lệ điểm ảnh tối đa 1,5, bớt hạt và bớt điểm trên dáng núi. Cổ điển là cảnh Canvas cũ. Khi người chơi để mức tự chọn, game đo khoảng cách thật giữa hai khung hình (bỏ 0,75 giây đầu và những quãng nghỉ do đổi tab), cứ 1,5 tới 2 giây tính trung bình một lần: dưới 40 hình mỗi giây thì xuống bản nhẹ; bản nhẹ mà hai đợt liền vẫn dưới 22 hình mỗi giây thì đổi sang Cổ điển ngay trong lúc chơi (chờ lúc không có vòng nhịp nào đang bay và không giữa thiên kiếp), báo một dòng, và ghi nhớ cho máy đó. Chọn hẳn "3D nhẹ" thì game không tự đổi nữa. Máy không dựng được WebGL thì dùng Cổ điển ngay từ đầu. Lúc không có hiệu ứng nào đang chạy, cảnh chỉ vẽ 30 hình mỗi giây cho đỡ tốn pin.

**Âm thanh.** 19 tiếng và một lớp nhạc nền, tất cả tổng hợp bằng Web Audio: nhịp chạm (bốn mức, tiếng hoàn mỹ cao dần theo chuỗi), vòng nhịp trúng và hụt, đột phá nhỏ và lớn, thất bại, sét đánh, đỡ lôi, giao chiến, bấm nút, mở bảng, nhận thưởng, mở hồi truyện, đạt thành tựu, kết cục. Nhạc nền là vài nốt ngũ cung gảy thưa trên nền gió, đổi âm gốc theo đại cảnh giới. Hai nút bật tắt riêng trong Thiết lập, lưu theo máy; bảng "Có gì mới" của bản 0.8 có sẵn nút Tắt tiếng. Trình duyệt chỉ cho phát tiếng sau khi người chơi chạm vào trang nên game thử mở tiếng ở mỗi lần chạm cho tới khi được; rời trang thì dừng hẳn.

**Thành tựu và danh hiệu.** 36 mốc trong bảy nhóm (tu hành, kiếp nạn, chiến đấu, nhân gian, chuyện đời, Lôi Đài, và hai mốc ẩn), ba bậc. Sổ nằm trong phần lưu qua các đời nên luân hồi không xóa. Thưởng: 3%, 6% hoặc 10% minh ngộ tùy bậc, tức một chút may cho lần đột phá kế tiếp, có trần 30%. Không thưởng linh thạch, tu vi hay vật phẩm. Chín mốc cho danh hiệu; người chơi chọn một danh hiệu để mang, và nó đi theo bóng lên Lôi Đài của người khác (trường thứ 16 của mã bóng; bản 0.7 đọc mã mới vẫn được vì bỏ qua trường thừa). Bản lưu cũ được ghi nhận lại những mốc đã đạt, không thưởng lại, và báo một dòng.

**Chặng cuối.** Lượng tu vi cần cho Độ Kiếp giảm 30% (từ 1,35 nghìn tỷ xuống 0,95 nghìn tỷ). Lý do ở mục số đo.

## Số đo sau khi làm

**Chặng cuối trước và sau khi gọt.** Số phút người chơi giả lập bỏ ra cho từng thanh tu vi, trung vị của 5 lượt (`SIM_STEPS=1 node tools/sim.js core.js 38 5 ...`). Trước khi gọt, năm thanh nối sang đại cảnh giới kế của Kiếm tu là 7,8 rồi 9,9, 16,3, 17,3, 18,1 phút; hai thanh cuối nhảy lên 34,8 và 60,3 phút, tức một phần tư cả đời chơi nằm ở hai lần đột phá.

| Kiểu người chơi | Thanh cuối, trước | Thanh cuối, sau | Phi thăng, trước | Phi thăng, sau |
|---|---|---|---|---|
| Kiếm tu, tay nghề vừa, chủ động | 60 phút | 39 phút | 376 phút | 339 phút |
| Đan tu, tay nghề vừa, chủ động | 55 | 41 | 393 | 334 |
| Thể tu, tay nghề vừa, để tự chạy | 54 | 38 | 432 | 436 |
| Trận tu, tay nghề vừa, để tự chạy | 87 | 65 | 481 | 451 |
| Không chọn đạo lộ, chủ động | 140 | 100 | 710 | 664 |

Thanh cuối vẫn là thanh dài nhất, như một hồi kết nên thế, nhưng không còn dài gấp ba thanh trước nó. Hai cột phi thăng lệch nhau cả vì nhiễu giữa các lượt (cỡ 5 tới 10%), nên dòng Thể tu không có nghĩa là chậm đi. Trong 25 lượt sau khi gọt không có lần thiên kiếp nào hỏng.

**Các đời sau đã nhanh sẵn.** Cùng một lối chơi, đo trước khi gọt: Kiếm tu chủ động phi thăng sau 389 phút ở đời đầu, 261 phút ở đời thứ hai, 173 phút ở đời thứ tư. Đan tu để tự chạy: 468, 336, 242 phút. Tức đời thứ hai còn khoảng hai phần ba, đời thứ tư còn chưa tới một nửa. Vì vậy không thêm di sản nào nữa. Hai điều từng ghi là đáng ngờ ở bản 0.7 cũng để nguyên: kết cục "Về lại nhân gian" gần như lúc nào cũng mở (điều kiện của nó là có người chờ ở dưới, mà ai chơi tới cuối cũng có), và Kiếm tu, Thể tu mạnh hơn Đan tu, Trận tu trên Lôi Đài.

**Dung lượng tải.** Nén gzip: `index.html` 7 KB, `core.js` 83 KB, `scene.js` 21 KB, `scene3d.js` 178 KB (chưa nén 681 KB, trong đó phần lớn là three.js), `audio.js` 3 KB, `ui.js` 43 KB. Tổng khoảng 335 KB, so với khoảng 150 KB của bản 0.7.

**Tốc độ khung hình trên máy thử.** Máy thử không có card đồ họa, WebGL chạy bằng phần mềm, nên các số này chỉ để so mức này với mức kia, không nói được gì về điện thoại thật. Trong game, khung 390×740 ở tỉ lệ điểm ảnh 2: bản đầy đủ 17 hình mỗi giây, bản nhẹ 59. Riêng cảnh, vẽ liên tục không nghỉ: bản đầy đủ 10,5 hình mỗi giây ở khung cao 190 và 6,5 ở khung cao 296; bản nhẹ 52,5 và 29,3. Phần lớn chênh lệch là do khử răng cưa 4 mẫu, thứ rất đắt khi vẽ bằng phần mềm và rẻ trên card đồ họa thật. Trên máy thử này, để tự chọn thì game xuống bản nhẹ sau vài giây, đúng như chuỗi lùi định làm.

**Kiểm thử.** Tất cả chạy trên đúng các tệp được phát hành.

- `tools/ld-check.js`: 104 phép thử về Lôi Đài, đều qua (mã bóng có thêm trường danh hiệu vẫn đi và về được).
- `tools/story-check.js`: 682 dòng lời văn, không chỗ nào hỏng. `tools/story-flow.js`: sạch.
- `tools/smoke.js` trên cảnh Cổ điển: 39 bước đều qua, không lỗi console. Ba bước mới: Thiết lập có Đồ họa và Âm thanh, 19 tiếng đều dựng và phát được, bật tắt có lưu; thành tựu (thẻ, mốc mới có báo và thưởng, sổ, chọn danh hiệu, danh hiệu đi theo mã bóng, bản lưu cũ được ghi nhận lại); chuỗi lùi đồ họa (xuống bản nhẹ, đổi sang Cổ điển giữa lúc chơi, ghi nhớ, chọn lại 3D thì thử lại).
- `tools/smoke.js` trên cảnh 3D bản nhẹ: cũng 39 bước ấy, đều qua. Tức mọi luồng chơi (xung quan, thiên kiếp, bí cảnh, ngộ đạo, tỷ thí, Lôi Đài, cốt truyện, luân hồi) đều đã chạy trên cảnh three.js.
- `tools/gfx-check.js` ở cả hai mức: 11 bước đều qua, không lỗi console. Gồm màn tạo nhân vật dựng bằng cảnh 3D, vòng nhịp chấm được điểm, mười cảnh giới và bốn đạo lộ, các hiệu ứng, hình của các hệ thống về sau, đổi cỡ khung, mất rồi có lại ngữ cảnh WebGL (lúc mất vẫn bắt nhịp và chấm điểm được, có lại thì cảnh vẽ lại), và máy chậm ngay từ màn tạo nhân vật.
- Các bước bắt nhịp trong hai bộ thử giao diện giờ chạm từ bên trong trang theo từng khung hình. Lý do: máy thử vẽ WebGL bằng phần mềm, cú chạm gửi từ ngoài vào tới trễ 90 tới 220 mili giây, quá cửa sổ bắt nhịp.

## Chưa kiểm chứng được

- **Chưa chạy trên card đồ họa thật nào, kể cả điện thoại.** Mọi ảnh và số đo đều từ Chromium không màn hình, vẽ bằng phần mềm. Cảnh có thể chạy nhanh hay chậm, màu có thể lệch, khử răng cưa có thể khác đi trên máy thật. Chuỗi lùi sinh ra để đỡ cho chỗ này, nhưng hai ngưỡng 40 và 22 hình mỗi giây là số ước lượng.
- **Chưa mở trong khung xem artifact của ứng dụng Claude.** Nếu khung ấy không cho WebGL thì game dùng cảnh Cổ điển và Thiết lập ghi rõ lý do.
- **Chưa ai nghe âm thanh.** Kiểm thử chỉ xác nhận mọi tiếng dựng được và phát không lỗi trong Chromium. To nhỏ, hay dở, có chói tai hay không thì chưa biết. Cách mở tiếng trên Safari của iPhone làm theo quy định chung của trình duyệt, chưa thử trên máy.
- **Các ngưỡng thành tựu chưa qua tay người chơi.** Mốc nào quá dễ hay quá xa thì chưa biết.
- **Việc gọt thanh cuối chỉ dựa trên mô phỏng.**

## Ý ghi lại cho các bản sau

- Nhân vật chưa có cử động ngoài tóc và lụa: vai chưa nhấp nhô theo hơi thở, chưa có thế tay riêng cho từng đạo lộ.
- Yêu thú vẫn là hình phẳng. Muốn có khối thật thì phải dựng từng con.
- Tải three.js cả khi máy chỉ dùng cảnh Cổ điển. Muốn bỏ thì phải tải `scene3d.js` sau, theo lựa chọn đã lưu.
- Bảng chung tự cập nhật giữa người chơi (ghi từ bản 0.7): vẫn cần máy chủ.
