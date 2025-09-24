const express = require("express");
const userRouter = require("./userRoutes"); // ./user.js
const productRouter = require("./productRoutes"); // ./product.js
const productTypeRouter = require("./productTypeRoute"); // ./productTypeRoute.js
const router = express.Router();

// Import other routers

// Mount userRouter at /users
router.use("/users", userRouter);

// Mount productRouter at /products
router.use("/products", productRouter);

// Mount productTypeRouter at /product-types
router.use("/product-types", productTypeRouter);

// Example root route
router.get("/", (req, res) => {
  res.send("Welcome to the API");
});

module.exports = router;
