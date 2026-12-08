const prisma = require("../config/prisma");

// Submit a scam report
const createScamReport = async (req, res) => {
  try {
    const {
      category,
      suspiciousItem,
      description,
      contactEmail,
    } = req.body;

    // Validate required fields
    if (
      !category ||
      !suspiciousItem ||
      !description
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide category, suspicious item and description",
      });
    }

    // Validate field types and empty spaces
    if (
      typeof category !== "string" ||
      typeof suspiciousItem !== "string" ||
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid report information provided",
      });
    }

    if (
      !category.trim() ||
      !suspiciousItem.trim() ||
      !description.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Report fields cannot be empty",
      });
    }

    // Create report in PostgreSQL
    const report = await prisma.scamReport.create({
      data: {
        userId: req.user.id,
        category: category.trim(),
        suspiciousItem: suspiciousItem.trim(),
        description: description.trim(),
        contactEmail: contactEmail?.trim() || null,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Scam report submitted successfully",
      report,
    });
  } catch (error) {
    console.error("Create scam report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit scam report",
    });
  }
};

// Get reports submitted by the logged-in user
const getMyScamReports = async (req, res) => {
  try {
    const reports = await prisma.scamReport.findMany({
      where: {
        userId: req.user.id,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: reports.length,
      reports,
    });
  } catch (error) {
    console.error("Get scam reports error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve scam reports",
    });
  }
};

module.exports = {
  createScamReport,
  getMyScamReports,
};