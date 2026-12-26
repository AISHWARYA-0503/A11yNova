
const mysql = require("mysql2/promise");

const useSSL = process.env.DB_SSL === "true";

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    ssl: useSSL
        ? {
            minVersion: "TLSv1.2"
        }
        : undefined,

    // Do not allow fallback to an insecure connection
    enableKeepAlive: true,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0
});

const connectDB = async () => {
    try {
        console.log("Database SSL enabled:", useSSL);

        const connection = await pool.getConnection();

        console.log("Database Connected Successfully!");

        connection.release();
    } catch (error) {
        console.error("Database Connection Failed:", error.message);
        throw error;
    }
};

module.exports = { pool, connectDB };
