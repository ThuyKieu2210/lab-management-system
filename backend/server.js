require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const morgan = require("morgan");

const app = express();

app.use(helmet());

const allowedOrigins = (
  process.env.ALLOWED_ORIGIN || "http://localhost:5173"
).split(",");
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin && process.env.NODE_ENV === "development")
        return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`CORS blocked: ${origin}`));
    },
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "x-mock-ip"],
    credentials: true,
  }),
);

const loginLimiter = rateLimit({
  windowMs: parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.LOGIN_RATE_LIMIT_MAX) || 10,
  message: { message: "Quá nhiều lần thử — thử lại sau 15 phút" },
  standardHeaders: true,
  legacyHeaders: false,
});
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { message: "Quá nhiều request" },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use("/api/", globalLimiter);
app.use("/api/auth/login", loginLimiter);

// Kích hoạt mô phỏng Block Mạng
const networkMiddleware = require("./middleware/networkMiddleware");
app.use("/api", networkMiddleware);

app.use(
  process.env.NODE_ENV === "production" ? morgan("combined") : morgan("dev"),
);
app.use(express.json({ limit: "10kb" }));

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/rooms", require("./routes/roomRoutes"));
app.use("/api/devices", require("./routes/deviceRoutes"));
app.use("/api/bookings", require("./routes/bookingRoutes"));
app.use("/api/reports", require("./routes/reportRoutes"));
app.use("/api/dashboard", require("./routes/dashboardRoutes"));
app.use("/api/network", require("./routes/networkRoutes")); // ← MỚI
app.use("/api/ip-pool", require("./routes/ipPoolRoutes"));

app.get("/health", (req, res) =>
  res.json({ status: "ok", timestamp: new Date().toISOString() }),
);
app.use((req, res) =>
  res.status(404).json({ message: `${req.method} ${req.path} không tồn tại` }),
);
app.use((err, req, res, next) => {
  console.error("[ERROR]", err.message);
  res
    .status(err.status || 500)
    .json({
      message:
        process.env.NODE_ENV === "production" ? "Lỗi server" : err.message,
    });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server on port ${PORT}`);
  // Khởi chạy cron job mạng
  const { initCronJobs } = require("./services/cronJobs");
  initCronJobs();
});
