const db = require("../config/database")

const Room = {

    getAll: (callback)=>{
        db.query("SELECT * FROM Rooms", callback)
    },

    getById: (id,callback)=>{
        db.query("SELECT * FROM Rooms WHERE room_id=?", [id], callback)
    },

    create: (room,callback)=>{
        const sql = `
        INSERT INTO Rooms (room_name, capacity, location, status)
        VALUES (?, ?, ?, ?)
        `
        db.query(sql,
            [room.room_name, room.capacity, room.location, room.status],
            callback
        )
    },

    update: (id,room,callback)=>{
        const sql = `
        UPDATE Rooms
        SET room_name=?, capacity=?, location=?, status=?
        WHERE room_id=?
        `
        db.query(sql,
            [room.room_name, room.capacity, room.location, room.status, id],
            callback
        )
    },

    delete: (id,callback)=>{
        db.query("DELETE FROM Rooms WHERE room_id=?", [id], callback)
    }

}

module.exports = Room