require("dotenv").config();
const bcrypt=require("bcryptjs");
const connectDB=require("./config/db");
const User=require("./models/User");
const Restaurant=require("./models/Restaurant");
const Food=require("./models/Food");
(async()=>{
  await connectDB();
  const adminEmail = process.env.ADMIN_EMAIL || "admin@madfood.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin2026";

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      fullname: "MadFood Admin",
      email: adminEmail,
      phone: process.env.ADMIN_PHONE || "9999999999",
      password: adminPassword,
      role: "admin",
      status: "active"
    });
  }

  let customer = await User.findOne({ email: "demo@madfood.com" });
  if (!customer) {
    customer = await User.create({
      fullname: "Demo Customer",
      email: "demo@madfood.com",
      phone: "9000000002",
      password: "123456",
      role: "customer",
      status: "active"
    });
  }

  let owner = await User.findOne({ email: "demo.restaurant@madfood.com" });
  if (!owner) {
    owner = await User.create({
      fullname: "Demo Restaurant Owner",
      email: "demo.restaurant@madfood.com",
      phone: "9000000001",
      password: "restaurant123",
      role: "restaurant",
      status: "active"
    });
  }

  let r = await Restaurant.findOne({ owner: owner._id });
  if(!r) r=await Restaurant.create({owner:owner._id,name:"MadFood Bistro",address:"Madanapalle, Andhra Pradesh",city:"Madanapalle",cuisine:"Multi-Cuisine",contact_number:"9000000001",fssai_license:"FSSAI-DEMO",status:"approved",rating:4.5});
  if(await Food.countDocuments({restaurant:r._id})===0) await Food.insertMany([
    {restaurant:r._id,name:"Chicken Biryani",description:"Aromatic basmati biryani",price:220,category:"Biryani",diet_type:"nonveg",available:true,stock:100},
    {restaurant:r._id,name:"Paneer Biryani",description:"Fragrant vegetarian biryani",price:190,category:"Biryani",diet_type:"veg",available:true,stock:100},
    {restaurant:r._id,name:"Masala Dosa",description:"Crispy dosa with chutney",price:100,category:"South Indian",diet_type:"veg",available:true,stock:100}
  ]);
  console.log("Seed completed.");
  console.log("Admin:", adminEmail, "/", adminPassword);
  console.log("Customer demo: demo@madfood.com / 123456");
  console.log("Restaurant demo: demo.restaurant@madfood.com / restaurant123");
  process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
