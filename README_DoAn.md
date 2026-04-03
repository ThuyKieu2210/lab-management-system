# Đồ Án Quản Lý Phòng Thực Hành & Thiết Bị (Có Tích Hợp Firewall pfSense)

Đây là hệ thống quản lý phòng thực hành máy tính và điều khiển truy cập mạng bằng công nghệ giả lập tích hợp pfSense, dùng riêng cho đồ án. Hệ thống được viết bằng **NodeJS (Express)** cho Backend và **ReactJS (Vite)** cho Frontend.

Dưới đây là một số thông tin chi tiết để có thể đưa vào báo cáo môn học / đồ án.

## 1. Cấu Trúc Thư Mục (Project Structure)

```text
lab-management-system/
├── backend/                  # Server-side (NodeJS + Express + MySQL)
│   ├── config/               # Cấu hình kết nối MySQL, thông tin env
│   ├── controllers/          # Logic xử lý chính (Ví dụ: block IP thiết bị)
│   │   ├── deviceController.js    # Quản lý 40 máy tính, tự động nhận diện IP
│   │   ├── networkController.js   # Xử lý SSH gọi lệnh xuống pfSense Firewall
│   │   └── ...                    # Room, Auth, Report,...
│   ├── middleware/           # Chặn kết nối (networkMiddleware mô phỏng)
│   ├── models/               # Cấu trúc cơ sở dữ liệu Schema
│   ├── routes/               # API endpoints
│   ├── services/             # Các dịch vụ bên ngoài (SSH vào pfSense, Cron Lên lịch chặn mạng)
│   └── server.js             # File khởi động Server tại port 5000
│
└── frontend/                 # Client-side (React + Vite + React Router)
    ├── src/
    │   ├── api/              # Cấu hình Axios gửi JWT Token + x-mock-ip
    │   ├── components/       # Các block UI dùng chung (Sidebar, Table...)
    │   ├── context/          # Quản lý State User (AuthContext), Toast Context
    │   ├── pages/            # Màn hình chính
    │   │   ├── DevicesPage.jsx    # Danh sách 40 máy + trạng thái + IP + Filter
    │   │   ├── NetworkPage.jsx    # Dashboard Network cho Admin (Chặn IP pfSense)
    │   │   ├── DashboardPage.jsx  # Thống kê tổng số lượng
    │   │   └── ...
    │   ├── styles/           # CSS màu sắc chủ đạo theo yêu cầu
    │   ├── App.jsx           # Phân trang, Overlay cảnh báo bị chặn mạng
    │   └── main.jsx          # File mount gốc
```

## 2. Màu Sắc Chủ Đạo & UI (Theo yêu cầu đồ án)
Giao diện đã được tinh chỉnh lại với **Color Palette** hiện đại mang hướng an ninh mạng y như yêu cầu đồ án:
- **`#004e64`**: Màu xanh tối đậm, dùng cho các nút bấm chính, badge và trạng thái. 
- **`#0045cf`**: Xanh nước biển sáng, các khu vực phụ trợ, điểm nhấn.
- **`#25a18e`**: Xanh ngọc bóng (Teal/Green).
- **`#7ae582`**: Xanh nhạt tươi (Success Green) dùng cho các thông báo hoàn thành/thiết bị hoạt động.
- **`#9fffcb`**: Xanh ngọc siêu nhạt (Mint Green) dùng cho Background làm nổi bật.

Chức năng trang thiết bị đã hỗ trợ Đầy đủ: **Tìm kiếm máy**, **Filter trạng thái (Bộ lọc)**, và **Lọc theo phòng**.

## 3. Code API Quản lý mạng pfSense (Backend)
- **Danh sách 40 thiết bị**: `GET /api/devices` -> Trả về mảng 40 IP từ `192.168.1.10 -> 49`.
- **Chặn Máy Tính**: `POST /api/network/block-device` -> Gọi thư viện `node-ssh` kết nối pfSense chạy dòng lệnh: `pfctl -t Blocked_Devices -T add <client_ip>`. Thay đổi trạng thái database sang thành `blocked`.
- **Mở Máy Tính**: `POST /api/network/unblock-device` -> Xóa IP khỏi alias của pfSense.
- Hệ thống có **Log API (Ghi nhật ký)** tự động ghi lại IP bị chặn, thời gian tác động và ai thao tác vào CSDL.

## 4. Tính năng Mô phỏng Block Mạng 
Do lượng ảo hóa pfSense quá lớn không thể render 40 máy Win10 thực tế, nên hệ thống tích hợp sẵn luồng mô phỏng hoàn chỉnh cho Demo:
1. Khi sinh viên đăng nhập web với tên tài khoản khác admin, hệ thống bốc một IP ảo từ DB gán vào Session máy tính của sinh viên đó thông qua Header `X-Mock-IP`.
2. Hệ thống Admin chặn một IP nào đó.
3. Khi trình duyệt sinh viên gọi API (chuyển trang, tải bản ghi), *networkMiddleware* phát hiện IP của người này lọt sổ cấm (Firewall Rule có trong DB) -> Backend dập ngay mã lỗi `HTTP 403 NETWORK_BLOCKED`.
4. React App (Frontend) nhận được 403 lập tức kích hoạt React Portal nhảy cản toàn màn hình (Overlay đỏ rực) với thông báo cấm truy cập y như khi bị ngắt Data ở Browser thực tế!

## 5. Dữ Liệu Mẫu (Mock Database)
Mình đã tiêm sẵn vào server để sinh tự động trong cơ sở dữ liệu:
- **40 thiết bị máy tính** bao gồm tên từ `PC-01` tới `PC-40`.
- Các IP được cấp phát đúng quy định đồ án từ `192.168.1.10` tới `192.168.1.49`.
- Mỗi máy có sẵn cấu hình tự chọn chia đều vào 2 phòng máy ở đồ án.

## 6. Hướng dẫn chạy Hệ Thống
1. Khởi động MySQL / XAMPP.
2. Mở cửa sổ Terminal thứ nhất (Backend):
   ```bash
   cd backend
   npm install
   npm start
   ```
3. Mở cửa sổ Terminal thứ hai (Frontend):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Hệ thống sẽ có sẵn trên `http://localhost:5173`. Dùng tài khoản Admin (admin@lab.com - Pass 123456 tùy bạn sửa) để trải nghiệm màn "Phù phép nhãn quan" 40 máy tính!
