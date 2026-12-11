import React from 'react';

const BADGE_STYLES = {
  ACTIVE: { bg: 'bg-[#ECFDF5]', text: 'text-[#059669]', dot: 'bg-[#059669]', label: 'ACTIVE' },
  IN_USE: { bg: 'bg-[#ECFDF5]', text: 'text-[#059669]', dot: 'bg-[#059669]', label: 'IN_USE' },
  CONFIRMED: { bg: 'bg-[#ECFDF5]', text: 'text-[#059669]', dot: 'bg-[#059669]', label: 'CONFIRMED' },
  THUONG_TRU: { bg: 'bg-[#ECFDF5]', text: 'text-[#059669]', dot: 'bg-[#059669]', label: 'Thường trú' },
  PAID: { bg: 'bg-[#ECFDF5]', text: 'text-[#059669]', dot: 'bg-[#059669]', label: 'PAID' },
  COMPLETED: { bg: 'bg-[#ECFDF5]', text: 'text-[#059669]', dot: 'bg-[#059669]', label: 'COMPLETED' },
  SUCCESS: { bg: 'bg-[#ECFDF5]', text: 'text-[#059669]', dot: 'bg-[#059669]', label: 'THÀNH CÔNG' },
  OPEN: { bg: 'bg-[#F0FDFA]', text: 'text-[#0D9488]', dot: 'bg-[#0D9488]', label: 'OPEN' },
  ROOT_ADMIN: { bg: 'bg-[#F0FDFA]', text: 'text-[#0D9488]', dot: null, label: 'ROOT_ADMIN' },
  ADMIN: { bg: 'bg-slate-100', text: 'text-[#475569]', dot: null, label: 'ADMIN' },
  TAM_TRU: { bg: 'bg-[#F0FDFA]', text: 'text-[#0D9488]', dot: 'bg-[#0D9488]', label: 'Tạm trú' },
  TEMPORARY_RESIDENCE: { bg: 'bg-[#F0FDFA]', text: 'text-[#0D9488]', dot: null, label: 'Tạm trú' },
  INCREASE: { bg: 'bg-[#ECFDF5]', text: 'text-[#059669]', dot: null, label: 'Tăng nhân khẩu' },
  RELATIONSHIP_CHANGE: { bg: 'bg-[#F0FDFA]', text: 'text-[#0D9488]', dot: null, label: 'Đổi quan hệ' },

  PARTIALLY_PAID: { bg: 'bg-[#FFFBEB]', text: 'text-[#D97706]', dot: 'bg-[#D97706]', label: 'PARTIALLY_PAID' },
  EXPIRED: { bg: 'bg-[#FFFBEB]', text: 'text-[#D97706]', dot: 'bg-[#D97706]', label: 'EXPIRED' },
  PENDING: { bg: 'bg-[#FFFBEB]', text: 'text-[#D97706]', dot: 'bg-[#D97706]', label: 'PENDING' },
  TEMPORARY_ABSENCE: { bg: 'bg-[#FFFBEB]', text: 'text-[#D97706]', dot: null, label: 'Tạm vắng' },

  UNPAID: { bg: 'bg-[#FEF2F2]', text: 'text-[#DC2626]', dot: 'bg-[#DC2626]', label: 'UNPAID' },
  CANCELLED: { bg: 'bg-[#FEF2F2]', text: 'text-[#DC2626]', dot: 'bg-[#DC2626]', label: 'CANCELLED' },
  LOCKED: { bg: 'bg-[#FEF2F2]', text: 'text-[#DC2626]', dot: 'bg-[#DC2626]', label: 'LOCKED' },
  NOT_IN_USE: { bg: 'bg-[#FEF2F2]', text: 'text-[#DC2626]', dot: 'bg-[#DC2626]', label: 'NOT_IN_USE' },
  DECREASE: { bg: 'bg-[#FEF2F2]', text: 'text-[#DC2626]', dot: null, label: 'Giảm nhân khẩu' },
  INACTIVE: { bg: 'bg-slate-100', text: 'text-[#64748B]', dot: 'bg-[#94A3B8]', label: 'INACTIVE' },
  CHUYEN_DI: { bg: 'bg-slate-100', text: 'text-[#64748B]', dot: 'bg-[#94A3B8]', label: 'Đã chuyển đi' },
  CLOSED: { bg: 'bg-slate-100', text: 'text-[#64748B]', dot: 'bg-[#94A3B8]', label: 'CLOSED' },

  CASH: { bg: 'bg-slate-100', text: 'text-[#475569]', dot: null, label: 'Tiền mặt' },
  BANK_TRANSFER: { bg: 'bg-[#F0FDFA]', text: 'text-[#0D9488]', dot: null, label: 'Chuyển khoản' },
};

export default function StatusBadge({ status, label }) {
  const cfg = BADGE_STYLES[status] || {
    bg: 'bg-slate-100',
    text: 'text-[#475569]',
    dot: null,
    label: status || '—',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${cfg.bg} ${cfg.text}`}
    >
      {cfg.dot && <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />}
      <span>{label || cfg.label}</span>
    </span>
  );
}
