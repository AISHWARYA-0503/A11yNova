
const { pool } = require("../config/db");
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

// DOWNLOAD ACCESSIBILITY REPORT AS PDF
const downloadPDFReport = async (req, res) => {
    try {
        const scanId = Number(req.params.scanId);

        // Validate Scan ID
        if (!Number.isInteger(scanId) || scanId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid Scan ID."
            });
        }

        // Fetch scan details
        const [scans] = await pool.query(
            "SELECT * FROM scans WHERE scan_id = ?",
            [scanId]
        );

        if (scans.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Scan report not found."
            });
        }

        const scan = scans[0];

        // Fetch accessibility issues
        const [issues] = await pool.query(
            `SELECT *
             FROM accessibility_issues
             WHERE scan_id = ?
             ORDER BY issue_id ASC`,
            [scanId]
        );

        // Create reports folder if it doesn't exist
        const reportsFolder = path.join(__dirname, "..", "reports");

        if (!fs.existsSync(reportsFolder)) {
            fs.mkdirSync(reportsFolder, { recursive: true });
        }

        const fileName = `AccessAble_Report_${scanId}.pdf`;
        const filePath = path.join(reportsFolder, fileName);

        // Create PDF document
        const doc = new PDFDocument({
            size: "A4",
            margin: 50,
            bufferPages: true
        });

        const writeStream = fs.createWriteStream(filePath);

        // Handle PDF stream errors
        writeStream.on("error", (error) => {
            console.error("PDF file error:", error.message);
            if (!res.headersSent) {
                res.status(500).json({
                    success: false,
                    message: "Unable to save PDF report."
                });
            }
        });

        doc.pipe(writeStream);

        // PDF Title
        doc.fontSize(25)
            .fillColor("#176B87")
            .text("AccessAble", { align: "center" });

        doc.moveDown(0.3);

        doc.fontSize(13)
            .fillColor("#333333")
            .text("Website Accessibility Audit Report", {
                align: "center"
            });

        doc.moveDown(1.5);

        // Website details
        doc.fontSize(14)
            .fillColor("#176B87")
            .text("1. Website Information");

        doc.moveDown(0.5);

        doc.fontSize(10)
            .fillColor("#333333");

        doc.text(`Website URL: ${scan.website_url}`);
        doc.text(`Scan ID: ${scan.scan_id}`);
        doc.text(`Scan Date: ${scan.scanned_at}`);
        doc.text(`Scan Status: ${scan.scan_status}`);

        doc.moveDown();

        // Accessibility score
        doc.fontSize(14)
            .fillColor("#176B87")
            .text("2. Accessibility Summary");

        doc.moveDown(0.5);

        doc.fontSize(12)
            .fillColor("#333333")
            .text(`Accessibility Score: ${scan.accessibility_score}/100`);

        doc.text(`Total Issues: ${scan.total_issues}`);
        doc.text(`Critical Issues: ${scan.critical_issues}`);
        doc.text(`Serious Issues: ${scan.serious_issues}`);
        doc.text(`Moderate Issues: ${scan.moderate_issues}`);
        doc.text(`Minor Issues: ${scan.minor_issues}`);

        doc.moveDown();

        // Detailed issues
        doc.fontSize(14)
            .fillColor("#176B87")
            .text("3. Detailed Accessibility Issues");

        doc.moveDown(0.5);

        if (issues.length === 0) {
            doc.fontSize(11)
                .fillColor("green")
                .text("No accessibility violations were detected during this scan.");
        } else {
            issues.forEach((issue, index) => {
                // Add a new page when space is insufficient
                if (doc.y > 680) {
                    doc.addPage();
                }

                doc.fontSize(12)
                    .fillColor("#176B87")
                    .text(`Issue ${index + 1}: ${issue.rule_id}`);

                doc.fontSize(10)
                    .fillColor("#333333");

                doc.text(`Severity: ${issue.impact || "Not specified"}`);
                doc.text(`Description: ${issue.description || "Not available"}`);
                doc.text(`Suggestion: ${issue.help_text || "Not available"}`);
                doc.text(`Reference: ${issue.help_url || "Not available"}`);
                doc.text(`HTML Element: ${issue.html_element || "Not available"}`, {
                    width: 490
                });

                doc.moveDown();
            });
        }

        doc.moveDown();

        // Disclaimer
        doc.fontSize(9)
            .fillColor("#666666")
            .text(
                "Note: This report contains automated accessibility testing results. " +
                "Automated tools cannot identify every accessibility barrier. " +
                "Manual keyboard and screen-reader testing is also recommended.",
                { align: "justify" }
            );

        // Finalize PDF
        doc.end();

        writeStream.on("finish", () => {
            res.download(filePath, fileName, (error) => {
                if (error) {
                    console.error("PDF download error:", error.message);
                }
            });
        });

    } catch (error) {
        console.error("PDF Generation Error:", error.message);

        if (!res.headersSent) {
            res.status(500).json({
                success: false,
                message: "Unable to generate PDF report."
            });
        }
    }
};

module.exports = { downloadPDFReport };
