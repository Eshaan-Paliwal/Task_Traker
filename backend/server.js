require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");

const taskRoutes = require("./routes/tasks");
const authRoutes = require("./routes/auth");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/tasktracker";
const NODE_ENV = process.env.NODE_ENV || "development";
const JWT_SECRET = process.env.JWT_SECRET;

// ─── Auth Check ───────────────────────────────────────────────────────────────
if (NODE_ENV === "production" && !JWT_SECRET) {
  console.error("✗ FATAL: JWT_SECRET is not set in production");
  process.exit(1);
}

if (!JWT_SECRET && NODE_ENV !== "production") {
  console.warn("⚠ WARNING: JWT_SECRET is not set; using insecure dev default");
  process.env.JWT_SECRET = "dev-secret-do-not-use-in-production";
}

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(helmet()); // sets baseline security headers (CSP, no-sniff, frame-guard, etc.)

const allowedOrigins = (process.env.FRONTEND_URL || "").split(",").map((url) => url.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, etc.)
      if (!origin) return callback(null, true);
      // Allow if origin is in the allowed list
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      // Allow if FRONTEND_URL is "*" (wildcard)
      if (allowedOrigins.includes("*")) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    message: "Task Tracker API",
    version: "1.0.0",
    endpoints: {
      auth: {
        "POST   /api/auth/register":  "Register a new user",
        "POST   /api/auth/login":     "Login with email & password",
        "GET    /api/auth/me":        "Get current user (protected)",
      },
      tasks: {
        "GET    /api/tasks":              "List tasks (protected; supports ?status, ?priority, ?search, ?sortBy, ?sortDir, ?cursor, ?limit)",
        "GET    /api/tasks/:id":          "Get single task (protected)",
        "POST   /api/tasks":              "Create task (protected)",
        "PUT    /api/tasks/:id":          "Update task (protected)",
        "PATCH  /api/tasks/:id/status":   "Update status (protected)",
        "DELETE /api/tasks/:id":          "Delete task (protected)",
      },
    },
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` });
});

// Global error handler
app.use((err, req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: "Internal server error" });
});

// ─── Database + Server ────────────────────────────────────────────────────────
async function start() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log(`✓ MongoDB connected: ${mongoose.connection.host}`);

    app.listen(PORT, () => {
      console.log(`✓ Server running on http://localhost:${PORT}`);
      console.log(`  Environment: ${NODE_ENV}`);
    });
  } catch (err) {
    console.error("✗ Failed to connect to MongoDB:", err.message);
    process.exit(1);
  }
}

// Only listen if run directly (not imported for tests)
if (require.main === module) {
  start();
}

module.exports = { app, start };
