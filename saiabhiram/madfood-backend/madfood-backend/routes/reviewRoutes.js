const router=require("express").Router();
const c=require("../controllers/reviewController");
const auth=require("../middleware/authMiddleware");
const asyncHandler=require("../middleware/asyncHandler");
router.get("/restaurant/:restaurantId",asyncHandler(c.list));
router.post("/",auth,asyncHandler(c.create));
module.exports=router;
