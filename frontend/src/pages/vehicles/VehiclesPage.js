
import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Pencil, Plus, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { vehicleParkingService } from '../../services/vehicleParkingService';
import {
  formatDate,
  formatVND,
  VEHICLE_DEFAULT_RATES,
  VEHICLE_TYPE_LABELS,
} from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import StateContainer from '../../components/common/StateContainer';
import Modal from '../../components/common/Modal';
import ResetFilterButton from '../../components/common/ResetFilterButton';

const PAGE_SIZE = 10;

const EMPTY_FORM = {
  licensePlate: '',
  vehicleType: 'MOTORBIKE',
  brand: '',
  color: '',
  apartmentId: '',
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

  const [pagination, setPagination] = useState({
    page: 0,
    size: PAGE_SIZE,
    totalElements: 0,
    totalPages: 1,
  });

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

  // Tải danh sách phương tiện, căn hộ và cư dân
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    const [vehicleResult, lookupResult] = await Promise.allSettled([
      vehicleParkingService.listVehicles({
        ...filters,
        size: PAGE_SIZE,
      }),
      vehicleParkingService.getApartmentsAndResidents(),
    ]);

    // Dữ liệu căn hộ và cư dân
    if (lookupResult.status === 'fulfilled') {
      setApartments(lookupResult.value.apartments || []);
      setResidents(lookupResult.value.residents || []);
    } else {
      setApartments([]);
      setResidents([]);

      console.error(
        'Không tải được dữ liệu căn hộ/cư dân:',
        lookupResult.reason
      );
    }

    // Danh sách phương tiện
    if (vehicleResult.status === 'fulfilled') {
      const vehRes = vehicleResult.value;

      setVehicles(vehRes.content || []);

      setPagination({
        page: vehRes.page ?? 0,
        size: vehRes.size ?? PAGE_SIZE,
        totalElements: vehRes.totalElements ?? 0,
        totalPages: vehRes.totalPages ?? 1,
      });
    } else {
      setVehicles([]);

      setError(
        vehicleResult.reason?.message ||
        'Không thể tải danh sách phương tiện.'
      );
    }

    setLoading(false);
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Mở form thêm phương tiện
  const openCreateModal = () => {
    const defaultApartment = apartments[0] || null;

    const defaultApartmentId = defaultApartment?.id
      ? String(defaultApartment.id)
      : '';

    const defaultApartmentCode = defaultApartment?.code || '';

    const matchingResident = residents.find(
      (resident) =>
        String(resident.apartmentId) === defaultApartmentId
    );

    setEditingVehicle(null);

    setFormData({
      ...EMPTY_FORM,
      apartmentId: defaultApartmentId,
      apartmentCode: defaultApartmentCode,
      ownerId: matchingResident?.id
        ? String(matchingResident.id)
        : '',
      registeredDate: new Date().toISOString().slice(0, 10),
    });

    setFormError('');
    setFormModalOpen(true);
  };

  // Mở form chỉnh sửa phương tiện
  const openEditModal = async (vehicle) => {
    try {
      const detail = await vehicleParkingService.getVehicleDetail(
        vehicle.id
      );

      const apartment = apartments.find(
        (item) => item.code === detail.apartmentCode
      );

      const apartmentId =
        detail.apartmentId ??
        apartment?.id ??
        '';

      setEditingVehicle(detail);

      setFormData({
        licensePlate: detail.licensePlate || '',
        vehicleType: detail.vehicleType || 'MOTORBIKE',
        brand: detail.brand || '',
        color: detail.color || '',
        apartmentId: apartmentId ? String(apartmentId) : '',
        apartmentCode: detail.apartmentCode || '',
        ownerId: detail.ownerId
          ? String(detail.ownerId)
          : '',
        registeredDate: detail.registeredDate || '',
        status: detail.status || 'ACTIVE',
      });

      setFormError('');
      setFormModalOpen(true);
    } catch (err) {
      showToast(
        err.message || 'Không thể tải thông tin phương tiện.',
        'error'
      );
    }
  };

  // Mở modal xem chi tiết
  const openDetailModal = async (vehicle) => {
    try {
      const detail = await vehicleParkingService.getVehicleDetail(
        vehicle.id
      );

      setDetailVehicle(detail);
    } catch (err) {
      showToast(
        err.message || 'Không thể tải chi tiết phương tiện.',
        'error'
      );
    }
  };

  // Khi thay đổi căn hộ, cập nhật cả apartmentId và apartmentCode
  const handleApartmentChange = (apartmentCode) => {
    const selectedApartment = apartments.find(
      (apartment) => apartment.code === apartmentCode
    );

    const apartmentId = selectedApartment?.id
      ? String(selectedApartment.id)
      : '';

    const firstResident = residents.find(
      (resident) =>
        String(resident.apartmentId) === apartmentId
    );

    setFormData((current) => ({
      ...current,
      apartmentId,
      apartmentCode,
      ownerId: firstResident?.id
        ? String(firstResident.id)
        : '',
    }));
  };

  // Gửi dữ liệu tạo mới hoặc cập nhật phương tiện
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setFormError('');

    const plate = formData.licensePlate.trim().toUpperCase();
    const type = formData.vehicleType;
    const apartmentId = Number(formData.apartmentId);

    if (!plate) {
      setFormError('Vui lòng nhập biển số xe.');
      return;
    }

    if (!type) {
      setFormError('Vui lòng chọn loại xe.');
      return;
    }

    if (!formData.apartmentId || !Number.isInteger(apartmentId)) {
      setFormError('Vui lòng chọn căn hộ hợp lệ.');
      return;
    }

    const payload = {
      plate,
      type,
      brand: formData.brand.trim(),
      color: formData.color.trim(),
      apartmentId,
      ownerId: formData.ownerId
        ? Number(formData.ownerId)
        : null,
      registeredDate: formData.registeredDate || null,
      status: formData.status,
    };

    setSubmitting(true);

    try {
      if (editingVehicle) {
        await vehicleParkingService.updateVehicle(
          editingVehicle.id,
          payload
        );

        showToast(`Đã cập nhật phương tiện ${plate}!`);
        setFormModalOpen(false);
        await loadData();
      } else {
        await vehicleParkingService.createVehicle(payload);

        showToast(
          `Đã đăng ký phương tiện ${plate} thành công!`
        );

        setFormModalOpen(false);

        if (filters.page !== 0) {
          setFilters((current) => ({
            ...current,
            page: 0,
          }));
        } else {
          await loadData();
        }
      }
    } catch (err) {
      setFormError(
        err.message || 'Không thể lưu thông tin phương tiện.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">
            Quản lý phương tiện đăng ký
          </h1>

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
            onChange={(e) =>
              setFilters((current) => ({
                ...current,
                keyword: e.target.value,
                page: 0,
              }))
            }
            placeholder="Tìm biển số xe, căn hộ, chủ xe, hãng xe..."
            className="w-full h-9 pl-9 pr-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
          />
        </div>

        <select
          value={filters.vehicleType}
          onChange={(e) =>
            setFilters((current) => ({
              ...current,
              vehicleType: e.target.value,
              page: 0,
            }))
          }
          className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
        >
          <option value="">Tất cả loại xe</option>
          <option value="CAR">Ô tô (CAR)</option>
          <option value="MOTORBIKE">Xe máy (MOTORBIKE)</option>
          <option value="BIKE">Xe đạp (BIKE)</option>
        </select>

        <select
          value={filters.status}
          onChange={(e) =>
            setFilters((current) => ({
              ...current,
              status: e.target.value,
              page: 0,
            }))
          }
          className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">ACTIVE (Đang gửi)</option>
          <option value="INACTIVE">INACTIVE (Ngừng gửi)</option>
        </select>

        <ResetFilterButton
          onClick={() =>
            setFilters({
              keyword: '',
              vehicleType: '',
              status: '',
              page: 0,
            })
          }
          disabled={
            !Boolean(
              filters.keyword ||
              filters.vehicleType ||
              filters.status
            )
          }
        />
      </div>

      {/* Table */}
      <StateContainer
        loading={loading}
        error={error}
        isEmpty={vehicles.length === 0}
        emptyTitle="Chưa có phương tiện nào"
        emptyDescription="Không tìm thấy phương tiện đăng ký phù hợp với bộ lọc."
        onRetry={loadData}
        onResetEmpty={() =>
          setFilters({
            keyword: '',
            vehicleType: '',
            status: '',
            page: 0,
          })
        }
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
                  <tr
                    key={v.id}
                    className="hover:bg-[#F0FDFA]/50 transition"
                  >
                    <td className="py-3.5 px-5 tabular-nums font-medium text-[#64748B]">
                      {v.id}
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-[#0F172A] tabular-nums">
                      {v.licensePlate}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[#475569] text-xs font-medium">
                        {VEHICLE_TYPE_LABELS[v.vehicleType] || v.vehicleType} ({v.vehicleType})
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-[#0F172A]">
                      {v.brand}
                    </td>

                    <td className="py-3.5 px-4 text-[#475569]">
                      {v.color}
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-[#0D9488]">
                      {v.apartmentCode}
                    </td>

                    <td className="py-3.5 px-4 text-[#0F172A]">
                      {v.ownerName}
                    </td>

                    <td className="py-3.5 px-4 tabular-nums text-[#475569]">
                      {formatDate(v.registeredDate)}
                    </td>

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
            onPageChange={(page) =>
              setFilters((current) => ({
                ...current,
                page,
              }))
            }
          />
        </div>
      </StateContainer>

      {/* Modal Create / Edit */}
      <Modal
        open={formModalOpen}
        title={
          editingVehicle
            ? `Cập nhật phương tiện ${editingVehicle.licensePlate}`
            : 'Thêm phương tiện đăng ký mới'
        }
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
            {/* Biển số xe */}
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Biển số xe <span className="text-[#DC2626]">*</span>
              </label>

              <input
                type="text"
                required
                value={formData.licensePlate}
                onChange={(e) =>
                  setFormData((current) => ({
                    ...current,
                    licensePlate: e.target.value,
                  }))
                }
                placeholder="VD: 29A-12345"
                className="w-full h-9 px-3 text-sm uppercase border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            {/* Loại xe */}
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Loại xe
              </label>

              <select
                required
                value={formData.vehicleType}
                onChange={(e) =>
                  setFormData((current) => ({
                    ...current,
                    vehicleType: e.target.value,
                  }))
                }
                className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                <option value="CAR">
                  Ô tô (CAR) — 1.200.000đ/tháng
                </option>
                <option value="MOTORBIKE">
                  Xe máy (MOTORBIKE) — 70.000đ/tháng
                </option>
                <option value="BIKE">
                  Xe đạp (BIKE) — 20.000đ/tháng
                </option>
              </select>
            </div>

            {/* Hãng xe */}
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Hãng xe
              </label>

              <input
                type="text"
                required
                value={formData.brand}
                onChange={(e) =>
                  setFormData((current) => ({
                    ...current,
                    brand: e.target.value,
                  }))
                }
                placeholder="VD: Honda Lead, Mazda CX-5"
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            {/* Màu xe */}
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Màu xe
              </label>

              <input
                type="text"
                required
                value={formData.color}
                onChange={(e) =>
                  setFormData((current) => ({
                    ...current,
                    color: e.target.value,
                  }))
                }
                placeholder="VD: Trắng, Đen"
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            {/* Căn hộ */}
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Căn hộ <span className="text-[#DC2626]">*</span>
              </label>

              <select
                required
                value={formData.apartmentCode}
                onChange={(e) =>
                  handleApartmentChange(e.target.value)
                }
                className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                <option value="">-- Chọn căn hộ --</option>

                {apartments.map((apartment) => (
                  <option
                    key={apartment.id}
                    value={apartment.code}
                  >
                    {apartment.code} — {apartment.ownerName || 'Chưa có chủ hộ'}
                  </option>
                ))}
              </select>
            </div>

            {/* Chủ phương tiện */}
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Chủ phương tiện
              </label>

              <select
                value={formData.ownerId}
                onChange={(e) =>
                  setFormData((current) => ({
                    ...current,
                    ownerId: e.target.value,
                  }))
                }
                className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                <option value="">
                  Không chọn chủ phương tiện
                </option>

                {residents
                  .filter(
                    (resident) =>
                      String(resident.apartmentId) ===
                      String(formData.apartmentId)
                  )
                  .map((resident) => (
                    <option
                      key={resident.id}
                      value={String(resident.id)}
                    >
                      {resident.fullName}
                      {resident.isOwner ? ' (Chủ hộ)' : ''}
                    </option>
                  ))}
              </select>
            </div>

            {/* Ngày đăng ký */}
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Ngày đăng ký
              </label>

              <input
                type="date"
                value={formData.registeredDate}
                onChange={(e) =>
                  setFormData((current) => ({
                    ...current,
                    registeredDate: e.target.value,
                  }))
                }
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            {/* Trạng thái */}
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Trạng thái
              </label>

              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData((current) => ({
                    ...current,
                    status: e.target.value,
                  }))
                }
                className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                <option value="ACTIVE">
                  ACTIVE (Đang gửi)
                </option>
                <option value="INACTIVE">
                  INACTIVE (Ngừng gửi)
                </option>
              </select>
            </div>
          </div>

          {/* Buttons */}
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
                <span className="text-[#64748B]">
                  Mã phương tiện:
                </span>
                <span className="font-medium tabular-nums">
                  {detailVehicle.id}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-[#64748B]">
                  Biển số xe:
                </span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {detailVehicle.licensePlate}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-[#64748B]">
                  Loại xe / Đơn giá mặc định:
                </span>
                <span className="font-medium text-[#0D9488]">
                  {VEHICLE_TYPE_LABELS[detailVehicle.vehicleType]} (
                  {formatVND(
                    VEHICLE_DEFAULT_RATES[detailVehicle.vehicleType]
                  )}
                  /tháng)
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-[#64748B]">
                  Hãng & Màu xe:
                </span>
                <span>
                  {detailVehicle.brand} • {detailVehicle.color}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-[#64748B]">
                  Căn hộ / Chủ xe:
                </span>
                <span className="font-semibold text-[#0F172A]">
                  {detailVehicle.apartmentCode} — {detailVehicle.ownerName}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-[#64748B]">
                  Ngày đăng ký:
                </span>
                <span className="tabular-nums">
                  {formatDate(detailVehicle.registeredDate)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-[#64748B]">
                  Trạng thái:
                </span>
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
