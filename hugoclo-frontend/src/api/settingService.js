// ============================================================
// settingService.js — Gọi API cấu hình hệ thống cửa hàng
// ============================================================

import api from './axios';

export const fetchStoreSettings = async () => {
  const { data } = await api.get('/settings');
  return data;
};

export const updateStoreSettings = async (payload) => {
  const { data } = await api.put('/settings', payload);
  return data;
};
