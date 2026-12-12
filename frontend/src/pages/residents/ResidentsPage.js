import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Eye,
  Home,
  Pencil,
  Plus,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apartmentService } from '../../services/apartmentService';
import { residentService } from '../../services/residentService';
import { formatDate, RESIDENT_STATUS_LABELS } from '../../utils/formatters';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import ResetFilterButton from '../../components/common/ResetFilterButton';
import StateContainer from '../../components/common/StateContainer';
import StatusBadge from '../../components/common/StatusBadge';

const PAGE_SIZE = 10;

const RELATIONSHIP_OPTIONS = [
  'Chủ hộ',
  'Vợ',
  'Chồng',
  'Con',
  'Bố',
  'Mẹ',
  'Anh/Chị/Em',
  'Người thuê',
  'Thành viên',
];

const INITIAL_FORM = {
  fullName: '',
  dob: '',
  gender: 'Nam',
  cccd: '',
  phone: '',
  address: '',
  apartmentCode: '',
  relationship: 'Thành viên',
  isOwner: false,
  status: 'THUONG_TRU',
};

export default function ResidentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useApp();

  const [keyword, setKeyword] = useState(() => searchParams.get('q') || '');
  const [apartmentCode, setApartmentCode] = useState(
    () => searchParams.get('apartmentCode') || ''
  );
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);

  const [apartments, setApartments] = useState([]);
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
  const [editingResident, setEditingResident] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailResident, setDetailResident] = useState(null);

  const loadApartments = useCallback(async () => {
    try {
      const res = await apartmentService.listApartments({ page: 0, size: 200 });

      const pageData = res?.data || res; // thêm code

      //setApartments(res.content || []);
      setApartments(Array.isArray(pageData?.content) ? pageData.content : []); // thêm code
    } catch {
      // Ignore secondary filter dropdown errors
    }
  }, []);

  const fetchResidents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await residentService.listResidents({
        keyword,
        apartmentCode,
        status: statusFilter,
        page,
        size: PAGE_SIZE,
      });

      // thêm code
      const pageData = res?.data || res;
      if(!pageData || !Array.isArray(pageData.content))
      {
        throw new Error('Dữ liệu danh sách cư dân không đúng định dạng.');
      }
      // hết thêm code
      setData(pageData); // res -> pageData
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách cư dân.');
    } finally {
      setLoading(false);
    }
  }, [keyword, apartmentCode, statusFilter, page]);

  useEffect(() => {
    loadApartments();
  }, [loadApartments]);

  useEffect(() => {
    fetchResidents();
  }, [fetchResidents]);

  useEffect(() => {
    const q = searchParams.get('q');
    const apt = searchParams.get('apartmentCode');
    if (q !== null && q !== keyword) {
      setKeyword(q);
      setPage(0);
    }
    if (apt !== null && apt !== apartmentCode) {
      setApartmentCode(apt);
      setPage(0);
    }
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleResetFilters = () => {
    setKeyword('');
    setApartmentCode('');
    setStatusFilter('');
    setPage(0);
    if (searchParams.toString()) {
      setSearchParams({});
    }
  };

  const openCreateModal = () => {
    setEditingResident(null);
    setForm({
      ...INITIAL_FORM,
      apartmentCode: apartmentCode || apartments[0]?.code || '',
    });
    setFormOpen(true);
  };

  const openEditModal = async (resident) => {
    try {
      // Danh sách chỉ trả CCCD đã che; tải detail để lấy nationalId đầy đủ và currentResidence.
      const response = await residentService.getResidentDetail(resident.id);
      const detail = response?.data || response;
      const currentResidence = detail.currentResidence || null;
      const gender = detail.gender === 'MALE' ? 'Nam' : detail.gender === 'FEMALE' ? 'Nữ' : 'Khác';

      setEditingResident({
        ...detail,
        apartmentId: currentResidence?.apartmentId ?? null,
        apartmentCode: currentResidence?.apartmentCode || '',
        relationship: currentResidence?.relationToHead || 'Thành viên',
        isOwner: Boolean(currentResidence?.headOfHousehold),
      });
      setForm({
        fullName: detail.fullName || '',
        dob: detail.dateOfBirth || '',
        gender,
        cccd: detail.nationalId || '',
        phone: detail.phone || '',
        address: detail.contactAddress || '',
        apartmentCode: currentResidence?.apartmentCode || '',
        relationship: currentResidence?.relationToHead || 'Thành viên',
        isOwner: Boolean(currentResidence?.headOfHousehold),
        status: detail.status || 'THUONG_TRU',
      });
      setFormOpen(true);
    } catch (err) {
      showToast(err.message || 'Không thể tải thông tin cư dân để cập nhật.', 'error');
    }
  };

  const openDetailModal = async (resident) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailResident(resident);
    try {
      const detail = await residentService.getResidentDetail(resident.id);
      setDetailResident(detail);
    } catch (err) {
      showToast(err.message || 'Không thể tải chi tiết cư dân.', 'error');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleRelationshipChange = (value) => {
    setForm((prev) => ({
      ...prev,
      relationship: value,
      isOwner: value === 'Chủ hộ' ? true : prev.isOwner && value !== 'Chủ hộ' ? false : prev.isOwner,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      showToast('Vui lòng nhập họ và tên cư dân.', 'error');
      return;
    }
    if (!form.apartmentCode) {
      showToast('Vui lòng chọn căn hộ liên kết.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (editingResident) {
        // Backend chỉ cho PUT cập nhật thông tin cá nhân; liên kết căn hộ/chủ hộ
        // là nghiệp vụ riêng và không thể thay đổi bằng UpdateResidentRequest.
        if (form.apartmentCode !== (editingResident.apartmentCode || '')) {
          throw new Error('Không thể đổi căn hộ trực tiếp tại màn hình này. Hãy sử dụng chức năng biến động nhân khẩu để ghi nhận chuyển căn hộ.');
        }

        const wasHead = Boolean(editingResident.isOwner);
        const wantsHead = Boolean(form.isOwner || form.relationship === 'Chủ hộ');
        const oldRelationship = editingResident.relationship || 'Thành viên';
        if (form.relationship !== oldRelationship && !wantsHead) {
          throw new Error('Backend hiện chưa có API cập nhật quan hệ thành viên. Bạn chưa thể thay đổi trường quan hệ này tại đây.');
        }
        if (wasHead && !wantsHead) {
          throw new Error('Không thể bỏ trạng thái chủ hộ trực tiếp. Hãy đổi chủ hộ cho cư dân khác trước.');
        }

        const updatePayload = {
          fullName: form.fullName.trim(),
          dateOfBirth: form.dob || null,
          gender:
            form.gender === 'Nam'
              ? 'MALE'
              : form.gender === 'Nữ'
                ? 'FEMALE'
                : 'OTHER',
          nationalId: form.cccd.trim() || null,
          phone: form.phone.trim() || null,
          email: editingResident.email || null,
          contactAddress: form.address.trim() || null,
        };

        await residentService.updateResident(editingResident.id, updatePayload);
        if (wantsHead && !wasHead) {
          await residentService.setHouseholdHead(editingResident.id);
        }
        showToast(`Đã cập nhật thông tin cư dân ${form.fullName}.`);
      } else {
        // Map dữ liệu form của UI sang đúng CreateResidentRequest của Backend.
        // Backend nhận apartmentId (Long), không nhận apartmentCode (String).
        const selectedApartment = apartments.find(
          (apartment) => apartment.code === form.apartmentCode
        );

        if (!selectedApartment?.id) {
          throw new Error('Không tìm thấy mã căn hộ đã chọn. Vui lòng tải lại danh sách căn hộ.');
        }

        const createPayload = {
          fullName: form.fullName.trim(),
          dateOfBirth: form.dob || null,
          gender:
            form.gender === 'Nam'
              ? 'MALE'
              : form.gender === 'Nữ'
                ? 'FEMALE'
                : 'OTHER',
          nationalId: form.cccd.trim() || null,
          phone: form.phone.trim() || null,
          contactAddress: form.address.trim() || null,
          apartment: {
            apartmentId: Number(selectedApartment.id),
            relationToHead: form.isOwner ? 'Chủ hộ' : form.relationship,
            headOfHousehold: Boolean(form.isOwner || form.relationship === 'Chủ hộ'),
            startDate: null,
          },
        };

        await residentService.createResident(createPayload);
        showToast(`Đã thêm cư dân ${form.fullName} vào căn hộ ${form.apartmentCode}.`);
      }
      setFormOpen(false);
      fetchResidents();
    } catch (err) {
      showToast(err.message || 'Không thể lưu thông tin cư dân.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const hasFilters = Boolean(keyword || apartmentCode || statusFilter);

  return (
    <div className="space-y-5">
      {/* Header & Filter Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#0D9488]" />
              Danh sách cư dân
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Quản lý hồ sơ cư dân đang sinh sống, tạm trú và liên kết căn hộ tại chung cư BlueMoon.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold rounded-[8px] flex items-center justify-center gap-1.5 transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm cư dân</span>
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
              placeholder="Tìm theo mã cư dân, họ tên, CCCD, SĐT, căn hộ..."
              className="w-full h-9 pl-9 pr-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] focus:bg-white focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={apartmentCode}
              onChange={(e) => {
                setApartmentCode(e.target.value);
                setPage(0);
              }}
              className="w-full h-9 px-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] focus:bg-white focus:outline-none focus:border-[#0D9488]"
            >
              <option value="">Tất cả căn hộ</option>
              {apartments.map((apt) => (
                <option key={apt.id} value={apt.code}>
                  Căn hộ {apt.code} (Tầng {apt.floor})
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
              <option value="THUONG_TRU">Thường trú</option>
              <option value="TAM_TRU">Tạm trú</option>
              <option value="CHUYEN_DI">Đã chuyển đi</option>
            </select>
          </div>

          <div className="lg:col-span-2 flex justify-end">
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
        isEmpty={!loading && (data.content?.length || 0) === 0}
        emptyTitle="Không tìm thấy cư dân phù hợp"
        emptyDescription="Thử thay đổi từ khóa tìm kiếm, căn hộ hoặc thêm cư dân mới vào hệ thống."
        onRetry={fetchResidents}
        onResetEmpty={hasFilters ? handleResetFilters : undefined}
      >
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3.5 px-5 whitespace-nowrap">Mã cư dân</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Họ và tên</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Căn hộ &amp; Quan hệ</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">CCCD / Liên hệ</th>
                  <th className="py-3.5 px-4 whitespace-nowrap text-center">Trạng thái</th>
                  <th className="py-3.5 px-5 whitespace-nowrap text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {data.content.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F0FDFA]/50 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {item.id}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#0F172A]">{item.fullName}</span>
                        {(item.isOwner || item.relationship === 'Chủ hộ') && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4] text-[10px] font-semibold whitespace-nowrap">
                            <UserCheck className="w-3 h-3" /> Chủ hộ
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                        {item.gender || '—'} • Sinh: {formatDate(item.dob)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]">
                        <Home className="w-3.5 h-3.5" />
                        <span>{item.apartmentCode}</span>
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">{item.relationship || 'Thành viên'}</p>
                    </td>
                    <td className="py-3.5 px-4 tabular-nums whitespace-nowrap">
                      <p className="text-xs font-medium text-[#0F172A]">
                        CCCD: {item.cccd || '—'}
                      </p>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        SĐT: {item.phone || '—'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <StatusBadge
                        status={item.status}
                        label={RESIDENT_STATUS_LABELS[item.status] || item.status}
                      />
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openDetailModal(item)}
                          title="Xem chi tiết"
                          aria-label={`Xem chi tiết cư dân ${item.fullName}`}
                          className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="Cập nhật cư dân"
                          aria-label={`Cập nhật cư dân ${item.fullName}`}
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
        title={editingResident ? `Cập nhật hồ sơ cư dân ${editingResident.id}` : 'Thêm cư dân mới'}
        subtitle="Nhập đầy đủ thông tin nhân khẩu và liên kết căn hộ."
        onClose={() => setFormOpen(false)}
        maxWidth="max-w-[640px]"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Họ và tên <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="VD: Nguyễn Văn An"
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Căn hộ liên kết <span className="text-[#DC2626]">*</span>
              </label>
              <select
                required
                value={form.apartmentCode}
                onChange={(e) => setForm((p) => ({ ...p, apartmentCode: e.target.value }))}
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                <option value="">-- Chọn căn hộ --</option>
                {apartments.map((apt) => (
                  <option key={apt.id} value={apt.code}>
                    {apt.code} - {apt.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Ngày sinh</label>
              <input
                type="date"
                value={form.dob}
                onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))}
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Giới tính</label>
              <select
                value={form.gender}
                onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Số CCCD</label>
              <input
                type="text"
                value={form.cccd}
                onChange={(e) => setForm((p) => ({ ...p, cccd: e.target.value }))}
                placeholder="12 chữ số căn cước công dân"
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Số điện thoại</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="VD: 0912345678"
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Quan hệ với chủ hộ
              </label>
              <select
                value={form.relationship}
                onChange={(e) => handleRelationshipChange(e.target.value)}
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                {RELATIONSHIP_OPTIONS.map((rel) => (
                  <option key={rel} value={rel}>
                    {rel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Trạng thái cư trú
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                <option value="THUONG_TRU">Thường trú</option>
                <option value="TAM_TRU">Tạm trú</option>
                <option value="CHUYEN_DI">Đã chuyển đi</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1">Địa chỉ thường trú</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              placeholder="VD: P. A101 BlueMoon, Hà Nội"
              className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isOwner}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  isOwner: e.target.checked,
                  relationship: e.target.checked ? 'Chủ hộ' : p.relationship === 'Chủ hộ' ? 'Thành viên' : p.relationship,
                }))
              }
              className="w-4 h-4 rounded border-[#CBD5E1] text-[#0D9488] focus:ring-[#0D9488]"
            />
            <span>Đánh dấu cư dân này là chủ hộ của căn hộ</span>
          </label>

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
              {submitting ? 'Đang lưu...' : editingResident ? 'Lưu cập nhật' : 'Thêm cư dân'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={detailOpen}
        title="Chi tiết hồ sơ cư dân"
        subtitle={detailResident ? `Mã cư dân ${detailResident.id}` : ''}
        onClose={() => setDetailOpen(false)}
        maxWidth="max-w-[560px]"
      >
        {detailLoading && !detailResident ? (
          <div className="py-8 text-center text-xs text-[#64748B]">Đang tải chi tiết cư dân...</div>
        ) : detailResident ? (
          <div className="space-y-4">
            <div className="p-4 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">{detailResident.fullName}</h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Căn hộ <span className="font-semibold text-[#0D9488]">{detailResident.apartmentCode}</span> •{' '}
                  {detailResident.relationship || 'Thành viên'}
                </p>
              </div>
              <StatusBadge
                status={detailResident.status}
                label={RESIDENT_STATUS_LABELS[detailResident.status] || detailResident.status}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-[8px] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Mã cư dân</span>
                <span className="font-semibold text-[#0F172A] mt-0.5 block tabular-nums">
                  {detailResident.id}
                </span>
              </div>
              <div className="p-3 rounded-[8px] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Giới tính / Ngày sinh</span>
                <span className="font-semibold text-[#0F172A] mt-0.5 block tabular-nums">
                  {detailResident.gender || '—'} • {formatDate(detailResident.dob)}
                </span>
              </div>
              <div className="p-3 rounded-[8px] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Số CCCD</span>
                <span className="font-semibold text-[#0F172A] mt-0.5 block tabular-nums">
                  {detailResident.cccd || '—'}
                </span>
              </div>
              <div className="p-3 rounded-[8px] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Số điện thoại</span>
                <span className="font-semibold text-[#0F172A] mt-0.5 block tabular-nums">
                  {detailResident.phone || '—'}
                </span>
              </div>
              <div className="col-span-2 p-3 rounded-[8px] border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Địa chỉ</span>
                <span className="font-semibold text-[#0F172A] mt-0.5 block">
                  {detailResident.address || '—'}
                </span>
              </div>
              <div className="col-span-2 p-3 rounded-[8px] border border-[#E2E8F0] flex items-center justify-between">
                <span className="text-[#64748B]">Vai trò chủ hộ</span>
                <span className="font-semibold text-[#0F172A]">
                  {detailResident.isOwner || detailResident.relationship === 'Chủ hộ'
                    ? 'Là chủ hộ'
                    : 'Thành viên / Người cư trú'}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => {
                  const target = detailResident;
                  setDetailOpen(false);
                  openEditModal(target);
                }}
                className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold rounded-[8px]"
              >
                Chỉnh sửa hồ sơ
              </button>
              <button
                type="button"
                onClick={() => setDetailOpen(false)}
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
