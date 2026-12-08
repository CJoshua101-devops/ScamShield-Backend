const express = require("express");
const router = express.Router();

const {
  createScamReport,
  getMyScamReports,
} = require("../controller/scamReportController");

const {
  protect,
} = require("../middleware/authMiddleware");

// Submit a scam report
router.post("/", protect, createScamReport);

// Get the logged-in user's scam reports
router.get("/my-reports", protect, getMyScamReports);

module.exports = router;