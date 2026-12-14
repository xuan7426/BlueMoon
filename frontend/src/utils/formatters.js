export const formatVND = (amount) => {
  const value = Number(amount || 0);
  return `${new Intl.NumberFormat('vi-VN').format(value)} ₫`;
};

export const formatNumber = (num) => {
  return new Intl.NumberFormat('vi-VN').format(Number(num || 0));
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('vi-VN');
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const CALCULATION_METHOD_LABELS = {
  BY_AREA: 'Theo diện tích (m²)',
  BY_VEHICLE: 'Theo phương tiện',
  BY_NOTIFICATION: 'Theo thông báo / chỉ số',
  FIXED_AMOUNT: 'Số tiền cố định',
};

export const BILLING_CYCLE_LABELS = {
  MONTHLY: 'Hàng tháng',
  QUARTERLY: 'Hàng quý',
  YEARLY: 'Hàng năm',
  ONE_TIME: 'Theo đợt',
};

export const VEHICLE_TYPE_LABELS = {
  BIKE: 'Xe đạp',
  MOTORBIKE: 'Xe máy',
  CAR: 'Ô tô',
};

export const VEHICLE_DEFAULT_RATES = {
  BIKE: 20000,
  MOTORBIKE: 70000,
  CAR: 1200000,
};

export const PAYMENT_METHOD_LABELS = {
  CASH: 'Tiền mặt (CASH)',
  BANK_TRANSFER: 'Chuyển khoản (BANK_TRANSFER)',
};

export const SERVICE_TYPE_LABELS = {
  ELECTRICITY: 'Điện sinh hoạt',
  WATER: 'Nước sạch',
  INTERNET: 'Internet / Truyền hình',
  CLEANING: 'Vệ sinh / Dịch vụ khác',
};

export const RESIDENCE_TYPE_LABELS = {
  TEMPORARY_RESIDENCE: 'Tạm trú',
  TEMPORARY_ABSENCE: 'Tạm vắng',
};

export const RESIDENT_CHANGE_TYPE_LABELS = {
  INCREASE: 'Tăng nhân khẩu (Chuyển đến)',
  DECREASE: 'Giảm nhân khẩu (Chuyển đi)',
  RELATIONSHIP_CHANGE: 'Thay đổi quan hệ chủ hộ',
};

export const RESIDENT_STATUS_LABELS = {
  THUONG_TRU: 'Thường trú',
  TAM_TRU: 'Tạm trú',
  CHUYEN_DI: 'Đã chuyển đi',
};

export const APARTMENT_STATUS_LABELS = {
  ACTIVE: 'Đang sử dụng',
  INACTIVE: 'Chưa sử dụng',
  IN_USE: 'Đang sử dụng',
  NOT_IN_USE: 'Chưa sử dụng',
};
