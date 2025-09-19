const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * User Service Layer
 * Contains business logic for user operations
 * Separates business logic from controller layer
 */

class UserService {
  /**
   * Generate JWT Token for user
   * @param {string} userId - User ID
   * @returns {string} JWT token
   */
  generateToken(userId) {
    return jwt.sign({ userId }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });
  }

  /**
   * Create a new user account
   * @param {Object} userData - User registration data
   * @param {string} userData.name - User's name
   * @param {string} userData.email - User's email
   * @param {string} userData.password - User's password
   * @returns {Object} Created user data with token
   */
  async createUser({ name, email, password }) {
    try {
      // Check if user already exists
      const existingUser = await this.findUserByEmail(email);
      if (existingUser) {
        throw new Error("User already exists with this email");
      }

      // Create new user
      const user = new User({
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password,
      });

      const savedUser = await user.save();

      // Generate token
      const token = this.generateToken(savedUser._id);

      return {
        user: this.formatUserResponse(savedUser),
        token,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Authenticate user with email and password
   * @param {Object} credentials - Login credentials
   * @param {string} credentials.email - User's email
   * @param {string} credentials.password - User's password
   * @returns {Object} User data with token
   */
  async authenticateUser({ email, password }) {
    try {
      // Find user by email
      const user = await User.findOne({ email: email.toLowerCase().trim() });
      if (!user) {
        throw new Error("Invalid email or password");
      }

      // Verify password
      const isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        throw new Error("Invalid email or password");
      }

      // Generate token
      const token = this.generateToken(user._id);

      return {
        user: this.formatUserResponse(user),
        token,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Find user by ID
   * @param {string} userId - User ID
   * @returns {Object|null} User object or null if not found
   */
  async findUserById(userId) {
    try {
      const user = await User.findById(userId);
      return user;
    } catch (error) {
      throw new Error("Invalid user ID");
    }
  }

  /**
   * Find user by email
   * @param {string} email - User email
   * @returns {Object|null} User object or null if not found
   */
  async findUserByEmail(email) {
    try {
      const user = await User.findOne({ email: email.toLowerCase().trim() });
      return user;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update user profile
   * @param {string} userId - User ID
   * @param {Object} updateData - Data to update
   * @param {string} updateData.name - New name (optional)
   * @param {string} updateData.email - New email (optional)
   * @returns {Object} Updated user data
   */
  async updateUserProfile(userId, updateData) {
    try {
      const { name, email } = updateData;

      // Check if user exists
      const user = await this.findUserById(userId);
      if (!user) {
        throw new Error("User not found");
      }

      // If email is being updated, check if it's already taken
      if (email && email !== user.email) {
        const existingUser = await this.findUserByEmail(email);
        if (existingUser) {
          throw new Error("Email already exists");
        }
      }

      // Update user data
      const updateFields = {};
      if (name && name.trim() !== user.name) {
        updateFields.name = name.trim();
      }
      if (email && email.toLowerCase().trim() !== user.email) {
        updateFields.email = email.toLowerCase().trim();
      }

      // Only update if there are changes
      if (Object.keys(updateFields).length === 0) {
        return this.formatUserResponse(user);
      }

      const updatedUser = await User.findByIdAndUpdate(userId, updateFields, {
        new: true,
        runValidators: true,
      });

      return this.formatUserResponse(updatedUser);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Change user password
   * @param {string} userId - User ID
   * @param {Object} passwordData - Password change data
   * @param {string} passwordData.currentPassword - Current password
   * @param {string} passwordData.newPassword - New password
   * @returns {boolean} Success status
   */
  async changePassword(userId, { currentPassword, newPassword }) {
    try {
      // Find user
      const user = await User.findById(userId);
      if (!user) {
        throw new Error("User not found");
      }

      // Verify current password
      const isCurrentPasswordValid = await user.comparePassword(
        currentPassword
      );
      if (!isCurrentPasswordValid) {
        throw new Error("Current password is incorrect");
      }

      // Update password
      user.password = newPassword;
      await user.save();

      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete user account
   * @param {string} userId - User ID
   * @returns {boolean} Success status
   */
  async deleteUser(userId) {
    try {
      const user = await User.findByIdAndDelete(userId);
      if (!user) {
        throw new Error("User not found");
      }
      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all users (admin functionality)
   * @param {Object} options - Query options
   * @param {number} options.page - Page number (default: 1)
   * @param {number} options.limit - Results per page (default: 10)
   * @param {string} options.search - Search term for name/email
   * @returns {Object} Paginated users list
   */
  async getAllUsers({ page = 1, limit = 10, search = "" } = {}) {
    try {
      const skip = (page - 1) * limit;

      // Build search query
      let query = {};
      if (search) {
        query = {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
          ],
        };
      }

      // Get users with pagination
      const users = await User.find(query)
        .select("-password")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit));

      // Get total count for pagination
      const total = await User.countDocuments(query);

      return {
        users: users.map((user) => this.formatUserResponse(user)),
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalUsers: total,
          hasNext: page * limit < total,
          hasPrev: page > 1,
        },
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Verify JWT token and get user
   * @param {string} token - JWT token
   * @returns {Object} User object
   */
  async verifyTokenAndGetUser(token) {
    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user
      const user = await this.findUserById(decoded.userId);
      if (!user) {
        throw new Error("User not found");
      }

      return user;
    } catch (error) {
      if (error.name === "JsonWebTokenError") {
        throw new Error("Invalid token");
      }
      if (error.name === "TokenExpiredError") {
        throw new Error("Token has expired");
      }
      throw error;
    }
  }

  /**
   * Check if user exists by email
   * @param {string} email - Email to check
   * @returns {boolean} Whether user exists
   */
  async userExists(email) {
    try {
      const user = await this.findUserByEmail(email);
      return !!user;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Format user object for API response (remove sensitive data)
   * @param {Object} user - User mongoose object
   * @returns {Object} Formatted user object
   */
  formatUserResponse(user) {
    return {
      id: user._id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    };
  }

  /**
   * Get user statistics
   * @returns {Object} User statistics
   */
  async getUserStats() {
    try {
      const totalUsers = await User.countDocuments();
      const usersToday = await User.countDocuments({
        createdAt: {
          $gte: new Date(new Date().setHours(0, 0, 0, 0)),
        },
      });
      const usersThisWeek = await User.countDocuments({
        createdAt: {
          $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        },
      });
      const usersThisMonth = await User.countDocuments({
        createdAt: {
          $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        },
      });

      return {
        totalUsers,
        usersToday,
        usersThisWeek,
        usersThisMonth,
      };
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new UserService();
