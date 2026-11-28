// ============================================================
// Order Controller — CRUD đơn hàng
// ============================================================

const Order   = require("../../models/Order");
const Cart    = require("../../models/Cart");
const Product = require("../../models/Product");
const User    = require("../../models/User");
const vnpay   = require("../../services/vnpayService");
const momo    = require("../../services/momoService");

// ─────────────────────────────────────────────────────────────
// POST /api/orders
// Tạo đơn hàng mới từ giỏ hàng hiện tại
// ─────────────────────────────────────────────────────────────
const createOrder = async (req, res) => {
  try {
    const { shippingAddress, paymentMethod, couponCode, discountAmt } = req.body;

    // 1. Lấy giỏ hàng của user, populate thông tin product
    const cart = await Cart.findOne({ user: req.user.id }).populate("items.product");
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: "Giỏ hàng trống" });
    }

    // 2. Snapshot items (lưu giá tại thời điểm đặt)
    const orderItems = cart.items.map((item) => ({
      product:  item.product._id,
      name:     item.product.name,
      image:    item.product.images?.[0] || "",
      price:    item.product.price,
      quantity: item.quantity,
    }));

    // 3. Tính tổng tiền
    const subtotal    = orderItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const shippingFee = subtotal >= 500000 ? 0 : 30000;
    const discount    = Number(discountAmt) || 0;
    const totalAmount = subtotal - discount + shippingFee;

    // 4. Tạo đơn hàng
    const order = await Order.create({
      user:            req.user.id,
      items:           orderItems,
      shippingAddress,
      paymentMethod,
      couponCode:      couponCode || "",
      subtotal,
      shippingFee,
      discountAmt:     discount,
      totalAmount,
    });

    // 5. Xử lý theo phương thức thanh toán
    if (paymentMethod === "cod") {
      // COD: xác nhận đơn ngay, trừ stock, xóa giỏ hàng
      await deductStock(orderItems);
      await Cart.findOneAndUpdate({ user: req.user.id }, { items: [] });

      return res.status(201).json({
        success: true,
        order,
        redirectUrl: null,  // COD không cần redirect
      });
    }

    if (paymentMethod === "vnpay") {
      const ipAddr = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1";
      const paymentUrl = vnpay.createPaymentUrl({
        orderId:   order._id.toString(),
        amount:    totalAmount,
        orderInfo: `Thanh toan don hang HugoClo #${order._id.toString().slice(-6).toUpperCase()}`,
        ipAddr,
      });

      return res.status(201).json({
        success:     true,
        order,
        redirectUrl: paymentUrl,
      });
    }

    if (paymentMethod === "momo") {
      const paymentUrl = await momo.createPaymentUrl({
        orderId:   order._id.toString(),
        amount:    totalAmount,
        orderInfo: `Thanh toan don hang HugoClo #${order._id.toString().slice(-6).toUpperCase()}`,
      });

      return res.status(201).json({
        success:     true,
        order,
        redirectUrl: paymentUrl,
      });
    }

    res.status(400).json({ message: "Phương thức thanh toán không hợp lệ" });
  } catch (err) {
    console.error("[createOrder]", err);
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/orders
// Lấy danh sách đơn hàng của user hiện tại
// ─────────────────────────────────────────────────────────────
const getMyOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [orders, total] = await Promise.all([
      Order.find({ user: req.user.id, isArchived: { $ne: true } })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Order.countDocuments({ user: req.user.id, isArchived: { $ne: true } }),
    ]);

    res.json({ orders, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/orders/:id
// Chi tiết đơn hàng (chỉ user sở hữu hoặc admin)
// ─────────────────────────────────────────────────────────────
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("items.product", "name images price");
    if (!order) return res.status(404).json({ message: "Đơn hàng không tồn tại" });

    // Kiểm tra quyền
    if (order.user.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Không có quyền xem đơn hàng này" });
    }

    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/orders/:id/cancel
// Hủy đơn hàng (chỉ khi còn ở trạng thái pending/confirmed)
// ─────────────────────────────────────────────────────────────
const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Đơn hàng không tồn tại" });

    if (order.user.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Không có quyền hủy đơn hàng này" });
    }

    if (!["pending", "confirmed"].includes(order.orderStatus)) {
      return res.status(400).json({ message: "Không thể hủy đơn hàng đang vận chuyển hoặc đã giao" });
    }

    order.orderStatus  = "cancelled";
    order.cancelReason = req.body.reason || "Người dùng hủy đơn";
    await order.save();

    // Hoàn trả stock nếu đã trừ (COD)
    if (order.paymentMethod === "cod") {
      await restoreStock(order.items);
    }

    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── Helpers ──────────────────────────────────────────────────

const deductStock = async (items) => {
  await Promise.all(
    items.map(({ product, quantity }) =>
      Product.findByIdAndUpdate(product, {
        $inc: { stock: -quantity, sold: quantity },
      })
    )
  );
};

const restoreStock = async (items) => {
  await Promise.all(
    items.map(({ product, quantity }) =>
      Product.findByIdAndUpdate(product, {
        $inc: { stock: quantity, sold: -quantity },
      })
    )
  );
};

// ─────────────────────────────────────────────────────────────
// GET /api/admin/orders
// [ADMIN] Lấy tất cả đơn hàng với filter, search, phân trang
// ─────────────────────────────────────────────────────────────
const getAllOrdersAdmin = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      paymentMethod,
      search,
      from,
      to,
    } = req.query;

    const filter = { isArchived: { $ne: true } };

    // Lọc theo trạng thái đơn
    if (status && status !== 'all') {
      filter.orderStatus = status;
    }

    // Lọc theo phương thức thanh toán
    if (paymentMethod && paymentMethod !== 'all') {
      filter.paymentMethod = paymentMethod;
    }

    // Lọc theo khoảng thời gian
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to)   filter.createdAt.$lte = new Date(to);
    }

    // Tìm kiếm theo mã đơn hoặc thông tin địa chỉ (tên, SĐT)
    if (search && search.trim()) {
      const s = search.trim();
      filter.$or = [
        { 'shippingAddress.fullName': { $regex: s, $options: 'i' } },
        { 'shippingAddress.phone': { $regex: s, $options: 'i' } },
        { $expr: { $regexMatch: { input: { $toString: '$_id' }, regex: s, options: 'i' } } }
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('user', 'fullName email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Order.countDocuments(filter),
    ]);

    // Thống kê nhanh
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [todayOrders, pendingCount, shippingCount, todayRevenue] = await Promise.all([
      Order.countDocuments({ createdAt: { $gte: today } }),
      Order.countDocuments({ orderStatus: 'pending' }),
      Order.countDocuments({ orderStatus: 'shipping' }),
      Order.aggregate([
        { $match: { createdAt: { $gte: today }, orderStatus: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
    ]);

    res.json({
      orders,
      total,
      page:       Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      stats: {
        todayOrders,
        pendingCount,
        shippingCount,
        todayRevenue: todayRevenue[0]?.total || 0,
      },
    });
  } catch (err) {
    console.error('[getAllOrdersAdmin]', err);
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// PUT /api/admin/orders/:id/status
// [ADMIN] Cập nhật trạng thái đơn hàng
// ─────────────────────────────────────────────────────────────
const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Trạng thái không hợp lệ' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Đơn hàng không tồn tại' });

    const prevStatus = order.orderStatus;
    order.orderStatus = status;

    // Nếu xác nhận COD → trừ stock (nếu chưa trừ)
    if (status === 'confirmed' && prevStatus === 'pending' && order.paymentMethod === 'cod') {
      await deductStock(order.items);
    }

    // Nếu hủy đơn COD đã confirmed → hoàn stock
    if (status === 'cancelled' && prevStatus !== 'cancelled') {
      if (order.paymentMethod === 'cod' && prevStatus !== 'pending') {
        await restoreStock(order.items);
      }
      order.cancelReason = req.body.cancelReason || 'Admin hủy đơn';
    }

    await order.save();
    const updated = await Order.findById(order._id).populate('user', 'fullName email phone');
    res.json({ success: true, order: updated });
  } catch (err) {
    console.error('[updateOrderStatus]', err);
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// GET /api/orders/admin/dashboard
// [ADMIN] Tổng hợp số liệu thực tế từ MongoDB cho trang Dashboard
// ─────────────────────────────────────────────────────────────
const getDashboardStatsAdmin = async (req, res) => {
  try {
    const now = new Date();

    // Mốc thời gian hôm nay & hôm qua
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);

    // Mốc đầu tháng này & đầu tháng trước
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    // Mốc 7 ngày gần nhất & 7 ngày trước đó
    const startOf7Days = new Date(startOfToday);
    startOf7Days.setDate(startOf7Days.getDate() - 6);
    const startOfPrev7Days = new Date(startOf7Days);
    startOfPrev7Days.setDate(startOfPrev7Days.getDate() - 7);

    const activeOrderFilter = { isArchived: { $ne: true } };

    const [
      totalProducts,
      newProductsThisMonth,
      totalCustomers,
      newCustomersThisMonth,
      todayOrders,
      yesterdayOrders,
      monthRevenueAgg,
      lastMonthRevenueAgg,
      totalRevenueAgg,
      ordersLast14Days,
      statusGroups,
      recentProducts,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ createdAt: { $gte: startOfMonth } }),
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'user', createdAt: { $gte: startOfMonth } }),
      Order.countDocuments({ ...activeOrderFilter, createdAt: { $gte: startOfToday } }),
      Order.countDocuments({
        ...activeOrderFilter,
        createdAt: { $gte: startOfYesterday, $lt: startOfToday },
      }),
      Order.aggregate([
        {
          $match: {
            ...activeOrderFilter,
            createdAt: { $gte: startOfMonth },
            orderStatus: { $ne: 'cancelled' },
          },
        },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([
        {
          $match: {
            ...activeOrderFilter,
            createdAt: { $gte: startOfLastMonth, $lt: startOfMonth },
            orderStatus: { $ne: 'cancelled' },
          },
        },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([
        {
          $match: {
            ...activeOrderFilter,
            orderStatus: { $ne: 'cancelled' },
          },
        },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Order.find({
        ...activeOrderFilter,
        createdAt: { $gte: startOfPrev7Days },
        orderStatus: { $ne: 'cancelled' },
      })
        .select('totalAmount createdAt')
        .lean(),
      Order.aggregate([
        { $match: activeOrderFilter },
        { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
      ]),
      Product.find()
        .populate('category', 'name')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
    ]);

    const monthRevenue = monthRevenueAgg[0]?.total || 0;
    const lastMonthRevenue = lastMonthRevenueAgg[0]?.total || 0;
    const totalRevenue = totalRevenueAgg[0]?.total || 0;

    // Tính doanh thu từng ngày trong 7 ngày gần nhất
    const dayLabels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const revenue7Days = [];
    let current7DaysTotal = 0;
    let prev7DaysTotal = 0;

    for (let i = 0; i < 7; i++) {
      const dStart = new Date(startOf7Days);
      dStart.setDate(dStart.getDate() + i);
      const dEnd = new Date(dStart);
      dEnd.setDate(dEnd.getDate() + 1);

      const dayOrders = ordersLast14Days.filter((o) => {
        const t = new Date(o.createdAt);
        return t >= dStart && t < dEnd;
      });
      const rev = dayOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
      current7DaysTotal += rev;

      revenue7Days.push({
        day: dayLabels[dStart.getDay()],
        date: `${String(dStart.getDate()).padStart(2, '0')}/${String(dStart.getMonth() + 1).padStart(2, '0')}`,
        revenue: rev,
        orders: dayOrders.length,
      });
    }

    ordersLast14Days.forEach((o) => {
      const t = new Date(o.createdAt);
      if (t >= startOfPrev7Days && t < startOf7Days) {
        prev7DaysTotal += o.totalAmount || 0;
      }
    });

    const maxDayRev = Math.max(...revenue7Days.map((d) => d.revenue), 1);
    const revenue7DaysWithPct = revenue7Days.map((d) => ({
      ...d,
      pct: d.revenue > 0 ? Math.max(8, Math.round((d.revenue / maxDayRev) * 100)) : 0,
    }));

    // Phân bố trạng thái đơn hàng
    const statusMap = {};
    let totalOrders = 0;
    statusGroups.forEach((g) => {
      statusMap[g._id] = g.count;
      totalOrders += g.count;
    });

    const pendingCount = statusMap.pending || 0;
    const processingCount = (statusMap.confirmed || 0) + (statusMap.shipping || 0);
    const completedCount = statusMap.delivered || 0;
    const cancelledCount = statusMap.cancelled || 0;

    const calcPct = (c) => (totalOrders > 0 ? Math.round((c / totalOrders) * 100) : 0);

    const orderStatusBreakdown = [
      { key: 'pending',    label: 'Chờ Xác Nhận', count: pendingCount,    pct: calcPct(pendingCount),    color: '#3b82f6' },
      { key: 'processing', label: 'Đang Xử Lý',   count: processingCount, pct: calcPct(processingCount), color: '#f97316' },
      { key: 'completed',  label: 'Hoàn Thành',   count: completedCount,  pct: calcPct(completedCount),  color: '#22c55e' },
      { key: 'cancelled',  label: 'Đã Hủy',       count: cancelledCount,  pct: calcPct(cancelledCount),  color: '#ef4444' },
    ];

    res.json({
      kpis: {
        totalProducts,
        newProductsThisMonth,
        totalCustomers,
        newCustomersThisMonth,
        todayOrders,
        yesterdayOrders,
        totalOrders,
        monthRevenue,
        lastMonthRevenue,
        totalRevenue,
      },
      revenue7Days: revenue7DaysWithPct,
      revenue7DaysTotal: current7DaysTotal,
      prev7DaysTotal,
      orderStatusBreakdown,
      recentProducts,
    });
  } catch (err) {
    console.error('[getDashboardStatsAdmin]', err);
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getAllOrdersAdmin,
  updateOrderStatus,
  getDashboardStatsAdmin,
};
