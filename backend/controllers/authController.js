require("dotenv").config();
const db = require("../config/database");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { blacklistToken } = require("../middleware/authMiddleware");
const { addSecurityLog } = require("./networkController");

const SECRET_KEY = process.env.JWT_SECRET;

// Lấy IP thật của client (hỗ trợ proxy/nginx)
const getClientIP = (req) =>
  req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
  req.headers["x-real-ip"] ||
  req.connection?.remoteAddress ||
  req.ip ||
  "unknown";

exports.login = (req, res) => {
  const { email, password } = req.body;
  const clientIP = getClientIP(req);
  const userAgent = req.headers["user-agent"];

  if (!email || !password)
    return res.status(400).json({ message: "Vui lòng nhập email và mật khẩu" });

  const cleanEmail = String(email).trim().toLowerCase();

  db.query(
    "SELECT * FROM Users WHERE email = ?",
    [cleanEmail],
    async (err, result) => {
      if (err) {
        console.error("[LOGIN ERROR]", err.message);
        return res.status(500).json({ message: "Lỗi server" });
      }

      if (result.length === 0) {
        // Log thất bại — email không tồn tại
        addSecurityLog(null, cleanEmail, clientIP, userAgent, "login_failed");
        return res
          .status(401)
          .json({ message: "Email hoặc mật khẩu không đúng" });
      }

      const user = result[0];
      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        // Log thất bại — sai mật khẩu
        addSecurityLog(
          user.user_id,
          cleanEmail,
          clientIP,
          userAgent,
          "login_failed",
        );
        return res
          .status(401)
          .json({ message: "Email hoặc mật khẩu không đúng" });
      }

      const token = jwt.sign(
        { id: user.user_id, role: user.role },
        SECRET_KEY,
        { expiresIn: "8h" },
      );

      // Log thành công
      addSecurityLog(
        user.user_id,
        cleanEmail,
        clientIP,
        userAgent,
        "login_success",
      );
      console.log(`[AUTH] Login: ${cleanEmail} from ${clientIP}`);

      res.json({
        message: "Đăng nhập thành công",
        token,
        user: {
          id: user.user_id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
        },
      });
    },
  );
};

exports.register = async (req, res) => {
  const { name, email, password, role = "student", phone } = req.body;

  if (!name || !email || !password)
    return res.status(400).json({ message: "Vui lòng nhập đầy đủ thông tin" });

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email))
    return res.status(400).json({ message: "Email không hợp lệ" });

  if (password.length < 6)
    return res
      .status(400)
      .json({ message: "Mật khẩu phải có ít nhất 6 ký tự" });

  const allowedRoles = ["lecturer", "student"];
  const safeRole = allowedRoles.includes(role) ? role : "student";

  try {
    const hashed = await bcrypt.hash(password, 12);
    db.query(
      "INSERT INTO Users (name, email, password, role, phone) VALUES (?,?,?,?,?)",
      [
        name.trim(),
        email.trim().toLowerCase(),
        hashed,
        safeRole,
        phone || null,
      ],
      (err, result) => {
        if (err) {
          if (err.code === "ER_DUP_ENTRY")
            return res.status(400).json({ message: "Email đã được sử dụng" });
          return res.status(500).json({ message: "Lỗi server" });
        }
        res.json({ message: "Đăng ký thành công" });
      },
    );
  } catch {
    res.status(500).json({ message: "Lỗi server" });
  }
};

exports.logout = (req, res) => {
  const token = req.token;
  const clientIP = getClientIP(req);
  const userAgent = req.headers["user-agent"];

  if (token) {
    blacklistToken(token);
    addSecurityLog(
      req.user.id,
      req.user.email || "",
      clientIP,
      userAgent,
      "logout",
    );
    console.log(`[AUTH] Logout: user_id=${req.user.id} from ${clientIP}`);
  }
  res.json({ message: "Đăng xuất thành công" });
};
