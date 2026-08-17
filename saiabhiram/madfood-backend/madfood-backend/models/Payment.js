const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  amount: Number,
  currency: { type: String, default: "INR" },
  method: String,
  provider: { type: String, default: "razorpay" },
  providerOrderId: String,
  providerPaymentId: String,
  signature: String,
  status: { type: String, enum: ["created", "paid", "failed", "refunded"], default: "created" }
}, { timestamps: true });
module.exports = mongoose.model("Payment", schema);
