const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true },
  points: { type: Number, default: 0 },
  tier: { type: String, enum: ["bronze", "silver", "gold", "platinum"], default: "bronze" }
}, { timestamps: true });
module.exports = mongoose.model("Loyalty", schema);
