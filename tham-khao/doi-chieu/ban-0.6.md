# Đối chiếu bản 0.6 "Chuyện để kể" với kho tham khảo

Ngày 2026-12-08. Tệp này ghi vì sao bản 0.6 được làm như vậy: từng ý đem ra so với kho, rồi các số đo sau khi làm xong. **Có lộ nội dung cốt truyện.** Ai muốn chơi trước thì đọc sau.

Cách đọc cột bằng chứng: "x game" là số game trong 725 game đã xác nhận mà các tệp của nó nhắc tới ý đó từ 3 lần trở lên. Đếm bằng `cong-cu/dem_y.py`, kết quả đầy đủ ở `rut-ra/y-ban-0.6.json`. Đây là dò từ khóa nên chỉ nên hiểu là "nhiều, vừa, hiếm". Mỗi ý mình mở tay 6 chỗ ngẫu nhiên để xem có đúng không; con số "đúng x trên 6" ghi kèm bên dưới.

## Kết luận từng ý

| Ý trong bản 0.6 | Bằng chứng | Kết luận |
|---|---|---|
| Truyện ký tự chép mọi việc lớn của đời tu | 154 game (21%), đúng 4 trên 6. Tài liệu `szylover__xiuxian-game/docs/specs/T0068-cultivation-chronicle.md` làm đúng kiểu này: mỗi việc lớn ghi thành một bản ghi có loại, có tuổi, giữ lại qua các đời | **Làm.** Ghi sự thật trước, lúc xem mới viết thành câu. Thêm một bước mà tài liệu kia không có: viết thành văn biên niên và chép ra ngoài được |
| Cốt truyện chia hồi, mỗi đại cảnh giới một hồi | 144 game (20%), đúng 5 trên 6. Dò rộng hơn (mọi kiểu cốt truyện) thì 51%. Tài liệu `ChurchTao__Daoyou/docs/main-story-design.md` buộc mỗi màn truyện phải nối vào địa điểm và cách chơi thật; màn đánh nhau thì lấy kết quả trận thật | **Làm, kèm một luật:** lựa chọn nào cũng phải đổi một thứ thật trong game (một đệ tử, một trận đấu thật, điểm pháp tắc, hảo cảm), không có lựa chọn chỉ đổi lời văn |
| Lựa chọn cộng vào ba hướng Tình, Đạo, Chấp | 120 game (17%) có lựa chọn rẽ nhánh, đúng 4 trên 6. Gần như tất cả dùng một trục thiện ác hoặc chính tà | **Làm khác đi.** Ba hướng không có hướng nào là "xấu": Chấp thường lợi hơn về con số, Tình thường tốn kém hơn nhưng mở nhiều kết cục hơn |
| Sáu kết cục lúc phi thăng | 54 game (7%), đúng 6 trên 6. Hiếm. Các game có làm thì thường kèm bảng sưu tầm kết cục và một kết cục ẩn phải gom đủ vật gì đó | **Làm.** Có bảng "kết cục đã thấy" và một kết cục thứ sáu phải gom đủ ba manh mối |
| Luân hồi sau kết cục, mang di sản sang đời sau | Luân hồi là hệ thống có ở khoảng 54% game; riêng "di sản mang qua các đời" dò được 71 game (10%), đúng 4 trên 6. Hai tài liệu đọc kỹ: `101-reincarnation.md` (cùng kho với tài liệu truyện ký) mời luân hồi ngay ở màn tổng kết, di sản cộng dồn nhưng có trần; `whouare-dot__xiantu/docs/版本规划.md` giữ "hiểu biết và quan hệ", bỏ "tài sản", đời sau phải nhanh hơn đời trước, kết cục thật cần manh mối chỉ gặp được sau khi đã luân hồi, và có nút xem lại kết cục | **Làm**, theo đúng bốn nguyên tắc ấy. Khác ở hai chỗ: không ép luân hồi (muốn thì tu tiếp), và kết cục thứ sáu tới được ngay ở đời thứ hai thay vì phải năm đời |
| Ba chuỗi kỳ ngộ nhiều bước | 60 game (8%), đúng 6 trên 6 | **Làm.** Mỗi chuỗi ba bốn bước, bước sau tùy cách xử bước trước |
| Hồi truyện và chuỗi kỳ ngộ không bao giờ hết hạn | Nhiệm vụ có hạn giờ chỉ dò được ở 16 game (2%). Ghi chú game thương mại (`game/game-thuong-mai.md`): người chơi Mịch Trường Sinh kể chuyện lỡ nhiệm vụ có hạn rồi mất luôn | **Luật cứng.** Tới chậm thì vẫn gặp. Riêng hồi chín (đêm trước lôi kiếp cuối) nếu lỡ thì bỏ qua, vì kể sau khi đã phi thăng thì vô nghĩa |
| Người trao sách quay lại dưới dạng tàn ảnh | "Tàn hồn, khí linh" có ở 178 game (25%), nhưng mở ra xem thì gần hết chỉ là chi tiết trong lời văn, không phải nhân vật dẫn dắt | **Giữ**, và lật ngược lại: tàn ảnh không dạy gì, mà hỏi người chơi xem mình từng là ai |

## Những gì lấy từ kho, những gì tự viết

Lấy từ kho là **cách làm**: ghi việc theo loại rồi mới viết thành câu; lựa chọn phải nối vào hệ thống thật; luân hồi giữ hiểu biết bỏ tài sản; kết cục thật cần manh mối chỉ có ở đời sau; nút xem lại kết cục.

Tự viết là **toàn bộ lời văn và tình tiết**: quyển sách có trang cuối dán sáp, hai dòng chữ, tấm bia, ngọn đèn, lão chép sách, kẻ cuối bảng, con hạc. Không câu nào, nhân vật nào lấy từ kho. Tài liệu của `xiantu` có một kết cục thật xoay quanh câu hỏi "vì sao phải phi thăng"; hồi bảy của mình ("Tu để làm gì") và hai kết cục dập đèn, vạn đăng cùng hỏi câu đó, nên ghi lại ở đây cho rõ là có trùng ý, không trùng chuyện.

## Hình dạng đã chốt

- **Tiền đề.** Người phi thăng không thành tiên mà thành người giữ ngọn đèn soi đường cho kẻ dưới, và giữ đèn thì quên hết. Vị tu sĩ trao sách ở màn mở đầu là người giữ đèn đời trước, xuống tìm người thay. Chữ "Đăng" trong tên game có thêm nghĩa là đèn.
- **Mười hồi.** Hồi một ở Luyện Khí tầng 3, hồi hai tới hồi tám khi lên từng đại cảnh giới, hồi chín lúc tu vi Độ Kiếp vừa đầy, hồi mười lúc phi thăng. Mỗi hồi ba lựa chọn, mỗi lựa chọn cộng 1 điểm vào một hướng. Vị trí của ba hướng được trộn giữa các hồi để bấm đại một chỗ không ra một hướng.
- **Ba manh mối.** Lời dặn ở trang cuối (mất nếu nóng lòng cạy trang, tìm lại được qua lão chép sách), bí mật của tấm bia (hồi năm hoặc hồi tám), nét chữ (chỉ nhận ra từ đời thứ hai).
- **Sáu kết cục.** Giữ đèn: ai cũng chọn được. Về lại nhân gian: Tình từ 3, hoặc có tông môn, đệ tử, tri kỷ. Độc chiếm tiên hỏa: Chấp từ 3. Thay nhau giữ đèn: hai tri kỷ. Dập đèn: hai manh mối đầu. Vạn đăng: từ đời thứ hai, đủ ba manh mối và có người cùng giữ lửa. Lựa chọn còn khóa ghi rõ thiếu gì.
- **Đoạn "về sau".** Mỗi kết cục kèm vài dòng lấy từ chính những việc người chơi đã làm: làng cũ, đứa trẻ, người tới tranh sách, tôn chỉ khắc trên cổng núi, hiệu sách, kẻ cuối bảng, con hạc.
- **Luân hồi.** Giữ: số đời, kết cục đã thấy, đạo quả, manh mối, một dòng tóm tắt mỗi đời. Di sản mỗi đời đã qua: tu luyện +50% (trần +150%), ngộ tính +1 (trần +2), thêm một lần trắc lại linh căn (trần 3). Mỗi kết cục cho một đạo quả, có tác dụng từ đời sau.
- **Giao diện.** Chỉ chữ và nút, đúng luật "hệ thống mới chưa làm tranh, tới 0.8 làm một lượt".

## Số đo sau khi làm

Lấy từ `tools/sim.js`, mỗi kiểu người chơi 7 lượt, lấy trung vị. Nhiễu giữa các lần chạy khoảng 10%.

**Nhịp độ đời đầu không đổi.** Phi thăng sau 358 tới 415 phút với người chơi chủ động (bản 0.5: 345 tới 400). Phần thưởng của các hồi nhỏ: người luôn chọn Chấp và người luôn chọn Tình về đích chênh nhau ít hơn mức nhiễu.

**Hồi truyện rải đều.** Kiếm tu tay nghề vừa gặp mười hồi ở các phút 1, 10, 21, 45, 76, 123, 175, 228, rồi hai hồi cuối sát lúc phi thăng.

**Ba chuỗi kỳ ngộ đều đi hết** trong mọi lượt mô phỏng. Lần chạy đầu thì không: bước hai của chuỗi lão chép sách đòi 15 linh thảo, người chơi giả lập luôn đem linh thảo đi luyện đan nên chuỗi kẹt tới khoảng phút 300, lúc nhân vật đã 1.800 tuổi mà lão vẫn còn sống. Đã sửa: thêm lựa chọn "lên núi hái giúp lão", tốn hai phút tu luyện.

**Truyện ký** mỗi đời dài 53 tới 60 việc, khoảng 4.500 tới 5.000 ký tự. Hai chỗ lặp đã sửa sau khi đọc bản mô phỏng: câu "sớm hơn người thường cả một đời" từng xuất hiện ở mọi cảnh giới (nay chỉ một lần mỗi đời), và người chơi kết thân với cả bảng thì truyện ký thành danh sách tên (nay mỗi loại quan hệ chỉ chép ba người đầu).

**Kết cục mở ra ở đời đầu** (số lượt trên 7):

| Kiểu chọn | Giữ đèn | Về nhân gian | Thay nhau giữ | Độc chiếm | Dập đèn |
|---|---|---|---|---|---|
| Ngẫu nhiên | 7 | 7 | 7 | 4 tới 5 | 3 tới 5 |
| Luôn Tình | 7 | 7 | 7 | 0 | 0 |
| Luôn Đạo | 7 | 7 | 7 | 0 | 7 |
| Luôn Chấp | 7 | 7 | 7 | 7 | 0 |

**Đời sau nhanh hơn đời trước.** Kiếm tu tay nghề vừa: 369, 278, 211, 190 phút cho đời một tới đời bốn, tức ngắn đi 25%, 43%, 49%. Mức di sản thử đầu tiên là +30% mỗi đời thì đời hai chỉ ngắn đi 17%, vì tu nhanh hơn nhưng linh thạch không nhiều hơn nên động phủ và công pháp bị tụt lại; vì thế nâng lên +50%. Ở đời hai, người chơi giả lập mở được kết cục thứ sáu trong cả 7 lượt, với giả định đời một đã tìm đủ hai manh mối đầu.

**Kiểm thử.** `tools/story-check.js` đi qua mọi hồi, mọi lựa chọn, mọi bước của ba chuỗi, sáu kết cục, một vòng luân hồi và bản lưu cũ: 682 dòng lời văn, không dòng nào hỏng. `tools/smoke.js` có thêm 4 bước cho bản này, cả 32 bước đều qua, không lỗi console.

## Chưa kiểm chứng được

- Chưa ai chơi thật. Lời văn hay dở mới chỉ có mình tự đọc.
- Người chơi giả lập tặng lễ và luận đạo rất chăm nên lượt nào cũng có hai tri kỷ. Với người thật, "thay nhau giữ đèn" sẽ hiếm hơn bảng trên.
- "Về lại nhân gian" gần như luôn mở, vì tới Hợp Thể ai cũng có đệ tử hoặc tông môn. Mình để vậy có chủ ý (giữ đèn hay về là lựa chọn gốc của hồi cuối), nhưng nếu thấy nhạt thì siết lại.
- Đời hai vẫn dài chừng bốn tiếng rưỡi chơi chủ động.
- Bản lưu từ bản 0.5 được kể bù các hồi đã lỡ, cách nhau 90 giây. Lời các hồi viết ở thì hiện tại của cảnh giới đó nên đọc lúc đã lên cao sẽ hơi lệch; mỗi hồi kể bù có ghi "chuyện cũ kể lại".

## Ý ghi lại cho các bản sau

- Con hạc trong chuỗi kỳ ngộ có thể thành linh thú đầu tiên (linh thú có ở khoảng 49% game, mình vẫn chưa có).
- `xiantu` ở bản kế của họ cho mỗi đời một "kiếp số" riêng để các đời không giống nhau. Luân hồi của mình hiện mới khác nhau nhờ lựa chọn và đồng đạo mới.
- Thành tựu cho từng kết cục: hợp với bản 0.8.
- Truyện ký là thứ dễ đem khoe nhất: bản 0.7 (người thật) có thể cho xem truyện ký của người khác.
