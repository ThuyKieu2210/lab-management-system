const express = require("express");
const router = express.Router();

const { testPfSense } = require("../controllers/networkController");

router.get("/test-pfsense", testPfSense);

module.exports = router;
