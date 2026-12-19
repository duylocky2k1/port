# SPRAY TO SLAY — Plan triển khai

Nguồn: `~/Downloads/[G2] Hành vi - Bài kết thúc môn.pdf` (26 trang). Phân loại: **Standard Mode**.

## 1. Goal

Mobile web game 9:16, góc nhìn thứ nhất: kéo để ngắm, bấm **XỊT** để bắn vỡ bong bóng, học kiến thức chống nắng qua quiz/tips, tích Sun Points, cuối game đổi quà theo hạng.

## 2. Constraints

- Giữ nguyên nội dung chữ, câu hỏi, fact, tỷ lệ spawn, mức quà trong doc.
- Theo convention của game trước (`../`): Phaser 3.80 vendored, không build step, không ES module, mở `index.html` bằng Chrome là chạy, toàn bộ chữ nằm trong `content/content.js`.
- Code nằm gọn trong `spray_to_slay/`, không sửa game "Giải cứu Hoàng tử".
- Không backend. Mã voucher sinh phía client, chỉ có giá trị demo.

## 3. Done When

- [x] Chơi trọn vòng: Welcome → Hướng dẫn → Chơi 60s → Tổng kết → Nhận quà → Chơi lại
- [x] Đủ 8 loại bubble, đúng điểm, đúng popup
- [x] Đồng hồ dừng ở Quiz / Knowledge / Gift / Pause, chạy tiếp đúng giây đã dừng
- [x] Không lặp câu hỏi hoặc tip trong một lượt; hết bank thì loại đó ngừng spawn
- [x] Tối đa 1 Gift trên màn hình
- [x] 4 nhánh kết quả đúng: <100, 100–249, 250–399, ≥400 (test cả biên 99/100, 249/250, 399/400)
- [x] Chạy ổn ở viewport 360×640 và 390×844, chữ tiếng Việt không tràn khung
- [ ] Thử trên ít nhất 1 điện thoại thật (touch + âm thanh)

## 4. Luồng màn hình

```
Welcome ──BẮT ĐẦU (sương phủ)──▶ How to play ──BẮT ĐẦU──▶ Game (60s) ◀──────────┐
                                                           │                    │
                                     ┌─────────┬───────────┼─────────┐          │ TIẾP TỤC
                                     ▼         ▼           ▼         ▼          │
                                   +10 bay   Quiz      Knowledge   Gift         │
                                  (không dừng) └───────────┴─────────┘──────────┘
                                                        (dừng đồng hồ)
                                             00:00
                                               ▼
                               Your Sun Score ──NHẬN QUÀ──▶ Sun Rewards
                                               └─CHƠI LẠI──▶ Game (reset bank)
```

"Bước 3 – Product Tutorial" trong doc không làm thành màn riêng: nó mô tả thao tác trong màn chơi, kèm một gợi ý tay chỉ ở lần xịt đầu (doc ghi sau hướng dẫn "chuyển đến màn hình chơi game ngay lập tức").

## 5. Kiến trúc

```
spray_to_slay/
├── index.html
├── vendor/phaser.min.js
├── content/
│   ├── content.js          chữ UI, điểm, hạng quà
│   ├── quiz.js             ngân hàng câu hỏi
│   └── knowledge.js        ngân hàng tips
├── assets/assets.js        ảnh dạng data URI (file:// không load được ảnh rời vào WebGL)
└── src/
    ├── config.js           thời gian, tỷ lệ spawn, kích thước
    ├── core/               LOGIC THUẦN, không đụng Phaser/DOM → test bằng node
    │   ├── spawner.js      shuffle bag, trần 1 gift, phân bổ lại khi hết bank
    │   ├── bank.js         xáo + rút không lặp
    │   ├── session.js      state machine, điểm, đồng hồ
    │   └── rewards.js      điểm → hạng
    ├── game/               Phaser: nền vườn, bong bóng, tay + chai, ngắm, sương
    ├── ui/                 HTML/CSS overlay: welcome, quiz, tips, gift, kết quả
    └── audio.js            WebAudio: xì, pop, ting, chime, nhạc nền
```

Phân vai: **Phaser vẽ phần chuyển động, HTML/CSS vẽ phần nhiều chữ.** Card quiz tiếng Việt cần xuống dòng và cuộn; làm trong canvas tốn công và dễ tràn.

State machine duy nhất: `welcome → howto → playing ⇄ (quiz | knowledge | gift | paused) → ending → result → reward`. Chỉ `playing` mới trừ giờ và nhận input xịt.

## 6. Critique thiết kế

| Lựa chọn | Phương án khác | Vì sao chọn |
|---|---|---|
| Phaser + DOM overlay | Phaser toàn bộ như game cũ | Popup nhiều chữ; đổi lại phải chặn touch xuyên từ overlay xuống canvas |
| Kéo đặt tâm ngắm, trúng bubble dưới tâm | Raycast (bubble đầu tiên trên đường ngắm) | Đổi lúc implement: bóng refill đúng chỗ cũ nên với raycast, hàng dưới chắn vĩnh viễn 3 hàng trên |
| Bag 40 vé: 14 quiz, 14 knowledge, 11 sản phẩm (xoay vòng 5 loại), 1 gift | `Math.random()` theo % | Ra đúng 35 / 35 / 27,5 / 2,5 mỗi 40 lần, không có chuỗi xui |
| Ảnh chai thật + bàn tay SVG tách layer ngón trỏ | 3D (three.js) | Đủ cho animation nhấn vòi; 3D quá nặng so với giá trị |

## 7. Quyết định cần chốt (doc mâu thuẫn hoặc thiếu)

Cột "Mặc định" là cách sẽ làm nếu nhóm không nói gì khác.

| # | Vấn đề | Trong doc | Mặc định |
|---|---|---|---|
| D1 | Điểm Very Water Resistant, Auto Booster | tr. 3–4: **+20** · mục VI.4: **+10** | +10 (mục VI là mục cơ chế) |
| D2 | Điểm Knowledge | tr. 4, 19, VI.4: **40** · mockup popup và màn chơi: **20** | 40 |
| D3 | Điểm trong bảng tổng kết | mockup: quiz 30, knowledge 20, gift 50 | Theo VI.4, coi mockup là minh hoạ; bỏ nút +/− |
| D4 | Quiz bank | ghi 20 câu · thực tế 24 câu 4 đáp án + 10 câu 3 đáp án, có câu trùng (bảng 9≈câu 06, 14≈02, 15≈05, 16≈08) | Chọn 20 câu không trùng ý, nhóm duyệt danh sách |
| D5 | Knowledge bank | ghi 20 tips · thực tế 29 fact | Dùng cả 29 |
| D6 | Tên / tagline | "Spray to Slay" + "Spray - Reapply - Slay" · "Spray - Protect - Slay" · wireframe "Sun Mist Challenge" | Tên: SPRAY TO SLAY, tagline: Spray - Protect - Slay, "Sun Mist Challenge" là tên màn chơi |
| D7 | Mở hộp quà | mục 4.4: tự mở · mockup: có nút MỞ HỘP QUÀ | Có nút, bấm xong chạy animation 7 bước |
| D8 | Dưới 100 điểm | không định nghĩa | Lời động viên + nút CHƠI LẠI, không có voucher |
| D9 | "Great Mist!" dạng âm thanh | không có file | Hiện chữ + chime; nhóm gửi file giọng đọc thì gắn vào |
| D10 | Nhạc Summer Chill | không có file | Tổng hợp bằng WebAudio; thay bằng mp3 nếu nhóm có |

## 8. Risks

1. **Hạng cao nhất quá dễ.** Với tỷ lệ spawn hiện tại, giả sử trả lời đúng 70%, kỳ vọng ≈ 29 điểm/bubble → **khoảng 14 bubble là đạt 400 điểm** (quà full-size), trong khi 60s chơi được cỡ 30 bubble. Gần như ai cũng nhận hạng cao nhất. Giữ theo doc, để ngưỡng trong `config.js` để chỉnh; nhóm nên cân nhắc nâng ngưỡng.
2. **Thời lượng thực dài hơn 1–2 phút.** 70% bubble mở popup dừng giờ. Giả sử 30 bubble và 8–10s đọc mỗi popup → một lượt khoảng 4 phút. Nếu demo trên lớp cần gọn: giảm giờ xuống hoặc giới hạn số popup.
3. **Bàn tay + ngón trỏ là phần khó đẹp nhất.** SVG sẽ ra kiểu minh hoạ, không photoreal như ảnh tham chiếu tr. 4. Muốn photoreal thì cần nhóm cung cấp ảnh tay.
4. **20 bong bóng trên màn 360px**: mỗi bóng ~60px, chữ "Very Water Resistant" sẽ không đọc được. Dùng icon + nhãn ngắn, tên đầy đủ ở hướng dẫn.
5. **Nội dung cần nhóm rà trước khi nộp**: fact 20 nói về sản phẩm Anessa nhưng dẫn nguồn WHO; fact 21 ghi "super waterproof" trong khi fact 9 nói không có kem nào chống nước hoàn toàn. Giảng viên dễ hỏi.
6. **Thương hiệu thật + voucher**: nếu đưa lên link public, màn quà cần dòng "Bản demo học tập, không phải chương trình ưu đãi chính thức" (doc cũng ghi ý này ở tr. 23).

## 9. Edge cases

- Hết giờ khi tia xịt đang bay → tia đó không tính điểm.
- Bấm XỊT liên tục → khoá đến khi tia trước kết thúc.
- Một bubble bị trúng 2 lần trong cùng frame → khoá bubble ngay khi trúng, chỉ cộng 1 lần.
- Chuyển tab / khoá màn hình → tự vào `paused`.
- Câu quiz cuối cùng trong bank được rút → thay các Quiz Bubble còn lại trên màn bằng loại khác (tương tự với Knowledge).
- Đóng tip bằng nút × → vẫn tính đã đọc, cộng 40, để không kẹt bubble.
- Đang có Gift mà bag rút ra Gift → đưa vào hàng chờ, rút vé kế tiếp.
- iOS chặn autoplay → khởi tạo audio ở lần chạm BẮT ĐẦU.
- Xoay ngang điện thoại → letterbox giữ 9:16.

## 10. Các bước làm

Mỗi bước xong là chạy và kiểm tra được.

| Bước | Việc | Kiểm tra |
|---|---|---|
| P1 | Khung dự án + `core/` (spawner, bank, session, rewards) | Unit test bằng `node --test`: tỷ lệ bag, không lặp, trần gift, biên hạng quà |
| P2 | Màn chơi thô: lưới 20 bubble, ngắm, XỊT, vỡ, điểm, đồng hồ | Chơi được 60s bằng hình khối placeholder |
| P3 | 3 popup: Quiz (đúng/sai + giải thích), Knowledge, Gift + nhập nội dung từ PDF | Đồng hồ dừng/chạy đúng; đối chiếu từng đáp án với PDF |
| P4 | Welcome, How to play, Pause, Tổng kết, Nhận quà, Chơi lại | Chơi trọn vòng 2 lần liên tiếp, lần 2 bank đã reset |
| P5 | Visual: Sunshine Garden, bubble soft-3D, tay + chai, sương, hạt sáng, cánh hoa, confetti | Screenshot so với wireframe tr. 2 và tr. 6 |
| P6 | Âm thanh + nhạc nền + nút bật/tắt | Đủ các dòng trong bảng mục IV của doc |
| P7 | QA mobile, `?dev=1` (nhảy màn, giờ ngắn, set điểm), README cho nhóm | Đi hết checklist "Done When" |

---

# Phần 2: Chế độ LIVE cả lớp (kiểu Kahoot)

## Goal
40–50 người chơi cùng lúc trong một phòng (mã PIN), host chiếu bảng xếp hạng live, hết giờ hiện bục top 3.

## Quyết định đã chốt (2026-12-16)
- Đồng hồ live **không dừng** khi mở popup: ai cũng đúng 60s, đồng bộ theo giờ server.
- Cả phòng **chung seed**: cùng bảng 20 bóng ban đầu, cùng thứ tự bóng refill, câu hỏi, tips, điểm hộp quà.
- Backend: **Cloudflare Durable Objects** (1 object = 1 phòng, WebSocket hibernation), Worker riêng `spray-to-slay` trên subdomain. **Không đụng Worker `port`.**
- Chế độ một người chơi (double-click `index.html`) giữ nguyên.

## Constraints
- Gói Workers Free: chỉ DO bản SQLite; 100k request/ngày; 100k row ghi/ngày (một vòng 50 người ≈ 2–3k row ghi).
- `crypto.randomUUID` không chạy trên `http://<IP LAN>` (không phải secure context) → tự sinh id bằng `getRandomValues`.

## Thiết kế
- `POST /api/rooms` → tạo phòng, trả `{pin, hostToken}`. PIN 4 số, phòng sống 6 giờ.
- `GET /api/rooms/:pin/ws?role=host&token=…` | `?role=player&pid=…&name=…`
- Host gửi: `start`, `end`, `reset`, `kick`. Player gửi: `score` (sau mỗi lần cộng điểm, kèm stats).
- Server kiểm tra điểm: khớp với stats (sản phẩm 10, quiz 50, tip 40, quà 5–20), không giảm, không vượt mức có thể đạt theo thời gian đã trôi, chỉ nhận trong giờ chơi + 5s trễ mạng.
- Xếp hạng: điểm ↓, số quiz đúng ↓, thời điểm đạt điểm đó ↑.
- Refresh giữa vòng: vào lại bằng cùng pid, tiếp tục từ điểm server đang giữ.

## Thay đổi luật trong chế độ live
- Knowledge Bubble: nút "Đã hiểu" mở sau 3 giây, để không thể bấm liên tục ăn +40.
- Không có nút tạm dừng; chuyển tab không dừng giờ.
- Màn kết quả hiện hạng trong phòng; không có nút CHƠI LẠI (host điều khiển vòng mới).

## Risks
1. Điểm tính phía client → vẫn có thể gian lận tinh vi; server chỉ chặn điểm vô lý.
2. Wifi lớp yếu → tự nối lại, gửi lại điểm; host có thể kết thúc vòng sớm.
3. Lệch đồng hồ máy → dùng giờ server gửi kèm mỗi thông điệp.

## Done When
- [x] Unit test logic phòng (kiểm điểm, xếp hạng, tên trùng)
- [x] `wrangler dev` local: host + ≥ 1 trình duyệt thật + 40 client giả chơi trọn vòng, top 3 đúng
- [x] Refresh giữa vòng không mất điểm; kick hoạt động; chơi lại vòng 2 cùng PIN
- [x] Hướng dẫn deploy trong README

## Đã làm khác so với thiết kế
- File game chuyển vào `public/`, chỉ thư mục này được phát ra ngoài (tránh đẩy `node_modules` lên Cloudflare).
- `compatibility_date` 2026-12-01.
- Người bị kick: client tự đóng kết nối khi nhận thông báo (server đóng thì trình duyệt mất ~2s mới ngắt hẳn).
- Còn lại: thử với điện thoại thật trên wifi lớp (chưa làm).

# Phần 3: Góp ý vòng 2 (18/12/2026)

## Quyết định
- Bắn theo hướng như bắn trứng khủng long, **không** ghép 3 màu; giữ nguyên cách tính điểm. Vẫn dùng nút XỊT.
- Bóng rơi 12px/giây; hàng chạm vạch mất 1 tim, đủ 3 lần thì hết lượt. Bắn sạch phần thấp thì hàng mới xuống nhanh.
- Dừng giờ khi đọc popup ở **cả hai chế độ** (thay quyết định (a) ở Phần 2). Vòng live tối đa 3 phút, tự chốt khi mọi người online đã xong.
- Quà top 3 live: xịt ANESSA / voucher CGV / voucher chụp hình. Hạng quà theo điểm (Explorer, Protector, Master) giữ nguyên ở cả hai chế độ.
- Màn mở đầu dùng key visual; trong game đổi sang sân tennis, trời xanh, mặt trời UV.

## Đã kiểm
- [x] Unit test 19/19, giao thức server 25/25, một người chơi 45/45, một vòng live (host + 1 người + 40 bot) 49/49
- [ ] Chơi thử trên điện thoại thật (cảm giác ngắm, tốc độ rơi)

## Góp ý vòng 3 (19/12/2026)
- Bỏ nút XỊT: thả tay là bắn (khác kịch bản PDF "nhấn XỊT"). Thêm giật chai, rung (Android), COMBO.
- Tốc độ rơi 12 → 18px/giây.
- Màn host: nền sân tennis như trong game, logo ANESSA tách từ ảnh quà, bục top 3 co theo chiều cao màn chiếu.
