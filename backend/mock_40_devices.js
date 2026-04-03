require('dotenv').config({path: './.env'});
const db = require('./config/database');

db.query("SELECT room_id FROM Rooms ORDER BY room_id LIMIT 2", (err, rooms) => {
    if (!rooms || rooms.length === 0) { console.error("Chưa có phòng nào"); process.exit(); }
    const r1 = rooms[0].room_id;
    const r2 = rooms[1] ? rooms[1].room_id : r1;
    
    // Xóa bớt các máy rác hoặc cũ
    db.query("DELETE FROM Devices WHERE device_name LIKE 'PC-%'", () => {
        const values = [];
        for(let i=10; i<=49; i++) {
            const pcNumber = i - 9;
            const name = `PC-${String(pcNumber).padStart(2, '0')}`;
            const ip = `192.168.1.${i}`;
            const roomId = pcNumber <= 20 ? r1 : r2; // Chia đều ra 2 phòng
            const mac = `02:AA:BB:CC:DD:${String(pcNumber).padStart(2, '0')}`;
            values.push([name, 'Computer', roomId, 'working', ip, mac]);
        }
        db.query("INSERT INTO Devices (device_name, device_type, room_id, status, ip_address, mac_address) VALUES ?", [values], (err) => {
            if(err) console.error(err);
            else console.log("✅ Thành công tạo 40 thiết bị mô phỏng (IP 192.168.1.10 - 192.168.1.49)!");
            process.exit();
        });
    });
});
