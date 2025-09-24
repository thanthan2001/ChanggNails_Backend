const productTypeService = require("../services/productTypeService");

/**
 * Product Type Controller
 * Handles HTTP requests and responses for product type operations
 * Delegates business logic to productTypeService
 */

// @desc    Create a new product type
// @route   POST /api/product-types
// @access  Private/Admin
const createProductType = async (req, res, next) => {
  try {
    const { name, description, iconUrl, isActive } = req.body;
    const type = await productTypeService.createType({
      name,
      description,
      iconUrl,
      isActive,
    });
    res.status(201).json({
      success: true,
      message: "Product type created successfully",
      data: type,
    });
  } catch (error) {
    if (error.message.includes("already exists")) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
};

// @desc    Get all product types
// @route   GET /api/product-types
// @access  Public
const getAllProductTypes = async (req, res, next) => {
  try {
    const types = await productTypeService.getAllTypes();
    res.status(200).json({
      success: true,
      message: "Product types retrieved successfully",
      data: types,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get product type by ID
// @route   GET /api/product-types/:id
// @access  Public
const getProductTypeById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const type = await productTypeService.getTypeById(id);
    if (!type) {
      return res
        .status(404)
        .json({ success: false, message: "Product type not found" });
    }
    res.status(200).json({
      success: true,
      message: "Product type retrieved successfully",
      data: type,
    });
  } catch (error) {
    if (error.message.includes("Invalid product type ID")) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
};

// @desc    Update product type by ID
// @route   PUT /api/product-types/:id
// @access  Private/Admin
const updateProductType = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, iconUrl, isActive } = req.body;
    const updatedType = await productTypeService.updateType(id, {
      name,
      description,
      iconUrl,
      isActive,
    });
    if (!updatedType) {
      return res
        .status(404)
        .json({ success: false, message: "Product type not found" });
    }
    res.status(200).json({
      success: true,
      message: "Product type updated successfully",
      data: updatedType,
    });
  } catch (error) {
    if (
      error.message.includes("already exists") ||
      error.message.includes("Invalid product type ID")
    ) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
};

// @desc    Delete product type by ID
// @route   DELETE /api/product-types/:id
// @access  Private/Admin
const deleteProductType = async (req, res, next) => {
  try {
    const { id } = req.params;
    const success = await productTypeService.deleteType(id);
    if (!success) {
      return res
        .status(404)
        .json({ success: false, message: "Product type not found" });
    }
    res.status(200).json({
      success: true,
      message: "Product type deleted successfully",
    });
  } catch (error) {
    if (error.message.includes("Invalid product type ID")) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
};

// @desc    Activate/deactivate product type
// @route   PATCH /api/product-types/:id/active
// @access  Private/Admin
const setProductTypeActiveStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;
    const updatedType = await productTypeService.setTypeActiveStatus(
      id,
      isActive
    );
    if (!updatedType) {
      return res
        .status(404)
        .json({ success: false, message: "Product type not found" });
    }
    res.status(200).json({
      success: true,
      message: `Product type ${
        isActive ? "activated" : "deactivated"
      } successfully`,
      data: updatedType,
    });
  } catch (error) {
    if (error.message.includes("Invalid product type ID")) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
};

module.exports = {
  createProductType,
  getAllProductTypes,
  getProductTypeById,
  updateProductType,
  deleteProductType,
  setProductTypeActiveStatus,
};
