# Bê Brand Academy — Chuỗi Talkshow 5 buổi

Bản mã nguồn này được cấu hình để chỉ hiển thị landing page **Branding & Performance Foundation** tại `/#/talkshow`. Các trang còn lại tạm đóng trong thời gian chuẩn bị nội dung. README mô tả phiên bản mã nguồn; website public chỉ thay đổi sau khi bản cập nhật được triển khai thành công.

## Điều hướng và mã nguồn

- `src/App.jsx` chỉ mở trang Talkshow. `src/talkshowRouting.js` đưa URL trang cũ về `/#/talkshow` và xử lý liên kết đến từng section.
- `src/TalkshowPage.jsx` hiển thị nội dung và luồng chọn buổi/gói ngay trong landing page.
- `src/talkshowContent.js` chứa nội dung đã chuẩn bị, tách khỏi giao diện.
- `src/archive/MultipageApp.jsx` lưu ứng dụng nhiều trang trước đây. `src/reviewPages.js` và `src/content.js` được giữ để khôi phục sau, không được import vào ứng dụng Talkshow đang dùng.
- `netlify.toml` có chuyển hướng tạm thời `302` cho URL trang cũ và các bản preview cũ. Logo, texture và các asset phục vụ landing page vẫn truy cập được.

Việc đóng trang nằm ở cả điều hướng giao diện và xử lý URL, không chỉ ẩn mục trên menu. Đây là chế độ xuất bản một landing page, không phải cơ chế đăng nhập hay phân quyền.

## Nguồn nội dung

Nội dung ban đầu lấy từ tab **Talkshow 5 buổi** trong [Brief Content Landing Page](https://docs.google.com/spreadsheets/d/1ptbDC3wQjYePqZsAUWxHTE4umDADwebu0Ah6VdfRcZw/edit?gid=0#gid=0), bản chụp ngày **03/12/2026**. Website dùng dữ liệu tĩnh trong repository, không tự đồng bộ khi Sheet thay đổi. Các trường `sourceCells` ghi ô nguồn ban đầu để đối chiếu.

Yêu cầu trực tiếp của Pon Nguyễn ngày **04/12/2026** cập nhật câu chữ phần đối tượng, chủ đề buổi 04 và gói **Combo buổi 2-3-4**. Các thay đổi này được ghi riêng tại `source.userOverrides`, ưu tiên hơn bản chụp Sheet cũ; không phải nội dung được đọc lại từ Sheet.

Ưu tiên cột **E — Content detail**. C8 bổ sung câu trả lời FAQ về record/slide; D2 bổ sung hình thức online qua Zoom cho buổi 01–04 và offline cho buổi 05. Đã bỏ lời nhắc cũ “chiều mai” cùng các ghi chú giao việc nội bộ.

| Buổi | Ngày | Giờ Việt Nam |
| --- | --- | --- |
| 01 | 21/11/2026 | 14:00–17:00 |
| 02 | 12/12/2026 | 14:00–17:00 |
| 03 | 19/12/2026 | 14:00–17:00 |
| 04 | 26/12/2026 | 13:00–16:00 |
| 05 | Chưa công bố | Chưa công bố |

Ngày và giờ được lưu riêng, dùng múi giờ `Asia/Ho_Chi_Minh`. Không tự suy ra lịch còn thiếu.

Chủ đề buổi 04 đã được cung cấp: **Branding & Performance: Chơi game kinh doanh, chiến thuật hay may rủi**. Chuỗi chương trình vẫn gồm 5 buổi; combo bán hiện tại áp dụng cho các buổi 02, 03 và 04.

Giá lẻ theo E7 giữ **299.000 VNĐ/buổi**. Theo yêu cầu mới, **Combo buổi 2-3-4** có giá gốc **897.000 VNĐ**, giá combo **849.000 VNĐ / 3 buổi**. Khóa nội bộ `series` được giữ để tương thích luồng chọn gói; nhãn hiển thị và `sessionIds` xác định đúng combo 02–03–04. Nhóm 2 người giảm 5%, nhóm 3 người giảm 15%, nhóm từ 5 người giảm 20%. Sheet chưa quy định nhóm 4 người hoặc cơ sở tính giá giảm theo nhóm nên không tự bổ sung hay tính số tiền phải trả.

Quyền lợi buổi 05 dùng E6: **tặng khi mua đủ ba buổi hoặc mua theo gói**. C6 dùng từ “tham dự đủ 3 buổi”; hiện ưu tiên nội dung hoàn chỉnh ở E6 và cần thống nhất điều kiện này khi cập nhật chính sách.

## Đăng ký và dữ liệu còn thiếu

Phần đăng ký trên website giữ lựa chọn buổi/gói, thu thập các thông tin do BTC cung cấp và gửi đến `POST /api/talkshow-registration`. Netlify Function chuyển dữ liệu đã kiểm tra đến Apps Script; chỉ báo thành công sau khi nhận xác nhận dòng đã được ghi vào Google Sheets. Facebook vẫn là liên kết social ở footer.

QR chuyển khoản ACB được tạo ngay trong trình duyệt, gồm số tài khoản **90619958**, số tiền của buổi/combo và nội dung `TEN_SDT_combo234` hoặc `TEN_SDT_buoi02`. Tên tài khoản do BTC cung cấp: **Nguyen Thi Kim Oanh**. Không gửi tên/số điện thoại sang dịch vụ tạo ảnh QR. Có tải PNG và sao chép thông tin. Gói nhóm/tư vấn không tự tính giá.

Trạng thái nhận đăng ký không đồng nghĩa đã nhận tiền: BTC đối soát và gửi email sau 24h theo quy trình thủ công. Không có chức năng tự động chuyển tiền hay gửi email.

**Kết nối đã cấu hình:** Apps Script và các runtime variables trên Netlify đã được thiết lập. Đã xác minh đăng ký từ Deploy Preview thực sự vào Sheet và gửi lại cùng mã không tạo dòng trùng; dữ liệu thử đã được dọn. Xem [hướng dẫn kết nối và kiểm tra sau triển khai](integrations/google-apps-script/SETUP.md). Thiếu kết nối hoặc chưa nhận xác nhận lưu thì backend trả lỗi. Secret không nằm trong GitHub hoặc mã frontend.

Các phần chưa có dữ liệu được giữ đúng mức thông tin đã cung cấp:

- Key visual chuỗi Talkshow tỷ lệ **4:3** và ảnh recap buổi 01 tỷ lệ **16:9**: dùng khung ảnh nét đứt với mô tả ngắn, chờ file chính thức.
- Chủ đề, ngày, giờ, địa điểm offline và tên hai khách mời của buổi 05: chưa công bố.
- Nội dung giới thiệu Bê Brand/BrandBAE và quan hệ giữa hai bên: chưa được cung cấp; không tự viết thêm thông tin thương hiệu.

## Nhận diện và kiểm tra

Giữ logo có sẵn, bảng màu nhận diện và hai texture `paper-cream-v2.webp` / `paper-charcoal-v2.webp`. GTM trong `index.html` được giữ nguyên. Không đưa các công cụ duyệt nội dung hoặc ghi chú nội bộ ra giao diện công khai.

```sh
npm ci
npm run dev
node --test tests/talkshowRouting.test.mjs
npm run build
```

Netlify build bằng `npm run build` và xuất thư mục `dist`. Kiểm tra liên kết cũ, liên kết section, giao diện desktop/mobile, form đăng ký, QR và dữ liệu ghi vào Sheets bằng bản build hiện tại; các file preview lưu từ trước không đại diện cho phiên bản này.

## Khôi phục toàn website

Khi nội dung các trang đã được duyệt, nối lại ứng dụng nhiều trang từ `src/archive/MultipageApp.jsx` cùng các import liên quan, khôi phục điều hướng và bỏ các chuyển hướng tạm trong `netlify.toml`. Sau đó kiểm tra lại tất cả route và build trước khi triển khai. Không chỉ mở menu khi nội dung trang vẫn chưa sẵn sàng.

### Kiểm tra form

Chạy `node --test tests/*.test.mjs` rồi `npm run build`. Bộ kiểm tra bao gồm xác thực dữ liệu, giá và nội dung chuyển khoản, payload QR chuẩn, phản hồi lưu dữ liệu, chống ghi trùng, cấu trúc Sheet và các route Talkshow. Các kiểm tra mô phỏng không thay thế lần thử website → Google Sheets thật trước khi kích hoạt.
