import React, { useCallback, useEffect, useState } from 'react';
import { Eye, HandHeart, Search, Target, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { searchStatsService } from '../../services/searchStatsService';
import { formatDate, formatDateTime, formatVND, PAYMENT_METHOD_LABELS } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import StateContainer from '../../components/common/StateContainer';
import Modal from '../../components/common/Modal';
import ResetFilterButton from '../../components/common/ResetFilterButton';

export default function ContributionStatisticsPage() {
  const { showToast } = useApp();

  const [filters, setFilters] = useState({ keyword: '', status: '', fromDate: '', toDate: '' });
  const [overview, setOverview] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedDetail, setSelectedDetail] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, list] = await Promise.all([
        searchStatsService.getContributionsOverview(filters),
        searchStatsService.getContributionPrograms(filters),
      ]);
      setOverview(ov);
      setPrograms(list || []);
    } catch (err) {
      setError(err.message || 'Không thể tải thống kê khoản đóng góp tự nguyện.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleViewProgramDetail = async (programId) => {
    try {
      const detail = await searchStatsService.getContributionProgramDetail(programId);
      setSelectedDetail(detail);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Thống kê khoản đóng góp tự nguyện</h1>
        <p className="text-sm text-[#64748B] mt-0.5">
          Theo dõi tiến độ các chương trình vận động và tra cứu chi tiết từng giao dịch đóng góp
        </p>
      </div>

      {/* Overview Cards */}
      {overview && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#64748B]">Tổng số chương trình</span>
              <span className="w-8 h-8 rounded-[8px] bg-[#F0FDFA] text-[#0D9488] flex items-center justify-center">
                <HandHeart className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-bold text-[#0F172A] tabular-nums mt-3">
              {overview.totalPrograms} chương trình
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#64748B]">Tổng số tiền mục tiêu</span>
              <span className="w-8 h-8 rounded-[8px] bg-slate-100 text-[#475569] flex items-center justify-center">
                <Target className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-bold text-[#0F172A] tabular-nums mt-3">
              {formatVND(overview.totalTargetAmount)}
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#64748B]">Tổng số tiền đã nhận</span>
              <span className="w-8 h-8 rounded-[8px] bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
                <HandHeart className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-bold text-[#059669] tabular-nums mt-3">
              {formatVND(overview.totalReceivedAmount)}
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#64748B]">Tổng số lượt đóng góp</span>
              <span className="w-8 h-8 rounded-[8px] bg-[#F0FDFA] text-[#0D9488] flex items-center justify-center">
                <Users className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-bold text-[#0D9488] tabular-nums mt-3">
              {overview.totalContributionCount} lượt
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.keyword}
            onChange={(e) => setFilters((f) => ({ ...f, keyword: e.target.value }))}
            placeholder="Tìm mã chương trình, tên quỹ đóng góp..."
            className="w-full h-9 pl-9 pr-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="DRAFT">DRAFT</option>
          <option value="OPEN">Đang vận động</option>
          <option value="CLOSED">Đã kết thúc</option>
          <option value="CANCELLED">Đã hủy</option>
        </select>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
          <span className="font-medium whitespace-nowrap">Từ</span>
          <input
            type="date"
            value={filters.fromDate}
            onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))}
            title="Từ ngày bắt đầu"
            className="h-9 px-3 text-sm text-[#0F172A] border border-[#E2E8F0] rounded-[8px]"
          />
          <span className="font-medium whitespace-nowrap">đến</span>
          <input
            type="date"
            value={filters.toDate}
            onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))}
            title="Đến ngày kết thúc"
            className="h-9 px-3 text-sm text-[#0F172A] border border-[#E2E8F0] rounded-[8px]"
          />
        </div>
        <ResetFilterButton
          onClick={() => setFilters({ keyword: '', status: '', fromDate: '', toDate: '' })}
          disabled={
            !Boolean(filters.keyword || filters.status || filters.fromDate || filters.toDate)
          }
        />
      </div>

      {/* Programs Table */}
      <StateContainer
        loading={loading}
        error={error}
        isEmpty={programs.length === 0}
        emptyTitle="Chưa có chương trình đóng góp"
        emptyDescription="Không tìm thấy chương trình đóng góp phù hợp với bộ lọc."
        onRetry={loadData}
      >
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3.5 px-6">Mã CT</th>
                  <th className="py-3.5 px-4">Tên chương trình đóng góp</th>
                  <th className="py-3.5 px-4 text-right">Mục tiêu</th>
                  <th className="py-3.5 px-4 text-right">Đã nhận</th>
                  <th className="py-3.5 px-4 w-44">Tiến độ</th>
                  <th className="py-3.5 px-4 text-center">Lượt đóng</th>
                  <th className="py-3.5 px-4">Thời gian</th>
                  <th className="py-3.5 px-4 text-center">Trạng thái</th>
                  <th className="py-3.5 px-6 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {programs.map((prog) => {
                  const pct =
                    prog.targetAmount > 0 ? Math.round((prog.receivedAmount / prog.targetAmount) * 100) : 0;
                  return (
                    <tr key={prog.id} className="hover:bg-[#F0FDFA]/50 transition">
                      <td className="py-3.5 px-6 font-semibold text-[#0F172A] tabular-nums">{prog.id}</td>
                      <td className="py-3.5 px-4 font-medium text-[#0F172A]">{prog.name}</td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-[#64748B]">
                        {formatVND(prog.targetAmount)}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-[#0D9488]">
                        {formatVND(prog.receivedAmount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${pct >= 100 ? 'bg-[#059669]' : 'bg-[#0D9488]'}`}
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium tabular-nums text-[#475569]">{pct}%</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center tabular-nums">{prog.contributionCount}</td>
                      <td className="py-3.5 px-4 text-xs tabular-nums text-[#64748B]">
                        {formatDate(prog.startDate)} → {formatDate(prog.endDate)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <StatusBadge status={prog.status} />
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => handleViewProgramDetail(prog.id)}
                          className="px-3 py-1.5 rounded-[6px] bg-[#F0FDFA] hover:bg-teal-100 text-[#0D9488] text-xs font-medium inline-flex items-center gap-1 transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lịch sử đóng góp</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </StateContainer>

      {/* Program Detail & contribution_records Modal */}
      <Modal
        open={Boolean(selectedDetail)}
        title={selectedDetail ? `${selectedDetail.program.id} — ${selectedDetail.program.name}` : ''}
        subtitle={selectedDetail?.program.description}
        maxWidth="max-w-[760px]"
        onClose={() => setSelectedDetail(null)}
      >
        {selectedDetail && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Mục tiêu</span>
                <span className="font-semibold text-[#0F172A] tabular-nums mt-0.5 block">
                  {formatVND(selectedDetail.program.targetAmount)}
                </span>
              </div>
              <div className="p-3 rounded-[8px] bg-[#F0FDFA] border border-[#CCFBF1]">
                <span className="text-[#0F766E] block">Đã nhận</span>
                <span className="font-bold text-[#0D9488] tabular-nums mt-0.5 block">
                  {formatVND(selectedDetail.program.receivedAmount)}
                </span>
              </div>
              <div className="p-3 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Số lượt đóng góp</span>
                <span className="font-semibold text-[#0F172A] tabular-nums mt-0.5 block">
                  {selectedDetail.program.contributionCount} lượt
                </span>
              </div>
              <div className="p-3 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Trạng thái</span>
                <div className="mt-0.5">
                  <StatusBadge status={selectedDetail.program.status} />
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                Chi tiết giao dịch đóng góp (contribution_records)
              </h4>
              <div className="border border-[#E2E8F0] rounded-[10px] overflow-hidden max-h-72 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                      <th className="py-2.5 px-4">Mã bản ghi</th>
                      <th className="py-2.5 px-3">Căn hộ / Người ghi nhận</th>
                      <th className="py-2.5 px-3 text-right">Số tiền</th>
                      <th className="py-2.5 px-3">Ngày đóng</th>
                      <th className="py-2.5 px-3">Phương thức</th>
                      <th className="py-2.5 px-4">Người ghi nhận</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {selectedDetail.records.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-semibold tabular-nums">{rec.id}</td>
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#0D9488]">{rec.apartmentCode}</span> • {rec.recordedBy || "Admin"}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-[#059669] tabular-nums">
                          {formatVND(rec.amount)}
                        </td>
                        <td className="py-2.5 px-3 tabular-nums text-[#64748B]">{formatDateTime(rec.contributionDate)}</td>
                        <td className="py-2.5 px-3">
                          {PAYMENT_METHOD_LABELS[rec.method] || rec.method}
                        </td>
                        <td className="py-2.5 px-4 text-[#475569]">{rec.recordedBy}</td>
                      </tr>
                    ))}
                    {selectedDetail.records.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-[#64748B]">
                          Chưa có bản ghi giao dịch chi tiết mẫu cho chương trình này.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
