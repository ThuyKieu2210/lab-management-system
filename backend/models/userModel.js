const db = require("../config/database")

const User = {

    getAll: (callback)=>{
        db.query("SELECT * FROM Users",callback)
    },

    create: (user,callback)=>{
        const sql = `
        INSERT INTO Users (name,email,password,role,phone)
        VALUES (?,?,?,?,?)
        `
        db.query(sql,
            [user.name,user.email,user.password,user.role,user.phone],
            callback
        )
    },

    delete: (id,callback)=>{
        db.query("DELETE FROM Users WHERE user_id=?", [id], callback)
    }

}

module.exports = User