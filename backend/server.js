const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Local fallback so a fresh copy still runs before .env is created
if (!process.env.JWT_SECRET) {
    if (process.env.NODE_ENV === "production") {
        console.error("JWT_SECRET is required in production.");
        process.exit(1);
    }
    process.env.JWT_SECRET = crypto.randomBytes(48).toString("hex");
    console.warn(
        "JWT_SECRET is not set - using a random one, so everyone is signed out on restart. Copy .env.example to .env."
    );
}

// Routes
const shelterRoutes = require("./routes/shelterRoutes");
const familyRoutes = require("./routes/familyRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const disasterRoutes = require("./routes/disasterRoutes");
const reliefRequestRoutes = require("./routes/reliefRequestRoutes");
const distributionRoutes = require("./routes/distributionRoutes");
const distributionItemRoutes = require("./routes/distributionItemRoutes");
const syncRoutes = require("./routes/syncRoutes");
const medicalRoutes = require("./routes/medicalRoutes");
const volunteerRoutes = require("./routes/volunteerRoutes");
const reliefRequestItemRoutes = require("./routes/reliefRequestItemRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const shelterAdmissionRoutes = require("./routes/shelterAdmissionRoutes");
const donationRoutes = require("./routes/donationRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const auditLogRoutes = require("./routes/auditLogRoutes");
const lookupRoutes = require("./routes/lookupRoutes");

const app = express();

app.use(cors());

app.use(express.json());

// Express 5 leaves req.body undefined when a request has no JSON body
app.use((req, res, next) => {
    req.body ??= {};
    next();
});

// Test
app.get("/", (req, res) => {
    res.send("ReliefSync Backend Running");
});

// API Routes

app.use("/api/shelters", shelterRoutes);
app.use("/api/families", familyRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/disasters", disasterRoutes);
app.use("/api/requests", reliefRequestRoutes);
app.use("/api/distributions", distributionRoutes);
app.use("/api/distribution-items", distributionItemRoutes);
app.use("/api/sync", syncRoutes);
app.use("/api/medical", medicalRoutes);
app.use("/api/volunteers", volunteerRoutes);
app.use("/api/request-items", reliefRequestItemRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admissions", shelterAdmissionRoutes);
app.use("/api/donations", donationRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/audit-logs", auditLogRoutes);
app.use("/api", lookupRoutes);

app.use((req, res) => {
    res.status(404).json({ message: "Route not found" });
});

// Express recognises an error handler by its four arguments
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ message: status < 500 ? "Invalid request" : "Server error" });
});

// Tests import the app without opening a port
if (require.main === module) {
    const PORT = process.env.PORT || 5000;

    app.listen(PORT, (err) => {
        if (err) {
            console.error(`Could not start on port ${PORT}: ${err.message}`);
            process.exit(1);
        }
        console.log(`Server running on port ${PORT}`);
    });
}

module.exports = app;
