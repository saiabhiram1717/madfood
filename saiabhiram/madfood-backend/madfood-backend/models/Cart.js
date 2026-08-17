const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true, required: true },
  items: [{
    food: { type: mongoose.Schema.Types.ObjectId, ref: "Food" },
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant" },
    quantity: { type: Number, min: 1, default: 1 }
  }]
}, { timestamps: true });
module.exports = mongoose.model("Cart", schema);
