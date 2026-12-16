# Aetheria — Kỷ nguyên hiệp sĩ

Bản chơi thử RPG pixel tiếng Việt, lấy cảm hứng từ dòng game nhập vai hiệp sĩ. Hình ảnh bản đồ, cây, nhà và nhân vật được vẽ bằng Canvas từ mã nguồn, không dùng tài nguyên Knight Age.

## Chạy

Cần Node.js 22.9 trở lên. Script chạy sẽ cài các thư viện từ `package-lock.json` ở lần đầu; cần có mạng cho bước này.

Từ thư mục gốc `atheria-rpg`, chạy script theo hệ điều hành:

- **Ubuntu:** chạy `sh run.sh` (hoặc `./run.sh`).
- **Windows:** nhấp đúp `run.bat`, hoặc chạy `run.bat` trong CMD / `.\run.bat` trong PowerShell.

Script tự chuyển vào thư mục game, kiểm tra Node.js rồi chạy máy chủ. Mở http://localhost:4173 để chơi; nhấn **Ctrl+C** trong cửa sổ chạy để dừng. Có thể đổi cổng bằng biến môi trường `PORT`, ví dụ `PORT=4180 sh run.sh` trên Ubuntu hoặc `set PORT=4180` trong CMD trước khi chạy `run.bat`.

Nếu chạy thủ công, mở terminal trong thư mục `aetheria`:

```sh
npm ci
npm start
# Mở http://localhost:4173 trên nhiều trình duyệt để vào cùng phòng online
npm test
npm run check
```

## Phím tắt phát triển

Nhấn **Ctrl+Shift+C** khi đang tập trung vào game để bật/tắt **vàng và mana vô hạn** cho nhân vật hiện tại. Dùng được cả khi mở kho đồ/cửa hàng; không bắt phím khi đang nhập văn bản. Vàng và MP hiển thị `∞`, mua đồ không mất vàng và skill/lướt không tốn mana. Hồi chiêu, giá mua thường, yêu cầu sở hữu vũ khí và quy tắc một ô trang bị vẫn giữ nguyên.

Đây là cờ tạm trong phiên, không ghi `Infinity` hoặc cờ cheat vào DB/localStorage. Vàng và mana thật giữ nguyên, vật phẩm mua khi thử nghiệm vẫn lưu bình thường. Chơi đơn chỉ bật trên localhost hoặc file cục bộ. Online chỉ server ngoài production mới chấp nhận; có thể tắt thêm bằng `DEV_CHEATS=false`. `NODE_ENV=production` luôn chặn, kể cả khi `DEV_CHEATS=true`. Khởi động lại server và tải lại trang sau khi cập nhật code.

## Kỹ năng chiến đấu

| Phím | Kỹ năng | Hiệu ứng | MP | Hồi chiêu |
| --- | --- | --- | --- | --- |
| Space | Tấn công thường | Theo vũ khí đang cầm | 0 | Theo vũ khí |
| 1 | Lốc kiếm | Vệt kiếm vàng xoay quanh người, tầm 115 | 18 | 5s |
| 2 | Lướt nhanh | Di chuyển nhanh theo hướng đang đi | 10 | 3s |
| 3 | Hỏa long | Bùng lửa phía trước hướng mặt, bán kính 85 | 16 | 4s |
| 4 | Băng liên | Mảnh băng quanh người, tầm 130; làm chậm quái 60% trong 3s | 20 | 7s |
| 5 | Thiên lôi | Sét tím chọn quái sống gần nhất trong tầm 240, đánh lan bán kính 80 | 24 | 8s |
| 6 | Tinh tú bộc phá | Vòng phép và tia sáng nhiều màu quanh người, tầm 180 | 40 | 16s |

Bốn kỹ năng mới dùng được ngay từ cấp 1. Sát thương được áp dụng ngay lúc kích hoạt; hiệu ứng tiếp tục chạy ngắn sau đó. MP tự hồi 2,5 mỗi giây; có thể nghỉ miễn phí ở Orin. Trên điện thoại, chạm vào ô kỹ năng. Ô kỹ năng hiển thị số giây hồi chiêu; chiêu thiếu MP đổi màu. Máy chủ xác thực sát thương, MP và hồi chiêu; người cùng phòng nhìn thấy hiệu ứng phép của nhau. Tùy chọn giảm chuyển động của hệ điều hành giảm hạt sáng và chuyển động hiệu ứng.

## Vũ khí và trang bị

Nhấn **B** để xem kho vũ khí và điểm mạnh. Nhân vật khởi đầu với kiếm tập sự. Đến gần **Orin**, nhấn **E** để mua các món khác bằng vàng kiếm được khi hạ quái; mua xong mở túi và chọn **Trang bị**. Mỗi nhân vật có đúng **một ô vũ khí**: đổi món sẽ thay vũ khí đang cầm, chỉ số không cộng dồn. Cặp búa liềm là một bộ trong cùng ô. Không thể đổi khi đòn đánh còn hồi chiêu.

| Loại | Điểm mạnh | Hạn chế |
| --- | --- | --- |
| Kiếm | Cân bằng, chém tối đa 3 quái | Tầm vừa; kiếm sắt là bản nâng cấp +12 sát thương |
| Thương | Tầm 135, xuyên 4 quái theo đường hẹp | Chỉ đâm trước mặt, chậm hơn kiếm |
| Dao | Đánh nhanh, mỗi đòn thứ 3 sát thương gấp đôi | Tầm 48, chỉ một mục tiêu; đổi vũ khí mất combo |
| Cung | Tầm xa nhất 310, tự ngắm | Bắn chậm, một mục tiêu, bị vật cản chặn |
| Rìu | Sát thương mỗi đòn cao, chém tối đa 5 quái | Hồi đòn 0,95s |
| Búa | Đánh 6 quái, làm choáng 0,6s | Hồi đòn 1,15s |
| Máy cưa | Giữ Space/nút đánh để cưa nhanh, 2 mục tiêu | Tầm 58, sát thương từng nhịp thấp |
| Cặp búa liềm | Đỏ–vàng vắt chéo, hút máu; phím 7 gây sát thương bán kính 10m | Sát thương vừa, không hút máu từ đòn đánh hụt/quái chết |
| AK | Giữ Space/nút đánh để bắn nhanh, tầm 235, tự ngắm | Một mục tiêu, sát thương mỗi viên thấp, không xuyên vật cản |

**Chiêu riêng cặp búa liềm — Hào quang đỏ vàng (phím 7):** chỉ dùng khi đang trang bị bộ này. Tiêu hao 30 MP, hồi 12 giây, gây một lượt sát thương `52 + 4 × cấp + 7` lên mọi quái sống trong bán kính 10m (quy ước 1m = 20 đơn vị bản đồ, tức bán kính 200). Không giới hạn số mục tiêu. Hiệu ứng phát sáng đỏ–vàng và biểu tượng búa liềm vắt chéo tồn tại 1,6 giây; đây là hiệu ứng hình ảnh sau sát thương tức thời. Chiêu không hút máu; hút máu vẫn áp dụng cho đòn thường. Đổi vũ khí không xóa hồi chiêu.

Đòn thường dùng sát thương/tầm/tốc độ riêng của vũ khí; các skill phép giữ nguyên phạm vi và nhận bonus từ duy nhất món đang cầm. Cung/AK áp dụng sát thương ngay lúc bắn, đường tên/đạn là hiệu ứng hình ảnh; không tiêu hao đạn trong bản thử nghiệm. Vũ khí cầm trên tay và hiệu ứng đòn đánh được đồng bộ qua WebSocket.

Kho vũ khí `weapons` và ô đang cầm `weapon` nằm trong JSON nhân vật hiện có, tự lưu cả localStorage và PostgreSQL, không cần thay schema DB. Bản lưu cũ `weapon: 0/1` tự chuyển thành kiếm tập sự/kiếm sắt; vũ khí lạ hoặc không thuộc kho bị loại bỏ khi nạp bản lưu.

## Đã có

- Thế giới 1440 × 1040, làng, rừng, sông, cầu, va chạm, bản đồ nhỏ và bản đồ lớn.
- Di chuyển WASD / phím mũi tên / nhấn chuột, điều khiển cảm ứng. Chuột đi thẳng đến đích, chưa tự tìm đường vòng.
- Kiếm sĩ với chém thường, Lốc kiếm, lướt, bình máu, MP và hồi chiêu.
- Slime và sói với AI đuổi theo, tấn công, hồi sinh; HP, EXP, lên cấp, vàng.
- Chuỗi nhiệm vụ nhận từ NPC, hạ 5 Slime, trở lại nhận thưởng một lần.
- Nhà buôn bán bình máu và kho 9 loại vũ khí; nghỉ miễn phí hồi HP/MP.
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
    network.js     WebSocket, tự kết nối lại và nội suy hiển thị
tests/engine.test.js  Kiểm thử luật chơi bằng Node test runner
server.mjs           Máy chủ authoritative, WebSocket 20 Hz, đăng nhập và API
lib/store.mjs        PostgreSQL, mật khẩu scrypt, session và lưu nhân vật
db/schema.sql       Schema riêng aetheria.accounts
.env.example        Cấu hình DB và public origin
Dockerfile          Chạy backend trên hosting hỗ trợ container
.openai/hosting.json Cấu hình triển khai Sites
```

## Online thời gian thực và database đám mây

Luồng kết nối: **trình duyệt ⇄ WebSocket ⇄ máy chủ Node.js ⇄ PostgreSQL online**. Trình duyệt không kết nối trực tiếp tới DB. Không đưa mật khẩu DB hoặc service key vào mã client.

- Một phòng tối đa 20 phiên, một tiến trình server. Tick game và gửi trạng thái 20 Hz; client nội suy vị trí trong 50 ms. Server quyết định vị trí, sát thương, vàng, MP, hồi chiêu và giao dịch. Chat và hiệu ứng skill được phát tới người cùng phòng qua WebSocket.
- **Tài khoản:** đăng ký/đăng nhập bằng nút trên thanh đầu trang. Mật khẩu được băm bằng scrypt với salt riêng. Cookie session HttpOnly, SameSite=Strict; bật Secure trên HTTPS. Token lưu trong DB dưới dạng SHA-256, hết hạn sau 7 ngày; đăng nhập mới thay phiên cũ. Cùng một nhân vật chỉ có một kết nối điều khiển.
- **Lưu DB:** cấp độ, EXP, vàng, HP/MP, vị trí hợp lệ, vũ khí, bình máu, nhiệm vụ, số quái nhiệm vụ và tên nhân vật. Tự lưu mỗi 5 giây, sau thao tác chiến đấu/nhiệm vụ/mua đồ/đổi tên, khi ngắt kết nối, đăng xuất và tắt server bằng SIGINT/SIGTERM. Kiểm tra revision ngăn ghi đè bản lưu mới hơn. Sự cố đột ngột vẫn có thể mất thay đổi chưa được lưu, tối đa khoảng 5 giây trong điều kiện DB hoạt động bình thường.
- **Khách:** có thể chơi online ngay khi chưa cấu hình DB nhưng dữ liệu chỉ ở RAM. Đăng ký tạo nhân vật mới; không nhập vàng/đồ từ localStorage hay bản chơi khách vào DB.
- **Mất mạng:** dừng gửi lệnh, tự kết nối lại với thời gian chờ tăng dần, tải lại trạng thái server; không ghi bản chơi đơn đè lên nhân vật online. Server vẫn tiếp tục mô phỏng nhân vật trong thời gian chờ, nên mất mạng không bảo vệ khỏi quái.
- **Bản tĩnh:** khi không có backend `/api/config`, chạy chơi đơn bằng localStorage. Nếu muốn multiplayer qua Internet, phải triển khai backend Node.js; chỉ đưa `dist/` lên hosting tĩnh sẽ không đủ.
- **Không lưu:** quái, chat, hiệu ứng và trạng thái phòng khởi tạo lại khi restart. Chưa có PvP, chia phòng, giao dịch giữa người chơi, xác minh email/quên mật khẩu, chống DDoS hay thử tải 20 người. Đây là nền tảng thử nghiệm, chưa phải MMO production.

### Neon đã cấu hình tại máy này

Project [aetheria-rpg](https://console.neon.tech/app/projects/tiny-cherry-62311137), vùng Singapore (`aws-ap-southeast-1`), PostgreSQL 17 đã được tạo theo yêu cầu. Schema `aetheria.accounts` đã migrate; role runtime `aetheria_game` chỉ có quyền đọc/ghi schema game. URI thật nằm trong `.env` riêng, quyền file 600 và đã bỏ qua Git. Các bài smoke test trên DB thật đã xác nhận đăng ký, lưu dữ liệu, restart, khôi phục và đăng nhập/đăng xuất; tài khoản thử nghiệm đã được dọn.

Bản code tương thích Supabase qua PostgreSQL, nhưng chỉ Neon đã được kết nối và kiểm tra thực tế. Backend hiện mới chạy tại máy; project Neon không tự cung cấp URL chơi game. Cần triển khai Node.js lên hosting ở mục bên dưới để người ngoài mạng truy cập.

### Kết nối Neon hoặc Supabase

1. Tạo project PostgreSQL ở nhà cung cấp bạn chọn. Với Neon lấy URI từ **Connect**; với Supabase lấy URI **Session pooler** từ **Connect** (phù hợp backend chạy dài hạn, cả mạng IPv4). Dùng chuỗi dành cho Node.js/`pg` và TLS của nhà cung cấp; không tắt kiểm tra chứng chỉ. Tham khảo [Neon connection pooling](https://neon.com/docs/connect/connection-pooling), [Supabase Postgres connections](https://supabase.com/docs/guides/database/connecting-to-postgres), [node-postgres TLS](https://node-postgres.com/features/ssl).
2. Sao chép `.env.example` thành `.env` trong thư mục `aetheria` (`cp .env.example .env` trên Ubuntu, `copy .env.example .env` trong CMD). Thay `DATABASE_URL` bằng URI thật ngay trên máy. Mật khẩu có ký tự đặc biệt phải được URL encode. File `.env` đã được bỏ qua bởi Git; không gửi URI qua chat hoặc chụp ảnh nó.
3. Chạy `npm ci`, sau đó `npm run db:migrate`. Bước này tạo schema riêng `aetheria` và bảng `accounts`; không sửa các bảng game khác. Server cũng kiểm tra/tạo schema khi khởi động. Nếu có quản lý quyền DB riêng, dùng tài khoản có quyền tạo schema cho bước migration; không expose schema `aetheria` trong Supabase Data API.
4. Chạy `npm start` hoặc script gốc `run.sh` / `run.bat`. Mở game, chọn **Đăng nhập → Tạo tài khoản**. Khi đăng nhập thành công, dòng dưới thanh kỹ năng hiển thị lưu DB online.
5. Tắt server rồi chạy lại; đăng nhập cùng tài khoản để kiểm tra nhân vật được khôi phục. Khi `REQUIRE_DATABASE=true` hoặc `NODE_ENV=production`, thiếu DB hoặc DB khởi tạo lỗi sẽ dừng server, không tự chuyển sang lưu RAM.

Không có `.env` thì script chạy chế độ khách. `.env.example` chỉ là mẫu, không chứa DB thật. Code dùng PostgreSQL nên có thể chuyển Neon ↔ Supabase ↔ PostgreSQL khác bằng cấu hình và chuyển dữ liệu; không cần dùng hai DB cùng lúc.

### Đưa game lên Internet

Có sẵn `Dockerfile` và blueprint `../render.yaml` cho **một** web service. Chưa có dịch vụ hosting nào được tạo hay xuất bản bởi code này.

- Backend cần tiến trình Node.js dài hạn và hỗ trợ WebSocket. Với Render, triển khai Blueprint từ repository chứa `render.yaml`, hoặc tạo Web Service với root `aetheria`, build `npm ci --omit=dev --ignore-scripts`, start `npm start` và health check `/healthz`.
- Đặt biến môi trường hosting: `DATABASE_URL`, `NODE_ENV=production`, `COOKIE_SECURE=true`, `REQUIRE_DATABASE=true`, `PUBLIC_ORIGIN=https://ten-mien-game-cua-ban`. `PUBLIC_ORIGIN` phải khớp chính xác scheme/host/port của URL đang mở, không có dấu `/` cuối.
- Reverse proxy phải chuyển tiếp WebSocket Upgrade tới `/ws`; dùng HTTPS/WSS ở URL công khai. Không chuyển URL DB xuống frontend. Không mở trực tiếp cổng PostgreSQL cho trình duyệt.
- **Chỉ chạy một replica/process** cho phòng hiện tại. Database không đồng bộ tick giữa nhiều máy chủ. Muốn mở rộng cần thêm phân phòng/định tuyến và cơ chế phối hợp server; không tăng replicas của bản này. Revision sẽ từ chối bản lưu xung đột nhưng không thay thế phân phòng.
- Blueprint chọn gói free để làm mẫu. Dịch vụ miễn phí có thể ngủ/giới hạn tài nguyên; kiểm tra điều kiện nhà cung cấp trước khi dùng cho game liên tục. Xem [Render WebSockets](https://render.com/docs/websocket).
- Cấu hình backup và quyền truy cập ở dịch vụ DB. Chưa có chức năng quên mật khẩu; không dùng tài khoản có thông tin nhạy cảm trong bản thử nghiệm này.

Font Google là tùy chọn; khi không có mạng, giao diện dùng font hệ thống. Đồ họa game không cần tải asset ngoài.

## Kiểm thử

```sh
npm test
npm run check
```

Bộ kiểm thử gồm luật combat/quest/skill; WebSocket hai người chơi, trạng thái tự đẩy, chat, hiệu ứng, từ chối Origin khác, dữ liệu giả và input kẹt; PostgreSQL nhúng thật (PGlite) để kiểm tra schema, băm mật khẩu/token, lưu nhân vật, restart, đăng nhập lại, xoay/thu hồi session và từ chối ghi revision cũ. PGlite chỉ dùng trong kiểm thử, không thay DB online khi chạy game.

Kiểm tra thêm API HTTP tương thích ngược với server đang mở:

```sh
TEST_SERVER=http://localhost:4173 node --test tests/multiplayer.test.js
```

Kiểm thử DB nhúng không xác minh TLS, kết nối mạng hoặc quyền của một project Neon/Supabase thật; cần chạy lại migration và thử đăng nhập với `DATABASE_URL` của project đó trước khi xuất bản.

Kiểm tra DB cloud thật (chỉ chạy khi muốn kiểm tra lại; tạo tài khoản thử ngẫu nhiên rồi dọn đúng tài khoản đó):

```sh
npm run db:smoke
```

### Đồng đội thuê

Bình đứng tại (640, 610), phía đông nam làng, gần cầu. Đến gần và nhấn **E**, chọn **Thuê Bình · 100 vàng**. Mỗi nhân vật thuê một đồng đội; trả một lần và lưu cùng nhân vật (trình duyệt khi chơi đơn, PostgreSQL khi đăng nhập online).

Bình mặc quân phục xanh, đội mũ cối và cầm AK. Đồng đội tự tìm đường theo chủ qua cầu, bắn quái nhìn thấy trong 13 m, gây 12 sát thương mỗi 0,45 giây. Vàng, EXP và tiến độ nhiệm vụ từ quái bị hạ được tính cho chủ. Đồng đội không chiếm ô vũ khí của nhân vật và được đồng bộ cho người chơi khác trong phòng.

Linh — nữ pháp sư mặc áo tím, tóc dài, cầm trượng pha lê — đứng tại (520, 710), phía nam làng. Nhấn **E** gần cô ấy để thuê với **100 vàng**. Linh tự đi theo và hồi **25 HP mỗi 3 giây** khi chủ mất máu, trong tầm **9 m** và có đường nhìn thông thoáng. Không hồi vượt HP tối đa. Có thể thuê đồng thời cả Linh và Bình; cả hai được lưu cùng nhân vật và đồng bộ online.

### Chu kỳ ngày đêm

Ban ngày kéo dài **10 phút thực**, ban đêm **10 phút**, tổng một chu kỳ **20 phút**. Ánh sáng chuyển dần trong 30 giây hoàng hôn/bình minh; ban đêm có ánh sáng ở nhân vật, nhà và cầu. Thanh trên bản đồ hiển thị ngày hiện tại và thời gian đến lần đổi tiếp theo. Online dùng chung đồng hồ của phòng nên người vào sau vẫn thấy cùng ngày/đêm. Đồng hồ tiếp tục khi mở hộp thoại. Phòng bắt đầu ở ngày 1 khi server khởi động; bản chơi đơn bắt đầu ở ngày 1 khi tải trang.

## Chơi thật trong Wi-Fi/LAN bằng tài khoản

1. Trên **một máy chủ**, chạy `./run-lan.sh` từ thư mục gốc trên Ubuntu, hoặc mở `run-lan.bat` trên Windows. Cần `.env` có `DATABASE_URL` thật; tại máy hiện tại Neon đã được cấu hình. Script LAN bắt buộc database, tắt cheat phát triển và in link LAN, ví dụ `http://192.168.1.80:4173`. Nếu cổng bận, dừng đúng phiên game cũ hoặc đặt biến môi trường `PORT` sang cổng khác; script LAN không tự tắt ứng dụng đang chiếm cổng.
2. Những người chơi khác **không cần cài Node.js hay lấy file `.env`**. Chỉ kết nối cùng mạng và mở link LAN trên trình duyệt. Không dùng `localhost` trên máy bạn bè vì đó là chính máy họ.
3. Chọn **Tạo tài khoản**, nhập tên 3–24 chữ/số/gạch dưới, mật khẩu tối thiểu 10 ký tự và nhập lại mật khẩu. Tài khoản mới có nhân vật mới. Chọn **Đăng nhập** để tải lại nhân vật đã lưu trên Neon. Có thể tiếp tục chơi khách nhưng khách không lưu lên DB.
4. Nút **Phòng online** hiển thị link để sao chép, số người và tên/cấp các nhân vật trong phòng. Người chơi thấy nhau, đánh quái và trò chuyện qua WebSocket cùng server. Mỗi tài khoản chỉ có một phiên điều khiển; dùng tài khoản riêng cho từng người.
5. Trong **Tài khoản → Đổi mật khẩu**, nhập mật khẩu hiện tại và xác nhận mật khẩu mới. Mật khẩu chỉ lưu dưới dạng băm scrypt, không lưu trong localStorage. Chưa có phục hồi mật khẩu qua email.

Máy chủ cần luôn chạy; cần Internet trên máy chủ để kết nối Neon. Link LAN dùng HTTP nên chỉ dùng trong mạng riêng đáng tin cậy, không mở cổng này ra Internet; triển khai Internet dùng HTTPS và cấu hình production như mục trên. Cho phép Node.js/cổng TCP game qua tường lửa mạng riêng nếu cần; tắt cách ly thiết bị (AP/client isolation) hoặc chuyển sang cùng mạng chính nếu Wi-Fi khách chặn kết nối. Không cần mở cổng PostgreSQL hay chuyển tiếp cổng router để chơi LAN.

## Bản tải về cho người chơi ở các mạng khác nhau

Các máy người chơi mở **cùng URL HTTPS công khai**. Không chạy một server riêng ở mỗi máy. `../play-online.sh`, `../play-online.bat` hoặc `client/index.html` mở launcher Internet; không yêu cầu Node.js trên máy người chơi. Khi đã có URL, tạo bản ZIP cấu hình sẵn bằng `npm run client:build -- --url https://ten-mien-game-cua-ban`. Không truyền chuỗi DB vào lệnh này. ZIP chỉ chứa 6 file launcher trong `client/`; không chứa `.env`, mã backend, bản lưu hoặc thông tin tài khoản.

Trên server công khai, **Phòng online** hiển thị link Internet và nút tải ZIP `/download/client.zip`; ZIP tự gắn đúng URL phòng. Trên localhost/LAN chưa có cấu hình HTTPS công khai, endpoint tải trả lỗi rõ ràng và không tạo một địa chỉ Internet giả. Launcher chấp nhận HTTPS origin, chặn localhost/IP LAN/URL chứa thông tin đăng nhập và nhắc khi thiết bị đang offline. Tài khoản được nhập trực tiếp trên website game, không nhập trong launcher.

Render tự cấp biến [`RENDER_EXTERNAL_URL`](https://render.com/docs/environment-variables), được server dùng cho kiểm tra Origin và link phòng khi `PUBLIC_ORIGIN` chưa được đặt. [Web Service hỗ trợ WebSocket/WSS](https://render.com/docs/websocket); giữ một instance vì thế giới đang được mô phỏng trong RAM. DB Neon không tự thay thế server game. Muốn domain riêng, đặt `PUBLIC_ORIGIN` trùng đúng origin HTTPS. Cấu hình production tự chặn cheat, bắt buộc DB và dùng cookie Secure.

### Khóa mục tiêu và di chuyển

Nhấp vào quái hoặc nhấn **Tab** để khóa/đổi mục tiêu gần (trong 20 m), **Esc** hoặc nút Bỏ khóa để bỏ chọn. Vòng vàng và bảng HP hiển thị mục tiêu đang khóa. Chọn mục tiêu trước khi dùng kỹ năng từ giao diện. Hỏa long/Thiên lôi nhắm đúng quái được chọn; Lốc kiếm/Băng liên/Nova/Hào quang vẫn đánh quanh nhân vật, yêu cầu quái đã chọn nằm trong bán kính chiêu. Mục tiêu chết hoặc cách quá 30 m tự mất khóa. Server kiểm tra ID quái, tầm và vật cản trước khi trừ mana/hồi chiêu cho lệnh nhắm mục tiêu. API cũ không gửi targetId vẫn giữ cách dùng chiêu cũ để tương thích phiên bản trước.

WASD/phím mũi tên và nút di chuyển cảm ứng hủy điểm đến chuột cũ ngay trên client; server cũng ưu tiên phím nếu gói tin chứa cả phím và tọa độ. Thả phím không gửi lại điểm đến cũ. Phím game dùng vị trí phím vật lý để tránh sai WASD khi bật bộ gõ tiếng Việt.

Nhân vật mới (đăng ký tài khoản mới hoặc bắt đầu bản chơi đơn mới) có **1.000 vàng khởi đầu**. Nhân vật đã lưu giữ nguyên số vàng hiện có; đăng nhập hoặc tải lại trang không cộng thêm vàng khởi đầu.

### Thuê ngựa

Dũng giữ ngựa tại **(170, 480), phía tây làng**. Đến gần, nhấn **E**, chọn **Thuê ngựa · 200 vàng**. Thuê một lần, dùng lâu dài và lưu cùng nhân vật trên trình duyệt/DB. Tự lên ngựa sau khi thuê; **H** hoặc nút Lên/Xuống ngựa để chuyển trạng thái. Khi cưỡi: **+80 HP tối đa**, tốc độ từ **140 lên 210 đơn vị/giây (+50%)**. Xuống ngựa trở về chỉ số thường; phần trăm HP được giữ nguyên để việc lên/xuống không hồi máu miễn phí. Bình và Linh tăng tốc theo chủ đang cưỡi. Ngựa không vượt sông/vật cản; người chơi khác thấy trạng thái cưỡi qua WebSocket. Nhân vật cũ mặc định chưa thuê ngựa.

### Trại Nanh Đá và boss Ogre phía đông

Bản đồ mở rộng tới **2000 × 1560**. Qua cầu, đi tiếp về phía đông hoặc chọn **Trại Nanh Đá** trong Khám phá để hướng tới khu vực mới. Trại có đường đất, vòng đá, cổng/cọc gỗ, cờ tộc, lều da, đá phủ rêu, nấm và lửa trại chuyển động. Đá lớn có va chạm; lối vào và đấu trường để trống cho người chơi/đồng đội đi lại.

**Grom · Chúa Nanh Đá** đứng tại **(1740, 570)**, có **1800 HP** và cầm chùy. Đòn thường 22 sát thương; dậm đất báo trước **1,2 giây**, đánh vùng tròn **125 đơn vị**, 42 sát thương trước giáp, hồi 7 giây. Có thể né ra ngoài vòng cảnh báo. Online, đòn vùng ảnh hưởng mọi người trong vòng. Boss không đuổi về làng, quay về và hồi máu khi người chơi rời khu vực. Hạ boss nhận **500 vàng / 1200 EXP**, không nhận lặp cho cùng lần hạ; hồi sinh sau **180 giây**. Boss rồng ở phía nam vẫn giữ nguyên.

### Thú cưng vĩnh viễn

Gặp **An tại (680, 740), góc đông nam làng**, nhấn E hoặc chọn Cửa hàng thú cưng trong Khám phá. Có 4 thú: **Sói bạc 200 vàng** (12 sát thương/giây, tầm 6 m), **Tiên lá 250 vàng** (18 HP/4 giây), **Cáo nguyệt 250 vàng** (10 MP/4 giây), **Rồng lửa nhỏ 450 vàng** (20 sát thương/1,6 giây, tầm 12 m). Hai thú hỗ trợ hồi phục có tầm 9 m và không vượt HP/MP tối đa.

Mua một lần sẽ nằm vĩnh viễn trong **Túi đồ B → Kho thú cưng**. Trang bị đúng **một thú**; có thể đổi hoặc cất vào kho, không mất thú. Mua không tự trang bị. Đổi thú có tối thiểu 4 giây chờ trước lần hỗ trợ tiếp theo để tránh đổi liên tục lấy hồi phục. Thú đi theo chủ, tìm đường qua cầu, chạy theo khi cưỡi ngựa và quay lại khi chủ hồi sinh; không cần thuê lại. Thú hỗ trợ tấn công ưu tiên mục tiêu chủ khóa nếu nằm trong tầm và có đường đánh; vàng/EXP/nhiệm vụ khi hạ quái tính cho chủ. Có thể dùng cùng Bình, Linh và ngựa.

Kho `pets` và ô `pet` được lưu cùng JSON nhân vật trong localStorage/PostgreSQL, không cần bảng DB mới. Bản lưu cũ mặc định chưa có thú; dữ liệu thú không hợp lệ hoặc trang bị thú chưa sở hữu bị loại khi khôi phục. Vị trí thú và hiệu ứng hỗ trợ được đồng bộ qua WebSocket; server quyết định mua, trang bị, sát thương và hồi phục.

### Shotgun và Vòng cưa hộ thể

Orin bán **Shotgun tán xạ — 300 vàng**. Bắn tỏa hình quạt khoảng **55°**, tầm **190 đơn vị (9,5 m)**, tối đa **5 quái/lần**, hồi **1,05 giây**; sát thương cơ bản **38 + 4/cấp**, giảm tuyến tính còn 50% tại cuối tầm. Bắn theo hướng nhìn hoặc hướng quái đang khóa; không xuyên vật cản. Shotgun nằm trong kho vũ khí, vẫn chỉ trang bị một vũ khí và được lưu như các món cũ.

**Phím 8 — Vòng cưa hộ thể:** tiêu hao **28 MP**, hồi **14 giây**, tạo **3 lưỡi cưa** quay ở bán kính **85 đơn vị** quanh người trong **6 giây**. Không cần khóa mục tiêu hay trang bị máy cưa. Mỗi lần chạm gây **18 + 2/cấp + bonus kỹ năng từ vũ khí lúc kích hoạt**; cùng một quái không thể bị trúng nhanh hơn mỗi **0,45 giây**. Chỉ quái chạm một lưỡi cưa mới bị thương, không gây sát thương lập tức cho cả vòng. Có kiểm tra vật cản và lấy mẫu va chạm khi quay. Vòng cưa đi theo nhân vật, không quét sát thương trên cả đoạn đường khi lướt/teleport; mất khi hết thời gian hoặc người chơi bị hạ. Server mô phỏng va chạm, quyết định sát thương/phần thưởng và gửi vòng cưa cho cả phòng; trạng thái kỹ năng đang chạy không lưu vào DB.

### Ba màn hình và kho đồ theo tài khoản

- **Sảnh**: đăng nhập/đăng ký, quản lý tài khoản, phòng online và thông tin nhiệm vụ.
- **Vào game**: bản đồ, HUD chiến đấu và cần analog kéo để di chuyển. WASD vẫn dùng được trên máy tính.
- **Nhân vật & Kho đồ**: trạng thái cá nhân, đổi tên, trang bị vũ khí, thú cưng và vật phẩm.

Chạy `npm run db:migrate` bằng tài khoản DB có quyền tạo bảng để bổ sung
`aetheria.account_inventory`. Migration giữ đồ hiện có trong `accounts.character`
và chuyển bản sao sang kho riêng theo `account_id`. Nhân vật và kho đồ được lưu
nguyên tử, kiểm tra revision để tránh ghi đè từ phiên cũ. Chế độ khách không lưu
vào kho tài khoản. Khi mở sảnh/kho, input di chuyển dừng; thế giới online vẫn tiếp tục chạy.
