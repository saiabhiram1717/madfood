const router = require("express").Router();
const c = require("../controllers/orderController");
const auth = require("../middleware/authMiddleware");
const asyncHandler = require("../middleware/asyncHandler");

router.use(auth);
router.post("/", asyncHandler(c.create));
router.get("/mine", asyncHandler(c.mine));
router.get("/:id", asyncHandler(c.get));
router.patch("/:id/cancel", asyncHandler(c.cancel));

module.exports = router;
