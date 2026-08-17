const { verifyToken } = require("../utils/jwt");
const User = require("../models/User");

async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) return res.status(401).json({ message: "Authentication required" });
    const payload = verifyToken(header.slice(7));
    const user = await User.findById(payload.id);
    if (!user || ["blocked", "rejected"].includes(user.status)) return res.status(401).json({ message: "Invalid or inactive account" });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}
module.exports = protect;
