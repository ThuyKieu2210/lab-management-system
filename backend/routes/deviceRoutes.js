const express = require("express")
const router  = express.Router()
const { getDevices, getMyDevice, createDevice, updateDevice, deleteDevice } = require("../controllers/deviceController")
const { verifyToken, isAdmin } = require("../middleware/authMiddleware")

router.get("/my-device",   verifyToken, getMyDevice)
router.get("/",            verifyToken, getDevices)
router.post("/",           verifyToken, isAdmin, createDevice)
router.put("/:id",         verifyToken, isAdmin, updateDevice)
router.delete("/:id",      verifyToken, isAdmin, deleteDevice)

module.exports = router