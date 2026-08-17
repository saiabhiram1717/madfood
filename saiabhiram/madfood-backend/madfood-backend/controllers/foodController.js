const Food = require("../models/Food");
const Restaurant = require("../models/Restaurant");
const cloudinary = require("../config/cloudinary");

async function list(req, res) {
  const q = { available: true };

  if (req.query.restaurant) q.restaurant = req.query.restaurant;
  if (req.query.category) q.category = req.query.category;
  if (req.query.diet_type) q.diet_type = req.query.diet_type;

  if (req.query.search) {
    const search = new RegExp(String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    q.$or = [{ name: search }, { category: search }];
  }

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const menu = await Food.find(q)
    .populate({
      path: "restaurant",
      match: { status: "approved" },
      select: "name address cuisine status"
    })
    .sort("-createdAt")
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  res.json({ menu: menu.filter(item => item.restaurant), page, limit });
}

async function get(req, res) {
  const food = await Food.findById(req.params.id)
    .populate("restaurant", "name address cuisine status");

  if (!food || food.restaurant?.status !== "approved") {
    return res.status(404).json({ message: "Food not found" });
  }

  res.json({ food });
}

async function create(req, res) {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });

  if (!restaurant) {
    return res.status(404).json({ message: "Restaurant not found" });
  }

  if (restaurant.status !== "approved") {
    return res.status(403).json({ message: "Restaurant is not approved yet" });
  }

  let image_url = req.body.image_url;

  if (req.file && process.env.CLOUDINARY_CLOUD_NAME) {
    image_url = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: "madfood/foods" },
        (error, result) => error ? reject(error) : resolve(result.secure_url)
      );
      stream.end(req.file.buffer);
    });
  }

  const food = await Food.create({
    ...req.body,
    restaurant: restaurant._id,
    price: Number(req.body.price),
    stock: Number(req.body.stock || 0),
    available: req.body.available !== "false" && req.body.available !== false,
    image_url
  });

  res.status(201).json({ food });
}

async function update(req, res) {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });

  if (!restaurant) return res.status(404).json({ message: "Restaurant not found" });

  const updates = { ...req.body };
  delete updates.restaurant;

  const food = await Food.findOneAndUpdate(
    { _id: req.params.id, restaurant: restaurant._id },
    updates,
    { new: true, runValidators: true }
  );

  if (!food) return res.status(404).json({ message: "Food not found" });

  res.json({ food });
}

async function remove(req, res) {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });

  if (!restaurant) return res.status(404).json({ message: "Restaurant not found" });

  const food = await Food.findOneAndDelete({
    _id: req.params.id,
    restaurant: restaurant._id
  });

  if (!food) return res.status(404).json({ message: "Food not found" });

  res.json({ message: "Food deleted" });
}

module.exports = { list, get, create, update, remove };
