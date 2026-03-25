const db=require("../config/database")

const Report={

    getAll:(callback)=>{
        db.query("SELECT * FROM DeviceReports",callback)
    },

    create:(report,callback)=>{
        const sql=`
        INSERT INTO DeviceReports (device_id,user_id,description,status)
        VALUES (?,?,?,?)
        `
        db.query(sql,
            [report.device_id,report.user_id,report.description,report.status],
            callback
        )
    }

}

module.exports=Report