const express = require("express");
const { body } = require("express-validator");
const {
  registerUser,
  loginUser,
  getProfile,
  getAllUsers,
} = require("../controllers/userController");
const authMiddleware = require("../middleware/authMiddleware");
const validateMiddleware = require("../middleware/validateMiddleware");
const {
  validateUserRegistration,
  handleValidationErrors,
  checkEmailExists,
  sanitizeUserInput,
  requireAdmin,
  validateUserQuery,
  logUserAction,
} = require("../middleware/userMiddleware");

const router = express.Router();

// @route   POST /api/users/register
// @desc    Register a new user
// @access  Public
router.post(
  "/register",
  validateUserRegistration,
  handleValidationErrors,
  sanitizeUserInput,
  checkEmailExists,
  logUserAction("register"),
  registerUser
);

// @route   POST /api/users/login
// @desc    Login user
// @access  Public
router.post(
  "/login",
  [
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Please provide a valid email"),
    body("password").notEmpty().withMessage("Password is required"),
    validateMiddleware,
  ],
  loginUser
);

// @route   GET /api/users/profile
// @desc    Get user profile
// @access  Private
router.get("/profile", authMiddleware, getProfile);

// @route   GET /api/users
// @desc    Get all users (Admin)
// @access  Private/Admin
router.get(
  "/users",
  authMiddleware,
  requireAdmin,
  validateUserQuery,
  handleValidationErrors,
  getAllUsers
);

module.exports = router;
