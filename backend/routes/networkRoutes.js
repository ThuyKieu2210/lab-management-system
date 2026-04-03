const express = require("express");
const router = express.Router();

const networkController = require("../controllers/networkController");

router.get("/test-pfsense", networkController.testPfSense);

router.get("/ping/all", networkController.pingAll);
router.get("/ping", networkController.pingDevice);

router.post("/block-device", networkController.blockDevice);
router.post("/unblock-device", networkController.unblockDevice);

router.post("/block-web", networkController.blockWeb);
router.post("/unblock-web", networkController.unblockWeb);

router.post("/block-room", networkController.blockRoom);
router.post("/unblock-room", networkController.unblockRoom);

router.post("/schedule-block", networkController.scheduleBlock);

router.get("/security/logs", networkController.getSecurityLogs);
router.get("/security/stats", networkController.getSecurityStats);

module.exports = router;
