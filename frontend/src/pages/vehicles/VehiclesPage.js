import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Pencil, Plus, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { vehicleParkingService } from '../../services/vehicleParkingService';
import { formatDate, formatVND, VEHICLE_DEFAULT_RATES, VEHICLE_TYPE_LABELS } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import StateContainer from '../../components/common/StateContainer';
import Modal from '../../components/common/Modal';

const PAGE_SIZE = 10;

const EMPTY_FORM = {
  licensePlate: '',
  vehicleType: 'MOTORBIKE',
  brand: '',
  color: '',
  apartmentCode: '',
  ownerId: '',
  registeredDate: '',
  status: 'ACTIVE',
};

export default function VehiclesPage() {
  const { showToast } = useApp();
  const [searchParams] = useSearchParams();

  const [vehicles, setVehicles] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [residents, setResidents] = useState([]);
  const [pagination, setPagination] = useState({ page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 1 });
  const [filters, setFilters] = useState({
    keyword: searchParams.get('q') || '',
    vehicleType: '',
    status: '',
    page: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [detailVehicle, setDetailVehicle] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [vehRes, lookup] = await Promise.all([
        vehicleParkingService.listVehicles({ ...filters, size: PAGE_SIZE }),
        vehicleParkingService.getApartmentsAndResidents(),
      ]);
      setVehicles(vehRes.content || []);
      setPagination({
        page: vehRes.page || 0,
        size: vehRes.size || PAGE_SIZE,
        totalElements: vehRes.totalElements || 0,
        totalPages: vehRes.totalPages || 1,
      });
      setApartments(lookup.apartments || []);
      setResidents(lookup.residents || []);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách phương tiện.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    const defaultApt = apartments[0]?.code || 'A101';
    const matchingRes = residents.find((r) => r.apartmentCode === defaultApt) || residents[0];
    setEditingVehicle(null);
    setFormData({
      ...EMPTY_FORM,
      apartmentCode: defaultApt,
      ownerId: matchingRes?.id || '',
      registeredDate: new Date().toISOString().slice(0, 10),
    });
    setFormError('');
    setFormModalOpen(true);
  };

  const openEditModal = async (vehicle) => {
    try {
      const detail = await vehicleParkingService.getVehicleDetail(vehicle.id);
      setEditingVehicle(detail);
      setFormData({
        licensePlate: detail.licensePlate,
        vehicleType: detail.vehicleType,
        brand: detail.brand,
        color: detail.color,
        apartmentCode: detail.apartmentCode,
        ownerId: detail.ownerId,
        registeredDate: detail.registeredDate,
        status: detail.status,
      });
      setFormError('');
      setFormModalOpen(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openDetailModal = async (vehicle) => {
    try {
      const detail = await vehicleParkingService.getVehicleDetail(vehicle.id);
      setDetailVehicle(detail);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleApartmentChange = (aptCode) => {
    const firstRes = residents.find((r) => r.apartmentCode === aptCode);
    setFormData((d) => ({
      ...d,
      apartmentCode: aptCode,
      ownerId: firstRes ? firstRes.id : d.ownerId,
    }));
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.licensePlate.trim() || !formData.apartmentCode) {
      setFormError('Vui lòng nhập biển số xe và chọn căn hộ liên kết.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingVehicle) {
        await vehicleParkingService.updateVehicle(editingVehicle.id, formData);
        showToast(`Đã cập nhật phương tiện ${formData.licensePlate.toUpperCase()}!`);
        setFormModalOpen(false);
        loadData();
      } else {
        await vehicleParkingService.createVehicle(formData);
        showToast(`Đã đăng ký phương tiện ${formData.licensePlate.toUpperCase()} thành công!`);
        setFormModalOpen(false);
        if (filters.page !== 0) {
          setFilters((f) => ({ ...f, page: 0 }));
        } else {
          loadData();
        }
      }
    } catch (err) {
      setFormError(err.message || 'Không thể lưu thông tin phương tiện.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Quản lý phương tiện đăng ký</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Quản lý danh sách xe đạp, xe máy, ô tô của cư dân và trạng thái áp dụng phí gửi xe
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="h-10 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium rounded-[8px] flex items-center gap-2 transition self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm phương tiện</span>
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
            placeholder="Tìm biển số xe, căn hộ, chủ xe, hãng xe..."
            className="w-full h-9 pl-9 pr-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
          />
        </div>
        <select
          value={filters.vehicleType}
          onChange={(e) => setFilters((f) => ({ ...f, vehicleType: e.target.value, page: 0 }))}
          className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
        >
          <option value="">Tất cả loại xe</option>
          <option value="CAR">Ô tô (CAR)</option>
          <option value="MOTORBIKE">Xe máy (MOTORBIKE)</option>
          <option value="BIKE">Xe đạp (BIKE)</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 0 }))}
          className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">ACTIVE (Đang gửi)</option>
          <option value="INACTIVE">INACTIVE (Ngừng gửi)</option>
        </select>
        <button
          type="button"
          onClick={() => setFilters({ keyword: '', vehicleType: '', status: '', page: 0 })}
          className="h-9 px-3.5 text-sm font-medium text-[#475569] bg-white border border-[#E2E8F0] hover:bg-slate-50 rounded-[8px] transition"
        >
          Đặt lại
        </button>
      </div>

      {/* Table */}
      <StateContainer
        loading={loading}
        error={error}
        isEmpty={vehicles.length === 0}
        emptyTitle="Chưa có phương tiện nào"
        emptyDescription="Không tìm thấy phương tiện đăng ký phù hợp với bộ lọc."
        onRetry={loadData}
        onResetEmpty={() => setFilters({ keyword: '', vehicleType: '', status: '', page: 0 })}
      >
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3.5 px-5">Mã PT</th>
                  <th className="py-3.5 px-4">Biển số xe</th>
                  <th className="py-3.5 px-4">Loại xe</th>
                  <th className="py-3.5 px-4">Hãng xe</th>
                  <th className="py-3.5 px-4">Màu xe</th>
                  <th className="py-3.5 px-4">Căn hộ</th>
                  <th className="py-3.5 px-4">Chủ phương tiện</th>
                  <th className="py-3.5 px-4">Ngày đăng ký</th>
                  <th className="py-3.5 px-4 text-center">Trạng thái</th>
                  <th className="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {vehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-[#F0FDFA]/50 transition">
                    <td className="py-3.5 px-5 tabular-nums font-medium text-[#64748B]">{v.id}</td>
                    <td className="py-3.5 px-4 font-semibold text-[#0F172A] tabular-nums">{v.licensePlate}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[#475569] text-xs font-medium">
                        {VEHICLE_TYPE_LABELS[v.vehicleType] || v.vehicleType} ({v.vehicleType})
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#0F172A]">{v.brand}</td>
                    <td className="py-3.5 px-4 text-[#475569]">{v.color}</td>
                    <td className="py-3.5 px-4 font-semibold text-[#0D9488]">{v.apartmentCode}</td>
                    <td className="py-3.5 px-4 text-[#0F172A]">{v.ownerName}</td>
                    <td className="py-3.5 px-4 tabular-nums text-[#475569]">{formatDate(v.registeredDate)}</td>
                    <td className="py-3.5 px-4 text-center">
                      <StatusBadge status={v.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetailModal(v)}
                          title="Xem chi tiết"
                          className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(v)}
                          title="Chỉnh sửa"
                          className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] transition"
                        >
                          <Pencil className="w-4 h-4" />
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

      {/* Modal Create / Edit (UC26 & UC27) */}
      <Modal
        open={formModalOpen}
        title={editingVehicle ? `Cập nhật phương tiện ${editingVehicle.licensePlate}` : 'Thêm phương tiện đăng ký mới'}
        maxWidth="max-w-[540px]"
        onClose={() => setFormModalOpen(false)}
      >
        <form onSubmit={handleSubmitForm} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-red-200 text-xs text-[#DC2626]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Biển số xe <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.licensePlate}
                onChange={(e) => setFormData((d) => ({ ...d, licensePlate: e.target.value }))}
                placeholder="VD: 29A-12345"
                className="w-full h-9 px-3 text-sm uppercase border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Loại xe</label>
              <select
                value={formData.vehicleType}
                onChange={(e) => setFormData((d) => ({ ...d, vehicleType: e.target.value }))}
                className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                <option value="CAR">Ô tô (CAR) — 1.200.000đ/tháng</option>
                <option value="MOTORBIKE">Xe máy (MOTORBIKE) — 70.000đ/tháng</option>
                <option value="BIKE">Xe đạp (BIKE) — 20.000đ/tháng</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Hãng xe</label>
              <input
                type="text"
                required
                value={formData.brand}
                onChange={(e) => setFormData((d) => ({ ...d, brand: e.target.value }))}
                placeholder="VD: Honda Lead, Mazda CX-5"
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Màu xe</label>
              <input
                type="text"
                required
                value={formData.color}
                onChange={(e) => setFormData((d) => ({ ...d, color: e.target.value }))}
                placeholder="VD: Trắng, Đen"
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Căn hộ <span className="text-[#DC2626]">*</span>
              </label>
              <select
                value={formData.apartmentCode}
                onChange={(e) => handleApartmentChange(e.target.value)}
                className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                {apartments.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.code} — {a.ownerName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Chủ phương tiện</label>
              <select
                value={formData.ownerId}
                onChange={(e) => setFormData((d) => ({ ...d, ownerId: e.target.value }))}
                className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                {residents.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.fullName} ({r.apartmentCode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Ngày đăng ký</label>
              <input
                type="date"
                value={formData.registeredDate}
                onChange={(e) => setFormData((d) => ({ ...d, registeredDate: e.target.value }))}
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Trạng thái</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData((d) => ({ ...d, status: e.target.value }))}
                className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                <option value="ACTIVE">ACTIVE (Đang gửi)</option>
                <option value="INACTIVE">INACTIVE (Ngừng gửi)</option>
              </select>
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
              {submitting ? 'Đang lưu...' : 'Lưu phương tiện'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Detail */}
      <Modal
        open={Boolean(detailVehicle)}
        title={`Chi tiết phương tiện ${detailVehicle?.licensePlate || ''}`}
        onClose={() => setDetailVehicle(null)}
      >
        {detailVehicle && (
          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Mã phương tiện:</span>
                <span className="font-medium tabular-nums">{detailVehicle.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Biển số xe:</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">{detailVehicle.licensePlate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Loại xe / Đơn giá mặc định:</span>
                <span className="font-medium text-[#0D9488]">
                  {VEHICLE_TYPE_LABELS[detailVehicle.vehicleType]} ({formatVND(VEHICLE_DEFAULT_RATES[detailVehicle.vehicleType])}/tháng)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Hãng & Màu xe:</span>
                <span>
                  {detailVehicle.brand} • {detailVehicle.color}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Căn hộ / Chủ xe:</span>
                <span className="font-semibold text-[#0F172A]">
                  {detailVehicle.apartmentCode} — {detailVehicle.ownerName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Ngày đăng ký:</span>
                <span className="tabular-nums">{formatDate(detailVehicle.registeredDate)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#64748B]">Trạng thái:</span>
                <StatusBadge status={detailVehicle.status} />
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setDetailVehicle(null)}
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
