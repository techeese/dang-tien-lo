# Đối chiếu bản 0.10 "Năm phút đầu" với kho tham khảo

Ngày 2026-12-09. Tệp này ghi vì sao bản 0.10 được làm như vậy: lời phản hồi làm nên bản này, số đo trước khi sửa, từng ý đem so với kho, rồi số đo sau khi làm xong.

## Vì sao có bản này

Có người chơi thử nhắn lại: **"chơi 5 phút không có dopamin nên bỏ game"**. Trước khi sửa gì, mình đo năm phút đầu của bản 0.9 bằng lõi game (`tools/first5.js`, viết cho việc này): một người mới giả lập đọc hướng dẫn 20 giây, chạm trúng 4 trên 10 nhịp, bấm gì cũng chậm vài giây, và làm theo dòng Mục tiêu.

| Bản 0.9, người mới | Số đo |
|---|---|
| Lên từng tầng lúc | tầng 2 0:41 · tầng 3 0:52 · tầng 4 1:26 · tầng 5 2:22 · tầng 6 3:35 · tầng 7 4:46 · tầng 8 7:03 · tầng 9 10:40 |
| Mỗi thanh mất | 41 · 15 · 31 · 53 · 71 · 76 · 133 · 220 giây |
| Trúc Cơ (chọn đạo lộ) | 13:28 |
| Trứng linh thú | 13:29 |
| Quãng lặng dài nhất trong 5 phút đầu | 59 giây (trung vị), 79 giây ở một phần mười số lượt |
| Một nhịp hoàn mỹ đẩy thanh | 3,8% ở tầng 1, còn 0,5% ở tầng 6 |

Lời phản hồi ấy đúng. Phút đầu tiên là phút hay nhất, rồi game chậm dần đúng lúc người chơi đang quyết định ở hay đi: thanh sau dài gấp rưỡi thanh trước, nhịp chạm càng lúc càng nhẹ tay, và sau phút thứ tư không còn thứ gì mới mở cho tới phút thứ mười ba. Truyện thì có (mười hồi), nhưng hồi đầu chỉ là hai đoạn chữ trong một bảng, và không có gì kéo người ta vào trước khi phải bắt đầu chạm.

Cong gợi ý thêm hai thứ: **truyện mở đầu dạng comic** và **vài cú twist**. Bản này làm cả hai, cùng với mấy đề nghị mình đưa ra sau khi đo: thanh đầu ngắn rồi mới dài dần, nhịp trúng có sức nặng hơn, kéo quả trứng lên mấy phút đầu, và đo lại bằng chỉ tiêu.

## Kết luận từng ý

Cách đọc cột bằng chứng như các bản trước: "x game" là số game trong 725 game đã xác nhận mà các tệp của nó nhắc tới ý đó từ 3 lần trở lên, đếm bằng `cong-cu/dem_y.py`, kết quả đầy đủ ở `rut-ra/y-ban-0.10.json`. Đây là dò từ khóa nên chỉ nên hiểu là "nhiều, vừa, hiếm".

| Ý | Bằng chứng | Kết luận |
|---|---|---|
| Đoạn mở đầu kể chuyện trước khi vào game | 92 game (13%) | **Làm**: sáu trang, chừng nửa phút, bỏ qua được |
| Kể chuyện bằng tranh | 181 game (25%) theo từ khóa. Mở 6 chỗ khớp thì phần lớn là ảnh chân dung nhân vật và ảnh nền của bảng thoại, tải từ tệp hình; truyện tranh đúng nghĩa chỉ thấy một (`18227370901__ai-cultivation`, mỗi chương mở bằng một đoạn tranh, đọc xong được thưởng một lần) | **Làm**, nhưng tự vẽ bằng nét trên Canvas, không dùng tệp hình nào |
| Người bí ẩn trao công pháp lúc mở đầu | 62 game (9%) | **Đã có sẵn** trong cốt truyện từ bản 0.6 (vị tu sĩ vân du). Bản này chỉ cho người ấy một hình dạng: áo xám, nón lá, đèn đồng |
| Bia đá, bảng khắc tên | 146 game (20%), phần lớn là bia trắc linh căn hoặc bia cổ trong kỳ ngộ | **Làm theo cách riêng**: bậc đá khắc sẵn tên mình. Trong 6 chỗ khớp đã mở không có chỗ nào dùng ý này |
| Kình địch có tên theo suốt | 120 game (17%) | **Làm nhẹ**: người rửa kiếm bên suối là một trong mười hai người đã có sẵn trên Thiên Kiêu Bảng, không thêm hệ thống mới |
| Hướng dẫn tân thủ, nhiệm vụ nhập môn | 171 game (24%) | **Đã có** từ bản 0.2. Bản này rút ngắn lời hướng dẫn và thêm một mục tiêu (nhận trứng) |
| Mở tính năng dần theo cảnh giới | 102 game (14%) | **Đã có.** Bản này dồn lại cho mỗi tầng của Luyện Khí mở một thứ, và báo trước thứ sắp mở |
| Ưu đãi cho giai đoạn đầu | 24 game (3%), gần như toàn là "quà tân thủ" phát một lần, có game bán bằng tiền thật | **Không làm quà.** Thay vào đó sửa thẳng đường cong: thanh đầu ngắn, nhịp chạm nặng tay hơn ở hai cảnh giới đầu |
| Chuỗi chạm, liên kích | 234 game (32%), nhưng phần lớn là liên kích trong chiến đấu | **Làm theo cách riêng**: chuỗi giữ nhịp năm hơi thở, tính cả nhịp lệch |
| Đốn ngộ, nhập định lúc tu luyện | 242 game (33%). Các chỗ đã mở đều là may rủi: một xác suất nhỏ mỗi lần tu, trúng thì nhân rưỡi hay nhân đôi | **Làm, nhưng không may rủi**: nhập định là do tay người chơi giữ nhịp mà có, thấy trước được qua năm chấm |
| Phản hồi rung của máy | 33 game (5%) | **Làm nhẹ**: rung lúc trúng nhịp, nhập định, đột phá; tắt được ở Thiết lập |
| Đo giữ chân người chơi, bỏ game sớm | 79 game (11%) theo từ khóa, nhưng mở 8 chỗ khớp thì không chỗ nào nói về chuyện này (chữ "retention" ở đó là chuyện giữ dữ liệu, giữ chỉ số qua luân hồi) | Kho không có số liệu để dựa. Bản này dựa vào số đo của chính game |

## Những gì lấy từ kho, những gì tự viết

Lấy từ kho ba bài học, là nguyên tắc chứ không phải mã.

1. Tài liệu thiết kế `终末道劫_游戏设计案.md` của `666lame__project` chia một ván 60 phút thành từng chặng có số phút (tự chương 5 phút, cảnh giới đầu 12 phút) và vẽ luôn đường cảm xúc của người chơi theo thời gian: cảnh giới đầu là "thiên đường", chỗ cao nhất của đường cong, cái khó để về sau. Bản 0.9 của mình thì ngược lại: mười ba phút đầu là quãng chậm dần. Bản này lấy đúng nguyên tắc ấy: đặt số giây cho từng thanh của Luyện Khí trước, rồi mới dò con số.
2. `docs/research_v22.md` của `xiemingxin1145__wobuxian` mở game bằng một người lạ "đi ngang qua" nói với nhân vật chính một câu mà về sau mới lộ là nói dối, và có một luật chặn: trong lúc tự chương, hướng dẫn hay chiến đấu thì các bảng khác không được bật, phải xếp hàng. Bản này giữ cả hai ý: người áo xám nói một câu mà phải nhiều hồi sau mới hiểu, và trong lúc truyện đang mở thì thời gian trong game đứng yên, không bảng nào chen vào.
3. `docs/MERGE_PLAN.md` của `wanglongxiang__fantasy-mobile-game` cho tự chương đi một mạch từ cấp 1 tới cấp 8 trong 16 nút truyện: đoạn đầu lên cấp dồn dập và truyện đi cùng từng cấp. Ở đây chín tầng Luyện Khí đi trong chừng năm phút, tầng 3 có hồi truyện đầu, tầng 2 có kỳ ngộ nối từ truyện mở đầu.

Cách đếm chuỗi giữ nhịp, cách tính nhịp chạm theo giây tu luyện, bậc đá khắc tên và trang riêng của đời sau là tự nghĩ, không lấy từ game nào.

Không chép mã, hình hay tiếng của game nào. Sáu khung tranh tự vẽ bằng nét và mảng màu trên Canvas 2D trong `comic.js`; bản này không thêm thư viện ngoài nào, không thêm tệp hình nào.

## Hình dạng đã chốt

### Truyện mở đầu

Sáu trang, mỗi trang một khung tranh ở trên và hai ba dòng lời dẫn ở dưới. Chạm bất cứ đâu để lật; lần chạm đầu chỉ cho hiện hết lời, lần hai mới lật. Nút Bỏ qua lúc nào cũng có. Xem lại được ở Thiết lập.

1. Đêm mưa năm mười sáu tuổi, một đốm lửa đi xuống núi.
2. Người áo xám xách đèn đồng xin trú dưới hiên. Mưa quất mà lửa không lay.
3. (Màn tạo nhân vật chen vào đây: trắc linh căn, đặt đạo hiệu.) Người ấy đẩy sang quyển Dẫn Khí Quyết: «Thuộc hết thì lên núi, [đạo hiệu].» Đạo hiệu ấy người chơi vừa gõ vào, nhân vật chưa nói với ai.
4. Sáng ra cả làng không ai nhớ đêm qua có khách. Chỉ còn quyển sách, trang cuối dày gấp đôi, dán sáp xám.
5. Hết mùa đông, lên núi. Con đường đá ấy tên là Đăng Tiên Lộ.
6. Bậc đá đầu tiên khắc mười ba cái tên. Cái cuối cùng là tên mình, vụn đá còn chưa kịp trôi.

**Các cú twist và chỗ chúng nối vào game.** Mục đích là để mỗi cú twist ở phần mở đầu đều được trả lời hoặc đẩy tiếp bằng chính lối chơi, chứ không đứng riêng.

- *Người ấy biết đạo hiệu của mình.* Nối vào hồi 2 (hai dòng chữ ở trang cuối) và các hồi sau: người trao sách là ai, vì sao biết.
- *Tên mình đã khắc sẵn.* Mười hai cái tên kia được đặt ngay lúc nhập đạo và chính là mười hai người trên Thiên Kiêu Bảng mở ở tầng 7. Bảng mở ra, người chơi gặp lại đủ mười hai cái tên đã thấy trên bậc đá.
- *Kỳ ngộ đầu tiên của mỗi đời* là người có tên khắc ngay trên tên mình, đang rửa kiếm bên suối: «Ta lên núi trước ngươi ba ngày. Hôm ta tới, tên ngươi đã nằm sẵn ở đó rồi.» Ba cách đáp để lại thiện cảm ban đầu (+8, +15 hoặc −8) của đúng người ấy trên Thiên Kiêu Bảng, và bảng đánh dấu "gặp bên suối".
- *Trang cuối dán sáp* là hồi 1 của cốt truyện sẵn có (mở ở tầng 3): truyện mở đầu cho thấy nó trước một phút.
- *Đời sau* không kể lại từ đầu. Chỉ còn một trang: bậc đá, và ngay trên tên mình là tên các đời trước đã bị gạch đi. Nếu người chơi giữ nguyên đạo hiệu thì lời dẫn là "Nó cũng là tên ngươi".

Không đụng tới điều gì các hồi sau mới tiết lộ (ai trao sách, vì sao quên): truyện mở đầu chỉ đặt câu hỏi.

**Cách vẽ.** `comic.js` vẽ mỗi khung trong hệ 100 đơn vị bề ngang nên màn hình nào cũng phủ kín. Mưa, nước nhỏ giọt, lửa đèn, sương, khói bếp, cánh mai đều chuyển động, chừng 24 hình một giây. Viền tối và hạt giấy là hai lớp CSS phủ lên, khỏi tô lại cả tấm mỗi khung hình. Máy đuối (khung hình tới thưa) thì tự hạ độ nét rồi mới vẽ thưa lại. Tên khắc trên bậc đá dùng phông tiêu đề của game; tên dài tự xếp hai dòng. Trong lúc truyện đang mở, game không chạy và cảnh tu luyện tạm nghỉ.

**Tiếng.** Mưa đêm (tiếng ồn lọc), tiếng lật trang, một tiếng trống trầm ở hai trang có twist. Đều tự tổng hợp như phần còn lại.

### Nhịp độ

- **Thanh tu vi của Luyện Khí:** 18 · 40 · 52 · 68 · 92 · 120 · 158 · 200 · 250 (trước là 40 rồi mỗi tầng gấp rưỡi, tầng 9 cần 1.025).
- **Trúc Cơ:** 3.600 · 6.500 · 11.500 · 20.000 (trước là 7.300 · 11.680 · 18.688 · 29.901). Thấp đi từ một nửa tới một phần ba, để mạch thời gian nối liền từ Luyện Khí sang Kim Đan mà không có bức tường nào. Lúc đầu mình định chỉ bớt 30%, nhưng đo ra thì người chơi tới Trúc Cơ sớm hơn trước tám phút, mang theo ít linh thạch và công pháp hơn, nên thanh đầu của Trúc Cơ phải thấp hơn nữa mới liền mạch.
- **Từ Kim Đan trở đi không đổi một số nào.**
- Tuổi ở Luyện Khí trôi 4 năm một phút (trước là 2,5) cho khớp: người chơi trung bình vẫn Trúc Cơ quanh tuổi bốn mươi, và câu khen "mới ngần ấy tuổi đã Trúc Cơ" vẫn phải giành mới có.
- Ba lần đột phá đầu tiên của một đời không bao giờ hỏng.
- Ở Luyện Khí kỳ ngộ tới 50 tới 90 giây một lần (về sau vẫn 80 tới 160), lần đầu sau chừng nửa phút kể từ tầng 2.
- **Mỗi tầng một thứ mới:** tầng 2 Lịch luyện, tầng 3 hồi truyện đầu, tầng 4 Động phủ, tầng 5 trứng linh thú (trước ở Trúc Cơ trung kỳ), tầng 6 Phường thị, tầng 7 Thiên Kiêu Bảng, rồi Trúc Cơ và đạo lộ. Dòng chữ dưới nút Đột phá báo trước thứ sắp mở.
- Trứng ấm nhanh hơn (0,6 điểm một giây, nhịp hoàn mỹ thêm 4, nhịp lệch thêm 1) để nở trong mấy phút đầu.

### Nhịp chạm

- Một nhịp hoàn mỹ bằng **3 giây tu luyện ở Luyện Khí, 2,25 giây ở Trúc Cơ**, từ Kim Đan trở đi 1,5 giây như cũ. Vì thanh của Luyện Khí ngắn, mỗi nhịp trúng là vài phần trăm thanh, thấy được bằng mắt.
- Chạm sớm hoặc trễ một chút được một phần ba chỗ ấy (trước chỉ 0,15 giây, coi như không). Mỗi hơi thở chỉ tính một lần chạm, nên chạm dồn không lợi gì.
- **Giữ nhịp và nhập định.** Năm chấm dưới thanh tu vi: mỗi hơi thở có một lần chạm trúng hoặc lệch chút ít thì sáng một chấm; bỏ lỡ một hơi hoặc chạm sai hẳn thì tắt hết. Sáng đủ năm là nhập định: thêm ngay hai nhịp hoàn mỹ (ở Luyện Khí và Trúc Cơ; về sau còn một nhịp), kèm chữ hiện trên cảnh, tiếng chuông và máy rung nhẹ. Người mới trúng 4 trên 10 nhịp vẫn nhập định được chừng nửa phút một lần, vì nhịp lệch cũng giữ chuỗi: đây là phần thưởng cho việc giữ đều tay, không phải cho độ chính xác.
- Thanh tu vi nhảy và sáng lên ngay lúc chạm trúng (trước phải chờ nhịp làm mới giao diện, tới 250 mili giây).

Lúc đầu mình thử một cách khác: bảo đảm mỗi nhịp hoàn mỹ ít nhất 5% thanh. Đo thì thấy cách ấy làm thời gian mỗi thanh gần như không còn phụ thuộc vào độ dài thanh với người có chạm, còn người không chạm thì bị bỏ xa gấp bốn. Tính theo giây tu luyện thì nhịp chạm lớn nhỏ theo đúng mọi thứ khác trong game và không tách rời được.

### Việc nhỏ làm thêm sau khi phát hành

Cong chụp màn hình ba món Thiên phẩm bậc 9 +9 và hỏi "pháp bảo này là ngon nhất à". Đúng là nhất, nhưng game không nói: món hết cường hóa được chỉ mất cái nút. Giờ món Thiên phẩm bậc 9 +9 mang nhãn "Kịch trần", món +9 mà phẩm hoặc bậc còn thấp mang nhãn "+9 tối đa", và Cẩm nang ghi rõ ba cái trần (Thiên phẩm, bậc 9, +9) cùng việc tên gọi không đổi chỉ số.

## Số đo sau khi làm

### Năm phút đầu

`node tools/first5.js core.js 300 900`, 300 lượt mỗi kiểu người chơi, cùng một công cụ cho cả hai bản. "Việc" là thứ người chơi thấy đổi khác: đột phá, mục tiêu xong, kỳ ngộ, hồi truyện, tính năng mới, nhận trứng, trứng nở, nhập định.

| Người mới (trúng 4 trên 10 nhịp, bấm chậm vài giây) | Bản 0.9 | Bản 0.10 |
|---|---|---|
| Đột phá trong 5 phút | 6 lần | 9 lần |
| Tổng số việc trong 5 phút | 26 | 45 |
| Lên từng tầng lúc | 0:41 · 0:52 · 1:26 · 2:22 · 3:35 · 4:46 · 7:03 · 10:40 | 0:24 · 0:43 · 0:58 · 1:23 · 2:00 · 2:36 · 3:21 · 3:52 |
| Mỗi thanh mất (giây) | 41 · 15 · 31 · 53 · 71 · 76 · 133 · 220 | 24 · 17 · 17 · 26 · 35 · 38 · 42 · 34 · 50 |
| Kỳ ngộ đầu tiên | 1:17 | 0:54 |
| Động phủ | 1:26 | 0:58 |
| Nhận trứng, rồi trứng nở | 13:29, 14:08 | 1:35, 3:07 |
| Trúc Cơ, chọn đạo lộ | 13:28 | 4:44 |
| Quãng lặng dài nhất trong 5 phút (trung vị, và mức mà 9 trên 10 lượt không vượt) | 59 giây, 79 giây | 32 giây, 43 giây |
| Quãng lặng ấy nếu không tính nhập định là một việc | 59 giây, 79 giây | 42 giây, 59 giây |

| Hai kiểu người chơi khác | Bản 0.9 | Bản 0.10 |
|---|---|---|
| Người quen tay (trúng 7 trên 10): Trúc Cơ lúc | 12:40 | 3:21 |
| Người quen tay: quãng lặng dài nhất | 64 giây | 23 giây |
| Người ngồi nhìn (không chạm nhịp, không làm mục tiêu): sau 5 phút | tầng 5, 4 lần đột phá | tầng 6, 5 lần đột phá |
| Người ngồi nhìn: quãng lặng dài nhất | 84 giây | 60 giây |

**Ba chỉ tiêu đặt ra từ đầu, tính cho người mới:**

- Không quãng lặng nào quá 30 giây: **chưa đạt, 32 giây** (bản 0.9 là 59). Hụt hai giây, và chỉ được vậy khi tính mỗi lần nhập định là một việc; không tính thì 42 giây. Các quãng dài còn lại nằm ở tầng 6 tới tầng 9, mỗi thanh 35 tới 50 giây. Đã thử cho kỳ ngộ dày thêm và rút ngắn hai thanh cuối: con số không nhúc nhích, nên giữ nguyên chứ không ép cho đạt.
- Có đồ chơi mới trong 3 phút: **đạt.** Động phủ 0:58, trứng 1:35, trứng nở 3:07.
- Tới Trúc Cơ sau 4 tới 7 phút chơi: **đạt, 4:44.** Cộng chừng một phút xem truyện và tạo nhân vật thì việc chọn đạo lộ tới vào khoảng phút thứ sáu kể từ lúc mở game.

Người chơi giả lập của `first5.js` chỉ biết làm theo dòng Mục tiêu, nên từ Trúc Cơ trở đi nó yếu hơn người thật (không nâng động phủ, không đổi công pháp). Số của nó chỉ nên đọc cho Luyện Khí; từ Trúc Cơ thì đọc bảng dưới.

### Từ Luyện Khí sang Kim Đan không có bức tường

Số phút cho từng tiểu cảnh giới, trung vị 40 lượt (`SIM_STEPS=1 node tools/sim.js core.js 17 40 ...`). Chín số đầu là Luyện Khí, bốn số giữa là Trúc Cơ, bốn số cuối là Kim Đan.

| Kiểu người chơi | Bản | Luyện Khí | Trúc Cơ | Kim Đan |
|---|---|---|---|---|
| Kiếm tu, tay nghề vừa, chủ động | 0.9 | 0,4 · 0,6 · 0,7 · 0,8 · 1,4 · 1,6 · 1,4 · 1,6 · 2,5 | 1,8 · 2,4 · 2,6 · 4,1 | 3,1 · 5,0 · 6,8 · 8,6 |
| | 0.10 | 0,1 · 0,3 · 0,3 · 0,3 · 0,5 · 0,6 · 0,7 · 0,8 · 0,7 | 1,0 · 1,5 · 1,8 · 3,0 | 2,9 · 4,9 · 7,0 · 8,9 |
| Không chọn đạo, tay nghề vừa, nhàn | 0.9 | 0,7 · 0,9 · 1,1 · 1,3 · 2,0 · 1,7 · 1,8 · 2,3 · 3,2 | 2,6 · 4,5 · 5,6 · 8,4 | 8,4 · 12,0 · 13,7 · 18,3 |
| | 0.10 | 0,3 · 0,7 · 0,8 · 0,7 · 1,0 · 1,0 · 0,9 · 0,8 · 0,8 | 1,8 · 3,0 · 3,8 · 5,7 | 8,6 · 11,9 · 14,4 · 19,3 |

Mỗi thanh dài hơn thanh trước một chút, suốt từ tầng 1 tới Kim Đan. Chỗ dốc nhất còn lại là người chơi nhàn lúc vừa vào Trúc Cơ (0,8 lên 1,8 phút). Kim Đan đi đúng như bản 0.9: bản này không đổi gì từ đó trở đi.

### Cả đời tu gần như không đổi

Số phút tới lúc phi thăng, trung vị 60 lượt mỗi cấu hình.

| Kiểu người chơi | Bản 0.9 | Bản 0.10 | Chênh |
|---|---|---|---|
| Kiếm tu, tay nghề vừa, chủ động | 343 | 331 | −3,5% |
| Đan tu, tay nghề vừa, chủ động | 337 | 332 | −1,5% |
| Thể tu, tay nghề vừa, nhàn | 428 | 415 | −3,0% |
| Trận tu, tay nghề vừa, nhàn | 418 | 416 | −0,5% |
| Không chọn đạo, chủ động | 595 | 578 | −2,9% |
| Kiếm tu, tay nghề giỏi, chủ động | 334 | 328 | −1,8% |
| Đời thứ hai, Kiếm tu (40 lượt) | 238 | 236 | −0,8% |
| Đời thứ tư, Đan tu (40 lượt) | 176 | 167 | −5% |

Mười phút rút được ở đầu game là gần hết phần chênh: tới Kim Đan sớm hơn chừng 10 phút (phút 11 thay vì 22 với người chủ động, phút 20 thay vì 32 với người nhàn), tới Nguyên Anh sớm hơn chừng 10 phút, rồi từ đó hai bản đi song song. Sai số của phép đo ở cỡ mẫu này chừng 3%.

### Kiếp đầu tiên phải bù

Người chơi tới kiếp Kim Đan sớm hơn mười phút thì hộ giáp mỏng hơn, mỗi đạo lôi vì thế nặng thêm chừng một phần sáu. Đo số đời có độ kiếp Kim Đan hỏng trên 150 đời mỗi cấu hình:

| Kiểu người chơi | Bản 0.9 | Bản 0.10 chưa bù | Bản 0.10 (đã bù) |
|---|---|---|---|
| Không đỡ được nhịp nào, nhàn | 32 đời | 59 đời | 24 đời |
| Năm cấu hình tay nghề vừa, cộng lại (750 đời) | 11 đời | 15 đời | 9 đời |

Cách bù: hệ số lôi kiếp Kim Đan từ 0,33 xuống 0,30. Thử cả 0,29 và 0,28 thì người không đỡ được nhịp nào chỉ còn hỏng 10 và 8 đời trên 150, tức là dễ hơn hẳn bản 0.9; chọn 0,30 để kiếp đầu vẫn là một cái kiếp. Các kiếp từ Nguyên Anh trở đi không đổi.

### Các bộ thử

Chạy trên đúng những tệp được phát hành (so mã băm trước và sau).

- Trong Node: `first-check.js` 326 phép thử (mới), `lt-check.js` 195, `ld-check.js` 104, `story-check.js` 682 dòng lời văn.
- Trong Chromium khung điện thoại: `intro-flow.js` (mới) 16 trên 16 bước ở cả ba mức đồ họa; `smoke.js` 40 trên 40 ở cảnh Cổ điển và cảnh 3D bản nhẹ; `lt-flow.js` 14 trên 14 ở hai mức ấy; `gfx-check.js` 12 trên 12 ở 3D và 3D bản nhẹ; `story-flow.js` qua. Không lỗi console.
- `intro-flow.js` thử: truyện tự hiện lần đầu mở game; chạm lần đầu chỉ cho hiện hết lời; đạo hiệu vừa đặt nằm trong lời thoại; tên trên bậc đá khớp tên trong game; thời gian không trôi lúc xem truyện; bỏ qua cả hai nửa; xem lại từ Thiết lập; tắt máy giữa chừng rồi mở lại; trang của đời sau; màn hình 320×568 không cắt chữ; thanh tu vi không tràn ngang khi số lớn; năm chấm, nhập định, chạm dồn; kỳ ngộ đầu tiên và thiện cảm để lại; trứng ở tầng 5; Thiên Kiêu Bảng dùng đúng mười hai cái tên.
- Các bộ thử cũ bắt được một lỗi thật của bản này trước khi phát hành: năm chấm giữ nhịp lúc đầu nằm chung dòng với con số tu vi, tới cảnh giới cao số dài ra thì cả trang bị tràn ngang. Đã dời năm chấm ra cuối thanh.

## Chưa kiểm chứng được

- **Chưa ai chơi thử trên điện thoại thật.** Mọi số đo ở trên là của người chơi giả lập. Câu hỏi thật ("năm phút đầu có vui hơn không") chỉ người chơi thật trả lời được; người đã nhắn lời phản hồi là người thử tốt nhất.
- **Người chơi giả lập "mới" là mình đoán**: trúng 4 trên 10 nhịp, lệch 4 trên 10, bấm chậm 6 giây. Người thật có thể chậm hơn nhiều ở lần đầu thấy vòng nhịp, hoặc không đọc dòng Mục tiêu.
- **Nét vẽ của truyện** mới có mình xem. Bản nháp ba trang đã gửi Cong trước khi vẽ nốt; ba trang còn lại (quyển sách, sáng hôm sau, đường lên núi) Cong chưa thấy lúc bản này phát hành.
- **Tiếng mưa, tiếng lật trang, tiếng trống, tiếng chuông nhập định** chưa ai nghe. Máy thử không có loa.
- **Rung** chưa thử trên máy thật. Trình duyệt trên iPhone không hỗ trợ; trong khung xem của ứng dụng Claude có thể bị chặn. Cả hai trường hợp đều chỉ là không rung, không lỗi.
- **Tốc độ vẽ truyện trên máy yếu**: máy thử vẽ mỗi khung hình chừng 14 mili giây bằng phần mềm, chậm bốn lần thì 60 tới 75 mili giây. Có cơ chế tự hạ độ nét rồi vẽ thưa lại, nhưng chưa thấy nó chạy trên một cái điện thoại cũ thật.
- **Phông chữ**: tên khắc trên bậc đá dùng phông tiêu đề tải từ Google Fonts. Mạng chậm thì mấy giây đầu là phông dự phòng, tên có thể xuống hai dòng nhiều hơn.
- **Đường cảm xúc**: bài học lấy từ kho nói cảnh giới đầu nên là chỗ cao nhất. Bản này làm cho nó nhanh và dày việc hơn, còn có "cao" thật hay không thì chưa đo được.
