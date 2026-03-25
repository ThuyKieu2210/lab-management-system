const db = require("../config/database");
const bcrypt = require("bcryptjs");

exports.getUsers = (req, res) => {
  db.query(
    "SELECT user_id AS id, name, email, role, phone, created_at FROM Users ORDER BY created_at DESC",
    (err, result) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      res.json(result);
    },
  );
};

exports.createUser = async (req, res) => {
  const { name, email, password, role = "student", phone } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ message: "Thiếu thông tin bắt buộc" });

  try {
    const hashed = await bcrypt.hash(password, 10);
    db.query(
      "INSERT INTO Users (name, email, password, role, phone) VALUES (?,?,?,?,?)",
      [name, email, hashed, role, phone || null],
      (err, result) => {
        if (err) {
          if (err.code === "ER_DUP_ENTRY")
            return res.status(400).json({ message: "Email đã tồn tại" });
          return res.status(500).json({ message: "Lỗi server" });
        }
        res.json({ message: "Tạo người dùng thành công", id: result.insertId });
      },
    );
  } catch {
    res.status(500).json({ message: "Lỗi server" });
  }
};

exports.updateUser = async (req, res) => {
  const { id } = req.params;
  const requesterId = req.user.id;

  // Không cho Admin tự sửa role của chính mình thành non-admin
  if (parseInt(id) === requesterId && req.body.role !== "admin")
    return res
      .status(400)
      .json({ message: "Không thể thay đổi vai trò của chính mình" });

  const { name, email, role, phone, password } = req.body;
  try {
    let sql, params;
    if (password) {
      const hashed = await bcrypt.hash(password, 10);
      sql =
        "UPDATE Users SET name=?, email=?, role=?, phone=?, password=? WHERE user_id=?";
      params = [name, email, role, phone || null, hashed, id];
    } else {
      sql = "UPDATE Users SET name=?, email=?, role=?, phone=? WHERE user_id=?";
      params = [name, email, role, phone || null, id];
    }
    db.query(sql, params, (err) => {
      if (err) return res.status(500).json({ message: "Lỗi server" });
      res.json({ message: "Cập nhật thành công" });
    });
  } catch {
    res.status(500).json({ message: "Lỗi server" });
  }
};

exports.deleteUser = (req, res) => {
  const { id } = req.params;
  const requesterId = req.user.id;

  // Không cho tự xóa chính mình
  if (parseInt(id) === requesterId)
    return res
      .status(400)
      .json({ message: "Không thể xóa tài khoản của chính mình" });

  db.query("DELETE FROM Users WHERE user_id = ?", [id], (err) => {
    if (err) return res.status(500).json({ message: "Lỗi server" });
    res.json({ message: "Đã xóa người dùng" });
  });
};
