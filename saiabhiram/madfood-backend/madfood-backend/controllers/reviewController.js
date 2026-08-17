const Review = require("../models/Review");
const Order = require("../models/Order");
const Restaurant = require("../models/Restaurant");
const Food = require("../models/Food");

async function create(req, res) {
  const {
    orderId,
    restaurantId,
    foodId,
    rating,
    comment = ""
  } = req.body;

  const numericRating = Number(rating);

  if (!orderId || !Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ message: "Rating must be an integer from 1 to 5" });
  }

  const order = await Order.findOne({
    _id: orderId,
    customer: req.user._id,
    status: "delivered"
  });

  if (!order) {
    return res.status(400).json({
      message: "Review allowed only for delivered orders"
    });
  }

  const restaurant = restaurantId || order.restaurant;

  if (String(restaurant) !== String(order.restaurant)) {
    return res.status(400).json({ message: "Restaurant does not match the order" });
  }

  const exists = await Review.findOne({
    user: req.user._id,
    order: orderId,
    ...(foodId ? { food: foodId } : {})
  });

  if (exists) return res.status(409).json({ message: "Already reviewed" });

  const review = await Review.create({
    user: req.user._id,
    restaurant,
    food: foodId || undefined,
    order: orderId,
    rating: numericRating,
    comment: String(comment).trim()
  });

  const restaurantReviews = await Review.find({
    restaurant: review.restaurant,
    status: "visible"
  });

  const restaurantAverage =
    restaurantReviews.reduce((sum, item) => sum + item.rating, 0) /
    (restaurantReviews.length || 1);

  await Restaurant.findByIdAndUpdate(review.restaurant, {
    rating: Number(restaurantAverage.toFixed(1)),
    ratingsCount: restaurantReviews.length
  });

  if (foodId) {
    const foodReviews = await Review.find({
      food: foodId,
      status: "visible"
    });

    const foodAverage =
      foodReviews.reduce((sum, item) => sum + item.rating, 0) /
      (foodReviews.length || 1);

    await Food.findByIdAndUpdate(foodId, {
      rating: Number(foodAverage.toFixed(1)),
      ratingsCount: foodReviews.length
    });
  }

  res.status(201).json({ review });
}

async function list(req, res) {
  res.json({
    reviews: await Review.find({
      restaurant: req.params.restaurantId,
      status: "visible"
    })
      .populate("user", "fullname")
      .populate("food", "name")
      .sort("-createdAt")
  });
}

module.exports = { create, list };
