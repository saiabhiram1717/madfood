const mongoose = require("mongoose");
const foodSchema = new mongoose.Schema({
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
  name: { type: String, required: true, trim: true },
  description: String,
  price: { type: Number, required: true, min: 0 },
  category: { type: String, required: true, index: true },
  diet_type: { type: String, enum: ["veg", "nonveg"], default: "veg", index: true },
  image_url: String,
  available: { type: Boolean, default: true },
  stock: { type: Number, default: 0, min: 0 },
  rating: { type: Number, default: 0 },
  ratingsCount: { type: Number, default: 0 }
}, { timestamps: true });
module.exports = mongoose.model("Food", foodSchema);
