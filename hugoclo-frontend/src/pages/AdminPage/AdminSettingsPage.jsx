// ============================================================
// AdminSettingsPage — Trang Cài Đặt Hệ Thống & Tài Khoản Admin
// Route: /admin/settings (protected, admin only)
// ============================================================

import React, { useState, useEffect, useCallback } from 'react';
import {
  Form,
  Input,
  InputNumber,
  Switch,
  Select,
  Upload,
  Avatar,
  Spin,
  message,
} from 'antd';
import {
  ShopOutlined,
  CreditCardOutlined,
  UserOutlined,
  LockOutlined,
  SaveOutlined,
  CameraOutlined,
  CheckCircleFilled,
  CarOutlined,
  GlobalOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import AdminLayout from './AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { fetchStoreSettings, updateStoreSettings } from '../../api/settingService';
import {
  getMyProfile,
  updateMyProfile,
  changePassword,
  uploadAvatar,
} from '../../api/userService';

const { TextArea } = Input;

const TABS = [
  { key: 'store',    label: 'Thông Tin Cửa Hàng',      icon: <ShopOutlined /> },
  { key: 'shipping', label: 'Vận Chuyển & Thanh Toán', icon: <CreditCardOutlined /> },
  { key: 'profile',  label: 'Hồ Sơ Quản Trị Viên',     icon: <UserOutlined /> },
  { key: 'security', label: 'Bảo Mật & Mật Khẩu',      icon: <LockOutlined /> },
];

const AdminSettingsPage = () => {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('store');

  const [storeForm] = Form.useForm();
  const [shippingForm] = Form.useForm();
  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();

  const [loadingSettings, setLoadingSettings] = useState(true);
  const [savingStore, setSavingStore] = useState(false);
  const [savingShipping, setSavingShipping] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar || '');

  // ── Nạp dữ liệu cài đặt cửa hàng & profile Admin ─────────────
  const loadAllData = useCallback(async () => {
    setLoadingSettings(true);
    try {
      const [settings, profile] = await Promise.all([
        fetchStoreSettings(),
        getMyProfile(),
      ]);

      storeForm.setFieldsValue({
        storeName: settings.storeName,
        tagline: settings.tagline,
        contactEmail: settings.contactEmail,
        hotline: settings.hotline,
        address: settings.address,
        topBarAnnouncement: settings.topBarAnnouncement,
        facebook: settings.socialLinks?.facebook || '',
        instagram: settings.socialLinks?.instagram || '',
        tiktok: settings.socialLinks?.tiktok || '',
      });

      shippingForm.setFieldsValue({
        defaultShippingFee: settings.defaultShippingFee ?? 30000,
        freeShippingThreshold: settings.freeShippingThreshold ?? 500000,
        autoArchiveCancelledDays: settings.autoArchiveCancelledDays ?? 30,
        maintenanceMode: !!settings.maintenanceMode,
        cod: settings.paymentMethods?.cod ?? true,
        vnpay: settings.paymentMethods?.vnpay ?? true,
        momo: settings.paymentMethods?.momo ?? true,
      });

      profileForm.setFieldsValue({
        fullName: profile.fullName || '',
        email: profile.email || '',
        phone: profile.phone || '',
        gender: profile.gender || '',
      });

      setAvatarUrl(profile.avatar || '');
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không thể tải dữ liệu cài đặt');
    } finally {
      setLoadingSettings(false);
    }
  }, [storeForm, shippingForm, profileForm]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // ── Lưu thông tin cửa hàng ──────────────────────────────────
  const handleSaveStore = async (values) => {
    setSavingStore(true);
    try {
      const payload = {
        storeName: values.storeName,
        tagline: values.tagline,
        contactEmail: values.contactEmail,
        hotline: values.hotline,
        address: values.address,
        topBarAnnouncement: values.topBarAnnouncement,
        socialLinks: {
          facebook: values.facebook,
          instagram: values.instagram,
          tiktok: values.tiktok,
        },
      };
      await updateStoreSettings(payload);
      message.success('Đã lưu thông tin cửa hàng!');
    } catch (err) {
      message.error(err?.response?.data?.message || 'Lưu cài đặt thất bại');
    } finally {
      setSavingStore(false);
    }
  };

  // ── Lưu cấu hình vận chuyển & thanh toán ────────────────────
  const handleSaveShipping = async (values) => {
    if (!values.cod && !values.vnpay && !values.momo) {
      message.warning('Vui lòng bật ít nhất 1 phương thức thanh toán!');
      return;
    }
    setSavingShipping(true);
    try {
      const payload = {
        defaultShippingFee: values.defaultShippingFee,
        freeShippingThreshold: values.freeShippingThreshold,
        autoArchiveCancelledDays: values.autoArchiveCancelledDays,
        maintenanceMode: values.maintenanceMode,
        paymentMethods: {
          cod: values.cod,
          vnpay: values.vnpay,
          momo: values.momo,
        },
      };
      await updateStoreSettings(payload);
      message.success('Đã cập nhật cấu hình vận chuyển & thanh toán!');
    } catch (err) {
      message.error(err?.response?.data?.message || 'Cập nhật thất bại');
    } finally {
      setSavingShipping(false);
    }
  };

  // ── Upload ảnh đại diện Admin ───────────────────────────────
  const handleUploadAvatar = async (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    setUploadingAvatar(true);
    try {
      const res = await uploadAvatar(formData);
      setAvatarUrl(res.avatar);
      updateUser({ avatar: res.avatar });
      message.success('Đã cập nhật ảnh đại diện!');
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không thể tải ảnh đại diện');
    } finally {
      setUploadingAvatar(false);
    }
    return false;
  };

  // ── Lưu hồ sơ Admin ─────────────────────────────────────────
  const handleSaveProfile = async (values) => {
    setSavingProfile(true);
    try {
      const res = await updateMyProfile({
        fullName: values.fullName,
        phone: values.phone,
        gender: values.gender,
      });
      if (res.user) {
        updateUser({
          fullName: res.user.fullName,
          phone: res.user.phone,
          gender: res.user.gender,
        });
      }
      message.success('Đã cập nhật hồ sơ quản trị viên!');
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không thể cập nhật hồ sơ');
    } finally {
      setSavingProfile(false);
    }
  };

  // ── Đổi mật khẩu Admin ──────────────────────────────────────
  const handleChangePassword = async (values) => {
    setSavingPassword(true);
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      passwordForm.resetFields();
      message.success('Đổi mật khẩu thành công!');
    } catch (err) {
      message.error(err?.response?.data?.message || 'Đổi mật khẩu thất bại');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AdminLayout breadcrumb="Hệ Thống" title="Cài Đặt Quản Trị">
      <Spin spinning={loadingSettings}>
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* ── Left Sub-navigation ── */}
          <div className="w-full lg:w-[260px] shrink-0 bg-white rounded-2xl p-3 shadow-[0_2px_12px_rgba(0,0,0,0.05)] flex flex-row lg:flex-col gap-1.5 overflow-x-auto">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border-none text-[13px] font-semibold cursor-pointer transition-all text-left whitespace-nowrap ${
                    isActive
                      ? 'bg-[#1a1a1a] text-white shadow-sm'
                      : 'bg-transparent text-[#555] hover:bg-[#f5f5f5] hover:text-[#1a1a1a]'
                  }`}
                >
                  <span className="text-[16px] flex items-center">{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* ── Right Content Panel ── */}
          <div className="flex-1 w-full min-w-0">
            {/* TAB 1: THÔNG TIN CỬA HÀNG */}
            {activeTab === 'store' && (
              <div className="bg-white rounded-2xl p-6 md:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.05)]">
                <div className="border-b border-[#f0f0f0] pb-4 mb-6">
                  <h2 className="text-[18px] font-bold text-[#1a1a1a] m-0">Thông Tin Chung Cửa Hàng</h2>
                  <p className="text-[13px] text-[#888] m-0 mt-1">
                    Quản lý tên thương hiệu, thông tin liên hệ CSKH và kênh truyền thông của HugoClo.
                  </p>
                </div>

                <Form form={storeForm} layout="vertical" onFinish={handleSaveStore}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Form.Item
                      name="storeName"
                      label={<span className="font-semibold text-[13px]">Tên Thương Hiệu</span>}
                      rules={[{ required: true, message: 'Vui lòng nhập tên cửa hàng' }]}
                    >
                      <Input size="large" placeholder="HUGOCLO" />
                    </Form.Item>

                    <Form.Item
                      name="tagline"
                      label={<span className="font-semibold text-[13px]">Khẩu Hiệu (Tagline)</span>}
                    >
                      <Input size="large" placeholder="Thời trang tối giản hiện đại Việt Nam" />
                    </Form.Item>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Form.Item
                      name="contactEmail"
                      label={<span className="font-semibold text-[13px]">Email Chăm Sóc Khách Hàng</span>}
                      rules={[{ type: 'email', message: 'Email không hợp lệ' }]}
                    >
                      <Input size="large" placeholder="hello@hugoclo.vn" />
                    </Form.Item>

                    <Form.Item
                      name="hotline"
                      label={<span className="font-semibold text-[13px]">Số Hotline Tổng Đài</span>}
                    >
                      <Input size="large" placeholder="1800 8888" />
                    </Form.Item>
                  </div>

                  <Form.Item
                    name="address"
                    label={<span className="font-semibold text-[13px]">Địa Chỉ Cửa Hàng Chính</span>}
                  >
                    <Input size="large" placeholder="123 Đường Lê Lợi, Quận 1, TP. Hồ Chí Minh" />
                  </Form.Item>

                  <Form.Item
                    name="topBarAnnouncement"
                    label={<span className="font-semibold text-[13px]">Thông Báo Khuyến Mãi Đầu Trang (TopBar)</span>}
                  >
                    <TextArea rows={2} placeholder="MIỄN PHÍ VẬN CHUYỂN CHO ĐƠN HÀNG TRÊN 500K..." />
                  </Form.Item>

                  <div className="border-t border-[#f0f0f0] pt-5 mt-2 mb-2">
                    <p className="text-[13px] font-bold text-[#1a1a1a] flex items-center gap-2 mb-4">
                      <GlobalOutlined /> Liên Kết Mạng Xã Hội
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Form.Item name="facebook" label={<span className="text-[12px] font-medium text-[#666]">Facebook URL</span>}>
                        <Input placeholder="https://facebook.com/..." />
                      </Form.Item>
                      <Form.Item name="instagram" label={<span className="text-[12px] font-medium text-[#666]">Instagram URL</span>}>
                        <Input placeholder="https://instagram.com/..." />
                      </Form.Item>
                      <Form.Item name="tiktok" label={<span className="text-[12px] font-medium text-[#666]">TikTok URL</span>}>
                        <Input placeholder="https://tiktok.com/@..." />
                      </Form.Item>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={savingStore}
                      className="flex items-center gap-2 px-6 py-2.5 bg-[#1a1a1a] text-white rounded-xl border-none text-[13px] font-semibold cursor-pointer hover:bg-[#333] disabled:opacity-60 transition-all"
                    >
                      <SaveOutlined /> {savingStore ? 'Đang Lưu...' : 'Lưu Thông Tin Cửa Hàng'}
                    </button>
                  </div>
                </Form>
              </div>
            )}

            {/* TAB 2: VẬN CHUYỂN & THANH TOÁN */}
            {activeTab === 'shipping' && (
              <div className="bg-white rounded-2xl p-6 md:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.05)]">
                <div className="border-b border-[#f0f0f0] pb-4 mb-6">
                  <h2 className="text-[18px] font-bold text-[#1a1a1a] m-0">Vận Chuyển & Cổng Thanh Toán</h2>
                  <p className="text-[13px] text-[#888] m-0 mt-1">
                    Thiết lập biểu phí giao hàng, chính sách freeship, tự động lưu trữ đơn hàng và các phương thức thanh toán.
                  </p>
                </div>

                <Form form={shippingForm} layout="vertical" onFinish={handleSaveShipping}>
                  <p className="text-[13px] font-bold text-[#1a1a1a] flex items-center gap-2 mb-4">
                    <CarOutlined /> Chính Sách Vận Chuyển & Đơn Hàng
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <Form.Item
                      name="defaultShippingFee"
                      label={<span className="font-semibold text-[13px]">Phí Ship Mặc Định (đ)</span>}
                      rules={[{ required: true, message: 'Nhập phí vận chuyển' }]}
                    >
                      <InputNumber
                        min={0}
                        step={5000}
                        size="large"
                        style={{ width: '100%' }}
                        formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                        parser={(v) => v?.replace(/,/g, '')}
                      />
                    </Form.Item>

                    <Form.Item
                      name="freeShippingThreshold"
                      label={<span className="font-semibold text-[13px]">Miễn Phí Ship Từ (đ)</span>}
                      rules={[{ required: true, message: 'Nhập ngưỡng miễn phí ship' }]}
                    >
                      <InputNumber
                        min={0}
                        step={50000}
                        size="large"
                        style={{ width: '100%' }}
                        formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                        parser={(v) => v?.replace(/,/g, '')}
                      />
                    </Form.Item>

                    <Form.Item
                      name="autoArchiveCancelledDays"
                      label={<span className="font-semibold text-[13px]">Lưu Trữ Đơn Hủy Sau (Ngày)</span>}
                      rules={[{ required: true, message: 'Nhập số ngày' }]}
                    >
                      <InputNumber min={1} max={365} size="large" style={{ width: '100%' }} />
                    </Form.Item>
                  </div>

                  <div className="border-t border-[#f0f0f0] pt-6 mb-6">
                    <p className="text-[13px] font-bold text-[#1a1a1a] flex items-center gap-2 mb-4">
                      <CreditCardOutlined /> Phương Thức Thanh Toán Được Chấp Nhận
                    </p>

                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between p-4 rounded-xl border border-[#ebebeb] bg-[#fafafa]">
                        <div>
                          <p className="font-semibold text-[14px] text-[#1a1a1a] m-0">
                            Thanh Toán Khi Nhận Hàng (COD)
                          </p>
                          <p className="text-[12px] text-[#888] m-0 mt-0.5">
                            Khách hàng kiểm tra và thanh toán tiền mặt trực tiếp cho nhân viên giao hàng.
                          </p>
                        </div>
                        <Form.Item name="cod" valuePropName="checked" className="m-0">
                          <Switch />
                        </Form.Item>
                      </div>

                      <div className="flex items-center justify-between p-4 rounded-xl border border-[#ebebeb] bg-[#fafafa]">
                        <div>
                          <p className="font-semibold text-[14px] text-[#1a1a1a] m-0">
                            Cổng Thanh Toán VNPay (ATM / QR / Quốc Tế)
                          </p>
                          <p className="text-[12px] text-[#888] m-0 mt-0.5">
                            Tích hợp chữ ký số HMAC-SHA512 qua môi trường VNPay Sandbox.
                          </p>
                        </div>
                        <Form.Item name="vnpay" valuePropName="checked" className="m-0">
                          <Switch />
                        </Form.Item>
                      </div>

                      <div className="flex items-center justify-between p-4 rounded-xl border border-[#ebebeb] bg-[#fafafa]">
                        <div>
                          <p className="font-semibold text-[14px] text-[#1a1a1a] m-0">
                            Ví Điện Tử MoMo
                          </p>
                          <p className="text-[12px] text-[#888] m-0 mt-0.5">
                            Thanh toán nhanh kèm xác thực IPN Webhook tự động qua MoMo API v2.
                          </p>
                        </div>
                        <Form.Item name="momo" valuePropName="checked" className="m-0">
                          <Switch />
                        </Form.Item>
                      </div>

                      <div className="flex items-center justify-between p-4 rounded-xl border border-orange-200 bg-orange-50/50 mt-2">
                        <div>
                          <p className="font-semibold text-[14px] text-[#1a1a1a] m-0">
                            Chế Độ Bảo Trì Hệ Thống
                          </p>
                          <p className="text-[12px] text-[#888] m-0 mt-0.5">
                            Đánh dấu cửa hàng đang trong quá trình nâng cấp bảo trì định kỳ.
                          </p>
                        </div>
                        <Form.Item name="maintenanceMode" valuePropName="checked" className="m-0">
                          <Switch />
                        </Form.Item>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingShipping}
                      className="flex items-center gap-2 px-6 py-2.5 bg-[#1a1a1a] text-white rounded-xl border-none text-[13px] font-semibold cursor-pointer hover:bg-[#333] disabled:opacity-60 transition-all"
                    >
                      <SaveOutlined /> {savingShipping ? 'Đang Lưu...' : 'Lưu Cấu Hình'}
                    </button>
                  </div>
                </Form>
              </div>
            )}

            {/* TAB 3: HỒ SƠ QUẢN TRỊ VIÊN */}
            {activeTab === 'profile' && (
              <div className="bg-white rounded-2xl p-6 md:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.05)]">
                <div className="border-b border-[#f0f0f0] pb-4 mb-6">
                  <h2 className="text-[18px] font-bold text-[#1a1a1a] m-0">Hồ Sơ Quản Trị Viên</h2>
                  <p className="text-[13px] text-[#888] m-0 mt-1">
                    Cập nhật thông tin cá nhân và ảnh đại diện tài khoản Admin đang đăng nhập.
                  </p>
                </div>

                {/* Avatar Uploader */}
                <div className="flex items-center gap-5 mb-8 p-4 bg-[#fafafa] rounded-2xl border border-[#f0f0f0]">
                  <Avatar
                    size={76}
                    src={avatarUrl || undefined}
                    style={{
                      background: 'linear-gradient(135deg,#1a1a1a,#444)',
                      fontSize: 28,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {user?.fullName?.[0]?.toUpperCase() || 'A'}
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-[16px] font-bold text-[#1a1a1a] m-0">{user?.fullName || 'Admin'}</p>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#1a1a1a] text-white px-2.5 py-0.5 rounded-full">
                        <CheckCircleFilled style={{ fontSize: 10 }} /> ADMIN
                      </span>
                    </div>
                    <p className="text-[13px] text-[#888] m-0 mt-0.5 mb-3">{user?.email}</p>

                    <Upload showUploadList={false} accept="image/*" beforeUpload={handleUploadAvatar}>
                      <button
                        type="button"
                        disabled={uploadingAvatar}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#d9d9d9] bg-white text-[12px] font-semibold text-[#333] cursor-pointer hover:border-[#1a1a1a] transition-colors"
                      >
                        <CameraOutlined /> {uploadingAvatar ? 'Đang tải ảnh...' : 'Đổi Ảnh Đại Diện'}
                      </button>
                    </Upload>
                  </div>
                </div>

                <Form form={profileForm} layout="vertical" onFinish={handleSaveProfile}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Form.Item
                      name="fullName"
                      label={<span className="font-semibold text-[13px]">Họ và Tên</span>}
                      rules={[{ required: true, message: 'Họ tên không được để trống' }]}
                    >
                      <Input size="large" placeholder="Nhập họ và tên..." />
                    </Form.Item>

                    <Form.Item
                      name="email"
                      label={<span className="font-semibold text-[13px]">Email Đăng Nhập (Cố Định)</span>}
                    >
                      <Input size="large" disabled />
                    </Form.Item>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Form.Item
                      name="phone"
                      label={<span className="font-semibold text-[13px]">Số Điện Thoại</span>}
                    >
                      <Input size="large" placeholder="090xxxxxxx" />
                    </Form.Item>

                    <Form.Item
                      name="gender"
                      label={<span className="font-semibold text-[13px]">Giới Tính</span>}
                    >
                      <Select
                        size="large"
                        options={[
                          { value: '', label: 'Chưa chọn' },
                          { value: 'male', label: 'Nam' },
                          { value: 'female', label: 'Nữ' },
                          { value: 'other', label: 'Khác' },
                        ]}
                      />
                    </Form.Item>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="flex items-center gap-2 px-6 py-2.5 bg-[#1a1a1a] text-white rounded-xl border-none text-[13px] font-semibold cursor-pointer hover:bg-[#333] disabled:opacity-60 transition-all"
                    >
                      <SaveOutlined /> {savingProfile ? 'Đang Lưu...' : 'Cập Nhật Hồ Sơ'}
                    </button>
                  </div>
                </Form>
              </div>
            )}

            {/* TAB 4: BẢO MẬT & MẬT KHẨU */}
            {activeTab === 'security' && (
              <div className="bg-white rounded-2xl p-6 md:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.05)]">
                <div className="border-b border-[#f0f0f0] pb-4 mb-6">
                  <h2 className="text-[18px] font-bold text-[#1a1a1a] m-0">Bảo Mật & Đổi Mật Khẩu</h2>
                  <p className="text-[13px] text-[#888] m-0 mt-1">
                    Nên thay đổi mật khẩu định kỳ và sử dụng mật khẩu mạnh từ 6 ký tự trở lên để bảo vệ quyền Quản trị.
                  </p>
                </div>

                <div className="flex items-center gap-3 p-4 rounded-xl bg-green-50 border border-green-100 mb-6">
                  <SafetyCertificateOutlined className="text-green-600 text-[22px]" />
                  <div>
                    <p className="text-[13px] font-bold text-green-800 m-0">
                      Xác thực JWT & Phân quyền RBAC đang kích hoạt
                    </p>
                    <p className="text-[12px] text-green-700 m-0 mt-0.5">
                      Mật khẩu được mã hóa một chiều bằng thuật toán Bcrypt (Cost Factor 12).
                    </p>
                  </div>
                </div>

                <Form
                  form={passwordForm}
                  layout="vertical"
                  onFinish={handleChangePassword}
                  className="max-w-[520px]"
                >
                  <Form.Item
                    name="currentPassword"
                    label={<span className="font-semibold text-[13px]">Mật Khẩu Hiện Tại</span>}
                    rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại' }]}
                  >
                    <Input.Password size="large" placeholder="Nhập mật khẩu hiện tại..." />
                  </Form.Item>

                  <Form.Item
                    name="newPassword"
                    label={<span className="font-semibold text-[13px]">Mật Khẩu Mới</span>}
                    rules={[
                      { required: true, message: 'Vui lòng nhập mật khẩu mới' },
                      { min: 6, message: 'Mật khẩu mới phải có ít nhất 6 ký tự' },
                    ]}
                  >
                    <Input.Password size="large" placeholder="Tối thiểu 6 ký tự..." />
                  </Form.Item>

                  <Form.Item
                    name="confirmPassword"
                    label={<span className="font-semibold text-[13px]">Xác Nhận Mật Khẩu Mới</span>}
                    dependencies={['newPassword']}
                    rules={[
                      { required: true, message: 'Vui lòng xác nhận lại mật khẩu mới' },
                      ({ getFieldValue }) => ({
                        validator(_, value) {
                          if (!value || getFieldValue('newPassword') === value) {
                            return Promise.resolve();
                          }
                          return Promise.reject(new Error('Mật khẩu xác nhận không khớp!'));
                        },
                      }),
                    ]}
                  >
                    <Input.Password size="large" placeholder="Nhập lại mật khẩu mới..." />
                  </Form.Item>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={savingPassword}
                      className="flex items-center gap-2 px-6 py-2.5 bg-[#1a1a1a] text-white rounded-xl border-none text-[13px] font-semibold cursor-pointer hover:bg-[#333] disabled:opacity-60 transition-all"
                    >
                      <LockOutlined /> {savingPassword ? 'Đang Cập Nhật...' : 'Đổi Mật Khẩu'}
                    </button>
                  </div>
                </Form>
              </div>
            )}
          </div>
        </div>
      </Spin>
    </AdminLayout>
  );
};

export default AdminSettingsPage;
