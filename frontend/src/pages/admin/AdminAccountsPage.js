import React, { useCallback, useEffect, useState } from 'react';
import { Ban, Eye, Pencil, Plus, Search, ShieldAlert, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { adminSuccessionService } from '../../services/adminSuccessionService';
import { formatDateTime } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import StateContainer from '../../components/common/StateContainer';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ResetFilterButton from '../../components/common/ResetFilterButton';

const PAGE_SIZE = 10;

const EMPTY_FORM = {
  username: '',
  password: '',
  confirmPassword: '',
  fullName: '',
  email: '',
  phone: '',
  cccd: '',
  gender: 'Nam',
};

export default function AdminAccountsPage() {
  const { showToast, currentUser, refreshCurrentUser } = useApp();
  const isRootAdmin = currentUser?.role === 'ADMIN_ROOT';

  const [accounts, setAccounts] = useState([]);
  const [pagination, setPagination] = useState({ page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 1 });
  const [filters, setFilters] = useState({
    keyword: '',
    role: '',
    status: '',
    isSuccessor: '',
    page: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Edit & Status Modal
  const [editingAccount, setEditingAccount] = useState(null);
  const [editData, setEditData] = useState({
    fullName: '',
    email: '',
    phone: '',
    cccd: '',
    gender: 'Nam',
    status: 'ACTIVE',
  });
  const [editError, setEditError] = useState('');

  // Detail & Action Modals
  const [detailAccount, setDetailAccount] = useState(null);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [successorTarget, setSuccessorTarget] = useState(null);

  const loadAccounts = useCallback(async () => {
    if (!isRootAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await adminSuccessionService.listAdminAccounts({
        ...filters,
        size: PAGE_SIZE,
      });
      const pageData = res?.data ?? res; // thêm code
      setAccounts(pageData?.content || []);
      setPagination({
        page: pageData?.page || pageData?.number || 0,
        size: pageData?.size || PAGE_SIZE,
        totalElements: pageData?.totalElements || 0,
        totalPages: pageData?.totalPages || 1,
      });
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách tài khoản.');
    } finally {
      setLoading(false);
    }
  }, [filters, isRootAdmin]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  if (!isRootAdmin) {
    return (
      <div className="bg-white border border-red-200 rounded-[12px] py-16 px-6 flex flex-col items-center justify-center text-center animate-fade-in">
        <div className="w-12 h-12 rounded-full bg-[#FEF2F2] border border-red-200 flex items-center justify-center text-[#DC2626] mb-3.5">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-base font-semibold text-[#0F172A]">Không có quyền truy cập</h2>
        <p className="text-sm text-[#64748B] max-w-md mt-1">
          Chức năng quản lý danh sách, tạo và vô hiệu hóa tài khoản Admin chỉ dành cho vai trò ADMIN_ROOT.
        </p>
      </div>
    );
  }

  const openCreateModal = () => {
    setFormData(EMPTY_FORM);
    setFormError('');
    setCreateOpen(true);
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    setFormError('');

    const username = formData.username.trim();
    const fullName = formData.fullName.trim();
    const cccd = formData.cccd.trim();

    if (!username || !formData.password || !fullName || !cccd) {
      setFormError('Vui lòng nhập đầy đủ Username, Password, Họ tên và số CCCD.');
      return;
    }
    if(
      formData.password.length < 8 ||
      formData.password.length > 64
    )
    {
      setFormError('Mật khẩu phải từ 8 đến 64 ký tự.');
      return;
    }
    
    if(formData.password !== formData.confirmPassword){
      setFormError('Mật khẩu xác nhận không khớp.');
      return;
    }

    if (!/^\d{12}$/.test(cccd)) {
      setFormError('Số CCCD phải gồm đúng 12 chữ số.');
      return;
    }

    setSubmitting(true);
    try {
      await adminSuccessionService.createAdminAccount({
        ...formData,
        username,
        fullName,
        cccd,
      });
      showToast(`Đã tạo tài khoản Admin "${formData.username.trim()}" thành công!`);
      setCreateOpen(false);
      setFormData(EMPTY_FORM); // thêm code
      if (filters.page !== 0) {
        setFilters((f) => ({ ...f, page: 0 }));
      } else {
        loadAccounts();
      }
    } catch (err) {
      setFormError(err.message || 'Không thể tạo tài khoản Admin.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (acc) => {
    setEditingAccount(acc);
    setEditData({
      fullName: acc.fullName || '',
      email: acc.email || '',
      phone: acc.phone || '',
      cccd: acc.cccd || '',
      gender: acc.gender || 'Nam',
      status: acc.status || 'ACTIVE',
    });
    setEditError('');
  };

  const handleUpdateAccount = async (e) => {
    e.preventDefault();
    if (!editingAccount) return;
    setEditError('');
    if (!editData.fullName.trim() || !editData.cccd.trim()) {
      setEditError('Vui lòng nhập đầy đủ Họ tên và số CCCD.');
      return;
    }

    setSubmitting(true);
    try {
      await adminSuccessionService.updateAdminAccount(editingAccount.id, editData);
      showToast(`Đã cập nhật tài khoản "${editingAccount.username}" thành công!`);
      if (editingAccount.id === currentUser?.id && refreshCurrentUser) {
        await refreshCurrentUser();
      }
      setEditingAccount(null);
      loadAccounts();
    } catch (err) {
      setEditError(err.message || 'Không thể cập nhật tài khoản Admin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewDetail = async (userId) => {
    try {
      const detail = await adminSuccessionService.getAdminAccountDetail(userId);
      setDetailAccount(detail);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return;
    setSubmitting(true);
    try {
      await adminSuccessionService.deactivateAdminAccount(deactivateTarget.id);
      showToast(`Đã vô hiệu hóa tài khoản ${deactivateTarget.username} (INACTIVE).`);
      setDeactivateTarget(null);
      loadAccounts();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDesignateSuccessor = async () => {
    if (!successorTarget) return;
    setSubmitting(true);
    try {
      await adminSuccessionService.designateSuccessor(successorTarget.id);
      showToast(`Đã chỉ định ${successorTarget.fullName} (${successorTarget.username}) làm Admin kế nhiệm!`);
      setSuccessorTarget(null);
      loadAccounts();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const hasFilters = Boolean(filters.keyword || filters.role || filters.status || filters.isSuccessor);

  const resetFilters = () =>
    setFilters({ keyword: '', role: '', status: '', isSuccessor: '', page: 0 });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Quản lý tài khoản Admin</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Tạo tài khoản Admin mới, theo dõi trạng thái hoạt động, vô hiệu hóa và chỉ định người kế nhiệm
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="h-10 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium rounded-[8px] flex items-center gap-2 transition self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm Admin</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.keyword}
            onChange={(e) => setFilters((f) => ({ ...f, keyword: e.target.value, page: 0 }))}
            placeholder="Tìm username, họ tên, mã tài khoản..."
            className="w-full h-9 pl-9 pr-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
          />
        </div>
        <select
          value={filters.role}
          onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value, page: 0 }))}
          className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
        >
          <option value="">Tất cả vai trò</option>
          <option value="ADMIN_ROOT">ADMIN_ROOT</option>
          <option value="ADMIN">ADMIN</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 0 }))}
          className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
          <option value="LOCKED">LOCKED</option>
        </select>
        <select
          value={filters.isSuccessor}
          onChange={(e) => setFilters((f) => ({ ...f, isSuccessor: e.target.value, page: 0 }))}
          className="h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
        >
          <option value="">Người kế nhiệm: Tất cả</option>
          <option value="YES">Có (Đang kế nhiệm)</option>
          <option value="NO">Không</option>
        </select>
        <ResetFilterButton onClick={resetFilters} disabled={!hasFilters} />
      </div>

      {/* Accounts Table */}
      <StateContainer
        loading={loading}
        error={error}
        isEmpty={accounts.length === 0}
        emptyTitle="Chưa có tài khoản phù hợp"
        emptyDescription="Không tìm thấy tài khoản nào khớp với điều kiện lọc."
        onRetry={loadAccounts}
        onResetEmpty={resetFilters}
      >
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3.5 px-4 text-center w-12">STT</th>
                  <th className="py-3.5 px-4">Mã TK</th>
                  <th className="py-3.5 px-4">Username</th>
                  <th className="py-3.5 px-4">Họ tên</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Số điện thoại</th>
                  <th className="py-3.5 px-4 text-center">Vai trò</th>
                  <th className="py-3.5 px-4 text-center">Trạng thái</th>
                  <th className="py-3.5 px-4 text-center">Kế nhiệm</th>
                  <th className="py-3.5 px-4">Ngày tạo</th>
                  <th className="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {accounts.map((acc, idx) => (
                  <tr key={acc.id} className="hover:bg-[#F0FDFA]/50 transition">
                    <td className="py-3.5 px-4 text-center tabular-nums text-[#64748B]">
                      {pagination.page * pagination.size + idx + 1}
                    </td>
                    <td className="py-3.5 px-4 font-medium tabular-nums text-[#0F172A]">{acc.id}</td>
                    <td className="py-3.5 px-4 font-semibold text-[#0F172A]">{acc.username}</td>
                    <td className="py-3.5 px-4 font-medium text-[#0F172A]">{acc.fullName}</td>
                    <td className="py-3.5 px-4 text-[#475569]">{acc.email || '—'}</td>
                    <td className="py-3.5 px-4 tabular-nums text-[#475569]">{acc.phone || '—'}</td>
                    <td className="py-3.5 px-4 text-center">
                      <StatusBadge status={acc.role} />
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <StatusBadge status={acc.status} />
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {acc.isSuccessor ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F0FDFA] text-[#0D9488] border border-[#CCFBF1]">
                          Có
                        </span>
                      ) : (
                        <span className="text-xs text-[#94A3B8]">Không</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-xs text-[#64748B]">
                      {formatDateTime(acc.createdAt)}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleViewDetail(acc.id)}
                          title="Xem chi tiết"
                          className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(acc)}
                          title="Chỉnh sửa & cập nhật trạng thái"
                          className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] transition"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {acc.role === 'ADMIN' && acc.status === 'ACTIVE' && !acc.isSuccessor && (
                          <button
                            type="button"
                            onClick={() => setSuccessorTarget(acc)}
                            title="Chỉ định kế nhiệm"
                            className="p-1.5 rounded-[6px] text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] transition"
                          >
                            <UserCheck className="w-4 h-4" />
                          </button>
                        )}
                        {acc.role === 'ADMIN' && acc.status !== 'INACTIVE' && (
                          <button
                            type="button"
                            onClick={() => setDeactivateTarget(acc)}
                            title="Vô hiệu hóa tài khoản"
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
            page={pagination.page}
            size={pagination.size}
            totalElements={pagination.totalElements}
            totalPages={pagination.totalPages}
            onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
          />
        </div>
      </StateContainer>

      {/* Modal Create Admin Account */}
      <Modal
        open={createOpen}
        title="Tạo tài khoản Admin mới"
        subtitle="Tài khoản mới được khởi tạo với vai trò ADMIN và trạng thái ACTIVE."
        maxWidth="max-w-[540px]"
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreateAccount} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-red-200 text-xs text-[#DC2626]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Username <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.username}
                onChange={(e) => setFormData((d) => ({ ...d, username: e.target.value }))}
                placeholder="VD: admin07"
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Mật khẩu ban đầu <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData((d) => ({ ...d, password: e.target.value }))}
                placeholder="Nhập mật khẩu..."
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Xác nhận mật khẩu <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="password"
                required
                minLength={8}
                maxLength={64}
                value={formData.confirmPassword}
                onChange={(e) =>
                  setFormData((d) => ({
                    ...d,
                    confirmPassword: e.target.value,
                  }))
                }
                placeholder="Nhập lại mật khẩu..."
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Họ và tên <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={(e) => setFormData((d) => ({ ...d, fullName: e.target.value }))}
                placeholder="VD: Nguyễn Văn B"
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Email liên hệ</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((d) => ({ ...d, email: e.target.value }))}
                placeholder="admin@bluemoon.vn"
                className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Số điện thoại</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData((d) => ({ ...d, phone: e.target.value }))}
                placeholder="09xx xxx xxx"
                className="w-full h-9 px-3 text-sm tabular-nums border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                CCCD <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.cccd}
                onChange={(e) => setFormData((d) => ({ ...d, cccd: e.target.value }))}
                placeholder="12 chữ số"
                className="w-full h-9 px-3 text-sm tabular-nums border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Giới tính</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData((d) => ({ ...d, gender: e.target.value }))}
                className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
              >
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">Vai trò (Mặc định)</label>
              <input
                type="text"
                readOnly
                value="ADMIN"
                className="w-full h-9 px-3 text-xs font-semibold bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] text-[#475569]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">Trạng thái (Mặc định)</label>
              <input
                type="text"
                readOnly
                value="ACTIVE"
                className="w-full h-9 px-3 text-xs font-semibold bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] text-[#059669]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium rounded-[8px] disabled:opacity-60"
            >
              {submitting ? 'Đang lưu...' : 'Lưu tài khoản'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Edit & Update Admin Account Status */}
      <Modal
        open={Boolean(editingAccount)}
        title={`Chỉnh sửa tài khoản ${editingAccount?.username || ''}`}
        subtitle="RootAdmin cập nhật thông tin hồ sơ và trạng thái hoạt động của tài khoản Admin."
        maxWidth="max-w-[540px]"
        onClose={() => setEditingAccount(null)}
      >
        {editingAccount && (
          <form onSubmit={handleUpdateAccount} className="space-y-4">
            {editError && (
              <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-red-200 text-xs text-[#DC2626]">
                {editError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Username</label>
                <input
                  type="text"
                  readOnly
                  value={editingAccount.username}
                  className="w-full h-9 px-3 text-sm font-semibold bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] text-[#475569]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Vai trò</label>
                <input
                  type="text"
                  readOnly
                  value={editingAccount.role}
                  className="w-full h-9 px-3 text-sm font-semibold bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] text-[#475569]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#0F172A] mb-1">
                  Họ và tên <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editData.fullName}
                  onChange={(e) => setEditData((d) => ({ ...d, fullName: e.target.value }))}
                  className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">Email liên hệ</label>
                <input
                  type="email"
                  value={editData.email}
                  onChange={(e) => setEditData((d) => ({ ...d, email: e.target.value }))}
                  className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">Số điện thoại</label>
                <input
                  type="text"
                  value={editData.phone}
                  onChange={(e) => setEditData((d) => ({ ...d, phone: e.target.value }))}
                  className="w-full h-9 px-3 text-sm tabular-nums border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">
                  CCCD <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editData.cccd}
                  onChange={(e) => setEditData((d) => ({ ...d, cccd: e.target.value }))}
                  className="w-full h-9 px-3 text-sm tabular-nums border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">Giới tính</label>
                <select
                  value={editData.gender}
                  onChange={(e) => setEditData((d) => ({ ...d, gender: e.target.value }))}
                  className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px]"
                >
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                  <option value="Khác">Khác</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#0F172A] mb-1">
                  Trạng thái tài khoản
                </label>
                <select
                  disabled={editingAccount.role === 'ADMIN_ROOT'}
                  value={editData.status}
                  onChange={(e) => setEditData((d) => ({ ...d, status: e.target.value }))}
                  className="w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] disabled:bg-[#F8FAFC] disabled:text-[#64748B]"
                >
                  <option value="ACTIVE">ACTIVE (Đang hoạt động)</option>
                  <option value="INACTIVE">INACTIVE (Ngừng hoạt động)</option>
                  <option value="LOCKED">LOCKED (Đã khóa)</option>
                </select>
                {editingAccount.role === 'ADMIN_ROOT' && (
                  <p className="text-[11px] text-[#64748B] mt-1">
                    Tài khoản ADMIN_ROOT đang nắm quyền luôn ở trạng thái ACTIVE.
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium rounded-[8px] disabled:opacity-60"
              >
                {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Detail Account Modal */}
      <Modal
        open={Boolean(detailAccount)}
        title={`Chi tiết tài khoản ${detailAccount?.username || ''}`}
        onClose={() => setDetailAccount(null)}
      >
        {detailAccount && (
          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Mã tài khoản:</span>
                <span className="font-semibold tabular-nums">{detailAccount.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Username:</span>
                <span className="font-semibold text-[#0F172A]">{detailAccount.username}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Họ tên:</span>
                <span className="font-medium text-[#0F172A]">{detailAccount.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Email / SĐT:</span>
                <span>
                  {detailAccount.email || '—'} • {detailAccount.phone || '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">CCCD / Giới tính:</span>
                <span className="tabular-nums">
                  {detailAccount.cccd || '—'} • {detailAccount.gender || '—'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#64748B]">Vai trò / Trạng thái:</span>
                <div className="flex items-center gap-1.5">
                  <StatusBadge status={detailAccount.role} />
                  <StatusBadge status={detailAccount.status} />
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Người kế nhiệm:</span>
                <span className="font-semibold text-[#0D9488]">{detailAccount.isSuccessor ? 'Có' : 'Không'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Người tạo / Ngày tạo:</span>
                <span className="tabular-nums">
                  {detailAccount.createdBy || '—'} • {formatDateTime(detailAccount.createdAt)}
                </span>
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setDetailAccount(null)}
                className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm Deactivate Account */}
      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        title="Xác nhận vô hiệu hóa tài khoản Admin"
        description="Tài khoản sẽ được chuyển sang trạng thái INACTIVE và không thể đăng nhập, nhưng toàn bộ lịch sử nghiệp vụ vẫn được bảo toàn."
        details={
          deactivateTarget
            ? [
              { label: 'Username', value: deactivateTarget.username },
              { label: 'Họ tên', value: deactivateTarget.fullName },
              { label: 'Vai trò', value: deactivateTarget.role },
              { label: 'Trạng thái hiện tại', value: deactivateTarget.status },
            ]
            : []
        }
        confirmLabel="Xác nhận vô hiệu hóa"
        danger
        loading={submitting}
        onConfirm={handleConfirmDeactivate}
        onClose={() => setDeactivateTarget(null)}
      />

      {/* Confirm Designate Successor */}
      <ConfirmDialog
        open={Boolean(successorTarget)}
        title="Xác nhận chỉ định Admin kế nhiệm"
        description="Nếu RootAdmin hiện tại quá thời hạn 7 ngày không xác nhận hoạt động, tài khoản kế nhiệm này sẽ tự động được nâng lên ADMIN_ROOT."
        details={
          successorTarget
            ? [
              { label: 'Username', value: successorTarget.username },
              { label: 'Họ tên', value: successorTarget.fullName },
              { label: 'Trạng thái', value: successorTarget.status },
            ]
            : []
        }
        confirmLabel="Chỉ định kế nhiệm"
        loading={submitting}
        onConfirm={handleConfirmDesignateSuccessor}
        onClose={() => setSuccessorTarget(null)}
      />
    </div>
  );
}
