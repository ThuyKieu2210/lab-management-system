const db = require("../config/database");

const mapReport = (r) => ({
  id: r.report_id,
  description: r.description,
  status: r.status,
  // DB dùng report_date, không phải created_at
  created_at: r.report_date,
  device: r.device_name
    ? {
        id: r.device_id,
        name: r.device_name,
        room: r.room_name ? { id: r.room_id, name: r.room_name } : null,
      }
    : null,
  user: r.user_name ? { id: r.user_id, name: r.user_name } : null,
});

const BASE_SQL = `
  SELECT dr.*,
    d.device_name, d.room_id,
    r.room_name,
    u.name AS user_name
  FROM DeviceReports dr
  LEFT JOIN Devices d ON dr.device_id = d.device_id
  LEFT JOIN Rooms r   ON d.room_id    = r.room_id
  LEFT JOIN Users u   ON dr.user_id   = u.user_id
`;

exports.getMyReports = (req, res) => {
  db.query(
    BASE_SQL + " WHERE dr.user_id = ? ORDER BY dr.report_date DESC",
    [req.user.id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      res.json(result.map(mapReport));
    },
  );
};

exports.getAllReports = (req, res) => {
  db.query(BASE_SQL + " ORDER BY dr.report_date DESC", (err, result) => {
    if (err) return res.status(500).json({ message: "Lỗi server" });
    res.json(result.map(mapReport));
  });
};

exports.createReport = (req, res) => {
  const userId = req.user.id;
  const { device_id, description } = req.body;

  if (!device_id || !description)
    return res
      .status(400)
      .json({ message: "Vui lòng chọn thiết bị và mô tả lỗi" });

  db.query(
    "INSERT INTO DeviceReports (device_id, user_id, description, status) VALUES (?,?,?,'pending')",
    [parseInt(device_id), userId, description],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      res.json({ message: "Gửi báo lỗi thành công", id: result.insertId });
    },
  );
};

exports.updateReport = (req, res) => {
  const { status } = req.body;
  const allowed = ["pending", "processing", "resolved"];
  if (!allowed.includes(status))
    return res.status(400).json({ message: "Trạng thái không hợp lệ" });

  db.query(
    "UPDATE DeviceReports SET status = ? WHERE report_id = ?",
    [status, req.params.id],
    (err) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      res.json({ message: "Cập nhật thành công" });
    },
  );
};
