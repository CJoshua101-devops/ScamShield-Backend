// ============================================
// SCAMSHIELD - BACKEND SERVER
// ============================================

// 1. LOAD ENVIRONMENT VARIABLES
require("dotenv").config();

// 2. IMPORT DEPENDENCIES
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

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

// 6. MIDDLEWARE CONFIGURATION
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

// 8. AUTHENTICATION ROUTES
app.use("/api/auth", authRoutes);

// 9. SCAM DETECTION ROUTES
app.use("/api/scam", scamRoutes);

// 10. CUSTOMER SUPPORT ROUTES
app.use("/api/support", supportRoutes);

// 11. SCAM REPORT ROUTES
app.use("/api/scam-reports", scamReportRoutes);

// 12. LEARNING PROGRESS ROUTES
app.use("/api/learning", learningRoutes);

// 12. HANDLE UNKNOWN ROUTES
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// 13. SERVER PORT
const PORT = process.env.PORT || 5000;

// 14. START SERVER AND CONNECT DATABASES
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();
    console.log("MongoDB connected successfully");

    // TEMPORARY: Test PostgreSQL directly
     const testPool = new Pool({
        connectionString: process.env.DATABASE_URL,
      });

      try {
        const result = await testPool.query("SELECT NOW() AS db_time");
        console.log("DIRECT POSTGRESQL QUERY SUCCESS:", result.rows[0]);
      } catch (error) {
        console.error(
          "POSTGRESQL_DIAGNOSTIC:",
           JSON.stringify({
            message: error.message,
            code: error.code,
            address: error.address,
            port: error.port,
            syscall: error.syscall,
            cause: error.cause?.message,
           causeCode: error.cause?.code,
        })
      );
      } finally {
        await testPool.end();
      }

      // Connect to PostgreSQL through Prisma
      await prisma.$connect();
      console.log("PostgreSQL connected successfully");

    // Start Express server
    app.listen(PORT, () => {
      console.log("====================================");
      console.log("SCAMSHIELD BACKEND STARTED");
      console.log(`Server running on port ${PORT}`);
      console.log(`Local URL: http://localhost:${PORT}`);
      console.log("====================================");
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);

    // Close Prisma connection if startup fails
    await prisma.$disconnect().catch(() => {});

    process.exit(1);
  }
};

// 15. RUN APPLICATION
startServer();