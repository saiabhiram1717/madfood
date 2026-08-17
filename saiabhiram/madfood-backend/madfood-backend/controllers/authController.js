const User = require("../models/User");
const Restaurant = require("../models/Restaurant");
const { signToken } = require("../utils/jwt");
const { generateOtp, hashOtp } = require("../utils/otp");
const { sendOtpEmail } = require("../services/emailService");

function normalizeEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  return email || undefined;
}

function normalizePhone(value) {
  const phone = String(value || "").replace(/\D/g, "");
  return phone || undefined;
}

function safeUser(user) {
  const obj = user.toObject();
  delete obj.password;
  delete obj.otpHash;
  delete obj.otpExpiresAt;
  return obj;
}

async function register(req, res, next) {
  try {
    const {
      role = "customer",
      email,
      phone,
      password,
      fullname,
      address,
      vehicleType,
      vehicleNumber,
      licenseNumber,
      restaurantName,
      restaurantContact,
      restaurantCuisine,
      restaurantFssai
    } = req.body;

    const normalizedEmail = normalizeEmail(email);
    const normalizedPhone = normalizePhone(phone);

    if (!fullname?.trim() || !password || (!normalizedEmail && !normalizedPhone)) {
      return res.status(400).json({
        message: "Full name, password, and email or phone are required"
      });
    }

    if (!["customer", "restaurant", "delivery"].includes(role)) {
      return res.status(400).json({ message: "Invalid registration role" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const duplicateOr = [];
    if (normalizedEmail) duplicateOr.push({ email: normalizedEmail });
    if (normalizedPhone) duplicateOr.push({ phone: normalizedPhone });

    const exists = duplicateOr.length
      ? await User.findOne({ $or: duplicateOr }).select("+password")
      : null;

    if (exists) {
      return res.status(409).json({ message: "Email or phone is already registered" });
    }

    const status = role === "customer" ? "active" : "pending";

    const user = await User.create({
      fullname: fullname.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      password,
      role,
      address: address?.trim(),
      status,
      vehicleType,
      vehicleNumber,
      licenseNumber
    });

    let restaurant = null;

    if (role === "restaurant") {
      restaurant = await Restaurant.create({
        owner: user._id,
        name: restaurantName?.trim() || fullname.trim(),
        address: address?.trim(),
        city: address?.split(",")[0]?.trim(),
        cuisine: restaurantCuisine?.trim() || "Multi-Cuisine",
        contact_number: normalizePhone(restaurantContact) || normalizedPhone,
        fssai_license: restaurantFssai?.trim(),
        status: "pending"
      });
    }

    const response = {
      user: safeUser(user),
      restaurant,
      message: role === "customer"
        ? "Registration successful"
        : "Application submitted for admin approval"
    };

    // Only active customers receive a session immediately.
    // Restaurant/delivery accounts must wait for approval.
    if (status === "active") {
      response.token = signToken(user);
    }

    return res.status(201).json(response);
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { identifier, password, role } = req.body;

    if (!identifier || !password || !role) {
      return res.status(400).json({
        message: "Identifier, password and role are required"
      });
    }

    if (!["admin", "customer", "restaurant", "delivery"].includes(role)) {
      return res.status(400).json({ message: "Invalid login role" });
    }

    const rawIdentifier = String(identifier).trim();
    const email = normalizeEmail(rawIdentifier);
    const phone = normalizePhone(rawIdentifier);

    const conditions = [];
    if (email) conditions.push({ email });
    if (phone) conditions.push({ phone });

    const user = await User.findOne({
      role,
      $or: conditions
    }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (user.status === "pending") {
      return res.status(403).json({ message: "Account is pending admin approval" });
    }

    if (["blocked", "rejected"].includes(user.status)) {
      return res.status(403).json({ message: "Account is not active" });
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const restaurant = role === "restaurant"
      ? await Restaurant.findOne({ owner: user._id })
      : null;

    return res.json({
      token: signToken(user),
      user: safeUser(user),
      restaurant
    });
  } catch (error) {
    return next(error);
  }
}

async function requestOtp(req, res, next) {
  try {
    const { identifier, role = "customer" } = req.body;

    if (!identifier) {
      return res.status(400).json({ message: "Email or phone is required" });
    }

    const raw = String(identifier).trim();
    const conditions = [];
    const email = normalizeEmail(raw);
    const phone = normalizePhone(raw);

    if (email) conditions.push({ email });
    if (phone) conditions.push({ phone });

    const user = await User.findOne({
      role,
      $or: conditions
    });

    if (!user) {
      return res.status(404).json({ message: "Account not found" });
    }

    const otp = generateOtp();

    user.otpHash = hashOtp(otp);
    user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    user.otpAttempts = 0;
    await user.save({ validateBeforeSave: false });

    let emailSent = false;
    if (user.email && process.env.SMTP_HOST) {
      await sendOtpEmail(user.email, otp);
      emailSent = true;
    }

    const response = {
      message: emailSent ? "OTP sent" : "OTP generated"
    };

    // Development convenience only. Never expose OTP in production.
    if (process.env.NODE_ENV !== "production") {
      response.devOtp = otp;
    }

    return res.json(response);
  } catch (error) {
    return next(error);
  }
}

async function verifyOtp(req, res, next) {
  try {
    const { identifier, role = "customer", otp } = req.body;

    if (!identifier || !otp) {
      return res.status(400).json({ message: "Identifier and OTP are required" });
    }

    const raw = String(identifier).trim();
    const conditions = [];
    const email = normalizeEmail(raw);
    const phone = normalizePhone(raw);

    if (email) conditions.push({ email });
    if (phone) conditions.push({ phone });

    const user = await User.findOne({
      role,
      $or: conditions
    });

    if (!user) {
      return res.status(401).json({ message: "Invalid or expired OTP" });
    }
    if ((user.otpAttempts || 0) >= 5) {
      return res.status(429).json({ message: "Too many OTP attempts. Request a new OTP." });
    }
    user.otpAttempts = (user.otpAttempts || 0) + 1;
    await user.save({ validateBeforeSave: false });

    if (
      !user.otpHash ||
      !user.otpExpiresAt ||
      user.otpExpiresAt < new Date() ||
      user.otpHash !== hashOtp(String(otp).trim())
    ) {
      return res.status(401).json({ message: "Invalid or expired OTP" });
    }

    if (["blocked", "rejected"].includes(user.status)) {
      return res.status(403).json({ message: "Account is not active" });
    }

    if (user.status === "pending") {
      return res.status(403).json({ message: "Account is pending admin approval" });
    }

    user.otpHash = undefined;
    user.otpExpiresAt = undefined;
    user.otpAttempts = 0;
    user.lastLoginAt = new Date();

    await user.save({ validateBeforeSave: false });

    return res.json({
      token: signToken(user),
      user: safeUser(user)
    });
  } catch (error) {
    return next(error);
  }
}


async function requestPasswordReset(req, res, next) {
  try {
    const { identifier } = req.body;
    if (!identifier) return res.status(400).json({ message: "Email or phone is required" });
    const raw = String(identifier).trim();
    const conditions = [];
    const email = normalizeEmail(raw);
    const phone = normalizePhone(raw);
    if (email) conditions.push({ email });
    if (phone) conditions.push({ phone });
    const user = await User.findOne({ $or: conditions });
    // Do not reveal whether an account exists in production.
    if (!user) return res.json({ message: "If the account exists, a reset OTP has been sent." });

    const otp = generateOtp();
    user.passwordResetHash = hashOtp(otp);
    user.passwordResetExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    user.passwordResetAttempts = 0;
    await user.save({ validateBeforeSave: false });

    if (user.email && process.env.SMTP_HOST) await sendOtpEmail(user.email, otp);

    const response = { message: "If the account exists, a reset OTP has been sent." };
    if (process.env.NODE_ENV !== "production") response.devOtp = otp;
    return res.json(response);
  } catch (error) { return next(error); }
}

async function resetPassword(req, res, next) {
  try {
    const { identifier, otp, newPassword } = req.body;
    if (!identifier || !otp || !newPassword) return res.status(400).json({ message: "Identifier, OTP and new password are required" });
    if (String(newPassword).length < 8) return res.status(400).json({ message: "New password must be at least 8 characters" });

    const raw = String(identifier).trim();
    const conditions = [];
    const email = normalizeEmail(raw);
    const phone = normalizePhone(raw);
    if (email) conditions.push({ email });
    if (phone) conditions.push({ phone });

    const user = await User.findOne({ $or: conditions }).select("+password");
    if (!user || !user.passwordResetHash || !user.passwordResetExpiresAt || user.passwordResetExpiresAt < new Date()) {
      return res.status(401).json({ message: "Invalid or expired reset OTP" });
    }
    if ((user.passwordResetAttempts || 0) >= 5) {
      return res.status(429).json({ message: "Too many attempts. Request a new reset OTP." });
    }
    user.passwordResetAttempts = (user.passwordResetAttempts || 0) + 1;
    if (user.passwordResetHash !== hashOtp(String(otp).trim())) {
      await user.save({ validateBeforeSave: false });
      return res.status(401).json({ message: "Invalid or expired reset OTP" });
    }

    user.password = String(newPassword);
    user.passwordResetHash = undefined;
    user.passwordResetExpiresAt = undefined;
    user.passwordResetAttempts = 0;
    await user.save();

    return res.json({ message: "Password reset successful" });
  } catch (error) { return next(error); }
}

async function me(req, res) {
  const restaurant = req.user.role === "restaurant"
    ? await Restaurant.findOne({ owner: req.user._id })
    : null;

  res.json({
    user: safeUser(req.user),
    restaurant
  });
}

module.exports = {
  register,
  login,
  requestOtp,
  verifyOtp,
  requestPasswordReset,
  resetPassword,
  me
};
