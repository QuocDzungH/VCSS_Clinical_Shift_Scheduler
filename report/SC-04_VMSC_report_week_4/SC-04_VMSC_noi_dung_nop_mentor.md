# VCSS — Cập nhật prototype ngày 27/11/2026

**Hồ sơ portfolio: Hoàng Quốc Dũng · VinUni × Vinmec · 11/2026–nay.**
Tên đầy đủ: **Vinmec Clinical Shift Scheduler**. Mã kỹ thuật: `SC-04`.

## Phạm vi đóng góp cá nhân

Khảo sát nhu cầu qua phỏng vấn bác sĩ và điều dưỡng; mô hình hóa ràng buộc nhân sự, người phụ trách ca, nghỉ sau ca đêm và giờ làm; xác định mục tiêu phân bổ công bằng; đọc tài liệu nghiên cứu và lựa chọn OR-Tools CP-SAT; thiết kế UI/UX và phát triển frontend cho luồng nhập, tạo, sửa, kiểm tra và xuất lịch.

## Bài toán và giải pháp

Người phụ trách đang xếp lịch bằng Excel, tự rà số người mỗi ca, điều kiện phân công, giờ làm và nghỉ bù. Khi đổi ca hoặc nghỉ đột xuất, cần kiểm tra lại các phân công liên quan.

VCSS nhận Excel theo mẫu khoa, danh sách nhân sự, nhu cầu ca, ngày nghỉ và phân công cố định. OR-Tools CP-SAT tìm phương án theo ràng buộc bắt buộc và mục tiêu có trọng số. Bộ kiểm tra độc lập rà lịch; người dùng xem cảnh báo, sửa ô và kiểm tra lại trước khi chốt. Đầu ra gồm Excel theo mẫu và các bảng kiểm tra, thống kê, sổ giờ.

## Giải thích phương pháp

Hệ thống dùng tối ưu hóa theo ràng buộc, không dùng LLM để tạo lịch. Chất lượng đầu ra phụ thuộc các quy tắc và tham số đầu vào. Người có trách nhiệm tại khoa xem xét và duyệt lịch.

Việc lựa chọn CP-SAT không được trình bày như kết quả chứng minh vượt trội hơn mọi ứng dụng khác. Chưa có benchmark đối chiếu đủ điều kiện để đưa ra kết luận đó.

## Kết quả đã ghi nhận

| Kịch bản giả lập | Ghi nhận ngày 27/11/2026 |
| --- | --- |
| Đầu vào bình thường | Xếp được lịch trong **20,4 giây**, đạt **11/11 nhóm quy tắc bắt buộc đang bật**, còn **1 cảnh báo**. |
| Thiếu người | Chỉ ra ngày thiếu nhân sự đủ điều kiện phụ trách ca. |
| Lịch xếp tay | Đạt **6/11 nhóm quy tắc bắt buộc**, có danh sách vi phạm để rà soát. |

Các kết quả trên được giữ từ báo cáo tại thời điểm đó. Đây là kết quả prototype trên dữ liệu giả lập; chưa phải số đo cải thiện toàn bộ quy trình tại bệnh viện.

## Tình trạng sản phẩm

App Python/Streamlit đã có luồng đầy đủ cho điều dưỡng nội trú Khoa Sản. Các bộ quy tắc cho khoa/chức danh khác còn có bản giả lập hoặc mẫu. Khoa Sản và Khoa Nhi là phạm vi ưu tiên khảo sát và đánh giá tiếp, chưa được trình bày là đã triển khai vận hành.

Frontend React hiện là demo độc lập với dữ liệu trong bộ nhớ, sửa ca và xuất CSV; chưa nối bộ giải, validator hoặc xuất Excel qua backend. Các bản HTML phục vụ đối chiếu UI/UX và có chức năng mô phỏng.

## Mục tiêu và kế hoạch đánh giá

Mục tiêu dự kiến: tạo và kiểm tra lịch nháp trong **5 phút/lịch tháng** sau khi đầu vào sẵn sàng. Dự kiến thử với **3–5 người phụ trách xếp lịch**, dùng cùng đầu vào và bộ quy tắc cho Excel và VCSS.

Đo riêng thời gian đến lịch nháp, tổng thời gian đến lịch sẵn sàng duyệt, số vi phạm còn lại và phản hồi sử dụng. Đây là kế hoạch đánh giá, chưa phải kết quả đã đạt.

## Điểm chưa thống nhất

Báo cáo sớm ghi 120 phút/lịch và 15 phút/lần điều chỉnh; bản cập nhật sau ghi 6–7 giờ và 5–10 phút. Ghi nhận phỏng vấn còn có các ước lượng khác theo khoa/chức danh. Chưa có căn cứ thống nhất để chọn một số liệu nền hoặc tính phần trăm tiết kiệm thời gian.

Cần xác nhận quy tắc lịch điều dưỡng Khoa Nhi, lịch bác sĩ, ngoại lệ giờ làm/nghỉ bù và định dạng SAP. Tình trạng quy tắc hiện hành xem ở [đặc tả quy tắc](../../docs/02_clinical_constraints.md).

## Liên kết trong repo

- [Hồ sơ dự án và nội dung CV](../../docs/01_project_portfolio.md)
- [Hướng dẫn demo](../../docs/06_huong_dan_chay_demo.md)
- [Danh mục báo cáo](../README.md)
