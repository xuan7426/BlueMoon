import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Building2,
  Car,
  CreditCard,
  Eye,
  Info,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apartmentService } from '../../services/apartmentService';
import {
  APARTMENT_STATUS_LABELS,
  formatDate,
  formatDateTime,
  formatVND,
  PAYMENT_METHOD_LABELS,
  RESIDENT_STATUS_LABELS,
  VEHICLE_TYPE_LABELS,
} from '../../utils/formatters';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import ResetFilterButton from '../../components/common/ResetFilterButton';
import StateContainer from '../../components/common/StateContainer';
import StatusBadge from '../../components/common/StatusBadge';

const PAGE_SIZE = 10;

const APARTMENT_TYPES = [
  '1 Phòng ngủ',
  '2 Phòng ngủ',
  '3 Phòng ngủ',
  'Penthouse',
];

const INITIAL_FORM = {
  code: '',
  name: '',
  floor: '',
  area: '',
  type: '2 Phòng ngủ',
  status: 'INACTIVE',
};

const DETAIL_TABS = [
  { id: 'general', label: 'Thông tin chung', icon: Info },
  { id: 'residents', label: 'Cư dân', icon: Users },
  { id: 'vehicles', label: 'Phương tiện', icon: Car },
  { id: 'finance', label: 'Tài chính & Thanh toán', icon: CreditCard },
];

export default function ApartmentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useApp();

  const [keyword, setKeyword] = useState('');
  const [floorFilter, setFloorFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);

  const [data, setData] = useState({
    content: [],
    page: 0,
    size: PAGE_SIZE,
    totalElements: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingApt, setEditingApt] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [activeTab, setActiveTab] = useState('general');

  const fetchApartments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apartmentService.listApartments({
        keyword,
        floor: floorFilter,
        type: typeFilter,
        status: statusFilter,
        page,
        size: PAGE_SIZE,
      });
      setData(res);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách căn hộ.');
    } finally {
      setLoading(false);
    }
  }, [keyword, floorFilter, typeFilter, statusFilter, page]);

  const openDetailModal = useCallback(
    async (apartmentIdOrCode) => {
      setDetailOpen(true);
      setDetailLoading(true);
      setActiveTab('general');
      setDetailData(null);
      try {
        const res = await apartmentService.getApartmentDetail(apartmentIdOrCode);
        setDetailData(res);
      } catch (err) {
        showToast(err.message || 'Không thể tải chi tiết căn hộ.', 'error');
        setDetailOpen(false);
      } finally {
        setDetailLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    fetchApartments();
  }, [fetchApartments]);

  useEffect(() => {
    const detailParam = searchParams.get('detail');
    if (detailParam) {
      openDetailModal(detailParam);
    }
  }, [searchParams, openDetailModal]);

  const handleCloseDetail = () => {
    setDetailOpen(false);
    if (searchParams.get('detail')) {
      const next = new URLSearchParams(searchParams);
      next.delete('detail');
      setSearchParams(next);
    }
  };

  const handleResetFilters = () => {
    setKeyword('');
    setFloorFilter('');
    setTypeFilter('');
    setStatusFilter('');
    setPage(0);
  };

  const openCreateModal = () => {
    setEditingApt(null);
    setForm(INITIAL_FORM);
    setFormOpen(true);
  };

  const openEditModal = async (apt) => {
    setEditingApt(apt);
    setForm({
      code: apt.code || '',
      name: apt.name || '',
      floor: String(apt.floor ?? ''),
      area: String(apt.area ?? ''),
      type: apt.type || '2 Phòng ngủ',
      status: apt.status || 'ACTIVE',
    });
    setFormOpen(true);
    try {
      const fresh = await apartmentService.getApartmentById(apt.id);
      setForm({
        code: fresh.code || '',
        name: fresh.name || '',
        floor: String(fresh.floor ?? ''),
        area: String(fresh.area ?? ''),
        type: fresh.type || '2 Phòng ngủ',
        status: fresh.status || 'ACTIVE',
      });
    } catch {
      // Keep row snapshot if refresh fails
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const floorNum = Number(form.floor);
    const areaNum = Number(form.area);
    if (!form.code.trim()) {
      showToast('Vui lòng nhập mã căn hộ.', 'error');
      return;
    }
    if (!Number.isInteger(floorNum) || floorNum < 1) {
      showToast('Tầng căn hộ phải là số nguyên dương.', 'error');
      return;
    }
    if (!areaNum || areaNum <= 0) {
      showToast('Diện tích căn hộ phải lớn hơn 0.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = editingApt
        ? {
            unitNumber: form.name.trim() || form.code.trim().toUpperCase(),
            floor: floorNum,
            area: areaNum,
            type: form.type,
            status: form.status,
          }
        : {
            code: form.code.trim().toUpperCase(),
            unitNumber: form.name.trim() || form.code.trim().toUpperCase(),
            floor: floorNum,
            area: areaNum,
            type: form.type,
            status: form.status,
          };
      if (editingApt) {
        await apartmentService.updateApartment(editingApt.id, payload);
        showToast(`Đã cập nhật thông tin căn hộ ${editingApt.code}.`);
      } else {
        await apartmentService.createApartment(payload);
        showToast(`Đã tạo mới căn hộ ${payload.code}.`);
      }
      setFormOpen(false);
      fetchApartments();
    } catch (err) {
      showToast(err.message || 'Không thể lưu thông tin căn hộ.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apartmentService.deleteApartment(deleteTarget.id);
      showToast(res.message || `Đã xử lý xóa căn hộ ${deleteTarget.code}.`);
      setDeleteTarget(null);
      fetchApartments();
    } catch (err) {
      showToast(err.message || 'Không thể xóa căn hộ.', 'error');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(keyword || floorFilter || typeFilter || statusFilter);

  return (
    <div className="space-y-5">
      {/* Header & Filter Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#0D9488]" />
              Danh sách căn hộ
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Quản lý thông tin mặt bằng, diện tích, trạng thái sử dụng và hồ sơ tổng hợp của từng căn hộ.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold rounded-[8px] flex items-center justify-center gap-1.5 transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm căn hộ</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-1">
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(0);
              }}
              placeholder="Tìm theo mã căn hộ, tên căn hộ, tên chủ hộ..."
              className="w-full h-9 pl-9 pr-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] focus:bg-white focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          <div className="lg:col-span-2">
            <input
              type="number"
              min="1"
              value={floorFilter}
              onChange={(e) => {
                setFloorFilter(e.target.value);
                setPage(0);
              }}
              placeholder="Lọc theo tầng..."
              className="w-full h-9 px-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] focus:bg-white focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(0);
              }}
              className="w-full h-9 px-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] focus:bg-white focus:outline-none focus:border-[#0D9488]"
            >
              <option value="">Tất cả loại căn hộ</option>
              {APARTMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
              className="w-full h-9 px-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] focus:bg-white focus:outline-none focus:border-[#0D9488]"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang sử dụng</option>
              <option value="INACTIVE">Chưa sử dụng</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <ResetFilterButton
              onClick={handleResetFilters}
              disabled={!hasFilters}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <StateContainer
        loading={loading}
        error={error}
        isEmpty={data.content.length === 0}
        emptyTitle="Không tìm thấy căn hộ nào"
        emptyDescription="Thử thay đổi bộ lọc tìm kiếm hoặc thêm mới căn hộ vào hệ thống."
        onRetry={fetchApartments}
        onResetEmpty={hasFilters ? handleResetFilters : undefined}
      >
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3.5 px-5 whitespace-nowrap">Mã &amp; Tên căn hộ</th>
                  <th className="py-3.5 px-4 whitespace-nowrap text-center">Tầng</th>
                  <th className="py-3.5 px-4 whitespace-nowrap text-right">Diện tích</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Loại căn hộ</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Chủ hộ &amp; Nhân khẩu</th>
                  <th className="py-3.5 px-4 whitespace-nowrap text-center">Trạng thái</th>
                  <th className="py-3.5 px-5 whitespace-nowrap text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {data.content.map((apt) => (
                  <tr key={apt.id} className="hover:bg-[#F0FDFA]/50 transition-colors">
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openDetailModal(apt.id)}
                        className="font-bold text-[#0D9488] hover:underline text-left"
                      >
                        {apt.code}
                      </button>
                      <p className="text-xs text-[#64748B] mt-0.5">{apt.name}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#0F172A] tabular-nums text-center whitespace-nowrap">
                      Tầng {apt.floor}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#0F172A] tabular-nums text-right whitespace-nowrap">
                      {apt.area} m²
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#334155] whitespace-nowrap">{apt.type}</td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs font-semibold text-[#0F172A]">{apt.ownerName || '—'}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
                        {apt.residentCount ?? 0} nhân khẩu
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <StatusBadge
                        status={apt.status}
                        label={APARTMENT_STATUS_LABELS[apt.status] || apt.status}
                      />
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openDetailModal(apt.id)}
                          title="Xem chi tiết"
                          aria-label={`Xem chi tiết căn hộ ${apt.code}`}
                          className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(apt)}
                          title="Chỉnh sửa căn hộ"
                          aria-label={`Chỉnh sửa căn hộ ${apt.code}`}
                          className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] transition"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(apt)}
                          title="Xóa căn hộ"
                          aria-label={`Xóa căn hộ ${apt.code}`}
                          className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={data.page}
            size={data.size}
            totalElements={data.totalElements}
            totalPages={data.totalPages}
            onPageChange={setPage}
          />
        </div>
      </StateContainer>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        title={editingApt ? `Cập nhật căn hộ ${editingApt.code}` : 'Thêm căn hộ mới'}
        subtitle="Nhập mã căn hộ, số tầng, diện tích và loại mặt bằng."
        onClose={() => setFormOpen(false)}
        maxWidth="max-w-[540px]"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Mã căn hộ <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                placeholder="VD: A105"
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488] uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Tên căn hộ</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="VD: Căn hộ A105"
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Tầng <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.floor}
                onChange={(e) => setForm((p) => ({ ...p, floor: e.target.value }))}
                placeholder="VD: 1"
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Diện tích (m²) <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="number"
                step="0.1"
                min="1"
                required
                value={form.area}
                onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
                placeholder="VD: 85.5"
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Loại căn hộ</label>
              <select
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                {APARTMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Trạng thái</label>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                <option value="ACTIVE">Đang sử dụng</option>
                <option value="INACTIVE">Chưa sử dụng</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              disabled={submitting}
              className="h-9 px-4 bg-white border border-[#E2E8F0] hover:bg-slate-50 text-xs font-medium text-[#0F172A] rounded-[8px]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 text-white text-xs font-semibold rounded-[8px]"
            >
              {submitting ? 'Đang lưu...' : editingApt ? 'Lưu cập nhật' : 'Tạo căn hộ'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        title="Xác nhận xóa căn hộ"
        description="Hệ thống sẽ kiểm tra cư dân, phương tiện và công nợ chưa thanh toán trước khi xóa hoặc ngừng sử dụng căn hộ."
        details={
          deleteTarget
            ? [
              { label: 'Mã căn hộ', value: deleteTarget.code },
              { label: 'Tên căn hộ', value: deleteTarget.name },
              { label: 'Chủ hộ hiện tại', value: deleteTarget.ownerName || '—' },
              { label: 'Số nhân khẩu', value: `${deleteTarget.residentCount ?? 0} người` },
            ]
            : []
        }
        confirmLabel="Xóa căn hộ"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      {/* 4-tab Detail Modal */}
      <Modal
        open={detailOpen}
        title={
          detailData?.apartment
            ? `Hồ sơ căn hộ ${detailData.apartment.code}`
            : 'Chi tiết căn hộ'
        }
        subtitle={detailData?.apartment?.name || ''}
        onClose={handleCloseDetail}
        maxWidth="max-w-[780px]"
      >
        {detailLoading ? (
          <div className="py-10 text-center text-xs text-[#64748B]">
            Đang tổng hợp dữ liệu căn hộ...
          </div>
        ) : detailData ? (
          <div className="space-y-4">
            {/* Tabs */}
            <div className="flex flex-wrap gap-1.5 border-b border-[#E2E8F0] pb-2.5">
              {DETAIL_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`h-8 px-3 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 transition ${active
                        ? 'bg-[#0D9488] text-white'
                        : 'bg-[#F8FAFC] text-[#475569] hover:bg-slate-100'
                      }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab 1: General */}
            {activeTab === 'general' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[#64748B] block">Mã căn hộ</span>
                  <span className="font-bold text-[#0F172A] mt-1 block">
                    {detailData.apartment.code}
                  </span>
                </div>
                <div className="p-3 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[#64748B] block">Tên căn hộ</span>
                  <span className="font-semibold text-[#0F172A] mt-1 block">
                    {detailData.apartment.name || detailData.apartment.unitNumber || `Căn hộ ${detailData.apartment.code}`}
                  </span>
                </div>
                <div className="p-3 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[#64748B] block">Trạng thái</span>
                  <div className="mt-1">
                    <StatusBadge
                      status={detailData.apartment.status}
                      label={
                        APARTMENT_STATUS_LABELS[detailData.apartment.status] ||
                        detailData.apartment.status
                      }
                    />
                  </div>
                </div>
                <div className="p-3 rounded-[8px] border border-[#E2E8F0]">
                  <span className="text-[#64748B] block">Tầng / Loại</span>
                  <span className="font-semibold text-[#0F172A] mt-1 block tabular-nums">
                    Tầng {detailData.apartment.floor} • {detailData.apartment.type}
                  </span>
                </div>
                <div className="p-3 rounded-[8px] border border-[#E2E8F0]">
                  <span className="text-[#64748B] block">Diện tích</span>
                  <span className="font-semibold text-[#0F172A] mt-1 block tabular-nums">
                    {detailData.apartment.area} m²
                  </span>
                </div>
                <div className="p-3 rounded-[8px] border border-[#E2E8F0]">
                  <span className="text-[#64748B] block">Chủ hộ / Nhân khẩu</span>
                  <span className="font-semibold text-[#0F172A] mt-1 block">
                    {detailData.apartment.ownerName || '—'} ({detailData.apartment.residentCount} người)
                  </span>
                </div>
              </div>
            )}

            {/* Tab 2: Residents */}
            {activeTab === 'residents' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#64748B]">
                    Danh sách nhân khẩu hiện đang cư trú tại căn hộ {detailData.apartment.code}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      handleCloseDetail();
                      navigate(`/residents?apartmentCode=${detailData.apartment.code}`);
                    }}
                    className="text-xs font-semibold text-[#0D9488] hover:underline"
                  >
                    Mở trang Cư dân →
                  </button>
                </div>

                {detailData.residents.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#64748B] border border-dashed border-[#E2E8F0] rounded-[10px]">
                    Căn hộ hiện chưa có nhân khẩu đang cư trú.
                  </div>
                ) : (
                  <div className="border border-[#E2E8F0] rounded-[10px] overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                        <tr>
                          <th className="py-2.5 px-3">Mã CD</th>
                          <th className="py-2.5 px-3">Họ tên</th>
                          <th className="py-2.5 px-3">Quan hệ</th>
                          <th className="py-2.5 px-3">CCCD / SĐT</th>
                          <th className="py-2.5 px-3">Trạng thái</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {detailData.residents.map((r) => (
                          <tr key={r.id}>
                            <td className="py-2.5 px-3 font-mono font-semibold tabular-nums">
                              {r.id}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-[#0F172A]">
                              {r.fullName}
                              <span className="block font-normal text-[#64748B]">
                                {r.gender ? `${r.gender} • ` : ''}{formatDate(r.dob || r.since)}
                              </span>
                            </td>
                            <td className="py-2.5 px-3">{r.relationship || r.relationToHead || '—'}</td>
                            <td className="py-2.5 px-3 tabular-nums">
                              {r.cccd || 'Chưa có dữ liệu'}
                              <span className="block text-[#64748B]">{r.phone || '—'}</span>
                            </td>
                            <td className="py-2.5 px-3">
                              <StatusBadge
                                status={r.status}
                                label={RESIDENT_STATUS_LABELS[r.status] || (r.status === 'CURRENT' ? 'Đang cư trú' : r.status || '—')}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Vehicles */}
            {activeTab === 'vehicles' && (
              <div className="space-y-3">
                {detailData.vehicles.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#64748B] border border-dashed border-[#E2E8F0] rounded-[10px]">
                    API căn hộ hiện chưa cung cấp dữ liệu phương tiện.
                  </div>
                ) : (
                  <div className="border border-[#E2E8F0] rounded-[10px] overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                        <tr>
                          <th className="py-2.5 px-3">Mã xe</th>
                          <th className="py-2.5 px-3">Loại phương tiện</th>
                          <th className="py-2.5 px-3">Biển số</th>
                          <th className="py-2.5 px-3">Chủ xe</th>
                          <th className="py-2.5 px-3">Trạng thái</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {detailData.vehicles.map((v) => (
                          <tr key={v.id}>
                            <td className="py-2.5 px-3 font-mono font-semibold tabular-nums">
                              {v.id}
                            </td>
                            <td className="py-2.5 px-3">
                              {VEHICLE_TYPE_LABELS[v.type] || v.type}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-[#0F172A]">
                              {v.licensePlate || 'Không có'}
                            </td>
                            <td className="py-2.5 px-3">{v.ownerName || '—'}</td>
                            <td className="py-2.5 px-3">
                              <StatusBadge status={v.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Tab 4: Finance & Payments */}
            {activeTab === 'finance' && detailData.finance.unavailable ? (
              <div className="p-6 text-center text-xs text-[#64748B] border border-dashed border-[#E2E8F0] rounded-[10px]">
                API chi tiết căn hộ hiện chưa cung cấp dữ liệu khoản thu và lịch sử thanh toán.
              </div>
            ) : activeTab === 'finance' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0]">
                    <span className="text-[11px] text-[#64748B] block">Tổng phải thu</span>
                    <span className="text-sm font-bold text-[#0F172A] tabular-nums mt-0.5 block">
                      {formatVND(detailData.finance.totalDue)}
                    </span>
                  </div>
                  <div className="p-3 rounded-[10px] bg-[#ECFDF5] border border-emerald-200">
                    <span className="text-[11px] text-[#047857] block">Đã thanh toán</span>
                    <span className="text-sm font-bold text-[#059669] tabular-nums mt-0.5 block">
                      {formatVND(detailData.finance.totalPaid)}
                    </span>
                  </div>
                  <div className="p-3 rounded-[10px] bg-[#FEF2F2] border border-red-200">
                    <span className="text-[11px] text-[#B91C1C] block">Còn nợ</span>
                    <span className="text-sm font-bold text-[#DC2626] tabular-nums mt-0.5 block">
                      {formatVND(detailData.finance.totalRemaining)}
                    </span>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-[#0F172A] mb-2">
                    Các khoản phí &amp; công nợ ({detailData.finance.fees.length})
                  </h4>
                  {detailData.finance.fees.length === 0 ? (
                    <p className="text-xs text-[#64748B]">Chưa có khoản phí nào phát sinh.</p>
                  ) : (
                    <div className="border border-[#E2E8F0] rounded-[10px] overflow-hidden max-h-48 overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                          <tr>
                            <th className="py-2 px-3">Khoản thu</th>
                            <th className="py-2 px-3">Kỳ</th>
                            <th className="py-2 px-3 text-right">Phải đóng</th>
                            <th className="py-2 px-3 text-right">Còn lại</th>
                            <th className="py-2 px-3">Trạng thái</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {detailData.finance.fees.map((f) => (
                            <tr key={f.id}>
                              <td className="py-2 px-3 font-medium text-[#0F172A]">{f.name}</td>
                              <td className="py-2 px-3 text-[#64748B]">{f.period}</td>
                              <td className="py-2 px-3 text-right tabular-nums">
                                {formatVND(f.amountDue)}
                              </td>
                              <td className="py-2 px-3 text-right font-semibold text-[#DC2626] tabular-nums">
                                {formatVND(f.remainingAmount)}
                              </td>
                              <td className="py-2 px-3">
                                <StatusBadge status={f.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="text-xs font-bold text-[#0F172A] mb-2">
                    Lịch sử phiếu thu ({detailData.finance.paymentHistory.length})
                  </h4>
                  {detailData.finance.paymentHistory.length === 0 ? (
                    <p className="text-xs text-[#64748B]">Chưa có giao dịch thanh toán nào.</p>
                  ) : (
                    <div className="border border-[#E2E8F0] rounded-[10px] overflow-hidden max-h-44 overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                          <tr>
                            <th className="py-2 px-3">Mã phiếu</th>
                            <th className="py-2 px-3">Khoản thu</th>
                            <th className="py-2 px-3">Phương thức</th>
                            <th className="py-2 px-3 text-right">Số tiền</th>
                            <th className="py-2 px-3">Thời gian</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {detailData.finance.paymentHistory.map((p) => (
                            <tr key={p.id}>
                              <td className="py-2 px-3 font-mono font-semibold tabular-nums">
                                {p.id}
                              </td>
                              <td className="py-2 px-3">{p.feeName}</td>
                              <td className="py-2 px-3">
                                {PAYMENT_METHOD_LABELS[p.method] || p.method}
                              </td>
                              <td className="py-2 px-3 text-right font-semibold text-[#059669] tabular-nums">
                                {formatVND(p.amount)}
                              </td>
                              <td className="py-2 px-3 text-[#64748B] tabular-nums">
                                {formatDateTime(p.paidAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={handleCloseDetail}
                className="h-9 px-4 bg-white border border-[#E2E8F0] hover:bg-slate-50 text-xs font-medium text-[#0F172A] rounded-[8px]"
              >
                Đóng
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
