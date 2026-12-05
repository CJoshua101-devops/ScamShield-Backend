const express = require("express");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

const {
  scanContent,
  getScanHistory
} = require("../controller/scamController");

// Protected scam detection endpoint
router.post("/scan", protect, scanContent);

// Protected scan history endpoint
router.get("/history", protect, getScanHistory);

module.exports = router;