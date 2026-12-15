# Aetheria — Kỷ nguyên hiệp sĩ

Bản chơi thử RPG pixel tiếng Việt, lấy cảm hứng từ dòng game nhập vai hiệp sĩ. Hình ảnh bản đồ, cây, nhà và nhân vật được vẽ bằng Canvas từ mã nguồn, không dùng tài nguyên Knight Age.

## Chạy

Cần Node.js 22 trở lên, không cần cài thư viện.

Từ thư mục gốc `atheria-rpg`, chạy script theo hệ điều hành:

- **Ubuntu:** chạy `sh run.sh` (hoặc `./run.sh`).
- **Windows:** nhấp đúp `run.bat`, hoặc chạy `run.bat` trong CMD / `.\run.bat` trong PowerShell.

Script tự chuyển vào thư mục game, kiểm tra Node.js rồi chạy máy chủ. Mở http://localhost:4173 để chơi; nhấn **Ctrl+C** trong cửa sổ chạy để dừng. Có thể đổi cổng bằng biến môi trường `PORT`, ví dụ `PORT=4180 sh run.sh` trên Ubuntu hoặc `set PORT=4180` trong CMD trước khi chạy `run.bat`.

Nếu chạy thủ công, mở terminal trong thư mục `aetheria`:

```sh
npm start
# Mở http://localhost:4173 trên nhiều trình duyệt để vào cùng phòng online
npm test
npm run check
```

## Kỹ năng chiến đấu

| Phím | Kỹ năng | Hiệu ứng | MP | Hồi chiêu |
| --- | --- | --- | --- | --- |
| Space | Chém kiếm | Chém thường tầm gần | 0 | 0,42s |
| 1 | Lốc kiếm | Vệt kiếm vàng xoay quanh người, tầm 115 | 18 | 5s |
| 2 | Lướt nhanh | Di chuyển nhanh theo hướng đang đi | 10 | 3s |
| 3 | Hỏa long | Bùng lửa phía trước hướng mặt, bán kính 85 | 16 | 4s |
| 4 | Băng liên | Mảnh băng quanh người, tầm 130; làm chậm quái 60% trong 3s | 20 | 7s |
| 5 | Thiên lôi | Sét tím chọn quái sống gần nhất trong tầm 240, đánh lan bán kính 80 | 24 | 8s |
| 6 | Tinh tú bộc phá | Vòng phép và tia sáng nhiều màu quanh người, tầm 180 | 40 | 16s |

Bốn kỹ năng mới dùng được ngay từ cấp 1. Sát thương được áp dụng ngay lúc kích hoạt; hiệu ứng tiếp tục chạy ngắn sau đó. MP tự hồi 2,5 mỗi giây; có thể nghỉ miễn phí ở Orin. Trên điện thoại, chạm vào ô kỹ năng. Ô kỹ năng hiển thị số giây hồi chiêu; chiêu thiếu MP đổi màu. Máy chủ xác thực sát thương, MP và hồi chiêu; người cùng phòng nhìn thấy hiệu ứng phép của nhau. Tùy chọn giảm chuyển động của hệ điều hành giảm hạt sáng và chuyển động hiệu ứng.

## Đã có

- Thế giới 1440 × 1040, làng, rừng, sông, cầu, va chạm, bản đồ nhỏ và bản đồ lớn.
- Di chuyển WASD / phím mũi tên / nhấn chuột, điều khiển cảm ứng. Chuột đi thẳng đến đích, chưa tự tìm đường vòng.
- Kiếm sĩ với chém thường, Lốc kiếm, lướt, bình máu, MP và hồi chiêu.
- Slime và sói với AI đuổi theo, tấn công, hồi sinh; HP, EXP, lên cấp, vàng.
- Chuỗi nhiệm vụ nhận từ NPC, hạ 5 Slime, trở lại nhận thưởng một lần.
- Nhà buôn bán bình máu, kiếm sắt; nghỉ miễn phí hồi HP/MP.
- Túi đồ, hồ sơ, đổi tên; lưu tiến trình bằng localStorage mỗi 5 giây.
- Nhật ký, chat phòng và người chơi thật khi chạy bằng máy chủ Node.js; bản tĩnh dùng lời nhắn cục bộ.

## Cấu trúc

```text
dist/
  index.html       Khung giao diện và ngữ nghĩa truy cập
  style.css        Thiết kế responsive
  src/
    world.js       Dữ liệu bản đồ, NPC, va chạm, tạo quái
    engine.js      Luật chơi thuần, tiến trình, chiến đấu, AI
    render.js      Canvas, pixel art, camera, bản đồ nhỏ
    main.js        Input, giao diện, hội thoại, âm thanh, lưu trữ
    network.js     Đồng bộ phòng online, tự chọn chế độ chơi đơn
tests/engine.test.js  Kiểm thử luật chơi bằng Node test runner
server.mjs           Máy chủ authoritative, phòng, session, API và tệp tĩnh
.openai/hosting.json Cấu hình triển khai Sites
```

## Chế độ nhiều người chơi và phạm vi MMO

`npm start` chạy **máy chủ nhiều người chơi thật**, một phòng tối đa 20 phiên (giới hạn cấu hình, chưa kiểm thử tải 20 người). Máy chủ tick 20 Hz, kiểm tra chuyển động, va chạm, sát thương, hồi chiêu và giao dịch; đồng bộ người chơi, quái vật chung và chat qua HTTP polling 10 Hz. Client không gửi HP, vàng hay sát thương tùy ý. Hai trình duyệt riêng biệt sẽ thấy nhau trong cùng bản đồ. Dùng địa chỉ LAN của máy chủ để chơi từ thiết bị khác trong mạng có cho phép cổng 4173.

- **Chế độ online:** nhân vật mới trên máy chủ; phiên dùng cookie HttpOnly/SameSite. Tiến trình nằm trong RAM, giữ tối đa 30 phút sau lần truy cập cuối và mất khi khởi động lại máy chủ. Không đồng bộ vào bản lưu chơi đơn.
- **Chế độ offline / Sites tĩnh:** không có `/api/config`, tự chuyển sang chơi đơn và lưu localStorage. Nếu triển khai riêng thư mục `dist/` lên hosting tĩnh, bản web sẽ dùng chế độ này.
- Đây là **nền tảng RPG nhiều người chơi thử nghiệm, chưa phải MMO production**. Chưa có đăng nhập tài khoản, database bền vững, sharding, PvP, bang hội, giao dịch giữa người chơi, kiểm duyệt chat, chống DDoS, đo tải hay phục hồi dữ liệu. Tên nhân vật không được đảm bảo duy nhất. Không dùng cho kinh tế thật.

Để phát triển MMO: bổ sung xác thực và database giao dịch, chia bản đồ thành phòng, chuyển polling sang WebSocket và nội suy vị trí, thêm giám sát, sao lưu, kiểm duyệt và kiểm thử tải. Máy chủ Node.js cần hosting hỗ trợ tiến trình dài hạn; Sites tĩnh chỉ chứa client chơi đơn.

Font Google là tùy chọn; khi không có mạng, giao diện dùng font hệ thống. Đồ họa game không cần tải asset ngoài.

## Kiểm thử đã chạy

Luật chơi: nhiệm vụ nhận thưởng một lần, combat và cooldown, lên cấp, bình máu, lưu lỗi/roundtrip, va chạm sông/cầu, chi phí kỹ năng. Kiểm thử tích hợp hai phiên: người chơi chung phòng, chat, chuyển động, từ chối mua từ xa, thiếu session và Origin khác.

Để chạy lại kiểm thử mạng khi máy chủ đang mở:

```sh
TEST_SERVER=http://localhost:4173 node --test tests/multiplayer.test.js
```

Bản nguồn được bàn giao tại máy; chưa xuất bản lên Sites.
