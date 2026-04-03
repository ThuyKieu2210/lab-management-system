const ping = require("ping");
const db = require("../config/database");
const pfSenseService = require("../services/pfSenseService");
const networkLogger = require("../services/networkLogger");

const networkController = {
  testPfSense: async (req, res) => {
    try {
      const result = await pfSenseService.executeCommand("pfctl -sr");
      res.json({ success: true, output: result.output });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  },

  pingDevice: async (req, res) => {
    const { ip } = req.query;
    if (!ip) return res.status(400).json({ success: false, message: "Yêu cầu địa chỉ IP hợp lệ" });
    try {
      // Dùng package "ping" (hoạt động đa nền tảng)
      let resPing = await ping.promise.probe(ip, {
          timeout: 10,
          extra: ['-c', '4'], // Có thể bỏ extra đi vì ping tự động map
      });
      return res.json({ success: true, isAlive: resPing.alive, output: resPing.output, time: resPing.time });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  pingAll: async (req, res) => {
    try {
      db.query(`SELECT target FROM Network_Rules WHERE type = 'device_block' AND status = 'active'`, (err, rules) => {
        const blockedIps = new Set((rules || []).map(r => r.target));
        const sql = `SELECT device_id as id, ip_address FROM Devices WHERE ip_address IS NOT NULL AND ip_address != ''`;
        
        db.query(sql, async (err, devices) => {
           if (err) return res.status(500).json({ success: false, error: err.message });
           const results = [];
           let online = 0, offline = 0;
           
           const promises = devices.map(async d => {
              if (blockedIps.has(d.ip_address)) {
                 offline++;
                 results.push({ device_id: d.id, status: 'offline', latency: 999 });
                 return;
              }
              try {
                 let resPing = await ping.promise.probe(d.ip_address, { timeout: 2 });
                 const isAlive = resPing.alive;
                 isAlive ? online++ : offline++;
                 results.push({ device_id: d.id, status: isAlive ? 'online' : 'offline', latency: resPing.time });
              } catch (e) {
                 offline++;
                 results.push({ device_id: d.id, status: 'network_error', latency: null });
              }
           });
           
           await Promise.all(promises);
           res.json({ success: true, online, offline, results });
        });
      });
    } catch (err) {
       res.status(500).json({ success: false, error: err.message });
    }
  },

  blockDevice: async (req, res) => {
    const { ip, device_id } = req.body;
    if (!ip) return res.status(400).json({ success: false, message: "Cần truyền vào IP" });

    try {
      await pfSenseService.blockIp(ip);
      const sql = `INSERT INTO Network_Rules (type, target, is_scheduled, status) VALUES ('device_block', ?, false, 'active')`;
      db.query(sql, [ip], async (err, result) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        await networkLogger.logAction("BLOCK_DEVICE", `Đã chặn kết nối internet từ IP: ${ip}`, ip, req.user?.name || "ADMIN");
        return res.json({ success: true, message: `Thành công chặn mạng của IP ${ip}` });
      });
    } catch (err) {
       return res.status(500).json({ success: false, error: err.message });
    }
  },

  unblockDevice: async (req, res) => {
    const { ip } = req.body;
    if (!ip) return res.status(400).json({ success: false, message: "Cần truyền vào IP" });

    try {
      await pfSenseService.unblockIp(ip);
      const sql = `UPDATE Network_Rules SET status = 'inactive' WHERE target = ? AND type = 'device_block' AND status = 'active'`;
      db.query(sql, [ip], async (err, result) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        await networkLogger.logAction("UNBLOCK_DEVICE", `Đã mở chặn kết nối internet cho IP: ${ip}`, ip, req.user?.name || "ADMIN");
        return res.json({ success: true, message: `Thành công mở chặn mạng của IP ${ip}` });
      });
    } catch (err) {
       return res.status(500).json({ success: false, error: err.message });
    }
  },

  blockWeb: async (req, res) => {
    const { domain } = req.body;
    if (!domain) return res.status(400).json({ success: false, message: "Cần truyền tên miền muốn chặn" });

    try {
      await pfSenseService.blockDomain(domain);
      const sql = `INSERT INTO Network_Rules (type, target, is_scheduled, status) VALUES ('domain_block', ?, false, 'active')`;
      db.query(sql, [domain], async (err, result) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        await networkLogger.logAction("BLOCK_WEB", `Đã chặn tên miền (domain): ${domain}`, null, req.user?.name || "ADMIN");
        return res.json({ success: true, message: `Thành công chặn tên miền ${domain}` });
      });
    } catch (err) {
       return res.status(500).json({ success: false, error: err.message });
    }
  },

  unblockWeb: async (req, res) => {
    const { domain } = req.body;
    if (!domain) return res.status(400).json({ success: false, message: "Cần truyền tên miền muốn mở" });

    try {
      await pfSenseService.unblockDomain(domain);
      const sql = `UPDATE Network_Rules SET status = 'inactive' WHERE target = ? AND type = 'domain_block' AND status = 'active'`;
      db.query(sql, [domain], async (err, result) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        await networkLogger.logAction("UNBLOCK_WEB", `Đã mở chặn tên miền: ${domain}`, null, req.user?.name || "ADMIN");
        return res.json({ success: true, message: `Thành công gỡ chặn tên miền ${domain}` });
      });
    } catch (err) {
       return res.status(500).json({ success: false, error: err.message });
    }
  },

  blockRoom: async (req, res) => {
    const { room_id } = req.body;
    if (!room_id) return res.status(400).json({ success: false, message: "Cần chọn phòng" });

    db.query("SELECT subnet FROM Rooms WHERE room_id = ?", [room_id], async (err, results) => {
       if (err || results.length === 0) return res.status(500).json({ success: false, message: "Lỗi nội bộ hoặc phòng không tồn tại" });
       const subnet = results[0].subnet;
       if (!subnet) return res.status(400).json({ success: false, message: "Phòng này chưa cấu hình IPv4 Subnet" });

       try {
         await pfSenseService.blockSubnet(subnet);
         db.query("INSERT INTO Network_Rules (type, target, is_scheduled, status) VALUES ('subnet_block', ?, false, 'active')", [subnet]);
         await networkLogger.logAction("BLOCK_ROOM", `Ngắt Internet toàn bộ phòng (Subnet: ${subnet})`, null, req.user?.name || "ADMIN");
         return res.json({ success: true, message: `Thành công chặn toàn bộ truy cập phòng mạng ${subnet}` });
       } catch (err) {
         return res.status(500).json({ success: false, error: err.message });
       }
    });
  },

  unblockRoom: async (req, res) => {
    const { room_id } = req.body;
    if (!room_id) return res.status(400).json({ success: false, message: "Cần chọn phòng" });

    db.query("SELECT subnet FROM Rooms WHERE room_id = ?", [room_id], async (err, results) => {
       if (err || results.length === 0) return res.status(500).json({ success: false, message: "Lỗi nội bộ" });
       const subnet = results[0].subnet;
       if (!subnet) return res.status(400).json({ success: false, message: "Phòng này chưa cấu hình IPv4 Subnet" });

       try {
         await pfSenseService.unblockSubnet(subnet);
         db.query("UPDATE Network_Rules SET status = 'inactive' WHERE target = ? AND type = 'subnet_block' AND status = 'active'", [subnet]);
         await networkLogger.logAction("UNBLOCK_ROOM", `Mở Internet lại cho phòng (Subnet: ${subnet})`, null, req.user?.name || "ADMIN");
         return res.json({ success: true, message: `Oki! Đã mở mạng lại cho phòng ${subnet}` });
       } catch (err) {
         return res.status(500).json({ success: false, error: err.message });
       }
    });
  },

  // body: { type: 'device_block'|'domain_block', target, start_time: 'HH:mm:ss', end_time: 'HH:mm:ss' }
  scheduleBlock: async (req, res) => {
    let { type, target, start_time, end_time } = req.body;
    if (!type || !target || !start_time || !end_time) {
      return res.status(400).json({ success: false, message: "Cung cấp đầy đủ loại, đối tượng, thời gian bắt đầu và kết thúc" });
    }

    // Fix lỗi MySQL: "Incorrect datetime value". Format hh:mm sang YYYY-MM-DD HH:mm:00
    const today = new Date().toISOString().split('T')[0];
    if (start_time.length <= 5) start_time = `${today} ${start_time}:00`;
    if (end_time.length <= 5) end_time = `${today} ${end_time}:00`;

    const sql = `INSERT INTO Network_Rules (type, target, is_scheduled, start_time, end_time, status) VALUES (?, ?, true, ?, ?, 'active')`;
    db.query(sql, [type, target, start_time, end_time], async (err, result) => {
      if (err) return res.status(500).json({ success: false, error: err.message });
      await networkLogger.logAction("SCHEDULE_BLOCK", `Lên lịch chặn mạng: ${type} cho ${target} từ ${start_time} đến ${end_time}`, type === 'device_block' ? target : null, req.user?.name || "ADMIN");
      return res.json({ success: true, message: "Đã lên theo lịch trình mới, Cron job sẽ tự động thực thi" });
    });
  },

  addSecurityLog: async (userId, email, ip, userAgent, actionStr) => {
    // Log vào bảng Network_Logs qua helper đã tạo
    await networkLogger.logAction(
      (actionStr || "SECURITY_EVENT").toUpperCase(),
      `Auth Event: ${actionStr} - Email: ${email} - UserAgent: ${userAgent}`,
      ip,
      email || `User_${userId || 'Unknown'}`
    ).catch(e => console.error("Error logging security event:", e));
  },

  getSecurityLogs: (req, res) => {
    const limit = parseInt(req.query.limit) || 30;
    db.query("SELECT * FROM Network_Logs ORDER BY created_at DESC LIMIT ?", [limit], (err, results) => {
      if (err) return res.status(500).json({ success: false, error: err.message });
      res.json(results);
    });
  },

  getSecurityStats: (req, res) => {
    const sql = `
      SELECT 
        SUM(CASE WHEN action = 'LOGIN_SUCCESS' THEN 1 ELSE 0 END) as login_success,
        SUM(CASE WHEN action = 'LOGIN_FAILED' THEN 1 ELSE 0 END) as login_failed,
        COUNT(DISTINCT ip_address) as unique_ips,
        COUNT(DISTINCT user_name) as unique_users
      FROM Network_Logs 
      WHERE created_at >= NOW() - INTERVAL 1 DAY
    `;
    db.query(sql, (err, results) => {
      if (err) return res.status(500).json({ success: false, error: err.message });
      res.json(results[0] || {});
    });
  }
};

module.exports = networkController;
