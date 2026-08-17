const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({
  fullname: { type: String, required: true, trim: true },
  email: { type: String, lowercase: true, trim: true, sparse: true, unique: true },
  phone: { type: String, trim: true, sparse: true, unique: true },
  password: { type: String, required: true, minlength: 6, select: false },
  role: { type: String, enum: ["admin", "restaurant", "customer", "delivery"], default: "customer", index: true },
  status: { type: String, enum: ["pending", "approved", "rejected", "active", "blocked"], default: "active" },
  avatar: String,
  address: String,
  otpHash: String,
  otpExpiresAt: Date,
  otpAttempts: { type: Number, default: 0 },
  passwordResetExpiresAt: Date,
  passwordResetHash: String,
  passwordResetAttempts: { type: Number, default: 0 },
  lastLoginAt: Date
}, { timestamps: true });

userSchema.pre("save", async function(next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});
userSchema.methods.comparePassword = function(password) {
  return bcrypt.compare(password, this.password);
};
module.exports = mongoose.model("User", userSchema);
