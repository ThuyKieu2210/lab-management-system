const express = require("express")
const router  = express.Router()
const { getMyReports, getAllReports, createReport, updateReport } = require("../controllers/reportController")
const { verifyToken, isAdmin } = require("../middleware/authMiddleware")

router.get("/",     verifyToken, getMyReports)
router.get("/all",  verifyToken, isAdmin, getAllReports)
router.post("/",    verifyToken, createReport)
router.put("/:id",  verifyToken, isAdmin, updateReport)

module.exports = router
 