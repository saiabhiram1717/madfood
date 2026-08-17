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

const allowedOrigins = (process.env.CLIENT_URL || "http://127.0.0.1:5500,http://localhost:5500,http://127.0.0.1:5000,http://localhost:5000")
  .split(",")
  .map(v => v.trim())
  .filter(Boolean);

function corsOrigin(origin, callback) {
  if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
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

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  // The supplied frontend uses inline handlers/scripts and Chart.js from jsDelivr.
  // Keep the policy explicit so the login page can initialize while API calls remain
  // limited to the local backend during development.
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://unpkg.com", "https://cdnjs.cloudflare.com"],
      scriptSrcElem: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://unpkg.com", "https://cdnjs.cloudflare.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com", "https://unpkg.com"],
      styleSrcElem: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com", "https://unpkg.com"],
      fontSrc: ["'self'", "data:", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com", "https://unpkg.com"],
      imgSrc: ["'self'", "data:", "blob:", "https:"],
      connectSrc: ["'self'", "http://localhost:5000", "http://127.0.0.1:5000", "https://tile.openstreetmap.org", "https://*.tile.openstreetmap.org", "ws:", "wss:"],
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
    server.listen(PORT, () => {
      console.log(`MadFood API running on http://localhost:${PORT}`);
      console.log(`Frontend available at http://localhost:${PORT}/newlogin.html`);
    });
  })
  .catch(err => {
    console.error("Startup failed:", err);
    process.exit(1);
  });
