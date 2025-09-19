const { body, param, query, validationResult } = require("express-validator");
const Product = require("../models/Product");

/**
 * Product Middleware
 * Contains validation, authorization, and business logic middleware for product operations
 * Works with the Product model for nail products
 */

// ===========================================
// VALIDATION MIDDLEWARE
// ===========================================

/**
 * Validate product creation data
 */
const validateProductCreation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Product name is required")
    .isLength({ min: 2, max: 50 })
    .withMessage("Product name must be between 2 and 50 characters")
    .matches(/^[\p{L}\p{N}\s\-_.,()]+$/u)
    .withMessage(
      "Product name can only contain letters, numbers, spaces, and common punctuation"
    ),

  body("price")
    .notEmpty()
    .withMessage("Price is required")
    .isFloat({ min: 0, max: 1000000 })
    .withMessage("Price must be a number between 0 and 1,000,000")
    .toFloat(),

  body("type")
    .optional()
    .isArray()
    .withMessage("Type must be an array")
    .custom((types) => {
      const validTypes = [
        "Nails Box",
        "Nails Gel",
        "Nails Polish",
        "Nails Tools",
        "Nails Care",
        "Nails Accessories",
        "Nails Art",
      ];

      if (!Array.isArray(types)) {
        throw new Error("Type must be an array");
      }

      const invalidTypes = types.filter((type) => !validTypes.includes(type));
      if (invalidTypes.length > 0) {
        throw new Error(
          `Invalid product types: ${invalidTypes.join(
            ", "
          )}. Valid types are: ${validTypes.join(", ")}`
        );
      }

      return true;
    }),

  body("imgUrlList")
    .optional()
    .isArray()
    .withMessage("Image URL list must be an array")
    .custom((urls) => {
      if (!Array.isArray(urls)) {
        throw new Error("Image URL list must be an array");
      }

      const urlRegex = /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp)$/i;
      const invalidUrls = urls.filter(
        (url) => typeof url !== "string" || !urlRegex.test(url)
      );

      if (invalidUrls.length > 0) {
        throw new Error(
          "All image URLs must be valid HTTP/HTTPS URLs ending with image extensions (jpg, jpeg, png, gif, webp)"
        );
      }

      if (urls.length > 10) {
        throw new Error("Maximum 10 images allowed per product");
      }

      return true;
    }),
];

/**
 * Validate product update data
 */
const validateProductUpdate = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Product name must be between 2 and 50 characters")
    .matches(/^[a-zA-Z0-9\s\-_.,()]+$/)
    .withMessage(
      "Product name can only contain letters, numbers, spaces, and common punctuation"
    ),

  body("price")
    .optional()
    .isFloat({ min: 0, max: 1000000 })
    .withMessage("Price must be a number between 0 and 1,000,000")
    .toFloat(),

  body("type")
    .optional()
    .isArray()
    .withMessage("Type must be an array")
    .custom((types) => {
      const validTypes = [
        "Nails Box",
        "Nails Gel",
        "Nails Polish",
        "Nails Tools",
        "Nails Care",
        "Nails Accessories",
        "Nails Art",
      ];

      if (!Array.isArray(types)) {
        throw new Error("Type must be an array");
      }

      const invalidTypes = types.filter((type) => !validTypes.includes(type));
      if (invalidTypes.length > 0) {
        throw new Error(
          `Invalid product types: ${invalidTypes.join(
            ", "
          )}. Valid types are: ${validTypes.join(", ")}`
        );
      }

      return true;
    }),

  body("imgUrlList")
    .optional()
    .isArray()
    .withMessage("Image URL list must be an array")
    .custom((urls) => {
      if (!Array.isArray(urls)) {
        throw new Error("Image URL list must be an array");
      }

      const urlRegex = /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp)$/i;
      const invalidUrls = urls.filter(
        (url) => typeof url !== "string" || !urlRegex.test(url)
      );

      if (invalidUrls.length > 0) {
        throw new Error(
          "All image URLs must be valid HTTP/HTTPS URLs ending with image extensions (jpg, jpeg, png, gif, webp)"
        );
      }

      if (urls.length > 10) {
        throw new Error("Maximum 10 images allowed per product");
      }

      return true;
    }),
];

/**
 * Validate product ID parameter
 */
const validateProductId = [
  param("id").isMongoId().withMessage("Invalid product ID format"),
];

/**
 * Validate search and filter parameters
 */
const validateProductQuery = [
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

  query("type")
    .optional()
    .custom((type) => {
      const validTypes = [
        "Nails Box",
        "Nails Gel",
        "Nails Polish",
        "Nails Tools",
        "Nails Care",
        "Nails Accessories",
        "Nails Art",
      ];

      if (!validTypes.includes(type)) {
        throw new Error(
          `Invalid product type. Valid types are: ${validTypes.join(", ")}`
        );
      }

      return true;
    }),

  query("minPrice")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Minimum price must be a positive number")
    .toFloat(),

  query("maxPrice")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Maximum price must be a positive number")
    .toFloat()
    .custom((maxPrice, { req }) => {
      const minPrice = req.query.minPrice;
      if (minPrice && parseFloat(maxPrice) < parseFloat(minPrice)) {
        throw new Error("Maximum price must be greater than minimum price");
      }
      return true;
    }),

  query("sortBy")
    .optional()
    .isIn(["name", "price", "createdAt", "-name", "-price", "-createdAt"])
    .withMessage(
      "Sort by must be one of: name, price, createdAt (prefix with - for descending)"
    ),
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
 * Check if product name already exists
 */
const checkProductNameExists = async (req, res, next) => {
  try {
    const { name } = req.body;
    const productId = req.params.id;

    if (!name) {
      return next();
    }

    const query = { name: new RegExp(`^${name}$`, "i") };

    // Exclude current product when updating
    if (productId) {
      query._id = { $ne: productId };
    }

    const existingProduct = await Product.findOne(query);

    if (existingProduct) {
      return res.status(400).json({
        success: false,
        message: "A product with this name already exists",
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Verify product exists by ID
 */
const verifyProductExists = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Attach product to request for use in controller
    req.product = product;
    next();
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID format",
      });
    }
    next(error);
  }
};

/**
 * Build product search/filter query
 */
const buildProductQuery = (req, res, next) => {
  try {
    const { search, type, minPrice, maxPrice } = req.query;
    let query = {};

    // Text search on product name
    if (search) {
      query.name = { $regex: search, $options: "i" };
    }

    // Filter by product type
    if (type) {
      query.type = { $in: [type] };
    }

    // Price range filter
    if (minPrice !== undefined || maxPrice !== undefined) {
      query.price = {};
      if (minPrice !== undefined) {
        query.price.$gte = parseFloat(minPrice);
      }
      if (maxPrice !== undefined) {
        query.price.$lte = parseFloat(maxPrice);
      }
    }

    // Attach query to request
    req.searchQuery = query;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Parse pagination options
 */
const parsePaginationOptions = (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const sortBy = req.query.sortBy || "-createdAt";

    req.pagination = {
      page,
      limit,
      skip,
      sortBy,
    };

    next();
  } catch (error) {
    next(error);
  }
};

// ===========================================
// AUTHORIZATION MIDDLEWARE
// ===========================================

/**
 * Check if user can modify products (admin only for this simple model)
 */
const requireProductAccess = (req, res, next) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Check if user has admin role
    if (user.role !== "admin" && user.role !== "superadmin") {
      return res.status(403).json({
        success: false,
        message: "Admin access required to manage products",
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

// ===========================================
// REQUEST PROCESSING MIDDLEWARE
// ===========================================

/**
 * Sanitize product input data
 */
const sanitizeProductInput = (req, res, next) => {
  try {
    // Sanitize name
    if (req.body.name) {
      req.body.name = req.body.name.trim().replace(/\s+/g, " ");
    }

    // Sanitize image URLs
    if (req.body.imgUrlList && Array.isArray(req.body.imgUrlList)) {
      req.body.imgUrlList = req.body.imgUrlList.map((url) => url.trim());
    }

    // Ensure price is a number
    if (req.body.price) {
      req.body.price = parseFloat(req.body.price);
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Log product actions for audit trail
 */
const logProductAction = (action) => {
  return (req, res, next) => {
    try {
      const user = req.user;
      const timestamp = new Date().toISOString();
      const ip = req.ip || req.connection.remoteAddress;
      const productId = req.params.id || "new";

      // Log the action
      console.log(`[${timestamp}] Product Action: ${action}`, {
        userId: user ? user._id : "anonymous",
        userEmail: user ? user.email : "anonymous",
        productId,
        productName: req.body.name || req.product?.name,
        ip,
        action,
      });

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Format product response data
 */
const formatProductResponse = (req, res, next) => {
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

/**
 * Validate image URLs accessibility
 */
const validateImageUrls = async (req, res, next) => {
  try {
    const { imgUrlList } = req.body;

    if (!imgUrlList || !Array.isArray(imgUrlList) || imgUrlList.length === 0) {
      return next();
    }

    // Basic URL validation (full validation would require HTTP requests)
    const urlRegex = /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp)$/i;
    const invalidUrls = imgUrlList.filter((url) => !urlRegex.test(url));

    if (invalidUrls.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid image URLs detected",
        invalidUrls,
      });
    }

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
  validateProductCreation,
  validateProductUpdate,
  validateProductId,
  validateProductQuery,
  handleValidationErrors,

  // Business logic middleware
  checkProductNameExists,
  verifyProductExists,
  buildProductQuery,
  parsePaginationOptions,
  validateImageUrls,

  // Authorization middleware
  requireProductAccess,

  // Request processing middleware
  sanitizeProductInput,
  logProductAction,
  formatProductResponse,
};
