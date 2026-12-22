
const express = require("express");
const router = express.Router();

const { createScan } = require("../controllers/scanController");

const { getScanReport } =
    require("../controllers/reportController");

const { downloadPDFReport } =
    require("../controllers/pdfController");

// Create a new website scan
router.post("/", createScan);

// Get detailed scan report
router.get("/:scanId", getScanReport);

// Download scan report as PDF
router.get("/:scanId/pdf", downloadPDFReport);

module.exports = router;
