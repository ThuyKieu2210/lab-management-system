const db = require("../config/database");
const pfSenseService = require("../services/pfSenseService");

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
  const { name, device_type, room_id, status = "working", ip_address, mac_address } = req.body;
  if (!name)
    return res.status(400).json({ message: "Tên thiết bị không được trống" });

  db.query(
    "INSERT INTO Devices (device_name, device_type, room_id, status, ip_address, mac_address) VALUES (?,?,?,?,?,?)",
    [name, device_type || null, room_id || null, status, ip_address || null, mac_address || null],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      if (ip_address && mac_address) {
          pfSenseService.addDhcpMapping(mac_address, ip_address, name).catch(e => console.error("Lỗi DHCP Map:", e));
      }
      res.json({ message: "Thêm thiết bị thành công", id: result.insertId });
    },
  );
};

exports.updateDevice = (req, res) => {
  const { name, device_type, room_id, status, ip_address, mac_address } = req.body;
  db.query(
    "UPDATE Devices SET device_name=?, device_type=?, room_id=?, status=?, ip_address=?, mac_address=? WHERE device_id=?",
    [name, device_type || null, room_id || null, status, ip_address || null, mac_address || null, req.params.id],
    (err) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      if (ip_address && mac_address) {
          pfSenseService.addDhcpMapping(mac_address, ip_address, name).catch(e => console.error("Lỗi DHCP Map:", e));
      }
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

exports.getMyDevice = (req, res) => {
  const clientIp = req.headers["x-mock-ip"] || req.connection?.remoteAddress || req.ip;
  if (!clientIp) return res.json({ device: null });

  db.query(`
    SELECT d.device_id as id, d.device_name as name, d.room_id
    FROM Devices d 
    WHERE d.ip_address = ? AND d.status != 'broken' LIMIT 1
  `, [clientIp], (err, results) => {
    if (err) return res.status(500).json({ message: "Lỗi server" });
    if (results.length > 0) return res.json({ device: results[0] });
    res.json({ device: null });
  });
};
