const prisma = require("../config/prisma");

// GET LEARNING PROGRESS
const getLearningProgress = async (req, res) => {
  try {
    const userId = Number(req.user.id);

    const progress = await prisma.learningProgress.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    });

    res.status(200).json({
      success: true,
      count: progress.length,
      progress,
    });
  } catch (error) {
    console.error("Get learning progress error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve learning progress",
    });
  }
};

// CREATE OR UPDATE LEARNING PROGRESS
const updateLearningProgress = async (req, res) => {
  try {
    const userId = Number(req.user.id);

    const {
      courseKey,
      courseTitle,
      completedLessons,
      totalLessons,
    } = req.body;

    if (
      !courseKey ||
      !courseTitle ||
      !Number.isInteger(completedLessons) ||
      !Number.isInteger(totalLessons) ||
      totalLessons <= 0 ||
      completedLessons < 0 ||
      completedLessons > totalLessons
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid course details and lesson counts",
      });
    }

    const completed = completedLessons === totalLessons;

    const progress = await prisma.learningProgress.upsert({
      where: {
        userId_courseKey: {
          userId,
          courseKey,
        },
      },
      update: {
        courseTitle,
        completedLessons,
        totalLessons,
        completed,
        completedAt: completed ? new Date() : null,
      },
      create: {
        userId,
        courseKey,
        courseTitle,
        completedLessons,
        totalLessons,
        completed,
        completedAt: completed ? new Date() : null,
      },
    });

    res.status(200).json({
      success: true,
      message: "Learning progress updated successfully",
      progress,
    });
  } catch (error) {
    console.error("Update learning progress error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update learning progress",
    });
  }
};

module.exports = {
  getLearningProgress,
  updateLearningProgress,
};