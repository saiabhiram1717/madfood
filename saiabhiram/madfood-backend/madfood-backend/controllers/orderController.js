const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Food = require("../models/Food");
const Order = require("../models/Order");
const Coupon = require("../models/Coupon");
const { notify } = require("../services/notificationService");

async function create(req, res) {
  const { address, deliveryInstructions, paymentMethod = "cod", couponCode } = req.body;
  if (!String(address || "").trim()) return res.status(400).json({ message: "Delivery address is required" });
  if (!["cod", "card", "upi", "razorpay"].includes(paymentMethod)) return res.status(400).json({ message: "Invalid payment method" });

  const cart = await Cart.findOne({ user: req.user._id }).populate({
    path: "items.food",
    select: "name price restaurant available stock"
  });
  if (!cart || !cart.items.length) return res.status(400).json({ message: "Cart is empty" });

  const invalid = cart.items.find(i => !i.food || !i.food.available || i.quantity > (i.food.stock ?? Infinity));
  if (invalid) return res.status(409).json({ message: "One or more cart items are unavailable or out of stock" });

  const restaurantIds = [...new Set(cart.items.map(i => i.food.restaurant.toString()))];
  if (restaurantIds.length !== 1) return res.status(400).json({ message: "Cart must contain items from one restaurant" });

  const restaurant = restaurantIds[0];
  const items = cart.items.map(i => ({
    food: i.food._id, name: i.food.name, quantity: i.quantity,
    price: i.food.price, restaurant: i.food.restaurant
  }));
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);

  let discount = 0;
  let appliedCoupon = null;
  if (couponCode) {
    const code = String(couponCode).trim().toUpperCase();
    appliedCoupon = await Coupon.findOneAndUpdate(
      {
        code, active: true,
        $and: [
          { $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] },
          { $or: [{ usageLimit: null }, { $expr: { $lt: ["$usedCount", "$usageLimit"] } }] }
        ]
      },
      { $inc: { usedCount: 1 } },
      { new: true }
    );
    if (!appliedCoupon) return res.status(400).json({ message: "Coupon is invalid, expired, or exhausted" });
    if (subtotal < appliedCoupon.minOrder) {
      await Coupon.updateOne({ _id: appliedCoupon._id }, { $inc: { usedCount: -1 } });
      return res.status(400).json({ message: `Minimum order value is ₹${appliedCoupon.minOrder}` });
    }
    discount = appliedCoupon.type === "percentage" ? subtotal * appliedCoupon.value / 100 : appliedCoupon.value;
    if (appliedCoupon.maxDiscount) discount = Math.min(discount, appliedCoupon.maxDiscount);
  }

  const deliveryFee = subtotal >= 499 ? 0 : 40;
  const total = Math.max(0, subtotal + deliveryFee - discount);

  const order = await Order.create({
    customer: req.user._id, restaurant, items, address: String(address).trim(),
    deliveryInstructions, paymentMethod, couponCode: appliedCoupon?.code,
    subtotal, deliveryFee, discount, total,
    paymentStatus: paymentMethod === "cod" ? "pending" : "pending"
  });

  await Cart.updateOne({ _id: cart._id }, { $set: { items: [] } });
  await notify(req.user._id, "Order placed", `Your order ${order._id} has been placed.`);
  if (global.io) {
    global.io.to(`restaurant:${restaurant}`).emit("order:new", order);
    global.io.to(`user:${req.user._id}`).emit("order:update", order);
    global.io.to(`customer:${req.user._id}`).emit("order:update", order);
  }
  res.status(201).json({ order });
}

async function mine(req, res) {
  res.json({ orders: await Order.find({ customer: req.user._id }).populate("restaurant", "name").populate("deliveryPartner", "fullname phone").sort("-createdAt") });
}
async function get(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid order ID" });
  const o = await Order.findById(req.params.id).populate("restaurant").populate("customer", "fullname phone").populate("deliveryPartner", "fullname phone");
  if (!o) return res.status(404).json({ message: "Order not found" });
  if (req.user.role === "customer" && o.customer._id.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Forbidden" });
  res.json({ order: o });
}
async function cancel(req, res) {
  const o = await Order.findOneAndUpdate(
    { _id: req.params.id, customer: req.user._id, status: { $in: ["placed", "confirmed"] } },
    { status: "cancelled", cancellationReason: String(req.body.reason || "Cancelled by customer").slice(0, 500) },
    { new: true }
  );
  if (!o) return res.status(400).json({ message: "Order cannot be cancelled now" });
  if (global.io) {
    global.io.to(`order:${o._id}`).emit("order:update", o);
    global.io.to(`user:${o.customer}`).emit("order:update", o);
    global.io.to(`customer:${o.customer}`).emit("order:update", o);
  }
  res.json({ order: o });
}
module.exports = { create, mine, get, cancel };
