const db = require("../config/database")

const Booking={

    getAll:(callback)=>{
        db.query("SELECT * FROM Bookings",callback)
    },

    create:(booking,callback)=>{
        const sql=`
        INSERT INTO Bookings (user_id,room_id,booking_date,start_time,end_time,status)
        VALUES (?,?,?,?,?,?)
        `
        db.query(sql,
            [
                booking.user_id,
                booking.room_id,
                booking.booking_date,
                booking.start_time,
                booking.end_time,
                booking.status
            ],
            callback
        )
    }

}

module.exports=Booking