# Aetheria RPG

## Người chơi: tải về và chơi qua Internet

Mọi người phải dùng **cùng một máy chủ công khai**, không cần chung Wi-Fi. PostgreSQL/Neon lưu tài khoản; máy chủ Node.js xử lý trận đấu và WebSocket.

- Mở `play-online.bat` trên Windows hoặc `sh play-online.sh` trên Ubuntu, hoặc mở `aetheria/client/index.html` trong trình duyệt.
- Nhập link **HTTPS công khai** do chủ game cung cấp nếu bản tải chưa được cấu hình sẵn. Đăng ký/đăng nhập trong game để lưu nhân vật.
- Không chạy `run.sh`/`run.bat` trên từng máy người chơi: các script đó mở server riêng và sẽ tạo các phòng riêng biệt.
- Người chơi không cần Node.js, database, `.env`, mở cổng router hay dùng chung mạng.

**Trạng thái:** mã nguồn và bản launcher đã sẵn sàng; chưa có server Internet được triển khai và xác minh trong phiên làm việc này. Bản launcher chưa có URL chung cho đến khi hosting được kết nối và triển khai thành công.

## Chủ game: triển khai máy chủ chung

`render.yaml` khai báo một Web Service dùng Node.js. Cấu hình `DATABASE_URL` trong phần secret của hosting; không đưa vào mã nguồn hoặc bản tải về. `RENDER_EXTERNAL_URL` được tự nhận làm địa chỉ phòng trên Render; domain riêng dùng `PUBLIC_ORIGIN=https://ten-mien-cua-ban`.

Sau khi triển khai, gửi link game cho người chơi. Trong **Phòng online → Tải bản chơi online**, server cung cấp ZIP đã chứa sẵn đúng địa chỉ HTTPS của phòng. Bản tải về chỉ có launcher, không có database, mật khẩu hay mã server. WebSocket dùng WSS trên Internet. Giữ đúng **một instance** cho phòng hiện tại.

Tự tạo ZIP cấu hình sẵn sau khi có URL thật:

```sh
cd aetheria
npm run client:build -- --url https://ten-mien-game-cua-ban
```

Chạy không có `--url` tạo launcher trống để người chơi nhập địa chỉ. Không tự tạo hosting.

## Phát triển hoặc chơi trong LAN

- `run.sh` / `run.bat`: chạy server phát triển trên máy.
- `run-lan.sh` / `run-lan.bat`: chạy phòng trong Wi-Fi/LAN, bắt buộc DB và tắt cheat.

Xem [hướng dẫn chi tiết](aetheria/README.md) về tài khoản, Neon, triển khai, vũ khí, đồng đội và kiểm thử.
