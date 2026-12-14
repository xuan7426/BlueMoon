import React, { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { authService } from '../../services/authService';
import { formatDateTime } from '../../utils/formatters';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';

export default function ProfileModal({ open, onClose }) {
  const { showToast, refreshCurrentUser } = useApp();

  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({ fullName: '', email: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setEditing(false);
    setErrorMsg('');
    setLoading(true);
    authService
      .getMyProfile()
      .then((data) => {
        setProfile(data);
        setFormData({
          fullName: data?.fullName || '',
          email: data?.email || '',
          phone: data?.phone || '',
        });
      })
      .catch((err) => {
        setErrorMsg(err.message || 'Không thể tải thông tin cá nhân.');
      })
      .finally(() => setLoading(false));
  }, [open]);

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!formData.fullName.trim()) {
      setErrorMsg('Họ và tên không được để trống.');
      return;
    }

    setSaving(true);
    try {
      const updated = await authService.updateMyProfile(formData);
      setProfile(updated);
      setEditing(false);
      await refreshCurrentUser();
      showToast('Đã cập nhật thông tin cá nhân thành công!');
    } catch (err) {
      setErrorMsg(err.message || 'Không thể cập nhật thông tin.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Thông tin cá nhân"
      subtitle="Xem thông tin tài khoản và cập nhật thông tin liên hệ"
      maxWidth="max-w-[520px]"
      onClose={onClose}
    >
      {loading && (
        <div className="py-8 text-center text-sm text-[#64748B]">Đang tải thông tin tài khoản...</div>
      )}

      {!loading && profile && (
        <form onSubmit={handleSave} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-red-200 text-xs text-[#DC2626]">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[#64748B] block mb-1">Mã tài khoản (Chỉ đọc)</label>
              <input
                type="text"
                readOnly
                value={profile.id || '—'}
                className="w-full h-9 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] text-[#64748B] tabular-nums"
              />
            </div>
            <div>
              <label className="text-[#64748B] block mb-1">Username (Chỉ đọc)</label>
              <input
                type="text"
                readOnly
                value={profile.username || '—'}
                className="w-full h-9 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] text-[#64748B]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-[#0F172A] font-medium block mb-1">Họ và tên</label>
              <input
                type="text"
                readOnly={!editing}
                required
                value={formData.fullName}
                onChange={(e) => setFormData((d) => ({ ...d, fullName: e.target.value }))}
                className={`w-full h-9 px-3 border border-[#E2E8F0] rounded-[8px] text-sm ${
                  editing
                    ? 'bg-white text-[#0F172A] focus:border-[#0D9488] focus:outline-none'
                    : 'bg-[#F8FAFC] text-[#475569]'
                }`}
              />
            </div>

            <div>
              <label className="text-[#64748B] block mb-1">Giới tính (Chỉ đọc)</label>
              <input
                type="text"
                readOnly
                value={profile.gender || '—'}
                className="w-full h-9 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] text-[#64748B]"
              />
            </div>
            <div>
              <label className="text-[#64748B] block mb-1">CCCD (Chỉ đọc)</label>
              <input
                type="text"
                readOnly
                value={profile.cccd || '—'}
                className="w-full h-9 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] text-[#64748B] tabular-nums"
              />
            </div>

            <div>
              <label className="text-[#0F172A] font-medium block mb-1">Email</label>
              <input
                type="email"
                readOnly={!editing}
                value={formData.email}
                onChange={(e) => setFormData((d) => ({ ...d, email: e.target.value }))}
                className={`w-full h-9 px-3 border border-[#E2E8F0] rounded-[8px] ${
                  editing
                    ? 'bg-white text-[#0F172A] focus:border-[#0D9488] focus:outline-none'
                    : 'bg-[#F8FAFC] text-[#475569]'
                }`}
              />
            </div>
            <div>
              <label className="text-[#0F172A] font-medium block mb-1">Số điện thoại</label>
              <input
                type="text"
                readOnly={!editing}
                value={formData.phone}
                onChange={(e) => setFormData((d) => ({ ...d, phone: e.target.value }))}
                className={`w-full h-9 px-3 border border-[#E2E8F0] rounded-[8px] tabular-nums ${
                  editing
                    ? 'bg-white text-[#0F172A] focus:border-[#0D9488] focus:outline-none'
                    : 'bg-[#F8FAFC] text-[#475569]'
                }`}
              />
            </div>

            <div>
              <label className="text-[#64748B] block mb-1">Vai trò (Chỉ đọc)</label>
              <div className="h-9 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] flex items-center">
                <StatusBadge status={profile.role} />
              </div>
            </div>
            <div>
              <label className="text-[#64748B] block mb-1">Trạng thái (Chỉ đọc)</label>
              <div className="h-9 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] flex items-center">
                <StatusBadge status={profile.status} />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="text-[#64748B] block mb-1">Ngày tạo tài khoản (Chỉ đọc)</label>
              <input
                type="text"
                readOnly
                value={formatDateTime(profile.createdAt)}
                className="w-full h-9 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] text-[#64748B] tabular-nums"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
            >
              Đóng
            </button>
            {!editing ? (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium rounded-[8px] flex items-center gap-1.5"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Chỉnh sửa</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setFormData({
                      fullName: profile.fullName || '',
                      email: profile.email || '',
                      phone: profile.phone || '',
                    });
                    setErrorMsg('');
                  }}
                  className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
                >
                  Hủy sửa
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium rounded-[8px] disabled:opacity-60"
                >
                  {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </>
            )}
          </div>
        </form>
      )}
    </Modal>
  );
}
