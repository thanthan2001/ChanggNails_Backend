const userService = require("../services/userService");

/**
 * User Controller
 * Handles HTTP requests and responses for user operations
 * Delegates business logic to userService
 */

// @desc    Register a new user
// @route   POST /api/users/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    // Use userService to create user
    const result = await userService.createUser({
      name,
      email,
      password,
      confirmPassword,
    });

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result,
    });
  } catch (error) {
    // Handle specific business logic errors
    if (error.message === "User already exists with this email") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/users/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Use userService to authenticate user
    const result = await userService.authenticateUser({ email, password });

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    // Handle authentication errors
    if (error.message === "Invalid email or password") {
      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getProfile = async (req, res, next) => {
  try {
    const user = req.user; // Set by authMiddleware

    // Format user data using service
    const userData = userService.formatUserResponse(user);

    res.status(200).json({
      success: true,
      message: "Profile retrieved successfully",
      data: {
        user: userData,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { name, email } = req.body;

    // Use userService to update profile
    const updatedUser = await userService.updateUserProfile(userId, {
      name,
      email,
    });

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: {
        user: updatedUser,
      },
    });
  } catch (error) {
    // Handle specific update errors
    if (
      error.message === "Email already exists" ||
      error.message === "User not found"
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Change password
// @route   PUT /api/users/change-password
// @access  Private
const changePassword = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { currentPassword, newPassword } = req.body;

    // Use userService to change password
    await userService.changePassword(userId, { currentPassword, newPassword });

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    // Handle password change errors
    if (
      error.message === "Current password is incorrect" ||
      error.message === "User not found"
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Delete user account
// @route   DELETE /api/users/profile
// @access  Private
const deleteAccount = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Use userService to delete account
    await userService.deleteUser(userId);

    res.status(200).json({
      success: true,
      message: "Account deleted successfully",
    });
  } catch (error) {
    if (error.message === "User not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Get all users (Admin only)
// @route   GET /api/users
// @access  Private/Admin
const getAllUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = "" } = req.query;

    // Use userService to get all users
    const result = await userService.getAllUsers({
      page: parseInt(page),
      limit: parseInt(limit),
      search,
    });

    res.status(200).json({
      success: true,
      message: "Users retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user by ID (Admin only)
// @route   GET /api/users/:id
// @access  Private/Admin
const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Use userService to find user
    const user = await userService.findUserById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "User retrieved successfully",
      data: {
        user: userService.formatUserResponse(user),
      },
    });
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

// @desc    Get user statistics (Admin only)
// @route   GET /api/users/stats
// @access  Private/Admin
const getUserStats = async (req, res, next) => {
  try {
    // Use userService to get stats
    const stats = await userService.getUserStats();

    res.status(200).json({
      success: true,
      message: "User statistics retrieved successfully",
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Check if email exists
// @route   POST /api/users/check-email
// @access  Public
const checkEmailExists = async (req, res, next) => {
  try {
    const { email } = req.body;

    // Use userService to check email
    const exists = await userService.userExists(email);

    res.status(200).json({
      success: true,
      message: "Email availability checked",
      data: {
        exists,
        available: !exists,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
  changePassword,
  deleteAccount,
  getAllUsers,
  getUserById,
  getUserStats,
  checkEmailExists,
};
