const Notification=require("../models/Notification");
async function list(req,res){res.json({notifications:await Notification.find({$or:[{recipient:req.user._id},{audience:"all"},{audience:`${req.user.role}s`}]}).sort("-createdAt")});}
async function read(req,res){const n=await Notification.findOneAndUpdate({_id:req.params.id,recipient:req.user._id},{read:true},{new:true});if(!n)return res.status(404).json({message:"Notification not found"});res.json({notification:n});}
module.exports={list,read};
