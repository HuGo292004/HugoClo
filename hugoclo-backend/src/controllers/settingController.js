// ============================================================
// settingController.js — Lấy và cập nhật cài đặt cửa hàng
// ============================================================

const Setting = require("../models/Setting");

// GET /api/settings
const getSettings = async (req, res) => {
  try {
    let settings = await Setting.findOne({ key: "store_settings" });
    if (!settings) {
      settings = await Setting.create({ key: "store_settings" });
    }
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: "Không thể tải cài đặt hệ thống", error: err.message });
  }
};

// PUT /api/settings (Admin only)
const updateSettings = async (req, res) => {
  try {
    const allowedFields = [
      "storeName",
      "tagline",
      "contactEmail",
      "hotline",
      "address",
      "topBarAnnouncement",
      "socialLinks",
      "defaultShippingFee",
      "freeShippingThreshold",
      "autoArchiveCancelledDays",
      "maintenanceMode",
      "paymentMethods",
    ];

    const updateData = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    const settings = await Setting.findOneAndUpdate(
      { key: "store_settings" },
      { $set: updateData },
      { new: true, upsert: true, runValidators: true }
    );

    res.json({ message: "Đã lưu cài đặt thành công", settings });
  } catch (err) {
    res.status(500).json({ message: "Không thể cập nhật cài đặt", error: err.message });
  }
};

module.exports = { getSettings, updateSettings };
