const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  audience: { type: String, enum: ["user", "all", "customers", "restaurants", "delivery"], default: "user" },
  title: { type: String, required: true },
  message: { type: String, required: true },
  read: { type: Boolean, default: false }
}, { timestamps: true });
module.exports = mongoose.model("Notification", schema);
