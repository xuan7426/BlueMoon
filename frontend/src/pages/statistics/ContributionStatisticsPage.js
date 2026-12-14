import React, { useCallback, useEffect, useState } from 'react';
import { Eye, HandHeart, Search, Target, Users, Plus, Wallet } from 'lucide-react';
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
  const [activeModal, setActiveModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [apartments, setApartments] = useState([]);
  const [apartmentLoading, setApartmentLoading] = useState(false);
  const [campaignForm, setCampaignForm] = useState({
    name: '', suggestedAmount: '', startDate: new Date().toISOString().slice(0, 10), endDate: '', description: '',
  });
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [editCampaignForm, setEditCampaignForm] = useState({
    name: '', suggestedAmount: '', status: 'OPEN',
  });
  const [contributionForm, setContributionForm] = useState({
    campaignId: '', apartmentId: '', amount: '', contributionDate: new Date().toISOString().slice(0, 10), method: 'CASH', note: '',
  });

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

  useEffect(() => {
    if (activeModal !== 'contribution') return;
    let cancelled = false;
    setApartmentLoading(true);
    searchStatsService.getContributionApartments()
      .then((rows) => { if (!cancelled) setApartments(rows); })
      .catch((err) => { if (!cancelled) showToast(err.message || 'Không thể tải danh sách căn hộ.', 'error'); })
      .finally(() => { if (!cancelled) setApartmentLoading(false); });
    return () => { cancelled = true; };
  }, [activeModal, showToast]);

  const closeActionModal = () => setActiveModal(null);

  const handleCreateCampaign = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await searchStatsService.createContributionCampaign({
        name: campaignForm.name.trim(),
        suggestedAmount: campaignForm.suggestedAmount === '' ? null : Number(campaignForm.suggestedAmount),
        startDate: campaignForm.startDate,
        endDate: campaignForm.endDate || null,
        description: campaignForm.description.trim() || null,
      });
      showToast('Đã tạo chương trình đóng góp và mở vận động.', 'success');
      setCampaignForm({ name: '', suggestedAmount: '', startDate: new Date().toISOString().slice(0, 10), endDate: '', description: '' });
      closeActionModal();
      await loadData();
    } catch (err) {
      showToast(err.message || 'Không thể tạo chương trình đóng góp.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openEditCampaign = (program) => {
    setEditingCampaign(program);
    setEditCampaignForm({
      name: program.name || '',
      suggestedAmount: program.targetAmount == null ? '' : String(program.targetAmount),
      status: program.status === 'CLOSED' ? 'CLOSED' : 'OPEN',
    });
  };

  const handleUpdateCampaign = async (event) => {
    event.preventDefault();
    if (!editingCampaign) return;
    setSaving(true);
    try {
      await searchStatsService.updateContributionCampaign(editingCampaign.id, {
        name: editCampaignForm.name.trim(),
        suggestedAmount: editCampaignForm.suggestedAmount === ''
          ? null : Number(editCampaignForm.suggestedAmount),
        status: editCampaignForm.status,
      });
      showToast(
        editCampaignForm.status === 'CLOSED'
          ? 'Đã cập nhật và ngừng hoạt động chương trình.'
          : 'Đã cập nhật chương trình đóng góp.',
        'success'
      );
      setEditingCampaign(null);
      await loadData();
      if (selectedDetail?.program?.id === editingCampaign.id) {
        setSelectedDetail(null);
      }
    } catch (err) {
      showToast(err.message || 'Không thể cập nhật chương trình đóng góp.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateContribution = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await searchStatsService.createContribution({
        campaignId: Number(contributionForm.campaignId),
        apartmentId: Number(contributionForm.apartmentId),
        amount: Number(contributionForm.amount),
        contributionDate: contributionForm.contributionDate,
        method: contributionForm.method,
        note: contributionForm.note.trim() || null,
      });
      showToast('Đã ghi nhận khoản đóng góp.', 'success');
      setContributionForm({ campaignId: '', apartmentId: '', amount: '', contributionDate: new Date().toISOString().slice(0, 10), method: 'CASH', note: '' });
      closeActionModal();
      await loadData();
    } catch (err) {
      showToast(err.message || 'Không thể ghi nhận khoản đóng góp.', 'error');
    } finally {
      setSaving(false);
    }
  };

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
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Thống kê khoản đóng góp tự nguyện</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Theo dõi tiến độ các chương trình vận động và tra cứu chi tiết từng giao dịch đóng góp
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button type="button" onClick={() => setActiveModal('campaign')}
            className="h-10 px-4 rounded-[8px] bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold inline-flex items-center gap-2 transition">
            <Plus className="w-4 h-4" /> Tạo chương trình
          </button>
          <button type="button" onClick={() => setActiveModal('contribution')}
            disabled={!programs.some((program) => program.status === 'OPEN')}
            title={!programs.some((program) => program.status === 'OPEN') ? 'Cần có chương trình đang vận động' : ''}
            className="h-10 px-4 rounded-[8px] border border-[#0D9488] text-[#0D9488] hover:bg-[#F0FDFA] disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold inline-flex items-center gap-2 transition">
            <Wallet className="w-4 h-4" /> Ghi nhận đóng góp
          </button>
        </div>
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
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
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
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditCampaign(prog)}
                            className="px-3 py-1.5 rounded-[6px] border border-[#0D9488] text-[#0D9488] hover:bg-[#F0FDFA] text-xs font-medium inline-flex items-center gap-1 transition"
                          >
                            Chỉnh sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => handleViewProgramDetail(prog.id)}
                            className="px-3 py-1.5 rounded-[6px] bg-[#F0FDFA] hover:bg-teal-100 text-[#0D9488] text-xs font-medium inline-flex items-center gap-1 transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Lịch sử đóng góp</span>
                          </button>
                        </div>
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

      <Modal
        open={activeModal === 'campaign'}
        title="Tạo chương trình đóng góp"
        subtitle="Chương trình sẽ được mở vận động ngay sau khi tạo."
        onClose={closeActionModal}
        maxWidth="max-w-[620px]"
      >
        <form onSubmit={handleCreateCampaign} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">Tên chương trình <span className="text-red-500">*</span></label>
            <input required maxLength={150} value={campaignForm.name}
              onChange={(e) => setCampaignForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ví dụ: Ủng hộ quỹ khuyến học"
              className="w-full h-10 px-3 border border-[#E2E8F0] rounded-[8px] text-sm focus:outline-none focus:border-[#0D9488]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">Mức đóng góp đề xuất (VNĐ)</label>
            <input type="number" min="0" step="1000" value={campaignForm.suggestedAmount}
              onChange={(e) => setCampaignForm((f) => ({ ...f, suggestedAmount: e.target.value }))}
              placeholder="Có thể để trống"
              className="w-full h-10 px-3 border border-[#E2E8F0] rounded-[8px] text-sm focus:outline-none focus:border-[#0D9488]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">Ngày bắt đầu <span className="text-red-500">*</span></label>
              <input required type="date" value={campaignForm.startDate}
                onChange={(e) => setCampaignForm((f) => ({ ...f, startDate: e.target.value }))}
                className="w-full h-10 px-3 border border-[#E2E8F0] rounded-[8px] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">Ngày kết thúc</label>
              <input type="date" min={campaignForm.startDate} value={campaignForm.endDate}
                onChange={(e) => setCampaignForm((f) => ({ ...f, endDate: e.target.value }))}
                className="w-full h-10 px-3 border border-[#E2E8F0] rounded-[8px] text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">Mô tả</label>
            <textarea rows={3} maxLength={5000} value={campaignForm.description}
              onChange={(e) => setCampaignForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Mục đích và nội dung vận động..."
              className="w-full p-3 border border-[#E2E8F0] rounded-[8px] text-sm resize-y focus:outline-none focus:border-[#0D9488]" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeActionModal} disabled={saving}
              className="h-10 px-4 border border-[#E2E8F0] rounded-[8px] text-sm">Hủy</button>
            <button type="submit" disabled={saving}
              className="h-10 px-5 bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 text-white rounded-[8px] text-sm font-semibold">
              {saving ? 'Đang lưu...' : 'Tạo chương trình'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editingCampaign)}
        title="Chỉnh sửa chương trình đóng góp"
        subtitle="Có thể đổi tên, điều chỉnh mục tiêu và ngừng hoặc mở lại vận động."
        onClose={() => { if (!saving) setEditingCampaign(null); }}
        maxWidth="max-w-[560px]"
      >
        {editingCampaign && (
          <form onSubmit={handleUpdateCampaign} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                Tên chương trình <span className="text-red-500">*</span>
              </label>
              <input
                required
                maxLength={150}
                value={editCampaignForm.name}
                onChange={(e) => setEditCampaignForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full h-10 px-3 border border-[#E2E8F0] rounded-[8px] text-sm focus:outline-none focus:border-[#0D9488]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                Mục tiêu đóng góp (VNĐ)
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={editCampaignForm.suggestedAmount}
                onChange={(e) => setEditCampaignForm((f) => ({ ...f, suggestedAmount: e.target.value }))}
                placeholder="Để trống nếu không đặt mục tiêu"
                className="w-full h-10 px-3 border border-[#E2E8F0] rounded-[8px] text-sm focus:outline-none focus:border-[#0D9488]"
              />
              <p className="text-[11px] text-[#64748B] mt-1">
                Số tiền đã nhận không bị thay đổi khi điều chỉnh mục tiêu.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                Trạng thái chương trình
              </label>
              <select
                value={editCampaignForm.status}
                onChange={(e) => setEditCampaignForm((f) => ({ ...f, status: e.target.value }))}
                className="w-full h-10 px-3 border border-[#E2E8F0] rounded-[8px] text-sm bg-white"
              >
                <option value="OPEN">Đang vận động</option>
                <option value="CLOSED">Ngừng hoạt động</option>
              </select>
              {editCampaignForm.status === 'CLOSED' && editingCampaign.status !== 'CLOSED' && (
                <p className="text-xs text-amber-700 mt-1.5">
                  Sau khi ngừng, chương trình sẽ không nhận thêm khoản đóng góp mới.
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCampaign(null)}
                disabled={saving}
                className="h-10 px-4 border border-[#E2E8F0] rounded-[8px] text-sm"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving || !editCampaignForm.name.trim()}
                className="h-10 px-5 bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 text-white rounded-[8px] text-sm font-semibold"
              >
                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={activeModal === 'contribution'}
        title="Ghi nhận khoản đóng góp"
        subtitle="Khoản đóng góp sẽ được xác nhận và gắn với căn hộ đã chọn."
        onClose={closeActionModal}
        maxWidth="max-w-[620px]"
      >
        <form onSubmit={handleCreateContribution} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">Chương trình <span className="text-red-500">*</span></label>
            <select required value={contributionForm.campaignId}
              onChange={(e) => setContributionForm((f) => ({ ...f, campaignId: e.target.value }))}
              className="w-full h-10 px-3 border border-[#E2E8F0] rounded-[8px] text-sm bg-white">
              <option value="">Chọn chương trình đang vận động</option>
              {programs.filter((program) => program.status === 'OPEN').map((program) => (
                <option key={program.id} value={program.id}>{program.code} — {program.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">Căn hộ đóng góp <span className="text-red-500">*</span></label>
            <select required value={contributionForm.apartmentId}
              onChange={(e) => setContributionForm((f) => ({ ...f, apartmentId: e.target.value }))}
              disabled={apartmentLoading}
              className="w-full h-10 px-3 border border-[#E2E8F0] rounded-[8px] text-sm bg-white disabled:bg-slate-50">
              <option value="">{apartmentLoading ? 'Đang tải căn hộ...' : 'Chọn căn hộ'}</option>
              {apartments.map((apartment) => (
                <option key={apartment.id} value={apartment.id}>{apartment.code} — {apartment.head?.fullName || 'Chưa có chủ hộ'}</option>
              ))}
            </select>
            {!apartmentLoading && apartments.length === 0 && <p className="text-xs text-amber-600 mt-1">Không tải được căn hộ đang hoạt động hoặc chưa có dữ liệu.</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">Số tiền (VNĐ) <span className="text-red-500">*</span></label>
              <input required type="number" min="0.01" step="0.01" value={contributionForm.amount}
                onChange={(e) => setContributionForm((f) => ({ ...f, amount: e.target.value }))}
                className="w-full h-10 px-3 border border-[#E2E8F0] rounded-[8px] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">Ngày đóng góp <span className="text-red-500">*</span></label>
              <input required type="date" value={contributionForm.contributionDate}
                onChange={(e) => setContributionForm((f) => ({ ...f, contributionDate: e.target.value }))}
                className="w-full h-10 px-3 border border-[#E2E8F0] rounded-[8px] text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">Phương thức <span className="text-red-500">*</span></label>
            <select required value={contributionForm.method}
              onChange={(e) => setContributionForm((f) => ({ ...f, method: e.target.value }))}
              className="w-full h-10 px-3 border border-[#E2E8F0] rounded-[8px] text-sm bg-white">
              <option value="CASH">Tiền mặt</option>
              <option value="BANK_TRANSFER">Chuyển khoản</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">Ghi chú</label>
            <textarea rows={2} maxLength={500} value={contributionForm.note}
              onChange={(e) => setContributionForm((f) => ({ ...f, note: e.target.value }))}
              className="w-full p-3 border border-[#E2E8F0] rounded-[8px] text-sm resize-y" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeActionModal} disabled={saving}
              className="h-10 px-4 border border-[#E2E8F0] rounded-[8px] text-sm">Hủy</button>
            <button type="submit" disabled={saving || apartmentLoading || apartments.length === 0}
              className="h-10 px-5 bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 text-white rounded-[8px] text-sm font-semibold">
              {saving ? 'Đang lưu...' : 'Ghi nhận đóng góp'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
