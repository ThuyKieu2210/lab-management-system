require('dotenv').config();
const db = require('./config/database');

db.query("UPDATE Network_Rules SET status = 'inactive'", (err) => {
    if (err) console.error("Lỗi:", err);
    else console.log("✅ Đã dọn sạch (inactive) toàn bộ các luật cấm mạng trong DB!");
    process.exit(0);
});
