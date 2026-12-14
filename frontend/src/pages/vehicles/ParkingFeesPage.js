import React, { useCallback, useEffect, useState } from 'react';
import { Check, Search, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { vehicleParkingService } from '../../services/vehicleParkingService';
import { useFeePeriods } from '../../hooks/useFeePeriods';
import { formatDate, formatVND, VEHICLE_DEFAULT_RATES, VEHICLE_TYPE_LABELS } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import StateContainer from '../../components/common/StateContainer';
import ResetFilterButton from '../../components/common/ResetFilterButton';

const PAGE_SIZE = 10;

export default function ParkingFeesPage() {
  const { showToast } = useApp();
  const { periodOptions, periods } = useFeePeriods();
  const [activeTab, setActiveTab] = useState('tracking'); // 'tracking' (UC29) | 'generate' (UC28)

  // UC29 Tracking state
  const [trackFilters, setTrackFilters] = useState({
    period: '',
    vehicleType: '',
    status: '',
    keyword: '',
    page: 0,
  });
  const [summary, setSummary] = useState({
    totalRegisteredVehicles: 0,
    totalAmountDue: 0,
    totalAmountPaid: 0,
    totalRemainingAmount: 0,
  });
  const [detailRows, setDetailRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 1 });
  const [loadingTrack, setLoadingTrack] = useState(true);
  const [errorTrack, setErrorTrack] = useState(null);
  const [payingRow, setPayingRow] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [savingPayment, setSavingPayment] = useState(false);

  // UC28 Generate state
  const [apartments, setApartments] = useState([]);
  const [genForm, setGenForm] = useState({
    period: '01/2027',
    apartmentCode: '',
    vehicleType: '',
    rates: { ...VEHICLE_DEFAULT_RATES },
  });
  const [previewData, setPreviewData] = useState(null);
  const [generatedList, setGeneratedList] = useState([]);
  const [genPagination, setGenPagination] = useState({ page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 1 });
  const [genPage, setGenPage] = useState(0);
  const [loadingGen, setLoadingGen] = useState(false);

  const loadTracking = useCallback(async () => {
    setLoadingTrack(true);
    setErrorTrack(null);
    try {
      const [sumRes, detRes] = await Promise.all([
        vehicleParkingService.getParkingSummary({
          period: trackFilters.period,
          vehicleType: trackFilters.vehicleType,
        }),
        vehicleParkingService.getParkingDetails({
          ...trackFilters,
          size: PAGE_SIZE,
        }),
      ]);
      const summaryData = sumRes?.data ?? sumRes ?? {};
      const detailData = detRes?.data ?? detRes ?? {};
      setSummary({
        totalRegisteredVehicles: Number(summaryData.totalRegisteredVehicles ?? summaryData.totalVehicles ?? 0),
        totalAmountDue: Number(summaryData.totalAmountDue ?? summaryData.totalDue ?? 0),
        totalAmountPaid: Number(summaryData.totalAmountPaid ?? summaryData.totalPaid ?? 0),
        totalRemainingAmount: Number(summaryData.totalRemainingAmount ?? summaryData.totalOutstanding ?? 0),
      });
      setDetailRows(Array.isArray(detailData) ? detailData : (detailData.content || detailData.items || []));
      setPagination({
        page: detailData.page || 0,
        size: detailData.size || PAGE_SIZE,
        totalElements: detailData.totalElements || (Array.isArray(detailData) ? detailData.length : 0),
        totalPages: detailData.totalPages || 1,
      });
      // Danh sách theo dõi không phụ thuộc API tra cứu căn hộ/cư dân.
    } catch (err) {
      setErrorTrack(err.message || 'Không thể tải dữ liệu theo dõi phí gửi xe.');
    } finally {
      setLoadingTrack(false);
    }
  }, [trackFilters]);

  useEffect(() => {
    loadTracking();
  }, [loadTracking]);

  const openPaymentDialog = (row) => {
    const remaining = Number(row.remainingAmount ?? row.outstanding ?? 0);
    setPayingRow(row);
    setPaymentAmount(String(remaining));
  };

  const handleCollectPayment = async (event) => {
    event.preventDefault();
    if (!payingRow) return;
    const amount = Number(paymentAmount);
    const remaining = Number(payingRow.remainingAmount ?? payingRow.outstanding ?? 0);
    if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) {
      showToast('Số tiền thu phải lớn hơn 0 và không vượt quá số còn thiếu.', 'error');
      return;
    }
    setSavingPayment(true);
    try {
      await vehicleParkingService.payParkingFee(payingRow.id, {
        amount,
        paymentDate,
        method: paymentMethod,
      });
      showToast('Đã ghi nhận thu phí gửi xe.');
      setPayingRow(null);
      await loadTracking();
    } catch (err) {
      showToast(err.message || 'Không thể ghi nhận thu phí.', 'error');
    } finally {
      setSavingPayment(false);
    }
  };

  const loadGeneratedList = useCallback(async () => {
    try {
      const res = await vehicleParkingService.listParkingFees({
        period: genForm.period,
        page: genPage,
        size: PAGE_SIZE,
      });
      setGeneratedList(res.content || []);
      setGenPagination({
        page: res.page || 0,
        size: res.size || PAGE_SIZE,
        totalElements: res.totalElements || 0,
        totalPages: res.totalPages || 1,
      });
    } catch {
      // ignore
    }
  }, [genForm.period, genPage]);

  useEffect(() => {
    if (activeTab === 'generate') {
      loadGeneratedList();
    }
  }, [activeTab, loadGeneratedList]);

  useEffect(() => {
    vehicleParkingService.getParkingRates().then((rates) => {
      if (rates) {
        setGenForm((g) => ({ ...g, rates: { ...rates } }));
      }
    });
  }, []);

  const handleRateChange = (typeKey, value) => {
    const numeric = Math.max(0, Number(value || 0));
    setGenForm((g) => {
      const nextRates = { ...g.rates, [typeKey]: numeric };
      vehicleParkingService.saveParkingRates(nextRates);
      return { ...g, rates: nextRates };
    });
    setPreviewData(null);
  };

  const handlePreviewParking = async () => {
    setLoadingGen(true);
    try {
      const res = await vehicleParkingService.previewParkingFees({
        period: genForm.period,
        apartmentCode: genForm.apartmentCode,
        vehicleType: genForm.vehicleType,
        customRates: genForm.rates,
      });
      setPreviewData(res);
      setGenPage(0);
      showToast('Đã tính thử phí gửi xe cho các phương tiện đang ACTIVE.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingGen(false);
    }
  };

  const handleGenerateParking = async () => {
    setLoadingGen(true);
    try {
      const res = await vehicleParkingService.generateParkingFees({
        period: genForm.period,
        apartmentCode: genForm.apartmentCode,
        vehicleType: genForm.vehicleType,
        customRates: genForm.rates,
      });
      const parts = [];
      if (res.createdCount > 0) parts.push(`lập mới ${res.createdCount} bản ghi`);
      if (res.updatedCount > 0) parts.push(`cập nhật ${res.updatedCount} bản ghi`);
      showToast(`Đã ${parts.join(' và ') || 'lập'} phí gửi xe kỳ ${genForm.period}!`);
      setPreviewData(null);
      setGenPage(0);
      await Promise.all([loadGeneratedList(), loadTracking()]);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingGen(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Phí gửi xe hàng tháng</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Theo dõi tình hình thu phí gửi xe và lập bảng phí hàng tháng theo phương tiện đang hoạt động
          </p>
        </div>

        {/* Sub-tab Switcher */}
        <div className="inline-flex p-1 bg-white border border-[#E2E8F0] rounded-[10px] self-start">
          <button
            type="button"
            onClick={() => setActiveTab('tracking')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-[7px] transition ${activeTab === 'tracking' ? 'bg-[#0D9488] text-white' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
          >
            Theo dõi thu phí
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('generate')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-[7px] transition ${activeTab === 'generate' ? 'bg-[#0D9488] text-white' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
          >
            Lập phí gửi xe tháng
          </button>
        </div>
      </div>

      {/* TAB 1: UC29 TRACKING */}
      {activeTab === 'tracking' && (
        <div className="space-y-6">
          {/* 4 Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
              <span className="text-xs font-medium text-[#64748B]">Tổng phương tiện đăng ký</span>
              <div className="text-2xl font-bold text-[#0F172A] tabular-nums mt-2">
                {summary.totalRegisteredVehicles} xe
              </div>
              <div className="text-xs text-[#64748B] mt-1">Đang ở trạng thái ACTIVE</div>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
              <span className="text-xs font-medium text-[#64748B]">Tổng phí gửi xe phải thu</span>
              <div className="text-2xl font-bold text-[#0D9488] tabular-nums mt-2">
                {formatVND(summary.totalAmountDue)}
              </div>
              <div className="text-xs text-[#64748B] mt-1">Kỳ thu {trackFilters.period || 'Tất cả'}</div>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
              <span className="text-xs font-medium text-[#64748B]">Tổng tiền đã thu</span>
              <div className="text-2xl font-bold text-[#059669] tabular-nums mt-2">
                {formatVND(summary.totalAmountPaid)}
              </div>
              <div className="text-xs text-[#059669] mt-1">Đã ghi nhận vào hệ thống</div>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
              <span className="text-xs font-medium text-[#64748B]">Tổng tiền chưa thu</span>
              <div className="text-2xl font-bold text-[#DC2626] tabular-nums mt-2">
                {formatVND(summary.totalRemainingAmount)}
              </div>
              <div className="text-xs text-[#64748B] mt-1">Công nợ gửi xe còn lại</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={trackFilters.keyword}
                onChange={(e) => setTrackFilters((f) => ({ ...f, keyword: e.target.value, page: 0 }))}
                placeholder="Tìm mã căn hộ, biển số xe..."
                className="w-full h-9 pl-9 pr-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>
            <select
              value={trackFilters.period}
              onChange={(e) => setTrackFilters((f) => ({ ...f, period: e.target.value, page: 0 }))}
              className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
            >
              <option value="">Tất cả kỳ thu</option>
              {periodOptions.map((m) => (
                <option key={m} value={m}>
                  Tháng {m}
                </option>
              ))}
            </select>
            <select
              value={trackFilters.vehicleType}
              onChange={(e) => setTrackFilters((f) => ({ ...f, vehicleType: e.target.value, page: 0 }))}
              className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
            >
              <option value="">Tất cả loại xe</option>
              <option value="CAR">Ô tô (CAR)</option>
              <option value="MOTORBIKE">Xe máy (MOTORBIKE)</option>
              <option value="BIKE">Xe đạp (BIKE)</option>
            </select>
            <select
              value={trackFilters.status}
              onChange={(e) => setTrackFilters((f) => ({ ...f, status: e.target.value, page: 0 }))}
              className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="PAID">PAID</option>
              <option value="PARTIALLY_PAID">PARTIALLY_PAID</option>
              <option value="UNPAID">UNPAID</option>
            </select>
            <ResetFilterButton
              onClick={() =>
                setTrackFilters({ period: '', vehicleType: '', status: '', keyword: '', page: 0 })
              }
              disabled={
                !Boolean(
                  trackFilters.period !== '12/2026' ||
                    trackFilters.vehicleType ||
                    trackFilters.status ||
                    trackFilters.keyword
                )
              }
            />
          </div>

          {/* Table */}
          <StateContainer
            loading={loadingTrack}
            error={errorTrack}
            isEmpty={detailRows.length === 0}
            emptyTitle="Chưa có dữ liệu phí gửi xe"
            emptyDescription="Không có bản ghi phí gửi xe cho kỳ thu hoặc điều kiện lọc này."
            onRetry={loadTracking}
          >
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      <th className="py-3.5 px-5">Căn hộ</th>
                      <th className="py-3.5 px-4">Biển số</th>
                      <th className="py-3.5 px-4">Loại xe</th>
                      <th className="py-3.5 px-4 text-center">Kỳ thu</th>
                      <th className="py-3.5 px-4 text-right">Số tiền phải thu</th>
                      <th className="py-3.5 px-4 text-right">Đã thanh toán</th>
                      <th className="py-3.5 px-4 text-right">Còn thiếu</th>
                      <th className="py-3.5 px-5 text-center">Trạng thái</th>
                      <th className="py-3.5 px-5 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] text-sm">
                    {detailRows.map((r) => (
                      <tr key={r.id} className="hover:bg-[#F0FDFA]/50 transition">
                        <td className="py-3.5 px-5 font-semibold text-[#0D9488]">{r.apartmentCode}</td>
                        <td className="py-3.5 px-4 font-semibold tabular-nums text-[#0F172A]">{r.licensePlate}</td>
                        <td className="py-3.5 px-4 text-[#475569]">
                          {VEHICLE_TYPE_LABELS[r.vehicleType] || r.vehicleType}
                        </td>
                        <td className="py-3.5 px-4 text-center tabular-nums text-[#475569]">{r.period}</td>
                        <td className="py-3.5 px-4 text-right tabular-nums font-medium">{formatVND(r.amountDue)}</td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-[#059669]">
                          {formatVND(r.amountPaid)}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-[#DC2626]">
                          {formatVND(r.remainingAmount)}
                        </td>
                        <td className="py-3.5 px-5 text-center">
                          <StatusBadge status={r.status} />
                        </td>
                        <td className="py-3.5 px-5 text-center">
                          {Number(r.remainingAmount ?? r.outstanding ?? 0) > 0 ? (
                            <button
                              type="button"
                              onClick={() => openPaymentDialog(r)}
                              className="px-3 py-1.5 rounded-md bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
                            >
                              Thu phí
                            </button>
                          ) : (
                            <span className="text-xs text-[#059669] font-medium">Đã thu đủ</span>
                          )}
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
                onPageChange={(p) => setTrackFilters((f) => ({ ...f, page: p }))}
              />
            </div>
          </StateContainer>
        </div>
      )}

      {payingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={handleCollectPayment} className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-[#0F172A]">Xác nhận thu phí gửi xe</h2>
              <p className="mt-1 text-sm text-[#64748B]">Căn hộ {payingRow.apartmentCode} · {payingRow.licensePlate}</p>
            </div>
            <div className="rounded-lg bg-[#F8FAFC] p-3 text-sm space-y-1">
              <div className="flex justify-between"><span className="text-[#64748B]">Phải thu</span><strong>{formatVND(payingRow.amountDue)}</strong></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Đã thu</span><strong>{formatVND(payingRow.amountPaid)}</strong></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Còn thiếu</span><strong className="text-[#DC2626]">{formatVND(payingRow.remainingAmount ?? payingRow.outstanding)}</strong></div>
            </div>
            <label className="block text-sm font-medium text-[#334155]">Số tiền thực thu (VNĐ)
              <input
                type="number" min="1" step="1" max={Number(payingRow.remainingAmount ?? payingRow.outstanding)}
                value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} required
                className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] px-3 outline-none focus:border-[#0D9488]"
              />
            </label>
            <label className="block text-sm font-medium text-[#334155]">Ngày thu
              <input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} required className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] px-3" />
            </label>
            <label className="block text-sm font-medium text-[#334155]">Phương thức thanh toán
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] px-3">
                <option value="CASH">Tiền mặt</option>
                <option value="BANK_TRANSFER">Chuyển khoản</option>
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayingRow(null)} disabled={savingPayment} className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm">Hủy</button>
              <button type="submit" disabled={savingPayment} className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-sm font-semibold disabled:opacity-50">{savingPayment ? 'Đang ghi nhận...' : 'Xác nhận thu'}</button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: UC28 GENERATE MONTHLY PARKING FEES */}
      {activeTab === 'generate' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#CCFBF1] rounded-[12px] p-6 space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="text-sm font-semibold text-[#0D9488]">
                Cấu hình lập phí gửi xe hàng tháng
              </div>
              <div className="text-xs text-[#64748B]">
                Đơn giá mặc định: Xe đạp <strong>20.000đ</strong> • Xe máy <strong>70.000đ</strong> • Ô tô{' '}
                <strong>1.200.000đ</strong> / xe / tháng
              </div>
            </div>

            {(() => {
              const today = new Date().toISOString().slice(0, 10);
              const matchedPeriod = periods.find(
                (p) => p.month === genForm.period || p.name === genForm.period
              );
              const canReapply = Boolean(
                matchedPeriod && matchedPeriod.startDate && today < matchedPeriod.startDate
              );
              return canReapply ? (
                <div className="p-3 rounded-[8px] bg-[#F0FDFA] border border-[#CCFBF1] text-xs text-[#0F766E]">
                  Kỳ thu <strong>{genForm.period}</strong> chưa đến ngày mở đầu (
                  <span className="tabular-nums font-medium">{formatDate(matchedPeriod.startDate)}</span>) — bạn có
                  thể xác nhận lập và cập nhật lại bảng phí nhiều lần.
                </div>
              ) : null;
            })()}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">Tháng / năm thu phí</label>
                <select
                  value={genForm.period}
                  onChange={(e) => {
                    setGenForm((g) => ({ ...g, period: e.target.value }));
                    setPreviewData(null);
                    setGenPage(0);
                  }}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
                >
                  {periodOptions.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">Căn hộ áp dụng</label>
                <select
                  value={genForm.apartmentCode}
                  onChange={(e) => setGenForm((g) => ({ ...g, apartmentCode: e.target.value }))}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
                >
                  <option value="">Toàn bộ căn hộ</option>
                  {apartments.map((a) => (
                    <option key={a.code} value={a.code}>
                      Căn hộ {a.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">Loại phương tiện</label>
                <select
                  value={genForm.vehicleType}
                  onChange={(e) => setGenForm((g) => ({ ...g, vehicleType: e.target.value }))}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
                >
                  <option value="">Tất cả loại xe</option>
                  <option value="CAR">Ô tô (CAR)</option>
                  <option value="MOTORBIKE">Xe máy (MOTORBIKE)</option>
                  <option value="BIKE">Xe đạp (BIKE)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">Đơn giá Xe đạp (VNĐ)</label>
                <input
                  type="number"
                  min="0"
                  value={genForm.rates.BIKE}
                  onChange={(e) => handleRateChange('BIKE', e.target.value)}
                  className="w-full h-10 px-3 text-sm tabular-nums border border-[#E2E8F0] rounded-[8px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">Đơn giá Xe máy (VNĐ)</label>
                <input
                  type="number"
                  min="0"
                  value={genForm.rates.MOTORBIKE}
                  onChange={(e) => handleRateChange('MOTORBIKE', e.target.value)}
                  className="w-full h-10 px-3 text-sm tabular-nums border border-[#E2E8F0] rounded-[8px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">Đơn giá Ô tô (VNĐ)</label>
                <input
                  type="number"
                  min="0"
                  value={genForm.rates.CAR}
                  onChange={(e) => handleRateChange('CAR', e.target.value)}
                  className="w-full h-10 px-3 text-sm tabular-nums border border-[#E2E8F0] rounded-[8px]"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={loadingGen}
                onClick={handlePreviewParking}
                className="h-9 px-4 bg-[#F0FDFA] border border-[#CCFBF1] hover:bg-teal-100 text-[#0D9488] text-xs font-semibold rounded-[8px] flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Tính thử (Preview)</span>
              </button>
              <button
                type="button"
                disabled={loadingGen}
                onClick={handleGenerateParking}
                className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium rounded-[8px] flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Xác nhận lập phí gửi xe kỳ {genForm.period}</span>
              </button>
            </div>
          </div>

          {/* Preview Results or Existing Generated List */}
          <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <span className="text-sm font-semibold text-[#0F172A]">
                {previewData
                  ? `Kết quả tính thử phí gửi xe — Kỳ ${previewData.period} (${previewData.totalNew} xe mới • ${formatVND(previewData.totalAmount)})`
                  : `Danh sách phí gửi xe đã lập — Kỳ ${genForm.period}`}
              </span>
              {previewData && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FFFBEB] text-[#D97706]">
                  Chế độ xem trước
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    <th className="py-3 px-5">Căn hộ</th>
                    <th className="py-3 px-4">Biển số</th>
                    <th className="py-3 px-4">Loại xe</th>
                    <th className="py-3 px-4 text-right">Đơn giá</th>
                    <th className="py-3 px-4 text-center">Tháng thu</th>
                    <th className="py-3 px-4 text-right">Thành tiền</th>
                    <th className="py-3 px-5 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {(previewData
                    ? previewData.items.slice(genPage * PAGE_SIZE, (genPage + 1) * PAGE_SIZE)
                    : generatedList
                  ).map((item) => (
                    <tr
                      key={item.id || `${item.vehicleId}_${item.period}`}
                      className={`hover:bg-[#F0FDFA]/50 ${item.isDuplicate ? 'opacity-50 bg-slate-50' : ''}`}
                    >
                      <td className="py-3.5 px-5 font-semibold text-[#0D9488]">{item.apartmentCode}</td>
                      <td className="py-3.5 px-4 font-semibold tabular-nums">{item.licensePlate}</td>
                      <td className="py-3.5 px-4">{VEHICLE_TYPE_LABELS[item.vehicleType] || item.vehicleType}</td>
                      <td className="py-3.5 px-4 text-right tabular-nums">{formatVND(item.unitPrice)}</td>
                      <td className="py-3.5 px-4 text-center tabular-nums">{item.period}</td>
                      <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-[#0F172A]">
                        {formatVND(item.amountDue)}
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        {item.isDuplicate ? (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-200 text-[#475569]">
                            Đã lập trong kỳ
                          </span>
                        ) : item.willUpdate ? (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F0FDFA] text-[#0D9488]">
                            Sẽ cập nhật lại
                          </span>
                        ) : (
                          <StatusBadge status={item.status} />
                        )}
                      </td>
                    </tr>
                  ))}
                  {(previewData ? previewData.items : generatedList).length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-sm text-[#64748B]">
                        Chưa có bản ghi phí gửi xe nào cho kỳ {genForm.period}. Hãy nhấn "Tính thử (Preview)" để xem trước.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              page={genPage}
              size={PAGE_SIZE}
              totalElements={previewData ? previewData.items.length : genPagination.totalElements}
              totalPages={
                previewData
                  ? Math.max(1, Math.ceil(previewData.items.length / PAGE_SIZE))
                  : genPagination.totalPages
              }
              onPageChange={(p) => setGenPage(p)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
