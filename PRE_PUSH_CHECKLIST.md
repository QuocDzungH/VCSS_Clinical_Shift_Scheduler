# Kiểm tra trước khi push VCSS

Tài liệu cho bản portfolio của **Hoàng Quốc Dũng**. Checklist phục vụ rà soát thủ công; không tự chạy kiểm tra hoặc chặn push.

## Nội dung giới thiệu

- [ ] README dùng tên **VCSS — Vinmec Clinical Shift Scheduler**, bối cảnh **VinUni × Vinmec**, thời gian **11/2026–nay**.
- [ ] Phần đóng góp cá nhân khớp công việc đã thực hiện: khảo sát nhu cầu, mô hình hóa ràng buộc, chọn CP-SAT, thiết kế UI/UX và phát triển frontend.
- [ ] Phân biệt app Python chạy đầy đủ với frontend React dùng dữ liệu demo, chưa nối backend.
- [ ] Kết quả chạy giả lập có mốc thời gian; mục tiêu tiết kiệm thời gian không được viết thành thành tích đã đo.

## File sẽ đưa lên

- [ ] Đã xem `git status --short`, `git diff` và `git diff --cached`, gồm cả file mới.
- [ ] Chỉ chọn file thuộc dự án; kiểm tra riêng các thư mục chưa được Git theo dõi.
- [ ] Không đưa dependency, cache, build output, log hoặc gói công cụ cục bộ vào commit ngoài ý muốn: `.venv/`, `node_modules/`, `frontend/dist/`, `.playwright-mcp/`, `web-app-create/`, `web-app-create.zip`.
- [ ] Không có `.env`, token, khóa, dữ liệu người bệnh, lịch nhân sự thật hoặc file SQLite cục bộ.
- [ ] Dữ liệu mẫu là dữ liệu giả lập; các tài liệu và hình đính kèm phù hợp để chia sẻ trong portfolio.
- [ ] Nếu sửa SRS/SDD, đã đồng bộ Word/PDF hoặc ghi rõ trạng thái của bản xuất.

## Đích push

- [ ] Chạy `git remote -v` và chọn đúng repository nhận bản portfolio. Repo hiện có thể có nhiều remote; kiểm tra URL thực tế trước khi push.
- [ ] Đã kiểm tra các commit sẽ đẩy lên và nội dung công khai trên GitHub.
- [ ] Đã chạy kiểm tra phù hợp với thay đổi. Với thay đổi chỉ ở tài liệu, kiểm tra liên kết, nội dung và xác nhận code không thay đổi.

Việc cập nhật tài liệu không tự tạo commit, đổi remote, thay lịch sử Git hoặc push lên GitHub.
