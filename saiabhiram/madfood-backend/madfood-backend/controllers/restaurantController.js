const Restaurant = require("../models/Restaurant");
const Food = require("../models/Food");
const Order = require("../models/Order");

const STATUS_TRANSITIONS = {
  placed: ["confirmed", "cancelled"], confirmed: ["preparing", "cancelled"], preparing: ["ready", "cancelled"], ready: ["cancelled"], picked_up: [], in_transit: [], delivered: [], cancelled: []
};

const VALID_STATUSES = [
  "placed",
  "confirmed",
  "preparing",
  "ready",
  "picked_up",
  "in_transit",
  "delivered",
  "cancelled"
];

async function myRestaurant(req, res) {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) return res.status(404).json({ message: "Restaurant not found" });
  res.json({ restaurant });
}

async function updateRestaurant(req, res) {
  const allowed = [
    "name", "address", "city", "cuisine", "contact_number",
    "fssai_license", "image_url", "isOpen", "openingTime", "closingTime"
  ];

  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const restaurant = await Restaurant.findOneAndUpdate(
    { owner: req.user._id },
    updates,
    { new: true, runValidators: true }
  );

  if (!restaurant) return res.status(404).json({ message: "Restaurant not found" });

  res.json({ restaurant });
}

async function dashboard(req, res) {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });

  if (!restaurant) return res.status(404).json({ message: "Restaurant not found" });

  const [orders, foods, revenue] = await Promise.all([
    Order.countDocuments({ restaurant: restaurant._id }),
    Food.countDocuments({ restaurant: restaurant._id }),
    Order.aggregate([
      {
        $match: {
          restaurant: restaurant._id,
          status: "delivered",
          paymentStatus: "paid"
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$total" }
        }
      }
    ])
  ]);

  res.json({
    restaurant,
    stats: {
      orders,
      foods,
      revenue: revenue[0]?.total || 0
    }
  });
}

async function orders(req, res) {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });

  if (!restaurant) return res.status(404).json({ message: "Restaurant not found" });

  res.json({
    orders: await Order.find({ restaurant: restaurant._id })
      .populate("customer", "fullname phone")
      .populate("deliveryPartner", "fullname phone")
      .sort("-createdAt")
  });
}

async function updateOrder(req, res) {
  const status = String(req.body.status || "");

  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({
      message: `Invalid order status. Allowed: ${VALID_STATUSES.join(", ")}`
    });
  }

  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) return res.status(404).json({ message: "Restaurant not found" });

  const order = await Order.findOne({ _id: req.params.id, restaurant: restaurant._id });
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.status !== status && !STATUS_TRANSITIONS[order.status]?.includes(status)) {
    return res.status(400).json({ message: `Invalid status transition from ${order.status} to ${status}` });
  }
  order.status = status;
  if (status === "delivered") order.deliveredAt = new Date();
  await order.save();

  if (!order) return res.status(404).json({ message: "Order not found" });

  if (global.io) {
    global.io.to(`order:${order._id}`).emit("order:update", order);
    global.io.to(`user:${order.customer}`).emit("order:update", order);
    global.io.to(`customer:${order.customer}`).emit("order:update", order);
  }

  res.json({ order });
}

module.exports = {
  myRestaurant,
  updateRestaurant,
  dashboard,
  orders,
  updateOrder
};
