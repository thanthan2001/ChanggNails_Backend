const Product = require("../models/Product");
const { uploadToCloudinary } = require("../services/cloudinaryService");
/**
 * Product Service Layer
 * Contains business logic for product operations
 * Separates business logic from controller layer
 */

class ProductService {
  // ===========================================
  // CRUD OPERATIONS
  // ===========================================

  /**
   * Create a new product
   * @param {Object} productData - Product creation data
   * @param {string} productData.name - Product name
   * @param {number} productData.price - Product price
   * @param {Array} productData.type - Product types array
   * @param {Array} productData.imgUrlList - Array of image URLs
   * @returns {Object} Created product data
   */
  async createProduct(data, files) {
    const { name, price, type } = data;

    if (!name || !price) {
      throw new Error("Name and Price are required");
    }

    const existingProduct = await Product.findOne({ name: name.trim() });
    if (existingProduct) {
      throw new Error("A product with this name already exists");
    }

    // Default image
    let imgUrlList = [
      "https://d2opxh93rbxzdn.cloudfront.net/original/2X/4/40cfa8ca1f24ac29cfebcb1460b5cafb213b6105.png",
    ];
    let cloudinaryIds = [null];

    // Nếu có files -> upload lần lượt
    if (files && files.length > 0) {
      const uploadResults = await Promise.all(
        files.map((file) =>
          uploadToCloudinary(file.path, { folder: "products" })
        )
      );

      imgUrlList = uploadResults.map((r) => r.secure_url);
      cloudinaryIds = uploadResults.map((r) => r.public_id);
    }

    const product = new Product({
      name: name.trim(),
      price,
      type: type || ["Nails Art"],
      imgUrlList,
      cloudinaryIds,
    });

    return await product.save();
  }
  /**
   * Find product by ID
   * @param {string} productId - Product ID
   * @returns {Object|null} Product object or null if not found
   */
  async findProductById(productId) {
    try {
      const product = await Product.findById(productId);
      return product;
    } catch (error) {
      throw new Error("Invalid product ID");
    }
  }

  /**
   * Find product by name
   * @param {string} name - Product name
   * @returns {Object|null} Product object or null if not found
   */
  async findProductByName(name) {
    try {
      const product = await Product.findOne({
        name: new RegExp(`^${name}$`, "i"),
      });
      return product;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all products with pagination and filtering
   * @param {Object} options - Query options
   * @param {number} options.page - Page number (default: 1)
   * @param {number} options.limit - Results per page (default: 10)
   * @param {string} options.search - Search term for name
   * @param {string} options.type - Filter by product type
   * @param {number} options.minPrice - Minimum price filter
   * @param {number} options.maxPrice - Maximum price filter
   * @param {string} options.sortBy - Sort field (default: -createdAt)
   * @returns {Object} Paginated products list
   */
  async getAllProducts(options = {}) {
    try {
      const {
        page = 1,
        limit = 10,
        search = "",
        type = "",
        minPrice,
        maxPrice,
        sortBy = "-createdAt",
      } = options;

      const skip = (page - 1) * limit;

      // Build search query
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

      // Get products with pagination and populate type field
      const products = await Product.find(query)
        .sort(sortBy)
        .skip(skip)
        .limit(parseInt(limit))
        .populate({
          path: "type",
          select: "name",
        });

      // Get total count for pagination
      const total = await Product.countDocuments(query);

      return {
        products: products.map((product) => {
          // Format type as array of names
          const formatted = this.formatProductResponse(product);
          formatted.type = Array.isArray(product.type)
            ? product.type.map((t) => t.name)
            : [];
          return formatted;
        }),
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalProducts: total,
          hasNext: page * limit < total,
          hasPrev: page > 1,
          limit: parseInt(limit),
        },
        filters: {
          search,
          type,
          minPrice,
          maxPrice,
          sortBy,
        },
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update product by ID
   * @param {string} productId - Product ID
   * @param {Object} updateData - Data to update
   * @returns {Object} Updated product data
   */
  async updateProduct(productId, updateData) {
    try {
      const { name, price, type, imgUrlList } = updateData;

      // Check if product exists
      const product = await this.findProductById(productId);
      if (!product) {
        throw new Error("Product not found");
      }

      // If name is being updated, check if it's already taken by another product
      if (name && name !== product.name) {
        const existingProduct = await Product.findOne({
          name: new RegExp(`^${name}$`, "i"),
          _id: { $ne: productId },
        });
        if (existingProduct) {
          throw new Error("A product with this name already exists");
        }
      }

      // Build update fields
      const updateFields = {};
      if (name && name.trim() !== product.name) {
        updateFields.name = name.trim();
      }
      if (price !== undefined && price !== product.price) {
        updateFields.price = price;
      }
      if (type && JSON.stringify(type) !== JSON.stringify(product.type)) {
        updateFields.type = type;
      }
      if (
        imgUrlList &&
        JSON.stringify(imgUrlList) !== JSON.stringify(product.imgUrlList)
      ) {
        updateFields.imgUrlList = imgUrlList;
      }

      // Only update if there are changes
      if (Object.keys(updateFields).length === 0) {
        return this.formatProductResponse(product);
      }

      const updatedProduct = await Product.findByIdAndUpdate(
        productId,
        updateFields,
        { new: true, runValidators: true }
      );

      return this.formatProductResponse(updatedProduct);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete product by ID
   * @param {string} productId - Product ID
   * @returns {boolean} Success status
   */
  async deleteProduct(productId) {
    try {
      const product = await Product.findByIdAndDelete(productId);
      if (!product) {
        throw new Error("Product not found");
      }
      return true;
    } catch (error) {
      throw error;
    }
  }

  // ===========================================
  // SPECIALIZED METHODS
  // ===========================================

  /**
   * Get products by type
   * @param {string} productType - Product type
   * @param {Object} options - Query options
   * @returns {Array} Products of specified type
   */
  async getProductsByType(productType, options = {}) {
    try {
      const { limit = 20, sortBy = "-createdAt" } = options;

      const products = await Product.find({
        type: { $in: [productType] },
      })
        .sort(sortBy)
        .limit(parseInt(limit));

      return products.map((product) => this.formatProductResponse(product));
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get products by price range
   * @param {number} minPrice - Minimum price
   * @param {number} maxPrice - Maximum price
   * @param {Object} options - Query options
   * @returns {Array} Products in price range
   */
  async getProductsByPriceRange(minPrice, maxPrice, options = {}) {
    try {
      const { limit = 20, sortBy = "price" } = options;

      const products = await Product.find({
        price: { $gte: minPrice, $lte: maxPrice },
      })
        .sort(sortBy)
        .limit(parseInt(limit));

      return products.map((product) => this.formatProductResponse(product));
    } catch (error) {
      throw error;
    }
  }

  /**
   * Search products by name
   * @param {string} searchTerm - Search term
   * @param {Object} options - Query options
   * @returns {Array} Matching products
   */
  async searchProducts(searchTerm, options = {}) {
    try {
      const { limit = 20, sortBy = "-createdAt" } = options;

      const products = await Product.find({
        name: { $regex: searchTerm, $options: "i" },
      })
        .sort(sortBy)
        .limit(parseInt(limit));

      return products.map((product) => this.formatProductResponse(product));
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get latest products
   * @param {number} limit - Number of products to return
   * @returns {Array} Latest products
   */
  async getLatestProducts(limit = 10) {
    try {
      const products = await Product.find()
        .sort({ createdAt: -1 })
        .limit(parseInt(limit));

      return products.map((product) => this.formatProductResponse(product));
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get product statistics
   * @returns {Object} Product statistics
   */
  async getProductStats() {
    try {
      const totalProducts = await Product.countDocuments();

      // Get products created today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const productsToday = await Product.countDocuments({
        createdAt: { $gte: today },
      });

      // Get products created this week
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const productsThisWeek = await Product.countDocuments({
        createdAt: { $gte: weekAgo },
      });

      // Get products created this month
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const productsThisMonth = await Product.countDocuments({
        createdAt: { $gte: monthStart },
      });

      // Get products by type count
      const productsByType = await Product.aggregate([
        { $unwind: "$type" },
        { $group: { _id: "$type", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]);

      // Get average price
      const priceStats = await Product.aggregate([
        {
          $group: {
            _id: null,
            averagePrice: { $avg: "$price" },
            minPrice: { $min: "$price" },
            maxPrice: { $max: "$price" },
          },
        },
      ]);

      return {
        totalProducts,
        productsToday,
        productsThisWeek,
        productsThisMonth,
        productsByType,
        priceStats: priceStats[0] || {
          averagePrice: 0,
          minPrice: 0,
          maxPrice: 0,
        },
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Bulk create products
   * @param {Array} productsData - Array of product data
   * @returns {Object} Bulk creation results
   */
  async bulkCreateProducts(productsData) {
    try {
      const results = {
        created: [],
        failed: [],
        duplicates: [],
      };

      for (const productData of productsData) {
        try {
          // Check for duplicates
          const existing = await this.findProductByName(productData.name);
          if (existing) {
            results.duplicates.push({
              name: productData.name,
              reason: "Product name already exists",
            });
            continue;
          }

          const product = await this.createProduct(productData);
          results.created.push(product);
        } catch (error) {
          results.failed.push({
            productData,
            error: error.message,
          });
        }
      }

      return results;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Bulk update products
   * @param {Array} updates - Array of update objects with id and data
   * @returns {Object} Bulk update results
   */
  async bulkUpdateProducts(updates) {
    try {
      const results = {
        updated: [],
        failed: [],
        notFound: [],
      };

      for (const update of updates) {
        try {
          const { id, data } = update;

          const product = await this.findProductById(id);
          if (!product) {
            results.notFound.push({ id, reason: "Product not found" });
            continue;
          }

          const updatedProduct = await this.updateProduct(id, data);
          results.updated.push(updatedProduct);
        } catch (error) {
          results.failed.push({
            update,
            error: error.message,
          });
        }
      }

      return results;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if product exists
   * @param {string} productId - Product ID
   * @returns {boolean} Whether product exists
   */
  async productExists(productId) {
    try {
      const product = await this.findProductById(productId);
      return !!product;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get all product types
   * @returns {Array} Available product types
   */
  getAvailableProductTypes() {
    return [
      "Nails Box",
      "Nails Gel",
      "Nails Polish",
      "Nails Tools",
      "Nails Care",
      "Nails Accessories",
      "Nails Art",
    ];
  }

  /**
   * Validate product data
   * @param {Object} productData - Product data to validate
   * @returns {Object} Validation result
   */
  validateProductData(productData) {
    const errors = [];
    const availableTypes = this.getAvailableProductTypes();

    // Validate name
    if (
      !productData.name ||
      productData.name.trim().length < 2 ||
      productData.name.trim().length > 50
    ) {
      errors.push("Product name must be between 2 and 50 characters");
    }

    // Validate price
    if (
      productData.price === undefined ||
      productData.price < 0 ||
      productData.price > 1000000
    ) {
      errors.push("Price must be between 0 and 1,000,000");
    }

    // Validate types
    if (productData.type && Array.isArray(productData.type)) {
      const invalidTypes = productData.type.filter(
        (type) => !availableTypes.includes(type)
      );
      if (invalidTypes.length > 0) {
        errors.push(`Invalid product types: ${invalidTypes.join(", ")}`);
      }
    }

    // Validate image URLs
    if (productData.imgUrlList && Array.isArray(productData.imgUrlList)) {
      const urlRegex = /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp)$/i;
      const invalidUrls = productData.imgUrlList.filter(
        (url) => !urlRegex.test(url)
      );
      if (invalidUrls.length > 0) {
        errors.push(
          "All image URLs must be valid HTTP/HTTPS URLs with image extensions"
        );
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Format product object for API response
   * @param {Object} product - Product mongoose object
   * @returns {Object} Formatted product object
   */
  formatProductResponse(product) {
    return {
      id: product._id,
      name: product.name,
      price: product.price,
      type: product.type,
      imgUrlList: product.imgUrlList,
      createdAt: product.createdAt,
    };
  }
}

module.exports = new ProductService();
