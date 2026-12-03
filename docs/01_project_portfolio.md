# VCSS — Hồ sơ dự án cá nhân

**Hoàng Quốc Dũng · VinUni × Vinmec · 11/2026–nay**
Cập nhật nội dung portfolio: **03/12/2026**. Mã kỹ thuật ban đầu: `SC-04`.

## Bài toán

Người phụ trách xếp lịch phải phân ca bằng Excel, bảo đảm đủ người và người phụ trách ca, kiểm tra nghỉ sau trực đêm, giờ làm và mức độ công bằng. Nghỉ đột xuất hoặc đổi ca có thể ảnh hưởng nhiều phân công khác, khiến việc rà soát thủ công tốn thời gian.

VCSS hỗ trợ luồng **nhập Excel → tạo lịch → xem lỗi/cảnh báo → sửa và kiểm tra lại → xuất Excel theo mẫu khoa**. Lịch đề xuất được người phụ trách xem xét trước khi chốt.

## Đóng góp của Hoàng Quốc Dũng

| Công việc | Nội dung |
| --- | --- |
| Khảo sát và yêu cầu | Phỏng vấn bác sĩ, điều dưỡng để xác định nhu cầu, quy trình xếp lịch và các yêu cầu sử dụng. |
| Mô hình hóa | Chuyển quy tắc về nhân sự mỗi ca, người phụ trách, nghỉ sau ca đêm và giờ làm thành ràng buộc; xác định mục tiêu phân bổ ca công bằng. |
| Lựa chọn phương pháp | Đọc tài liệu nghiên cứu và lựa chọn OR-Tools CP-SAT cho bài toán xếp lịch theo ràng buộc. |
| UI/UX và frontend | Thiết kế và phát triển giao diện nhập Excel, tạo/sửa lịch, xem kết quả kiểm tra và cảnh báo vi phạm, xuất lịch theo mẫu khoa. |

Dự án được phát triển trong chương trình VinUni × Vinmec. Hồ sơ này tập trung vào phần đóng góp cá nhân để giới thiệu cùng CV.

## Các quyết định thiết kế

- **Ràng buộc và mục tiêu tách riêng:** đủ người và quy tắc nghỉ được kiểm tra theo cấu hình; độ đều của ca và giờ làm được đưa vào mục tiêu có trọng số.
- **OR-Tools CP-SAT:** biểu diễn quyết định phân ca rời rạc với nhiều quy tắc tương tác và tìm phương án theo mục tiêu đã cấu hình.
- **Kiểm tra độc lập:** validator không dùng lại mã của solver, giúp rà cả lịch máy xếp và lịch sửa tay.
- **Giữ quy trình Excel:** dùng bảng ca quen thuộc và đầu ra theo mẫu để hỗ trợ người xếp lịch rà soát.
- **Trạng thái rõ ràng:** phân biệt lịch nháp/đã chốt, lỗi/cảnh báo, quy tắc đã xác nhận/giả định và trường hợp không tìm được lịch.

## Minh chứng trong repo

| Thành phần | Nơi xem |
| --- | --- |
| Quy tắc và mức độ xác nhận | [Điều kiện xếp lịch](02_clinical_constraints.md), `rulesets/` |
| Ràng buộc và mục tiêu CP-SAT | `roster_core/constraints.py`, `roster_core/objective.py`, `roster_core/optimizer.py` |
| Kiểm tra độc lập | `roster_core/validator.py` |
| Luồng nhập/xuất Excel | `io_excel/`, `cli/xep_lich.py`, `app/service.py` |
| Giao diện chạy với nghiệp vụ Python | `app/streamlit_app.py`, `app/pages_xep.py`, `app/grid/` |
| Frontend React độc lập | [README frontend](../frontend/README.md), `frontend/src/` |
| Khám phá UI/UX | [Đối chiếu tính năng HTML](../html_prototype/TINH_NANG.md), [Design brief](../html_redesign/DESIGN_BRIEF.md) |
| Mốc phát triển và kết quả ghi nhận | [Danh mục báo cáo](../report/README.md) |

Các đường dẫn trên giúp xem cách yêu cầu được thể hiện trong sản phẩm. Phạm vi đóng góp cá nhân được mô tả ở bảng phía trên.

## Trạng thái và kết quả

App Python/Streamlit đã có luồng nhập, xếp, sửa, kiểm tra và xuất Excel trên dữ liệu giả lập. Frontend React dùng React, TypeScript và Vite, có dữ liệu trong bộ nhớ, thao tác sửa ca và xuất CSV; chưa nối backend Python, chạy solver hoặc xuất Excel nghiệp vụ.

Báo cáo ngày 27/11/2026 ghi nhận kịch bản bình thường chạy trong **20,4 giây**, đạt **11/11 nhóm quy tắc bắt buộc đang bật**, còn **1 cảnh báo**. Đây là kết quả chạy giả lập đã ghi trong báo cáo. Số quy tắc và kết quả có thể thay đổi theo phiên bản/cấu hình.

Các báo cáo cũ có số liệu nền chưa thống nhất về thời gian xếp lịch thủ công. Chưa dùng các số đó để tính phần trăm cải thiện. Mục tiêu tạo và kiểm tra lịch nháp trong **5 phút** vẫn cần đánh giá với người dùng.

## Nội dung tiếng Anh dùng cho CV

**VCSS — Vinmec Clinical Shift Scheduler**
*VinUni × Vinmec | Nov 2026–Present*

- Identified user needs and scheduling requirements through interviews with doctors and nurses.
- Converted rules on staffing, shift leaders, rest after night shifts, and working hours into scheduling constraints; defined goals for fair shift distribution.
- Reviewed research papers and selected **OR-Tools CP-SAT** to support scheduling based on these constraints.
- Designed the UI/UX and developed the frontend for Excel import, schedule generation and editing, validation results and violation alerts, and export using department templates.

## Hướng tiếp theo

Xác nhận các quy tắc còn giả định; nối frontend React với dịch vụ Python; đo toàn bộ quy trình với cùng đầu vào khi so sánh Excel và VCSS; làm rõ định dạng SAP và yêu cầu cho các khoa/chức danh khác.
