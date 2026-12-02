# 🌸 Pink Classroom — Student Feedback Portal

Ứng dụng web thu thập phản hồi của học sinh sau mỗi buổi học, lưu trữ thật trên Google Sheets.

## 1. Cấu trúc dự án

```
pink-classroom/
├── student-form/          # Trang học sinh quét QR vào điền feedback
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── config.js      # Dán URL Apps Script vào đây
│       └── form.js
├── teacher-dashboard/      # Trang quản trị cho giáo viên
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── config.js      # Dán ĐÚNG CÙNG URL Apps Script như trên
│       ├── api.js
│       ├── dashboard.js
│       ├── analytics.js
│       └── qr-generator.js
├── backend/
│   └── AppsScript/
│       └── Code.gs        # Backend Google Apps Script (nối với Google Sheets)
└── README.md
```

Không có bước build nào cả — toàn bộ là HTML/CSS/JS thuần, chỉ cần một trình duyệt và (tùy chọn) một web server tĩnh.

---

## 2. Chạy thử trên máy local

1. Mở Terminal, vào thư mục `student-form/` hoặc `teacher-dashboard/`.
2. Chạy một server tĩnh đơn giản (bắt buộc phải qua `http://`, không mở trực tiếp file `index.html` bằng `file://` vì trình duyệt sẽ chặn `fetch`):
   ```bash
   # Cách 1: dùng Python (có sẵn trên macOS/Linux)
   python3 -m http.server 5500

   # Cách 2: dùng Node (nếu đã cài)
   npx serve .
   ```
3. Mở trình duyệt tại `http://localhost:5500`.
4. **Lưu ý:** trước khi test gửi feedback thật, bạn cần hoàn thành **Bước 4 — Kết nối Google Sheets** bên dưới để dán URL Apps Script vào `js/config.js`. Nếu chưa cấu hình, trang sẽ hiện banner cảnh báo và không cho gửi feedback giả.

---

## 3. Triển khai website lên hosting

Bạn có thể dùng bất kỳ dịch vụ hosting tĩnh miễn phí nào. Gợi ý nhanh với **GitHub Pages**:

1. Tạo một repository GitHub mới, đẩy toàn bộ thư mục `pink-classroom/` lên.
2. Vào **Settings → Pages**, chọn nhánh `main` và thư mục gốc (`/`).
3. Sau khi deploy xong bạn sẽ có 2 đường dẫn, ví dụ:
   - Trang học sinh: `https://<username>.github.io/pink-classroom/student-form/`
   - Trang giáo viên: `https://<username>.github.io/pink-classroom/teacher-dashboard/`

Tương tự với **Netlify** hoặc **Vercel**: kéo thả thư mục `pink-classroom/` vào, hoặc kết nối repo GitHub — không cần build command, publish directory để trống (hoặc `.`).

> ⚠️ Vì `student-form/` và `teacher-dashboard/` là hai trang độc lập, bạn cần ghi nhớ URL của trang `student-form/` đã deploy — URL này sẽ dùng để tạo mã QR ở bước sau.

---

## 4. Hướng dẫn kết nối Google Sheets (Google Apps Script)

### 4.1. Tạo Google Sheet

1. Vào [Google Sheets](https://sheets.google.com), tạo một spreadsheet mới, đặt tên tùy ý (VD: "Pink Classroom Feedback").
2. Không cần tạo sẵn cột gì cả — backend sẽ tự tạo sheet "Feedback" và dòng tiêu đề khi có dữ liệu đầu tiên.

### 4.2. Tạo Apps Script Web App

1. Trong Google Sheet vừa tạo, vào menu **Extensions → Apps Script** (Tiện ích mở rộng → Apps Script).
2. Xóa toàn bộ code mẫu trong file `Code.gs`, dán nội dung từ file `backend/AppsScript/Code.gs` của dự án này vào.
3. Nhấn biểu tượng 💾 **Save** (hoặc Ctrl/Cmd+S).
4. Nhấn nút **Deploy → New deployment**.
5. Ở mục "Select type", chọn **Web app**.
6. Cấu hình:
   - **Description**: tuỳ ý, VD "Pink Classroom API v1"
   - **Execute as**: `Me` (tài khoản của bạn)
   - **Who has access**: `Anyone` (bắt buộc — để học sinh gửi feedback mà không cần đăng nhập Google)
7. Nhấn **Deploy**. Lần đầu Google sẽ yêu cầu bạn **Authorize access** — chọn tài khoản Google của bạn, bấm "Advanced" → "Go to ... (unsafe)" nếu thấy cảnh báo (đây là cảnh báo mặc định cho script tự viết, không phải lỗi).
8. Sau khi deploy xong, bạn sẽ nhận được một **Web app URL** dạng:
   ```
   https://script.google.com/macros/s/AKfycb...................../exec
   ```
   Copy URL này lại.

### 4.3. Dán URL vào source code

Mở 2 file sau và thay `PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE` bằng URL vừa copy (dán **giống hệt nhau** ở cả 2 file):

- `student-form/js/config.js`
- `teacher-dashboard/js/config.js`

```js
window.PINK_CLASSROOM_API_URL = "https://script.google.com/macros/s/AKfycb...................../exec";
```

Lưu file, deploy lại (hoặc refresh nếu đang chạy local).

### 4.4. Kiểm tra kết nối backend

- Mở trang `teacher-dashboard/`. Nếu kết nối thành công, banner cảnh báo sẽ biến mất và tab Overview hiển thị số liệu (ban đầu là 0 vì chưa có feedback).
- Nếu vẫn báo lỗi "Không kết nối được máy chủ": kiểm tra lại URL đã dán đúng chưa, và chắc chắn bước deploy đã chọn "Who has access: Anyone".
- Mỗi khi bạn **sửa code trong `Code.gs`**, bạn phải **Deploy → Manage deployments → chỉnh sửa (biểu tượng bút chì) → New version** thì thay đổi mới có hiệu lực (ghi đè code không tự cập nhật URL cũ).

---

## 5. Hướng dẫn tạo mã QR

1. Mở `teacher-dashboard/`, vào tab **QR Generator**.
2. Ở ô "URL trang feedback học sinh đã triển khai", dán URL bạn đã deploy ở Bước 3 (VD: `https://<username>.github.io/pink-classroom/student-form/`). Giá trị này được lưu lại trên trình duyệt của bạn (localStorage) để dùng cho những lần sau.
3. Chọn **Lớp**, nhập **Chủ đề buổi học** (tuỳ chọn), **Ngày học**.
4. Chọn **Chế độ gửi feedback**:
   - **Đầy đủ**: học sinh làm toàn bộ 8 câu hỏi.
   - **Câu hỏi tự do**: học sinh chỉ cần điền Họ tên + Lớp + Ngày học + trả lời 1 câu hỏi do bạn tự đặt.
5. Nhấn **Tạo mã QR**. Bạn có thể:
   - Sao chép đường dẫn để gửi qua Zalo/nhóm lớp.
   - Tải mã QR dạng PNG hoặc SVG.
   - In mã QR khổ A4 (nhấn "In A4").
6. Nếu bạn chưa nhập URL triển khai thực tế, hệ thống sẽ **không tạo mã QR giả** mà hiển thị hướng dẫn cấu hình.

---

## 6. Hướng dẫn giáo viên quản lý feedback

Trong `teacher-dashboard/`:

- **Overview**: tổng số feedback, số học sinh tham gia, điểm hài lòng/hiểu bài trung bình, tỷ lệ đánh giá tích cực.
- **Feedback Management**: bảng danh sách feedback, có thể tìm theo tên học sinh, lọc theo lớp/ngày/chủ đề, bấm "Xem" để xem chi tiết từng feedback.
- **Analytics**: biểu đồ mức độ hài lòng, hiểu bài, tốc độ giảng dạy, điều học sinh thích nhất, và các từ khóa khó khăn/đề xuất hay gặp (rút trích tự động từ câu trả lời tự luận).
- **Cấu hình**: quản lý danh sách lớp học, bật/tắt bắt buộc nhập tên, đặt câu hỏi mặc định cho chế độ "Câu hỏi tự do". Mọi thay đổi ở đây được lưu thẳng vào Google Sheets (Script Properties) nên áp dụng ngay cho mọi học sinh.
- Nhấn **"↻ Làm mới dữ liệu"** ở góc trên để tải lại feedback mới nhất từ Google Sheets.

---

## 7. Hướng dẫn xuất dữ liệu

- Vào tab **Feedback Management**, nhấn **"⬇ Xuất CSV"** để tải toàn bộ feedback (đã áp dụng bộ lọc hiện tại) dưới dạng file `.csv` — mở được trực tiếp bằng Excel hoặc Google Sheets (file đã mã hoá UTF-8 nên không bị lỗi dấu tiếng Việt).
- Ngoài ra, bạn luôn có thể mở trực tiếp Google Sheet gốc (sheet "Feedback") để xem/xuất dữ liệu thô bất cứ lúc nào, vì đây chính là nơi lưu trữ thật.

---

## 8. Ghi chú kỹ thuật

- **Bảo mật**: URL Apps Script Web App không chứa thông tin đăng nhập, nhưng vẫn nên tránh chia sẻ công khai URL `teacher-dashboard/` cho người ngoài vì ai có URL cũng gọi được API đọc/ghi dữ liệu. Muốn chặt chẽ hơn, bạn có thể thêm một "secret token" vào `config.js` và kiểm tra ở `Code.gs` (liên hệ nếu cần hướng dẫn thêm).
- **CORS**: Backend dùng kỹ thuật gửi `Content-Type: text/plain` khi POST để tránh trình duyệt gửi preflight OPTIONS (Apps Script không hỗ trợ OPTIONS), đây là cách làm tiêu chuẩn cho Apps Script Web App.
- **Validation**: Cả frontend (JS) và backend (`Code.gs`) đều kiểm tra dữ liệu bắt buộc (lớp học) trước khi lưu, tránh dữ liệu rác nếu có request bất thường.
- **Giới hạn Google Apps Script**: tài khoản Google miễn phí có giới hạn ~20.000 lệnh gọi URL Fetch/ngày và một số quota khác — với quy mô một vài lớp học thông thường thì thoải mái, nhưng nếu trường/trung tâm có hàng nghìn học sinh, cân nhắc chuyển sang Supabase hoặc Firebase.
- **Responsive**: Form học sinh ưu tiên mobile-first (đã test bố cục cho màn hình điện thoại), dashboard ưu tiên desktop nhưng vẫn responsive cơ bản trên tablet.
