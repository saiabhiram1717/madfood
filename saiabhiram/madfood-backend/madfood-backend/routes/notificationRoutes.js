const router=require("express").Router();
const c=require("../controllers/notificationController");
const auth=require("../middleware/authMiddleware");
const asyncHandler=require("../middleware/asyncHandler");
router.use(auth);
router.get("/",asyncHandler(c.list));
router.patch("/:id/read",asyncHandler(c.read));
module.exports=router;
