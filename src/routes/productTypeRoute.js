const express = require("express");
const router = express.Router();
const productTypeController = require("../controllers/productTypeController");
// Add your auth middleware if needed, e.g. requireAdmin

// Create a new product type
router.post("/", productTypeController.createProductType);

// Get all product types
router.get("/", productTypeController.getAllProductTypes);

// Get product type by ID
router.get("/:id", productTypeController.getProductTypeById);

// Update product type by ID
router.post("/:id", productTypeController.updateProductType);

// Delete product type by ID
router.delete("/:id", productTypeController.deleteProductType);

// Activate/deactivate product type
router.post("/:id/active", productTypeController.setProductTypeActiveStatus);

module.exports = router;
