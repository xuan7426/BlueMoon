import React from 'react';
import { Printer } from 'lucide-react';
import { formatDateTime, formatVND, PAYMENT_METHOD_LABELS } from '../../utils/formatters';

export default function ReceiptModal({ receipt, onClose }) {
  if (!receipt) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/40 flex items-start justify-center pt-6 sm:pt-10 px-4 pb-8 overflow-y-auto">
      <div
        id="printable-receipt"
        className="w-full max-w-[460px] bg-white border-2 border-[#0D9488] rounded-[12px] p-6 animate-fade-in shadow-xl"
      >
        <div className="flex items-center justify-between pb-4 receipt-dashed">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[8px] bg-[#0D9488] text-white flex items-center justify-center font-bold text-sm">
              BM
            </div>
            <div>
              <div className="text-sm font-bold text-[#0F172A]">BIÊN LAI THU PHÍ ĐIỆN TỬ</div>
              <div className="text-[11px] text-[#64748B]">Ban Quản Lý Chung Cư BlueMoon</div>
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECFDF5] text-[#059669]">
            ĐÃ THU TIỀN
          </span>
        </div>

        <div className="py-4 space-y-2.5 text-xs receipt-dashed">
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Mã biên lai:</span>
            <span className="font-semibold text-[#0F172A] tabular-nums">{receipt.receiptCode}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Mã giao dịch:</span>
            <span className="font-medium text-[#0F172A] tabular-nums">{receipt.paymentCode}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Ngày thanh toán:</span>
            <span className="text-[#0F172A] tabular-nums">{formatDateTime(receipt.paymentDate)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Căn hộ:</span>
            <span className="font-semibold text-[#0F172A]">{receipt.apartmentCode}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Người nộp tiền:</span>
            <span className="text-[#0F172A]">{receipt.payerName}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Khoản thu:</span>
            <span className="font-medium text-[#0F172A] text-right">{receipt.feeName}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Kỳ thu:</span>
            <span className="text-[#0F172A] tabular-nums">{receipt.periodName}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Phương thức:</span>
            <span className="font-medium text-[#0F172A]">
              {PAYMENT_METHOD_LABELS[receipt.paymentMethod] || receipt.paymentMethod}
            </span>
          </div>
          {receipt.bankTransactionRef && (
            <div className="flex justify-between gap-4">
              <span className="text-[#64748B]">Mã GD Ngân hàng:</span>
              <span className="font-medium text-[#0F172A] tabular-nums">{receipt.bankTransactionRef}</span>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Người xác nhận:</span>
            <span className="text-[#0F172A]">{receipt.confirmedBy}</span>
          </div>
          {receipt.note && (
            <div className="flex justify-between gap-4">
              <span className="text-[#64748B] shrink-0">Ghi chú:</span>
              <span className="text-[#0F172A] text-right">{receipt.note}</span>
            </div>
          )}
        </div>

        <div className="py-4 flex items-center justify-between">
          <span className="text-xs font-medium text-[#64748B]">Tổng số tiền thực nhận:</span>
          <span className="text-xl font-bold text-[#0D9488] tabular-nums">
            {formatVND(receipt.amountReceived)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 no-print">
          <button
            type="button"
            onClick={onClose}
            className="h-10 bg-white border border-[#E2E8F0] hover:bg-slate-50 text-xs font-medium text-[#0F172A] rounded-[8px] transition"
          >
            Đóng cửa sổ
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-10 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium rounded-[8px] flex items-center justify-center gap-1.5 transition"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>In biên lai / Xuất PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}
