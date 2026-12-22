
const { pool } = require("../config/db");

// GET DETAILED REPORT OF ONE SCAN
const getScanReport = async (req, res) => {
    try {
        const scanId = Number(req.params.scanId);

        // Validate scan ID
        if (!Number.isInteger(scanId) || scanId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid scan ID."
            });
        }

        // Fetch scan details
        const [scans] = await pool.query(
            `SELECT *
             FROM scans
             WHERE scan_id = ?`,
            [scanId]
        );

        // Check whether scan exists
        if (scans.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Scan report not found."
            });
        }

        // Fetch all accessibility issues for this scan
        const [issues] = await pool.query(
            `SELECT
                issue_id,
                scan_id,
                rule_id,
                impact,
                description,
                help_text,
                help_url,
                html_element,
                created_at
             FROM accessibility_issues
             WHERE scan_id = ?
             ORDER BY issue_id ASC`,
            [scanId]
        );

        // Send complete report
        res.status(200).json({
            success: true,
            message: "Detailed scan report fetched successfully!",
            report: scans[0],
            totalIssues: issues.length,
            issues: issues
        });

    } catch (error) {
        console.error("Detailed Report Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch detailed scan report."
        });
    }
};

module.exports = { getScanReport };
