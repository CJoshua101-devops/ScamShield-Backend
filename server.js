// ============================================
// SCAMSHIELD - BACKEND SERVER
// LOCAL DEVELOPMENT + RENDER
// ============================================

// 1. LOAD ENVIRONMENT VARIABLES
require("dotenv").config();

// 2. IMPORT DEPENDENCIES
const express = require("express");
const cors = require("cors");

// 3. IMPORT DATABASE CONNECTIONS
const connectDB = require("./config/mongodb");
const prisma = require("./config/prisma");

// 4. IMPORT ROUTES
const authRoutes = require("./route/authRoutes");
const scamRoutes = require("./route/scamRoutes");
const supportRoutes = require("./route/supportRoutes");
const scamReportRoutes = require("./route/scamReportRoutes");
const learningRoutes = require("./route/learningRoutes");

// 5. INITIALIZE EXPRESS
const app = express();

// 6. MIDDLEWARE
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 7. ROOT TEST ROUTE
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to ScamShield API",
    status: "Server is running successfully",
  });
});

// 8. API ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/scam", scamRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/scam-reports", scamReportRoutes);
app.use("/api/learning", learningRoutes);

// 9. UNKNOWN ROUTES
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// 10. ERROR HANDLER
app.use((error, req, res, next) => {
  console.error("SERVER ERROR:", error);

  if (res.headersSent) {
    return next(error);
  }

  res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

// 11. SERVER STARTUP
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect MongoDB
    await connectDB();
    console.log("MongoDB connected successfully");

    // Connect PostgreSQL through Prisma
    await prisma.$connect();
    console.log("PostgreSQL connected successfully");

    // Start server only after both connections succeed
    app.listen(PORT, () => {
      console.log("====================================");
      console.log("SCAMSHIELD BACKEND STARTED");
      console.log(`Server running on port ${PORT}`);
      console.log(`Local URL: http://localhost:${PORT}`);
      console.log("====================================");
    });
  } catch (error) {
    console.error("DATABASE OR SERVER STARTUP FAILED:");
    console.error(error);

    await prisma.$disconnect().catch(() => {});

    process.exit(1);
  }
};

// 12. START APPLICATION
if (require.main === module) {
  startServer();
}

// Export application
module.exports = app;