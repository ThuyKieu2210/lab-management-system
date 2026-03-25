const express = require("express")
const router  = express.Router()
const { getDevices, createDevice, updateDevice, deleteDevice } = require("../controllers/deviceController")
const { verifyToken, isAdmin } = require("../middleware/authMiddleware")

router.get("/",            verifyToken, getDevices)
router.post("/",           verifyToken, isAdmin, createDevice)
router.put("/:id",         verifyToken, isAdmin, updateDevice)
router.delete("/:id",      verifyToken, isAdmin, deleteDevice)

module.exports = router