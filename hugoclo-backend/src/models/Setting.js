// ============================================================
// Setting Model — Lưu trữ cấu hình hệ thống cửa hàng (Singleton)
// ============================================================

const mongoose = require("mongoose");

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "store_settings",
      unique: true,
    },
    // ── Thông tin cửa hàng ───────────────────────────────────
    storeName: { type: String, default: "HUGOCLO" },
    tagline: { type: String, default: "Thời trang tối giản hiện đại Việt Nam" },
    contactEmail: { type: String, default: "hello@hugoclo.vn" },
    hotline: { type: String, default: "1800 8888" },
    address: { type: String, default: "123 Đường Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh" },
    topBarAnnouncement: {
      type: String,
      default: "MIỄN PHÍ VẬN CHUYỂN CHO ĐƠN HÀNG TRÊN 500K | ĐỔI TRẢ DỄ DÀNG TRONG 30 NGÀY",
    },
    socialLinks: {
      facebook: { type: String, default: "https://facebook.com/hugoclo" },
      instagram: { type: String, default: "https://instagram.com/hugoclo" },
      tiktok: { type: String, default: "https://tiktok.com/@hugoclo" },
    },

    // ── Vận chuyển & Đơn hàng ────────────────────────────────
    defaultShippingFee: { type: Number, default: 30000 },
    freeShippingThreshold: { type: Number, default: 500000 },
    autoArchiveCancelledDays: { type: Number, default: 30 },
    maintenanceMode: { type: Boolean, default: false },

    // ── Phương thức thanh toán ───────────────────────────────
    paymentMethods: {
      cod: { type: Boolean, default: true },
      vnpay: { type: Boolean, default: true },
      momo: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Setting", settingSchema);
