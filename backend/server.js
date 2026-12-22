
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const { pool, connectDB } = require("./config/db");
const scanRoutes = require("./routes/scanRoutes");
const historyRoutes = require("./routes/historyRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(helmet());
app.use(express.json());

// Home route
app.get("/", (req, res) => {
    res.send("Welcome to AccessAble - Website Accessibility Checker!");
});

// Backend health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "AccessAble Backend is Working Successfully!"
    });
});

// Database test
app.get("/api/db-test", async (req, res) => {
    try {
        const [rows] = await pool.query(
            "SELECT DATABASE() AS database_name"
        );

        res.json({
            success: true,
            database: rows[0].database_name
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// Accessibility scanning routes
app.use("/api/scans", scanRoutes);
app.use("/api/history", historyRoutes);

// Start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(
                `AccessAble Server running at http://localhost:${PORT}`
            );
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
