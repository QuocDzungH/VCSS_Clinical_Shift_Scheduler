# Thiết kế lại app Xếp lịch trực: 4 hướng

> **VCSS — Vinmec Clinical Shift Scheduler · Hồ sơ portfolio: Hoàng Quốc Dũng.** Mã `SC-04` trong đường dẫn và nội dung kỹ thuật là mã dự án ban đầu.

Tài liệu này viết trước khi code giao diện, và được cập nhật sau khi kiểm tra. Nó trả lời ba câu hỏi:

1. Mỗi bản sắp xếp thông tin và luồng việc ra sao.
2. Mỗi bản dùng skill nào, áp dụng điều gì.
3. Màu lấy từ đâu, đã kiểm tra tương phản thế nào.

Đối chiếu từng tính năng với app Streamlit nằm ở [đối chiếu tính năng](../html_prototype/TINH_NANG.md).

## 0. Bài học từ lần trước

Ba bản trong `html_prototype/` bị chê vì vẫn giữ khung của Streamlit: thanh bên, đúng 8 trang, đúng thứ tự khối trong trang, chỉ đổi màu. Bốn bản dưới đây không có thanh bên liệt kê trang. Mỗi bản chọn một "trục" khác nhau để tổ chức mọi việc:

| Bản | Trục tổ chức | Người xếp lịch mở app thấy gì đầu tiên | Điện thoại |
|---|---|---|---|
| A. Hàng đợi việc | Việc cần quyết định | Danh sách việc, mở ra là xử lý được ngay | Danh sách → màn chi tiết, thanh hành động dính đáy |
| B. Lịch là trung tâm | Ngày trên lịch | Lịch cả kỳ, mỗi ô ngày cho biết đủ / thiếu người | Lịch tháng, chạm ngày mở tấm trượt từ đáy |
| C. Vòng đời kỳ | Bước của một kỳ | Các kỳ xếp theo thời gian, mỗi kỳ đang ở bước nào | Nhân viên: thẻ xếp dọc, thanh tab đáy |
| D. Không gian theo vai trò | Nơi làm việc (khoa, lịch) | Bàn điều phối: các khoa, lịch, tình hình hôm nay | Đầu trang giữ ngữ cảnh khoa, tab đáy theo vai trò |

Câu tự hỏi "người đã dùng app Streamlit nhìn vào có nhận ra bố cục cũ không?" được trả lời ở cuối mỗi bản.

## 1. Ràng buộc chung cho cả 4 bản

- **Dữ liệu:** chỉ lấy từ code của app qua `_build/export_data.py`, gồm mã NV (LeadDD1, NV3, BS3…), tên hiển thị tài khoản demo trong `app/domain.py`, tên khoa giả lập, kỳ lịch, giờ, lỗi quy tắc. Không có cột "họ tên".
- **Bảng xếp lịch kiểu Excel:** dùng y nguyên `app/grid/roster_grid.js` và `roster_grid.css` (script build chỉ bỏ từ khóa `export`). Mỗi bản chỉ thay phần bao quanh: thanh công cụ, panel lỗi, chú giải. Bảng lịch đã chốt dùng đúng HTML do `ui.roster_html` của app sinh ra.
- **Không lưu gì:** mọi nút ghi dữ liệu, tải file, sao lưu chỉ hiện thông báo "app thật sẽ làm gì". Không có fetch, không dùng localStorage. Đăng nhập, khóa sau 5 lần sai, phiên 8 giờ được giả lập trong bộ nhớ của trang.
- **Chữ:** Inter (Google Fonts) độ đậm 400/500/600/700. Thang cỡ 12 / 14 / 16 / 20 / 24 / 32. Chữ nội dung 14px trên máy tính, 16px trên điện thoại (dưới 640px). Số liệu dùng `tabular-nums`.
- **Hình khối:** khoảng cách theo bội 4px; nút và ô nhập bo 8px, thẻ bo 12px. Bóng nhẹ, không kính mờ. Vùng bấm trên điện thoại tối thiểu 44px.
- **Icon:** Lucide `lucide-static@0.469.0`. Script build `_build/icons.py` tải từ jsdelivr (phiên bản cố định) và nhúng SVG vào `core/icons.js`. Nét 2px, cỡ 16 hoặc 20, không dùng emoji.
- **Chỉ giao diện sáng.** Không có tên hay logo Vinmec, Facebook, Instagram trong giao diện. Tên app: "Xếp lịch trực" cùng icon `calendar-days`.
- **Màu ca trực là ngoại lệ bắt buộc.** Lấy từ `app/ui.py` (`SHIFT_BG`: D `#FFE699`, N `#9DC3E6`, AD `#C6E0B4`, CN `#5BC0DE`, P `#B4A7E5`, NB `#A9D18E`, 1/2 `#F8CBAD`, 16 `#F4B183`, mã nghỉ khác `#E7E6E6`) và từ `roster_grid.js` (màu định dạng có điều kiện của file Excel mẫu). Màu được dùng giống nhau ở lịch tháng, dòng thời gian, thẻ ca của nhân viên. Lưu ý: `roster_grid.css` không chứa màu mã ca; màu nằm trong `roster_grid.js` (biến `CF`) và `ui.py`.

### Lõi chung `core/`

Phần dùng chung được giữ tối thiểu, gồm:

- `data.js` (sinh tự động), `icons.js` (sinh tự động).
- `roster_grid.js` và `roster_grid.css`: chép nguyên từ app.
- `app-ui.css`: CSS của `ui.py`, dùng cho bảng lịch đã chốt.
- `core.js`, gồm:
  - truy xuất dữ liệu;
  - đăng nhập giả lập (sai mật khẩu, khóa sau 5 lần, hết phiên);
  - router hash và tham số `?as=&d=`;
  - hộp thoại có bẫy focus, Esc, trả focus;
  - thông báo dạng `aria-live`;
  - gắn bảng lịch;
  - tab ARIA;
  - vài khối nội dung nhỏ: ô nhập, bảng, bảng trước/sau, danh sách người thay, biểu đồ SVG. Các khối này chỉ có markup ngữ nghĩa, không có bố cục hay màu.

Bố cục, điều hướng, trang chủ, cách gom việc và CSS của từng bản viết riêng trong thư mục của bản đó.

## 2. Nguồn màu

Theo yêu cầu sau khi tôi lỡ mở trang đăng nhập facebook.com, tôi **không mở facebook.com hay instagram.com**. Mọi mã màu lấy từ tài liệu công khai bên dưới. Không mã nào được kiểm chứng trực tiếp trên sản phẩm. Cột "Mức tin cậy" ghi số nguồn khớp nhau.

### 2.1 Facebook (bản A và D)

| Vai trò trong app | Mã | Nguồn | Mức tin cậy |
|---|---|---|---|
| Nền trang | `#F0F2F5` | [Meta design system (open-design)](https://open-design.ai/plugins/design-system-meta/) "Web Wash"; [Mobbin](https://mobbin.com/colors/brand/facebook); [oppadu](https://www.oppadu.com/tools/design-systems-site/brand/facebook.html) "page bg" | 3 nguồn khớp |
| Nền thẻ, thanh trên | `#FFFFFF` | Mobbin; oppadu "card" | 2 nguồn |
| Chữ chính | `#050505` | open-design "Primary Text"; oppadu | 2 nguồn |
| Chữ phụ | `#65676B` | open-design "Secondary Text"; oppadu neutral-700 | 2 nguồn |
| Đường kẻ, viền ô nhập | `#CED0D4` | open-design "Divider (content separators, input borders)"; oppadu | 2 nguồn |
| Nền nút phụ, ô đang rê chuột | `#E4E6EB` | oppadu neutral-200 | 1 nguồn |
| Nền ô nhập, nền lồng | `#F2F3F5` | `--fds-comment-background` trong CSS thật của Instagram.com, trích ở [Project Wallace, 01/03/2023](https://www.projectwallace.com/blog/analyzing-instagram-css) (token chung của Facebook Design System) | 1 nguồn trích CSS thật |
| Chữ nút phụ | `#444950` | `--fds-button-text` (Project Wallace); open-design "Button Text Gray" | 2 nguồn |
| Nút chính, liên kết, mục đang chọn | `#0866FF` | oppadu (màu xanh sau đổi nhận diện 9/2023); [colorxs](https://www.colorxs.com/color/facebook-blue) | 2 nguồn. Có [bài báo](https://mb.com.ph/2023/9/25/did-you-notice-facebook-has-a-new-logo-with-enhanced-blue) ghi `#316FF6`, nên chưa thống nhất. Chọn `#0866FF` vì nhiều nguồn hơn và chữ trắng đạt 4.82:1 |
| Xanh FDS cũ (icon, viền chọn) | `#1877F2` | `--fds-blue-60` (Project Wallace); Mobbin; open-design "Facebook Blue" | 3 nguồn. Không dùng làm nền chữ trắng: chỉ đạt 4.23:1 |
| Nền mục đang chọn | `#ECF3FF` | `--fds-blue-05` (Project Wallace) | 1 nguồn trích CSS thật |
| Lỗi (icon, viền) | `#E41E3F` | open-design "Error Red" | 1 nguồn |
| Thành công (icon, viền) | `#31A24C` | open-design "Success Green" | 1 nguồn |
| Cảnh báo (icon, viền) | `#F7B928` | open-design "Warning Amber" | 1 nguồn |
| Nền lỗi / thành công / cảnh báo / thông tin | `#FCE4E4` / `#E6F4EA` / `#FFF3CD` / `#E7F3FF` | oppadu | 1 nguồn |

**Chỉnh để đạt 4.5:1** (chỉ trộn thêm màu đen, giữ nguyên sắc):

| Màu chữ | Gốc | Đã chỉnh | Lý do |
|---|---|---|---|
| Lỗi | `#E41E3F` | `#CD1B39` (+10% đen) | Gốc chỉ 3.81:1 trên `#FCE4E4` |
| Thành công | `#31A24C` | `#267D3B` (+23% đen) | Gốc 3.28:1 trên trắng |
| Cảnh báo | `#F7B928` | `#8D6917` (+43% đen) | Gốc 1.76:1 trên trắng |

Chữ xanh trên nền `#ECF3FF` (4.32:1) không đạt. Vì vậy mục đang chọn dùng chữ `#050505` trên nền `#ECF3FF`, kèm vạch xanh `#0866FF`.

### 2.2 Instagram (bản B và C)

| Vai trò trong app | Mã | Nguồn | Mức tin cậy |
|---|---|---|---|
| Nền trang, thẻ | `#FFFFFF` | [oppadu Instagram](https://www.oppadu.com/tools/design-systems-site/brand/instagram.html) bg-base | 1 nguồn |
| Nền phụ (vùng lịch, thanh) | `#FAFAFA` | oppadu bg-subtle | 1 nguồn |
| Chữ chính | `#262626` | oppadu text-primary | 1 nguồn |
| Chữ phụ | `#737373` | oppadu text-secondary | 1 nguồn |
| Đường kẻ | `#DBDBDB` | oppadu border-default | 1 nguồn |
| Nền nút phụ, nền được chọn | `#EFEFEF` | oppadu border-subtle, neutral-100 | 1 nguồn |
| Xanh hành động (viền focus, vạch chọn, icon) | `#0095F6` | oppadu "Instagram Blue, action", `.btn-primary` | 1 nguồn |
| Lỗi / thành công / cảnh báo (icon, viền) | `#ED4956` / `#00A651` / `#F5A623` | oppadu | 1 nguồn |
| Nền lỗi / thành công / cảnh báo / thông tin | `#FCE4E4` / `#DCF7E5` / `#FFF1D9` / `#E0F0FE` | oppadu | 1 nguồn |

**Chỉnh để đạt 4.5:1:**

| Màu | Gốc | Đã chỉnh | Lý do |
|---|---|---|---|
| Nền nút chính, liên kết | `#0095F6` | `#007ACA` (+18% đen) | Chữ trắng trên `#0095F6` chỉ 3.17:1; chữ xanh trên trắng cũng 3.17:1 |
| Chữ lỗi | `#ED4956` | `#BB3A44` (+21% đen) | 3.69:1 trên trắng |
| Chữ thành công | `#00A651` | `#007E3E` (+24% đen) | 3.19:1 trên trắng |
| Chữ cảnh báo | `#F5A623` | `#956515` (+39% đen) | 2.03:1 trên trắng |
| Chữ thông tin | `#0095F6` | `#0070B8` (+25% đen) | Để đạt trên nền `#E0F0FE` |

`#737373` trên `#EFEFEF` chỉ đạt 4.12:1. Vì vậy chữ phụ không đặt trên nền `#EFEFEF`; nút phụ dùng chữ `#262626`.

### 2.3 Không dùng

- Màu logo, dải chuyển màu logo Instagram (`#833AB4`, `#E1306C`…). Các trang tổng hợp liệt kê nhiều, nhưng đó không phải màu giao diện.
- Xanh `#3B5998` (Facebook cũ).
- Không có dải chuyển màu trang trí nào trong 4 bản.

Kết quả đo tương phản của mọi cặp chữ/nền đang dùng ở mục 7, do `_build/contrast.py` sinh từ chính file CSS.

## 3. Bản A: Hàng đợi việc

**Skill:** `/frontend-design-repo` (`anthropic-skills:frontend-design-repo`). **Màu:** Facebook.

### Ý tưởng

Người xếp lịch mở app để quyết định việc, không phải để đi qua 8 trang. Mọi thứ cần quyết được gom thành một hàng đợi:

- nhóm lỗi quy tắc của kỳ nháp;
- yêu cầu nghỉ chờ duyệt;
- đổi ca chờ duyệt;
- ca trống do nghỉ;
- ngày sự kiện thiếu người;
- giờ thừa quá hạn nghỉ bù;
- kỳ nháp chờ xếp hoặc chờ chốt;
- nguyện vọng chưa đáp ứng.

Mở một việc ra là có đủ thông tin để xử lý ngay trong khung chi tiết: bảng trước/sau, người thay gợi ý, lỗi mới, ô ghi chú, nút quyết định. Các công cụ không phải "việc" (bảng lịch, kỳ lịch, nhân sự, giờ thừa, Excel, điều kiện xếp lịch) mở bằng bảng lệnh `Ctrl+K` hoặc nút "Công cụ". Chúng hiện ra dạng tấm trượt từ phải, đè lên hàng đợi, đóng lại là về đúng việc đang xem.

### Kế hoạch thiết kế (theo skill)

- **Màu (5 tên):** nền Wash `#F0F2F5`, mặt Card `#FFFFFF`, mực Ink `#050505`, mực phụ Ink-2 `#65676B`, xanh Action `#0866FF`; đường kẻ `#CED0D4`.
- **Chữ:** chỉ Inter. Dòng việc 14/20, dòng phụ 12/16, tiêu đề chi tiết 20/28. Mật độ cao: hàng việc cao 56px trên máy tính.
- **Bố cục:** ba vùng.

```
┌ Thanh trên 48px: [lịch] Xếp lịch trực │ Khoa Sản ▾ Điều dưỡng │ [Tìm việc, người, công cụ… Ctrl K] │ Công cụ │ 22:41 │ NV ▾ ┐
├ Bộ lọc: [Tất cả 7] [Lỗi quy tắc 4] [Nghỉ 2] [Đổi ca 1] [Ca trống 1] [Kỳ lịch 1] … ▾ Đã xử lý ─────────────────────┤
├───────── Hàng đợi 420px ───────────┬────────────── Chi tiết việc (cuộn riêng) ──────────────────────────┤
│ ▌Nghỉ · NV8 · T7 05–CN 06/12       │ Yêu cầu nghỉ của NV8                                              │
│   Gửi muộn · 2 ca bị ảnh hưởng     │ Ca bị ảnh hưởng  [N] 05/12  [D] 06/12                             │
│ ▌Đổi ca · NV3 → NV12 · CN 06/12    │ Cảnh báo: 05/12 thiếu người…                                      │
│ ▌V1 · Thiếu người tua D/N · 62     │ Ghi chú cho NV8 [________]                                        │
│ …                                  │ ─ Thanh quyết định dính đáy: "Duyệt: ca N 05/12 sẽ thành ca trống"│
└────────────────────────────────────┴───────────────────────────────────────────────────────────────────┘
```

- **Căn lề:** canh trái toàn bộ; số canh phải trong bảng.
- **Nguyên tắc:**
  1. Mỗi việc tự đủ thông tin để quyết.
  2. Bàn phím trước: `↑`/`↓` chọn việc, `Enter` mở, `Esc` đóng, `Ctrl+K` mở bảng lệnh.
  3. **Điểm nhấn duy nhất:** thanh quyết định dính đáy khung chi tiết. Thanh này nói trước hậu quả của nút bấm, ví dụ "Duyệt: ca N 05/12 sẽ thành ca trống, chuyển sang việc Ca trống". Mọi thứ khác giữ yên lặng.

**Rà lại theo brief:**

- Bản nháp đầu có cột lọc dọc bên trái hàng đợi. Cột này lặp lại hình thanh bên của Streamlit, nên đổi thành hàng nút lọc ngang phía trên.
- Bản nháp đầu có thẻ số liệu lớn ở đầu trang. Đó là kiểu mặc định "số to, nhãn nhỏ", nên bỏ. Số đếm chỉ nằm trong nút lọc.
- Nhãn và chuỗi meta không viết hoa toàn bộ, không nối bằng dấu "·". Meta tách thành từng phần tử riêng, như hướng dẫn của skill.

### Trang chủ theo vai trò

- **Người xếp lịch:** hàng đợi việc của lịch đang chọn. Kỳ nháp hiện như một việc "Kỳ 2/2027 chưa xếp"; xử lý xong thì biến mất (giả lập trong phiên).
- **Nhân viên:** hàng đợi "Việc của tôi", gồm:
  - đồng nghiệp nhờ nhận ca;
  - thông báo mới;
  - yêu cầu đang chờ;
  - nguyện vọng đang mở;
  - hạn gửi đơn nghỉ.

  Phía trên là dải 14 ngày tới, mỗi ô một ca, tô màu ca. Xin nghỉ, đổi ca, lịch tháng, lịch cả khoa, giờ và phép mở bằng nút "Công cụ".
- **Quản trị:** hàng đợi "Việc quản trị", gồm:
  - lịch chưa có người xếp;
  - bộ quy tắc chưa xác nhận;
  - tài khoản bị khóa hoặc đang tắt;
  - yêu cầu toàn viện đang chờ (chỉ để biết).

  Công cụ: Các khoa, Tài khoản, Gán vai trò, Sao lưu.

### Ba luồng chính

1. **Duyệt nghỉ và điền ca trống:** việc "Nghỉ · NV2" → xem ca bị ảnh hưởng, cảnh báo → Duyệt (giả lập) → việc "Ca trống" → chọn người thay gợi ý → xem trước → Áp dụng.
2. **Xếp kỳ mới:** việc "Kỳ 2/2027 chưa xếp" → Xếp lịch giúp tôi (kết quả thật) → các nhóm lỗi biến mất → Mở bảng lịch (tấm trượt toàn màn) sửa tay → tab Kiểm tra quy tắc → Chốt (hộp xác nhận).
3. **Nhân viên nhận ca giúp đồng nghiệp:** việc "NV12 nhờ bạn nhận ca D T7 05/12" → xem giờ sau khi nhận → Đồng ý. Sau đó mở Công cụ → Lịch tháng → chọn ngày → Xin nghỉ (điền sẵn ngày).

### Điện thoại

Hàng đợi chiếm cả màn. Chạm một việc thì màn chi tiết trượt vào, có nút Quay lại và thanh quyết định dính đáy (nút cao 44px). Bảng lệnh thành ô tìm kiếm toàn màn.

### Khác Streamlit và 3 bản còn lại

- Không có danh sách trang. Đơn vị điều hướng là "việc", không phải "trang".
- Duyệt nghỉ, đổi ca, ca trống, lỗi quy tắc nằm chung một danh sách, xếp theo mức gấp. Streamlit tách chúng ra 3 trang.
- So với B: A không có lịch làm trung tâm; lịch chỉ là một công cụ mở khi cần. So với C: A không theo bước của kỳ. So với D: A không bắt chọn nơi làm việc trước; mọi việc của lịch đang chọn dồn về một chỗ.
- Người dùng Streamlit nhìn vào sẽ thấy giống một hộp thư công việc, không giống app cũ.

## 4. Bản B: Lịch là trung tâm

**Skill:** `/frontend-design-repo`. **Màu:** Instagram.

### Ý tưởng

Lịch chiếm phần lớn màn hình. Mọi thao tác (nghỉ, đổi ca, gọi CN, bổ sung ngày sự kiện, giờ thừa, duyệt yêu cầu) bắt đầu từ một ngày, một người hoặc một ô trên lịch, và hiện trong panel bên. Lịch có 3 tầm (Tháng / Tuần / Ngày) × 2 góc nhìn (Theo ca / Theo người).

- **Tháng theo người** chính là bảng Excel (kỳ nháp, sửa được) hoặc bảng lịch đã chốt của app.
- **Tháng theo ca** là lịch ô vuông, mỗi ngày có dải đủ/thiếu người.
- **Tuần** là dòng thời gian D / N / CN.
- **Ngày** là các làn ca của một ngày.

### Kế hoạch thiết kế (theo skill)

- **Màu (5 tên):** nền Paper `#FFFFFF`, vùng lịch Mist `#FAFAFA`, mực Ink `#262626`, mực phụ Ash `#737373`, đường kẻ Line `#DBDBDB`; xanh Action `#0095F6` (nút `#007ACA`).
- **Chữ:** Inter. Số ngày 20/24 đậm 600 `tabular-nums`. Phần khung chỉ dùng 12–14px để nhường chỗ cho lịch.
- **Bố cục:**

```
┌ 56px: [lịch] ‹ Kỳ 12/2026 › 26/11–25/12  Đã chốt │ [Tháng|Tuần|Ngày] [Theo ca|Theo người] │ Lớp: Yêu cầu · Giờ thừa │ Khoa Sản ▾ │ ⋯ ┐
├ Lịch (chiếm ≥ 85% chiều cao) ─────────────────────────────────────────────┬ Panel 360px (mở khi chọn) ─┤
│ T2   T3   T4   T5   T6   T7   CN                                           │ T2 07/12                    │
│ 07 ▮▮▮▮ D 4/4  ▮▮▮▯ N 3/4 ⚠  ● 1 nghỉ chờ duyệt                            │ Ca N: 3/4 người             │
│ …                                                                          │ [Chọn người thay] [Nghỉ…]   │
├ Dải trạng thái 36px: ● 10/11 quy tắc đạt │ 1 cảnh báo │ Giờ 200–220h │ Kiểm tra │ Thống kê │ Nhật ký ─────┤
```

- **Căn lề:** lịch canh lưới 7 cột; chữ trong panel canh trái.
- **Nguyên tắc:**
  1. Khung (thanh trên + dải trạng thái) không quá 15% chiều cao màn hình.
  2. Mọi hành động "đặt" ở một ngày hoặc một người, không có trang riêng cho nghỉ hay đổi ca.
  3. **Điểm nhấn duy nhất:** dải đủ/thiếu người (D / N / CN) ở đáy mỗi ô ngày. Nhìn một lượt là thấy ngày nào thiếu, không cần mở bảng.

**Rà lại theo brief:**

- Ý đầu có cột danh sách nhân viên bên trái lịch. Cột này lấy chỗ của lịch và giống thanh bên, nên bỏ. Lọc người chuyển vào ô tìm mã NV trên thanh trên.
- Ý đầu dùng thẻ số liệu cho 4 chỉ số. Chuyển xuống dải trạng thái mỏng ở đáy để lịch không bị đẩy xuống.

### Trang chủ theo vai trò

- **Người xếp lịch:** lịch của kỳ chứa hôm nay, góc nhìn Tháng theo ca. Kỳ nháp mở thẳng bảng Excel kèm thanh công cụ mỏng (Xếp lịch giúp tôi, Lưu nháp, Bỏ ô chưa lưu, Chốt).
- **Nhân viên:** lịch tháng của tôi, ô tô theo màu ca. Thanh trên hiện "Ca tới", "Phép còn", "Giờ thừa". Nút gạt "Của tôi / Cả khoa" chuyển sang bảng cả khoa, dòng của tôi tô vàng. Chạm một ngày mở panel: ca, người cùng tua, Xin nghỉ ngày này, Đổi ca, Nguyện vọng (với kỳ nháp).
- **Quản trị:** dòng thời gian các lịch: mỗi dòng một lịch (khoa × chức danh), thanh ngang là các kỳ. Chọn một dòng mở panel lịch: bộ quy tắc, người xếp lịch, đổi bộ quy tắc, gán vai trò. Tài khoản, Gán vai trò, Sao lưu nằm trong menu "⋯".

### Ba luồng chính

1. **Một người báo nghỉ đột xuất:** chạm ô của NV trên Tuần/Ngày → panel người → Nghỉ đột xuất → danh sách người thay (máy gợi ý) → xem trước → Áp dụng.
2. **Duyệt nghỉ:** bật lớp "Yêu cầu" → ngày có chấm → panel ngày → yêu cầu của NV8 → Duyệt / Từ chối.
3. **Nhân viên đổi ca:** lịch của tôi → chạm CN 06/12 → Đổi ca (điền sẵn ngày) → chọn đồng nghiệp gợi ý → Gửi.

### Điện thoại

- Mặc định Tháng theo ca, mỗi ô ngày còn chữ số và 3 vạch đủ/thiếu.
- Panel thành tấm trượt từ đáy.
- Bảng rộng cuộn ngang trong vùng riêng.
- Dải trạng thái thu thành một nút.

### Khác Streamlit và 3 bản còn lại

- Không có trang "Điều chỉnh sau chốt" với 6 tab. 6 loại điều chỉnh trở thành hành động trong panel của ngày hoặc người.
- So với A: B không có danh sách việc; việc hiện ra dưới dạng chấm trên lịch. So với C: B không chia bước. So với D: B chỉ có một màn chính, không có tab không gian làm việc.

## 5. Bản C: Vòng đời kỳ lịch

**Skill:** `/ui-ux-pro-max`. Lệnh đã chạy:

```
search.py "hospital staff scheduling workflow stepper mobile-first" --design-system --density 4 --variance 3 --motion 2
```

Skill chọn phong cách **Minimalism & Swiss Style**: thoáng, chức năng, lưới rõ, tương phản cao. Màu gợi ý của skill không dùng; thay bằng màu Instagram theo yêu cầu. Font gợi ý kèm Playfair cũng không dùng; chỉ Inter theo yêu cầu.

Các quy tắc áp dụng từ `ux-guidelines`:

- chỉ báo tiến trình cho quy trình nhiều bước ("Bước 2/6");
- nút Quay lại dễ đoán;
- thanh tab đáy tối đa 5 mục, có chữ kèm icon;
- vùng chạm 44px;
- trạng thái rỗng có hành động;
- hộp xác nhận cho thao tác khó hoàn tác;
- lỗi đặt cạnh ô nhập;
- bảng rộng thì cuộn ngang hoặc thành thẻ.

**Màu:** Instagram.

### Ý tưởng

Mỗi kỳ là một quy trình 6 bước: **Chuẩn bị → Xếp → Kiểm tra → Chốt → Vận hành → Quyết toán giờ**. Trang chủ người xếp lịch là các kỳ xếp theo thời gian. Mỗi kỳ cho biết đang ở bước nào và bước đó còn bao nhiêu việc.

Mở một kỳ là thấy thanh bước, mỗi bước một màn thoáng, có một nút chính "Sang bước …". Mọi tính năng của app được xếp vào đúng bước:

- **Chuẩn bị:** nhân sự, điều kiện xếp lịch, ngày lễ, ngày sự kiện, nguyện vọng đã nhận.
- **Xếp:** máy xếp, bảng Excel.
- **Kiểm tra:** 3 tab kiểm tra quy tắc / thống kê / nhật ký sửa, 4 chỉ số.
- **Chốt:** xác nhận, mở lại chốt.
- **Vận hành:** đổi ca, nghỉ chờ duyệt, ca trống, nghỉ đột xuất, nghỉ nhiều ngày, ngày sự kiện, CN gọi vào, xem lịch.
- **Quyết toán giờ:** giờ thừa, nghỉ bù, điều chỉnh tay, xuất Excel và CSV.

### Hệ thiết kế (theo skill)

- Khoảng trắng rộng: khối cách nhau 32–48px; một cột nội dung tối đa 960px.
- Thanh bước dạng số thứ tự thật (đây là một trình tự, nên đánh số là đúng nghĩa).
- Chữ 16px cho nội dung trên điện thoại, 14px trên máy tính; tiêu đề bước 24px.
- Viền `#DBDBDB` thay cho bóng.

### Trang chủ theo vai trò

- **Người xếp lịch:** "Các kỳ của Khoa Sản · Điều dưỡng". Thẻ kỳ theo thời gian, thanh 6 bước thu nhỏ, số việc của bước hiện tại. Thẻ cuối là "Tạo kỳ mới" với 3 cách.
- **Nhân viên (điện thoại trước):** dòng thẻ dọc:
  - thông báo;
  - ca hôm nay (thẻ lớn);
  - ca tới;
  - cần bạn trả lời;
  - 14 ngày tới (thẻ ngày cuộn ngang, tô màu ca);
  - phép và giờ.

  Thanh tab đáy: Hôm nay · Lịch · Yêu cầu · Cả khoa · Tôi.
- **Quản trị:** "Vòng đời khoa". Mỗi lịch đi qua 5 mốc: có bộ quy tắc đã xác nhận → có người xếp lịch → có nhân viên gán mã → có kỳ lịch → kỳ hiện tại đã chốt. Chọn một lịch để làm bước còn thiếu: đổi bộ quy tắc, gán vai trò. Tài khoản và Sao lưu là hai tab trên.

### Ba luồng chính

1. **Xếp kỳ mới:** thẻ Kỳ 2/2027 (bước 2) → Xếp → Xếp lịch giúp tôi → Sang bước Kiểm tra → Sang bước Chốt → xác nhận.
2. **Vận hành kỳ đang chạy:** thẻ Kỳ 12/2026 (bước 5, 4 việc) → Vận hành → đổi ca chờ duyệt, ca trống, nghỉ chờ duyệt, ghi nhận CN bị gọi vào.
3. **Nhân viên xin nghỉ:** tab Lịch → chạm ngày → Xin nghỉ ngày này → thẻ biểu mẫu có hạn gửi và phép còn lại → Gửi.

### Điện thoại

- Thanh bước thu thành "Bước 2/6 · Xếp", kèm nút mở danh sách bước.
- Nút chính dính đáy.
- Nhân viên dùng thanh tab đáy 5 mục, vùng chạm 44px.

### Khác Streamlit và 3 bản còn lại

- Trang "Các kỳ lịch" của Streamlit là bảng một dòng mỗi kỳ. Ở C, kỳ là trục chính: mọi tính năng khác nằm bên trong bước của kỳ.
- So với A: C dẫn người dùng theo thứ tự, A thì xử lý việc theo mức gấp. So với B: C không có lịch to trên trang chủ. So với D: C tổ chức theo thời gian (kỳ), D tổ chức theo nơi (khoa, lịch).

## 6. Bản D: Không gian làm việc theo vai trò

**Skill:** `/ui-ux-pro-max`.

- Lệnh `--design-system "healthcare operations dashboard role-based workspace"` lần đầu trả về Neumorphism cùng mẫu trang quảng cáo: không hợp app nội bộ, và trái yêu cầu không đổ bóng đậm.
- Theo quy trình của skill, tôi thu hẹp truy vấn. `"healthcare clinic medical app" --domain product` cho "Medical Clinic: Accessible & Ethical + Minimalism & Swiss Style, Dashboard: Healthcare Analytics". `"data-dense dashboard enterprise" --domain style` cho "Data-Dense Dashboard".
- D dùng **Accessible & Ethical**: vòng focus 3px, liên kết bỏ qua, ngữ nghĩa HTML, chữ ≥ 16px trên điện thoại. Riêng bàn điều phối dùng **Data-Dense Dashboard**: bảng gọn, tiêu đề dính, khoảng cách 8–12px.

**Màu:** Facebook.

### Ý tưởng

Người xếp lịch làm việc theo "nơi": khoa → lịch (Điều dưỡng / Bác sĩ / Dược sĩ). Trang chủ là **bàn điều phối**: mọi khoa, mọi lịch người đó phụ trách, cùng tình hình vận hành:

- kỳ hiện tại, kỳ sau;
- việc chờ;
- hôm nay đủ D / N / CN chưa;
- lỗi quy tắc;
- bộ quy tắc mẫu hay giả lập.

Chọn một lịch là vào không gian làm việc của lịch đó. Đầu trang luôn giữ ngữ cảnh "Khoa Sản › Điều dưỡng › Xếp lịch", đổi khoa/lịch ngay tại chỗ. Các tab cùng ngữ cảnh: Tổng quan · Lịch · Yêu cầu · Nhân sự · Giờ thừa · Thiết lập. Từ bất kỳ mã NV nào cũng mở được **thẻ người**: ca trong kỳ, yêu cầu, sổ giờ thừa, thao tác nhân sự.

### Trang chủ theo vai trò

- **Người xếp lịch:** bàn điều phối, gom theo khoa. Người phụ trách một lịch được đưa thẳng vào không gian của lịch đó.
- **Nhân viên:** trang "Hôm nay":
  - thẻ ca hôm nay hoặc ca tới, còn mấy ngày;
  - người cùng tua;
  - nút nhanh: Xin nghỉ, Đổi ca, Nguyện vọng, Thêm vào lịch điện thoại;
  - cột phải: cần bạn trả lời, thông báo, yêu cầu đang chờ.

  Tab: Hôm nay · Lịch của tôi · Yêu cầu · Lịch cả khoa · Giờ & phép.
- **Quản trị:** "Tổng quan khoa và quyền truy cập". Ma trận khoa × chức danh: mỗi ô là một lịch, cho biết số người xếp lịch / xem, bộ quy tắc, kỳ hiện tại. Chọn ô mở panel quyền: ai có quyền, gán hoặc bỏ, đổi bộ quy tắc. Tab "Người dùng" xem theo từng tài khoản: vai trò ở mọi khoa, khóa / mở khóa, tắt / bật, đặt lại mật khẩu. Thêm tab "Sao lưu" và "Tài khoản của tôi".

### Ba luồng chính

1. **Điều phối nhiều khoa:** bàn điều phối → Khoa Sản · Điều dưỡng (4 việc) → tab Yêu cầu (nghỉ, đổi ca, ca trống chung một bảng) → xử lý tại dòng.
2. **Xem một người trong ngữ cảnh:** tab Nhân sự → chạm NV2 → thẻ người: ca trong kỳ, đơn nghỉ đang chờ, số dư giờ thừa → Duyệt ngay trong thẻ.
3. **Nhân viên đầu ca:** Hôm nay → thẻ ca N tối nay (người cùng tua) → Cần bạn: NV12 nhờ nhận ca → Đồng ý.

### Điện thoại

- Đầu trang giữ ngữ cảnh rút gọn (Khoa Sản › ĐD).
- Tab không gian thành thanh cuộn ngang. Nhân viên có thanh tab đáy 5 mục.
- Bảng điều phối thành thẻ theo lịch.

### Khác Streamlit và 3 bản còn lại

- Streamlit bắt chọn khoa rồi mới có menu trang. D biến bước "chọn khoa" thành trang chủ có ích (tình hình mọi khoa), và giữ ngữ cảnh ở đầu mọi màn.
- 3 trang "Điều chỉnh sau chốt", "Yêu cầu nghỉ", "Giờ thừa" được sắp lại quanh người và lịch.
- So với A: D tổ chức theo nơi, A theo việc. So với B: D có nhiều tab ngữ cảnh, B chỉ có một lịch. So với C: D không có trình tự bước.

## 7. Tương phản màu

Script `_build/contrast.py` đọc biến `:root` trong `style.css` của từng bản, tính tỉ lệ WCAG cho từng cặp chữ/nền được khai báo, rồi ghi bảng dưới đây.

<!-- contrast:start -->
(chưa chạy)
<!-- contrast:end -->

## 8. Cách tạo lại

```
.venv\Scripts\python -m pip install -r requirements.txt
$env:PYTHONUTF8=1; .venv\Scripts\python html_redesign\_build\export_data.py   # dữ liệu + bảng lịch (khoảng 1 phút)
.venv\Scripts\python html_redesign\_build\icons.py                             # icon Lucide 0.469.0 (cần mạng)
python html_redesign\_build\contrast.py                                        # ghi lại mục 7
```
