const bcrypt = require("bcryptjs")
const db = require("./config/database")

async function reset() {
  const hashed = await bcrypt.hash("123456", 10)
  db.query(
    "UPDATE Users SET password = ? WHERE email IN ('admin@lab.com','lecturer@lab.com','student@lab.com')",
    [hashed],
    (err, result) => {
      if (err) console.log("Lỗi:", err)
      else console.log("✅ Reset password thành công! Rows affected:", result.affectedRows)
      process.exit()
    }
  )
}

reset()