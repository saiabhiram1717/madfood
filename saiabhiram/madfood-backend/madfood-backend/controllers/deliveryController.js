const Order = require("../models/Order");
async function available(req,res){res.json({orders:await Order.find({status:"ready",deliveryPartner:null}).populate("restaurant","name address contact_number").populate("customer","fullname phone address").sort("createdAt")});}
async function accept(req,res){
  const o=await Order.findOneAndUpdate({_id:req.params.id,status:"ready",deliveryPartner:null},{deliveryPartner:req.user._id,status:"picked_up"},{new:true});
  if(!o)return res.status(409).json({message:"Order already assigned or unavailable"});
  if(global.io)global.io.to(`order:${o._id}`).emit("order:update",o);
  res.json({order:o});
}
async function mine(req,res){res.json({orders:await Order.find({deliveryPartner:req.user._id}).populate("restaurant","name address").populate("customer","fullname phone address").sort("-createdAt")});}
async function updateStatus(req,res){
  const allowed={picked_up:["in_transit"],in_transit:["delivered"]};
  const {status}=req.body;
  const o=await Order.findOne({ _id:req.params.id, deliveryPartner:req.user._id });
  if(!o)return res.status(404).json({message:"Assigned order not found"});
  if(!allowed[o.status]?.includes(status))return res.status(400).json({message:`Invalid status transition from ${o.status} to ${status}`});
  o.status=status;
  if(status==="delivered"){o.deliveredAt=new Date(); if(o.paymentMethod==="cod")o.paymentStatus="paid";}
  await o.save();
  if(global.io)global.io.to(`order:${o._id}`).emit("order:update",o);
  res.json({order:o});
}
module.exports={available,accept,mine,updateStatus};
