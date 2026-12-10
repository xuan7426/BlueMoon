import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Info, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { feeService, isParkingVehicleFee } from '../../services/feeService';
import { vehicleParkingService } from '../../services/vehicleParkingService';
import {
  BILLING_CYCLE_LABELS,
  CALCULATION_METHOD_LABELS,
  formatDate,
  formatVND,
  VEHICLE_DEFAULT_RATES,
} from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import StateContainer from '../../components/common/StateContainer';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const PAGE_SIZE = 10;

const EMPTY_FORM = {
  name: '',
  category: 'Phí bắt buộc',
  description: '',
  unitPrice: '',
  unit: '',
  calculationMethod: 'BY_AREA',
  billingCycle: 'MONTHLY',
  effectiveFrom: '',
  status: 'ACTIVE',
};

export default function FeeCatalogPage() {
  const { showToast } = useApp();

  const [fees, setFees] = useState([]);
  const [pagination, setPagination] = useState({ page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ keyword: '', status: '', calculationMethod: '', page: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingFee, setEditingFee] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [detailFee, setDetailFee] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [parkingRates, setParkingRates] = useState({ ...VEHICLE_DEFAULT_RATES });

  const loadParkingRates = useCallback(async () => {
    const rates = await vehicleParkingService.getParkingRates();
    if (rates) setParkingRates(rates);
  }, []);

  useEffect(() => {
    loadParkingRates();
    const handler = () => {
      loadParkingRates();
    };
    window.addEventListener('bluemoon:parking-rates-changed', handler);
    return () => window.removeEventListener('bluemoon:parking-rates-changed', handler);
  }, [loadParkingRates]);

  const loadFees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await feeService.listFees({
        keyword: filters.keyword,
        status: filters.status,
        calculationMethod: filters.calculationMethod,
        page: filters.page,
        size: PAGE_SIZE,
      });
      setFees(res.content || []);
      setPagination({
        page: res.page || 0,
        size: res.size || PAGE_SIZE,
        totalElements: res.totalElements || 0,
        totalPages: res.totalPages || 1,
      });
    } catch (err) {
      setError(err.message || 'Không thể tải danh mục khoản thu.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadFees();
  }, [loadFees]);

  const openCreateModal = () => {
    setEditingFee(null);
    setFormData({
      ...EMPTY_FORM,
      effectiveFrom: new Date().toISOString().slice(0, 10),
    });
    setFormError('');
    setFormModalOpen(true);
  };

  const openEditModal = async (fee) => {
    try {
      const detail = await feeService.getFeeDetail(fee.id);
      setEditingFee(detail);
      setFormData({
        name: detail.name,
        category: detail.category,
        description: detail.description || '',
        unitPrice: String(detail.unitPrice),
        unit: detail.unit,
        calculationMethod: detail.calculationMethod,
        billingCycle: detail.billingCycle,
        effectiveFrom: detail.effectiveFrom,
        status: detail.status,
      });
      setFormError('');
      setFormModalOpen(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openDetailModal = async (fee) => {
    try {
      const detail = await feeService.getFeeDetail(fee.id);
      setDetailFee(detail);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const isSpecialParking =
    formData.category === 'Phí gửi xe' &&
    (formData.calculationMethod === 'BY_VEHICLE' || /phương tiện|xe/i.test(formData.unit));

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.name.trim() || !formData.unit.trim() || (!isSpecialParking && formData.unitPrice === '')) {
      setFormError('Vui lòng nhập đầy đủ Tên khoản thu, Đơn giá và Đơn vị tính.');
      return;
    }
    if (!isSpecialParking && Number(formData.unitPrice) < 0) {
      setFormError('Đơn giá không được âm.');
      return;
    }

    const payload = {
      ...formData,
      name: formData.name.trim(),
      unitPrice: isSpecialParking ? parkingRates.MOTORBIKE : Number(formData.unitPrice),
      useParkingRates: isSpecialParking,
      vehicleRates: isSpecialParking ? { ...parkingRates } : null,
    };

    setSubmitting(true);
    try {
      if (editingFee) {
        await feeService.updateFee(editingFee.id, payload);
        showToast(`Đã cập nhật khoản thu ${editingFee.id} thành công!`);
        setFormModalOpen(false);
        loadFees();
      } else {
        await feeService.createFee(payload);
        showToast('Đã tạo danh mục khoản thu mới thành công!');
        setFormModalOpen(false);
        if (filters.page !== 0) {
          setFilters((f) => ({ ...f, page: 0 }));
        } else {
          loadFees();
        }
      }
    } catch (err) {
      setFormError(err.message || 'Không thể lưu khoản thu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      const res = await feeService.deleteFee(deleteTarget.id);
      showToast(res?.message || 'Đã xử lý khoản thu.', res?.action === 'DEACTIVATED' ? 'info' : 'success');
      setDeleteTarget(null);
      loadFees();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Quản lý danh mục khoản thu</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Thiết lập đơn giá, phương pháp tính, chu kỳ và thời điểm hiệu lực khoản thu
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="h-10 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium rounded-[8px] flex items-center gap-2 transition self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo khoản thu</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.keyword}
            onChange={(e) => setFilters((f) => ({ ...f, keyword: e.target.value, page: 0 }))}
            placeholder="Tìm mã khoản thu, tên khoản thu, phân loại..."
            className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
          />
        </div>
        <select
          value={filters.calculationMethod}
          onChange={(e) => setFilters((f) => ({ ...f, calculationMethod: e.target.value, page: 0 }))}
          className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] text-[#0F172A] focus:outline-none focus:border-[#0D9488]"
        >
          <option value="">Tất cả cách tính</option>
          <option value="BY_AREA">Theo diện tích (BY_AREA)</option>
          <option value="BY_VEHICLE">Theo phương tiện (BY_VEHICLE)</option>
          <option value="BY_NOTIFICATION">Theo thông báo (BY_NOTIFICATION)</option>
          <option value="FIXED_AMOUNT">Cố định (FIXED_AMOUNT)</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 0 }))}
          className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] text-[#0F172A] focus:outline-none focus:border-[#0D9488]"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang áp dụng (ACTIVE)</option>
          <option value="INACTIVE">Ngừng áp dụng (INACTIVE)</option>
        </select>
        <button
          type="button"
          onClick={() => setFilters({ keyword: '', status: '', calculationMethod: '', page: 0 })}
          className="h-9 px-3.5 text-sm font-medium text-[#475569] bg-white border border-[#E2E8F0] hover:bg-slate-50 rounded-[8px] transition"
        >
          Đặt lại
        </button>
      </div>

      {/* Table */}
      <StateContainer
        loading={loading}
        error={error}
        isEmpty={fees.length === 0}
        emptyTitle="Chưa có khoản thu nào"
        emptyDescription="Chưa có khoản thu phù hợp với điều kiện lọc."
        onRetry={loadFees}
        onResetEmpty={() => setFilters({ keyword: '', status: '', calculationMethod: '', page: 0 })}
      >
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3.5 px-5">Mã KT</th>
                  <th className="py-3.5 px-4">Tên khoản thu</th>
                  <th className="py-3.5 px-4">Loại khoản thu</th>
                  <th className="py-3.5 px-4 text-right">Đơn giá</th>
                  <th className="py-3.5 px-4">Đơn vị tính</th>
                  <th className="py-3.5 px-4">Cách tính</th>
                  <th className="py-3.5 px-4">Chu kỳ</th>
                  <th className="py-3.5 px-4">Ngày áp dụng</th>
                  <th className="py-3.5 px-4 text-center">Trạng thái</th>
                  <th className="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {fees.map((fee) => (
                  <tr key={fee.id} className="hover:bg-[#F0FDFA]/50 transition">
                    <td className="py-3.5 px-5 font-semibold text-[#0F172A] tabular-nums">{fee.id}</td>
                    <td className="py-3.5 px-4 font-medium text-[#0F172A]">{fee.name}</td>
                    <td className="py-3.5 px-4 text-[#475569]">{fee.category}</td>
                    <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-[#0D9488]">
                      {isParkingVehicleFee(fee) ? (
                        <div className="text-right">
                          <div>Theo từng loại xe</div>
                          <div className="text-[11px] font-normal text-[#64748B]">
                            Đạp {formatVND((fee.vehicleRates || parkingRates).BIKE)} • Máy{' '}
                            {formatVND((fee.vehicleRates || parkingRates).MOTORBIKE)} • Ô tô{' '}
                            {formatVND((fee.vehicleRates || parkingRates).CAR)}
                          </div>
                        </div>
                      ) : (
                        formatVND(fee.unitPrice)
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569]">{fee.unit}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[#475569] text-xs font-medium">
                        {fee.calculationMethod}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#475569]">
                      {BILLING_CYCLE_LABELS[fee.billingCycle] || fee.billingCycle}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-[#475569]">{formatDate(fee.effectiveFrom)}</td>
                    <td className="py-3.5 px-4 text-center">
                      <StatusBadge status={fee.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetailModal(fee)}
                          title="Xem chi tiết"
                          className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(fee)}
                          title="Chỉnh sửa"
                          className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] transition"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(fee)}
                          title="Xóa / Ngừng áp dụng"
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
            page={pagination.page}
            size={pagination.size}
            totalElements={pagination.totalElements}
            totalPages={pagination.totalPages}
            onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
          />
        </div>
      </StateContainer>

      {/* Modal Create / Edit (UC20 & UC21) */}
      <Modal
        open={formModalOpen}
        title={editingFee ? `Cập nhật khoản thu ${editingFee.id}` : 'Tạo danh mục khoản thu mới'}
        maxWidth="max-w-[560px]"
        onClose={() => setFormModalOpen(false)}
      >
        <form onSubmit={handleSubmitForm} className="space-y-4">
          {editingFee && (
            <div className="p-3 rounded-[8px] bg-[#F0FDFA] border border-[#CCFBF1] flex items-start gap-2 text-xs text-[#0F766E]">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Lưu ý nghiệp vụ: Thay đổi đơn giá sẽ áp dụng theo ngày hiệu lực mới, không làm thay đổi ngược số tiền đã lập ở các kỳ trước.
              </span>
            </div>
          )}

          {formError && (
            <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-red-200 text-xs text-[#DC2626]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Tên khoản thu <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData((d) => ({ ...d, name: e.target.value }))}
                placeholder="VD: Phí quản lý vận hành chung cư"
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Loại khoản thu</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData((d) => ({ ...d, category: e.target.value }))}
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] bg-white focus:outline-none focus:border-[#0D9488]"
              >
                <option value="Phí bắt buộc">Phí bắt buộc</option>
                <option value="Phí dịch vụ">Phí dịch vụ</option>
                <option value="Phí gửi xe">Phí gửi xe</option>
                <option value="Phí theo đợt">Phí theo đợt</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Phương pháp tính</label>
              <select
                value={formData.calculationMethod}
                onChange={(e) => setFormData((d) => ({ ...d, calculationMethod: e.target.value }))}
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] bg-white focus:outline-none focus:border-[#0D9488]"
              >
                <option value="BY_AREA">BY_AREA (Theo m²)</option>
                <option value="BY_VEHICLE">BY_VEHICLE (Theo phương tiện)</option>
                <option value="BY_NOTIFICATION">BY_NOTIFICATION (Theo thông báo)</option>
                <option value="FIXED_AMOUNT">FIXED_AMOUNT (Số tiền cố định)</option>
              </select>
            </div>

            {isSpecialParking ? (
              <div className="sm:col-span-2 p-3.5 rounded-[10px] bg-[#F0FDFA] border border-[#CCFBF1] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0F766E]">
                    Đơn giá đặc biệt theo từng loại xe
                  </span>
                  <span className="text-[11px] text-[#0D9488] font-medium">
                    Đồng bộ từ Lập phí gửi xe tháng
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2.5 text-xs">
                  <div className="bg-white border border-[#CCFBF1] rounded-[8px] p-2.5">
                    <span className="text-[#64748B] block">Xe đạp</span>
                    <span className="font-semibold text-[#0F172A] tabular-nums mt-0.5 block">
                      {formatVND(parkingRates.BIKE)}
                    </span>
                  </div>
                  <div className="bg-white border border-[#CCFBF1] rounded-[8px] p-2.5">
                    <span className="text-[#64748B] block">Xe máy</span>
                    <span className="font-semibold text-[#0F172A] tabular-nums mt-0.5 block">
                      {formatVND(parkingRates.MOTORBIKE)}
                    </span>
                  </div>
                  <div className="bg-white border border-[#CCFBF1] rounded-[8px] p-2.5">
                    <span className="text-[#64748B] block">Ô tô</span>
                    <span className="font-semibold text-[#0F172A] tabular-nums mt-0.5 block">
                      {formatVND(parkingRates.CAR)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">
                  Đơn giá (VNĐ) <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={formData.unitPrice}
                  onChange={(e) => setFormData((d) => ({ ...d, unitPrice: e.target.value }))}
                  placeholder="VD: 7000"
                  className="w-full h-9 px-3 text-sm tabular-nums border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                />
              </div>
            )}

            <div className={isSpecialParking ? 'sm:col-span-2' : ''}>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Đơn vị tính <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.unit}
                onChange={(e) => setFormData((d) => ({ ...d, unit: e.target.value }))}
                placeholder="VD: m², hộ, phương tiện..."
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Chu kỳ thu</label>
              <select
                value={formData.billingCycle}
                onChange={(e) => setFormData((d) => ({ ...d, billingCycle: e.target.value }))}
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] bg-white focus:outline-none focus:border-[#0D9488]"
              >
                <option value="MONTHLY">Hàng tháng</option>
                <option value="QUARTERLY">Hàng quý</option>
                <option value="YEARLY">Hàng năm</option>
                <option value="ONE_TIME">Theo đợt</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Ngày bắt đầu áp dụng</label>
              <input
                type="date"
                value={formData.effectiveFrom}
                onChange={(e) => setFormData((d) => ({ ...d, effectiveFrom: e.target.value }))}
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Trạng thái</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData((d) => ({ ...d, status: e.target.value }))}
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] bg-white focus:outline-none focus:border-[#0D9488]"
              >
                <option value="ACTIVE">ACTIVE (Áp dụng)</option>
                <option value="INACTIVE">INACTIVE (Ngừng áp dụng)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Mô tả chi tiết</label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData((d) => ({ ...d, description: e.target.value }))}
                placeholder="Mô tả căn cứ và phạm vi áp dụng khoản thu..."
                className="w-full p-2.5 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFormModalOpen(false)}
              className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium rounded-[8px] disabled:opacity-60"
            >
              {submitting ? 'Đang lưu...' : 'Lưu khoản thu'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Detail */}
      <Modal open={Boolean(detailFee)} title={`Chi tiết khoản thu ${detailFee?.id || ''}`} onClose={() => setDetailFee(null)}>
        {detailFee && (
          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
              <div className="flex justify-between gap-4">
                <span className="text-[#64748B]">Tên khoản thu:</span>
                <span className="font-semibold text-[#0F172A] text-right">{detailFee.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Phân loại:</span>
                <span className="text-[#0F172A]">{detailFee.category}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#64748B]">Đơn giá / Đơn vị:</span>
                {isParkingVehicleFee(detailFee) ? (
                  <span className="font-semibold text-[#0D9488] tabular-nums text-right">
                    Xe đạp {formatVND((detailFee.vehicleRates || parkingRates).BIKE)} • Xe máy{' '}
                    {formatVND((detailFee.vehicleRates || parkingRates).MOTORBIKE)} • Ô tô{' '}
                    {formatVND((detailFee.vehicleRates || parkingRates).CAR)} / {detailFee.unit}
                  </span>
                ) : (
                  <span className="font-semibold text-[#0D9488] tabular-nums">
                    {formatVND(detailFee.unitPrice)} / {detailFee.unit}
                  </span>
                )}
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Phương pháp tính:</span>
                <span className="text-[#0F172A]">{CALCULATION_METHOD_LABELS[detailFee.calculationMethod]}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Chu kỳ & Hiệu lực:</span>
                <span className="text-[#0F172A]">
                  {BILLING_CYCLE_LABELS[detailFee.billingCycle]} • Từ {formatDate(detailFee.effectiveFrom)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#64748B]">Trạng thái:</span>
                <StatusBadge status={detailFee.status} />
              </div>
            </div>
            {detailFee.description && (
              <p className="p-3 rounded-[8px] border border-[#E2E8F0] text-sm text-[#475569]">{detailFee.description}</p>
            )}
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setDetailFee(null)}
                className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm Delete (UC22) */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa / ngừng áp dụng khoản thu"
        description={
          deleteTarget?.hasFinancialRecords
            ? 'Khoản thu này đã phát sinh dữ liệu kỳ thu / công nợ nên hệ thống sẽ chuyển trạng thái sang INACTIVE (ngừng áp dụng) để giữ dấu vết tài chính.'
            : 'Bạn có chắc chắn muốn xóa khoản thu này khỏi danh mục?'
        }
        details={
          deleteTarget
            ? [
              { label: 'Mã khoản thu', value: deleteTarget.id },
              { label: 'Tên khoản thu', value: deleteTarget.name },
              { label: 'Trạng thái hiện tại', value: deleteTarget.status },
            ]
            : []
        }
        confirmLabel={deleteTarget?.hasFinancialRecords ? 'Chuyển INACTIVE' : 'Xác nhận xóa'}
        danger
        loading={submitting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
