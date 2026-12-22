const { scanWebsite } = require("../services/accessibilityScanner");
const { pool } = require("../config/db");

// Scan a website and save its report
const createScan = async (req, res) => {
    try {
        const { websiteURL } = req.body;

        if (!websiteURL || typeof websiteURL !== "string") {
            return res.status(400).json({
                success: false,
                message: "Please provide a website URL."
            });
        }

        console.log("Starting accessibility scan:", websiteURL);

        // Run accessibility scanner
        const report = await scanWebsite(websiteURL);

        // Save scan and issues using a database transaction
        const connection = await pool.getConnection();

        let scanId;

        try {
            await connection.beginTransaction();

            const [scanResult] = await connection.execute(
                `INSERT INTO scans
                (website_url, accessibility_score, total_issues,
                critical_issues, serious_issues, moderate_issues,
                minor_issues, scan_status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    report.websiteURL,
                    report.score,
                    report.totalIssues,
                    report.summary.critical,
                    report.summary.serious,
                    report.summary.moderate,
                    report.summary.minor,
                    "Completed"
                ]
            );

            scanId = scanResult.insertId;

            for (const violation of report.violations) {
                for (const node of violation.nodes) {
                    await connection.execute(
                        `INSERT INTO accessibility_issues
                        (scan_id, rule_id, impact, description,
                        help_text, help_url, html_element)
                        VALUES (?, ?, ?, ?, ?, ?, ?)`,
                        [
                            scanId,
                            violation.id,
                            violation.impact || "moderate",
                            violation.description,
                            violation.help,
                            violation.helpUrl,
                            JSON.stringify({
                                html: node.html,
                                target: node.target,
                                failureSummary: node.failureSummary
                            })
                        ]
                    );
                }
            }

            await connection.commit();

        } catch (databaseError) {
            await connection.rollback();
            throw databaseError;

        } finally {
            connection.release();
        }

        console.log("Scan completed. Scan ID:", scanId);

        return res.status(201).json({
            success: true,
            message: "Website accessibility scan completed successfully!",
            scanId,
            report
        });

    } catch (error) {
        console.error("Scan Error:", error.message);

        const clientError =
            error.message.startsWith("Please enter") ||
            error.message.startsWith("Only HTTP") ||
            error.message.startsWith("URLs containing") ||
            error.message.startsWith("Local and private") ||
            error.message.startsWith("Private or local");

        return res.status(clientError ? 400 : 500).json({
            success: false,
            message: error.message || "Website scanning failed."
        });
    }
};

module.exports = {
    createScan
};
