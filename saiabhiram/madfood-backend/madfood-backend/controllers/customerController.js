const Restaurant = require("../models/Restaurant");
const Food = require("../models/Food");
const Cart = require("../models/Cart");
const Coupon = require("../models/Coupon");
const Loyalty = require("../models/Loyalty");
const Wallet = require("../models/Wallet");

async function restaurants(req, res) {
  const q = { status: "approved" };
  if (req.query.search) q.name = new RegExp(String(req.query.search).trim(), "i");

  const list = await Restaurant.find(q).sort({ rating: -1, createdAt: -1 }).lean();
  res.json({ restaurants: list });
}

async function getCart(req, res) {
  let cart = await Cart.findOne({ user: req.user._id })
    .populate("items.food")
    .populate("items.restaurant");

  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] });
  }

  res.json({ cart });
}

async function addCart(req, res) {
  const foodId = String(req.body.foodId || "");
  const quantity = Number(req.body.quantity ?? 1);

  if (!foodId || !Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({ message: "Valid foodId and quantity are required" });
  }

  const food = await Food.findOne({ _id: foodId, available: true })
    .populate("restaurant");

  if (!food || !food.restaurant || food.restaurant.status !== "approved") {
    return res.status(404).json({ message: "Food unavailable" });
  }

  if (food.stock > 0 && quantity > food.stock) {
    return res.status(400).json({ message: "Requested quantity exceeds available stock" });
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

  const item = cart.items.find(i => i.food.toString() === foodId);

  if (item) {
    const nextQuantity = item.quantity + quantity;
    if (food.stock > 0 && nextQuantity > food.stock) {
      return res.status(400).json({ message: "Requested quantity exceeds available stock" });
    }
    item.quantity = nextQuantity;
  } else {
    cart.items.push({
      food: food._id,
      restaurant: food.restaurant._id,
      quantity
    });
  }

  await cart.save();
  await cart.populate("items.food items.restaurant");

  res.json({ cart });
}

async function updateCart(req, res) {
  const quantity = Number(req.body.quantity);

  if (!Number.isInteger(quantity) || quantity < 0) {
    return res.status(400).json({ message: "Quantity must be a non-negative integer" });
  }

  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart?.items.id(req.params.itemId);

  if (!item) {
    return res.status(404).json({ message: "Cart item not found" });
  }

  if (quantity === 0) {
    item.deleteOne();
  } else {
    const food = await Food.findById(item.food);
    if (!food || !food.available) {
      return res.status(400).json({ message: "Food is no longer available" });
    }
    if (food.stock > 0 && quantity > food.stock) {
      return res.status(400).json({ message: "Requested quantity exceeds available stock" });
    }
    item.quantity = quantity;
  }

  await cart.save();
  await cart.populate("items.food items.restaurant");

  res.json({ cart });
}

async function clearCart(req, res) {
  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { items: [] },
    { upsert: true }
  );

  res.json({ message: "Cart cleared" });
}

async function profile(req, res) {
  res.json({ user: req.user });
}

async function updateProfile(req, res) {
  const allowed = ["fullname", "address", "phone", "avatar"];

  for (const key of allowed) {
    if (req.body[key] !== undefined) req.user[key] = req.body[key];
  }

  await req.user.save();
  res.json({ user: req.user });
}

async function loyalty(req, res) {
  let loyalty = await Loyalty.findOne({ user: req.user._id });
  if (!loyalty) loyalty = await Loyalty.create({ user: req.user._id });
  res.json({ loyalty });
}

async function wallet(req, res) {
  let wallet = await Wallet.findOne({ user: req.user._id });
  if (!wallet) wallet = await Wallet.create({ user: req.user._id });
  res.json({ wallet });
}

async function coupons(req, res) {
  const coupons = await Coupon.find({
    active: true,
    $or: [
      { expiresAt: null },
      { expiresAt: { $gt: new Date() } }
    ]
  }).sort("-createdAt");

  res.json({ coupons });
}

module.exports = {
  restaurants,
  getCart,
  addCart,
  updateCart,
  clearCart,
  profile,
  updateProfile,
  loyalty,
  wallet,
  coupons
};
