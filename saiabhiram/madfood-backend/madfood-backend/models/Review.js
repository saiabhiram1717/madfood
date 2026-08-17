const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true },
  food: { type: mongoose.Schema.Types.ObjectId, ref: "Food" },
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, maxlength: 1000 },
  status: { type: String, enum: ["visible", "hidden"], default: "visible" }
}, { timestamps: true });
module.exports = mongoose.model("Review", schema);
