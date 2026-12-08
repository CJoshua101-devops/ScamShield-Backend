const express = require("express");
const router = express.Router();

const {
  getLearningProgress,
  updateLearningProgress,
} = require("../controller/learningController");

const { protect } = require("../middleware/authMiddleware");

// Get the logged-in user's learning progress
router.get("/progress", protect, getLearningProgress);

// Create or update learning progress
router.put("/progress", protect, updateLearningProgress);

module.exports = router;