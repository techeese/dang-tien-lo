# Đối chiếu bản 0.11 "Đạo quả" với kho tham khảo

Ngày 2026-12-10. Tệp này ghi vì sao bản 0.11 được làm như vậy: lời phản hồi làm nên bản này, số đo trước khi sửa, từng ý đem so với kho, hình dạng đã chốt, rồi số đo sau khi làm xong.

## Vì sao có bản này

Một người chơi đi hết một đời, tới được kết cục «Dập đèn», rồi nhắn lại: **"ra cái kết cục lôi kiếp giảm 10% kiếp sau, chán"**. Lời chê ấy có hai lớp.

**Phần thưởng nhỏ thật.** Từ bản 0.6, mỗi kết cục để lại một đạo quả, và cả sáu quả đều là một dòng cộng phần trăm. Đo bằng mô phỏng cả đời (`tools/sim.js`, đời hai, Kiếm tu, tay nghề vừa, có chạm, 50 lượt mỗi dòng) thì mỗi quả rút ngắn đời sau được chừng này:

| Đạo quả ở bản 0.10 | Lời tả trong game | Đời hai dài (phút, trung vị) | So với không có quả |
|---|---|---|---|
| Không có quả nào | | 247 | |
| Tĩnh tâm | Tu luyện +10% | 239 | −3% |
| Nhân duyên | Đồng đạo có sẵn 15 hảo cảm, lễ vật +25% | 253 | không đo ra |
| Tiên hỏa | Công kích và sinh mệnh +12% | 242 | −2% |
| Tri âm | Luận đạo trữ 3 buổi, mỗi buổi +50% | 247 | không đo ra |
| Vô lộ | Sát thương thiên kiếp −10% | 250 | không đo ra |
| Vạn đăng | Tu luyện, công kích, sinh mệnh +10% | 225 | −9% |
| Cả sáu quả | | 204 | −17% |

Sai số của mỗi con số chừng ±5 phút (hai lần đo cùng một cấu hình lệch nhau cỡ ấy), nên ba dòng "không đo ra" nghĩa là tác dụng nhỏ hơn sai số. «Dập đèn» là kết cục khó tới bậc nhì (phải tìm đủ hai manh mối), vậy mà quả của nó nằm trong nhóm yếu nhất. Một đời dài chừng năm tiếng rưỡi; đổi lấy một thứ không đo nổi thì người chơi chê là phải.

**Phần thưởng trông còn nhỏ hơn thực tế.** Bảng kết cục chỉ hiện đúng một dòng đạo quả. Di sản (tu luyện +50% mỗi đời, ngộ tính, lần đổi mệnh) và việc linh thú theo sang đời sau chỉ hiện ở bảng luân hồi, tức là sau khi người chơi đã kịp thất vọng.

## Kết luận từng ý

Cách đọc cột bằng chứng như các bản trước: "x game" là số game trong 725 game đã xác nhận mà các tệp của nó nhắc tới ý đó từ 3 lần trở lên, đếm bằng `cong-cu/dem_y.py`, kết quả đầy đủ ở `rut-ra/y-ban-0.11.json`. Những ý có ghi "đã mở" là đã mở tay vài chỗ khớp bằng `cong-cu/soi_y.py` để xem từ khóa có khớp đúng nghĩa không.

| Ý | Bằng chứng | Kết luận |
|---|---|---|
| Luân hồi, chơi lại từ đầu có giữ lại gì đó | 404 game (56%) | **Đã có** từ bản 0.6 |
| Hệ số nhân theo số lần luân hồi | 53 game (7%). Đã mở 5: bốn chỗ nói về số lần chuyển thế của người chơi, hai trong đó ghi rõ nó kéo tốc độ tu luyện; một chỗ là linh sủng chuyển sinh | **Đã có** (di sản +50% mỗi đời, tối đa +150%). Bản này không đổi |
| Điểm kế thừa để mua nâng cấp vĩnh viễn, cây thiên phú | 46 game (6%). Đã mở 7: cả bảy đúng nghĩa, một loại tiền riêng của luân hồi | **Không làm.** Thêm một loại tiền và một cửa hàng là thêm một lớp con số, trong khi lời chê là phần thưởng thiếu cá tính chứ không thiếu chỗ tiêu |
| Chọn thiên phú hoặc mệnh cách lúc mở đầu đời mới | 85 game (12%). Đã mở 5: bốn chỗ là rút thiên phú hay mệnh cách ngẫu nhiên lúc sinh, không phải phần thưởng của đời trước; một chỗ là lời văn tiểu thuyết | **Không làm.** Game đã có trắc linh căn và đổi mệnh; đạo quả ở đây gắn với kết cục chứ không rút may rủi |
| Mỗi kết cục cho một phần thưởng riêng | 40 game (6%) theo từ khóa. Đã mở 6: cả sáu chỉ nói "có nhiều kết cục", không chỗ nào gắn một phần thưởng riêng cho từng kết cục. Ngoài sáu chỗ ấy mới thấy một tài liệu thiết kế cho mỗi kết cục một danh hiệu | **Giữ và làm lại.** Đây là chỗ riêng của game này; kho không có mẫu để theo |
| Mang vật phẩm, công pháp sang đời sau | 39 game (5%). Đã mở 7: hai chỗ đúng nghĩa (một bộ thẻ "di vật tiền kiếp", một thiết kế binh giải giữ công pháp), còn lại là chữ "gia bảo" trong lời văn | **Làm một phần, theo cách riêng:** Vạn đăng cho mỗi đại cảnh giới một hạt lửa tiền kiếp gửi lại (tu vi và một món pháp bảo hợp cảnh giới). Không cho bê nguyên món đồ cuối đời về đầu đời, vì một món Thiên phẩm bậc 9 ở Luyện Khí thì cả nửa đầu đời không còn gì để đánh |
| Tiền kiếp để lại ký ức, di vật, lời nhắn | 68 game (9%). Đã mở 7: năm chỗ đúng nghĩa | **Làm:** người bên suối nhận ra (Nhân duyên), hạt lửa mang tên một tiền kiếp (Vạn đăng), nhật ký đầu đời nhắc đạo quả thức tỉnh |
| Luân hồi mở cơ chế mới mà đời đầu không có | 3 game | **Làm:** đây là thứ hiếm nhất trong kho và là thứ lời chê đang đòi. Mỗi quả mở một luật mới chỉ đời sau mới có |
| Đời sau bỏ qua đoạn đầu, khởi đầu ở cảnh giới cao hơn | 21 game (3%) | **Không làm.** Bản 0.10 vừa làm cho Luyện Khí còn chưa tới bốn phút; cắt nữa là mất luôn truyện mở đầu của đời sau |
| Phần thưởng vĩnh viễn từ thành tựu hoặc mốc | 147 game (20%) | **Đã có** (thành tựu cho minh ngộ, giữ qua mọi đời). Không đổi |
| Vượt lôi kiếp thì được thưởng | 150 game (21%). Đã mở 5: cả năm nói về thưởng sau kiếp hoặc "tôi thể" bằng sét (rèn thân, cộng chỉ số, có trần hoặc có đếm), nhưng mới đọc ở mức lời văn và tên biến, chưa đọc kỹ luật của game nào | **Làm cho Vô lộ:** lôi ấn. Mỗi kiếp vượt qua để lại một ấn tới hết đời. Lấy ý "kiếp là cơ hội", không lấy con số của ai |
| Đột phá chắc chắn thành công như một phần thưởng | 95 game (13%) theo từ khóa, phần lớn là đan dược hoặc vật phẩm bảo đảm một lần | **Làm cho Tĩnh tâm**, nhưng là luật thường trực của tiểu cảnh giới chứ không phải vật phẩm dùng một lần |

## Những gì lấy từ kho, những gì tự viết

Lấy từ kho ba bài học, là nguyên tắc chứ không phải mã.

1. Tài liệu `内容/多周目要素.md` của `BrysonShi__xuan-yan-xian-tu` chia phần thưởng của vòng chơi sau thành hai loại: "từ điều vĩnh viễn" cho lợi thế lúc khởi đầu, và nội dung chỉ vòng sau mới gặp (sự kiện ký ức tiền kiếp, nhân vật ẩn). Nguyên tắc ghi ở đó: lợi thế khởi đầu thì nhỏ, cái làm người ta chơi lại là đi một đường khác. Bản này theo đúng hướng ấy: con số của từng quả vẫn vừa phải, thứ đổi là luật chơi.
2. Bộ thẻ chuyển thế trong `data/cards/rebirth.json` của `beatswitch0731__xiuxiancardgame` không ghi phần thưởng thành dòng chỉ số mà thành một cảnh ở đời sau: tay cầm kiếm tự bấm đúng thế kiếm đời trước, thanh kiếm cũ bay trăm năm tìm lại chủ. Lấy cách làm ấy: Nhân duyên là một cảnh bên suối, Vạn đăng là một hạt lửa có tên người gửi, chứ không chỉ là số.
3. Mấy game trong nhóm "vượt lôi kiếp được thưởng" (ví dụ `hbyaing__Myriad-Ascension` với dòng "thiên lôi tôi thể" đếm tới 99) coi sét là thứ rèn người, có đếm số lần. Lôi ấn của Vô lộ cùng họ với ý ấy, nhưng đếm theo số kiếp đã vượt trong đời và tan khi đời ấy hết.

Sáu cơ chế cụ thể, ba bậc của đạo quả, cách tính đèn của Vạn đăng, việc tri kỷ canh lò lúc vắng mặt và sáu hình ấn là tự nghĩ, không lấy từ game nào. Không chép mã, hình hay tiếng của game nào; bản này không thêm thư viện ngoài nào, không thêm tệp hình nào (sáu hình ấn là nét SVG viết tay trong `ui.js`).

## Hình dạng đã chốt

### Ba nguyên tắc

1. **Mỗi quả đổi một luật chơi mà người chơi thấy được trong lúc chơi**, kèm một con số. Không quả nào chỉ là một dòng phần trăm.
2. **Không ai mất gì.** Ở bậc 1, mọi con số cũ đều còn nguyên hoặc cao hơn. Bản lưu cũ nạp vào là quả tự đổi theo.
3. **Không kết cục nào ra về tay trắng.** Gặp lại một kết cục cũ thì quả của nó chín thêm một bậc, tối đa bậc 3.

### Sáu quả

| Kết cục | Đạo quả | Luật mới ở mọi đời sau | Con số theo bậc 1 · 2 · 3 |
|---|---|---|---|
| Người giữ đèn | Tĩnh tâm | Giữ nhịp bốn hơi là nhập định (thường là năm). Đột phá tiểu cảnh giới không thất bại và không cần xung quan: một chạm là qua, viên Phá Cảnh Đan đã uống và minh ngộ đang có được để dành | Tu luyện +10% · +18% · +26% |
| Về lại nhân gian | Nhân duyên | Người rửa kiếm bên suối đầu đời nhận ra mình, thành tri kỷ ngay. Mỗi đạo hữu hay tri kỷ trên Thiên Kiêu Bảng làm tu luyện nhanh thêm. Hôm lên núi người làng góp hành trang | Mỗi người +1% · +1,5% · +2%; hảo cảm sẵn 15 · 25 · 35; lễ vật +25% · +50% · +75%; hành trang 200 · 400 · 600 linh thạch |
| Độc chiếm tiên hỏa | Tiên hỏa | Đòn mở đầu mỗi trận thiêu ngay 30% sinh mệnh yêu thú (12% với thủ lĩnh và người tỷ thí). Lò đan không còn hỏng mẻ | Công kích và sinh mệnh +12% · +20% · +28% |
| Thay nhau giữ đèn | Tri âm | Luận đạo trữ 3 buổi, hồi nhanh gấp đôi. Lúc vắng mặt tri kỷ thay phiên canh lò: tu luyện ngoại tuyến +10% mỗi người, tối đa ba. Hộ đạo lúc độ kiếp tính tới ba tri kỷ | Mỗi buổi luận đạo gấp 3 · 3,5 · 4 lần tu vi |
| Dập đèn | Vô lộ | Thiên kiếp chỉ còn một nửa số đạo lôi (làm tròn lên), mỗi đạo nhẹ đi 10%. Mỗi kiếp vượt qua để lại một lôi ấn tới hết đời; ấn đầu có sẵn từ lúc nhập đạo | Mỗi ấn cho tu luyện và công kích +4% · +6% · +8% |
| Vạn đăng | Vạn đăng | Mỗi kết cục từng đi tới là một ngọn đèn. Mỗi lần lên đại cảnh giới, bậc đá mới trả lại hạt lửa một tiền kiếp gửi ở đó: ba phút tu vi và một món pháp bảo hợp cảnh giới | Mỗi ngọn đèn cho tu luyện, công kích, sinh mệnh +5% · +6% · +7% |

Mấy chỗ cần nói rõ:

- **Vô lộ và Thể tu.** Thể tu lấy sức từ số đạo lôi đã chịu (lôi văn). Kiếp ngắn đi một nửa thì mỗi đạo được tính bằng hai, để có quả này không thành thiệt.
- **Vạn đăng một mình** luôn được tính ít nhất hai ngọn đèn, nên không bao giờ thấp hơn mức +10% của bản 0.10.
- **Bậc** là số đời trước đã khép lại bằng kết cục ấy. Kết cục của đời đang chơi chưa tính: quả chỉ có tác dụng, và chỉ chín thêm, từ đời kế tiếp.
- **Tiên hỏa trên Lôi Đài:** bóng của mình gửi cho bạn không mang đòn thiêu, chỉ mang chỉ số. Đây là chỗ lệch nhỏ, cố ý để mã bóng của bản 0.7 không phải đổi.

### Chỗ nào người chơi thấy

- **Hồi cuối:** lựa chọn nào còn mở thì ghi luôn nó để lại gì: "đạo quả chưa từng hái", "đạo quả Tĩnh tâm sẽ lên bậc 2", hoặc "đã chín hết bậc". Quả chưa hái không lộ tên.
- **Bảng kết cục:** thẻ đạo quả có hình ấn, lời dẫn, từng dòng tác dụng, rồi một mục "Cùng theo ngươi sang đời thứ …" ghi di sản, các quả đã có, linh thú và số kết cục còn lại.
- **Bảng luân hồi:** sáu thẻ gọn, có nhãn "Mới kết ở đời này", "Chín thêm ở đời này" hoặc "Đã có từ trước".
- **Mở đầu mỗi đời:** màn "Đạo quả thức tỉnh" ngay sau trang truyện, kèm một tiếng đàn chuông riêng. Bản lưu đang dở đời mà có quả thì thấy một lần bảng "Đạo quả đã đổi khác".
- **Trong lúc chơi:** dấu ấn nhỏ cạnh đạo hiệu; thẻ Đạo quả ở mục Nhân vật; hàng chấm giữ nhịp còn bốn; nút đột phá ghi "Tĩnh tâm: chắc chắn thành"; dòng "tiên hỏa thiêu trước 30%" sau mỗi trận; thẻ "Lôi ấn ×n" ở mục Tu luyện; bảng đại cảnh giới ghi lôi ấn và hạt lửa vừa nhận; bảng xuất quan ghi mấy tri kỷ đã canh lò.
- **Tin bản mới** trong game không kể tên quả nào làm gì (kẻo lộ kết cục chưa thấy), và có nút mở lại bảng kết cục cho ai đang đứng ở cuối một đời.

## Số đo sau khi làm

Cùng công cụ, cùng cấu hình như bảng ở đầu tệp: đời hai, Kiếm tu, tay nghề vừa, có chạm, 50 lượt mỗi dòng, phút tới lúc phi thăng (trung vị). Sai số mỗi con số chừng ±5 phút. Cột khoảng là dải của hai tới ba lần đo riêng.

| Đạo quả (bậc 1) | Bản 0.10 | Bản 0.11 | Bản 0.11 so với không có quả |
|---|---|---|---|
| Không có quả nào | 247 | 242 | |
| Tĩnh tâm | 239 | 232 | −4% (các lần đo: −4% tới −8%) |
| Nhân duyên | 253 | 230 | −5% (−5% tới −9%) |
| Tiên hỏa | 242 | 237 | −2% (−2% tới −9%) |
| Tri âm | 247 | 225 | −7% |
| Vô lộ | 250 | 207 | −14% (−14% tới −18%) |
| Vạn đăng, mới có hai ngọn đèn | 225 | 223 | −8% (−8% tới −13%) |
| Cả sáu quả | 204 | 119 | −51% |

Đọc bảng này thế nào:

- Quả của người vừa chê (Vô lộ) từ chỗ không đo ra thành quả đơn lẻ mạnh nhất, đúng với độ khó của kết cục ấy. Với Thể tu ngồi không, không đỡ được nhịp nào, đời hai từ 324 xuống 282 phút (−13%).
- Tiên hỏa là quả thiên về đánh, nên đo bằng thời gian phi thăng thì nó nhỏ nhất. Thứ nó đổi (trận nào cũng mở bằng một đòn thiêu, lò đan không hỏng) không nằm trong con số này.
- Tri âm còn một phần không đo được ở đây: mô phỏng không có lúc vắng mặt, nên +10% tới +30% tu luyện ngoại tuyến chưa tính vào.
- Người gom đủ sáu quả chơi một đời chừng hai tiếng thay vì gần ba tiếng rưỡi (đo ở mức di sản của đời hai cho dễ so; tới lúc có đủ sáu quả thì di sản đã cao hơn, đời còn ngắn hơn nữa).

**Đời đầu không đổi.** Chạy mô phỏng với cùng một hạt giống ngẫu nhiên trên lõi bản 0.10 và bản 0.11 (ba cấu hình, hai hạt giống, ba lượt mỗi cấu hình): phút tới từng mốc giống nhau tới từng con số. Người chưa luân hồi lần nào sẽ không thấy game chạy khác đi.

## Chạy thử

- `tools/fruit-check.js` (mới): 243 phép thử trong Node về từng cơ chế của sáu quả, ba bậc, thời điểm có tác dụng, đời đầu không đổi, bậc 1 không yếu hơn bản 0.10, bản lưu cũ.
- `tools/fruit-flow.js` (mới): 14 bước trong Chromium khung điện thoại, trên cảnh Cổ điển và cảnh 3D bản nhẹ: từ màn thức tỉnh, từng dấu hiệu lúc đang chơi, tới bảng kết cục, bảng luân hồi và một lần luân hồi thật sang đời có quả đã chín thêm.
- `tools/smoke.js` thêm phép thử cho thẻ đạo quả ở bảng kết cục, bảng luân hồi và màn thức tỉnh của đời hai.
- Các bộ cũ (Lôi Đài, Linh thú, năm phút đầu, cốt truyện, truyện mở đầu, cảnh 3D) chạy lại đủ.

Trong lúc làm, bộ Linh thú bắt được một lỗi do chính bản này gây ra: một dòng chú thích chen vào giữa dòng mã làm bảng thiên kiếp mất tên thú hộ chủ và mất phần nuốt lôi của Trận tu. Đã sửa trước khi phát hành.

## Chưa kiểm chứng

- Chưa có người thật nào chơi một đời có đạo quả mới. Mọi con số ở trên là của người chơi giả lập.
- Tiếng "đạo quả trổ" chưa ai nghe bằng tai.
- Cân bằng giữa sáu quả mới đo ở một kiểu người chơi (và một phép đo thêm cho Thể tu ngồi không). Tri âm bậc 3 với người chăm luận đạo, hay Nhân duyên bậc 3 với đủ mười hai đạo hữu (+24%), có thể mạnh hơn dự tính.
- Người chơi đã chê chưa xem bản này.
