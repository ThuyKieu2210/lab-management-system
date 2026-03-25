const express = require("express");
const router = express.Router();
const { login, register, logout } = require("../controllers/authController");
const { verifyToken } = require("../middleware/authMiddleware");

router.post("/login", login);
router.post("/register", register);
router.post("/logout", verifyToken, logout); // Cần token để blacklist

module.exports = router;
