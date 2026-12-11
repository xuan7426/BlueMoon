import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Receipt, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { paymentService } from '../../services/paymentService';
import { useFeePeriods } from '../../hooks/useFeePeriods';
import { formatDateTime, formatVND, PAYMENT_METHOD_LABELS } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import StateContainer from '../../components/common/StateContainer';
import Modal from '../../components/common/Modal';
import ReceiptModal from '../../components/common/ReceiptModal';
import ResetFilterButton from '../../components/common/ResetFilterButton';

const PAGE_SIZE = 10;

export default function PaymentHistoryPage() {
  const { showToast } = useApp();
  const [searchParams] = useSearchParams();
  const { periodOptions } = useFeePeriods();

  const [filters, setFilters] = useState({
    apartmentCode: '',
    residentName: searchParams.get('q') || '',
    feeName: '',
    periodName: '',
    paymentMethod: '',
    paymentDate: '',
    status: '',
    page: 0,
  });

  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState({ page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [detailPayment, setDetailPayment] = useState(null);
  const [receipt, setReceipt] = useState(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await paymentService.listPayments({ ...filters, size: PAGE_SIZE });
      setPayments(res.content || []);
      setPagination({
        page: res.page || 0,
        size: res.size || PAGE_SIZE,
        totalElements: res.totalElements || 0,
        totalPages: res.totalPages || 1,
      });
    } catch (err) {
      setError(err.message || 'Không thể tải lịch sử giao dịch thanh toán.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleOpenDetail = async (paymentId) => {
    try {
      const detail = await paymentService.getPaymentDetail(paymentId);
      setDetailPayment(detail);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleOpenReceipt = async (paymentId) => {
    try {
      const rcpt = await paymentService.getReceipt(paymentId);
      setReceipt(rcpt);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const resetFilters = () =>
    setFilters({
      apartmentCode: '',
      residentName: '',
      feeName: '',
      periodName: '',
      paymentMethod: '',
      paymentDate: '',
      status: '',
      page: 0,
    });

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Tra cứu lịch sử thu phí</h1>
        <p className="text-sm text-[#64748B] mt-0.5">
          Tra cứu giao dịch thanh toán, đối chiếu mã giao dịch ngân hàng và xem lại biên lai điện tử
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.residentName}
            onChange={(e) => setFilters((f) => ({ ...f, residentName: e.target.value, page: 0 }))}
            placeholder="Tên cư dân, người nộp, mã GD..."
            className="w-full h-9 pl-9 pr-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
          />
        </div>
        <input
          type="text"
          value={filters.apartmentCode}
          onChange={(e) => setFilters((f) => ({ ...f, apartmentCode: e.target.value, page: 0 }))}
          placeholder="Mã căn hộ (A101...)"
          className="h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
        />
        <input
          type="text"
          value={filters.feeName}
          onChange={(e) => setFilters((f) => ({ ...f, feeName: e.target.value, page: 0 }))}
          placeholder="Tên khoản thu..."
          className="h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
        />
        <select
          value={filters.paymentMethod}
          onChange={(e) => setFilters((f) => ({ ...f, paymentMethod: e.target.value, page: 0 }))}
          className="h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] bg-white focus:outline-none focus:border-[#0D9488]"
        >
          <option value="">Tất cả phương thức</option>
          <option value="CASH">Tiền mặt (CASH)</option>
          <option value="BANK_TRANSFER">Chuyển khoản (BANK_TRANSFER)</option>
        </select>
        <select
          value={filters.periodName}
          onChange={(e) => setFilters((f) => ({ ...f, periodName: e.target.value, page: 0 }))}
          className="h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] bg-white focus:outline-none focus:border-[#0D9488]"
        >
          <option value="">Tất cả kỳ thu</option>
          {periodOptions.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={filters.paymentDate}
          onChange={(e) => setFilters((f) => ({ ...f, paymentDate: e.target.value, page: 0 }))}
          title="Ngày thanh toán"
          className="h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
        />
        <ResetFilterButton
          onClick={resetFilters}
          disabled={
            !Boolean(
              filters.apartmentCode ||
                filters.residentName ||
                filters.feeName ||
                filters.periodName ||
                filters.paymentMethod ||
                filters.paymentDate ||
                filters.status
            )
          }
          className="w-full"
        />
      </div>

      {/* History Table */}
      <StateContainer
        loading={loading}
        error={error}
        isEmpty={payments.length === 0}
        emptyTitle="Chưa có giao dịch thanh toán"
        emptyDescription="Không tìm thấy giao dịch nào khớp với điều kiện tìm kiếm."
        onRetry={loadPayments}
        onResetEmpty={resetFilters}
      >
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3.5 px-5">Mã giao dịch</th>
                  <th className="py-3.5 px-4">Căn hộ</th>
                  <th className="py-3.5 px-4">Người nộp</th>
                  <th className="py-3.5 px-4">Khoản thu</th>
                  <th className="py-3.5 px-4">Kỳ</th>
                  <th className="py-3.5 px-4 text-right">Số tiền</th>
                  <th className="py-3.5 px-4">Phương thức</th>
                  <th className="py-3.5 px-4">Mã GD NH</th>
                  <th className="py-3.5 px-4">Ngày thanh toán</th>
                  <th className="py-3.5 px-4 text-center">Trạng thái</th>
                  <th className="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F0FDFA]/50 transition">
                    <td className="py-3.5 px-5 font-semibold text-[#0F172A] tabular-nums">{p.paymentCode}</td>
                    <td className="py-3.5 px-4 font-semibold text-[#0D9488]">{p.apartmentCode}</td>
                    <td className="py-3.5 px-4 font-medium text-[#0F172A]">{p.payerName}</td>
                    <td className="py-3.5 px-4 text-[#475569] max-w-[190px] truncate" title={p.feeName}>
                      {p.feeName}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-[#475569]">{p.periodName}</td>
                    <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-[#059669]">
                      {formatVND(p.amountReceived)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={p.paymentMethod} />
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-xs text-[#64748B]">
                      {p.bankTransactionRef || '—'}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-xs text-[#475569]">
                      {formatDateTime(p.paymentDate)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(p.id)}
                          title="Xem chi tiết giao dịch"
                          className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenReceipt(p.id)}
                          title="Xem biên lai"
                          className="px-2.5 py-1 rounded-[6px] bg-[#F0FDFA] hover:bg-teal-100 text-[#0D9488] text-xs font-medium inline-flex items-center gap-1 transition"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>Biên lai</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={pagination.page}
            size={pagination.size}
            totalElements={pagination.totalElements}
            totalPages={pagination.totalPages}
            onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
          />
        </div>
      </StateContainer>

      {/* Transaction Detail Modal */}
      <Modal
        open={Boolean(detailPayment)}
        title={`Chi tiết giao dịch ${detailPayment?.paymentCode || ''}`}
        onClose={() => setDetailPayment(null)}
      >
        {detailPayment && (
          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Mã giao dịch / Mã biên lai:</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {detailPayment.paymentCode} / {detailPayment.receiptCode}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Căn hộ / Người nộp:</span>
                <span className="font-medium text-[#0F172A]">
                  {detailPayment.apartmentCode} — {detailPayment.payerName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Khoản thu / Kỳ:</span>
                <span className="font-medium text-[#0F172A]">
                  {detailPayment.feeName} ({detailPayment.periodName})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Số tiền đã nhận:</span>
                <span className="font-bold text-[#0D9488] tabular-nums">
                  {formatVND(detailPayment.amountReceived)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Phương thức:</span>
                <span className="text-[#0F172A]">
                  {PAYMENT_METHOD_LABELS[detailPayment.paymentMethod] || detailPayment.paymentMethod}
                </span>
              </div>
              {detailPayment.bankTransactionRef && (
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Mã giao dịch ngân hàng:</span>
                  <span className="font-medium tabular-nums">{detailPayment.bankTransactionRef}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#64748B]">Người xác nhận:</span>
                <span>{detailPayment.confirmedBy}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Thời gian:</span>
                <span className="tabular-nums">{formatDateTime(detailPayment.paymentDate)}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDetailPayment(null)}
                className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = detailPayment.id;
                  setDetailPayment(null);
                  handleOpenReceipt(id);
                }}
                className="h-9 px-4 bg-[#0D9488] text-white text-xs font-medium rounded-[8px]"
              >
                Mở biên lai
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}
