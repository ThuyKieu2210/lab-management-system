const express = require("express");
const router = express.Router();
const {
  getMyBookings,
  getAllBookings,
  createBooking,
  updateBooking,
  deleteBooking,
} = require("../controllers/bookingController");
const {
  verifyToken,
  isAdmin,
  isAdminOrLecturer,
} = require("../middleware/authMiddleware");

router.get("/", verifyToken, getMyBookings); // user lấy của mình
router.get("/all", verifyToken, isAdmin, getAllBookings); // admin lấy tất cả
router.post("/", verifyToken, isAdminOrLecturer, createBooking);
router.put("/:id", verifyToken, isAdmin, updateBooking);
router.delete("/:id", verifyToken, deleteBooking);

module.exports = router;
