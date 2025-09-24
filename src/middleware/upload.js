const multer = require("multer");

// lưu file tạm ở /uploads trước khi đẩy lên Cloudinary
const upload = multer({ dest: "uploads/" });

module.exports = upload;
