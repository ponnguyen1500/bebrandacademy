# Bê Brand — kết nối form với Google Sheets

## Luồng xử lý

Form trên website → `POST /api/talkshow-registration` → Netlify Function → Apps Script → tab riêng tư `DangKy`.

Website chỉ hiển thị gửi thành công khi nhận xác nhận `persisted: true` cùng đúng mã đăng ký. Mã UUID được giữ khi thử gửi lại thông tin không thay đổi; Apps Script kiểm tra toàn bộ cột mã đăng ký trong khóa đồng thời để tránh trùng. Thay đổi thông tin cần một UUID mới.

## Cấu hình Apps Script

1. Dùng [Google Sheet nhận đăng ký đã chuẩn bị](https://docs.google.com/spreadsheets/d/1gRAXGlChYb9y1jSljGAIq5du77yNc3KUQeb0VjhZhOs/edit), giữ quyền truy cập hạn chế. Tab `DangKy` (`sheetId: 964831522`) cần có đúng 19 tiêu đề ở hàng 1 như `REGISTRATION_HEADERS` trong `Code.gs`.
2. Tạo Apps Script và chép toàn bộ `Code.gs`; dùng `appsscript.json` trong thư mục này. Mã xác thực chưa có trong source.
3. Trong **Project settings → Script properties**, thêm:

| Property | Giá trị |
| --- | --- |
| `TALKSHOW_SHEET_ID` | `1gRAXGlChYb9y1jSljGAIq5du77yNc3KUQeb0VjhZhOs` |
| `TALKSHOW_SHEET_NAME` | `DangKy` |
| `TALKSHOW_REGISTRATION_SECRET` | Chuỗi ngẫu nhiên bảo mật dài ít nhất 32 ký tự, dùng chữ/số, `_`, `-` |

4. Deploy **Web app**, **Execute as: Me**, **Who has access: Anyone** (không yêu cầu đăng nhập). Chủ tài khoản cấp quyền truy cập Sheets cho mã đã kiểm tra. Việc này không chia sẻ công khai Google Sheet.
5. Lưu URL kết thúc bằng `/exec`. Mỗi lần sửa Apps Script cần cập nhật deployment lên phiên bản mới.

## Cấu hình Netlify

Thêm runtime environment variables bằng Netlify UI, CLI hoặc API:

| Variable | Giá trị |
| --- | --- |
| `TALKSHOW_APPS_SCRIPT_URL` | URL `/exec` của deployment |
| `TALKSHOW_REGISTRATION_SECRET` | Chính xác cùng secret với Apps Script |
| `TALKSHOW_ALLOWED_ORIGINS` | Tùy chọn: các origin HTTPS khác, ngăn cách dấu phẩy |

Website chính `https://bebrandacademy.com`, `https://www.bebrandacademy.com` và origin từ biến hệ thống `URL` đã được cho phép. Với deploy preview cần thêm origin preview rõ ràng nếu thử nghiệm từ trình duyệt. Secret chỉ dùng ở server; không đặt tiền tố `VITE_`, không commit vào GitHub, không gửi trong URL.

Deploy lại website sau khi cài runtime variables. Biến khai báo trong `netlify.toml` không được cấp cho Functions runtime. Function có giới hạn 10 yêu cầu/phút theo IP và domain bằng cấu hình Netlify; giới hạn này không thay thế xác thực server-to-server.

## Kiểm tra trước khi nhận đăng ký thật

1. `node --test tests/registration.test.mjs` kiểm tra dữ liệu, giá, đồng bộ validator, phản hồi backend và cơ chế chống trùng.
2. Gửi một đăng ký thử được đánh dấu rõ qua website, dùng thông tin thử và email `example.com`, không chuyển khoản.
3. Kiểm tra đúng một dòng trong tab `DangKy`, số điện thoại còn số 0 đầu; gói, số tiền và nội dung chuyển khoản đúng. Kiểm tra lại với cùng UUID không tạo dòng mới.
4. Website phải báo lỗi nếu endpoint thiếu cấu hình hoặc không xác nhận lưu; không dùng `no-cors` rồi thông báo thành công.

Các cột trạng thái do BTC quản lý: **Trạng thái thanh toán**, **Trạng thái xử lý**, **Email xác nhận**, **Ghi chú BTC**. Hệ thống không tự xác nhận đã nhận tiền và không gửi email. Giá nhóm và buổi 05 chưa xác định nên không tạo QR thanh toán. Nội dung chuyển khoản dài hơn 50 ký tự không được tự cắt; UI ẩn QR và hướng dẫn khách để BTC hỗ trợ.

## Tài liệu chính thức

- [Netlify Functions API](https://docs.netlify.com/build/functions/api/)
- [Netlify runtime environment variables](https://docs.netlify.com/build/functions/environment-variables/)
- [Netlify rate limiting](https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/)
- [Apps Script web apps](https://developers.google.com/apps-script/guides/web)
- [Apps Script Content service và redirect](https://developers.google.com/apps-script/guides/content)

`Code.gs` chứa bản bundle của `shared/registration.mjs`; khi sửa quy tắc đăng ký phải đồng bộ hai nơi và chạy lại kiểm tra trước khi triển khai.
