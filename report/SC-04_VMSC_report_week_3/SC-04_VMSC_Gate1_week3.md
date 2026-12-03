# VCSS — Mốc prototype và Gate 1

**Hoàng Quốc Dũng · VinUni × Vinmec**
Mốc hồ sơ: **20/11/2026**. Mã kỹ thuật: `SC-04`. Bản trình bày portfolio cập nhật 03/12/2026.

## Bài toán

Hỗ trợ Trưởng khoa và Điều dưỡng trưởng lập, kiểm tra và điều chỉnh lịch theo quy định của khoa. Đầu vào và đầu ra tiếp tục dùng mẫu Excel; người phụ trách xem lại lịch trước khi phát hành.

## Đóng góp cá nhân

- Làm rõ nhu cầu sử dụng qua phỏng vấn bác sĩ và điều dưỡng.
- Mô hình hóa quy tắc nhân sự, người phụ trách ca, nghỉ sau trực đêm và giờ làm; xác định mục tiêu chia ca công bằng.
- Nghiên cứu và lựa chọn OR-Tools CP-SAT.
- Thiết kế UI/UX và phát triển frontend cho nhập, tạo, sửa, kiểm tra và xuất lịch.

## Phạm vi ở mốc Gate 1

Bản thử tập trung vào lịch điều dưỡng nội trú Khoa Sản trên dữ liệu giả lập, dùng Python, OR-Tools CP-SAT và Streamlit. Luồng chính gồm đọc Excel, đề xuất lịch, kiểm tra độc lập, sửa ô rồi xuất lại theo mẫu.

## Kết quả được ghi ở phiên bản sớm

| Kịch bản | Kết quả ghi trong hồ sơ Gate 1 |
| --- | --- |
| Bình thường | Lịch 30 ngày cho 16 điều dưỡng, đạt 8/8 nhóm quy tắc của phiên bản đó, khoảng 20 giây. |
| Thiếu người | Nêu ngày và nguyên nhân thiếu người. |
| Kiểm tra lịch xếp tay | Phát hiện 4 lỗi được cài vào dữ liệu thử. |
| Kiểm thử tự động | Hồ sơ ghi 25/25 bài kiểm thử của phiên bản sớm đạt. |

Đây là số liệu lịch sử trên dữ liệu giả lập, không phải kết quả chạy lại ở bản hiện tại. Số quy tắc và bài kiểm thử thay đổi theo phiên bản. Hồ sơ này chưa có kết quả đo toàn bộ quy trình với người dùng.

## Những điểm cần tiếp tục làm rõ

Định mức theo tháng, giờ cộng dồn, ngoại lệ nghỉ bù, quy tắc Chủ nhật/ngày lễ, định dạng SAP và cấu trúc lịch bác sĩ. Tình trạng hiện tại của từng quy tắc xem ở [đặc tả quy tắc](../../docs/02_clinical_constraints.md).

Các số đo thời gian thủ công giữa các báo cáo chưa thống nhất; cần kiểm tra lại nguồn và cách đo trước khi dùng trên CV. [Mốc 27/11/2026](../SC-04_VMSC_report_week_4/SC-04_VMSC_noi_dung_nop_mentor.md) ghi nhận phiên bản prototype tiếp theo.
