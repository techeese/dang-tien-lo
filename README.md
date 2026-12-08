# Đăng Tiên Lộ

Game tu tiên chạy thẳng trên trình duyệt, làm cho màn hình điện thoại. Không cần cài đặt, không cần máy chủ.

**Chơi ngay:** https://techeese.github.io/dang-tien-lo/

Bản hiện tại: 0.4

## Trong game có gì

- **Thổ nạp theo nhịp.** Chạm đúng lúc vòng hơi thở nở hết để tu nhanh hơn. Cũng nhịp chạm ấy dùng để xung quan lúc đột phá, đỡ lôi lúc độ kiếp, phá cấm chế trong bí cảnh và ngộ pháp tắc.
- **Mười cảnh giới**, từ Luyện Khí tới Chân Tiên. Mỗi cảnh giới nhân vật và cảnh vật đổi khác.
- **Bốn đạo lộ** từ Trúc Cơ: Kiếm tu, Đan tu, Thể tu, Trận tu. Mỗi đạo một cách chơi và một cây tâm pháp.
- **Mỗi cảnh giới một việc mới:** bí cảnh ở Kim Đan, phân thân và đệ tử ở Nguyên Anh, pháp tắc ở Hóa Thần, khai tông lập phái ở Hợp Thể.
- Lịch luyện, thủ lĩnh vùng, động phủ, luyện đan, phường thị, kỳ ngộ có lựa chọn.
- Đóng game nhân vật vẫn tu luyện.

Trong game, nút hình quyển sách ở góc trên là Cẩm nang, giải thích mọi cơ chế.

## Lưu tiến độ

Game lưu trong trình duyệt của máy đang chơi. Xóa dữ liệu trình duyệt là mất bản lưu.
Muốn chuyển sang máy khác: vào Thiết lập, sao chép mã lưu, rồi dán vào ô nhập ở máy kia.

## Chạy trên máy mình

Mở `index.html` bằng trình duyệt là chơi được. Hoặc:

```
python3 -m http.server
```

rồi vào http://localhost:8000

## Cấu trúc

| Tệp | Việc |
| --- | --- |
| `index.html` | Khung trang và CSS |
| `core.js` | Toàn bộ luật chơi, không đụng tới giao diện, chạy được trong Node |
| `scene.js` | Tranh vẽ trên canvas |
| `ui.js` | Giao diện |
| `tools/sim.js` | Mô phỏng cân bằng: người chơi giả lập theo từng đạo lộ |
| `tools/smoke.js` | Chạy thử các luồng chơi bằng Playwright |

Chạy mô phỏng (đích là cảnh giới thứ 38, mỗi cấu hình 3 lượt):

```
node tools/sim.js core.js 38 3 kiem,dan,the,tran
```

Chạy thử giao diện (cần Playwright):

```
node tools/smoke.js index.html shots
```

## Lộ trình

- 0.5: thế giới có người. Đồng đạo có tên tự tu, Thiên Kiêu Bảng, kết giao, ân oán, tỷ thí.
- 0.6: chuyện để kể. Cốt truyện theo chương có lựa chọn, nhiều kết cục.
- 0.7: người thật. Bảng xếp hạng, đấu với bóng của người chơi khác.
- 0.8: hoàn thiện. Đồ họa cho các hệ thống mới, âm thanh, thành tựu.
