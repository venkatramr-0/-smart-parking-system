
require("dotenv").config();

const express = require("express");
const session = require("express-session");
const path = require("path");

const authRoutes = require("./src/routes/auth.routes");
const parkingRoutes = require("./src/routes/parking.routes");
const bookingRoutes = require("./src/routes/booking.routes");

const app = express();
const PORT = process.env.PORT || 3000;

const adminRoutes = require("./src/routes/admin.routes");
// Check session secret
if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET is missing from .env");
}

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Session configuration
app.use(session({
    name: "smartparking.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        maxAge: 2 * 60 * 60 * 1000
    },
    rolling: true
}));

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/parking-lots", parkingRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);

// JSON response for unknown API endpoints
app.use("/api", (req, res) => {
    res.status(404).json({
        message: "API endpoint not found."
    });
});

app.get("/health", async (req, res) => {
    try {
        const db = require("./src/config/db");
        await db.query("SELECT 1");
        res.json({ status: "ok", database: "connected" });
    } catch (error) {
        res.status(503).json({ status: "error", database: "unavailable" });
    }
});

// Frontend static files
app.use(express.static(path.join(__dirname, "public")));

// Home page
app.get("/", (req, res) => {
    res.redirect("/login.html");
});

// Error handling
app.use((err, req, res, next) => {
    console.error(err);

    res.status(500).json({
        message: "Internal server error."
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
