const db = require("../config/database");

exports.getStats = (req, res) => {
  const stats = {};

  db.query("SELECT COUNT(*) AS total FROM Rooms", (err, r) => {
    if (err) return res.status(500).json({ message: "Lỗi server" });
    stats.rooms = r[0].total;

    db.query("SELECT COUNT(*) AS total FROM Devices", (err, r) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      stats.devices = r[0].total;

      db.query("SELECT COUNT(*) AS total FROM Bookings", (err, r) => {
        if (err) return res.status(500).json({ message: "Lỗi server" });
        stats.bookings = r[0].total;

        db.query("SELECT COUNT(*) AS total FROM DeviceReports", (err, r) => {
          if (err) return res.status(500).json({ message: "Lỗi server" });
          stats.reports = r[0].total;

          // Thêm: đếm báo lỗi chưa xử lý
          db.query(
            "SELECT COUNT(*) AS total FROM DeviceReports WHERE status='pending'",
            (err, r) => {
              if (err) return res.status(500).json({ message: "Lỗi server" });
              stats.pendingReports = r[0].total;

              // Thêm: đếm booking chờ duyệt
              db.query(
                "SELECT COUNT(*) AS total FROM Bookings WHERE status='pending'",
                (err, r) => {
                  if (err)
                    return res.status(500).json({ message: "Lỗi server" });
                  stats.pendingBookings = r[0].total;

                  db.query("SELECT COUNT(*) AS total FROM Users", (err, r) => {
                    if (err)
                      return res.status(500).json({ message: "Lỗi server" });
                    stats.users = r[0].total;
                    
                    db.query("SELECT ip_address, device_name as name FROM Devices WHERE ip_address IS NOT NULL AND ip_address != '' AND status != 'broken' LIMIT 15", (err, r) => {
                        stats.activeIPs = r || [];
                        res.json(stats);
                    });
                  });
                },
              );
            },
          );
        });
      });
    });
  });
};
