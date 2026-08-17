const router=require("express").Router();
const c=require("../controllers/paymentController");
const auth=require("../middleware/authMiddleware");
const asyncHandler=require("../middleware/asyncHandler");
router.use(auth);
router.post("/create-order",asyncHandler(c.createPayment));
router.post("/verify",asyncHandler(c.verify));
router.get("/history",asyncHandler(c.history));
module.exports=router;
