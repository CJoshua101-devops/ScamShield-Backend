const jwt = require("jsonwebtoken");

// Extract and verify the JWT token
const verifyToken = (req) => {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return null;
  }

  if (!authorization.startsWith("Bearer ")) {
    throw new Error("Invalid authorization header.");
  }

  const token = authorization.split(" ")[1];

  if (!token) {
    throw new Error("Token not provided.");
  }

  return jwt.verify(token, process.env.JWT_SECRET);
};

// PROTECT ROUTES
// Requires a valid JWT token
exports.protect = (req, res, next) => {
  try {
    const decoded = verifyToken(req);

    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: "Not authorized. No token provided.",
      });
    }

    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Not authorized. Invalid or expired token.",
    });
  }
};

// OPTIONAL AUTHENTICATION
// Allows visitors and authenticated users
exports.optionalProtect = (req, res, next) => {
  try {
    const decoded = verifyToken(req);

    req.user = decoded || null;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
}

// ROLE-BASED AUTHORIZATION
// Restricts access to specific user roles

exports.authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action.",
      });
    }

    next();
  };
};


