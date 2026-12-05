// ==========================================
// SCAMSHIELD - BACKEND SERVER
// ==========================================

// 1. LOAD ENVIRONMENT VARIABLES
require('dotenv').config();

// 2. IMPORT DEPENDENCIES
const express = require('express');
const cors = require('cors');

// 3. IMPORT DATABASE CONNECTIONS
const connectDB = require('./config/mongodb');
const prisma = require('./config/prisma');

// 4. IMPORT ROUTES
const authRoutes = require('./route/authRoutes');
const scamRoutes = require('./route/scamRoutes');
const supportRoutes = require('./route/supportRoutes');

// 5. INITIALIZE EXPRESS
const app = express();

// 6. MIDDLEWARE CONFIGURATION
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 7. ROOT TEST ROUTE
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Welcome to ScamShield API!',
    status: 'Server is running successfully'
  });
});

// 8. AUTHENTICATION ROUTES
app.use('/api/auth', authRoutes);

// 9. SCAM DETECTION ROUTES
app.use('/api/scam', scamRoutes);

// 10. CUSTOMER SUPPORT ROUTES
app.use('/api/support', supportRoutes);


// 9. SERVER PORT
const PORT = process.env.PORT || 5000;

// 10. START SERVER
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();
    console.log('MongoDB connected successfully');

    // Connect to PostgreSQL using Prisma
    await prisma.$connect();
    console.log('PostgreSQL connected successfully');

    // Start Express server
    app.listen(PORT, () => {
      console.log('================================');
      console.log('SCAMSHIELD BACKEND STARTED');
      console.log(`Server running on port ${PORT}`);
      console.log(`Local URL: http://localhost:${PORT}`);
      console.log('================================');
    });

  } catch (error) {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  }
};

// 11. RUN APPLICATION
startServer();