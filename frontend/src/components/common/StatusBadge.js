import React from 'react';

const BADGE_STYLES = {
  ACTIVE: { bg: 'bg-[#ECFDF5]', text: 'text-[#059669]', dot: 'bg-[#059669]', label: 'ACTIVE' },
  PAID: { bg: 'bg-[#ECFDF5]', text: 'text-[#059669]', dot: 'bg-[#059669]', label: 'PAID' },
  COMPLETED: { bg: 'bg-[#ECFDF5]', text: 'text-[#059669]', dot: 'bg-[#059669]', label: 'COMPLETED' },
  SUCCESS: { bg: 'bg-[#ECFDF5]', text: 'text-[#059669]', dot: 'bg-[#059669]', label: 'THÀNH CÔNG' },
  OPEN: { bg: 'bg-[#F0FDFA]', text: 'text-[#0D9488]', dot: 'bg-[#0D9488]', label: 'OPEN' },

  PARTIALLY_PAID: { bg: 'bg-[#FFFBEB]', text: 'text-[#D97706]', dot: 'bg-[#D97706]', label: 'PARTIALLY_PAID' },
  EXPIRED: { bg: 'bg-[#FFFBEB]', text: 'text-[#D97706]', dot: 'bg-[#D97706]', label: 'EXPIRED' },
  PENDING: { bg: 'bg-[#FFFBEB]', text: 'text-[#D97706]', dot: 'bg-[#D97706]', label: 'PENDING' },

  UNPAID: { bg: 'bg-[#FEF2F2]', text: 'text-[#DC2626]', dot: 'bg-[#DC2626]', label: 'UNPAID' },
  CANCELLED: { bg: 'bg-[#FEF2F2]', text: 'text-[#DC2626]', dot: 'bg-[#DC2626]', label: 'CANCELLED' },
  INACTIVE: { bg: 'bg-slate-100', text: 'text-[#64748B]', dot: 'bg-[#94A3B8]', label: 'INACTIVE' },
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
