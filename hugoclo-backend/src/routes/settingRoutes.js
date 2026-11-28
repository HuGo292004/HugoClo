// ============================================================
// settingRoutes.js — Routes quản lý cài đặt cửa hàng
// ============================================================

const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const { getSettings, updateSettings } = require("../controllers/settingController");

router.get("/", getSettings);
router.put("/", protect, adminOnly, updateSettings);

module.exports = router;
