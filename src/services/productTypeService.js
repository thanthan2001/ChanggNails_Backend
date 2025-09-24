const ProductType = require("../models/ProductType");

/**
 * Product Type Service
 * Handles business logic for product type operations
 */
class ProductTypeService {
  /**
   * Create a new product type
   * @param {Object} data - Product type data
   * @returns {Object} Created product type
   */
  async createType(data) {
    try {
      const { name, description, iconUrl, isActive } = data;
      // Check for duplicate name
      const existing = await ProductType.findOne({ name: name.trim() });
      if (existing) {
        throw new Error("Product type with this name already exists");
      }
      const type = new ProductType({
        name: name.trim(),
        description: description || "",
        iconUrl: iconUrl || "",
        isActive: isActive !== undefined ? isActive : true,
      });
      return await type.save();
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all product types
   * @param {Object} filter - Optional filter
   * @returns {Array} List of product types
   */
  async getAllTypes(filter = {}) {
    return await ProductType.find(filter).sort({ createdAt: -1 });
  }

  /**
   * Get product type by ID
   * @param {String} id - Product type ID
   * @returns {Object|null} Product type or null
   */
  async getTypeById(id) {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("Invalid product type ID");
    }
    return await ProductType.findById(id);
  }

  /**
   * Update product type by ID
   * @param {String} id - Product type ID
   * @param {Object} data - Update data
   * @returns {Object|null} Updated product type or null
   */
  async updateType(id, data) {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("Invalid product type ID");
    }
    // Prevent duplicate name
    if (data.name) {
      const existing = await ProductType.findOne({
        name: data.name.trim(),
        _id: { $ne: id },
      });
      if (existing) {
        throw new Error("Product type with this name already exists");
      }
    }
    return await ProductType.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    });
  }

  /**
   * Delete product type by ID
   * @param {String} id - Product type ID
   * @returns {Boolean} Success status
   */
  async deleteType(id) {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("Invalid product type ID");
    }
    const result = await ProductType.findByIdAndDelete(id);
    return !!result;
  }

  /**
   * Activate/deactivate product type
   * @param {String} id - Product type ID
   * @param {Boolean} isActive - New status
   * @returns {Object|null} Updated product type or null
   */
  async setTypeActiveStatus(id, isActive) {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("Invalid product type ID");
    }
    return await ProductType.findByIdAndUpdate(id, { isActive }, { new: true });
  }
}

module.exports = new ProductTypeService();
