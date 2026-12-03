# ORION — Tòa nhà đóng cửa

Một game truyện tranh tương tác bằng tiếng Việt cho Project 1 — Sản xuất Đa phương tiện.
Bạn được hẹn tới lấy bản gốc của một báo cáo tai nạn. 22:47, tầng 7 bị khóa từ tài khoản quản trị. Dựng lại camera, đối chiếu hồ sơ và khôi phục bản ghi của Minh để tìm lối ra — và người đã sửa kết luận. Cốt truyện trinh thám thực tế, ba kết thúc theo kết quả điều tra; [ghi chú cốt truyện](docs/STORY.md) có tiết lộ nội dung.

14 đoạn thoại điện thoại/hệ thống dùng giọng Việt Vibi TTS, tạo sẵn để chơi không cần API. Cách tạo lại bộ giọng: [TTS_OPTIONS.md](audio/script/TTS_OPTIONS.md).

## Game được làm bằng gì?

| Thành phần | Công nghệ trong dự án | Vai trò |
|---|---|---|
| Logic game | TypeScript 5.6.3 | Điều khiển màn chơi, câu đố, hội thoại, vật phẩm và tiến trình |
| Giao diện | HTML, CSS, DOM API | Hiển thị game trên trình duyệt; không dùng React, Unity hay Unreal |
| Hình ảnh | SVG cho bộ cảnh noir hiện hành | Vẽ căn phòng, đồ vật và vùng tương tác; repo còn giữ các bộ ảnh WebP cũ |
| Hiệu ứng | CSS và TypeScript | Mưa ngoài cửa sổ, chuyển cảnh, âm thanh nền và phản hồi thao tác |
| Công cụ build | Vite 5.4.11 | Chạy môi trường phát triển và đóng gói web tĩnh |
| Lưu tiến trình | LocalStorage | Lưu ván chơi và cài đặt trên trình duyệt đang dùng |
| Điện thoại trên web | SIP.js 0.21.2, WebRTC | Đăng ký, gọi máy nhánh và nhận âm thanh khi có tổng đài |
| Tổng đài | Asterisk 20.21.0, PJSIP | Phát lời thoại, nhận phím DTMF và kiểm tra mã cửa |
| Dịch vụ phụ trợ | Node.js, thư viện `ws` 8.23.0 cho event-bridge | Cấp tài khoản và chuyển sự kiện từ tổng đài về game |
| Giọng nhân vật | Vibi TTS, xuất thành file WAV | Tạo giọng trước; không gọi API tạo giọng trong lúc chơi |
| Xuất bản | GitHub Actions, GitHub Pages | Kiểm tra, build và phục vụ bản web public |

Các phiên bản trên lấy từ [web/package.json](web/package.json), [event-bridge/package.json](services/event-bridge/package.json) và [docker-compose.yml](docker-compose.yml), không có nghĩa là phiên bản mới nhất của từng công nghệ.

## Chỉ số dự án

### Dung lượng và số dòng

Đo ngày **03/12/2026**, tại commit **`e38d27b`**, trước lần bổ sung README này. Dung lượng dùng **1 MB = 1.000.000 byte**, **1 KB = 1.000 byte**; đây là kích thước file chưa nén.

| Chỉ số | Kết quả | Phạm vi |
|---|---:|---|
| File được Git quản lý | 360 file | Mã nguồn, cấu hình, tài liệu và tài nguyên |
| Toàn bộ file được Git quản lý | **18,84 MB** | 18.840.074 byte; không gồm lịch sử `.git` |
| File code, cấu hình, tài liệu | **0,86 MB** | 188 file văn bản, không tính tranh và âm thanh |
| Bản web đã build | **11,37 MB** | Toàn bộ `web/dist`, gồm tài nguyên |
| JavaScript của ứng dụng | 139,87 KB | Chunk `index-DpbwB7cY.js` |
| JavaScript thư viện SIP | 271,58 KB | Chunk `lib-DZFx5mtN.js`, được import động khi khởi tạo SIP |
| CSS đã build | 59,82 KB | `index-B0CrTS8V.css` |
| Thư viện đã cài trên máy đo | 96,78 MB | `web/node_modules`; không đưa nguyên thư mục này lên Pages |

`web/dist` chứa tất cả tài nguyên xuất bản, không phải lượng dữ liệu chắc chắn tải ngay khi mở trang. Các số trên không bao gồm video hướng dẫn, ảnh kiểm tra và báo cáo trong `outputs/`. Số liệu sẽ thay đổi khi sửa code hoặc tài nguyên.

| Phần chạy chính | Số file | Số dòng vật lý |
|---|---:|---:|
| TypeScript trong `web/src` | 57 | **5.513** |
| CSS trong `web/src` | 6 | **2.454** |
| JSON dữ liệu game trong `web/src` | 9 | **1.433** |
| JavaScript trong `services/*/src` | 10 | **818** |
| Tổng bốn nhóm | **82** | **10.218** |

Đếm dòng gồm dòng trống và chú thích. Bảng này không tính test, script tạo tài nguyên, cấu hình Asterisk hoặc thư viện bên ngoài; JSON là dữ liệu, không phải dòng lệnh thực thi.

### Nội dung và giao diện

| Chỉ số | Giá trị |
|---|---|
| Màn được khai báo | 10: mở đầu, giới thiệu, 5 khu vực chơi và 3 màn kết thúc |
| Câu đố chính | 4: ghép danh bạ, dựng CCTV, đăng nhập máy tính, nối dây |
| Điều tra bổ sung | Thu thập chứng cứ, đối chiếu hồ sơ, giải suy luận và nhập mã cửa |
| Nhánh kết thúc | 3: Bản gốc, Bàn giao, Người làm chứng |
| Giao diện | 5, mặc định **Hồ Sơ 0711** |
| Đoạn thoại điện thoại/hệ thống | 14 clip, 4 giọng, tổng **95,138 giây** theo manifest |
| Mức độ khó | 3 |
| Script kiểm thử web | 14 lệnh `test:*`; đây là số bộ chạy, không phải số test case |

Tổng thời lượng thoại là thời lượng của cả bộ file, gồm các nhánh thay thế; một lượt chơi không nhất thiết nghe hết. Nguồn: [scenes.json](web/src/data/scenes.json), [bộ câu đố](web/src/puzzles/index.ts), [theme.ts](web/src/engine/theme.ts), [voice-manifest.json](web/src/data/voice-manifest.json).

| Độ khó | Thời gian | Phạt thao tác sai áp dụng theo luật game | Phạt dùng gợi ý | Tầng gợi ý | Bỏ qua câu đố |
|---|---|---|---|---:|---|
| Dễ | Không giới hạn | 0 giây | 0 giây | 3 | Có |
| Thường | 25 phút | 30 giây | 60 giây | 3 | Có |
| Khó | 15 phút | 60 giây | 120 giây | 2 | Không |

Thông số lấy từ [difficulty.json](web/src/data/difficulty.json). Số lần nhập sai mã cửa là luật riêng; tổng đài cấu hình tối đa 3 lần.

### Phạm vi kiểm tra đã ghi nhận

Ở mốc tích hợp `e38d27b`, báo cáo UI ghi nhận **11 mục kiểm tra đạt**, không có lỗi runtime trong lượt chạy đó: chiều rộng **320, 390, 768, 1280, 1920 px**, chọn theme bằng bàn phím, chữ **140%**, giữ tiến trình, chuyển save cũ, giảm chuyển động và tắt nhấp nháy. Có kiểm tra bố cục ở viewport **640 × 450**, không phải phép đo thao tác zoom trực tiếp trên thanh trình duyệt. Bản public đã được kiểm tra theme mặc định và lưu tùy chọn.

Đây là kết quả của lượt nghiệm thu trước, không phải tuyên bố mọi cấu hình thiết bị đều đã được thử. **Chưa có benchmark FPS, CPU/RAM thực tế, thời gian tải trên mạng chuẩn hóa, độ trễ cuộc gọi, jitter, mất gói, MOS hoặc tải đồng thời.** Không dùng số tài khoản hay giới hạn Docker để thay thế các phép đo này.

## Điện thoại và kết nối SIP

SIP là giao thức dùng để đăng ký, thiết lập và kết thúc cuộc gọi qua mạng. Trong ORION, SIP chạy phía sau giao diện điện thoại: người chơi bấm số và gọi, còn SIP.js trao đổi với tổng đài Asterisk để nối máy.

### Công cụ, framework và thư viện sử dụng

| Thành phần | Công cụ / công nghệ | Công dụng trong phần điện thoại |
|---|---|---|
| Giao diện | HTML, CSS, **TypeScript 5.6.3** | Hiển thị điện thoại, bàn phím và trạng thái cuộc gọi |
| Framework giao diện | **TypeScript thuần + DOM API**, không dùng React/Vue | Điều khiển trực tiếp các thành phần trên trang |
| Công cụ phát triển | **Vite 5.4.11** | Chạy web khi phát triển và đóng gói sản phẩm |
| Thư viện SIP | **SIP.js 0.21.2** | Đăng ký tài khoản, gọi máy nhánh và kết thúc cuộc gọi |
| Tổng đài | **Asterisk 20.21.0**, module **PJSIP** | Tiếp nhận cuộc gọi, phát lời thoại và xử lý mã cửa |
| Kênh điều khiển cuộc gọi | **SIP qua WSS**, cổng **8089** | Truyền yêu cầu đăng ký, gọi và ngắt cuộc gọi |
| Kênh âm thanh | **WebRTC** | Truyền tiếng giữa tổng đài và trình duyệt |
| Codec âm thanh | **G.711 μ-law / A-law** | Mã hóa và giải mã âm thanh cho endpoint WebRTC |
| Tín hiệu bàn phím | **DTMF, chuẩn RFC 4733** | Gửi các chữ số người chơi nhập tới tổng đài |
| Backend phụ trợ | **Node.js ≥20** | Chạy dịch vụ cấp tài khoản và chuyển tiếp sự kiện |
| Cấp tài khoản | **account-lease**, cổng **8790** | Cho mỗi phiên chơi mượn một tài khoản SIP còn rảnh |
| Cập nhật giao diện | **event-bridge**, thư viện **ws 8.23.0**, cổng **8788** | Nhận sự kiện Asterisk qua AMI rồi chuyển về game bằng WebSocket |
| Triển khai backend | **Docker Compose** | Chạy Asterisk và hai dịch vụ phụ trợ |

Vite là công cụ phát triển/build, SIP.js là thư viện phía trình duyệt, còn Asterisk là phần mềm tổng đài. Các phiên bản được đối chiếu với [web/package.json](web/package.json), [account-lease/package.json](services/account-lease/package.json), [event-bridge/package.json](services/event-bridge/package.json) và [docker-compose.yml](docker-compose.yml).

### Hai chế độ hoạt động

| | Bản GitHub Pages hiện tại | Bản tích hợp SIP |
|---|---|---|
| Phát lời thoại | Trình duyệt phát WAV có sẵn | Asterisk phát lời thoại qua cuộc gọi WebRTC |
| Đăng ký tài khoản SIP | Không | Có, qua SIP.js |
| Kiểm tra mã cửa | Logic mô phỏng trong trình duyệt | Tổng đài nhận DTMF và quyết định kết quả |
| Backend | Không cần | Asterisk, account-lease, event-bridge |
| Micro | Không cần | Trình duyệt có thể yêu cầu quyền khi mở phiên WebRTC audio |
| Mục đích | Chia sẻ game, demo nội dung và giao diện | Demo tích hợp tổng đài và giao thức thoại |

Bản Pages đặt `VITE_FORCE_OFFLINE=1` trong [web/.env.pages](web/.env.pages). Vì vậy, nghe được giọng trên link public **không chứng minh đang có cuộc gọi SIP**. “Ngoại tuyến” trong game nghĩa là không cần tổng đài; lần tải trang và tài nguyên vẫn cần kết nối tới máy phục vụ web.

### Ví dụ sử dụng để thuyết trình

Ví dụ dưới đây mô tả **bản tích hợp SIP khi backend đang chạy**:

1. Sau khi mở khóa số **101**, người chơi mở điện thoại, nhập số và bấm **Gọi**.
2. SIP.js gửi yêu cầu tới Asterisk, có thể hiểu là: “Tôi muốn nối máy đến số 101.” Tổng đài trả lời và phát lời thoại của bảo vệ; WebRTC truyền âm thanh về trình duyệt để người chơi nghe manh mối.
3. Khi đến bước nhập mã cửa ở nhánh **100**, các phím số được gửi bằng DTMF. Asterisk kiểm tra mã; event-bridge chuyển kết quả về game để mở cửa hoặc thông báo nhập sai.
4. Khi người chơi bấm **Cúp**, SIP.js gửi yêu cầu kết thúc cuộc gọi.

Các máy nhánh này là kịch bản tự động trong đồ án, phát lời thoại có sẵn. Khi trình diễn bản GitHub Pages, giới thiệu rõ rằng điện thoại đang dùng âm thanh cục bộ để mô phỏng luồng chơi.

### Sơ đồ kết nối

```mermaid
flowchart LR
    WEB["Game trong trình duyệt / SIP.js"]
    LEASE["account-lease"]
    AST["Asterisk / PJSIP"]
    BRIDGE["event-bridge"]
    WEB -->|"HTTP(S): xin tài khoản theo phiên"| LEASE
    WEB <-->|"SIP qua WSS: đăng ký, gọi, kết thúc"| AST
    WEB <-->|"WebRTC: âm thanh, DTMF RFC 4733"| AST
    AST -->|"AMI: sự kiện game"| BRIDGE
    BRIDGE -->|"WebSocket: cập nhật giao diện"| WEB
```

1. Game xin một tài khoản còn rảnh từ `account-lease`, kèm địa chỉ WSS và SIP domain.
2. SIP.js mở WSS tới Asterisk và gửi `REGISTER`.
3. Người chơi gọi số máy nhánh; SIP.js gửi `INVITE`. WebRTC nhận âm thanh từ tổng đài.
4. Khi gọi cửa, từng phím số được gửi bằng DTMF. Asterisk dùng `Read()` để nhận mã, kiểm tra và phát phản hồi.
5. Asterisk phát sự kiện AMI; `event-bridge` chuyển các sự kiện như `CLIP_START`, `DOOR_WRONG`, `END` tới đúng phiên chơi.
6. Nếu khởi tạo SIP thất bại hoặc game nhận thông báo mất mạng, controller có cơ chế chuyển sang âm thanh cục bộ.

SIP điều khiển cuộc gọi; âm thanh đi qua WebRTC. Trong game này, đầu bên kia là kịch bản tự động của tổng đài, phát các bản ghi lời thoại. Nguồn triển khai: [sip-session.ts](web/src/phone/sip-session.ts), [controller.ts](web/src/phone/controller.ts), [accounts.ts](web/src/phone/accounts.ts), [dialplan](asterisk/conf/extensions.conf), [event-bridge](services/event-bridge/README.md).

| Số máy nhánh | Chức năng trong game |
|---|---|
| `0` | Giới thiệu và đặt lại trạng thái tổng đài khi bắt đầu ván mới |
| `101` | Lời thoại bảo vệ Khải |
| `102` | Thông tin kho lưu trữ |
| `103` | Bản ghi của Minh, có điều kiện mở khóa |
| `100` | Nhập mã cửa bằng DTMF |
| `113` | Nhánh hỗ trợ/kết thúc trong game; không gọi ra số khẩn cấp ngoài đời |

### Thông số SIP và backend

Các giá trị dưới đây là **cấu hình của repository**, không phải số liệu theo dõi một tổng đài đang chạy.

| Thông số | Giá trị cấu hình |
|---|---|
| Pool tài khoản mặc định | 20 cặp `sv01`–`sv20` / `sv01w`–`sv20w`; web dùng hậu tố `w` |
| Đăng ký mỗi tài khoản | `max_contacts=1` |
| Thời hạn lease | 90 giây, client gửi heartbeat mỗi 30 giây |
| Báo hiệu SIP trên web | WSS, TCP `8089`, đường dẫn `/ws` |
| SIP cho softphone UDP | UDP `5060`; trình duyệt dùng WSS thay vì cổng này |
| Dải cổng media | UDP `10000–10100` |
| Codec endpoint WebRTC | G.711 μ-law / A-law (`ulaw`, `alaw`) |
| DTMF | RFC 4733; client yêu cầu tone 160 ms, khoảng cách 50 ms |
| Mã cửa | 3 chữ số; Asterisk cấu hình tối đa 3 lần sai |
| AMI | TCP `5038`, dùng trong mạng Docker, không publish ra host theo Compose mặc định |
| account-lease | HTTP `8790`, publish trên `127.0.0.1` |
| event-bridge | HTTP/WebSocket `8788`, publish trên `127.0.0.1`; đường dẫn `/ws/events` |

Pool 20 tài khoản không phải kết quả kiểm thử 20 người gọi đồng thời. Giới hạn CPU/bộ nhớ khai báo trong Compose: Asterisk **2 CPU / `768M`**, account-lease **0,25 CPU / `128M`**, event-bridge **0,5 CPU / `256M`**; đây không phải mức tiêu thụ đo được hoặc cấu hình tối thiểu đã nghiệm thu.

Nguồn: [docker-compose.yml](docker-compose.yml), [endpoint templates](asterisk/conf/pjsip_endpoint_templates.conf), [rtp.conf](asterisk/conf/rtp.conf), [script tạo tài khoản](scripts/gen-accounts.sh).

### Chuẩn bị demo SIP thật

Chuẩn bị trước tài khoản Asterisk, chứng chỉ WSS, pool `services/account-lease/accounts.json` tương ứng và các biến môi trường backend theo [runbook](docs/RUNBOOK.md). Không chạy lại script tạo tài khoản trên một môi trường đang dùng nếu chưa chủ ý thay toàn bộ mật khẩu.

Khi đã có cấu hình backend, tại thư mục gốc:

```sh
docker compose up -d --build asterisk account-lease event-bridge
docker compose ps
docker compose exec asterisk asterisk -rx "pjsip show transports"
docker compose exec asterisk asterisk -rx "pjsip show contacts"
```

Trong `web/.env.local`, dùng endpoint phù hợp với máy demo và đặt `VITE_FORCE_OFFLINE=0`. Các biến liên quan là `VITE_LEASE_URL`, `VITE_LEASE_TOKEN`, `VITE_BRIDGE_WS`, `VITE_BRIDGE_TOKEN`. Khởi động lại Vite sau khi đổi cấu hình. WSS và SIP domain lấy từ tài khoản do lease trả về. Thông tin có tiền tố `VITE_` được đưa vào client; không đặt secret quản trị AMI hoặc API tạo giọng ở đây.

Để xác nhận demo đang dùng SIP, kiểm tra điện thoại ở trạng thái đã đăng ký, có contact trên Asterisk, gọi `101` nghe được lời thoại, rồi kiểm tra sự kiện từ bridge. Không chỉ dựa vào việc có âm thanh, vì chế độ dự phòng cũng phát được giọng.

GitHub Pages chỉ phục vụ phần web tĩnh. Muốn giữ giao diện trên Pages mà gọi SIP thật, phải có backend riêng truy cập được từ trình duyệt, HTTPS/WSS và cấu hình origin phù hợp, đồng thời build lại với chế độ SIP. Bản `build:pages` hiện tại chủ động ép ngoại tuyến. Hướng dẫn cấu hình web hiện hành nằm ở đầu [docs/WEB.md](docs/WEB.md); phần SPA cũ phía dưới chỉ để tham khảo lịch sử.

## Kịch bản thuyết trình

### Giới thiệu cơ bản, khoảng 1–2 phút

> Chào thầy và các bạn, hôm nay nhóm em xin giới thiệu **ORION — Tòa nhà đóng cửa**, một game điều tra và giải đố 2D chạy trực tiếp trên trình duyệt.
>
> Người chơi đến tầng 7 của tòa nhà Orion để nhận bản gốc của một báo cáo tai nạn. Tuy nhiên, cửa tầng bất ngờ bị khóa. Từ đây, người chơi phải tìm cách thoát ra, đồng thời làm rõ những điểm bất thường trong hồ sơ.
>
> Cách chơi chủ yếu là quan sát căn phòng, bấm vào đồ vật, thu thập chứng cứ và giải các câu đố. Ví dụ, người chơi có thể ghép lại danh bạ, sắp xếp dữ liệu camera, truy cập máy tính hoặc nối lại đường dây. Điện thoại nội bộ cung cấp lời thoại và những manh mối giúp tiếp tục điều tra.
>
> Game có giọng đọc tiếng Việt, phụ đề và sổ tay để xem lại thông tin. Phần hình ảnh sử dụng phong cách văn phòng ban đêm, kết hợp tiếng mưa và âm thanh môi trường. Người chơi có thể chọn ba mức độ khó, thay đổi giao diện và tiếp tục ván chơi đã lưu.
>
> Về công nghệ, nhóm sử dụng TypeScript, HTML, CSS và hình SVG, đóng gói bằng Vite. Bản public trên GitHub Pages phát các đoạn thoại đã tạo sẵn. Ngoài ra, dự án có chế độ tích hợp SIP.js, WebRTC và tổng đài Asterisk để thực hiện cuộc gọi tới các máy nhánh trong game.
>
> Sau đây, nhóm em xin demo một số thao tác chính: khám phá căn phòng, giải câu đố, sử dụng điện thoại và xem hồ sơ điều tra.

### Nói thêm về SIP, khoảng 30–45 giây

> Trong chế độ tích hợp tổng đài, game hoạt động như một điện thoại mềm trên trình duyệt. SIP.js đảm nhiệm đăng ký tài khoản và thiết lập cuộc gọi với Asterisk qua WebSocket bảo mật. WebRTC truyền âm thanh từ tổng đài về người chơi.
>
> Khi người chơi gọi máy nhánh 101, tổng đài phát lời thoại của bảo vệ. Khi nhập mã cửa ở máy nhánh 100, các phím số được gửi bằng DTMF để Asterisk kiểm tra. Kết quả được chuyển qua event-bridge về giao diện game.
>
> Riêng bản GitHub Pages đang trình diễn dùng âm thanh có sẵn, nên không cần chạy tổng đài.

Nếu đang demo bản SIP thật, thay câu cuối bằng: “Trong phần demo này, nhóm đã chạy Asterisk cùng các dịch vụ phụ trợ để minh họa luồng gọi thực tế.” Chỉ nói câu này sau khi đã xác nhận đăng ký và cuộc gọi thành công.

### Nói nhanh về quy mô, khoảng 20 giây

> Ở mốc đo của dự án, toàn bộ mã nguồn và tài nguyên được Git quản lý khoảng 18,84 MB. Bản web sau khi đóng gói khoảng 11,37 MB. Game có bốn câu đố chính, ba nhánh kết thúc, năm giao diện và 14 đoạn thoại tiếng Việt. Riêng phần TypeScript trong thư mục mã nguồn giao diện có khoảng 5.500 dòng.

## Kịch bản demo trực tiếp

Chọn độ khó **Dễ**, thử âm thanh trước và chuẩn bị một save dành riêng cho demo. Nếu chọn Chơi mới khi đã có save, thao tác này có thể thay tiến trình cũ.

| Mốc gợi ý | Thao tác | Nội dung nói |
|---|---|---|
| 0:00–0:20 | Mở màn đầu, giới thiệu tên game và độ khó | “Đây là game điều tra 2D, có thể chơi ngay trên trình duyệt.” |
| 0:20–0:45 | Vào văn phòng, đọc mục tiêu và bật Quan sát | “Thanh mục tiêu chỉ ra việc cần làm; đồ vật trong phòng có thể tương tác.” |
| 0:45–1:15 | Nhặt một mảnh giấy, mở túi đồ và minh họa ghép danh bạ | “Câu đố sử dụng các manh mối thu thập được trong môi trường.” |
| 1:15–1:45 | Mở điện thoại; dùng save đã mở khóa 101 nếu cần trình diễn cuộc gọi | “Điện thoại cung cấp lời thoại và thông tin phục vụ điều tra.” |
| 1:45–2:10 | Mở Hồ sơ / Sổ tay | “Thông tin đã tìm được được lưu để người chơi đối chiếu và suy luận.” |
| 2:10–2:30 | Mở Cài đặt, đổi theme hoặc cỡ chữ | “Game có năm giao diện, điều chỉnh chữ, âm thanh và chuyển động.” |
| 2:30–3:00 | Giới thiệu lưu tiến trình và kết thúc demo | “Người chơi có thể tiếp tục ván đã lưu và khám phá các kết thúc theo kết quả điều tra.” |

Chỉ nghe đoạn thoại 101 khi chấp nhận tiết lộ một phần manh mối. Nếu cần demo hoàn toàn không tiết lộ đáp án, chỉ giới thiệu bàn phím, phụ đề và trạng thái điện thoại; không phát cuộc gọi đã mở khóa. Video hướng dẫn và cách tạo lại nằm ở [docs/TUTORIAL.md](docs/TUTORIAL.md).

### Câu hỏi thường gặp khi thuyết trình

- **Game dùng engine gì?** Logic riêng bằng TypeScript và DOM trình duyệt, không dùng Unity hoặc Unreal.
- **Có AI trả lời trực tiếp không?** Không. Giọng nhân vật được tạo sẵn bằng TTS; lời thoại và nhánh chơi do dữ liệu, code game và dialplan điều khiển.
- **Lưu dữ liệu ở đâu?** Tiến trình giao diện lưu trong LocalStorage. Chế độ SIP còn có trạng thái cuộc gọi/trò chơi tương ứng trong Asterisk; không có đồng bộ tài khoản người chơi giữa các thiết bị.
- **Chạy trên GitHub có cần thuê host không?** Bản web tĩnh hiện tại chạy trên GitHub Pages. Demo SIP thật cần máy chạy backend; có thể chuẩn bị trên máy demo hoặc server riêng.
- **Hỗ trợ bao nhiêu người cùng lúc?** Backend chuẩn bị pool mặc định 20 tài khoản web. Chưa có phép thử tải để khẳng định số cuộc gọi đồng thời ổn định.
- **Có số đo hiệu năng chưa?** Đã có số liệu dung lượng, quy mô mã và phạm vi kiểm tra UI. Chưa có benchmark FPS, độ trễ SIP hay chất lượng thoại.

## Chơi thử

[Chơi trực tiếp trên GitHub Pages](https://kaing615.github.io/NT536.R11-P1/).
Bản public chạy hoàn toàn trong trình duyệt, có tranh, mưa và giọng đọc Việt tạo sẵn; không cần tài khoản, micro hay server riêng. Tiến trình lưu trên trình duyệt đang dùng. Tổng đài SIP/Asterisk trực tiếp chỉ dùng trong môi trường có backend.

Cần Node.js 20+ và npm. Trong thư mục `web`:

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Mở http://127.0.0.1:5173. Khi chưa có tổng đài, game tự chuyển sang âm thanh ngoại tuyến. Không cần micro để chơi ngoại tuyến.

- **Dễ:** không giới hạn thời gian; phù hợp xem toàn bộ câu chuyện.
- **Thường:** 25 phút; nhập sai hoặc dùng gợi ý tốn thời gian.
- **Khó:** 15 phút, ít gợi ý hơn, không bỏ qua câu đố.
- **Quan sát:** đánh dấu các điểm tương tác thông thường. Hồ sơ ẩn vẫn cần tự khám phá.
- **Hồ sơ / Sổ tay:** ghi mã, xem chứng cứ đã tìm và nối các suy luận về «M.».
- Chạm **Tiếp tục** để đọc thoại; bàn phím hỗ trợ Tab, Enter, Space và Escape.
- Điện thoại dọc: vuốt ngang hoặc dùng nút **Nhìn trái / Nhìn phải** để nhìn quanh phòng. Tọa độ tương tác giữ đúng với tranh.
- Trong **Cài đặt**, chọn một trong năm giao diện. Mặc định là **Hồ Sơ 0711**; các giao diện dùng chung cảnh và cách chơi.

## Bản trình diễn

```sh
npm run build:demo
npm run preview -- --host 127.0.0.1
```

Mở http://127.0.0.1:4173. `web/dist` là sản phẩm tĩnh, có đủ tranh và âm thanh. Nút, nội dung và hội thoại dùng Arial; giao diện Hồ Sơ 0711 dùng Georgia cho tiêu đề và Cambria/Times New Roman cho tiêu đề sổ tay. Các font lấy từ máy, không tải font bên ngoài. Không có service worker: «ngoại tuyến» ở đây là chơi không cần tổng đài, không phải cam kết tải lần đầu khi mất Internet.

Để cố định bản demo không dùng SIP, đặt `VITE_FORCE_OFFLINE=1` trước khi build. PowerShell: `$env:VITE_FORCE_OFFLINE='1'`. Hướng dẫn tổng đài ở [docs/PHASE_C.md](docs/PHASE_C.md); cấu hình web hiện tại ở [docs/WEB.md](docs/WEB.md).

## Xuất bản GitHub Pages

Workflow [deploy-pages.yml](.github/workflows/deploy-pages.yml) build và xuất bản khi có thay đổi trong `web/` được push lên `main`. Repository dùng **Settings → Pages → Source: GitHub Actions**.

`npm run build:pages` dùng đường dẫn gốc `/NT536.R11-P1/`, ép chế độ âm thanh tạo sẵn và loại `accounts.json` khỏi sản phẩm web. Chỉ `web/dist` được xuất bản; video hướng dẫn, ảnh kiểm tra và báo cáo thiết kế trong `outputs/` giữ trên máy. Kiểm tra bản build bằng `npm run preview`, rồi mở `http://localhost:4173/NT536.R11-P1/`.

GitHub Pages phục vụ web tĩnh miễn phí cho repository public: [tài liệu GitHub](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). Nếu đổi tên repository, cập nhật `--base` trong lệnh `build:pages` và liên kết chơi ở trên.

## Kiểm tra

Trong `web`: `npm run lint`, `npm run build:demo`, `npm run test:phase-b`, `npm run test:phase-c`, `npm run test:phase-d`.

Khi dev server đang chạy, dùng Chrome đã cài. Một số script hỗ trợ `CHROME_PATH`; kiểm tra script tương ứng nếu dùng đường dẫn trình duyệt riêng:

```sh
npm run test:playthrough-b
npm run test:playthrough-d
npm run test:experience
npm run test:story-voice
npm run test:design-refresh
npm run test:weather
npm run test:casefile-ui
npm run test:hotspot-labels
npm run test:text-layout
npm run test:bridge-contract
```

Kiểm tra riêng bản tĩnh sau khi build; `test:pages` tự mở server cho thư mục `dist`:

```sh
npm run build:pages
npm run test:pages
```

Test bridge cần chạy `npm ci` trong `services/event-bridge` trước. Artifact tùy bộ kiểm tra được ghi vào `web/artifacts` hoặc `outputs/` (không commit); bộ casefile dùng `outputs/casefile-ui/verification.json`. Hai bộ playthrough dùng debug để thiết lập một số trạng thái, sau đó thao tác UI; chúng không thay thế buổi chơi thử với người mới.

Backend: chạy `npm test` trong `services/account-lease`. Test event bridge cần `AMI_SECRET=test-ami` và `BRIDGE_TOKEN=test-bridge-token` trong môi trường, rồi `node --test test/*.test.js` tại `services/event-bridge`.

[Đánh giá và kết quả kiểm tra ngày 18/11/2026](docs/EXPERIENCE_REVIEW.md) ghi rõ phần đã làm và giới hạn của lượt kiểm tra.
