const cloudinary = require("../config/cloudinary");

/**
 * Uploads a file to Cloudinary
 * @param {string} filePath - Local path to the file
 * @param {Object} options - Cloudinary upload options
 * @returns {Promise<Object>} - Cloudinary upload result
 */
const uploadToCloudinary = async (filePath, options = {}) => {
  return await cloudinary.uploader.upload(filePath, {
    resource_type: "auto",
    ...options,
  });
};

module.exports = {
  uploadToCloudinary,
};
