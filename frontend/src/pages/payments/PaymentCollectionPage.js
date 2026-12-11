import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { paymentService } from '../../services/paymentService';
import { formatAdminLabel } from '../../services/authService';
import { useFeePeriods } from '../../hooks/useFeePeriods';
import { formatVND } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import StateContainer from '../../components/common/StateContainer';
import ReceiptModal from '../../components/common/ReceiptModal';
import ResetFilterButton from '../../components/common/ResetFilterButton';

export default function PaymentCollectionPage() {
  const { showToast, currentUser } = useApp();
  const { periodOptions } = useFeePeriods();

  const [filters, setFilters] = useState({
    apartmentCode: '',
    ownerName: '',
    periodName: '',
    feeName: '',
    status: '',
  });
  const [feeList, setFeeList] = useState([]);
  const [selectedFee, setSelectedFee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Payment Form
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [amountReceived, setAmountReceived] = useState('');
  const [payerName, setPayerName] = useState('');
  const [bankTransactionRef, setBankTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [receipt, setReceipt] = useState(null);

  const loadFees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await paymentService.searchApartmentFees(filters);
      const list = res.content || [];
      setFeeList(list);

      if (list.length > 0) {
        const matchCurrent = selectedFee ? list.find((item) => item.id === selectedFee.id) : null;
        const target = matchCurrent || list.find((item) => item.status !== 'PAID') || list[0];
        await selectFee(target.id);
      } else {
        setSelectedFee(null);
      }
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách khoản phí phải đóng.');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  useEffect(() => {
    loadFees();
  }, [loadFees]);

  const selectFee = async (apartmentFeeId) => {
    try {
      const detail = await paymentService.getApartmentFeeDetail(apartmentFeeId);
      setSelectedFee(detail);
      setAmountReceived(detail.remainingAmount > 0 ? String(detail.remainingAmount) : '');
      setPayerName(detail.ownerName || '');
      setBankTransactionRef('');
      setNote('');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    if (!selectedFee) return;
    const amount = Number(amountReceived);
    if (!amount || amount <= 0) {
      showToast('Số tiền thực nhận phải lớn hơn 0.', 'error');
      return;
    }
    if (amount > selectedFee.remainingAmount) {
      showToast('Số tiền thực nhận không được vượt quá số tiền còn thiếu.', 'error');
      return;
    }
    if (paymentMethod === 'BANK_TRANSFER' && !bankTransactionRef.trim()) {
      showToast('Vui lòng nhập mã giao dịch ngân hàng khi thu bằng chuyển khoản.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const result = await paymentService.recordPayment(selectedFee.id, {
        paymentMethod,
        amountReceived: amount,
        payerName: payerName.trim(),
        bankTransactionRef: paymentMethod === 'BANK_TRANSFER' ? bankTransactionRef.trim() : '',
        paymentDate: new Date(paymentDate).toISOString(),
        note: note.trim(),
        confirmedBy: formatAdminLabel(currentUser),
      });

      const receiptData = await paymentService.getReceipt(result.payment.id);
      setReceipt(receiptData);
      showToast('Đã ghi nhận giao dịch thanh toán & tạo biên lai thành công!');
      await loadFees();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Ghi nhận thu phí & Xuất biên lai</h1>
        <p className="text-sm text-[#64748B] mt-0.5">
          Tìm kiếm khoản phí phải đóng, ghi nhận thanh toán tiền mặt / chuyển khoản và xuất biên lai điện tử
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.apartmentCode}
            onChange={(e) => setFilters((f) => ({ ...f, apartmentCode: e.target.value }))}
            placeholder="Mã căn hộ (A101...)"
            className="w-full h-9 pl-9 pr-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
          />
        </div>
        <input
          type="text"
          value={filters.ownerName}
          onChange={(e) => setFilters((f) => ({ ...f, ownerName: e.target.value }))}
          placeholder="Tên cư dân / chủ hộ..."
          className="h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
        />
        <input
          type="text"
          value={filters.feeName}
          onChange={(e) => setFilters((f) => ({ ...f, feeName: e.target.value }))}
          placeholder="Tên khoản thu..."
          className="h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
        />
        <select
          value={filters.periodName}
          onChange={(e) => setFilters((f) => ({ ...f, periodName: e.target.value }))}
          className="h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] bg-white focus:outline-none focus:border-[#0D9488]"
        >
          <option value="">Tất cả kỳ thu</option>
          {periodOptions.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          className="h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] bg-white focus:outline-none focus:border-[#0D9488]"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="UNPAID">UNPAID (Chưa đóng)</option>
          <option value="PARTIALLY_PAID">PARTIALLY_PAID (Một phần)</option>
          <option value="PAID">PAID (Đã đủ)</option>
        </select>
        <ResetFilterButton
          onClick={() =>
            setFilters({ apartmentCode: '', ownerName: '', periodName: '', feeName: '', status: '' })
          }
          disabled={
            !Boolean(
              filters.apartmentCode ||
                filters.ownerName ||
                filters.periodName ||
                filters.feeName ||
                filters.status
            )
          }
        />
      </div>

      {/* 2-Column POS Layout */}
      <StateContainer
        loading={loading}
        error={error}
        isEmpty={feeList.length === 0}
        emptyTitle="Không tìm thấy khoản phí cần thu"
        emptyDescription="Thử thay đổi bộ lọc mã căn hộ, kỳ thu hoặc trạng thái thanh toán."
        onRetry={loadFees}
        onResetEmpty={() =>
          setFilters({ apartmentCode: '', ownerName: '', periodName: '', feeName: '', status: '' })
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: List of apartment fees */}
          <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Bước 1: Chọn khoản phí công nợ ({feeList.length} khoản)
              </span>
            </div>

            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {feeList.map((fee) => {
                const isSelected = selectedFee?.id === fee.id;
                return (
                  <div
                    key={fee.id}
                    onClick={() => selectFee(fee.id)}
                    className={`p-4 rounded-[10px] border transition cursor-pointer ${
                      isSelected
                        ? 'border-[#0D9488] bg-[#F0FDFA]/70'
                        : 'border-[#E2E8F0] bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="selected_apartment_fee"
                          checked={isSelected}
                          onChange={() => selectFee(fee.id)}
                          className="mt-1 accent-[#0D9488]"
                        />
                        <div>
                          <div className="text-sm font-semibold text-[#0F172A]">
                            <span className="text-[#0D9488]">{fee.apartmentCode}</span> • {fee.feeName}
                          </div>
                          <div className="text-xs text-[#64748B] mt-0.5">
                            Mã: <span className="tabular-nums font-medium">{fee.id}</span> • Chủ hộ: {fee.ownerName} • Kỳ:{' '}
                            <span className="tabular-nums">{fee.periodName}</span>
                          </div>
                        </div>
                      </div>
                      <StatusBadge status={fee.status} />
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-3 pt-2.5 border-t border-[#E2E8F0]/70 text-xs tabular-nums">
                      <div>
                        <span className="text-[#64748B] block">Phải đóng</span>
                        <span className="font-medium text-[#0F172A]">{formatVND(fee.amountDue)}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Đã đóng</span>
                        <span className="font-medium text-[#059669]">{formatVND(fee.amountPaid)}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[#64748B] block">Còn thiếu</span>
                        <span
                          className={`font-semibold ${
                            fee.remainingAmount > 0 ? 'text-[#DC2626]' : 'text-[#059669]'
                          }`}
                        >
                          {formatVND(fee.remainingAmount)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Payment Form */}
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-5 sticky top-20">
            {selectedFee ? (
              <>
                <div className="pb-4 border-b border-[#E2E8F0] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Bước 2: Ghi nhận thanh toán
                    </span>
                    <StatusBadge status={selectedFee.status} />
                  </div>
                  <h2 className="text-base font-semibold text-[#0F172A]">
                    {selectedFee.apartmentCode} — {selectedFee.feeName}
                  </h2>
                  <div className="text-xs text-[#64748B]">
                    Mã khoản phí: <span className="font-medium text-[#0F172A]">{selectedFee.id}</span> • Kỳ{' '}
                    {selectedFee.periodName}
                  </div>
                  <div className="mt-2 p-3 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between text-xs">
                    <span className="text-[#64748B]">Công nợ còn thiếu:</span>
                    <span
                      className={`text-base font-bold tabular-nums ${
                        selectedFee.remainingAmount > 0 ? 'text-[#DC2626]' : 'text-[#059669]'
                      }`}
                    >
                      {formatVND(selectedFee.remainingAmount)}
                    </span>
                  </div>
                </div>

                {selectedFee.status === 'PAID' ? (
                  <div className="p-4 rounded-[10px] bg-[#ECFDF5] border border-emerald-200 text-xs text-[#059669] text-center space-y-1">
                    <div className="font-semibold">Khoản phí này đã được thanh toán đủ 100%</div>
                    <div>Vui lòng chọn khoản phí UNPAID hoặc PARTIALLY_PAID khác để ghi nhận thanh toán.</div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitPayment} className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-[#0F172A] mb-1.5">Phương thức thanh toán</label>
                      <div className="grid grid-cols-2 gap-2 p-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px]">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('CASH')}
                          className={`py-2 text-xs rounded-[6px] transition ${
                            paymentMethod === 'CASH'
                              ? 'bg-white text-[#0D9488] font-semibold border border-[#E2E8F0]'
                              : 'text-[#64748B] font-medium hover:text-[#0F172A]'
                          }`}
                        >
                          TIỀN MẶT (CASH)
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('BANK_TRANSFER')}
                          className={`py-2 text-xs rounded-[6px] transition ${
                            paymentMethod === 'BANK_TRANSFER'
                              ? 'bg-white text-[#0D9488] font-semibold border border-[#E2E8F0]'
                              : 'text-[#64748B] font-medium hover:text-[#0F172A]'
                          }`}
                        >
                          CHUYỂN KHOẢN
                        </button>
                      </div>
                    </div>

                    {paymentMethod === 'BANK_TRANSFER' && (
                      <div className="animate-fade-in">
                        <label className="block text-xs font-medium text-[#0F172A] mb-1">
                          Mã giao dịch ngân hàng <span className="text-[#DC2626]">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={bankTransactionRef}
                          onChange={(e) => setBankTransactionRef(e.target.value)}
                          placeholder="VD: FT26342891024..."
                          className="w-full h-10 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                        />
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-medium text-[#0F172A]">
                          Số tiền thực nhận (VNĐ) <span className="text-[#DC2626]">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setAmountReceived(String(selectedFee.remainingAmount))}
                          className="text-[11px] font-medium text-[#0D9488] hover:underline"
                        >
                          Đóng đủ công nợ
                        </button>
                      </div>
                      <input
                        type="number"
                        min="1"
                        max={selectedFee.remainingAmount}
                        required
                        value={amountReceived}
                        onChange={(e) => setAmountReceived(e.target.value)}
                        className="w-full h-10 px-3 text-sm font-semibold tabular-nums border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#0F172A] mb-1">
                          Người nộp tiền <span className="text-[#DC2626]">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={payerName}
                          onChange={(e) => setPayerName(e.target.value)}
                          className="w-full h-10 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#0F172A] mb-1">Ngày thanh toán</label>
                        <input
                          type="datetime-local"
                          value={paymentDate}
                          onChange={(e) => setPaymentDate(e.target.value)}
                          className="w-full h-10 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#0F172A] mb-1">Người xác nhận</label>
                      <input
                        type="text"
                        readOnly
                        value={formatAdminLabel(currentUser)}
                        className="w-full h-9 px-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] text-[#64748B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#0F172A] mb-1">Ghi chú</label>
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Thu phí tại quầy lễ tân hoặc xác nhận sao kê..."
                        className="w-full h-10 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full h-10 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium rounded-[8px] flex items-center justify-center gap-2 transition disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{submitting ? 'Đang xử lý...' : 'Xác nhận thanh toán & Xuất biên lai'}</span>
                    </button>
                  </form>
                )}
              </>
            ) : (
              <div className="py-10 text-center text-sm text-[#64748B]">Chọn một khoản phí để ghi nhận thanh toán.</div>
            )}
          </div>
        </div>
      </StateContainer>

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}
