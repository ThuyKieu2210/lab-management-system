
const express = require("express")
const router  = express.Router()
const { getUsers, createUser, updateUser, deleteUser } = require("../controllers/userController")
const { verifyToken, isAdmin } = require("../middleware/authMiddleware")

router.get("/",       verifyToken, isAdmin, getUsers)
router.post("/",      verifyToken, isAdmin, createUser)
router.put("/:id",    verifyToken, isAdmin, updateUser)
router.delete("/:id", verifyToken, isAdmin, deleteUser)

module.exports = router