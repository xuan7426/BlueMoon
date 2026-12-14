import React, { useCallback, useEffect, useState } from 'react';
import { CalendarPlus, Check, Eye, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { feeService, isParkingVehicleFee } from '../../services/feeService';
import { CALCULATION_METHOD_LABELS, formatDate, formatVND } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import StateContainer from '../../components/common/StateContainer';
import Modal from '../../components/common/Modal';

export default function FeePeriodBillingPage() {
  const { showToast } = useApp();

  const [periods, setPeriods] = useState([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState('');
  const [availableFees, setAvailableFees] = useState([]);
  const [selectedFeeIds, setSelectedFeeIds] = useState([]);

  const [mode, setMode] = useState('official'); // 'official' | 'preview'
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({
    totalApartments: 0,
    totalAmountDue: 0,
    unpaidCount: 0,
    paidCount: 0,
    partiallyPaidCount: 0,
    duplicateCount: 0,
  });

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);

  // Create period modal
  const [periodModalOpen, setPeriodModalOpen] = useState(false);
  const [newPeriod, setNewPeriod] = useState({
    name: '',
    month: '',
    startDate: '',
    endDate: '',
    dueDate: '',
  });

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [perList, feeRes] = await Promise.all([
        feeService.listFeePeriods(),
        feeService.listFees({ status: 'ACTIVE', size: 50 }),
      ]);
      setPeriods(perList || []);
      const activeFees = (feeRes.content || []).filter((f) => f.status === 'ACTIVE' && f.mandatory !== false);
      setAvailableFees(activeFees);
      setSelectedFeeIds(activeFees.slice(0, 2).map((f) => f.id));

      const defaultPeriodId = perList?.[0]?.id || '';
      setSelectedPeriodId(defaultPeriodId);
      if (defaultPeriodId) {
        const official = await feeService.getPeriodApartmentFees(defaultPeriodId);
        setRows(official.content || []);
        setSummary(official.summary || {});
      }
    } catch (err) {
      setError(err.message || 'Không thể tải dữ liệu kỳ thu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    const refreshFees = async () => {
      try {
        const feeRes = await feeService.listFees({ status: 'ACTIVE', size: 50 });
        setAvailableFees((feeRes.content || []).filter((f) => f.status === 'ACTIVE' && f.mandatory !== false));
      } catch {
        // ignore
      }
    };
    window.addEventListener('bluemoon:parking-rates-changed', refreshFees);
    return () => window.removeEventListener('bluemoon:parking-rates-changed', refreshFees);
  }, []);

  const loadOfficialForPeriod = async (periodId) => {
    if (!periodId) return;
    setLoading(true);
    setError(null);
    setMode('official');
    try {
      const res = await feeService.getPeriodApartmentFees(periodId);
      setRows(res.content || []);
      setSummary(res.summary || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFee = (feeId) => {
    setSelectedFeeIds((prev) =>
      prev.includes(feeId) ? prev.filter((id) => id !== feeId) : [...prev, feeId]
    );
  };

  const handlePreview = async () => {
    if (!selectedPeriodId) return showToast('Vui lòng chọn kỳ thu.', 'error');
    if (!selectedFeeIds.length) return showToast('Vui lòng chọn ít nhất 1 khoản thu.', 'error');

    setProcessing(true);
    setError(null);
    try {
      const res = await feeService.previewApartmentFees(selectedPeriodId, selectedFeeIds);
      setMode('preview');
      setRows(res.items || []);
      setSummary(res.summary || {});
      showToast('Đã tính thử danh sách phí phải đóng từ Backend (chưa ghi chính thức).', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedPeriodId) return showToast('Vui lòng chọn kỳ thu.', 'error');
    if (!selectedFeeIds.length) return showToast('Vui lòng chọn ít nhất 1 khoản thu.', 'error');

    setProcessing(true);
    try {
      const res = await feeService.generateApartmentFees(selectedPeriodId, selectedFeeIds);
      if (res.createdCount > 0) {
        showToast(`Đã lập chính thức ${res.createdCount} khoản phí căn hộ!`);
      } else {
        showToast('Các khoản phải thu đã được lập trước đó; không tạo trùng dữ liệu.', 'info');
      }
      await loadOfficialForPeriod(selectedPeriodId);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleCreatePeriod = async (e) => {
    e.preventDefault();
    try {
      const created = await feeService.createFeePeriod(newPeriod);
      const refreshedList = await feeService.listFeePeriods();
      const seen = new Set();
      const uniquePeriods = [];
      (refreshedList || []).forEach((item) => {
        if (item && !seen.has(item.id)) {
          seen.add(item.id);
          uniquePeriods.push(item);
        }
      });
      setPeriods(uniquePeriods);
      setSelectedPeriodId(created.id);
      setPeriodModalOpen(false);
      showToast(`Đã tạo kỳ thu ${created.name} thành công!`);
      loadOfficialForPeriod(created.id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const activePeriod = periods.find((p) => p.id === selectedPeriodId);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Lập danh sách phí phải đóng</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Chọn kỳ thu, khoản thu để tính thử (Preview) và xác nhận lập công nợ chính thức cho các căn hộ
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setNewPeriod({
              name: 'Kỳ thu tháng 02/2027',
              month: '02/2027',
              startDate: '2027-02-01',
              endDate: '2027-02-28',
              dueDate: '2027-02-20',
            });
            setPeriodModalOpen(true);
          }}
          className="h-10 px-4 bg-white border border-[#E2E8F0] hover:bg-slate-50 text-[#0F172A] text-sm font-medium rounded-[8px] flex items-center gap-2 transition self-start"
        >
          <CalendarPlus className="w-4 h-4 text-[#0D9488]" />
          <span>Tạo kỳ thu mới</span>
        </button>
      </div>

      {/* Step 1: Configuration Card */}
      <div className="bg-white border border-[#CCFBF1] rounded-[12px] p-6 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Period Selection */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0D9488]">
              <span className="w-6 h-6 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] flex items-center justify-center text-xs">
                1
              </span>
              <span>Khu vực lựa chọn kỳ thu</span>
            </div>

            <select
              value={selectedPeriodId}
              onChange={(e) => {
                setSelectedPeriodId(e.target.value);
                loadOfficialForPeriod(e.target.value);
              }}
              className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
            >
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.status})
                </option>
              ))}
            </select>

            {activePeriod && (
              <div className="p-3.5 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Thời gian kỳ thu:</span>
                  <span className="font-medium tabular-nums">
                    {formatDate(activePeriod.startDate)} – {formatDate(activePeriod.endDate)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Hạn thanh toán:</span>
                  <span className="font-semibold text-[#DC2626] tabular-nums">{formatDate(activePeriod.dueDate)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#64748B]">Trạng thái kỳ thu:</span>
                  <StatusBadge status={activePeriod.status} />
                </div>
              </div>
            )}
          </div>

          {/* Fee Selection */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0D9488]">
              <span className="w-6 h-6 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] flex items-center justify-center text-xs">
                2
              </span>
              <span>Khu vực lựa chọn khoản thu áp dụng</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-44 overflow-y-auto pr-1">
              {availableFees.map((fee) => {
                const checked = selectedFeeIds.includes(fee.id);
                return (
                  <label
                    key={fee.id}
                    className={`p-3 rounded-[8px] border cursor-pointer transition flex items-start gap-2.5 ${
                      checked
                        ? 'border-[#0D9488] bg-[#F0FDFA]/70'
                        : 'border-[#E2E8F0] bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleFee(fee.id)}
                      className="mt-0.5 accent-[#0D9488]"
                    />
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="font-semibold text-[#0F172A] truncate">{fee.name}</div>
                      <div className="text-[#64748B] mt-0.5 flex items-center justify-between gap-2">
                        <span>{CALCULATION_METHOD_LABELS[fee.calculationMethod] || fee.calculationMethod}</span>
                        <span className="font-semibold text-[#0D9488] tabular-nums">
                          {isParkingVehicleFee(fee) ? 'Theo phí gửi xe tháng' : formatVND(fee.unitPrice)}
                        </span>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#64748B]">
            Backend chịu trách nhiệm tính tiền & kiểm tra trùng theo tổ hợp <code>căn hộ – khoản thu – kỳ thu</code>.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => loadOfficialForPeriod(selectedPeriodId)}
              className="h-9 px-3.5 bg-white border border-[#E2E8F0] hover:bg-slate-50 text-xs font-medium text-[#475569] rounded-[8px] flex items-center gap-1.5 transition"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Xem danh sách đã lập</span>
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={handlePreview}
              className="h-9 px-4 bg-[#F0FDFA] border border-[#CCFBF1] hover:bg-teal-100 text-[#0D9488] text-xs font-semibold rounded-[8px] flex items-center gap-1.5 transition disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Tính thử danh sách (Preview)</span>
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={handleGenerate}
              className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium rounded-[8px] flex items-center gap-1.5 transition disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Xác nhận lập danh sách chính thức</span>
            </button>
          </div>
        </div>
      </div>

      {/* Summary KPI Cards (Mục 4.4 C) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4">
          <span className="text-xs text-[#64748B]">Số căn hộ lập phí</span>
          <div className="text-xl font-bold text-[#0F172A] tabular-nums mt-1">{summary.totalApartments || 0}</div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4">
          <span className="text-xs text-[#64748B]">Tổng tiền phải thu</span>
          <div className="text-xl font-bold text-[#0D9488] tabular-nums mt-1">
            {formatVND(summary.totalAmountDue || 0)}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4">
          <span className="text-xs text-[#64748B]">Khoản chưa thanh toán</span>
          <div className="text-xl font-bold text-[#DC2626] tabular-nums mt-1">{summary.unpaidCount || 0}</div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4">
          <span className="text-xs text-[#64748B]">Thanh toán một phần</span>
          <div className="text-xl font-bold text-[#D97706] tabular-nums mt-1">{summary.partiallyPaidCount || 0}</div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4">
          <span className="text-xs text-[#64748B]">Khoản đã thanh toán</span>
          <div className="text-xl font-bold text-[#059669] tabular-nums mt-1">{summary.paidCount || 0}</div>
        </div>
      </div>

      {/* Result Table */}
      <StateContainer
        loading={loading || processing}
        error={error}
        isEmpty={rows.length === 0}
        emptyTitle="Chưa có dữ liệu phí phải đóng trong kỳ này"
        emptyDescription="Hãy chọn các khoản thu ở trên và nhấn 'Tính thử danh sách' hoặc 'Xác nhận lập danh sách'."
        onRetry={() => loadOfficialForPeriod(selectedPeriodId)}
      >
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[#0F172A]">
                {mode === 'preview'
                  ? `Kết quả tính thử (Preview) — ${activePeriod?.name || ''}`
                  : `Danh sách phí đã lập chính thức — ${activePeriod?.name || ''}`}
              </span>
              {mode === 'preview' && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FFFBEB] text-[#D97706]">
                  Chưa ghi chính thức
                </span>
              )}
            </div>
            {mode === 'preview' && summary.duplicateCount > 0 && (
              <span className="text-xs text-[#D97706]">
                Có {summary.duplicateCount} bản ghi đã tồn tại trong kỳ (sẽ được bỏ qua khi lưu).
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3 px-5">Mã căn hộ</th>
                  <th className="py-3 px-4">Tên căn hộ</th>
                  <th className="py-3 px-4">Khoản thu</th>
                  <th className="py-3 px-4">Căn cứ tính</th>
                  <th className="py-3 px-4 text-right">Đơn giá</th>
                  <th className="py-3 px-4 text-right">Phải đóng</th>
                  <th className="py-3 px-4 text-right">Đã đóng</th>
                  <th className="py-3 px-4 text-right">Còn phải đóng</th>
                  <th className="py-3 px-5 text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {rows.map((row) => (
                  <tr
                    key={row.id || row.tempKey}
                    className={`hover:bg-[#F0FDFA]/50 transition ${row.isDuplicate ? 'opacity-55 bg-slate-50' : ''}`}
                  >
                    <td className="py-3.5 px-5 font-semibold text-[#0D9488]">{row.apartmentCode}</td>
                    <td className="py-3.5 px-4 text-[#0F172A]">{row.apartmentName}</td>
                    <td className="py-3.5 px-4 font-medium text-[#0F172A]">{row.feeName}</td>
                    <td className="py-3.5 px-4 tabular-nums text-[#475569]">{row.basisLabel}</td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-[#64748B]">
                      {row.unitPriceLabel || (row.unitPrice !== null && row.unitPrice !== undefined ? formatVND(row.unitPrice) : 'Theo phí gửi xe tháng')}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-[#0F172A]">
                      {formatVND(row.amountDue)}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-[#059669]">
                      {formatVND(row.amountPaid)}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-[#DC2626]">
                      {formatVND(row.remainingAmount)}
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      {row.isDuplicate ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-200 text-[#475569]">
                          Đã lập trước đó
                        </span>
                      ) : (
                        <StatusBadge status={row.status} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </StateContainer>

      {/* Modal Create Period */}
      <Modal open={periodModalOpen} title="Tạo kỳ thu mới" onClose={() => setPeriodModalOpen(false)}>
        <form onSubmit={handleCreatePeriod} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#0F172A] mb-1">Tên kỳ thu *</label>
            <input
              type="text"
              required
              value={newPeriod.name}
              onChange={(e) => setNewPeriod((p) => ({ ...p, name: e.target.value }))}
              className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Kỳ (MM/YYYY) *</label>
              <input
                type="text"
                required
                value={newPeriod.month}
                onChange={(e) => setNewPeriod((p) => ({ ...p, month: e.target.value }))}
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Hạn thanh toán *</label>
              <input
                type="date"
                required
                value={newPeriod.dueDate}
                onChange={(e) => setNewPeriod((p) => ({ ...p, dueDate: e.target.value }))}
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Ngày bắt đầu *</label>
              <input
                type="date"
                required
                value={newPeriod.startDate}
                onChange={(e) => setNewPeriod((p) => ({ ...p, startDate: e.target.value }))}
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Ngày kết thúc *</label>
              <input
                type="date"
                required
                value={newPeriod.endDate}
                onChange={(e) => setNewPeriod((p) => ({ ...p, endDate: e.target.value }))}
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setPeriodModalOpen(false)}
              className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
            >
              Hủy
            </button>
            <button type="submit" className="h-9 px-4 bg-[#0D9488] text-white text-xs font-medium rounded-[8px]">
              Lưu kỳ thu
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
