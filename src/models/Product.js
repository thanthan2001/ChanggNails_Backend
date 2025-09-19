const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Name is required"],
    trim: true,
    maxlength: [50, "Name cannot be more than 50 characters"],
  },
  price: {
    type: Number,
    required: [true, "Price is required"],
    min: [0, "Price cannot be negative"],
    max: [1000000, "Price seems too high"],
    default: 200000,
  },
  type: {
    type: [String],
    enum: [
      "Nails Box",
      "Nails Gel",
      "Nails Polish",
      "Nails Tools",
      "Nails Care",
      "Nails Accessories",
      "Nails Art",
    ],
    default: ["Nails Art"],
  },
  imgUrlList: {
    type: [String],
    default: [
      "https://d2opxh93rbxzdn.cloudfront.net/original/2X/4/40cfa8ca1f24ac29cfebcb1460b5cafb213b6105.png",
    ],
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Remove password from JSON output
productSchema.methods.toJSON = function () {
  const userObject = this.toObject();
  delete userObject.password;
  return userObject;
};

module.exports = mongoose.model("products", productSchema);
