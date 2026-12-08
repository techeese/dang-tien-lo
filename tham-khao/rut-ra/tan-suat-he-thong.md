# Hệ thống nào phổ biến trong game tu tiên mã nguồn mở

Mẫu: 725 kho được xác nhận là game tu tiên (trong tệp có từ 3 tên cảnh giới chính trở lên), trong đó 67 kho có từ 5 sao.
Cách đo: dò từ khóa tiếng Trung, Anh, Việt trong tài liệu, dữ liệu và mã; một kho tính là "có" khi nhắc từ 3 lần trở lên.

**Độ tin cậy:** đây là dò từ khóa, không phải đọc từng game. Kiểm tra tay 30 chỗ khớp ngẫu nhiên ở 5 hệ thống thì 22 chỗ đúng, tức khoảng 3 trên 4. Riêng dòng "NPC tự tu, tự quyết" chỉ đúng 2 trên 6, nên con số thật thấp hơn nhiều. Dùng bảng để biết cái gì phổ biến, cái gì hiếm; đừng dùng để so hai dòng chênh nhau vài điểm.

| Hệ thống | Tất cả | Kho từ 5 sao | Đăng Tiên Lộ |
|---|---|---|---|
| Luyện đan | 82% (591) | 81% | có |
| Bản đồ, lịch luyện | 79% (576) | 85% | có |
| Luyện khí, pháp bảo | 77% (560) | 85% | có |
| Công pháp, tâm pháp | 77% (556) | 81% | có |
| Thiên kiếp, độ kiếp | 73% (531) | 70% | có |
| Tông môn | 72% (522) | 76% | có (0.4) |
| Bí cảnh, phó bản | 71% (514) | 64% | có (0.4) |
| Chợ, đấu giá, cửa hàng | 68% (495) | 69% | có cửa hàng; đấu giá chỉ là một kỳ ngộ |
| Kỳ ngộ, sự kiện ngẫu nhiên | 67% (485) | 61% | có |
| Nhiệm vụ | 67% (483) | 64% | có |
| Ngộ đạo, pháp tắc | 60% (435) | 58% | có (0.4) |
| Trận pháp, phù lục | 60% (433) | 57% | một phần (đạo lộ Trận tu) |
| Đệ tử | 60% (432) | 64% | có (0.4) |
| Linh căn | 58% (423) | 64% | có |
| Tỷ thí, lôi đài, PvP | 55% (397) | 49% | có (0.5); đấu với bóng của người thật qua mã chép tay (0.7), chưa có máy chủ |
| Luân hồi, chuyển sinh | 54% (391) | 49% | có (0.6) |
| Thể chất, thiên phú | 53% (384) | 46% | một phần (ngộ tính, khí vận, căn cốt) |
| Cốt truyện | 51% (370) | 36% | có (0.6) |
| Nhân quả, công đức, khí vận | 50% (361) | 39% | một phần (khí vận) |
| Linh thú, linh sủng | 49% (357) | 55% | có từ bản 0.9: nuôi một con, ba loài, bốn hình thái (xem `doi-chieu/ban-0.9.md`) |
| Động phủ | 49% (356) | 42% | có |
| Đạo lộ (kiếm tu, thể tu...) | 48% (348) | 45% | có (0.3) |
| Tâm ma | 47% (344) | 42% | một phần (đạo tâm, kỳ ngộ tâm ma) |
| Thọ nguyên, tuổi thọ | 46% (333) | 42% | có (hết thọ thì tu luyện chậm lại) |
| Quan hệ, hảo cảm với NPC | 45% (326) | 42% | có (0.5) |
| Thành tựu | 43% (314) | 43% | lộ trình 0.8 |
| Linh điền, dược viên | 38% (277) | 46% | một phần (việc của đệ tử) |
| Đạo lữ, song tu | 35% (251) | 46% | CHƯA có |
| NPC già chết, tọa hóa | 31% (226) | 36% | CHƯA có |
| Bảng xếp hạng | 31% (226) | 36% | có (0.5) với đồng đạo trong game; chưa có bảng chung giữa người chơi |
| Cướp, phục kích | 27% (193) | 30% | có (0.5), là kỳ ngộ |
| Gia tộc, hậu duệ | 25% (182) | 27% | CHƯA có |
| Dùng mô hình ngôn ngữ | 21% (154) | 27% | không dùng |
| Điểm danh, việc hằng ngày | 18% (131) | 27% | không dùng |
| Thu nhập khi vắng mặt | 18% (127) | 12% | có |
| NPC tự tu, tự quyết | 17% (125) | 10% | có (0.5) |
| Quay thưởng (gacha) | 14% (104) | 15% | không dùng |
| Boss thế giới | 6% (46) | 12% | CHƯA có |

Muốn xem kho nào có một hệ thống, và tệp nào nhắc nhiều nhất: `rut-ra/tra-cuu-he-thong.json` (mỗi hệ thống 40 kho, xếp theo sao).
