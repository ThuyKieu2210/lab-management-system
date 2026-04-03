const db = require("../config/database");

/**
 * Ghi lại các lịch sử / hành động liên quan đến đường truyền & mạng
 */
const networkLogger = {
  logAction: (action, description, ipAddress = null, userName = null) => {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO Network_Logs (action, description, ip_address, user_name) 
        VALUES (?, ?, ?, ?)
      `;
      db.query(sql, [action, description, ipAddress, userName], (err, result) => {
        if (err) {
          console.error("Lỗi khi ghi Network Log:", err);
          return reject(err);
        }
        resolve(result);
      });
    });
  }
};

module.exports = networkLogger;
