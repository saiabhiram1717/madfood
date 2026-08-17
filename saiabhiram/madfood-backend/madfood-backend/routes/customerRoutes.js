const router = require("express").Router();
const c = require("../controllers/customerController");
const auth = require("../middleware/authMiddleware");
const asyncHandler = require("../middleware/asyncHandler");

router.get("/restaurants", asyncHandler(c.restaurants));
router.get("/profile", auth, asyncHandler(c.profile));
router.patch("/profile", auth, asyncHandler(c.updateProfile));
router.get("/cart", auth, asyncHandler(c.getCart));
router.post("/cart", auth, asyncHandler(c.addCart));
router.patch("/cart/:itemId", auth, asyncHandler(c.updateCart));
router.delete("/cart", auth, asyncHandler(c.clearCart));
router.get("/loyalty", auth, asyncHandler(c.loyalty));
router.get("/wallet", auth, asyncHandler(c.wallet));
router.get("/coupons", auth, asyncHandler(c.coupons));

module.exports = router;
