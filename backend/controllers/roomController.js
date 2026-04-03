const db = require("../config/database");

const mapRoom = (r) => ({
  id: r.room_id,
  name: r.room_name,
  location: r.location,
  subnet: r.subnet,
  status: r.status,
});

exports.getRooms = (req, res) => {
  db.query("SELECT * FROM Rooms ORDER BY room_id", (err, result) => {
    if (err) return res.status(500).json({ message: "Lỗi server" });
    res.json(result.map(mapRoom));
  });
};

exports.getRoomById = (req, res) => {
  db.query(
    "SELECT * FROM Rooms WHERE room_id = ?",
    [req.params.id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      if (result.length === 0)
        return res.status(404).json({ message: "Không tìm thấy phòng" });
      res.json(mapRoom(result[0]));
    },
  );
};

exports.createRoom = (req, res) => {
  const { name, capacity, location, subnet, status = "available" } = req.body;
  if (!name)
    return res.status(400).json({ message: "Tên phòng không được trống" });

  db.query(
    "INSERT INTO Rooms (room_name, capacity, location, subnet, status) VALUES (?,?,?,?,?)",
    [name, capacity || null, location || null, subnet || null, status],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      res.json({ message: "Thêm phòng thành công", id: result.insertId });
    },
  );
};

exports.updateRoom = (req, res) => {
  const { name, capacity, location, subnet, status } = req.body;
  db.query(
    "UPDATE Rooms SET room_name=?, capacity=?, location=?, subnet=?, status=? WHERE room_id=?",
    [name, capacity || null, location || null, subnet || null, status, req.params.id],
    (err) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      res.json({ message: "Cập nhật phòng thành công" });
    },
  );
};

exports.deleteRoom = (req, res) => {
  const id = req.params.id;

  // Kiểm tra có booking đang active không trước khi xóa
  db.query(
    "SELECT COUNT(*) AS total FROM Bookings WHERE room_id = ? AND status IN ('pending','approved')",
    [id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      if (result[0].total > 0)
        return res.status(400).json({
          message: `Không thể xóa — phòng đang có ${result[0].total} lịch đặt chưa hoàn thành`,
        });

      db.query("DELETE FROM Rooms WHERE room_id = ?", [id], (err) => {
        if (err) return res.status(500).json({ message: "Lỗi server" });
        res.json({ message: "Đã xóa phòng" });
      });
    },
  );
};
