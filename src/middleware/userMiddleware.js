const { body, param, query, validationResult } = require("express-validator");
const userService = require("../services/userService");
const winston = require("winston");
/**
 * User Middleware
 * Contains validation, authorization, and request processing middleware for user operations
 * Works in conjunction with userService and userController
 */

// ===========================================
// VALIDATION MIDDLEWARE
// ===========================================

/**
 * Validate user registration data
 */
const validateUserRegistration = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2, max: 50 })
    .withMessage("Name must be between 2 and 50 characters")
    .matches(/^[\p{L}\s]+$/u)
    .withMessage("Name can only contain letters and spaces"),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail()
    .isLength({ max: 100 })
    .withMessage("Email must not exceed 100 characters"),

  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6, max: 128 })
    .withMessage("Password must be between 6 and 128 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage(
      "Password must contain at least one uppercase letter, one lowercase letter, and one number"
    ),

  body("confirmPassword")
    .notEmpty()
    .withMessage("Password confirmation is required")
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error("Password confirmation does not match password");
      }
      return true;
    }),
];

/**
 * Validate user login data
 */
const validateUserLogin = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail(),

  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 1 })
    .withMessage("Password cannot be empty"),
];

/**
 * Validate user profile update data
 */
const validateProfileUpdate = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Name must be between 2 and 50 characters")
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage("Name can only contain letters and spaces"),

  body("email")
    .optional()
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail()
    .isLength({ max: 100 })
    .withMessage("Email must not exceed 100 characters"),
];

/**
 * Validate password change data
 */
const validatePasswordChange = [
  body("currentPassword")
    .notEmpty()
    .withMessage("Current password is required"),

  body("newPassword")
    .notEmpty()
    .withMessage("New password is required")
    .isLength({ min: 6, max: 128 })
    .withMessage("New password must be between 6 and 128 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage(
      "New password must contain at least one uppercase letter, one lowercase letter, and one number"
    ),

  body("confirmNewPassword")
    .notEmpty()
    .withMessage("New password confirmation is required")
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error(
          "New password confirmation does not match new password"
        );
      }
      return true;
    }),
];

/**
 * Validate user ID parameter
 */
const validateUserId = [
  param("id").isMongoId().withMessage("Invalid user ID format"),
];

/**
 * Validate email check data
 */
const validateEmailCheck = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail(),
];

/**
 * Validate pagination and search parameters
 */
const validateUserQuery = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer")
    .toInt(),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Limit must be between 1 and 100")
    .toInt(),

  query("search")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("Search term must not exceed 100 characters"),
];

// ===========================================
// VALIDATION RESULT HANDLER
// ===========================================

/**
 * Handle validation results
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((error) => ({
      field: error.path || error.param,
      message: error.msg,
      value: error.value,
    }));

    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: formattedErrors,
    });
  }

  next();
};

// ===========================================
// BUSINESS LOGIC MIDDLEWARE
// ===========================================

/**
 * Check if email already exists during registration
 */
const checkEmailExists = async (req, res, next) => {
  try {
    const { email } = req.body;
    const userExists = await userService.userExists(email);

    if (userExists) {
      return res.status(400).json({
        success: false,
        message: "User already exists with this email",
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Check if user is trying to update to an existing email
 */
const checkEmailUpdateConflict = async (req, res, next) => {
  try {
    const { email } = req.body;
    const currentUser = req.user;

    // Skip if email is not being updated
    if (!email || email === currentUser.email) {
      return next();
    }

    const userExists = await userService.userExists(email);

    if (userExists) {
      return res.status(400).json({
        success: false,
        message: "Email already exists",
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Verify user exists by ID (for admin operations)
 */
const verifyUserExists = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await userService.findUserById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Attach user to request for use in controller
    req.targetUser = user;
    next();
  } catch (error) {
    if (error.message === "Invalid user ID") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// ===========================================
// AUTHORIZATION MIDDLEWARE
// ===========================================

/**
 * Check if user has admin role
 */
const requireAdmin = (req, res, next) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Check if user has admin role (assuming role field exists)
    if (user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access required",
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Check if user owns the resource or is admin
 */
const requireOwnershipOrAdmin = (req, res, next) => {
  try {
    const user = req.user;
    const targetUserId = req.params.id || req.body.userId || req.user._id;

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Allow if user is admin or accessing own resource
    if (user.role === "admin" || String(user._id) === String(targetUserId)) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: "Access denied. You can only access your own resources.",
    });
  } catch (error) {
    next(error);
  }
};

// ===========================================
// REQUEST PROCESSING MIDDLEWARE
// ===========================================

/**
 * Sanitize user input data
 */
const sanitizeUserInput = (req, res, next) => {
  try {
    // Sanitize name
    if (req.body.name) {
      req.body.name = req.body.name.trim().replace(/\s+/g, " ");
    }

    // Sanitize email
    if (req.body.email) {
      req.body.email = req.body.email.trim().toLowerCase();
    }

    // Remove any potential XSS content
    if (req.body.search) {
      req.body.search = req.body.search
        .trim()
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");
    }

    next();
  } catch (error) {
    next(error);
  }
};
const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json() // log ra file ở dạng JSON
  ),
  transports: [
    new winston.transports.File({ filename: "logs/error.log", level: "error" }),
    new winston.transports.File({ filename: "logs/combined.log" }),
  ],
});

// ✅ Console log cho dev -> dùng printf đẹp hơn
if (process.env.NODE_ENV !== "production") {
  logger.add(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.timestamp(),
        winston.format.printf(({ level, message, timestamp, ...meta }) => {
          return `[${timestamp}] ${level}: ${message} ${
            Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ""
          }`;
        })
      ),
    })
  );
}

// ======================
// 2. Sanitize body (ẩn password)
// ======================
const sanitizeBody = (body) => {
  if (!body) return {};
  const clone = { ...body };
  delete clone.password;
  delete clone.confirmPassword;
  delete clone.currentPassword;
  delete clone.newPassword;
  delete clone.confirmNewPassword;
  return clone;
};

// ======================
// 3. Middleware log user action
// ======================
const logUserAction = (action) => {
  return (req, res, next) => {
    try {
      const user = req.user;
      const ip =
        req.headers["x-forwarded-for"]?.split(",")[0].trim() ||
        req.socket?.remoteAddress ||
        req.connection?.remoteAddress ||
        "unknown";

      const safeBody = sanitizeBody(req.body);

      // ✅ Ghi log
      logger.info("User Action", {
        action,
        userId: user ? user._id : "anonymous",
        email: user ? user.email : "anonymous",
        ip,
        userAgent: req.get("User-Agent"),
        body: safeBody,
      });

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Rate limiting middleware for sensitive operations
 */
const rateLimitSensitiveOperations = (req, res, next) => {
  try {
    // This is a basic implementation - in production, use redis or similar
    // For now, we'll just add headers to indicate rate limiting is in place
    res.set({
      "X-RateLimit-Limit": "10",
      "X-RateLimit-Window": "15min",
    });

    next();
  } catch (error) {
    next(error);
  }
};

// ===========================================
// RESPONSE FORMATTING MIDDLEWARE
// ===========================================

/**
 * Format success response for user operations
 */
const formatUserResponse = (req, res, next) => {
  try {
    // Store original json method
    const originalJson = res.json;

    // Override json method to add consistent formatting
    res.json = function (data) {
      if (data && data.success !== false) {
        // Add request metadata
        data.timestamp = new Date().toISOString();
        data.requestId = req.headers["x-request-id"] || "unknown";
      }

      // Call original json method
      return originalJson.call(this, data);
    };

    next();
  } catch (error) {
    next(error);
  }
};

// ===========================================
// EXPORTS
// ===========================================

module.exports = {
  // Validation middleware
  validateUserRegistration,
  validateUserLogin,
  validateProfileUpdate,
  validatePasswordChange,
  validateUserId,
  validateEmailCheck,
  validateUserQuery,
  handleValidationErrors,

  // Business logic middleware
  checkEmailExists,
  checkEmailUpdateConflict,
  verifyUserExists,

  // Authorization middleware
  requireAdmin,
  requireOwnershipOrAdmin,

  // Request processing middleware
  sanitizeUserInput,
  logUserAction,
  rateLimitSensitiveOperations,
  formatUserResponse,
};
