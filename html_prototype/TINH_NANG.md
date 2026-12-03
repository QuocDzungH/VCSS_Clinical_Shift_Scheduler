# Đối chiếu tính năng: app Streamlit và bản xem thử HTML

> **VCSS — Vinmec Clinical Shift Scheduler · Hồ sơ portfolio: Hoàng Quốc Dũng.** Mã `SC-04` trong đường dẫn và nội dung kỹ thuật là mã dự án ban đầu.

Bản xem thử có đủ các màn và các phần của app Streamlit (`app/streamlit_app.py`, `app/pages_*.py`, `app/views.py`).
Dữ liệu sinh từ code của app bằng `_build/export_data.py`. Mọi tài khoản, mã nhân viên, kỳ lịch, lỗi quy tắc
đều do app tạo, không có tên người.

Ký hiệu:

- **Có**: hiện đúng nội dung như app.
- **Chạy thật**: chạy được trong trình duyệt, không lưu.
- **Mô phỏng**: bấm được, hiện thông báo app thật sẽ làm gì.
- **Thiếu**: chưa có trong bản xem thử.

## Chung

| Tính năng của app | Bản xem thử |
| --- | --- |
| Đăng nhập bằng tên và mật khẩu, báo sai mật khẩu | Chạy thật. Mật khẩu demo là `demo`. Chưa mô phỏng khóa tài khoản sau 5 lần sai (luôn báo còn 4 lần). |
| Vào nhanh: Xếp lịch, 5 nhân viên (NV3, NV6, NV9, NV12, BS3), quản trị, danh sách tài khoản demo khác | Có |
| Tài khoản chỉ có một lịch thì vào thẳng lịch đó | Chạy thật |
| Chọn khoa (bước 1/2): tìm khoa, nhãn vai trò, số việc đang chờ | Có |
| Chọn lịch (bước 2/2): Điều dưỡng, Bác sĩ, Dược sĩ, lịch chưa có quyền hiện mờ | Có |
| Thanh bên: tên hiển thị, khoa, lịch, vai trò, mã NV, bộ quy tắc, Đổi lịch, Đổi khoa, Đăng xuất, giờ hết phiên | Có (bản 2, 3 đặt ở thanh trên) |
| Cảnh báo khoa dùng bộ quy tắc mẫu hoặc giả lập | Có |
| Menu có số việc chờ (Điều chỉnh sau chốt, Yêu cầu nghỉ, Yêu cầu của tôi) | Có |
| Tải lại trang không bị đăng xuất | Chạy thật, giữ trong tab trình duyệt thay cho cookie |

## Người xếp lịch

| Màn | Tính năng của app | Bản xem thử |
| --- | --- | --- |
| Các kỳ lịch | Bảng kỳ: trạng thái, kỳ trước, kỳ sau, người chốt, lúc chốt, nút Mở để xếp/sửa | Có, nút mở đúng kỳ |
| | Tạo kỳ mới: 3 cách (kỳ kế tiếp, từ file Excel, nhân sự giả lập với ngày bắt đầu và kết thúc) | Mô phỏng. Đổi cách tạo thì hiện đúng ô nhập. |
| Xếp / sửa lịch | Chọn kỳ, trạng thái Nháp hoặc Đã chốt | Có |
| | Xếp lịch giúp tôi, thông báo kết quả, kiểm tra độc lập sau khi xếp | Hiện kết quả một lần chạy bộ giải thật lúc tạo dữ liệu (20 giây). Không chạy lại. |
| | Lưu nháp (số ô), Bỏ ô chưa lưu, Lý do sửa, Thiết lập máy xếp | Số ô cập nhật khi sửa bảng. Lưu nháp là mô phỏng. |
| | Chốt lịch: nhắc lưu trước, hộp thoại xác nhận khi còn lỗi | Có, hộp thoại đúng như app |
| | 4 chỉ số: quy tắc đạt, cảnh báo, tổng giờ nội trú, thời gian máy xếp | Có |
| | Nguyện vọng ca của nhân viên, đáp ứng bao nhiêu | Có |
| | Bảng sửa lịch như Excel | Chạy thật bằng `app/grid/roster_grid.js` y nguyên. Sửa ô được nhưng không lưu. |
| | Tab Kiểm tra quy tắc (V1–V12, W1–W6), lỗi cần sửa, cảnh báo | Có. Không tính lại khi sửa ô trên bảng (app thật tính lại). |
| | Tab Thống kê: bảng từng người, biểu đồ tổng giờ, 3 chỉ số chênh lệch | Có, biểu đồ vẽ lại bằng SVG |
| | Tab Nhật ký sửa | Có |
| | Kỳ đã chốt: bảng chỉ xem, Tải file Excel, Mở lại chốt (lý do bắt buộc) | Có. Tải file là mô phỏng. |
| Điều chỉnh sau chốt | Chọn kỳ đã chốt, các ngày đã qua không sửa được | Có |
| | Đổi ca chờ duyệt: chọn yêu cầu, phiếu đổi trực, cọc, ghi chú, xem trước, kiểm tra lỗi mới, Duyệt hoặc Từ chối | Có. Duyệt là mô phỏng. |
| | Nghỉ đã duyệt chưa điền: người thay do máy gợi ý, xem trước | Có |
| | Nghỉ đột xuất / đổi trực / sửa một ô | Có 3 tình huống. Tình huống nghỉ đột xuất có danh sách người thay thật cho một ví dụ. **Thiếu:** bảng giờ trước và sau khi đổi trực của A và B (chỉ có mô tả). |
| | Nghỉ nhiều ngày (máy đề xuất người thay) | Mô phỏng nút Máy đề xuất |
| | Ngày sự kiện | Có |
| | CN bị gọi vào trực: danh sách đã ghi nhận, Bỏ ghi nhận, ghi nhận mới | Có |
| | Xem lịch kỳ (chỉ xem) | Có |
| Yêu cầu nghỉ chờ duyệt | Thẻ từng yêu cầu: ca bị ảnh hưởng, cảnh báo thiếu người hoặc thiếu giờ, gửi muộn, ghi chú, Duyệt, Từ chối | Có. Duyệt là mô phỏng. |
| | Đã xử lý | Có |
| Giờ thừa, nghỉ bù | Cách tính, bật tắt "Tính cả kỳ Nháp", bảng số dư theo kỳ, quá hạn nghỉ bù | Có, bật tắt chạy thật |
| | Biểu đồ số dư (chọn tối đa 5 người), chi tiết từng kỳ của một người | Chạy thật |
| | Số dư đầu, điều chỉnh tay, danh sách điều chỉnh | Có. Lưu là mô phỏng. |
| Nhân sự | Bảng nhân sự của kỳ Nháp (khối, loại, tua, cọc, tài khoản, năm vào làm) | Có |
| | Sửa một người: lên, xuống, chức danh, năm vào làm, bỏ khỏi danh sách có cảnh báo | Có. Lưu là mô phỏng. |
| | Thêm người: loại, mã gợi ý, chức danh, vị trí | Có |
| Nhập / xuất Excel | Tải Excel, tải CSV, tạo kỳ từ file, tải file mẫu | Mô phỏng, không tải được file |
| Điều kiện xếp lịch | Tham số theo nhóm (bật tắt, số), giá trị gốc, đánh dấu đã chỉnh, Lưu | Có. Lưu là mô phỏng. |
| | Đang khác bộ gốc, đầu mối KHTH phục | Có khi khoa đã chỉnh |
| | Ngày lễ, ngày sự kiện: thêm, bỏ | Có. Lưu là mô phỏng. |

## Nhân viên

| Màn | Tính năng của app | Bản xem thử |
| --- | --- | --- |
| Lịch của tôi | Thông báo mới, Đã xem | Có |
| | Chọn kỳ, 4 chỉ số (hôm nay, ca tới, ngày nghỉ còn lại, giờ kỳ này) | Có |
| | Lịch tháng, chọn một ngày, Xin nghỉ ngày này, Đổi ca | Có. Nút chuyển sang Yêu cầu của tôi nhưng **chưa điền sẵn** ngày đã chọn như app. |
| | Các ca sắp tới (14 ngày) với người cùng tua, ô đã điều chỉnh | Có |
| | Thêm vào lịch điện thoại (.ics), giờ thừa đầu và cuối kỳ, CN bị gọi vào | Có. Tải .ics là mô phỏng. |
| Yêu cầu của tôi | Xin nghỉ: hạn gửi, phép năm còn lại, form, danh sách đã gửi, Rút | Có |
| | Đổi ca: ca của tôi, đồng nghiệp (sắp theo người rảnh, cùng cọc), ngày nhận lại, đã gửi | Có. Ngày nhận lại tính cho đồng nghiệp đầu danh sách; đổi đồng nghiệp không tính lại. |
| | Đồng nghiệp hỏi tôi: bảng thay đổi, giờ sau khi nhận, Đồng ý, Từ chối | Có |
| | Nguyện vọng ca: kỳ, số đã gửi, form, danh sách | Có |
| Lịch cả khoa | Chọn kỳ đã chốt, dòng của tôi tô vàng | Có |
| Giờ, phép của tôi | 4 chỉ số, biểu đồ số dư, bảng theo kỳ | Có |

## Quản trị

| Màn | Tính năng của app | Bản xem thử |
| --- | --- | --- |
| Các khoa | Tìm khoa, 4 chỉ số, bảng 15 lịch, cảnh báo lịch chưa có người xếp | Có, tìm khoa chạy thật |
| | Thêm khoa, đổi bộ quy tắc, danh sách bộ quy tắc | Có. Lưu là mô phỏng. |
| Tài khoản | Tạo tài khoản, danh sách, trạng thái, Mở khóa, Đặt lại mật khẩu, Tắt/Bật | Có. **Thiếu:** hộp "mật khẩu chỉ hiện một lần" (chỉ có thông báo). |
| Gán vai trò | Tài khoản, khoa, vai trò, mã NV, danh sách, Bỏ khỏi khoa (hộp xác nhận) | Có. Ô mã NV liệt kê mã của Khoa Sản cho mọi khoa; app lọc theo khoa và bỏ mã đã gán. |
| Sao lưu dữ liệu | Tải, khôi phục, đặt lại dữ liệu demo (gõ DAT LAI), bản tự sao lưu | Mô phỏng. Ô DAT LAI chạy thật. |
| Tài khoản của tôi | Đổi mật khẩu, đăng xuất các nơi khác | Có, mô phỏng |

## Tạo lại dữ liệu

```
pip install -r requirements.txt
python html_prototype/_build/export_data.py
```

Script tạo CSDL tạm, chạy `seed_demo()` như lần đầu mở app, đọc từng màn bằng các hàm của app, rồi ghi:

- `shared/sc04-data.js`
- `shared/roster_grid.js`, `shared/roster_grid.css`: chép từ `app/grid`
- `shared/app-ui.css`: chép từ CSS trong `app/ui.py`

Ngày "hôm nay" là ngày chạy script.
