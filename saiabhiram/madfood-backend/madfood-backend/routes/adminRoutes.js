const router = require("express").Router();
const c = require("../controllers/adminController");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const asyncHandler = require("../middleware/asyncHandler");

router.use(auth, role("admin"));
router.get("/dashboard", asyncHandler(c.dashboard));
router.get("/users", asyncHandler(c.users));
router.patch("/users/:id/status", asyncHandler(c.updateUserStatus));
router.get("/restaurants", asyncHandler(c.restaurants));
router.patch("/restaurants/:id/status", asyncHandler(c.approveRestaurant));
router.get("/foods", asyncHandler(c.foods));
router.get("/orders", asyncHandler(c.orders));
router.post("/coupons", asyncHandler(c.createCoupon));
router.post("/notifications", asyncHandler(c.sendNotification));

module.exports = router;
