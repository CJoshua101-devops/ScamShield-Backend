const prisma = require('../config/prisma');
const bcrypt = require('bcryptjs');
const generateToken = require('../utils/generateToken');
const crypto = require('crypto');
const sendEmail = require('../utils/sendEmail');

// ==========================================
// HELPER: EMAIL VALIDATION
// ==========================================
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// ==========================================
// HELPER: NORMALIZE EMAIL
// ==========================================
const normalizeEmail = (email) => {
  return email.trim().toLowerCase();
};

// ==========================================
// REGISTER USER
// ==========================================
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    // Validate required fields
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email and password.'
      });
    }

    const normalizedEmail = normalizeEmail(email);

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters.'
      });
    }

    // Check existing user
    const existingUser = await prisma.user.findUnique({
      where: {
        email: normalizedEmail
      }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered.'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword
      }
    });

    // Generate JWT
    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('REGISTRATION ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Registration failed.'
    });
  }
};


// ==========================================
// LOGIN USER
// ==========================================
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    // Validate input
    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password.'
      });
    }

    const normalizedEmail = normalizeEmail(email);

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: {
        email: normalizedEmail
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // Generate JWT
    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('LOGIN ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Login failed.'
    });
  }
};


// ==========================================
// FORGOT PASSWORD
// ==========================================
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body || {};

    // Validate email
    if (
      typeof email !== 'string' ||
      !email.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your email address.'
      });
    }

    const normalizedEmail = normalizeEmail(email);

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    // Check frontend URL configuration
    if (!process.env.FRONTEND_URL) {
      throw new Error('FRONTEND_URL is missing from .env');
    }

    // Find user in PostgreSQL
    const user = await prisma.user.findUnique({
      where: {
        email: normalizedEmail
      }
    });

    // Do not reveal whether account exists
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If your account exists, a password reset email will be sent.'
      });
    }

    // Generate secure random token
    const resetToken = crypto.randomBytes(32).toString('hex');

    // Hash token before saving
    const hashedToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    // Token expires in 15 minutes
    const resetExpires = new Date(
      Date.now() + 15 * 60 * 1000
    );

    // Build reset URL
    const resetUrl = new URL(
      '/reset-password',
      process.env.FRONTEND_URL
    );

    resetUrl.searchParams.set('token', resetToken);

    // Save hashed token in PostgreSQL
    await prisma.user.update({
      where: {
        id: user.id
      },
      data: {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: resetExpires
      }
    });

    try {
      // Send reset email
      await sendEmail({
        to: user.email,
        subject: 'ScamShield Password Reset',
        text: `
You requested a password reset for your ScamShield account.

Use the link below to reset your password:

${resetUrl.toString()}

This link expires in 15 minutes.

If you did not request this, ignore this email.
        `,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 25px;">
            <h2>ScamShield Password Reset</h2>

            <p>You requested a password reset for your account.</p>

            <p>Click the button below to create a new password.</p>

            <a
              href="${resetUrl.toString()}"
              style="
                display: inline-block;
                padding: 12px 24px;
                background: #635bff;
                color: white;
                text-decoration: none;
                border-radius: 6px;
              "
            >
              Reset Password
            </a>

            <p>This link expires in 15 minutes.</p>

            <p>If you did not request this, please ignore this email.</p>

            <p>ScamShield Support Team</p>
          </div>
        `
      });

    } catch (emailError) {

      // Remove unusable reset token if email delivery fails
      await prisma.user.update({
        where: {
          id: user.id
        },
        data: {
          resetPasswordToken: null,
          resetPasswordExpires: null
        }
      });

      throw emailError;
    }

    return res.status(200).json({
      success: true,
      message: 'If your account exists, a password reset email will be sent.'
    });

  } catch (error) {
    console.error('FORGOT PASSWORD ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to process password reset request.'
    });
  }
};


// ==========================================
// RESET PASSWORD
// ==========================================
exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body || {};

    // Validate required fields
    if (
      typeof token !== 'string' ||
      !token.trim() ||
      typeof newPassword !== 'string' ||
      !newPassword
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid token and new password.'
      });
    }

    // Validate password length
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters.'
      });
    }

    // Hash incoming reset token
    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    // Find user with valid, unexpired token
    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: {
          gt: new Date()
        }
      }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired password reset token.'
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(
      newPassword,
      12
    );

    // Update password and invalidate reset token
    await prisma.user.update({
      where: {
        id: user.id
      },
      data: {
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpires: null
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset successful. Please log in.'
    });

  } catch (error) {
    console.error('RESET PASSWORD ERROR:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to reset password.'
    });
  }
};