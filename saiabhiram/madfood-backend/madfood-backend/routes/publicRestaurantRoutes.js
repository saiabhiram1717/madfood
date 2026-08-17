const router = require("express").Router();
const { restaurants } = require("../controllers/customerController");
const asyncHandler = require("../middleware/asyncHandler");

router.get("/", asyncHandler(restaurants));

module.exports = router;
