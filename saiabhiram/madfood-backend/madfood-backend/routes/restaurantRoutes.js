const router = require("express").Router();
const c = require("../controllers/restaurantController");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const asyncHandler = require("../middleware/asyncHandler");

router.use(auth, role("restaurant"));
router.get("/me", asyncHandler(c.myRestaurant));
router.get("/dashboard", asyncHandler(c.dashboard));
router.patch("/me", asyncHandler(c.updateRestaurant));
router.get("/orders", asyncHandler(c.orders));
router.patch("/orders/:id/status", asyncHandler(c.updateOrder));

module.exports = router;
