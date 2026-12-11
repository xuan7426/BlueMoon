import React from 'react';
import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';

export default function ConfirmDialog({
  open,
  title = 'Xác nhận thao tác',
  description,
  details = [],
  confirmLabel = 'Xác nhận',
  danger = false,
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal open={open} title={title} onClose={onClose} maxWidth="max-w-[440px]">
      <div className="space-y-3">
        {danger && (
          <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-red-200 flex items-start gap-2.5 text-xs text-[#DC2626]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{description}</span>
          </div>
        )}
        {!danger && description && <p className="text-sm text-[#475569]">{description}</p>}

        {details.length > 0 && (
          <div className="p-3.5 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5 text-xs">
            {details.map((item) => (
              <div key={item.label} className="flex justify-between gap-4">
                <span className="text-[#64748B]">{item.label}:</span>
                <span className="font-semibold text-[#0F172A] text-right">{item.value}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="h-9 px-4 bg-white border border-[#E2E8F0] hover:bg-slate-50 text-xs font-medium text-[#0F172A] rounded-[8px] transition"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`h-9 px-4 text-white text-xs font-medium rounded-[8px] transition disabled:opacity-60 ${
              danger ? 'bg-[#DC2626] hover:bg-red-700' : 'bg-[#0D9488] hover:bg-[#0F766E]'
            }`}
          >
            {loading ? 'Đang xử lý...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
