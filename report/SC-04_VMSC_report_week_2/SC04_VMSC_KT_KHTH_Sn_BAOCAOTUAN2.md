# VCSS — Chốt vấn đề và yêu cầu ban đầu

**Hồ sơ portfolio: Hoàng Quốc Dũng · VinUni × Vinmec.**
Mốc ghi chép: **tuần 2, tháng 11/2026**. Tài liệu tổng hợp bối cảnh lựa chọn bài toán; phần đóng góp cá nhân xem ở [hồ sơ dự án](../../docs/01_project_portfolio.md).

## Vấn đề được lựa chọn

Người phụ trách lập lịch trực bằng Excel phải tự cộng giờ, bố trí đủ người mỗi ca, kiểm tra điều kiện phân công và sửa lại khi đổi ca hoặc có ngày nghỉ. Mục tiêu là hỗ trợ lập và rà soát lịch theo quy tắc của khoa, giữ đầu vào và đầu ra Excel quen thuộc.

Khảo sát ban đầu còn xem xét các quy trình hành chính và nhu cầu thông tin khác. VCSS tập trung vào xếp lịch trực để có phạm vi prototype cụ thể.

## Bằng chứng ghi trong báo cáo gốc

| Nội dung | Ghi nhận | Giới hạn |
| --- | --- | --- |
| Lập lịch tại Khoa Sản | Báo cáo ghi ngày 11/11/2026, 3 lượt; 120 phút/lịch, khoảng 90–180 phút. | Khung giờ ghi trong báo cáo chưa giải thích rõ cách theo dõi đủ các lượt. Cần đối chiếu lại trước khi dùng làm số liệu nền. |
| Điều chỉnh lịch | 15 phút/lượt, khoảng 10–20 phút; 2–3 lượt/tuần. | Cần thống nhất thao tác bắt đầu/kết thúc và nguồn số đo. |
| Cách làm | Lập lịch tháng và rà soát bằng Excel. | Chưa có so sánh toàn bộ quy trình với VCSS. |

Số liệu ở báo cáo tuần 4 khác với ghi chép này. Chưa chọn một số làm kết quả chính thức hoặc tính mức tiết kiệm thời gian.

## Yêu cầu cần làm rõ

- Danh sách nhân sự, chức danh và người đủ điều kiện phụ trách ca.
- Số người cần cho từng ca, ngày thường, Chủ nhật và ngày lễ.
- Nghỉ sau ca đêm, ngày không thể nhận ca và phân công cố định.
- Cách tính giờ theo kỳ, giờ thừa/thiếu và nghỉ bù.
- Các tiêu chí phân bổ ca công bằng và ngoại lệ khi đổi lịch.
- Cấu trúc file Excel đang dùng và yêu cầu đầu ra cho hệ thống liên quan.

## Hướng prototype

Tạo dữ liệu giả lập, chuyển các quy tắc thành ràng buộc xếp lịch và so sánh phương án giải. Thiết kế luồng nhập Excel, tạo lịch, kiểm tra, chỉnh sửa và xuất kết quả. Quyết định chọn OR-Tools CP-SAT và trạng thái hiện tại được trình bày trong [README](../../README.md).

## Trường dữ liệu giả lập

| Nhóm trường | Ý nghĩa |
| --- | --- |
| Mã nhân sự, chức danh, tua/vị trí | Nhận diện nhân sự giả lập và điều kiện phân công. |
| Ngày, mã ca, số giờ, nhu cầu ca | Mô tả kỳ lịch và số người cần bố trí. |
| Ngày nghỉ, ca cố định, điều kiện nhận ca | Xác định lựa chọn được phép và ô phải giữ nguyên. |
| Quy tắc giờ, nghỉ và độ đều | Làm đầu vào cho ràng buộc, mục tiêu và bộ kiểm tra. |

Không lưu dữ liệu người bệnh hoặc danh sách nhân sự thật trong bản demo.
