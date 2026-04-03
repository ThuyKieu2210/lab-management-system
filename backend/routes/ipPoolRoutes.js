const express = require("express");
const router = express.Router();

const ipPoolController = require("../controllers/ipPoolController");

// /api/ip-pool/check
router.get("/check", ipPoolController.checkDuplicateIp);

// /api/ip-pool/list
router.get("/list", ipPoolController.getIpPoolByRoom);

// /api/ip-pool/assign
router.post("/assign", ipPoolController.assignIp);

// /api/ip-pool/release
router.post("/release", ipPoolController.releaseIp);

module.exports = router;
