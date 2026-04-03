const cron = require("node-cron");
const db = require("../config/database");
const pfSenseService = require("./pfSenseService");
const networkLogger = require("./networkLogger");

/**
 * Chạy mỗi phút để kiểm tra lịch hẹn từ Network_Rules
 */
function initCronJobs() {
  console.log("✅ Khởi tạo cron scheduler cho mạng...");

  cron.schedule("* * * * *", async () => {
    const now = new Date();
    // Chuyển current time về dạng String HH:mm:ss giống trong DB TIME format
    const currentTime = now.toTimeString().split(' ')[0]; 

    // Lấy các rule CÓ HẸN, ĐANG ACTIVE và thuộc tính end_time đã hết hạn
    // hoặc start_time tới giờ nhưng chưa execute (logic này áp dụng rule động).
    // Tuy nhiên, để đơn giản, có thể truy vấn mọi Rules type 'is_scheduled' = true
    const sql = `SELECT * FROM Network_Rules WHERE is_scheduled = 1 AND status = 'active'`;

    db.query(sql, async (err, rules) => {
      if (err) {
        console.error("Cron error querying rules:", err);
        return;
      }
      if (!rules || rules.length === 0) return;

      for (let rule of rules) {
        const { rule_id, type, target, start_time, end_time } = rule;
        
        // start_time và end_time trong DB là kiểu DATETIME, nên khi query lên nó là Date object.
        if (start_time && end_time) {
          // Lưu ý: node-cron chạy mỗi phút. Date() comparison chạy hoàn hảo.
          if (now >= start_time && now < end_time) {
            console.log(`[CRON] Đang áp dụng lịch block cho ${target}`);
            try {
              if (type === 'device_block') {
                await pfSenseService.blockIp(target);
              } else if (type === 'domain_block') {
                await pfSenseService.blockDomain(target);
              } else if (type === 'subnet_block') {
                await pfSenseService.blockSubnet(target);
              }
            } catch (e) {
               console.error(`Cron block error for target ${target}: `, e.message);
            }
          } 
          // Đã QUÁ thời hạn kết thúc (end_time) => Xóa rule và unblock
          else if (now >= end_time) {
            console.log(`[CRON] Hết thời hạn block, Unblock cho ${target}`);
            try {
              if (type === 'device_block') {
                await pfSenseService.unblockIp(target);
              } else if (type === 'domain_block') {
                await pfSenseService.unblockDomain(target);
              } else if (type === 'subnet_block') {
                await pfSenseService.unblockSubnet(target);
              }
              
              // Cập nhật lại vào DB: rule này đã inactive
              db.query(`UPDATE Network_Rules SET status = 'inactive' WHERE rule_id = ?`, [rule_id]);
              await networkLogger.logAction(
                "SCHEDULE_EXPIRED", 
                `Tự động Unblock (Hết giờ) cho ${type}`, 
                type === 'device_block' ? target : null, 
                "SYSTEM:CRON"
              );
            } catch (e) {
              console.error(`Cron unblock error for target ${target}: `, e.message);
            }
          }
        }
      }
    }); // end db.query
  }); // end cron.schedule
} // end initCronJobs

module.exports = { initCronJobs };
