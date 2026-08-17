const Order = require("../models/Order");
const Payment = require("../models/Payment");
const {
  createRazorpayOrder,
  verifyRazorpaySignature
} = require("../services/paymentService");

async function createPayment(req, res) {
  const order = await Order.findOne({
    _id: req.body.orderId,
    customer: req.user._id
  });

  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.paymentStatus === "paid") {
    return res.status(400).json({ message: "Order already paid" });
  }

  const razorpayOrder = await createRazorpayOrder(
    order.total,
    `order_${order._id}`
  );

  const payment = await Payment.create({
    order: order._id,
    user: req.user._id,
    amount: order.total,
    method: "razorpay",
    providerOrderId: razorpayOrder.id,
    status: "created"
  });

  res.json({
    keyId: process.env.RAZORPAY_KEY_ID,
    razorpayOrder,
    payment
  });
}

async function verify(req, res) {
  const {
    orderId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature
  } = req.body;

  const order = await Order.findOne({
    _id: orderId,
    customer: req.user._id
  });

  if (!order) return res.status(404).json({ message: "Order not found" });

  const payment = await Payment.findOne({ order: orderId, user: req.user._id, providerOrderId: razorpay_order_id });
  if (!payment) return res.status(400).json({ message: "Payment session does not match this order" });

  const valid = verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);

  if (!valid) {
    return res.status(400).json({ message: "Invalid payment signature" });
  }

  order.paymentStatus = "paid";
  await order.save();

  await Payment.findOneAndUpdate(
    { _id: payment._id, order: orderId, user: req.user._id },
    {
      providerPaymentId: razorpay_payment_id,
      signature: razorpay_signature,
      status: "paid"
    },
    { new: true }
  );

  res.json({ message: "Payment verified", order });
}

async function history(req, res) {
  res.json({
    payments: await Payment.find({ user: req.user._id })
      .populate("order", "total status createdAt")
      .sort("-createdAt")
  });
}

module.exports = {
  createPayment,
  verify,
  history
};
