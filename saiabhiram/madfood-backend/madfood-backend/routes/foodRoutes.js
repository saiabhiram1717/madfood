const router = require("express").Router();
const c = require("../controllers/foodController");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");
const asyncHandler = require("../middleware/asyncHandler");

router.get("/", asyncHandler(c.list));
router.get("/:id", asyncHandler(c.get));
router.post("/", auth, role("restaurant"), upload.single("image"), asyncHandler(c.create));
router.patch("/:id", auth, role("restaurant"), asyncHandler(c.update));
router.delete("/:id", auth, role("restaurant"), asyncHandler(c.remove));

module.exports = router;
