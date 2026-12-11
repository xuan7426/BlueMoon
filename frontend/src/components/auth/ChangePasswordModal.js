import React, { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { authService } from '../../services/authService';
import Modal from '../common/Modal';

export default function ChangePasswordModal({ open, onClose }) {
  const { showToast } = useApp();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPwd(false);
      setErrorMsg('');
    }
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (newPassword !== confirmPassword) {
      setErrorMsg('Mật khẩu xác nhận không trùng khớp.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('Mật khẩu mới không đạt yêu cầu (tối thiểu 6 ký tự).');
      return;
    }

    setSubmitting(true);
    try {
      await authService.changeMyPassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      showToast('Đổi mật khẩu thành công!');
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Không thể đổi mật khẩu.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} title="Đổi mật khẩu" maxWidth="max-w-[440px]" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-[8px] bg-[#FEF2F2] border border-red-200 text-xs text-[#DC2626]">
            {errorMsg}
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-medium text-[#0F172A] block mb-1">
              Mật khẩu hiện tại <span className="text-[#DC2626]">*</span>
            </label>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Nhập mật khẩu đang sử dụng..."
                className="w-full h-9 pl-3 pr-9 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
              />
              <button
                type="button"
                onClick={() => setShowPwd((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A]"
              >
                {showPwd ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="font-medium text-[#0F172A] block mb-1">
              Mật khẩu mới <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự..."
              className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          <div>
            <label className="font-medium text-[#0F172A] block mb-1">
              Xác nhận mật khẩu mới <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới..."
              className="w-full h-9 px-3 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 bg-white border border-[#E2E8F0] text-xs font-medium rounded-[8px]"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="h-9 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-medium rounded-[8px] disabled:opacity-60"
          >
            {submitting ? 'Đang xử lý...' : 'Xác nhận'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
