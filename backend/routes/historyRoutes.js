
const express = require("express");
const router = express.Router();

const {
    getScanHistory
} = require("../controllers/historyController");

// GET all previous scans
router.get("/", getScanHistory);

module.exports = router;
