const router = require("express").Router();
const c = require("../controllers/authController");
const authLimiter = require("../middleware/rateLimitMiddleware").authLimiter;
const asyncHandler = require("../middleware/asyncHandler");

router.post("/register", authLimiter, asyncHandler(c.register));
router.post("/login", authLimiter, asyncHandler(c.login));
router.post("/request-otp", authLimiter, asyncHandler(c.requestOtp));
router.post("/verify-otp", authLimiter, asyncHandler(c.verifyOtp));
router.post("/forgot-password", authLimiter, asyncHandler(c.requestPasswordReset));
router.post("/reset-password", authLimiter, asyncHandler(c.resetPassword));
router.get("/me", require("../middleware/authMiddleware"), asyncHandler(c.me));

module.exports = router;
