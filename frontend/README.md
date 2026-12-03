# VCSS · React / TypeScript frontend

> **VCSS — Vinmec Clinical Shift Scheduler · Hồ sơ portfolio: Hoàng Quốc Dũng.** Mã `SC-04` trong đường dẫn và nội dung kỹ thuật là mã dự án ban đầu.

Giao diện điều phối lịch trực điều dưỡng bằng React, TypeScript và Vite. Mã nguồn độc lập trong `frontend/`, dùng dữ liệu giả lập mới, chưa kết nối ứng dụng Python.

## Chạy trên máy

Cần Node.js 20.19+ hoặc 22.12+.

```powershell
cd frontend
npm install
npm run dev
```

Mở URL Vite hiển thị trong terminal, mặc định `http://127.0.0.1:5173`.

```powershell
npm run build
npm run preview
```

## Cấu trúc

```text
src/
  components/
    ui.tsx           Button, Badge, ShiftBadge, EmptyState
    Modal.tsx        Dialog native, Esc, focus và trả focus
    StatCard.tsx     Thẻ thống kê
    RosterTable.tsx  Bảng phân ca với cột nhân sự cố định
  layouts/
    AppLayout.tsx    Header, điều hướng, ngữ cảnh khoa, footer
  pages/
    SchedulePage.tsx Lịch trực, bộ lọc, thống kê, chú giải
    StaffPage.tsx    Danh sách nhân sự và giờ trong kỳ
    RequestsPage.tsx Duyệt / từ chối yêu cầu nghỉ
  data/demo.ts       Dữ liệu giả lập và mã ca
  types.ts           Kiểu dữ liệu dùng chung
  App.tsx            State kỳ lịch, điều hướng hash, xử lý thao tác
  styles.css         Design tokens, component styles, responsive
```

## Luồng có thể dùng

- Tìm nhân sự theo mã; lọc tua; cuộn bảng cả tháng; sửa ca bằng dialog.
- Chuyển tháng, giữ thay đổi riêng từng tháng trong bộ nhớ phiên.
- Duyệt yêu cầu nghỉ cập nhật ô lịch tương ứng; từ chối giữ nguyên ca.
- Chốt bản demo khóa sửa ca và xử lý yêu cầu; có thể mở lại.
- Xuất CSV UTF-8 có BOM, gồm toàn bộ nhân sự của kỳ đang xem, không chỉ các dòng được lọc. Đây là CSV demo, không phải mẫu Excel nghiệp vụ.
- Điều hướng trực tiếp qua `#schedule`, `#staff`, `#requests`, hỗ trợ Back/Forward.
- Responsive trên điện thoại, bàn phím, skip link, dialog native và thông báo aria-live.

## Phạm vi và nối backend

Kỳ mặc định là tháng 12/2026 theo tháng dương lịch, chưa áp dụng kỳ 26–25 của ứng dụng Python. Dữ liệu chỉ tồn tại trong bộ nhớ; tải lại trang sẽ khôi phục demo. Ca và số giờ là minh họa, chưa phải cấu hình khoa được phê duyệt. Không có đăng nhập hay phân quyền thật. Duyệt nghỉ chỉ cập nhật một ô, chưa xử lý người thay thế, số dư phép hoặc lịch sử điều chỉnh.

Backend hiện tại là Streamlit, chưa có HTTP API cho frontend này. Khi bổ sung API, thay `createRoster` và state trong `App.tsx` bằng service lấy/lưu kỳ lịch, nhân sự và yêu cầu; máy chủ phải kiểm tra quyền, phiên bản dữ liệu, quy tắc và giao dịch. Kết nối `roster_core/validator.py` để kiểm tra độc lập và `roster_core/optimizer.py` để xếp lịch; chỉ cho chốt thật khi máy chủ xác nhận. Xuất Excel thật cần gọi tầng `io_excel/` qua API.

Màu mã ca kế thừa mẫu trong repo. Font Be Vietnam Pro tải từ Google Fonts; khi offline giao diện dùng font hệ thống. Không gửi dữ liệu demo đến dịch vụ bên ngoài.
