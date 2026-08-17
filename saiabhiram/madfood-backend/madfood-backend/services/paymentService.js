const crypto = require("crypto");
const getRazorpay = require("../config/razorpay");

async function createRazorpayOrder(amount, receipt) {
  const razorpay = getRazorpay();
  return razorpay.orders.create({
    amount: Math.round(amount * 100),
    currency: "INR",
    receipt,
    payment_capture: 1
  });
}
function verifyRazorpaySignature(orderId, paymentId, signature) {
  const body = `${orderId}|${paymentId}`;
  const expected = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(body).digest("hex");
  return expected === signature;
}
module.exports = { createRazorpayOrder, verifyRazorpaySignature };
