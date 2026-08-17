const mongoose = require("mongoose");
const itemSchema = new mongoose.Schema({
  food: { type: mongoose.Schema.Types.ObjectId, ref: "Food", required: true },
  name: String,
  quantity: { type: Number, min: 1, required: true },
  price: { type: Number, min: 0, required: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
  deliveryPartner: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  items: [itemSchema],
  address: { type: String, required: true },
  deliveryInstructions: String,
  subtotal: Number,
  deliveryFee: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  total: Number,
  couponCode: String,
  paymentMethod: { type: String, enum: ["cod", "card", "upi", "razorpay"], default: "cod" },
  paymentStatus: { type: String, enum: ["pending", "paid", "failed", "refunded"], default: "pending" },
  status: { type: String, enum: ["placed", "confirmed", "preparing", "ready", "picked_up", "in_transit", "delivered", "cancelled"], default: "placed", index: true },
  cancellationReason: String,
  deliveredAt: Date
}, { timestamps: true });

module.exports = mongoose.model("Order", orderSchema);
