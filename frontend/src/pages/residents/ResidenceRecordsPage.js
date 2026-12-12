import React, { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  Eye,
  FileCheck2,
  Pencil,
  Plus,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { residentService } from '../../services/residentService';
import { formatDate, formatDateTime, RESIDENCE_TYPE_LABELS } from '../../utils/formatters';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import ResetFilterButton from '../../components/common/ResetFilterButton';
import StateContainer from '../../components/common/StateContainer';
import StatusBadge from '../../components/common/StatusBadge';

const PAGE_SIZE = 10;

const getToday = () => new Date().toISOString().slice(0, 10);

const INITIAL_FORM = {
  residentId: '',
  type: 'TEMPORARY_RESIDENCE',
  startDate: getToday(),
  endDate: '',
  reason: '',
};

export default function ResidenceRecordsPage() {
  const { showToast } = useApp();

  const [keyword, setKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);

  const [residents, setResidents] = useState([]);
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
  const [editingRecord, setEditingRecord] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailRecord, setDetailRecord] = useState(null);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadResidents = useCallback(async () => {
    try {
      const res = await residentService.listResidents({ page: 0, size: 300 });

      const pageData = res?.data ?? res;
      const residentList = Array.isArray(pageData?.content) ? pageData.content : [];
      setResidents(residentList.filter((r) => r.status !== 'CHUYEN_DI'));
    } catch {
      // Secondary options
    }
  }, []);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await residentService.listResidenceRecords({
        keyword,
        type: typeFilter,
        status: statusFilter,
        page,
        size: PAGE_SIZE,
      });

      const pageData = res?.data ?? res;
      if (!pageData || !Array.isArray(pageData.content)) {
        throw new Error('Dữ liệu hồ sơ tạm trú, tạm vắng không đúng định dạng.');
      }

      setData(pageData); // res -> pageData
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách hồ sơ tạm trú, tạm vắng.');
    } finally {
      setLoading(false);
    }
  }, [keyword, typeFilter, statusFilter, page]);

  useEffect(() => {
    loadResidents();
  }, [loadResidents]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleResetFilters = () => {
    setKeyword('');
    setTypeFilter('');
    setStatusFilter('');
    setPage(0);
  };

  const openCreateModal = () => {
    setEditingRecord(null);
    setForm({
      ...INITIAL_FORM,
      residentId: residents[0]?.id || '',
      startDate: getToday(),
    });
    setFormOpen(true);
  };

  const openEditModal = (rec) => {
    setEditingRecord(rec);
    setForm({
      residentId: rec.residentId,
      type: rec.type,
      startDate: rec.startDate || '',
      endDate: rec.endDate || '',
      reason: rec.reason || '',
    });
    setFormOpen(true);
  };

  const openDetailModal = async (rec) => {
    setDetailRecord(rec);
    setDetailOpen(true);
    try {
      const fresh = await residentService.getResidenceRecordDetail(rec.id);
      setDetailRecord(fresh);
    } catch {
      // Keep snapshot if detail fetch fails
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.residentId) {
      showToast('Vui lòng chọn cư dân khai báo.', 'error');
      return;
    }
    if (!form.startDate || !form.endDate) {
      showToast('Vui lòng nhập đầy đủ ngày bắt đầu và ngày kết thúc.', 'error');
      return;
    }
    if (form.startDate > form.endDate) {
      showToast('Ngày bắt đầu không được lớn hơn ngày kết thúc.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (editingRecord) {
        await residentService.updateResidenceRecord(editingRecord.id, {
          type: form.type,
          startDate: form.startDate,
          endDate: form.endDate,
          reason: form.reason,
        });
        showToast(`Đã cập nhật hồ sơ ${editingRecord.id}.`);
      } else {
        await residentService.createResidenceRecord(form);
        showToast('Đã khai báo hồ sơ tạm trú / tạm vắng thành công.');
      }
      setFormOpen(false);
      fetchRecords();
    } catch (err) {
      showToast(err.message || 'Không thể lưu hồ sơ tạm trú, tạm vắng.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await residentService.cancelResidenceRecord(cancelTarget.id);
      showToast(`Đã hủy hồ sơ ${cancelTarget.id}.`);
      setCancelTarget(null);
      fetchRecords();
    } catch (err) {
      showToast(err.message || 'Không thể hủy hồ sơ.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const hasFilters = Boolean(keyword || typeFilter || statusFilter);

  return (
    <div className="space-y-5">
      {/* Header & Filter Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-[#0D9488]" />
              Quản lý tạm trú &amp; tạm vắng
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Khai báo, theo dõi thời hạn hiệu lực và hủy hồ sơ tạm trú, tạm vắng của cư dân.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold rounded-[8px] flex items-center justify-center gap-1.5 transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Khai báo hồ sơ mới</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-1">
          <div className="lg:col-span-5 relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(0);
              }}
              placeholder="Tìm theo mã hồ sơ, tên cư dân, căn hộ..."
              className="w-full h-9 pl-9 pr-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] focus:bg-white focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(0);
              }}
              className="w-full h-9 px-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] focus:bg-white focus:outline-none focus:border-[#0D9488]"
            >
              <option value="">Tất cả loại hồ sơ</option>
              <option value="TEMPORARY_RESIDENCE">Tạm trú</option>
              <option value="TEMPORARY_ABSENCE">Tạm vắng</option>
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
              <option value="ACTIVE">Đang hiệu lực</option>
              <option value="EXPIRED">Hết hạn</option>
              <option value="CANCELLED">Đã hủy</option>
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
        //isEmpty={data.content.length === 0}
        isEmpty={!loading && (data.content?.length ?? 0) === 0}
        emptyTitle="Chưa có hồ sơ tạm trú, tạm vắng"
        emptyDescription="Không tìm thấy hồ sơ nào khớp với bộ lọc hiện tại."
        onRetry={fetchRecords}
        onResetEmpty={hasFilters ? handleResetFilters : undefined}
      >
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3.5 px-5 whitespace-nowrap">Mã hồ sơ</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Cư dân &amp; Căn hộ</th>
                  <th className="py-3.5 px-4 whitespace-nowrap text-center">Loại khai báo</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Thời hạn</th>
                  <th className="py-3.5 px-4 whitespace-nowrap text-center">Trạng thái</th>
                  <th className="py-3.5 px-5 whitespace-nowrap text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {data.content.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#F0FDFA]/50 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {rec.id}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs font-semibold text-[#0F172A]">{rec.residentName}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
                        {rec.residentId} • Căn hộ{' '}
                        <span className="font-semibold text-[#0D9488]">{rec.apartmentCode}</span>
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <StatusBadge
                        status={rec.type}
                        label={RESIDENCE_TYPE_LABELS[rec.type] || rec.type}
                      />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#334155] tabular-nums whitespace-nowrap">
                      Từ {formatDate(rec.startDate)} đến {formatDate(rec.endDate)}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <StatusBadge status={rec.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openDetailModal(rec)}
                          title="Xem chi tiết"
                          aria-label={`Xem chi tiết hồ sơ ${rec.id}`}
                          className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {rec.status !== 'CANCELLED' && (
                          <button
                            type="button"
                            onClick={() => openEditModal(rec)}
                            title="Chỉnh sửa hồ sơ"
                            aria-label={`Chỉnh sửa hồ sơ ${rec.id}`}
                            className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] transition"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        {rec.status === 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(rec)}
                            title="Hủy hồ sơ"
                            aria-label={`Hủy hồ sơ ${rec.id}`}
                            className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition"
                          >
                            <Ban className="w-4 h-4" />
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
        title={
          editingRecord
            ? `Cập nhật hồ sơ ${editingRecord.id}`
            : 'Khai báo tạm trú / tạm vắng'
        }
        subtitle="Chọn cư dân, loại hồ sơ và khoảng thời gian hiệu lực hợp lệ."
        onClose={() => setFormOpen(false)}
        maxWidth="max-w-[540px]"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1">
              Cư dân khai báo <span className="text-[#DC2626]">*</span>
            </label>
            <select
              required
              disabled={Boolean(editingRecord)}
              value={form.residentId}
              onChange={(e) => setForm((p) => ({ ...p, residentId: e.target.value }))}
              className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] disabled:bg-[#F8FAFC] focus:outline-none focus:border-[#0D9488]"
            >
              <option value="">-- Chọn cư dân --</option>
              {residents.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.fullName} ({r.id} • Căn hộ {r.apartmentCode})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1">
              Loại hình khai báo <span className="text-[#DC2626]">*</span>
            </label>
            <select
              disabled={Boolean(editingRecord)}
              value={form.type}
              onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
              className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
            >
              <option value="TEMPORARY_RESIDENCE">Tạm trú</option>
              <option value="TEMPORARY_ABSENCE">Tạm vắng</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Ngày bắt đầu <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Ngày kết thúc <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1">
              Lý do khai báo
            </label>
            <textarea
              rows={3}
              value={form.reason}
              onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
              placeholder="VD: Công tác dài ngày tại TP.HCM / Người thân đến lưu trú..."
              className="w-full p-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
            />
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
              {submitting ? 'Đang lưu...' : editingRecord ? 'Lưu thay đổi' : 'Xác nhận khai báo'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={detailOpen}
        title="Chi tiết hồ sơ tạm trú / tạm vắng"
        subtitle={detailRecord ? `Mã hồ sơ ${detailRecord.id}` : ''}
        onClose={() => setDetailOpen(false)}
        maxWidth="max-w-[520px]"
      >
        {detailRecord && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-[#0F172A]">{detailRecord.residentName}</p>
                <p className="text-[#64748B] mt-0.5 tabular-nums">
                  {detailRecord.residentId} • Căn hộ {detailRecord.apartmentCode}
                </p>
              </div>
              <StatusBadge status={detailRecord.status} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-[8px] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Loại hình</span>
                <div className="mt-1">
                  <StatusBadge
                    status={detailRecord.type}
                    label={RESIDENCE_TYPE_LABELS[detailRecord.type] || detailRecord.type}
                  />
                </div>
              </div>
              <div className="p-3 rounded-[8px] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Ngày tạo hồ sơ</span>
                <span className="font-semibold text-[#0F172A] mt-1 block tabular-nums">
                  {formatDateTime(detailRecord.createdAt)}
                </span>
              </div>
              <div className="p-3 rounded-[8px] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Từ ngày</span>
                <span className="font-semibold text-[#0F172A] mt-1 block tabular-nums">
                  {formatDate(detailRecord.startDate)}
                </span>
              </div>
              <div className="p-3 rounded-[8px] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Đến ngày</span>
                <span className="font-semibold text-[#0F172A] mt-1 block tabular-nums">
                  {formatDate(detailRecord.endDate)}
                </span>
              </div>
              <div className="col-span-2 p-3 rounded-[8px] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Lý do</span>
                <span className="font-medium text-[#0F172A] mt-1 block">
                  {detailRecord.reason || '—'}
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setDetailOpen(false)}
                className="h-9 px-4 bg-white border border-[#E2E8F0] hover:bg-slate-50 text-xs font-medium text-[#0F172A] rounded-[8px]"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Confirm */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        danger
        title="Hủy hồ sơ tạm trú / tạm vắng"
        description="Hồ sơ sau khi hủy sẽ chuyển sang trạng thái Đã hủy và không còn hiệu lực."
        details={
          cancelTarget
            ? [
              { label: 'Mã hồ sơ', value: cancelTarget.id },
              { label: 'Cư dân', value: `${cancelTarget.residentName} (${cancelTarget.apartmentCode})` },
              {
                label: 'Loại hồ sơ',
                value: RESIDENCE_TYPE_LABELS[cancelTarget.type] || cancelTarget.type,
              },
              {
                label: 'Thời hạn',
                value: `${formatDate(cancelTarget.startDate)} - ${formatDate(cancelTarget.endDate)}`,
              },
            ]
            : []
        }
        confirmLabel="Xác nhận hủy hồ sơ"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  );
}
