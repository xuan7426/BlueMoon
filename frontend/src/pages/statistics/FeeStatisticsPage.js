import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, TrendingUp, Wallet } from 'lucide-react';
import { searchStatsService } from '../../services/searchStatsService';
import { useFeePeriods } from '../../hooks/useFeePeriods';
import { formatVND } from '../../utils/formatters';
import StateContainer from '../../components/common/StateContainer';
import ResetFilterButton from '../../components/common/ResetFilterButton';

export default function FeeStatisticsPage() {
  const { periodOptions } = useFeePeriods();
  const [filters, setFilters] = useState({
    period: '',
    categoryType: '',
    status: '',
    fromDate: '',
    toDate: '',
  });

  const [overview, setOverview] = useState(null);
  const [byPeriod, setByPeriod] = useState([]);
  const [byType, setByType] = useState([]);
  const [byStatus, setByStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, per, typ, st] = await Promise.all([
        searchStatsService.getFeeCollectionOverview(filters),
        searchStatsService.getFeeCollectionByPeriod(filters),
        searchStatsService.getFeeCollectionByType(filters),
        searchStatsService.getFeeCollectionByStatus(filters),
      ]);
      setOverview(ov);
      setByPeriod(per || []);
      setByType(typ || []);
      setByStatus(st);
    } catch (err) {
      setError(err.message || 'Không thể tải dữ liệu thống kê thu phí.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const maxPeriodValue = Math.max(1, ...byPeriod.map((p) => Math.max(p.amountDue, p.amountPaid)));

  // SVG Line chart points
  const linePoints = byPeriod
    .map((p, idx) => {
      const x = byPeriod.length > 1 ? 30 + (idx / (byPeriod.length - 1)) * 280 : 170;
      const rate = p.amountDue > 0 ? (p.amountPaid / p.amountDue) * 100 : 0;
      const y = 110 - (rate / 100) * 85;
      return { x, y, rate: rate.toFixed(1), period: p.period };
    });

  // Donut stroke-dasharray (circumference = 2 * pi * 14 ≈ 87.96)
  const C = 87.96;
  const paidLen = byStatus ? (byStatus.paidPercent / 100) * C : 0;
  const partialLen = byStatus ? (byStatus.partiallyPaidPercent / 100) * C : 0;
  const unpaidLen = byStatus ? (byStatus.unpaidPercent / 100) * C : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Thống kê tình hình thu phí</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Báo cáo tổng quan công nợ, tiến độ thu theo kỳ, cơ cấu trạng thái và xu hướng thu phí
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={filters.period}
            onChange={(e) => setFilters((f) => ({ ...f, period: e.target.value }))}
            className="h-9 px-3 text-xs font-medium bg-white border border-[#E2E8F0] rounded-[8px]"
          >
            <option value="">Tất cả kỳ thu</option>
            {periodOptions.map((m) => (
              <option key={m} value={m}>
                Kỳ {m}
              </option>
            ))}
          </select>
          <select
            value={filters.categoryType}
            onChange={(e) => setFilters((f) => ({ ...f, categoryType: e.target.value }))}
            className="h-9 px-3 text-xs font-medium bg-white border border-[#E2E8F0] rounded-[8px]"
          >
            <option value="">Tất cả loại khoản thu</option>
            <option value="MANAGEMENT">Phí quản lý & cố định</option>
            <option value="PARKING">Phí gửi xe tháng</option>
            <option value="SERVICE">Phí dịch vụ (Điện, Nước...)</option>
          </select>
          <select
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            className="h-9 px-3 text-xs font-medium bg-white border border-[#E2E8F0] rounded-[8px]"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="PAID">PAID</option>
            <option value="PARTIALLY_PAID">PARTIALLY_PAID</option>
            <option value="UNPAID">UNPAID</option>
          </select>
          <ResetFilterButton
            onClick={() =>
              setFilters({ period: '', categoryType: '', status: '', fromDate: '', toDate: '' })
            }
            disabled={
              !Boolean(
                filters.period ||
                  filters.categoryType ||
                  filters.status ||
                  filters.fromDate ||
                  filters.toDate
              )
            }
          />
        </div>
      </div>

      <StateContainer loading={loading} error={error} isEmpty={!overview} onRetry={loadStats}>
        {overview && (
          <div className="space-y-6">
            {/* 4 Main KPI Cards + 2 Apartment Completion Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#64748B]">Tổng số tiền phải thu</span>
                  <span className="w-8 h-8 rounded-[8px] bg-[#F0FDFA] text-[#0D9488] flex items-center justify-center">
                    <Wallet className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-2xl font-bold text-[#0F172A] tabular-nums mt-3">
                  {formatVND(overview.totalAmountDue)}
                </div>
                <div className="text-xs text-[#64748B] mt-1.5">
                  Tổng <span className="font-semibold text-[#0F172A]">{overview.completedApartments + overview.indebtedApartments}</span> khoản phải thu
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#64748B]">Tổng số tiền đã thu</span>
                  <span className="w-8 h-8 rounded-[8px] bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-2xl font-bold text-[#059669] tabular-nums mt-3">
                  {formatVND(overview.totalAmountPaid)}
                </div>
                <div className="text-xs text-[#059669] mt-1.5">
                  {overview.completedApartments} khoản đã thanh toán
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#64748B]">Tổng số tiền còn thiếu</span>
                  <span className="w-8 h-8 rounded-[8px] bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-2xl font-bold text-[#DC2626] tabular-nums mt-3">
                  {formatVND(overview.totalRemainingAmount)}
                </div>
                <div className="text-xs text-[#64748B] mt-1.5">
                  <span className="font-semibold text-[#0F172A]">{overview.indebtedApartments}</span> khoản còn công nợ
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#64748B]">Tỷ lệ thu phí</span>
                  <span className="w-8 h-8 rounded-[8px] bg-[#F0FDFA] text-[#0D9488] flex items-center justify-center">
                    <TrendingUp className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-2xl font-bold text-[#0F172A] tabular-nums mt-3">{overview.collectionRate}%</div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
                  <div className="h-full bg-[#0D9488] rounded-full" style={{ width: `${overview.collectionRate}%` }} />
                </div>
              </div>
            </div>

            {/* Charts Row 1: Bar Chart + Donut Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Bar Chart (7 cols) */}
              <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-[12px] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                  <div>
                    <h2 className="text-[15px] font-semibold text-[#0F172A]">So sánh Phải thu & Đã thu theo tháng</h2>
                    <p className="text-xs text-[#64748B] mt-0.5">6 tháng gần nhất (Monochromatic Teal)</p>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <span className="flex items-center gap-1.5 text-[#64748B]">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#99F6E4]" />
                      Phải thu
                    </span>
                    <span className="flex items-center gap-1.5 text-[#0F172A] font-medium">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#0D9488]" />
                      Đã thu
                    </span>
                  </div>
                </div>

                <div className="h-56 flex items-end justify-between gap-3 pt-4 pb-2 px-2 border-b border-[#E2E8F0]">
                  {byPeriod.length === 0 ? (
                    <div className="w-full h-full flex items-center justify-center text-sm text-[#94A3B8]">
                      Chưa có dữ liệu thu phí theo kỳ.
                    </div>
                  ) : byPeriod.map((p) => {
                    const dueH = Math.max(8, Math.round((p.amountDue / maxPeriodValue) * 100));
                    const paidH = Math.max(8, Math.round((p.amountPaid / maxPeriodValue) * 100));
                    return (
                      <div key={p.period} className="flex-1 flex flex-col items-center gap-2 group">
                        <div className="w-full flex items-end justify-center gap-1.5 h-44">
                          <div
                            className="w-4 bg-[#99F6E4] rounded-t-[4px] transition-all group-hover:opacity-80"
                            style={{ height: `${dueH}%` }}
                            title={`Phải thu: ${formatVND(p.amountDue)}`}
                          />
                          <div
                            className="w-4 bg-[#0D9488] rounded-t-[4px] transition-all group-hover:bg-[#0F766E]"
                            style={{ height: `${paidH}%` }}
                            title={`Đã thu: ${formatVND(p.amountPaid)}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between px-2 pt-2.5 text-xs text-[#64748B] tabular-nums">
                  {byPeriod.map((p, i) => (
                    <span
                      key={p.period}
                      className={`flex-1 text-center ${i === byPeriod.length - 1 ? 'font-semibold text-[#0D9488]' : ''}`}
                    >
                      {p.period}
                    </span>
                  ))}
                </div>
              </div>

              {/* Donut Chart (5 cols) */}
              {byStatus && (
                <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-[12px] p-6 flex flex-col justify-between">
                  <div>
                    <h2 className="text-[15px] font-semibold text-[#0F172A]">Tỷ lệ trạng thái khoản phí</h2>
                    <p className="text-xs text-[#64748B] mt-0.5">Phân bổ PAID, PARTIALLY_PAID, UNPAID</p>
                  </div>

                  <div className="flex items-center justify-center my-4 relative">
                    <svg className="w-44 h-44 -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="14" fill="none" stroke="#F1F5F9" strokeWidth="4" />
                      <circle
                        cx="18"
                        cy="18"
                        r="14"
                        fill="none"
                        stroke="#0D9488"
                        strokeWidth="4"
                        strokeDasharray={`${paidLen} ${C}`}
                      />
                      <circle
                        cx="18"
                        cy="18"
                        r="14"
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth="4"
                        strokeDasharray={`${partialLen} ${C}`}
                        strokeDashoffset={-paidLen}
                      />
                      <circle
                        cx="18"
                        cy="18"
                        r="14"
                        fill="none"
                        stroke="#EF4444"
                        strokeWidth="4"
                        strokeDasharray={`${unpaidLen} ${C}`}
                        strokeDashoffset={-(paidLen + partialLen)}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-xs text-[#64748B]">Tổng khoản</span>
                      <span className="text-xl font-bold text-[#0F172A] tabular-nums">{byStatus.total}</span>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-[#475569]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#0D9488]" />
                        PAID (Đã thanh toán)
                      </span>
                      <span className="font-semibold text-[#0F172A] tabular-nums">
                        {byStatus.paid} ({byStatus.paidPercent}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-[#475569]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                        PARTIALLY_PAID (Một phần)
                      </span>
                      <span className="font-semibold text-[#0F172A] tabular-nums">
                        {byStatus.partiallyPaid} ({byStatus.partiallyPaidPercent}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-[#475569]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
                        UNPAID (Chưa thanh toán)
                      </span>
                      <span className="font-semibold text-[#0F172A] tabular-nums">
                        {byStatus.unpaid} ({byStatus.unpaidPercent}%)
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Row 2: Line Chart Trend + Breakdown Table by Type */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Line Chart (5 cols) */}
              <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-[12px] p-6">
                <h2 className="text-[15px] font-semibold text-[#0F172A]">Xu hướng tỷ lệ thu phí theo thời gian</h2>
                <p className="text-xs text-[#64748B] mt-0.5 mb-4">Biểu đồ đường (%) hoàn thành thu phí qua các kỳ</p>

                {linePoints.length === 0 && (
                  <p className="py-12 text-center text-sm text-[#94A3B8]">
                    Chưa có dữ liệu để thể hiện xu hướng thu phí.
                  </p>
                )}
                <svg viewBox="0 0 340 140" className={`w-full h-44 ${linePoints.length === 0 ? 'hidden' : ''}`}>
                  <line x1="25" y1="25" x2="320" y2="25" stroke="#F1F5F9" strokeWidth="1" />
                  <line x1="25" y1="68" x2="320" y2="68" stroke="#F1F5F9" strokeWidth="1" />
                  <line x1="25" y1="110" x2="320" y2="110" stroke="#E2E8F0" strokeWidth="1" />
                  {linePoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#0D9488"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={linePoints.map((pt) => `${pt.x},${pt.y}`).join(' ')}
                    />
                  )}
                  {linePoints.map((pt) => (
                    <g key={pt.period}>
                      <circle cx={pt.x} cy={pt.y} r="4" fill="#FFFFFF" stroke="#0D9488" strokeWidth="2.5" />
                      <text x={pt.x} y={pt.y - 9} textAnchor="middle" fontSize="9" fill="#0F766E" fontWeight="600">
                        {pt.rate}%
                      </text>
                      <text x={pt.x} y="128" textAnchor="middle" fontSize="9" fill="#64748B">
                        {pt.period}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              {/* Breakdown Table by Fee Type (7 cols) */}
              <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E2E8F0]">
                  <h2 className="text-[15px] font-semibold text-[#0F172A]">Bảng thống kê theo loại khoản thu</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        <th className="py-3 px-6">Nhóm khoản thu</th>
                        <th className="py-3 px-4 text-center">Số khoản</th>
                        <th className="py-3 px-4 text-right">Phải thu</th>
                        <th className="py-3 px-4 text-right">Đã thu</th>
                        <th className="py-3 px-4 text-right">Còn thiếu</th>
                        <th className="py-3 px-6 text-right">Tỷ lệ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {byType.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-8 px-6 text-center text-sm text-[#94A3B8]">
                            Chưa có dữ liệu thống kê theo loại khoản thu.
                          </td>
                        </tr>
                      )}
                      {byType.map((row) => (
                        <tr key={row.name} className="hover:bg-[#F0FDFA]/50 transition">
                          <td className="py-3.5 px-6 font-medium text-[#0F172A]">{row.name}</td>
                          <td className="py-3.5 px-4 text-center tabular-nums text-[#64748B]">{row.count}</td>
                          <td className="py-3.5 px-4 text-right tabular-nums">{formatVND(row.due)}</td>
                          <td className="py-3.5 px-4 text-right tabular-nums text-[#059669]">{formatVND(row.paid)}</td>
                          <td className="py-3.5 px-4 text-right tabular-nums text-[#DC2626]">
                            {formatVND(row.remaining)}
                          </td>
                          <td className="py-3.5 px-6 text-right tabular-nums font-semibold text-[#0D9488]">
                            {row.rate}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </StateContainer>
    </div>
  );
}
