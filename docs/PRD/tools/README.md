# Dựng lại tài liệu Word của SC-04

> **VCSS — Vinmec Clinical Shift Scheduler · Hồ sơ portfolio: Hoàng Quốc Dũng.** Mã `SC-04` trong đường dẫn và nội dung kỹ thuật là mã dự án ban đầu.

Hai tệp Markdown trong thư mục `docs/PRD` là nguồn văn bản. Danh mục JSON trong `plantuml` cung cấp vị trí, chú thích và đường dẫn ảnh. `word-review/source-baseline.json` ghi mã commit nền và SHA-256 của các tệp đã dùng để đối chiếu mã nguồn.

## Môi trường

Cần Python với `python-docx`, `markdown-it-py`, `Pillow`, `pywin32`, `PyMuPDF` và Microsoft Word trên Windows. Có thể cài các thư viện tài liệu trong môi trường Python riêng. Dựng lại sơ đồ từ thư mục `plantuml` bằng PlantUML có hỗ trợ UTF-8. Mỗi tệp `.puml` đã có PNG và SVG tương ứng trong bộ hồ sơ.

## Trình tự thực hiện

1. Đối chiếu SRS và SDD với cùng phiên bản mã nguồn. Khi sửa yêu cầu hoặc thiết kế, cập nhật tiêu chí chấp nhận, bảng liên kết yêu cầu và sơ đồ tương ứng.
2. Dựng Word từ Markdown, kèm SVG và PNG dự phòng. Kiểm tra số hình và vị trí chèn theo manifest.
3. Mở bản dựng bằng Word để cập nhật mục lục, danh mục hình, số trang và xuất PDF rà soát.
4. Kiểm tra cấu trúc Word và PDF. Xem trang bìa, mục lục, trang bảng và toàn bộ trang sơ đồ. Chạy bước phát hành sau khi đã đọc và kiểm tra bố cục.

```powershell
python docs/PRD/tools/build_specification.py
python docs/PRD/tools/finalize_word.py
python docs/PRD/tools/validate_specification.py --previews "$env:TEMP/sc04-spec-previews"
python docs/PRD/tools/validate_specification.py --release
```

Kết quả kiểm tra tự động được lưu ở `word-review/final-validation.json`. Bản PDF rà soát và thống kê phân trang của Word nằm cùng thư mục. Tệp DOCX cuối nằm ở thư mục `docs/PRD`.

## Cấu hình bản portfolio 1.2

Bản Word/PDF hiện tại cập nhật ngày **03/12/2026**, dùng tên **VCSS — Vinmec Clinical Shift Scheduler** và hồ sơ **Hoàng Quốc Dũng · VinUni × Vinmec**. Mã nguồn các script được giữ nguyên theo bản kỹ thuật ban đầu, nên giá trị mặc định trong script vẫn là SC-04/phiên bản 1.1.

Khi dựng lại bản portfolio, sau `build_specification.py` và trước `finalize_word.py`, cập nhật bản draft trong Word:

- Bìa: Hoàng Quốc Dũng, tên VCSS đầy đủ, phiên bản 1.2 và ngày 03/12/2026.
- Thuộc tính tài liệu: tác giả và người sửa cuối là Hoàng Quốc Dũng; tiêu đề là VCSS — Tài liệu đặc tả và thiết kế.
- Bảng thông tin: thêm bối cảnh VinUni × Vinmec, mốc 11/2026–nay; giữ mã SC-04 để đối chiếu kỹ thuật.
- Lịch sử: giữ hai mốc kỹ thuật 1.0/1.1 ngày 27/11/2026 và thêm mốc cập nhật hồ sơ 1.2 ngày 03/12/2026.

Sau đó cập nhật trường Word, xuất PDF và chạy validator theo các lệnh phía trên. Bước `--release` sao chép bản draft đã kiểm tra thành DOCX cuối. Khi đổi nội dung tài liệu, cập nhật lại ngày/phiên bản tương ứng.
