const productService = require("../services/productService");

/**
 * Product Controller
 * Handles HTTP requests and responses for product operations
 * Delegates business logic to productService
 */

// @desc    Create a new product
// @route   POST /api/products
// @access  Private/Admin
const createProduct = async (req, res, next) => {
  try {
    const { name, price, type, imgUrlList } = req.body;

    // Use productService to create product
    const product = await productService.createProduct({
      name,
      price,
      type,
      imgUrlList,
    });

    res.status(201).json({
      statusCode: 201,
      success: true,
      message: "Product created successfully",
      data: {
        product,
      },
    });
  } catch (error) {
    // Handle specific business logic errors
    if (error.message === "A product with this name already exists") {
      return res.status(400).json({
        statusCode: 400,
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Get all products with pagination and filtering
// @route   GET /api/products
// @access  Public
const getAllProducts = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = "",
      type = "",
      minPrice,
      maxPrice,
      sortBy = "-createdAt",
    } = req.query;

    // Use productService to get all products
    const result = await productService.getAllProducts({
      page: parseInt(page),
      limit: parseInt(limit),
      search,
      type,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      sortBy,
    });

    res.status(200).json({
      statusCode: 200,
      success: true,
      message: "Products retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get product by ID
// @route   GET /api/products/:id
// @access  Public
const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Use productService to find product
    const product = await productService.findProductById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Product retrieved successfully",
      data: {
        product: productService.formatProductResponse(product),
      },
    });
  } catch (error) {
    if (error.message === "Invalid product ID") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Update product by ID
// @route   PUT /api/products/:id
// @access  Private/Admin
const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, price, type, imgUrlList } = req.body;

    // Use productService to update product
    const updatedProduct = await productService.updateProduct(id, {
      name,
      price,
      type,
      imgUrlList,
    });

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: {
        product: updatedProduct,
      },
    });
  } catch (error) {
    // Handle specific update errors
    if (
      error.message === "Product not found" ||
      error.message === "A product with this name already exists"
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    if (error.message === "Invalid product ID") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Delete product by ID
// @route   DELETE /api/products/:id
// @access  Private/Admin
const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Use productService to delete product
    await productService.deleteProduct(id);

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    if (error.message === "Product not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    if (error.message === "Invalid product ID") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

// @desc    Get products by type
// @route   GET /api/products/type/:type
// @access  Public
const getProductsByType = async (req, res, next) => {
  try {
    const { type } = req.params;
    const { limit = 20, sortBy = "-createdAt" } = req.query;

    // Validate product type
    const availableTypes = productService.getAvailableProductTypes();
    if (!availableTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: `Invalid product type. Available types: ${availableTypes.join(
          ", "
        )}`,
      });
    }

    // Use productService to get products by type
    const products = await productService.getProductsByType(type, {
      limit: parseInt(limit),
      sortBy,
    });

    res.status(200).json({
      success: true,
      message: `Products of type '${type}' retrieved successfully`,
      data: {
        products,
        type,
        count: products.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Search products by name
// @route   GET /api/products/search/:searchTerm
// @access  Public
const searchProducts = async (req, res, next) => {
  try {
    const { searchTerm } = req.params;
    const { limit = 20, sortBy = "-createdAt" } = req.query;

    if (!searchTerm || searchTerm.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Search term must be at least 2 characters long",
      });
    }

    // Use productService to search products
    const products = await productService.searchProducts(searchTerm, {
      limit: parseInt(limit),
      sortBy,
    });

    res.status(200).json({
      success: true,
      message: "Product search completed successfully",
      data: {
        products,
        searchTerm,
        count: products.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get products by price range
// @route   GET /api/products/price-range
// @access  Public
const getProductsByPriceRange = async (req, res, next) => {
  try {
    const { minPrice, maxPrice, limit = 20, sortBy = "price" } = req.query;

    if (!minPrice || !maxPrice) {
      return res.status(400).json({
        success: false,
        message: "Both minPrice and maxPrice are required",
      });
    }

    const min = parseFloat(minPrice);
    const max = parseFloat(maxPrice);

    if (isNaN(min) || isNaN(max) || min < 0 || max < 0 || min > max) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid price range. Prices must be positive numbers and minPrice must be less than maxPrice",
      });
    }

    // Use productService to get products by price range
    const products = await productService.getProductsByPriceRange(min, max, {
      limit: parseInt(limit),
      sortBy,
    });

    res.status(200).json({
      success: true,
      message: "Products in price range retrieved successfully",
      data: {
        products,
        priceRange: { minPrice: min, maxPrice: max },
        count: products.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get latest products
// @route   GET /api/products/latest
// @access  Public
const getLatestProducts = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;

    // Use productService to get latest products
    const products = await productService.getLatestProducts(parseInt(limit));

    res.status(200).json({
      success: true,
      message: "Latest products retrieved successfully",
      data: {
        products,
        count: products.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get product statistics
// @route   GET /api/products/stats
// @access  Private/Admin
const getProductStats = async (req, res, next) => {
  try {
    // Use productService to get stats
    const stats = await productService.getProductStats();

    res.status(200).json({
      success: true,
      message: "Product statistics retrieved successfully",
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get available product types
// @route   GET /api/products/types
// @access  Public
const getProductTypes = async (req, res, next) => {
  try {
    const types = productService.getAvailableProductTypes();

    res.status(200).json({
      success: true,
      message: "Product types retrieved successfully",
      data: {
        types,
        count: types.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk create products
// @route   POST /api/products/bulk
// @access  Private/Admin
const bulkCreateProducts = async (req, res, next) => {
  try {
    const { products } = req.body;

    if (!products || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Products array is required and must not be empty",
      });
    }

    if (products.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Maximum 100 products can be created at once",
      });
    }

    // Use productService to bulk create products
    const results = await productService.bulkCreateProducts(products);

    res.status(201).json({
      success: true,
      message: "Bulk product creation completed",
      data: {
        results,
        summary: {
          total: products.length,
          created: results.created.length,
          failed: results.failed.length,
          duplicates: results.duplicates.length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk update products
// @route   PUT /api/products/bulk
// @access  Private/Admin
const bulkUpdateProducts = async (req, res, next) => {
  try {
    const { updates } = req.body;

    if (!updates || !Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Updates array is required and must not be empty",
      });
    }

    if (updates.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Maximum 100 products can be updated at once",
      });
    }

    // Validate update structure
    const invalidUpdates = updates.filter(
      (update) => !update.id || !update.data
    );
    if (invalidUpdates.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Each update must have 'id' and 'data' properties",
      });
    }

    // Use productService to bulk update products
    const results = await productService.bulkUpdateProducts(updates);

    res.status(200).json({
      success: true,
      message: "Bulk product update completed",
      data: {
        results,
        summary: {
          total: updates.length,
          updated: results.updated.length,
          failed: results.failed.length,
          notFound: results.notFound.length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Check if product exists
// @route   GET /api/products/:id/exists
// @access  Public
const checkProductExists = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Use productService to check if product exists
    const exists = await productService.productExists(id);

    res.status(200).json({
      success: true,
      message: "Product existence checked",
      data: {
        productId: id,
        exists,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Validate product data
// @route   POST /api/products/validate
// @access  Public
const validateProductData = async (req, res, next) => {
  try {
    const productData = req.body;

    // Use productService to validate product data
    const validation = productService.validateProductData(productData);

    res.status(200).json({
      success: true,
      message: "Product data validation completed",
      data: validation,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getProductsByType,
  searchProducts,
  getProductsByPriceRange,
  getLatestProducts,
  getProductStats,
  getProductTypes,
  bulkCreateProducts,
  bulkUpdateProducts,
  checkProductExists,
  validateProductData,
};
