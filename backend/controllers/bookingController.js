const db = require("../config/database");

const mapBooking = (b) => ({
  id: b.booking_id,
  date: b.booking_date,
  start_time: b.start_time,
  end_time: b.end_time,
  status: b.status,
  created_at: b.created_at,
  purpose: b.purpose || null,
  room: b.room_name ? { id: b.room_id, name: b.room_name } : null,
  user: b.user_name ? { id: b.user_id, name: b.user_name } : null,
});

const BASE_SQL = `
  SELECT b.*,
    r.room_name, r.capacity,
    u.name AS user_name
  FROM Bookings b
  LEFT JOIN Rooms r ON b.room_id = r.room_id
  LEFT JOIN Users u ON b.user_id = u.user_id
`;

exports.getMyBookings = (req, res) => {
  db.query(
    BASE_SQL +
      " WHERE b.user_id = ? ORDER BY b.booking_date DESC, b.start_time DESC",
    [req.user.id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      res.json(result.map(mapBooking));
    },
  );
};

exports.getAllBookings = (req, res) => {
  db.query(
    BASE_SQL + " ORDER BY b.booking_date DESC, b.start_time DESC",
    (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      res.json(result.map(mapBooking));
    },
  );
};

exports.createBooking = (req, res) => {
  const userId = req.user.id;
  const { room_id, date, start_time, end_time, purpose } = req.body;

  if (!room_id || !date || !start_time || !end_time)
    return res.status(400).json({ message: "Vui lòng điền đầy đủ thông tin" });

  // Validate end_time > start_time
  if (end_time <= start_time)
    return res
      .status(400)
      .json({ message: "Giờ kết thúc phải sau giờ bắt đầu" });

  // Validate không đặt trong quá khứ
  const now = new Date();
  const today = now.toISOString().split("T")[0];
  const nowTime = now.toTimeString().slice(0, 5);

  if (date < today)
    return res
      .status(400)
      .json({ message: "Không thể đặt phòng trong quá khứ" });

  if (date === today && start_time <= nowTime)
    return res
      .status(400)
      .json({ message: "Giờ bắt đầu phải sau thời điểm hiện tại" });

  const roomId = parseInt(room_id);

  const checkSql = `
    SELECT * FROM Bookings
    WHERE room_id = ? AND booking_date = ?
    AND status != 'rejected'
    AND (start_time < ? AND end_time > ?)
  `;
  db.query(checkSql, [roomId, date, end_time, start_time], (err, result) => {
    if (err) return res.status(500).json({ message: "Lỗi server" });
    if (result.length > 0)
      return res
        .status(400)
        .json({ message: "Phòng đã được đặt trong khung giờ này" });

    db.query(
      "INSERT INTO Bookings (user_id, room_id, booking_date, start_time, end_time, status) VALUES (?,?,?,?,?,'pending')",
      [userId, roomId, date, start_time, end_time],
      (err, result) => {
        if (err) return res.status(500).json({ message: "Lỗi server" });
        res.json({
          message: "Đặt phòng thành công! Vui lòng chờ Admin duyệt.",
          id: result.insertId,
        });
      },
    );
  });
};

exports.updateBooking = (req, res) => {
  const { status } = req.body;
  const allowed = ["approved", "rejected", "pending"];
  if (!allowed.includes(status))
    return res.status(400).json({ message: "Trạng thái không hợp lệ" });

  db.query(
    "UPDATE Bookings SET status = ? WHERE booking_id = ?",
    [status, req.params.id],
    (err) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      res.json({ message: "Cập nhật thành công" });
    },
  );
};

exports.deleteBooking = (req, res) => {
  const userId = req.user.id;
  const isAdmin = req.user.role === "admin";

  // Lecturer chỉ hủy được booking PENDING của chính mình
  // Booking đã approved → không cho hủy, phải liên hệ Admin
  const checkSql = isAdmin
    ? "SELECT * FROM Bookings WHERE booking_id = ?"
    : "SELECT * FROM Bookings WHERE booking_id = ? AND user_id = ? AND status = 'pending'";

  const params = isAdmin ? [req.params.id] : [req.params.id, userId];

  db.query(checkSql, params, (err, result) => {
    if (err) return res.status(500).json({ message: "Lỗi server" });
    if (result.length === 0)
      return res.status(403).json({
        message:
          "Không thể hủy. Lịch đã được duyệt — vui lòng liên hệ Admin để hủy.",
      });

    db.query(
      "DELETE FROM Bookings WHERE booking_id = ?",
      [req.params.id],
      (err) => {
        if (err) return res.status(500).json({ message: "Lỗi server" });
        res.json({ message: "Đã hủy đặt phòng" });
      },
    );
  });
};
