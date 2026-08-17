const User = require("../models/User");
const Restaurant = require("../models/Restaurant");
const Food = require("../models/Food");
const Order = require("../models/Order");
const Notification = require("../models/Notification");
const Coupon = require("../models/Coupon");
const Loyalty = require("../models/Loyalty");

const USER_STATUSES = ["active", "blocked", "rejected", "pending"];
const RESTAURANT_STATUSES = ["approved", "rejected", "suspended", "pending"];

async function dashboard(req, res) {
  const [users, restaurants, foods, orders, revenueAgg] = await Promise.all([
    User.countDocuments(),
    Restaurant.countDocuments(),
    Food.countDocuments(),
    Order.countDocuments(),
    Order.aggregate([
      { $match: { status: "delivered", paymentStatus: "paid" } },
      { $group: { _id: null, total: { $sum: "$total" } } }
    ])
  ]);

  res.json({
    users,
    restaurants,
    foods,
    orders,
    revenue: revenueAgg[0]?.total || 0
  });
}

async function users(req, res) {
  const [users, loyalty] = await Promise.all([
    User.find().select("-otpHash -otpExpiresAt").sort("-createdAt"),
    Loyalty.find().populate("user", "_id fullname")
  ]);

  const loyaltyMap = new Map();
  for (const entry of loyalty) {
    loyaltyMap.set(String(entry.user?._id || entry.user), Number(entry.points || 0));
  }

  const enrichedUsers = users.map(user => ({
    ...user.toObject(),
    loyalty: loyaltyMap.get(String(user._id)) || 0
  }));

  res.json({ users: enrichedUsers });
}

async function updateUserStatus(req, res) {
  const status = String(req.body.status || "");

  if (!USER_STATUSES.includes(status)) {
    return res.status(400).json({ message: "Invalid user status" });
  }

  if (String(req.params.id) === String(req.user._id) && status !== "active") {
    return res.status(400).json({ message: "You cannot disable your own admin account" });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  ).select("-otpHash -otpExpiresAt");

  if (!user) return res.status(404).json({ message: "User not found" });

  res.json({ user });
}

async function restaurants(req, res) {
  const [restaurants, revenueByRestaurant] = await Promise.all([
    Restaurant.find().populate("owner", "fullname email phone status").sort("-createdAt"),
    Order.aggregate([
      { $match: { status: "delivered", paymentStatus: "paid" } },
      { $group: { _id: "$restaurant", total: { $sum: "$total" } } }
    ])
  ]);

  const revenueMap = new Map();
  for (const entry of revenueByRestaurant) {
    revenueMap.set(String(entry._id), Number(entry.total || 0));
  }

  res.json({
    restaurants: restaurants.map(restaurant => ({
      ...restaurant.toObject(),
      revenue: revenueMap.get(String(restaurant._id)) || 0
    }))
  });
}

async function approveRestaurant(req, res) {
  const status = String(req.body.status || "approved");

  if (!RESTAURANT_STATUSES.includes(status)) {
    return res.status(400).json({ message: "Invalid restaurant status" });
  }

  const restaurant = await Restaurant.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  );

  if (!restaurant) return res.status(404).json({ message: "Restaurant not found" });

  const userStatus =
    status === "approved" ? "active" :
    status === "rejected" ? "rejected" :
    "pending";

  await User.findByIdAndUpdate(
    restaurant.owner,
    { status: userStatus },
    { runValidators: true }
  );

  res.json({ restaurant });
}

async function foods(req, res) {
  res.json({
    foods: await Food.find()
      .populate("restaurant", "name status")
      .sort("-createdAt")
  });
}

async function orders(req, res) {
  res.json({
    orders: await Order.find()
      .populate("customer", "fullname phone")
      .populate("restaurant", "name")
      .populate("deliveryPartner", "fullname phone")
      .sort("-createdAt")
  });
}

async function createCoupon(req, res) {
  const code = String(req.body.code || "").trim().toUpperCase();

  if (!code) return res.status(400).json({ message: "Coupon code is required" });

  const coupon = await Coupon.create({
    ...req.body,
    code
  });

  res.status(201).json({ coupon });
}

async function sendNotification(req, res) {
  if (!req.body.title || !req.body.message) {
    return res.status(400).json({ message: "Title and message are required" });
  }

  const notification = await Notification.create({
    audience: req.body.audience || "all",
    title: req.body.title,
    message: req.body.message,
    recipient: req.body.recipient || undefined
  });

  if (notification.recipient && global.io) {
    global.io
      .to(`user:${notification.recipient}`)
      .emit("notification:new", notification);
  }

  res.status(201).json({ notification });
}

module.exports = {
  dashboard,
  users,
  updateUserStatus,
  restaurants,
  approveRestaurant,
  foods,
  orders,
  createCoupon,
  sendNotification
};
