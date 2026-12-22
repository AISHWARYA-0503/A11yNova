
const { pool } = require("../config/db");

// GET ALL SCAN HISTORY
const getScanHistory = async (req, res) => {
    try {
        const [scans] = await pool.query(
            `SELECT
                scan_id,
                website_url,
                accessibility_score,
                total_issues,
                critical_issues,
                serious_issues,
                moderate_issues,
                minor_issues,
                scan_status,
                scanned_at
            FROM scans
            ORDER BY scanned_at DESC`
        );

        res.status(200).json({
            success: true,
            totalScans: scans.length,
            scans: scans
        });

    } catch (error) {
        console.error("Scan History Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch scan history."
        });
    }
};

module.exports = { getScanHistory };
