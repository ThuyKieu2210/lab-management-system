const express = require("express")
const router  = express.Router()
const { getRooms, getRoomById, createRoom, updateRoom, deleteRoom } = require("../controllers/roomController")
const { verifyToken, isAdmin } = require("../middleware/authMiddleware")

router.get("/",       verifyToken, getRooms)
router.get("/:id",    verifyToken, getRoomById)
router.post("/",      verifyToken, isAdmin, createRoom)
router.put("/:id",    verifyToken, isAdmin, updateRoom)
router.delete("/:id", verifyToken, isAdmin, deleteRoom)

module.exports = router