const db = require("../config/database");
const networkLogger = require("../services/networkLogger");

const ipPoolController = {
  // GET /api/ip-pool/check?ip=192.168.1.1
  checkDuplicateIp: (req, res) => {
    const { ip } = req.query;
    if (!ip) return res.status(400).json({ success: false, message: "Thiếu địa chỉ IP để kiểm tra" });

    db.query("SELECT * FROM Network_IP_Pool WHERE ip_address = ?", [ip], (err, results) => {
      if (err) return res.status(500).json({ success: false, error: err.message });
      
      if (results.length > 0) {
        const ipRecord = results[0];
        if (ipRecord.is_assigned) {
           return res.json({ success: true, isDuplicate: true, message: `IP đã được gán cho thiết bị có ID: ${ipRecord.device_id}`, data: ipRecord });
        } else {
           return res.json({ success: true, isDuplicate: false, message: "IP có trong pool nhưng chưa được cấp (sẵn sàng sử dụng)", data: ipRecord });
        }
      }
      return res.json({ success: true, isDuplicate: false, message: "IP này chưa tồn tại trong Pool" });
    });
  },

  // GET /api/ip-pool/list?room_id=1
  getIpPoolByRoom: (req, res) => {
    const { room_id } = req.query;
    if (!room_id) return res.status(400).json({ success: false, message: "Thiếu room_id" });
    db.query("SELECT * FROM Network_IP_Pool WHERE room_id = ?", [room_id], (err, results) => {
      if (err) return res.status(500).json({ success: false, error: err.message });
      
      // Map kết quả thành array
      const tasks = results.map(ip => {
         return new Promise((resolve) => {
            if (ip.device_id) {
               db.query("SELECT name FROM Devices WHERE id = ? OR device_id = ?", [ip.device_id, ip.device_id], (err2, res2) => {
                  if (!err2 && res2.length > 0) ip.device_name = res2[0].name;
                  resolve(ip);
               });
            } else {
               resolve(ip);
            }
         });
      });
      Promise.all(tasks).then(finalData => res.json(finalData));
    });
  },

  // POST /api/ip-pool/assign
  // body: { ip_address, room_id, device_id } (Nếu có ip_address thì gán chính xác, không thì cấp tự động một IP trống của room đo)
  assignIp: (req, res) => {
    const { ip_address, room_id, device_id } = req.body;
    
    if (!room_id || !device_id) {
       return res.status(400).json({ success: false, message: "Thiếu room_id hoặc device_id" });
    }

    // Nếu User cấp cố định IP
    if (ip_address) {
      db.query("SELECT * FROM Network_IP_Pool WHERE ip_address = ?", [ip_address], (err, results) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        if (results.length === 0) {
           // Insert luôn IP mới vào pool và assign luôn
           const insertSql = `INSERT INTO Network_IP_Pool (ip_address, room_id, device_id, is_assigned) VALUES (?, ?, ?, ?)`;
           db.query(insertSql, [ip_address, room_id, device_id, true], async (err2, result2) => {
              if (err2) return res.status(500).json({ success: false, error: err2.message });
              await networkLogger.logAction("ASSIGN_IP", `Thiết bị ${device_id} được cấp IP mới: ${ip_address}`, ip_address, "SYSTEM");
              return res.json({ success: true, message: "Đã cấp IP thành công", ip: ip_address });
           });
        } else {
           const ipRecord = results[0];
           if (ipRecord.is_assigned) {
             return res.status(400).json({ success: false, message: "IP này đã thuộc về thiết bị khác" });
           } else {
              // Cập nhật record hiện tại
              const updateSql = `UPDATE Network_IP_Pool SET room_id=?, device_id=?, is_assigned=true WHERE ip_id=?`;
              db.query(updateSql, [room_id, device_id, ipRecord.ip_id], async (err3, updateRes) => {
                if (err3) return res.status(500).json({ success: false, error: err3.message });
                await networkLogger.logAction("ASSIGN_IP", `Thiết bị ${device_id} được cấp lại IP trống: ${ip_address}`, ip_address, "SYSTEM");
                return res.json({ success: true, message: "Gán IP tồn đọng thành công", ip: ip_address });
              });
           }
        }
      });
    } else {
       // Cấp tự động IP cho phòng
       db.query("SELECT * FROM Network_IP_Pool WHERE room_id = ? AND is_assigned = false LIMIT 1", [room_id], (err, results) => {
          if (err) return res.status(500).json({ success: false, error: err.message });
          if (results.length === 0) {
             return res.status(404).json({ success: false, message: "Không còn IP trống trong pool cho phòng này" });
          }
          const freeIp = results[0];
          db.query("UPDATE Network_IP_Pool SET device_id=?, is_assigned=true WHERE ip_id=?", [device_id, freeIp.ip_id], async (err4) => {
             if (err4) return res.status(500).json({ success: false, error: err4.message });
             await networkLogger.logAction("ASSIGN_IP_AUTO", `Thiết bị ${device_id} được hệ thống tự động cấp IP: ${freeIp.ip_address}`, freeIp.ip_address, "SYSTEM");
             return res.json({ success: true, message: "Cấp phát IP tự động thành công", ip: freeIp.ip_address });
          });
       });
    }
  },

  // POST /api/ip-pool/release
  // body: { ip_address } or { device_id }
  releaseIp: (req, res) => {
     const { ip_address, device_id } = req.body;
     if (!ip_address && !device_id) {
       return res.status(400).json({ success: false, message: "Cung cấp ip_address hoặc device_id để giải phóng" });
     }

     const sql = ip_address 
        ? "UPDATE Network_IP_Pool SET is_assigned=false, device_id=NULL WHERE ip_address=?"
        : "UPDATE Network_IP_Pool SET is_assigned=false, device_id=NULL WHERE device_id=?";
     
     const params = ip_address ? [ip_address] : [device_id];

     db.query(sql, params, async (err, result) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        if (result.affectedRows === 0) {
           return res.status(404).json({ success: false, message: "Không tìm thấy dữ liệu cấp phát kết hợp" });
        }
        await networkLogger.logAction(
           "RELEASE_IP", 
           `Đã thu hồi IP cho ${ip_address ? 'IP: '+ip_address : 'Device: '+device_id}`, 
           ip_address || null, 
           "SYSTEM"
        );
        return res.json({ success: true, message: "Giải phóng IP thành công" });
     });
  }
};

module.exports = ipPoolController;
