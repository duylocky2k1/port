# SPRAY TO SLAY

Mobile web game 9:16: xịt bong bóng, trả lời quiz và đọc tips chống nắng, tích Sun Points đổi quà.
Có 2 chế độ:

- **Một người chơi:** double-click `public/index.html` là chơi, không cần cài gì.
- **Chơi cùng lớp (LIVE):** host chiếu mã PIN + QR lên máy chiếu, cả lớp vào chơi cùng lúc, bảng xếp hạng chạy trực tiếp, cuối vòng hiện bục top 3 kèm quà. Cần chạy server (Cloudflare Worker + Durable Objects).

## Cách chơi

Bong bóng rơi từ trên xuống. **Chạm giữ, kéo để ngắm, thả tay để xịt**; kéo xuống vùng chai rồi thả để huỷ. Tia bay thẳng, dội được vào tường và làm nổ bóng đầu tiên chạm phải. Trúng liên tiếp hiện COMBO (không cộng điểm). Trên máy tính bấm `Space` để xịt.

- Có 3 tim: mỗi hàng bóng chạm vạch đỏ mất 1 tim, hết tim là hết lượt.
- Đang trả lời câu hỏi, đọc kiến thức hoặc mở quà thì đồng hồ và bóng đứng yên.
- Màn tổng kết có nút xem lại các câu hỏi và kiến thức đã gặp.

## Chế độ LIVE

### Luật khác với chơi một người

- Mỗi người có đủ 60 giây chơi thật (đồng hồ riêng, dừng khi đọc popup). Vòng tự chốt khi mọi người đang online đã xong, tối đa 3 phút; host có thể kết thúc sớm.
- Quà top 3: hạng 1 xịt ANESSA, hạng 2 voucher CGV, hạng 3 voucher chụp hình.
- Cả phòng gặp **cùng bảng bóng, cùng thứ tự câu hỏi, tips và điểm hộp quà** (chung seed).
- Nút "Đã hiểu" của Knowledge Bubble mở sau 3 giây.
- Không có nút tạm dừng. Màn kết quả hiện hạng trong phòng, top 3 thấy quà của mình.
- Xếp hạng: điểm cao hơn → nhiều câu quiz đúng hơn → đạt mức điểm đó sớm hơn.

### Chạy thử trên mạng LAN (trước khi deploy)

```bash
npm install
npm run dev            # chạy server ở cổng 8787, mở cho cả mạng LAN
hostname -I            # xem IP máy tính, vd 192.168.1.10
```

1. Trên máy tính mở `http://192.168.1.10:8787/host.html`. Phải dùng IP, **không dùng `localhost`**, nếu không mã QR sẽ trỏ về `localhost` và điện thoại không vào được.
2. Bấm **TẠO PHÒNG**.
3. Điện thoại (cùng wifi) quét QR hoặc mở `http://192.168.1.10:8787` → **CHƠI CÙNG LỚP** → nhập PIN + tên.
4. Đủ người thì bấm **BẮT ĐẦU** trên màn host.

### Deploy lên Cloudflare

Đây là một Worker **riêng** tên `spray-to-slay`, không liên quan Worker `port` (portfolio). Gói Workers Free là đủ.

**Cách 1: từ máy tính**

```bash
npx wrangler login     # đăng nhập Cloudflare trên trình duyệt
npm run deploy         # tạo Worker spray-to-slay + Durable Object
```

**Cách 2: nối GitHub (giống repo `port`)**

Đẩy thư mục này lên một repo GitHub riêng. Trong Cloudflare: Workers & Pages → Create → Import a repository → chọn repo. Để trống build command, deploy command giữ mặc định `npx wrangler deploy`.

**Gắn subdomain:** Workers & Pages → `spray-to-slay` → Settings → Domains & Routes → Add → Custom domain → nhập vd `spray.<domain-của-bạn>`.

Vào buổi học: máy chiếu mở `https://spray.<domain>/host.html`, cả lớp quét QR.

### Lưu ý vận hành

- Phòng tự xoá sau 6 giờ không hoạt động. Host refresh trang (cùng tab) vẫn giữ phòng.
- Người chơi refresh hoặc rớt mạng giữa vòng: tự vào lại, giữ điểm, giờ còn lại và số tim (bảng bóng được xếp lại).
- Host bấm vào tên trong phòng chờ để mời người đó ra (tên không phù hợp).
- Hạn mức gói free (theo trang giá Cloudflare): 100.000 request/ngày, 100.000 dòng ghi/ngày. Một vòng 50 người tốn khoảng vài nghìn dòng ghi.
- Điểm được tính trên máy người chơi. Server chặn điểm vô lý (sai cộng, giảm, nhanh hơn mức có thể), nhưng người rành kỹ thuật vẫn có thể gian lận tinh vi.

## Nhóm muốn sửa gì thì sửa ở đâu

| Muốn sửa | File |
|---|---|
| Câu hỏi, đáp án, bật/tắt câu (`use: true/false`) | `public/content/quiz.js` |
| 29 tips kiến thức và nguồn | `public/content/knowledge.js` |
| Chữ trên giao diện (kể cả màn host, LIVE) | `public/content/content.js` |
| Thời gian chơi, số tim, tốc độ rơi, tốc độ đạn, điểm, tỷ lệ spawn, hạng quà | `public/src/config.js` |
| Luật phòng LIVE (thời gian, kiểm tra điểm) | `worker/logic.js` |
| Tên và ảnh quà top 3 | `prizes` trong `public/content/content.js`, ảnh `public/assets/prize-*.jpg` |

Nếu đổi điểm trong `config.js` thì sửa cả nhãn điểm (`LABEL` trong `public/src/game/art.js`, `points`/`reward` trong `content.js`) và bảng điểm trong `worker/logic.js`, nếu không server sẽ từ chối điểm.

## Demo nhanh (chơi một người)

| Địa chỉ | Kết quả |
|---|---|
| `index.html?dev=1&time=15` | lượt chơi chỉ 15 giây |
| `index.html?dev=1&score=0` | vào thẳng màn tổng kết, chưa đủ điểm nhận quà |
| `index.html?dev=1&score=150` | ... hạng Sun Explorer |
| `index.html?dev=1&score=300` | ... hạng Sun Protector |
| `index.html?dev=1&score=450` | ... hạng Sun Shield Master |

## Cấu trúc

```
public/              mọi thứ được phát ra ngoài (chỉ thư mục này)
  index.html         game (người chơi)
  host.html          màn host chiếu lên máy chiếu
  content/           toàn bộ nội dung chữ
  assets/            ảnh chai, key visual, ảnh quà
  src/core/          logic thuần: spawn, ngân hàng câu hỏi, điểm + đồng hồ, hạng quà, RNG có seed
  src/game/          Phaser: khu vườn, bong bóng, tay SVG, bóng rơi, ngắm + bắn
  src/ui/            HTML/CSS: popup, hướng dẫn, tổng kết, đổi quà
  src/live/          người chơi LIVE: vào phòng, đếm ngược, gửi điểm, nối lại
  src/host/          màn host: phòng chờ + QR, bảng xếp hạng, bục top 3
  vendor/            Phaser 3.80, qrcode-generator (MIT)
worker/              Cloudflare Worker + Durable Object (mỗi phòng một object)
test/                npm test
wrangler.jsonc       cấu hình Worker
```

Mã voucher sinh ngẫu nhiên trên trình duyệt, chỉ để demo, không có giá trị quy đổi.
