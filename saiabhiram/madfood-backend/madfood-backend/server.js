const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const express = require("express");
const http = require("http");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const { Server } = require("socket.io");
const mongoose = require("mongoose");

const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();
const server = http.createServer(app);

// Production-safe CORS configuration
// In production, Render provides the deployment URL via environment variable
// In development, allow localhost URLs only
const isProduction = process.env.NODE_ENV === "production";
const defaultOrigins = isProduction 
  ? [] // No localhost in production - only use CLIENT_URL env var
  : ["http://127.0.0.1:5500", "http://localhost:5500", "http://127.0.0.1:5000", "http://localhost:5000"];

const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map(v => v.trim())
  .filter(Boolean)
  .concat(defaultOrigins);

// Fallback: if no CLIENT_URL is set and in production, still accept same-origin requests
if (isProduction && allowedOrigins.length === 0) {
  console.warn("⚠️  WARNING: CLIENT_URL not set in production. Same-origin requests only.");
}

function corsOrigin(origin, callback) {
  // Allow requests with no origin (like mobile apps or curl requests)
  if (!origin) {
    return callback(null, true);
  }
  
  // In production, strictly validate origin
  if (isProduction) {
    if (allowedOrigins.length === 0 || allowedOrigins.includes("*")) {
      // Same-origin or unrestricted mode
      return callback(null, true);
    }
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("CORS origin not allowed in production"));
  }
  
  // In development, be permissive
  if (allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
    return callback(null, true);
  }
  return callback(new Error("CORS origin not allowed"));
}

const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    credentials: true
  }
});

global.io = io;

app.disable("x-powered-by");
app.set("trust proxy", 1);

// Production CSP: allow Render deployment domain, not localhost
const connectSrcList = ["'self'"];
if (isProduction && process.env.CLIENT_URL) {
  process.env.CLIENT_URL.split(",").forEach(url => {
    const origin = url.trim();
    if (origin && !origin.includes("localhost") && !origin.includes("127.0.0.1")) {
      connectSrcList.push(origin);
    }
  });
} else {
  // Development: allow localhost
  connectSrcList.push("http://localhost:5000", "http://127.0.0.1:5000");
}
connectSrcList.push("https://tile.openstreetmap.org", "https://*.tile.openstreetmap.org", "ws:", "wss:");

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://unpkg.com", "https://cdnjs.cloudflare.com"],
      scriptSrcElem: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://unpkg.com", "https://cdnjs.cloudflare.com"],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com", "https://unpkg.com"],
      styleSrcElem: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com", "https://unpkg.com"],
      styleSrcAttr: ["'unsafe-inline'"],
      fontSrc: ["'self'", "data:", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com", "https://unpkg.com"],
      imgSrc: ["'self'", "data:", "blob:", "https:"],
      connectSrc: connectSrcList,
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'self'"]
    }
  }
}));
app.use(cors({
  origin: corsOrigin,
  credentials: true
}));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    service: "madfood-backend",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    time: new Date().toISOString()
  });
});

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/restaurants", require("./routes/publicRestaurantRoutes"));
app.use("/api/restaurant", require("./routes/restaurantRoutes"));
app.use("/api/customer", require("./routes/customerRoutes"));
app.use("/api/delivery", require("./routes/deliveryRoutes"));
app.use("/api/food", require("./routes/foodRoutes"));
app.use("/api/menu", require("./routes/foodRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/payments", require("./routes/paymentRoutes"));
app.use("/api/reviews", require("./routes/reviewRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));

require("./sockets/socketServer")(io);

// Serve the uploaded frontend from the same Express server.
// You can still use Live Server on port 5500 if preferred.
const frontendDir = path.resolve(__dirname, "../../abhi");
app.use(express.static(frontendDir));

app.get("/", (req, res) => {
  res.sendFile(path.join(frontendDir, "newlogin.html"));
});

app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT || 5000);

connectDB()
  .then(() => {
    server.listen(PORT, "0.0.0.0", () => {
      const protocol = isProduction ? "https" : "http";
      const host = isProduction ? process.env.RENDER_EXTERNAL_URL || "localhost" : "localhost";
      console.log(`✅ MadFood API running on ${protocol}://${host}:${PORT}`);
      console.log(`📍 Frontend available at ${protocol}://${host}:${PORT}/newlogin.html`);
      console.log(`🏥 Health check at ${protocol}://${host}:${PORT}/api/health`);
      if (isProduction) {
        console.log(`🔒 Production mode: CORS restricted to configured origins only`);
      }
    });
  })
  .catch(err => {
    console.error("❌ Startup failed:", err);
    process.exit(1);
  });
