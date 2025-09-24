const express = require("express");
const router = express.Router();
const { body } = require("express-validator");
const upload = require("../middleware/multer");
const authMiddleware = require("../middleware/authMiddleware");
const validateMiddleware = require("../middleware/validateMiddleware");
const { requireAdmin } = require("../middleware/userMiddleware");

const productController = require("../controllers/productController");
const productMiddleware = require("../middleware/productMiddleware");
router.post(
  "/createProduct",
  authMiddleware,
  requireAdmin,
  validateMiddleware,
  upload.array("files", 5),
  productMiddleware.validateProductCreation,
  productMiddleware.handleValidationErrors,
  productController.createProduct
);

router.get("/getAllProducts", productController.getAllProducts);
module.exports = router;
