import React, { useCallback, useEffect, useState } from 'react';
import { Check, Eye, Lock, Pencil, Plus, Search, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { serviceFeeService } from '../../services/serviceFeeService';
import { vehicleParkingService } from '../../services/vehicleParkingService';
import { useFeePeriods } from '../../hooks/useFeePeriods';
import { formatDateTime, formatVND, SERVICE_TYPE_LABELS } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import StateContainer from '../../components/common/StateContainer';
import Modal from '../../components/common/Modal';
import ResetFilterButton from '../../components/common/ResetFilterButton';

const PAGE_SIZE = 10;

const EMPTY_NOTICE = {
  apartmentCode: 'A101',
  serviceType: 'ELECTRICITY',
  period: '12/2026',
  unit: 'kWh',
  inputMode: 'METER',
  unitPrice: '3000',
  startIndex: '0',
  endIndex: '0',
  directAmount: '0',
  note: '',
};

export default function ServiceFeesPage() {
  const { showToast, currentUser } = useApp();
  const { periodOptions } = useFeePeriods();
  const [activeTab, setActiveTab] = useState('tracking'); // 'tracking' (UC32) | 'notices' (UC30) | 'generate' (UC31)
  const [apartments, setApartments] = useState([]);

  // UC32 Tracking
  const [trackFilters, setTrackFilters] = useState({
    period: '12/2026',
    serviceType: '',
    status: '',
    keyword: '',
    page: 0,
  });
  const [summary, setSummary] = useState({
    totalAmountDue: 0,
    totalAmountPaid: 0,
    totalRemainingAmount: 0,
    collectionRate: 0,
  });
  const [detailRows, setDetailRows] = useState([]);
  const [trackPagination, setTrackPagination] = useState({ page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 1 });
  const [loadingTrack, setLoadingTrack] = useState(true);
  const [errorTrack, setErrorTrack] = useState(null);

  // UC30 Notices
  const [noticeFilters, setNoticeFilters] = useState({ keyword: '', period: '', serviceType: '', page: 0 });
  const [notices, setNotices] = useState([]);
  const [noticePagination, setNoticePagination] = useState({ page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 1 });
  const [loadingNotices, setLoadingNotices] = useState(true);
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [noticeForm, setNoticeForm] = useState(EMPTY_NOTICE);
  const [noticeError, setNoticeError] = useState('');
  const [detailNotice, setDetailNotice] = useState(null);

  // UC31 Generate
  const [genForm, setGenForm] = useState({ period: '12/2026', serviceType: '', apartmentCode: '' });
  const [previewData, setPreviewData] = useState(null);
  const [generatedList, setGeneratedList] = useState([]);
  const [genPagination, setGenPagination] = useState({ page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 1 });
  const [genPage, setGenPage] = useState(0);
  const [loadingGen, setLoadingGen] = useState(false);

  useEffect(() => {
    vehicleParkingService.getApartmentsAndResidents().then((res) => {
      setApartments(res.apartments || []);
    });
  }, []);

  const loadTracking = useCallback(async () => {
    setLoadingTrack(true);
    setErrorTrack(null);
    try {
      const [sumRes, detRes] = await Promise.all([
        serviceFeeService.getServiceFeeSummary({
          period: trackFilters.period,
          serviceType: trackFilters.serviceType,
        }),
        serviceFeeService.getServiceFeeDetails({ ...trackFilters, size: PAGE_SIZE }),
      ]);
      setSummary(sumRes);
      setDetailRows(detRes.content || []);
      setTrackPagination({
        page: detRes.page || 0,
        size: detRes.size || PAGE_SIZE,
        totalElements: detRes.totalElements || 0,
        totalPages: detRes.totalPages || 1,
      });
    } catch (err) {
      setErrorTrack(err.message || 'Không thể tải dữ liệu theo dõi phí dịch vụ.');
    } finally {
      setLoadingTrack(false);
    }
  }, [trackFilters]);

  const loadNotices = useCallback(async () => {
    setLoadingNotices(true);
    try {
      const res = await serviceFeeService.listNotices({ ...noticeFilters, size: PAGE_SIZE });
      setNotices(res.content || []);
      setNoticePagination({
        page: res.page || 0,
        size: res.size || PAGE_SIZE,
        totalElements: res.totalElements || 0,
        totalPages: res.totalPages || 1,
      });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingNotices(false);
    }
  }, [noticeFilters, showToast]);

  const loadGeneratedServiceFees = useCallback(async () => {
    try {
      const res = await serviceFeeService.listServiceFees({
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
  }, [genPage]);

  useEffect(() => {
    loadTracking();
  }, [loadTracking]);

  useEffect(() => {
    if (activeTab === 'notices') loadNotices();
    if (activeTab === 'generate') loadGeneratedServiceFees();
  }, [activeTab, loadNotices, loadGeneratedServiceFees]);

  const openCreateNotice = () => {
    setEditingNotice(null);
    setNoticeForm({
      ...EMPTY_NOTICE,
      apartmentCode: apartments[0]?.code || 'A101',
    });
    setNoticeError('');
    setNoticeModalOpen(true);
  };

  const openEditNotice = async (notice) => {
    try {
      const detail = await serviceFeeService.getNoticeDetail(notice.id);
      if (detail.periodLocked) {
        showToast('Kỳ áp dụng đã khóa sổ, không được phép chỉnh sửa!', 'error');
        return;
      }
      setEditingNotice(detail);
      setNoticeForm({
        apartmentCode: detail.apartmentCode,
        serviceType: detail.serviceType,
        period: detail.period,
        unit: detail.unit,
        inputMode: detail.inputMode,
        unitPrice: String(detail.unitPrice),
        startIndex: String(detail.startIndex ?? 0),
        endIndex: String(detail.endIndex ?? 0),
        directAmount: String(detail.directAmount ?? 0),
        note: detail.note || '',
      });
      setNoticeError('');
      setNoticeModalOpen(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleServiceTypeChange = (type) => {
    const defaults = {
      ELECTRICITY: { unit: 'kWh', inputMode: 'METER', unitPrice: '3000' },
      WATER: { unit: 'm³', inputMode: 'METER', unitPrice: '15000' },
      INTERNET: { unit: 'đồng/hộ', inputMode: 'DIRECT', unitPrice: '220000' },
      CLEANING: { unit: 'đồng/hộ', inputMode: 'DIRECT', unitPrice: '60000' },
    }[type] || { unit: 'đồng/hộ', inputMode: 'DIRECT', unitPrice: '0' };

    setNoticeForm((f) => ({
      ...f,
      serviceType: type,
      unit: defaults.unit,
      inputMode: defaults.inputMode,
      unitPrice: defaults.unitPrice,
    }));
  };

  const handleSaveNotice = async (e) => {
    e.preventDefault();
    setNoticeError('');

    if (noticeForm.inputMode === 'METER' && Number(noticeForm.endIndex) < Number(noticeForm.startIndex)) {
      setNoticeError('Chỉ số cuối kỳ phải lớn hơn hoặc bằng chỉ số đầu kỳ.');
      return;
    }

    const actorName = currentUser?.fullName || currentUser?.username || 'Admin';
    try {
      if (editingNotice) {
        await serviceFeeService.updateNotice(editingNotice.id, { ...noticeForm, updatedBy: actorName });
        showToast(`Đã cập nhật thông báo ${editingNotice.id}!`);
        setNoticeModalOpen(false);
        loadNotices();
      } else {
        await serviceFeeService.createNotice({ ...noticeForm, updatedBy: actorName });
        showToast('Đã lưu thông báo phí dịch vụ mới!');
        setNoticeModalOpen(false);
        if (noticeFilters.page !== 0) {
          setNoticeFilters((f) => ({ ...f, page: 0 }));
        } else {
          loadNotices();
        }
      }
    } catch (err) {
      setNoticeError(err.message);
    }
  };

  const handlePreviewServiceFees = async () => {
    setLoadingGen(true);
    try {
      const res = await serviceFeeService.previewServiceFees(genForm);
      setPreviewData(res);
      setGenPage(0);
      showToast('Đã tính thử danh sách phí dịch vụ từ dữ liệu thông báo.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingGen(false);
    }
  };

  const handleGenerateServiceFees = async () => {
    setLoadingGen(true);
    try {
      const res = await serviceFeeService.generateServiceFees(genForm);
      showToast(`Đã lập thành công ${res.createdCount} khoản phí dịch vụ!`);
      setPreviewData(null);
      setGenPage(0);
      await Promise.all([loadGeneratedServiceFees(), loadTracking()]);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingGen(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Quản lý phí dịch vụ & Chỉ số</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Cập nhật thông báo điện/nước/dịch vụ, lập danh sách phải đóng và theo dõi tỷ lệ thu
          </p>
        </div>

        <div className="inline-flex p-1 bg-white border border-[#E2E8F0] rounded-[10px] self-start">
          <button
            type="button"
            onClick={() => setActiveTab('tracking')}
            className={`px-3 py-1.5 text-xs font-medium rounded-[7px] transition ${activeTab === 'tracking' ? 'bg-[#0D9488] text-white' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
          >
            Theo dõi thu
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('notices')}
            className={`px-3 py-1.5 text-xs font-medium rounded-[7px] transition ${activeTab === 'notices' ? 'bg-[#0D9488] text-white' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
          >
            Thông báo & Chỉ số
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('generate')}
            className={`px-3 py-1.5 text-xs font-medium rounded-[7px] transition ${activeTab === 'generate' ? 'bg-[#0D9488] text-white' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
          >
            Lập phí dịch vụ
          </button>
        </div>
      </div>

      {/* TAB 1: UC32 TRACKING */}
      {activeTab === 'tracking' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
              <span className="text-xs font-medium text-[#64748B]">Tổng phí dịch vụ phải thu</span>
              <div className="text-2xl font-bold text-[#0F172A] tabular-nums mt-2">
                {formatVND(summary.totalAmountDue)}
              </div>
              <div className="text-xs text-[#64748B] mt-1">Kỳ {trackFilters.period || 'Tất cả'}</div>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
              <span className="text-xs font-medium text-[#64748B]">Tổng tiền đã thu</span>
              <div className="text-2xl font-bold text-[#059669] tabular-nums mt-2">
                {formatVND(summary.totalAmountPaid)}
              </div>
              <div className="text-xs text-[#059669] mt-1">Đã thanh toán</div>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
              <span className="text-xs font-medium text-[#64748B]">Tổng tiền chưa thu</span>
              <div className="text-2xl font-bold text-[#DC2626] tabular-nums mt-2">
                {formatVND(summary.totalRemainingAmount)}
              </div>
              <div className="text-xs text-[#64748B] mt-1">Công nợ dịch vụ</div>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
              <span className="text-xs font-medium text-[#64748B]">Tỷ lệ thu phí dịch vụ</span>
              <div className="text-2xl font-bold text-[#0D9488] tabular-nums mt-2">{summary.collectionRate}%</div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
                <div className="h-full bg-[#0D9488] rounded-full" style={{ width: `${summary.collectionRate}%` }} />
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={trackFilters.keyword}
                onChange={(e) => setTrackFilters((f) => ({ ...f, keyword: e.target.value, page: 0 }))}
                placeholder="Tìm mã căn hộ, tên dịch vụ..."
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
                  {m}
                </option>
              ))}
            </select>
            <select
              value={trackFilters.serviceType}
              onChange={(e) => setTrackFilters((f) => ({ ...f, serviceType: e.target.value, page: 0 }))}
              className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
            >
              <option value="">Tất cả loại dịch vụ</option>
              <option value="ELECTRICITY">Điện sinh hoạt</option>
              <option value="WATER">Nước sạch</option>
              <option value="INTERNET">Internet / Truyền hình</option>
              <option value="CLEANING">Vệ sinh / Khác</option>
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
                setTrackFilters({ period: '', serviceType: '', status: '', keyword: '', page: 0 })
              }
              disabled={
                !Boolean(
                  trackFilters.period ||
                    trackFilters.serviceType ||
                    trackFilters.status ||
                    trackFilters.keyword
                )
              }
            />
          </div>

          <StateContainer
            loading={loadingTrack}
            error={errorTrack}
            isEmpty={detailRows.length === 0}
            emptyTitle="Chưa có dữ liệu phí dịch vụ"
            emptyDescription="Không tìm thấy khoản phí dịch vụ nào theo bộ lọc."
            onRetry={loadTracking}
          >
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      <th className="py-3.5 px-5">Căn hộ</th>
                      <th className="py-3.5 px-4">Loại dịch vụ</th>
                      <th className="py-3.5 px-4 text-center">Kỳ thu</th>
                      <th className="py-3.5 px-4 text-right">Chỉ số / SL</th>
                      <th className="py-3.5 px-4 text-right">Phải đóng</th>
                      <th className="py-3.5 px-4 text-right">Đã đóng</th>
                      <th className="py-3.5 px-4 text-right">Còn thiếu</th>
                      <th className="py-3.5 px-5 text-center">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] text-sm">
                    {detailRows.map((row) => (
                      <tr key={row.id} className="hover:bg-[#F0FDFA]/50 transition">
                        <td className="py-3.5 px-5 font-semibold text-[#0D9488]">{row.apartmentCode}</td>
                        <td className="py-3.5 px-4 font-medium text-[#0F172A]">{row.serviceName}</td>
                        <td className="py-3.5 px-4 text-center tabular-nums">{row.period}</td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-xs text-[#64748B]">
                          {row.startIndex !== null ? `${row.startIndex} → ${row.endIndex} (${row.usage})` : 'Trực tiếp'}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums font-medium">{formatVND(row.amountDue)}</td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-[#059669]">
                          {formatVND(row.amountPaid)}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-[#DC2626]">
                          {formatVND(row.remainingAmount)}
                        </td>
                        <td className="py-3.5 px-5 text-center">
                          <StatusBadge status={row.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={trackPagination.page}
                size={trackPagination.size}
                totalElements={trackPagination.totalElements}
                totalPages={trackPagination.totalPages}
                onPageChange={(p) => setTrackFilters((f) => ({ ...f, page: p }))}
              />
            </div>
          </StateContainer>
        </div>
      )}

      {/* TAB 2: UC30 SERVICE NOTICES */}
      {activeTab === 'notices' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E2E8F0] rounded-[12px] p-4">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <input
                type="text"
                value={noticeFilters.keyword}
                onChange={(e) => setNoticeFilters((f) => ({ ...f, keyword: e.target.value, page: 0 }))}
                placeholder="Tìm mã thông báo, căn hộ, dịch vụ..."
                className="h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] min-w-[200px]"
              />
              <select
                value={noticeFilters.period}
                onChange={(e) => setNoticeFilters((f) => ({ ...f, period: e.target.value, page: 0 }))}
                className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
              >
                <option value="">Tất cả kỳ áp dụng</option>
                {periodOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={noticeFilters.serviceType}
                onChange={(e) => setNoticeFilters((f) => ({ ...f, serviceType: e.target.value, page: 0 }))}
                className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
              >
                <option value="">Tất cả dịch vụ</option>
                <option value="ELECTRICITY">Điện sinh hoạt</option>
                <option value="WATER">Nước sạch</option>
                <option value="INTERNET">Internet / Truyền hình</option>
                <option value="CLEANING">Vệ sinh / Khác</option>
              </select>
              <ResetFilterButton
                onClick={() =>
                  setNoticeFilters({ keyword: '', period: '', serviceType: '', page: 0 })
                }
                disabled={
                  !Boolean(
                    noticeFilters.keyword || noticeFilters.period || noticeFilters.serviceType
                  )
                }
              />
            </div>
            <button
              type="button"
              onClick={openCreateNotice}
              className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium rounded-[8px] flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Nhập thông báo / chỉ số</span>
            </button>
          </div>

          <StateContainer loading={loadingNotices} isEmpty={notices.length === 0}>
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      <th className="py-3.5 px-5">Mã TB</th>
                      <th className="py-3.5 px-4">Căn hộ</th>
                      <th className="py-3.5 px-4">Dịch vụ</th>
                      <th className="py-3.5 px-4 text-center">Kỳ</th>
                      <th className="py-3.5 px-4 text-right">Đơn giá</th>
                      <th className="py-3.5 px-4 text-right">Chỉ số đầu → cuối</th>
                      <th className="py-3.5 px-4 text-right">Thành tiền</th>
                      <th className="py-3.5 px-4">Người cập nhật</th>
                      <th className="py-3.5 px-5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {notices.map((n) => (
                      <tr key={n.id} className="hover:bg-[#F0FDFA]/50 transition">
                        <td className="py-3.5 px-5 font-semibold tabular-nums">{n.id}</td>
                        <td className="py-3.5 px-4 font-semibold text-[#0D9488]">{n.apartmentCode}</td>
                        <td className="py-3.5 px-4 font-medium">{n.serviceName}</td>
                        <td className="py-3.5 px-4 text-center tabular-nums">{n.period}</td>
                        <td className="py-3.5 px-4 text-right tabular-nums">
                          {formatVND(n.unitPrice)} / {n.unit}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-[#475569]">
                          {n.inputMode === 'METER' ? `${n.startIndex} → ${n.endIndex}` : 'Nhập trực tiếp'}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-[#0F172A]">
                          {formatVND(n.computedAmount)}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#64748B]">
                          <div>{n.updatedBy}</div>
                          <div className="tabular-nums">{formatDateTime(n.updatedAt)}</div>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailNotice(n)}
                              title="Xem chi tiết"
                              className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA]"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {n.periodLocked ? (
                              <span
                                title="Kỳ đã khóa sổ"
                                className="p-1.5 text-[#94A3B8] cursor-not-allowed inline-flex"
                              >
                                <Lock className="w-4 h-4" />
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openEditNotice(n)}
                                title="Chỉnh sửa"
                                className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA]"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={noticePagination.page}
                size={noticePagination.size}
                totalElements={noticePagination.totalElements}
                totalPages={noticePagination.totalPages}
                onPageChange={(p) => setNoticeFilters((f) => ({ ...f, page: p }))}
              />
            </div>
          </StateContainer>
        </div>
      )}

      {/* TAB 3: UC31 GENERATE SERVICE FEES */}
      {activeTab === 'generate' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#CCFBF1] rounded-[12px] p-6 space-y-4">
            <div className="text-sm font-semibold text-[#0D9488]">
              Lập danh sách phí dịch vụ từ thông báo nhà cung cấp
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">Kỳ thu áp dụng</label>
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
                <label className="block text-xs font-medium text-[#0F172A] mb-1">Loại dịch vụ</label>
                <select
                  value={genForm.serviceType}
                  onChange={(e) => {
                    setGenForm((g) => ({ ...g, serviceType: e.target.value }));
                    setPreviewData(null);
                  }}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
                >
                  <option value="">Tất cả loại dịch vụ</option>
                  <option value="ELECTRICITY">Điện sinh hoạt</option>
                  <option value="WATER">Nước sạch</option>
                  <option value="INTERNET">Internet / Truyền hình</option>
                  <option value="CLEANING">Vệ sinh / Khác</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">Căn hộ áp dụng</label>
                <select
                  value={genForm.apartmentCode}
                  onChange={(e) => {
                    setGenForm((g) => ({ ...g, apartmentCode: e.target.value }));
                    setPreviewData(null);
                  }}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
                >
                  <option value="">Tất cả căn hộ có thông báo</option>
                  {apartments.map((a) => (
                    <option key={a.code} value={a.code}>
                      Căn hộ {a.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={loadingGen}
                onClick={handlePreviewServiceFees}
                className="h-9 px-4 bg-[#F0FDFA] border border-[#CCFBF1] hover:bg-teal-100 text-[#0D9488] text-xs font-semibold rounded-[8px] flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Tính thử phí dịch vụ (Preview)</span>
              </button>
              <button
                type="button"
                disabled={loadingGen}
                onClick={handleGenerateServiceFees}
                className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium rounded-[8px] flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Xác nhận lập danh sách phí dịch vụ</span>
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <span className="text-sm font-semibold text-[#0F172A]">
                {previewData
                  ? `Kết quả tính thử phí dịch vụ (${previewData.totalNew} thông báo mới • ${formatVND(previewData.totalAmount)})`
                  : 'Bảng tổng danh sách phí dịch vụ đã lập'}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    <th className="py-3 px-5">Căn hộ</th>
                    <th className="py-3 px-4">Loại dịch vụ</th>
                    <th className="py-3 px-4 text-right">Chỉ số đầu</th>
                    <th className="py-3 px-4 text-right">Chỉ số cuối</th>
                    <th className="py-3 px-4 text-right">Tiêu thụ</th>
                    <th className="py-3 px-4 text-right">Đơn giá</th>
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
                      key={item.id || item.noticeId}
                      className={`hover:bg-[#F0FDFA]/50 ${item.isDuplicate ? 'opacity-50 bg-slate-50' : ''}`}
                    >
                      <td className="py-3.5 px-5 font-semibold text-[#0D9488]">{item.apartmentCode}</td>
                      <td className="py-3.5 px-4 font-medium">{item.serviceName}</td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-[#64748B]">
                        {item.startIndex !== null ? item.startIndex : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-[#64748B]">
                        {item.endIndex !== null ? item.endIndex : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums font-medium">{item.usage}</td>
                      <td className="py-3.5 px-4 text-right tabular-nums">{formatVND(item.unitPrice)}</td>
                      <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-[#0F172A]">
                        {formatVND(item.amountDue)}
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        {item.isDuplicate ? (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-200 text-[#475569]">
                            Đã lập từ TB này
                          </span>
                        ) : (
                          <StatusBadge status={item.status} />
                        )}
                      </td>
                    </tr>
                  ))}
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

      {/* Modal Create/Edit Notice (UC30) */}
      <Modal
        open={noticeModalOpen}
        title={editingNotice ? `Chỉnh sửa thông báo ${editingNotice.id}` : 'Nhập thông báo / chỉ số phí dịch vụ'}
        maxWidth="max-w-[540px]"
        onClose={() => setNoticeModalOpen(false)}
      >
        <form onSubmit={handleSaveNotice} className="space-y-4">
          {noticeError && (
            <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-red-200 text-xs text-[#DC2626]">
              {noticeError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Căn hộ *</label>
              <select
                value={noticeForm.apartmentCode}
                onChange={(e) => setNoticeForm((f) => ({ ...f, apartmentCode: e.target.value }))}
                className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
              >
                {apartments.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.code} — {a.ownerName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Loại dịch vụ *</label>
              <select
                value={noticeForm.serviceType}
                onChange={(e) => handleServiceTypeChange(e.target.value)}
                className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
              >
                <option value="ELECTRICITY">Điện sinh hoạt</option>
                <option value="WATER">Nước sạch</option>
                <option value="INTERNET">Internet / Truyền hình</option>
                <option value="CLEANING">Vệ sinh / Dịch vụ khác</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Kỳ áp dụng *</label>
              <select
                value={noticeForm.period}
                onChange={(e) => setNoticeForm((f) => ({ ...f, period: e.target.value }))}
                className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
              >
                {periodOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Phương thức nhập</label>
              <select
                value={noticeForm.inputMode}
                onChange={(e) => setNoticeForm((f) => ({ ...f, inputMode: e.target.value }))}
                className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
              >
                <option value="METER">Theo chỉ số đầu/cuối (Điện, Nước)</option>
                <option value="DIRECT">Nhập trực tiếp số tiền</option>
              </select>
            </div>

            {noticeForm.inputMode === 'METER' ? (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">Đơn giá (VNĐ/{noticeForm.unit})</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={noticeForm.unitPrice}
                    onChange={(e) => setNoticeForm((f) => ({ ...f, unitPrice: e.target.value }))}
                    className="w-full h-9 px-3 text-sm tabular-nums border border-[#E2E8F0] rounded-[8px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">Đơn vị tính</label>
                  <input
                    type="text"
                    required
                    value={noticeForm.unit}
                    onChange={(e) => setNoticeForm((f) => ({ ...f, unit: e.target.value }))}
                    className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">Chỉ số đầu kỳ *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={noticeForm.startIndex}
                    onChange={(e) => setNoticeForm((f) => ({ ...f, startIndex: e.target.value }))}
                    className="w-full h-9 px-3 text-sm tabular-nums border border-[#E2E8F0] rounded-[8px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">Chỉ số cuối kỳ *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={noticeForm.endIndex}
                    onChange={(e) => setNoticeForm((f) => ({ ...f, endIndex: e.target.value }))}
                    className="w-full h-9 px-3 text-sm tabular-nums border border-[#E2E8F0] rounded-[8px]"
                  />
                </div>
              </>
            ) : (
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#0F172A] mb-1">Số tiền thông báo (VNĐ) *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={noticeForm.directAmount}
                  onChange={(e) => setNoticeForm((f) => ({ ...f, directAmount: e.target.value }))}
                  className="w-full h-9 px-3 text-sm tabular-nums border border-[#E2E8F0] rounded-[8px]"
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Ghi chú nhà cung cấp</label>
              <input
                type="text"
                value={noticeForm.note}
                onChange={(e) => setNoticeForm((f) => ({ ...f, note: e.target.value }))}
                placeholder="Ghi chú chỉ số thực tế hoặc hóa đơn..."
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setNoticeModalOpen(false)}
              className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
            >
              Hủy
            </button>
            <button type="submit" className="h-9 px-4 bg-[#0D9488] text-white text-xs font-medium rounded-[8px]">
              Lưu thông báo
            </button>
          </div>
        </form>
      </Modal>

      {/* Notice Detail Modal */}
      <Modal
        open={Boolean(detailNotice)}
        title={`Chi tiết thông báo ${detailNotice?.id || ''}`}
        onClose={() => setDetailNotice(null)}
      >
        {detailNotice && (
          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Căn hộ / Dịch vụ:</span>
                <span className="font-semibold text-[#0F172A]">
                  {detailNotice.apartmentCode} — {SERVICE_TYPE_LABELS[detailNotice.serviceType] || detailNotice.serviceName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Kỳ áp dụng:</span>
                <span className="tabular-nums font-medium">{detailNotice.period}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Đơn giá:</span>
                <span className="tabular-nums">
                  {formatVND(detailNotice.unitPrice)} / {detailNotice.unit}
                </span>
              </div>
              {detailNotice.inputMode === 'METER' && (
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Chỉ số đầu → cuối:</span>
                  <span className="tabular-nums font-medium">
                    {detailNotice.startIndex} → {detailNotice.endIndex}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#64748B]">Thành tiền dự kiến:</span>
                <span className="font-bold text-[#0D9488] tabular-nums">{formatVND(detailNotice.computedAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Người cập nhật:</span>
                <span>
                  {detailNotice.updatedBy} ({formatDateTime(detailNotice.updatedAt)})
                </span>
              </div>
            </div>
            {detailNotice.note && (
              <p className="p-3 rounded-[8px] border border-[#E2E8F0] text-xs text-[#475569]">{detailNotice.note}</p>
            )}
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setDetailNotice(null)}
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
