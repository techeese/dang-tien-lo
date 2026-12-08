# Đối chiếu bản 0.7 "Người thật" với kho tham khảo

Ngày 2026-12-08. Tệp này ghi vì sao bản 0.7 được làm như vậy: từng ý đem ra so với kho, rồi các số đo sau khi làm xong.

Bản 0.7 thêm **Lôi Đài**: nơi đấu với "bóng" của người chơi thật. Quyết định gốc là của Cong: chưa dựng bảng chung tự cập nhật, chỉ làm mã bóng chép tay, không máy chủ, chạy được ở cả bản artifact lẫn trang GitHub Pages.

Cách đọc cột bằng chứng: "x game" là số game trong 725 game đã xác nhận mà các tệp của nó nhắc tới ý đó từ 3 lần trở lên. Đếm bằng `cong-cu/dem_y.py`, kết quả đầy đủ ở `rut-ra/y-ban-0.7.json`. Đây là dò từ khóa nên chỉ nên hiểu là "nhiều, vừa, hiếm". Hai ý hiếm nhất được mở tay bằng `cong-cu/soi_y.py`; con số "đúng x trên 7" ghi kèm.

## Kết luận từng ý

| Ý trong bản 0.7 | Bằng chứng | Kết luận |
|---|---|---|
| Đấu với ảnh của người chơi khác, không cần hai bên cùng có mặt | 7 game (1%), mở tay thì đúng 3 tới 4 trên 7. Hiếm, và game nào có cũng dựa vào máy chủ. Tài liệu đọc kỹ: `liyw0205__nonebot_plugin_spirit_pet/docs/GAMEPLAY.md`, mục 论剑: thách đấu thẳng vào ảnh của người kia, không cần họ có mặt hay đồng ý; bên giữ đài là ảnh nên không mất sức, không dính thời gian chờ; có thêm kiểu 切磋 không tốn gì và không thưởng gì. Trang duyệt kế hoạch sản phẩm trong kho `negisp7__wrist-jianghu-prd-review` có một mục "异步PVP论剑台": đấu với dữ liệu ảnh của người khác, trận tự diễn, người thắng được danh vọng | **Làm**, giữ đúng các luật ấy: bóng không cần chủ có mặt; bóng không đổi gì dù thắng hay thua; chỉ người thách đấu được hoặc mất; trận tự diễn sau ba nhịp chạm; thắng được chút danh vọng tông môn |
| Bóng đi bằng mã chép tay, không qua máy chủ | "Mã chia sẻ" dò được 132 game (18%), nhưng mở ra thì gần hết là xuất và nhập bản lưu của chính mình. Chưa thấy game nào trong kho gửi đối thủ cho nhau bằng mã | **Làm. Đây là phần tự nghĩ**, sinh ra từ ràng buộc: chưa có máy chủ, và game đang chạy ở hai nơi không chung dữ liệu |
| Đấu đồng cảnh (ép bóng về cảnh giới của người thách đấu) | 167 game (23%) nhắc tới, nhưng phần lớn là luật áp chế cảnh giới (cao đè thấp) và cả lời văn tiểu thuyết nằm lẫn trong kho. Ý "ép hai bên về cùng cảnh giới để so tài" thì ít | **Làm.** Không có nó thì người mới được rủ vào chơi không bao giờ thắng nổi bóng của người rủ |
| Chiến báo | 227 game (31%), phổ biến | **Làm bản tối giản:** một câu kể kết quả, chép ra được, kèm link mang bóng của mình để người kia đấu lại. Không có máy chủ thì đây là cách duy nhất để chủ bóng biết mình vừa bị thách |
| Danh sách bạn bè | 34 game (5%) | **Không làm riêng.** Danh sách bóng trên Lôi Đài chính là danh sách bạn |
| Lượt thách đấu có hạn | 57 game (8%), thường tính theo ngày | **Làm khác đi:** 3 lượt có thưởng, 10 phút hồi một lượt, hết lượt vẫn đấu được. Không tính theo ngày, vì game này không ép ai quay lại đúng giờ (cũng là lý do không có điểm danh) |
| Đấu với chính mình | 19 game (3%), mở tay thì đúng khoảng 5 trên 7, hầu hết là tâm ma mang hình mình. `helays__ember-cultivation/doc/16-数值设计.md` đặt tâm ma bằng 1,00 / 0,95 / 0,95 / 1,00 lần chỉ số của người chơi | **Làm theo hai đường:** dán mã của chính mình thì có một trận ngang ngửa; và mỗi lần luân hồi, đời vừa qua thành một bóng trên Lôi Đài của chính mình |
| Chống gian lận | 123 game (17%) nhắc tới tổng kiểm hay chống sửa, phần lớn là tổng kiểm của tệp tài nguyên | **Không làm được, và game nói thẳng điều đó.** Không có máy chủ thì không ngăn được ai tự viết một mã thật mạnh. Xem mục "Vì mã sửa được" bên dưới |

## Những gì lấy từ kho, những gì tự viết

Lấy từ kho là **luật của bên giữ đài**: ảnh không cần chủ có mặt, ảnh không bị ảnh hưởng, người thách đấu tự chịu phần của mình. Và một mốc số: ảnh của chính mình nên là một trận xấp xỉ ngang ngửa.

Tự nghĩ là **toàn bộ phần không máy chủ**: gói sức của một người vào hai con số, mã chép tay, đường link tự nhận bóng, cách ép về cùng cảnh giới, bóng tiền kiếp. Không có mã nguồn hay lời văn nào lấy từ kho.

## Hình dạng đã chốt

- **Chỗ đặt.** Lôi Đài mở ở Luyện Khí tầng 7, cùng lúc với Thiên Kiêu Bảng, nằm ngay dưới thẻ ấy ở mục Nhân vật. Chỉ chữ và nút, đúng luật "hệ thống mới chưa làm tranh, tới 0.8 làm một lượt".
- **Một bóng là hai con số.** Tiểu cảnh giới `s` và hệ số `c`, nghĩa là: một đối thủ chuẩn có 100·P(s)·c máu và 12·P(s)·c công thì ngang ngửa với chủ của bóng (P là bậc sức của cảnh giới, dùng chung với yêu thú). `c` được dò bằng chính công thức ước lượng trận đấu của game, nên nó gói hết pháp bảo, tâm pháp, pháp tắc, tông môn, đạo quả. Kèm theo là tay nghề bắt nhịp `k` của chủ bóng (tỉ lệ chạm trúng nhịp lúc thổ nạp trong đời ấy), cho bóng thêm tối đa 30% công.
- **Mã.** `DTL1.` + dữ liệu + `.` + 5 ký tự tổng kiểm. Dữ liệu là một mảng 15 trường: bản, dấu nhận dạng ngẫu nhiên, đạo hiệu, cảnh giới, linh căn, đạo lộ, hệ số sức, tay nghề nhịp, đời thứ mấy, số kết cục đã thấy, kết cục đời này, tên tông môn, hạng Thiên Kiêu Bảng, lời nhắn, giờ chép. Dài 95 tới 270 ký tự. Ngoài 15 trường ấy không có gì trong bản lưu đi theo.
- **Gửi.** Nút Chép lời mời tạo một tin nhắn kèm link `https://techeese.github.io/dang-tien-lo/#b=<mã>` (dài nhất chừng 310 ký tự). Máy có bảng chia sẻ thì thêm nút gửi thẳng sang ứng dụng khác. Trình duyệt chặn bộ nhớ tạm thì hiện ô chữ để chép tay.
- **Nhận.** Mở link: người đã có nhân vật thì bóng hiện ngay; người chưa có thì màn tạo nhân vật báo ai đang mời, tạo xong bóng chờ sẵn (tải lại trang giữa chừng cũng không mất). Hoặc dán cả tin nhắn vào ô Dán mã bóng: game tự tìm đoạn mã trong đó. Cùng một người gửi mã mới thì bóng cũ được thay, thành tích đã đấu giữ nguyên.
- **Hai kiểu đấu.** Đấu đúng sức: gặp bóng ở cảnh giới thật của nó. Đấu đồng cảnh: lấy "độ hơn người" của bóng, tức `c` chia cho mặt bằng người chơi ở cảnh giới của nó, chặn trong khoảng 0,25 tới 4, rồi đem tỉ lệ ấy về cảnh giới của người thách đấu. Mặt bằng là trung bình nhân của hai bảng sức `TH_CL` và `TH_CH` đã đo từ bản 0.5.
- **Trận đấu.** Ba vòng nhịp như tỷ thí trên Thiên Kiêu Bảng (mỗi nhịp trúng thêm 8% công, hoàn mỹ 12%), rồi trận tự diễn bằng đúng hàm đánh yêu thú. Mỗi bóng đấu xong chờ 5 phút. Sinh mệnh dưới 50% thì không lên đài; thua thì còn ít nhất 30%.
- **Vì mã sửa được.** Phần thưởng nhỏ: tu vi bằng 45 giây tu luyện nhân với độ khó của trận (chặn trong 0,3 tới 1,5, tức 14 tới 68 giây), 6 danh vọng tông môn, và 2% minh ngộ nếu độ khó từ 0,6. Có 3 lượt thưởng, 10 phút hồi một lượt. Bóng có độ khó dưới 0,3 thì thắng không thưởng và không mất lượt. Mọi trường trong mã bị ép về khoảng hợp lệ lúc đọc; chữ bị lọc ký tự dùng được làm mã HTML rồi mới hiện ra. Tổng kiểm chỉ để bắt lỗi chép thiếu.
- **Bóng mẫu.** Ba bóng do game dựng, ghi rõ không phải người thật, sức bằng 0,6, 0,95 và 1,4 lần mặt bằng. Để ai chưa có bạn cũng thử được, và lối tu nào cũng có đối thủ vừa tầm.
- **Bóng tiền kiếp.** Lúc luân hồi, đời vừa qua thành một bóng. Giữ ba đời gần nhất. Danh sách bóng và dấu nhận dạng đi theo qua các đời; lượt thưởng và đồng hồ chờ thì tính lại từ đầu.
- **Giới hạn.** 30 bóng người thật, cộng bóng mẫu và bóng tiền kiếp.
- **Truyện ký** chép hai việc: lần đầu thắng bóng của một người thật, và lần đầu thắng bóng tiền kiếp.

## Số đo sau khi làm

Lấy từ `tools/sim.js`, mỗi kiểu người chơi 5 lượt (riêng phép đo thời gian tới Luyện Khí tầng 7 là 9 lượt), lấy trung vị. Nhiễu giữa các lần chạy khoảng 10%. Người chơi giả lập chỉ đấu đồng cảnh với ba bóng mẫu.

**Người được mời phải chơi bao lâu mới lên đài được.** Tới Luyện Khí tầng 7 mất 4 tới 5 phút nếu có chạm nhịp, 7 phút nếu để game tự chạy.

**Sức của người chơi so với mặt bằng** (1,00 là đúng mặt bằng), lúc vừa tới từng đại cảnh giới:

| Kiểu người chơi | Trúc Cơ | Kim Đan | Nguyên Anh | Hóa Thần | Luyện Hư | Hợp Thể | Đại Thừa | Độ Kiếp | Chân Tiên |
|---|---|---|---|---|---|---|---|---|---|
| Kiếm tu, tay nghề vừa, chủ động | 1,03 | 1,10 | 1,17 | 1,33 | 1,46 | 1,58 | 1,69 | 1,61 | 1,58 |
| Thể tu, tay nghề khá, chủ động | 0,83 | 1,08 | 1,10 | 1,15 | 1,43 | 1,65 | 1,73 | 1,75 | 1,70 |
| Đan tu, tay nghề vừa, chủ động | 0,97 | 0,94 | 0,92 | 0,78 | 0,68 | 0,65 | 0,68 | 0,62 | 0,59 |
| Trận tu, tay nghề vừa, chủ động | 0,99 | 0,92 | 0,84 | 0,72 | 0,65 | 0,61 | 0,63 | 0,60 | 0,59 |
| Đan tu, không chạm nhịp, để tự chạy | 0,99 | 0,88 | 0,85 | 0,77 | 0,76 | 0,65 | 0,66 | 0,65 | 0,61 |

Ở Trúc Cơ ai cũng quanh 1. Về cuối, Kiếm tu và Thể tu lên chừng 1,6 tới 1,75, Đan tu và Trận tu xuống chừng 0,6. Khoảng chặn 0,25 tới 4 bao trọn dải này. Chính bảng này là lý do đổi từ hai bóng mẫu (0,9 và 1,35) sang ba: với hai bóng cũ, Đan tu và Trận tu cuối game không thắng nổi bóng nào.

**Phần thưởng nhỏ đúng như định.** Cả một đời, người chơi giả lập thu về trên Lôi Đài lượng tu vi bằng 14 tới 28 phút tu luyện, trong một đời dài 300 tới 540 phút. So thời gian phi thăng giữa có và không lên đài ở bốn cặp: nhanh hơn 14%, 6%, 2% và chậm hơn 2%. Với mức nhiễu 10% thì chỉ nói được rằng lợi ích cỡ 5%, không hơn.

**Kiểm thử.** `tools/ld-check.js`: 104 phép thử trong Node (mã đi và về, chữ có dấu, mã bị ngắt dòng, mã hỏng, mã giả với mọi trường quá khổ, soi gương ở bảy cảnh giới, đấu đồng cảnh hai chiều, thưởng và lượt, 30 bóng, luân hồi, bản lưu 0.6). `tools/smoke.js` thêm 4 bước, cả 36 bước đều qua, không lỗi console: thẻ và bảng, bóng mẫu, đấu bằng ba nhịp, chép lời mời (cả khi bộ nhớ tạm bị chặn và khi bảng chia sẻ bị hủy hay bị cấm), dán tin nhắn của bạn, chiến báo, lời nhắn, xóa bóng, tiền kiếp sau luân hồi, và một trình duyệt thứ hai đóng vai người được mời (mở link khi chưa có nhân vật, khi đã có, khi game đang mở, link kiểu `?b=`, mở lại link cũ). `tools/story-check.js` vẫn 682 dòng lời văn, không dòng nào hỏng.

Bước thử thiên kiếp có sẵn từ trước bị hỏng một lần trong lúc làm bản này. Nguyên nhân không nằm ở bản 0.7: bước ấy cố ý bỏ một đạo lôi nên sống hay chết còn tùy sát thương dao động 10%. Đã cho minh ngộ đầy trong bước ấy để nó chỉ thử luồng, không thử vận may.

## Chưa kiểm chứng được

- **Chưa có hai người thật nào gửi mã cho nhau.** Mọi thứ mới thử bằng máy, một máy đóng cả hai vai.
- **Chưa thử trên điện thoại thật.** Nút gửi qua ứng dụng khác mới thử bằng hàm giả. Zalo, Messenger có giữ nguyên đuôi `#b=` của link hay không thì chưa biết. Nếu đuôi bị cắt, người nhận vẫn vào được game, và dán cả tin nhắn vào ô Dán mã bóng thì vẫn nhận được bóng.
- **Link mở trong trình duyệt của ứng dụng nhắn tin** thì ở đó là một bản lưu khác, nên người đã có nhân vật sẽ thấy màn tạo nhân vật mới. Màn ấy có dòng dặn quay lại trình duyệt vẫn chơi rồi dán tin nhắn; người thật có đọc hay không thì chưa biết.
- **Bản artifact và trang GitHub Pages là hai bản lưu riêng.** Lời mời chép từ đâu cũng trỏ về trang GitHub Pages.
- **Đấu đồng cảnh không xóa khác biệt giữa các lối tu.** Theo bảng trên, cuối game hệ số sức của một Kiếm tu gấp chừng 2,7 lần một Đan tu cùng cảnh giới, nên bóng Đan tu yếu trên mọi đài, và Đan tu gần như không thắng được bóng Kiếm tu của bạn. Mình để vậy có chủ ý (cùng cảnh giới thì kiếm tu đánh giỏi hơn là chuyện quen của thể loại), và Cẩm nang có ghi. Nếu Cong muốn một kiểu đấu chỉ so tay nghề thì thêm được: ép luôn "độ hơn người" về 1.
- **Bóng không tự cập nhật.** Muốn bạn gặp bản mới của mình thì phải gửi lại.
- **Tay nghề nhịp của bóng** lấy từ tỉ lệ chạm trúng nhịp lúc thổ nạp, không phải từ lúc đấu. Người ít chạm (dưới 20 lần) được tính 0,5.

## Ý ghi lại cho các bản sau

- Bảng chung tự cập nhật. Cần máy chủ (hoặc kho dữ liệu của artifact, khi ấy chỉ người có tài khoản mới thấy). Mã bóng hiện giờ dùng lại làm bản ghi được.
- Xem truyện ký của người khác (ý ghi từ bản 0.6): chưa làm. Truyện ký dài 4.500 tới 5.000 ký tự nên không nhét vừa link; hiện chép ra dạng chữ rồi gửi như một tin nhắn thường.
- Thành tựu và tranh cho Lôi Đài: bản 0.8.
- Kiểu đấu thứ ba chỉ so tay nghề, nếu khác biệt giữa các lối tu làm bạn bè nản.
