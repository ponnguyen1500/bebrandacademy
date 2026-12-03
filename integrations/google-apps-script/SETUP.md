# Bê Brand — kết nối form với Google Sheets

## Luồng xử lý

Form trên website → `POST /api/talkshow-registration` → Netlify Function → Apps Script → tab riêng tư `DangKy`.

Website chỉ hiển thị gửi thành công khi nhận xác nhận `persisted: true` cùng đúng mã đăng ký. Mã UUID được giữ khi thử gửi lại thông tin không thay đổi; Apps Script kiểm tra toàn bộ cột mã đăng ký trong khóa đồng thời để tránh trùng. Thay đổi thông tin cần một UUID mới.

## Trạng thái cấu hình hiện tại

- [Google Sheet nhận đăng ký](https://docs.google.com/spreadsheets/d/15lgn_lzyb6CQxDflAzLBkS0yO49X-Ddq4vCW3L6A_9E/edit) thuộc tài khoản Google Pon đã chọn, truy cập hạn chế và nằm trong thư mục `ChatGPT`. Template đã được nhập; tab `DangKy` có `gid: 1740689973`, tab `HuongDan` có `gid: 224649270`. Đã đối chiếu đủ 19 tiêu đề; spreadsheet đang dùng GMT+7 Hà Nội.
- [Apps Script gắn với Sheet](https://script.google.com/u/0/home/projects/1iuzrA2FxT5ZP-O4oeaFlp7pmxSRotteIMOWcNCH7xq1WU0IewshwMedU/edit) đã lưu toàn bộ `Code.gs`, đối chiếu bản sao trong editor với source và lưu ba Script properties bên dưới. Secret chỉ nằm trong cấu hình, không có trong repository.
- Project Netlify `tiny-ganache-47e6c0` đã có `TALKSHOW_REGISTRATION_SECRET`, đánh dấu secret cho **Production** và **Deploy Previews**. `TALKSHOW_APPS_SCRIPT_URL` đã được cài cho tất cả deploy contexts bằng URL receiver chính thức bên dưới.
- **Pon đã chấp thuận rõ ràng bộ nhận Apps Script public anonymous có shared secret, trong khi Google Sheet vẫn riêng tư.** Code, ba Script properties và manifest live đã được lưu. Manifest có `webapp: { executeAs: 'USER_DEPLOYING', access: 'ANYONE_ANONYMOUS' }` cùng timezone, V8 và scope Sheets đã quy định.
- **Google OAuth và deployment v4 đã hoàn tất.** [Receiver chính thức](https://script.google.com/macros/s/AKfycbyrDWOE_p1ZB75DGKf8XYswFoBPFWjGaP-WzzSG-5AaW0pH12jihmA1TPDsP2llnb-t2Q/exec) đang dùng source `Code.gs` đã được đối chiếu SHA-256. Giá trị `version: 1` trong GET health là phiên bản schema health, không phải số deployment.
- **Đã kiểm tra toàn luồng trên Deploy Preview #2 ngày 04/12/2026:** form báo đã lưu, dòng thực tế trong `DangKy` có đủ 19 cột, đúng combo 02–03–04, số tiền 849.000 và điện thoại giữ các số 0 đầu. Gửi lại cùng UUID không tạo thêm dòng. Hai dòng QA của lượt kiểm tra này đã được dọn sau khi đối chiếu chính xác mã và thông tin giả.
- Origin `https://deploy-preview-2--tiny-ganache-47e6c0.netlify.app` được phép riêng cho **Deploy Previews**. Production dùng domain chính; phải kiểm tra lại trên domain thật sau lần triển khai website.
- Receiver định dạng riêng từng cột vì Google Sheets Table từ chối thao tác định dạng vùng nhiều cột. Cột E dùng quy tắc số **lớn hơn hoặc bằng 0**, từ chối dữ liệu sai; dropdown trạng thái P/Q/R được giữ nguyên. Helper chẩn đoán tạm thời đã được xóa trước khi triển khai v4.

## Cấu hình Apps Script

1. Dùng [Google Sheet nhận đăng ký trong tài khoản Google đã chọn](https://docs.google.com/spreadsheets/d/15lgn_lzyb6CQxDflAzLBkS0yO49X-Ddq4vCW3L6A_9E/edit), giữ quyền truy cập hạn chế. Sau khi nhập template, tab `DangKy` cần có đúng 19 tiêu đề ở hàng 1 như `REGISTRATION_HEADERS` trong `Code.gs`. Mã dùng tên tab, không phụ thuộc `sheetId` của template. Đặt múi giờ của spreadsheet thành **Asia/Ho_Chi_Minh** để cột thời gian hiển thị đúng UTC+7.
2. Từ Sheet chọn **Extensions → Apps Script** (hoặc tạo project Apps Script trong cùng tài khoản). Mở file `Code.gs`, xóa hàm mẫu rồi dán **toàn bộ** file `Code.gs` trong thư mục này. Đây là file độc lập đã chứa validator; không cần npm, thư viện ngoài hay file HTML.
3. Trong **Project settings**, bật **Show “appsscript.json” manifest file in editor**. Quay lại editor và thay nội dung manifest bằng `appsscript.json` cạnh file này. Giữ runtime V8, timezone Asia/Ho_Chi_Minh và scope Sheets; lưu cả hai file.
4. Trong **Project settings → Script properties**, thêm:

| Property | Giá trị |
| --- | --- |
| `TALKSHOW_SHEET_ID` | `15lgn_lzyb6CQxDflAzLBkS0yO49X-Ddq4vCW3L6A_9E` |
| `TALKSHOW_SHEET_NAME` | `DangKy` |
| `TALKSHOW_REGISTRATION_SECRET` | Đã lưu; nếu cần thay mới phải dùng chuỗi ngẫu nhiên 32–200 ký tự chữ/số, `_`, `-`, đồng bộ với Netlify |

5. Cấu hình public đã được Pon chấp thuận: **Deploy → New deployment → Web app**, **Execute as: Me**, **Who has access: Anyone** (không yêu cầu đăng nhập). Chủ tài khoản trực tiếp cấp quyền truy cập Sheets cho mã đã kiểm tra khi Google yêu cầu. Quyền gọi bộ nhận này cho phép Netlify gửi đăng ký bằng shared secret; Google Sheet vẫn giữ truy cập hạn chế. Google OAuth và deployment v4 hiện đã hoàn tất; URL `/exec` chính thức được ghi ở phần trạng thái phía trên.
6. Lưu URL chính thức dạng `https://script.google.com/macros/s/<deployment-id>/exec`, không dùng URL `/dev` hay URL chứa `/u/0/`. Mỗi lần sửa Apps Script cần cập nhật deployment lên phiên bản mới. Không chạy `doPost` trực tiếp bằng nút Run: hàm cần dữ liệu HTTP POST. Mở `/exec` bằng GET chỉ trả health metadata, chưa chứng minh đã ghi được vào Sheet.

## Cấu hình Netlify

Thêm runtime environment variables bằng Netlify UI, CLI hoặc API:

| Variable | Giá trị |
| --- | --- |
| `TALKSHOW_APPS_SCRIPT_URL` | Đã cài cho tất cả contexts: `https://script.google.com/macros/s/AKfycbyrDWOE_p1ZB75DGKf8XYswFoBPFWjGaP-WzzSG-5AaW0pH12jihmA1TPDsP2llnb-t2Q/exec` |
| `TALKSHOW_REGISTRATION_SECRET` | Đã cài cho Production/Deploy Previews, cùng secret với Apps Script |
| `TALKSHOW_ALLOWED_ORIGINS` | Đã cấu hình riêng Deploy Previews: `https://deploy-preview-2--tiny-ganache-47e6c0.netlify.app`; thêm nhiều origin HTTPS bằng dấu phẩy khi cần |

Website chính `https://bebrandacademy.com`, `https://www.bebrandacademy.com` và origin từ biến hệ thống `URL` đã được cho phép. Với deploy preview cần thêm origin preview rõ ràng nếu thử nghiệm từ trình duyệt. Secret chỉ dùng ở server; không đặt tiền tố `VITE_`, không commit vào GitHub, không gửi trong URL.

Deploy lại website sau khi cài runtime variables. Biến khai báo trong `netlify.toml` không được cấp cho Functions runtime. Function có giới hạn 10 yêu cầu/phút theo IP và domain bằng cấu hình Netlify; giới hạn này không thay thế xác thực server-to-server.

## Thời gian chờ và thử lại

Netlify Function gọi Apps Script tối đa **2 lần** với cùng nội dung JSON và mã đăng ký: lần đầu tối đa **8 giây**, lần tiếp theo tối đa **18 giây**; tổng thời gian gọi upstream không quá **26 giây**. Hạn này chừa khoảng đệm trước ngưỡng 30 giây đã quan sát trên production. Backend chỉ thử lại một lần khi lỗi kết nối hoặc bị ngắt do hết thời gian; không thử lại khi đã nhận HTTP lỗi, JSON không hợp lệ, lỗi xác thực/dữ liệu/schema, xung đột mã đăng ký hoặc receipt không khớp.

Trình duyệt chờ tối đa **40 giây** và không tự động gửi lại. Form giữ thông tin và mã đăng ký cho lần người dùng chủ động thử lại với dữ liệu không đổi; backend tìm mã đã có để xác nhận thay vì ghi thêm dòng. Cùng cơ chế chống trùng bảo vệ lần thử lại bên server nếu lần đầu đã ghi Sheet nhưng phản hồi bị chậm hoặc mất. Timeout không đồng nghĩa chắc chắn chưa ghi Sheet, nên thông báo vẫn là chưa nhận được xác nhận lưu. Chỉ hiển thị thành công sau receipt hợp lệ xác nhận đã lưu đúng mã đăng ký.

## Kiểm tra trước khi nhận đăng ký thật

1. `node --test tests/registration.test.mjs` kiểm tra dữ liệu, giá, đồng bộ validator, phản hồi backend và cơ chế chống trùng.
2. Gửi một đăng ký thử được đánh dấu rõ qua website, dùng thông tin thử và email `example.com`, không chuyển khoản.
3. Kiểm tra đúng một dòng trong tab `DangKy`, số điện thoại còn số 0 đầu; gói, số tiền và nội dung chuyển khoản đúng. Kiểm tra lại với cùng UUID không tạo dòng mới.
4. Website phải báo lỗi nếu endpoint thiếu cấu hình hoặc không xác nhận lưu; không dùng `no-cors` rồi thông báo thành công.
5. Regression cho native Table phải từ chối `setNumberFormat` trên vùng nhiều cột; source hiện định dạng từng cột riêng. Sau kiểm tra, xóa helper chẩn đoán khỏi editor và chỉ dọn đúng các dòng QA đã được cho phép, đối chiếu mã đăng ký trước khi xóa. Không xóa đăng ký thật hay chỉ dựa vào số thứ tự dòng.

Các cột trạng thái do BTC quản lý: **Trạng thái thanh toán**, **Trạng thái xử lý**, **Email xác nhận**, **Ghi chú BTC**. Hệ thống không tự xác nhận đã nhận tiền và không gửi email. Giá nhóm và buổi 05 chưa xác định nên không tạo QR thanh toán. Nội dung chuyển khoản dài hơn 50 ký tự không được tự cắt; UI ẩn QR và hướng dẫn khách để BTC hỗ trợ.

## Tài liệu chính thức

- [Netlify Functions API](https://docs.netlify.com/build/functions/api/)
- [Netlify runtime environment variables](https://docs.netlify.com/build/functions/environment-variables/)
- [Netlify rate limiting](https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/)
- [Apps Script web apps](https://developers.google.com/apps-script/guides/web)
- [Apps Script Content service và redirect](https://developers.google.com/apps-script/guides/content)

`Code.gs` chứa bản bundle của `shared/registration.mjs`; khi sửa quy tắc đăng ký phải đồng bộ hai nơi và chạy lại kiểm tra trước khi triển khai.
