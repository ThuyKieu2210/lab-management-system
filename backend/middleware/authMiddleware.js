require("dotenv").config();
const jwt = require("jsonwebtoken");

const SECRET_KEY = process.env.JWT_SECRET;

if (!SECRET_KEY || SECRET_KEY.length < 32) {
  console.error(
    "❌ JWT_SECRET không hợp lệ — phải có ít nhất 32 ký tự trong file .env",
  );
  process.exit(1);
}

// Blacklist token đã logout (lưu trong memory)
// Production nên dùng Redis
const tokenBlacklist = new Set();

exports.blacklistToken = (token) => {
  tokenBlacklist.add(token);
  // Tự xóa sau 8h (bằng thời gian hết hạn token)
  setTimeout(() => tokenBlacklist.delete(token), 8 * 60 * 60 * 1000);
};

exports.verifyToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token)
    return res
      .status(401)
      .json({ message: "Không có token — vui lòng đăng nhập" });

  // Kiểm tra token có trong blacklist không
  if (tokenBlacklist.has(token))
    return res
      .status(401)
      .json({ message: "Token đã bị vô hiệu — vui lòng đăng nhập lại" });

  try {
    const decoded = jwt.verify(token, SECRET_KEY);
    req.user = decoded; // { id, role }
    req.token = token; // lưu để dùng khi logout
    next();
  } catch (e) {
    if (e.name === "TokenExpiredError")
      return res
        .status(401)
        .json({
          message: "Phiên đăng nhập đã hết hạn — vui lòng đăng nhập lại",
        });
    return res.status(401).json({ message: "Token không hợp lệ" });
  }
};

exports.isAdmin = (req, res, next) => {
  if (req.user?.role !== "admin")
    return res.status(403).json({ message: "Chỉ Admin mới có quyền này" });
  next();
};

exports.isAdminOrLecturer = (req, res, next) => {
  if (!["admin", "lecturer"].includes(req.user?.role))
    return res.status(403).json({ message: "Không có quyền truy cập" });
  next();
};
