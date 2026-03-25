const db = require("../config/database")

const Device = {

    getAll:(callback)=>{
        db.query("SELECT * FROM Devices",callback)
    },

    create:(device,callback)=>{
        const sql=`
        INSERT INTO Devices (device_name,device_type,room_id,status)
        VALUES (?,?,?,?)
        `
        db.query(sql,
            [device.device_name,device.device_type,device.room_id,device.status],
            callback
        )
    },

    delete:(id,callback)=>{
        db.query("DELETE FROM Devices WHERE device_id=?", [id], callback)
    }

}

module.exports = Device