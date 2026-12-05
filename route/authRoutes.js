const express = require('express');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Import authentication controllers
const {
    register,
    login,
    forgotPassword,
    resetPassword
} = require('../controller/authController');

// ==================================
// PUBLIC AUTHENTICATION ROUTES
// ==================================

// Register user
router.post('/register', register);

// Login user
router.post('/login', login);

// Forgot password
router.post('/forgot-password', forgotPassword);

// Reset password
router.post('/reset-password', resetPassword);


// ==================================
// PROTECTED USER ROUTES
// ==================================

router.get('/me', protect, (req, res) => {
    res.status(200).json({
        message: 'Authenticated successfully',
        user: req.user
    });
});


// Export router
module.exports = router;