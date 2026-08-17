const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  image_url: String,
  active: { type: Boolean, default: true }
}, { timestamps: true });
module.exports = mongoose.model("Category", schema);
