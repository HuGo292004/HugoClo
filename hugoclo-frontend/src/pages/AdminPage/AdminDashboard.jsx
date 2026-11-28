// ============================================================
// AdminDashboard — Kết nối 100% dữ liệu thực tế từ MongoDB
// Route: /admin (protected, admin only)
// ============================================================

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingOutlined,
  ShoppingCartOutlined,
  TeamOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  PlusOutlined,
  DownloadOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  SearchOutlined,
  RiseOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { Input, Table, Tag, Tooltip, Popconfirm, Spin, message } from 'antd';
import { useAuth } from '../../context/AuthContext';
import AdminLayout from './AdminLayout';
import { fetchDashboardStatsAdmin } from '../../api/orderService';
import { deleteProduct } from '../../api/productService';

const PRODUCT_TYPE_INFO = {
  tops:      { label: 'Áo',       color: 'blue' },
  bottoms:   { label: 'Quần',     color: 'purple' },
  shoes:     { label: 'Giày',     color: 'gold' },
  accessory: { label: 'Phụ Kiện', color: 'green' },
};

const formatCompactVND = (n = 0) => {
  const val = Number(n) || 0;
  if (val >= 1_000_000_000) return (val / 1_000_000_000).toFixed(2).replace(/\.00$/, '') + ' tỷ đ';
  if (val >= 1_000_000)     return (val / 1_000_000).toFixed(2).replace(/\.?0+$/, '') + 'tr đ';
  return val.toLocaleString('vi-VN') + 'đ';
};

const formatFullVND = (n = 0) => (Number(n) || 0).toLocaleString('vi-VN') + 'đ';

const getGreetingByHour = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Chào Buổi Sáng';
  if (hour < 18) return 'Chào Buổi Chiều';
  return 'Chào Buổi Tối';
};

const calcPercentTrend = (current, previous) => {
  if (previous === 0) {
    return current > 0 ? { text: '+100%', positive: true } : { text: '0%', positive: true };
  }
  const diff = Math.round(((current - previous) / previous) * 100);
  return {
    text: `${diff >= 0 ? '+' : ''}${diff}%`,
    positive: diff >= 0,
  };
};

// ── Stat Card ──────────────────────────────────────────────────
const StatCard = ({ title, value, trend, positive = true, trendLabel, icon, accentColor, onClick }) => (
  <div
    onClick={onClick}
    className={`bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.06)] flex flex-col gap-3 transition-transform duration-200 ${
      onClick ? 'cursor-pointer hover:-translate-y-0.5' : ''
    }`}
    style={{ borderLeft: `4px solid ${accentColor}` }}
  >
    <div className="flex items-start justify-between">
      <div>
        <p className="text-[11px] font-bold text-[#aaa] uppercase tracking-[0.08em] m-0 mb-2">{title}</p>
        <p className="text-[26px] font-black text-[#1a1a1a] m-0 leading-none">{value}</p>
      </div>
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center text-[20px]"
        style={{ background: `${accentColor}18`, color: accentColor }}
      >
        {icon}
      </div>
    </div>
    <div className="flex items-center gap-2 flex-wrap">
      <span
        className={`inline-flex items-center gap-1 text-[12px] font-bold px-2 py-0.5 rounded-full ${
          positive ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'
        }`}
      >
        {positive ? <ArrowUpOutlined style={{ fontSize: 10 }} /> : <ArrowDownOutlined style={{ fontSize: 10 }} />}
        {trend}
      </span>
      <span className="text-[12px] text-[#999]">{trendLabel}</span>
    </div>
  </div>
);

// ── Bar Chart (7 ngày thực tế) ─────────────────────────────────
const BarChart = ({ data = [] }) => {
  const maxPct = Math.max(...data.map((d) => d.pct || 0), 0);

  return (
    <div className="flex items-end gap-2.5 h-[190px] pt-6">
      {data.map((d) => {
        const isHighest = d.pct > 0 && d.pct === maxPct;
        const barHeight = d.revenue > 0 ? Math.max(14, (d.pct / 100) * 140) : 6;

        return (
          <div key={`${d.day}-${d.date}`} className="flex-1 flex flex-col items-center gap-1.5">
            <Tooltip title={`${d.date}: ${formatFullVND(d.revenue)} (${d.orders} đơn)`}>
              <div
                className="w-full rounded-t-lg cursor-pointer transition-all duration-300 hover:opacity-80"
                style={{
                  height: `${barHeight}px`,
                  background:
                    d.revenue === 0
                      ? '#eceff3'
                      : isHighest
                        ? '#1a1a1a'
                        : 'linear-gradient(180deg, #444 0%, #888 100%)',
                }}
              />
            </Tooltip>
            <span className="text-[11px] text-[#666] font-semibold leading-none">{d.day}</span>
            <span className="text-[10px] text-[#bbb] leading-none">{d.date}</span>
          </div>
        );
      })}
    </div>
  );
};

// ── Donut Chart (Trạng thái đơn hàng thực tế) ──────────────────
const DonutChart = ({ items = [], total = 0 }) => {
  const r = 60, cx = 80, cy = 80, stroke = 26;
  const circ = 2 * Math.PI * r;
  let offsetPct = 0;

  return (
    <div className="flex flex-col items-center">
      <svg width="160" height="160" viewBox="0 0 160 160">
        <circle cx={cx} cy={cy} r={r} fill="none" strokeWidth={stroke} stroke="#f3f4f6" />
        {total > 0 &&
          items
            .filter((d) => d.count > 0)
            .map((d) => {
              const exactRatio = d.count / total;
              const dash = exactRatio * circ;
              const gap = circ - dash;
              const el = (
                <circle
                  key={d.key}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  strokeWidth={stroke}
                  stroke={d.color}
                  strokeDasharray={`${dash} ${gap}`}
                  strokeDashoffset={-offsetPct * circ + circ / 4}
                  style={{ transition: 'all 0.5s' }}
                />
              );
              offsetPct += exactRatio;
              return el;
            })}
        <text x={cx} y={cy - 4} textAnchor="middle" fontSize="20" fontWeight="800" fill="#1a1a1a">
          {total}
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" fontSize="11" fill="#999">
          đơn hàng
        </text>
      </svg>

      <div className="w-full flex flex-col gap-2 mt-3">
        {items.map((d) => (
          <div key={d.key} className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: d.color }} />
            <span className="flex-1 text-[12px] text-[#666]">{d.label}</span>
            <span className="text-[12px] font-bold text-[#1a1a1a]">{d.count}</span>
            <span className="text-[11px] text-[#bbb] w-9 text-right">{d.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ── Main Component ────────────────────────────────────────────
const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [dashboardData, setDashboardData] = useState({
    kpis: {
      totalProducts: 0,
      newProductsThisMonth: 0,
      totalCustomers: 0,
      newCustomersThisMonth: 0,
      todayOrders: 0,
      yesterdayOrders: 0,
      totalOrders: 0,
      monthRevenue: 0,
      lastMonthRevenue: 0,
      totalRevenue: 0,
    },
    revenue7Days: [],
    revenue7DaysTotal: 0,
    prev7DaysTotal: 0,
    orderStatusBreakdown: [],
    recentProducts: [],
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchDashboardStatsAdmin();
      setDashboardData(data);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không thể tải dữ liệu Dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleDeleteProduct = async (id) => {
    try {
      await deleteProduct(id);
      message.success('Đã xóa sản phẩm');
      loadDashboard();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không thể xóa sản phẩm');
    }
  };

  const handleExportReport = () => {
    const { kpis, recentProducts } = dashboardData;
    const rows = [
      ['CHỈ SỐ TỔNG QUAN HUGOCLO', 'GIÁ TRỊ'],
      ['Tổng sản phẩm', kpis.totalProducts],
      ['Tổng khách hàng', kpis.totalCustomers],
      ['Tổng đơn hàng', kpis.totalOrders],
      ['Đơn hàng hôm nay', kpis.todayOrders],
      ['Doanh thu tháng này (VND)', kpis.monthRevenue],
      ['Tổng doanh thu tích lũy (VND)', kpis.totalRevenue],
      [],
      ['DANH SÁCH SẢN PHẨM GẦN ĐÂY'],
      ['Mã SP', 'Tên sản phẩm', 'Loại', 'Giá bán (VND)', 'Tồn kho', 'Đã bán'],
      ...recentProducts.map((p) => [
        p._id,
        `"${(p.name || '').replace(/"/g, '""')}"`,
        PRODUCT_TYPE_INFO[p.productType]?.label || p.productType,
        p.price,
        p.stock,
        p.sold || 0,
      ]),
    ];

    const csvContent = '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hugoclo-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    message.success('Đã xuất báo cáo CSV!');
  };

  const filteredProducts = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return (dashboardData.recentProducts || [])
      .filter((p) => !q || p.name?.toLowerCase().includes(q) || p._id?.toLowerCase().includes(q))
      .map((p, idx) => ({
        key: p._id,
        index: idx + 1,
        _id: p._id,
        img: p.images?.[0] || '',
        name: p.name,
        sku: `#${String(p._id).slice(-6).toUpperCase()}`,
        typeInfo: PRODUCT_TYPE_INFO[p.productType] || { label: p.category?.name || 'Khác', color: 'default' },
        price: p.price,
        stock: p.stock ?? 0,
        sold: p.sold ?? 0,
      }));
  }, [dashboardData.recentProducts, searchText]);

  const { kpis } = dashboardData;
  const orderTrend = calcPercentTrend(kpis.todayOrders, kpis.yesterdayOrders);
  const monthRevTrend = calcPercentTrend(kpis.monthRevenue, kpis.lastMonthRevenue);
  const weekRevTrend = calcPercentTrend(dashboardData.revenue7DaysTotal, dashboardData.prev7DaysTotal);

  const columns = [
    {
      title: '#',
      dataIndex: 'index',
      width: 48,
      render: (v) => <span className="text-[#bbb] font-semibold text-[13px]">{v}</span>,
    },
    {
      title: 'Hình',
      dataIndex: 'img',
      width: 64,
      render: (src, r) =>
        src ? (
          <img src={src} alt={r.name} className="w-11 h-11 rounded-xl object-cover border border-[#f0f0f0]" />
        ) : (
          <div className="w-11 h-11 rounded-xl bg-[#f5f5f5] flex items-center justify-center text-[11px] text-[#bbb]">
            No img
          </div>
        ),
    },
    {
      title: 'Tên Sản Phẩm',
      dataIndex: 'name',
      render: (v, r) => (
        <div>
          <p className="font-semibold text-[13px] text-[#1a1a1a] m-0 leading-tight">{v}</p>
          <p className="text-[11px] text-[#bbb] m-0 mt-0.5">Mã: {r.sku}</p>
        </div>
      ),
    },
    {
      title: 'Phân Loại',
      dataIndex: 'typeInfo',
      render: (info) => (
        <Tag color={info.color} className="rounded-full font-semibold">
          {info.label}
        </Tag>
      ),
    },
    {
      title: 'Giá Bán',
      dataIndex: 'price',
      render: (v) => (
        <span className="font-bold text-[13px] text-[#1a1a1a] whitespace-nowrap">{formatFullVND(v)}</span>
      ),
    },
    {
      title: 'Tồn Kho',
      dataIndex: 'stock',
      render: (v) => (
        <span
          className={`font-bold text-[13px] ${
            v === 0 ? 'text-red-500' : v < 10 ? 'text-orange-500' : 'text-green-600'
          }`}
        >
          {v === 0 ? 'Hết hàng' : v}
        </span>
      ),
    },
    {
      title: 'Đã Bán',
      dataIndex: 'sold',
      render: (v) => <span className="text-[13px] font-semibold text-[#555]">{v}</span>,
    },
    {
      title: 'Trạng Thái',
      dataIndex: 'stock',
      key: 'status',
      render: (stock) => (
        <Tag color={stock > 0 ? 'success' : 'error'} className="rounded-full font-semibold">
          {stock > 0 ? 'Còn Hàng' : 'Hết Hàng'}
        </Tag>
      ),
    },
    {
      title: 'Thao Tác',
      key: 'actions',
      render: (_, r) => (
        <div className="flex items-center gap-2">
          <Tooltip title="Xem trên cửa hàng">
            <button
              onClick={() => navigate(`/products/${r._id}`)}
              className="w-8 h-8 rounded-lg bg-gray-100 text-[#555] border-none cursor-pointer flex items-center justify-center hover:bg-[#1a1a1a] hover:text-white transition-all"
            >
              <EyeOutlined style={{ fontSize: 13 }} />
            </button>
          </Tooltip>
          <Tooltip title="Quản lý sản phẩm">
            <button
              onClick={() => navigate('/admin/products')}
              className="w-8 h-8 rounded-lg bg-blue-50 text-blue-500 border-none cursor-pointer flex items-center justify-center hover:bg-blue-500 hover:text-white transition-all"
            >
              <EditOutlined style={{ fontSize: 13 }} />
            </button>
          </Tooltip>
          <Popconfirm
            title="Xóa sản phẩm này?"
            description="Hành động này không thể hoàn tác."
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDeleteProduct(r._id)}
          >
            <button className="w-8 h-8 rounded-lg bg-red-50 text-red-500 border-none cursor-pointer flex items-center justify-center hover:bg-red-500 hover:text-white transition-all">
              <DeleteOutlined style={{ fontSize: 13 }} />
            </button>
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout
      title={
        <span>
          {getGreetingByHour()}, {user?.fullName?.split(' ').pop() || 'Admin'}!
        </span>
      }
      // headerRight={
      //   <Tooltip title="Làm mới số liệu">
      //     <button
      //       onClick={loadDashboard}
      //       className="w-9 h-9 md:w-10 md:h-10 rounded-full border-[1.5px] border-[#ebebeb] bg-white flex items-center justify-center text-[#555] hover:border-[#1a1a1a] transition-colors cursor-pointer"
      //     >
      //       <ReloadOutlined spin={loading} className="text-[15px]" />
      //     </button>
      //   </Tooltip>
      // }
    >
      <Spin spinning={loading}>
        <div className="flex flex-col gap-5">
          {/* Stats grid (4 cột thực tế từ DB) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title="Tổng Sản Phẩm"
              value={kpis.totalProducts}
              trend={`+${kpis.newProductsThisMonth}`}
              positive
              trendLabel="thêm trong tháng"
              icon={<ShoppingOutlined />}
              accentColor="#3b82f6"
              onClick={() => navigate('/admin/products')}
            />
            <StatCard
              title="Tổng Khách Hàng"
              value={kpis.totalCustomers}
              trend={`+${kpis.newCustomersThisMonth}`}
              positive
              trendLabel="mới tháng này"
              icon={<TeamOutlined />}
              accentColor="#22c55e"
              onClick={() => navigate('/admin/customers')}
            />
            <StatCard
              title="Đơn Hàng Hôm Nay"
              value={kpis.todayOrders}
              trend={orderTrend.text}
              positive={orderTrend.positive}
              trendLabel={`vs hôm qua (${kpis.totalOrders} tổng đơn)`}
              icon={<ShoppingCartOutlined />}
              accentColor="#f97316"
              onClick={() => navigate('/admin/orders')}
            />
            <StatCard
              title="Doanh Thu Tháng"
              value={formatCompactVND(kpis.monthRevenue)}
              trend={monthRevTrend.text}
              positive={monthRevTrend.positive}
              trendLabel={`tích lũy: ${formatCompactVND(kpis.totalRevenue)}`}
              icon={<RiseOutlined />}
              accentColor="#8b5cf6"
              onClick={() => navigate('/admin/orders')}
            />
          </div>

          {/* Charts row */}
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Bar chart — revenue 7 ngày */}
            <div className="flex-[1.5] bg-white rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.05)]">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="text-[15px] font-bold text-[#1a1a1a] m-0 mb-1">Doanh Thu 7 Ngày Qua</h3>
                  <p className="text-[12px] text-[#999] m-0">
                    Tổng 7 ngày:{' '}
                    <strong className="text-[#1a1a1a]">{formatFullVND(dashboardData.revenue7DaysTotal)}</strong>
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-[12px] font-bold px-2.5 py-1 rounded-full ${
                    weekRevTrend.positive ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'
                  }`}
                >
                  {weekRevTrend.positive ? (
                    <ArrowUpOutlined style={{ fontSize: 11 }} />
                  ) : (
                    <ArrowDownOutlined style={{ fontSize: 11 }} />
                  )}{' '}
                  {weekRevTrend.text}
                </span>
              </div>
              <BarChart data={dashboardData.revenue7Days} />
            </div>

            {/* Donut chart — order status */}
            <div className="flex-1 bg-white rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.05)]">
              <div className="mb-3">
                <h3 className="text-[15px] font-bold text-[#1a1a1a] m-0 mb-1">Trạng Thái Đơn Hàng</h3>
                <p className="text-[12px] text-[#999] m-0">
                  Tổng: <strong className="text-[#1a1a1a]">{kpis.totalOrders} đơn</strong>
                </p>
              </div>
              <DonutChart items={dashboardData.orderStatusBreakdown} total={kpis.totalOrders} />
            </div>
          </div>

          {/* Quick actions */}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => navigate('/admin/products')}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#1a1a1a] text-white rounded-xl border-none text-[13px] font-semibold cursor-pointer hover:bg-[#333] hover:-translate-y-px hover:shadow-lg transition-all duration-200"
            >
              <PlusOutlined /> Quản Lý & Thêm Sản Phẩm
            </button>
            <button
              onClick={() => navigate('/admin/orders')}
              className="flex items-center gap-2 px-5 py-2.5 bg-white text-[#1a1a1a] rounded-xl border-[1.5px] border-[#e0e0e0] text-[13px] font-semibold cursor-pointer hover:border-[#1a1a1a] hover:-translate-y-px transition-all duration-200"
            >
              <ShoppingCartOutlined /> Xử Lý Đơn Hàng
            </button>
            <button
              onClick={handleExportReport}
              className="flex items-center gap-2 px-5 py-2.5 bg-white text-[#1a1a1a] rounded-xl border-[1.5px] border-[#e0e0e0] text-[13px] font-semibold cursor-pointer hover:border-[#1a1a1a] hover:-translate-y-px transition-all duration-200"
            >
              <DownloadOutlined /> Xuất Báo Cáo CSV
            </button>
          </div>

          {/* Products table */}
          <div className="bg-white rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-5 border-b border-[#f5f5f5]">
              <h3 className="text-[15px] font-bold text-[#1a1a1a] m-0">Sản Phẩm Mới Nhất Trong Kho</h3>
              <div className="flex items-center gap-3">
                <Input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  allowClear
                  placeholder="Tìm sản phẩm..."
                  prefix={<SearchOutlined className="text-[#ccc]" />}
                  size="small"
                  style={{ width: 200, fontSize: 13 }}
                  className="rounded-lg"
                />
                <button
                  onClick={() => navigate('/admin/products')}
                  className="text-[13px] font-semibold text-[#1a1a1a] bg-transparent border-none cursor-pointer hover:underline whitespace-nowrap"
                >
                  Xem Tất Cả ({kpis.totalProducts}) →
                </button>
              </div>
            </div>
            <Table
              dataSource={filteredProducts}
              columns={columns}
              pagination={false}
              size="middle"
              scroll={{ x: 760 }}
              rowClassName="hover:bg-[#fafafa]"
              className="admin-table-custom"
            />
          </div>
        </div>
      </Spin>
    </AdminLayout>
  );
};

export default AdminDashboard;
