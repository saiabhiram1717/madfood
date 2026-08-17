const mongoose = require("mongoose");
const restaurantSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true },
  address: String,
  city: String,
  cuisine: String,
  contact_number: String,
  fssai_license: String,
  image_url: String,
  status: { type: String, enum: ["pending", "approved", "rejected", "suspended"], default: "pending", index: true },
  isOpen: { type: Boolean, default: true },
  rating: { type: Number, default: 0 },
  ratingsCount: { type: Number, default: 0 },
  openingTime: String,
  closingTime: String
}, { timestamps: true });
module.exports = mongoose.model("Restaurant", restaurantSchema);
