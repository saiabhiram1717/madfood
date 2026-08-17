const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true },
  balance: { type: Number, default: 0 },
  transactions: [{
    type: { type: String, enum: ["credit", "debit"] },
    amount: Number,
    reason: String,
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });
module.exports = mongoose.model("Wallet", schema);
