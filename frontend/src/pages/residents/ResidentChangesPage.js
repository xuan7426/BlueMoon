import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Home,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apartmentService } from '../../services/apartmentService';
import { residentService } from '../../services/residentService';
import {
  formatDate,
  RESIDENT_CHANGE_TYPE_LABELS,
  RESIDENT_STATUS_LABELS,
} from '../../utils/formatters';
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

const getToday = () => new Date().toISOString().slice(0, 10);

// Backend ResidentResponse trả thông tin căn hộ trong currentApartment,
// trong khi giao diện cũ sử dụng apartmentCode/relationship ở cấp cao nhất.
const normalizeResident = (resident = {}) => {
  const currentApartment = resident.currentApartment || {};
  return {
    ...resident,
    apartmentId: resident.apartmentId ?? currentApartment.apartmentId ?? null,
    apartmentCode: resident.apartmentCode ?? currentApartment.apartmentCode ?? '',
    relationship: resident.relationship ?? currentApartment.relationToHead ?? '',
    isOwner: resident.isOwner ?? Boolean(currentApartment.headOfHousehold),
    hasCurrentApartment: Boolean(
      currentApartment.apartmentId ??
      currentApartment.apartmentCode ??
      (resident.apartmentCode &&
        !['CHUYEN_DI', 'MOVED_OUT', 'INACTIVE'].includes(resident.status))
    ),
  };
};

const getPageContent = (response) => {
  // Hỗ trợ cả PageResponse trực tiếp và ApiResponse<PageResponse>.
  let value = response;
  for (let depth = 0; depth < 3 && value && !Array.isArray(value.content); depth += 1) {
    value = value.data;
  }
  return Array.isArray(value?.content) ? value.content : [];
};

const createInitialForm = (apartmentCode = '') => ({
  apartmentCode,
  type: 'TANG_NHAN_KHAU',
  increaseMode: 'NEW',
  residentId: '',
  newResidentName: '',
  newResidentDob: '',
  newResidentGender: 'MALE',
  newResidentCccd: '',
  newResidentPhone: '',
  newRelationship: 'Thành viên',
  occurredOn: getToday(),
  reason: '',
});

export default function ResidentChangesPage() {
  const { showToast } = useApp();

  const [apartments, setApartments] = useState([]);
  const [selectedApartment, setSelectedApartment] = useState('');
  const [apartmentResidents, setApartmentResidents] = useState([]);
  const [aptResidentsLoading, setAptResidentsLoading] = useState(false);

  const [allResidents, setAllResidents] = useState([]);

  const [keyword, setKeyword] = useState('');
  const [filterApartment, setFilterApartment] = useState('');
  const [filterType, setFilterType] = useState('');
  const [page, setPage] = useState(0);

  const [historyData, setHistoryData] = useState({
    content: [],
    page: 0,
    size: PAGE_SIZE,
    totalElements: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(() => createInitialForm());
  const [formAptResidents, setFormAptResidents] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const loadApartmentsAndResidents = useCallback(async () => {
    try {
      const [aptRes, resRes] = await Promise.all([
        apartmentService.listApartments({ page: 0, size: 200 }),
        residentService.listResidents({ page: 0, size: 300 }),
      ]);

      const aptList = getPageContent(aptRes);
      const residentList = getPageContent(resRes).map(normalizeResident);
      setApartments(aptList);
      setAllResidents(residentList);
      setSelectedApartment((prev) => prev || aptList[0]?.code || '');
    } catch (err) {
      console.error('Không thể tải dữ liệu căn hộ và cư dân:', err);
    }
  }, []);

  const loadSelectedApartmentResidents = useCallback(async (aptCode) => {
    if (!aptCode) {
      setApartmentResidents([]);
      return;
    }
    setAptResidentsLoading(true);
    try {
      const res = await residentService.listResidents({
        apartmentCode: aptCode,
        page: 0,
        size: 100,
      });

      const residents = getPageContent(res).map(normalizeResident);
      setApartmentResidents(
        residents.filter((r) =>
          !['CHUYEN_DI', 'MOVED_OUT', 'INACTIVE'].includes(r.status) &&
          r.apartmentCode === aptCode
        )
      );
    } catch {
      setApartmentResidents([]);
    } finally {
      setAptResidentsLoading(false);
    }
  }, []);

  const fetchChanges = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await residentService.listResidentChanges({
        keyword,
        apartmentCode: filterApartment,
        type: filterType,
        page,
        size: PAGE_SIZE,
      });

      //thêm code
      const pageData = res?.data ?? res;
      if (!pageData || !Array.isArray(pageData.content)) {
        throw new Error('Dữ liệu lịch sử biến động không đúng định dạng.');
      }
      // hết

      setHistoryData(pageData); // res -> pageData
    } catch (err) {
      setError(err.message || 'Không thể tải lịch sử biến động nhân khẩu.');
    } finally {
      setLoading(false);
    }
  }, [keyword, filterApartment, filterType, page]);

  useEffect(() => {
    loadApartmentsAndResidents();
  }, [loadApartmentsAndResidents]);

  useEffect(() => {
    loadSelectedApartmentResidents(selectedApartment);
  }, [selectedApartment, loadSelectedApartmentResidents]);

  useEffect(() => {
    fetchChanges();
  }, [fetchChanges]);

  useEffect(() => {
    if (!modalOpen || !form.apartmentCode) {
      setFormAptResidents([]);
      return;
    }
    let cancelled = false;
    residentService
      .listResidents({ apartmentCode: form.apartmentCode, page: 0, size: 100 })
      .then((response) => {
        if (cancelled) return;
        const residents = getPageContent(response)
          .map(normalizeResident)
          .filter((resident) =>
            !['CHUYEN_DI', 'MOVED_OUT', 'INACTIVE'].includes(resident.status) &&
            resident.apartmentCode === form.apartmentCode
          );
        setFormAptResidents(residents);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Không thể tải cư dân thuộc căn hộ:', err);
        setFormAptResidents([]);
      });
    return () => {
      cancelled = true;
    };
  }, [modalOpen, form.apartmentCode, allResidents]);

  const handleOpenModal = () => {
    setForm(createInitialForm(selectedApartment || apartments[0]?.code || ''));
    setModalOpen(true);
  };

  const handleResetFilters = () => {
    setKeyword('');
    setFilterApartment('');
    setFilterType('');
    setPage(0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.apartmentCode) {
      showToast('Vui lòng chọn căn hộ.', 'error');
      return;
    }
    if (!form.occurredOn || !form.reason.trim()) {
      showToast('Vui lòng nhập ngày biến động và lý do.', 'error');
      return;
    }

    if (form.type === 'TANG_NHAN_KHAU') {
      if (form.increaseMode === 'EXISTING' && !form.residentId) {
        showToast('Vui lòng chọn cư dân chuyển đến căn hộ.', 'error');
        return;
      }
      if (form.increaseMode === 'NEW' && !form.newResidentName.trim()) {
        showToast('Vui lòng nhập họ tên cư dân mới chuyển đến.', 'error');
        return;
      }
    } else if (!form.residentId) {
      showToast('Vui lòng chọn cư dân thực hiện biến động.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      // API yêu cầu apartmentId kiểu Long, trong khi form đang lưu mã căn hộ (VD: A102).
      // Tra ID số từ danh sách căn hộ đã tải, không gửi apartmentCode vào apartmentId.
      const selectedApartmentData = apartments.find(
        (apartment) => apartment.code === form.apartmentCode
      );
      const apartmentId = Number(selectedApartmentData?.id);

      if (!Number.isInteger(apartmentId) || apartmentId <= 0) {
        showToast(
          `Không xác định được ID của căn hộ ${form.apartmentCode}. Vui lòng tải lại danh sách căn hộ.`,
          'error'
        );
        return;
      }

      const payload = {
        apartmentId,
        type: form.type,
        occurredOn: form.occurredOn,
        reason: form.reason.trim(),
      };

      if (form.type === 'TANG_NHAN_KHAU') {
        payload.relationToHead = form.relationToHead;
        payload.headOfHousehold = form.headOfHousehold === "Chủ hộ";
        if (form.increaseMode === 'EXISTING') {
          payload.residentId = Number(form.residentId);
          if (!Number.isInteger(payload.residentId) || payload.residentId <= 0) {
            showToast('ID cư dân không hợp lệ. Vui lòng chọn lại cư dân.', 'error');
            return;
          }
        } else {
          payload.newResidentName = form.newResidentName;
          payload.newResidentDob = form.newResidentDob;
          payload.newResidentGender = form.newResidentGender;
          payload.newResidentCccd = form.newResidentCccd;
          payload.newResidentPhone = form.newResidentPhone;
        }
      } else {
        payload.residentId = Number(form.residentId);
        if (!Number.isInteger(payload.residentId) || payload.residentId <= 0) {
          showToast('ID cư dân không hợp lệ. Vui lòng chọn lại cư dân.', 'error');
          return;
        }
        if (form.type === 'THAY_DOI_THONG_TIN') {
          payload.newRelationship = form.newRelationship;
        }
      }

      await residentService.createResidentChange(payload);
      showToast('Đã ghi nhận biến động nhân khẩu thành công.');
      setModalOpen(false);
      await Promise.all([
        fetchChanges(),
        loadApartmentsAndResidents(),
        loadSelectedApartmentResidents(selectedApartment),
      ]);
    } catch (err) {
      showToast(err.message || 'Không thể ghi nhận biến động nhân khẩu.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const hasFilters = Boolean(keyword || filterApartment || filterType);
  const existingCandidates = allResidents.filter(
    (r) => !r.hasCurrentApartment && r.status !== 'INACTIVE'
  );

  return (
    <div className="space-y-5">
      {/* Current Apartment Residents Overview */}
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <ArrowLeftRight className="w-5 h-5 text-[#0D9488]" />
              Biến động nhân khẩu theo hộ gia đình
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Theo dõi nhân khẩu hiện tại của từng căn hộ và ghi nhận tăng, giảm hoặc thay đổi quan hệ chủ hộ.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenModal}
            className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold rounded-[8px] flex items-center justify-center gap-1.5 transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Ghi nhận biến động</span>
          </button>
        </div>

        <div className="p-3.5 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#334155]">
              <Home className="w-4 h-4 text-[#0D9488]" />
              <span>Nhân khẩu đang cư trú tại căn hộ:</span>
            </div>
            <select
              value={selectedApartment}
              onChange={(e) => setSelectedApartment(e.target.value)}
              className="h-9 px-3 text-xs bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488] sm:w-64"
            >
              {apartments.map((apt) => (
                <option key={apt.id} value={apt.code}>
                  Căn hộ {apt.code} — {apt.ownerName || 'Chưa có chủ hộ'}
                </option>
              ))}
            </select>
          </div>

          {aptResidentsLoading ? (
            <p className="text-xs text-[#64748B]">Đang tải nhân khẩu của căn hộ...</p>
          ) : apartmentResidents.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              Căn hộ {selectedApartment || '—'} hiện chưa có nhân khẩu đang cư trú.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {apartmentResidents.map((r) => (
                <div
                  key={r.id}
                  className="bg-white border border-[#E2E8F0] rounded-[8px] p-3 flex items-start justify-between gap-2"
                >
                  <div>
                    <p className="text-xs font-bold text-[#0F172A]">{r.fullName}</p>
                    <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
                      {r.id} • {r.relationship || 'Thành viên'}
                    </p>
                  </div>
                  <StatusBadge
                    status={r.status}
                    label={RESIDENT_STATUS_LABELS[r.status] || r.status}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* History Filter & Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#0D9488]" />
            Lịch sử biến động nhân khẩu
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5 relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(0);
              }}
              placeholder="Tìm theo mã biến động, họ tên cư dân, căn hộ, lý do..."
              className="w-full h-9 pl-9 pr-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] focus:bg-white focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={filterApartment}
              onChange={(e) => {
                setFilterApartment(e.target.value);
                setPage(0);
              }}
              className="w-full h-9 px-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] focus:bg-white focus:outline-none focus:border-[#0D9488]"
            >
              <option value="">Tất cả căn hộ</option>
              {apartments.map((apt) => (
                <option key={apt.id} value={apt.code}>
                  Căn hộ {apt.code}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={filterType}
              onChange={(e) => {
                setFilterType(e.target.value);
                setPage(0);
              }}
              className="w-full h-9 px-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] focus:bg-white focus:outline-none focus:border-[#0D9488]"
            >
              <option value="">Tất cả loại biến động</option>
              <option value="TANG_NHAN_KHAU">Tăng nhân khẩu</option>
              <option value="GIAM_NHAN_KHAU">Giảm nhân khẩu</option>
              <option value="THAY_DOI_THONG_TIN">Thay đổi quan hệ</option>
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

      <StateContainer
        loading={loading}
        error={error}
        //isEmpty={historyData.content.length === 0}
        isEmpty={!loading && (historyData.content?.length ?? 0) === 0}
        emptyTitle="Chưa có biến động nhân khẩu nào"
        emptyDescription="Không có bản ghi biến động nhân khẩu phù hợp với bộ lọc hiện tại."
        onRetry={fetchChanges}
        onResetEmpty={hasFilters ? handleResetFilters : undefined}
      >
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3.5 px-5 whitespace-nowrap">Mã biến động</th>
                  <th className="py-3.5 px-4 whitespace-nowrap text-center">Căn hộ</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Cư dân</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Loại biến động</th>
                  <th className="py-3.5 px-4 whitespace-nowrap text-center">Ngày hiệu lực</th>
                  <th className="py-3.5 px-5 whitespace-nowrap">Lý do &amp; Người ghi nhận</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {historyData.content.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F0FDFA]/50 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {item.id}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-[#0D9488] text-center whitespace-nowrap">
                      {item.apartmentCode}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="text-xs font-semibold text-[#0F172A]">{item.residentName}</p>
                      <p className="text-[11px] text-[#64748B] tabular-nums">{item.residentId}</p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge
                        status={item.type}
                        label={RESIDENT_CHANGE_TYPE_LABELS[item.type] || item.type}
                      />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#334155] tabular-nums text-center whitespace-nowrap">
                      {formatDate(item.occurredOn)}
                    </td>
                    <td className="py-3.5 px-5 max-w-xs">
                      <p className="text-xs text-[#0F172A]">{item.reason}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        Ghi nhận: {item.recordedBy || 'Ban quản trị'}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={historyData.page}
            size={historyData.size}
            totalElements={historyData.totalElements}
            totalPages={historyData.totalPages}
            onPageChange={setPage}
          />
        </div>
      </StateContainer>

      {/* Record Change Modal */}
      <Modal
        open={modalOpen}
        title="Ghi nhận biến động nhân khẩu"
        subtitle="Cập nhật nhân khẩu tăng, giảm hoặc thay đổi quan hệ chủ hộ cho căn hộ."
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-[600px]"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Căn hộ <span className="text-[#DC2626]">*</span>
              </label>
              <select
                required
                value={form.apartmentCode}
                onChange={(e) =>
                  setForm((p) => ({ ...p, apartmentCode: e.target.value, residentId: '' }))
                }
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                <option value="">-- Chọn căn hộ --</option>
                {apartments.map((apt) => (
                  <option key={apt.id} value={apt.code}>
                    Căn hộ {apt.code} ({apt.name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Loại biến động <span className="text-[#DC2626]">*</span>
              </label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    type: e.target.value,
                    residentId: '',
                  }))
                }
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              >
                <option value="TANG_NHAN_KHAU">Tăng nhân khẩu (Chuyển đến)</option>
                <option value="CHUYEN_DI">Giảm nhân khẩu (Chuyển đi)</option>
                <option value="THAY_DOI_THONG_TIN">Thay đổi quan hệ chủ hộ</option>
              </select>
            </div>
          </div>

          {form.type === 'TANG_NHAN_KHAU' ? (
            <div className="p-3.5 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
              <div className="flex items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[#0F172A]">
                  <input
                    type="radio"
                    checked={form.increaseMode === 'NEW'}
                    onChange={() => setForm((p) => ({ ...p, increaseMode: 'NEW', residentId: '' }))}
                  />
                  <span>Nhập cư dân mới chuyển đến</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[#0F172A]">
                  <input
                    type="radio"
                    checked={form.increaseMode === 'EXISTING'}
                    onChange={() => setForm((p) => ({ ...p, increaseMode: 'EXISTING' }))}
                  />
                  <span>Chọn cư dân đã có hồ sơ</span>
                </label>
              </div>

              {form.increaseMode === 'NEW' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">
                      Họ và tên <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.newResidentName}
                      onChange={(e) => setForm((p) => ({ ...p, newResidentName: e.target.value }))}
                      placeholder="VD: Trần Văn Bình"
                      className="w-full h-9 px-3 text-xs bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">
                      Quan hệ với chủ hộ
                    </label>
                    <select
                      value={form.newRelationship}
                      onChange={(e) => setForm((p) => ({ ...p, newRelationship: e.target.value }))}
                      className="w-full h-9 px-3 text-xs bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                    >
                      {RELATIONSHIP_OPTIONS.map((rel) => (
                        <option key={rel} value={rel}>
                          {rel}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">Ngày sinh</label>
                    <input
                      type="date"
                      value={form.newResidentDob}
                      onChange={(e) => setForm((p) => ({ ...p, newResidentDob: e.target.value }))}
                      className="w-full h-9 px-3 text-xs bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">Giới tính</label>
                    <select
                      value={form.newResidentGender}
                      onChange={(e) => setForm((p) => ({ ...p, newResidentGender: e.target.value }))}
                      className="w-full h-9 px-3 text-xs bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                    >
                      <option value="MALE">Nam</option>
                      <option value="FEMALE">Nữ</option>
                      <option value="Khác">OTHER</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">Số CCCD</label>
                    <input
                      type="text"
                      value={form.newResidentCccd}
                      onChange={(e) => setForm((p) => ({ ...p, newResidentCccd: e.target.value }))}
                      placeholder="12 số CCCD"
                      className="w-full h-9 px-3 text-xs bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">Số điện thoại</label>
                    <input
                      type="text"
                      value={form.newResidentPhone}
                      onChange={(e) => setForm((p) => ({ ...p, newResidentPhone: e.target.value }))}
                      placeholder="VD: 0912345678"
                      className="w-full h-9 px-3 text-xs bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">
                      Chọn cư dân <span className="text-[#DC2626]">*</span>
                    </label>
                    <select
                      value={form.residentId}
                      onChange={(e) => setForm((p) => ({ ...p, residentId: e.target.value }))}
                      className="w-full h-9 px-3 text-xs bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                    >
                      <option value="">-- Chọn cư dân --</option>
                      {existingCandidates.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.fullName} ({r.id} • {r.apartmentCode})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">
                      Quan hệ tại căn hộ mới
                    </label>
                    <select
                      value={form.newRelationship}
                      onChange={(e) => setForm((p) => ({ ...p, newRelationship: e.target.value }))}
                      className="w-full h-9 px-3 text-xs bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                    >
                      {RELATIONSHIP_OPTIONS.map((rel) => (
                        <option key={rel} value={rel}>
                          {rel}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className={['CHUYEN_DI', 'GIAM_NHAN_KHAU'].includes(form.type) ? 'sm:col-span-2' : ''}>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Cư dân trong căn hộ {form.apartmentCode} <span className="text-[#DC2626]">*</span>
                </label>
                <select
                  required
                  value={form.residentId}
                  onChange={(e) => setForm((p) => ({ ...p, residentId: e.target.value }))}
                  className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                >
                  <option value="">-- Chọn cư dân --</option>
                  {formAptResidents.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.fullName} ({r.relationship || 'Thành viên'})
                    </option>
                  ))}
                </select>
              </div>

              {form.type === 'THAY_DOI_THONG_TIN' && (
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Quan hệ mới với chủ hộ <span className="text-[#DC2626]">*</span>
                  </label>
                  <select
                    value={form.newRelationship}
                    onChange={(e) => setForm((p) => ({ ...p, newRelationship: e.target.value }))}
                    className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                  >
                    {RELATIONSHIP_OPTIONS.map((rel) => (
                      <option key={rel} value={rel}>
                        {rel}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Ngày hiệu lực <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="date"
                required
                value={form.occurredOn}
                onChange={(e) => setForm((p) => ({ ...p, occurredOn: e.target.value }))}
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Lý do biến động <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.reason}
                onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                placeholder="VD: Chuyển đến sinh sống lâu dài / Chuyển nơi ở mới..."
                className="w-full h-9 px-3 text-xs border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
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
              {submitting ? 'Đang lưu...' : 'Xác nhận ghi nhận'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
