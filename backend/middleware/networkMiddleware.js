const db = require("../config/database");

module.exports = (req, res, next) => {
   // Bỏ qua login/health/ping hoặc các thao tác admin
   if (
     req.path.includes("/auth/login") || 
     req.path.includes("/health")
   ) {
      return next();
   }

   const clientIp = req.headers["x-mock-ip"] || 
                    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || 
                    req.connection?.remoteAddress || 
                    req.ip || "unknown";

   // Chỉ check các IPs không phải localhost (trừ khi là mock_ip)
   // Admin frontend gửi request, nếu admin ko bị gắn mock_ip, họ vẫn thao tác bình thường
   
   db.query("SELECT * FROM Network_Rules WHERE status = 'active'", (err, rules) => {
      if (err || !rules || rules.length === 0) return next();

      // Chặn theo device
      const isDeviceBlocked = rules.some(r => r.type === 'device_block' && r.target === clientIp);
      if (isDeviceBlocked) {
         return res.status(403).json({ error: "NETWORK_BLOCKED", message: "Hệ thống xác nhận IP này đã bị chặn khỏi Internet." });
      }

      // Chặn theo subnet/phòng
      const isSubnetBlocked = rules.some(r => {
         if (r.type === 'subnet_block' && r.target) {
            // Target format: 192.168.2.0/24
            const parts = r.target.split("/");
            if (parts.length === 2) {
               const prefix = parts[0].split(".").slice(0, 3).join("."); // Lấy 3 octet đầu
               return clientIp.startsWith(prefix + ".");
            }
         }
         return false;
      });

      if (isSubnetBlocked) {
         return res.status(403).json({ error: "NETWORK_BLOCKED", message: "Máy tính trong phòng này hiện đang bị chặn Internet diện rộng." });
      }

      next();
   });
};
