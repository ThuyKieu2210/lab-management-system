const db = require("../config/database");

const mapDevice = (d) => ({
  id: d.device_id,
  name: d.device_name,
  device_type: d.device_type,
  status: d.status,
  room_id: d.room_id,
  // ── Thêm các field mạng ──
  ip_address: d.ip_address || null,
  mac_address: d.mac_address || null,
  vlan_id: d.vlan_id || null,
  bandwidth: d.bandwidth || null,
  net_status: d.net_status || "offline",
  last_ping: d.last_ping || null,
  room: d.room_name ? { id: d.room_id, name: d.room_name } : null,
});

const BASE_SQL = `
  SELECT d.*,
    d.ip_address, d.mac_address, d.vlan_id, d.bandwidth, d.net_status, d.last_ping,
    r.room_name
  FROM Devices d
  LEFT JOIN Rooms r ON d.room_id = r.room_id
`;

exports.getDevices = (req, res) => {
  db.query(BASE_SQL + " ORDER BY d.device_id", (err, result) => {
    if (err) return res.status(500).json({ message: "Lỗi server" });
    res.json(result.map(mapDevice));
  });
};

exports.getDevicesByRoom = (req, res) => {
  db.query(
    BASE_SQL + " WHERE d.room_id = ?",
    [req.params.roomId],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      res.json(result.map(mapDevice));
    },
  );
};

exports.createDevice = (req, res) => {
  const { name, device_type, room_id, status = "working" } = req.body;
  if (!name)
    return res.status(400).json({ message: "Tên thiết bị không được trống" });

  db.query(
    "INSERT INTO Devices (device_name, device_type, room_id, status) VALUES (?,?,?,?)",
    [name, device_type || null, room_id || null, status],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      res.json({ message: "Thêm thiết bị thành công", id: result.insertId });
    },
  );
};

exports.updateDevice = (req, res) => {
  const { name, device_type, room_id, status } = req.body;
  db.query(
    "UPDATE Devices SET device_name=?, device_type=?, room_id=?, status=? WHERE device_id=?",
    [name, device_type || null, room_id || null, status, req.params.id],
    (err) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      res.json({ message: "Cập nhật thiết bị thành công" });
    },
  );
};

exports.deleteDevice = (req, res) => {
  db.query(
    "DELETE FROM Devices WHERE device_id = ?",
    [req.params.id],
    (err) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      res.json({ message: "Đã xóa thiết bị" });
    },
  );
};
