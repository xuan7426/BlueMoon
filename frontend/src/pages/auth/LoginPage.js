import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Database, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { authService, MOCK_ADMIN_ACCOUNTS } from '../../services/authService';

export default function LoginPage() {
  const { login, mockMode, toggleApiMode, showToast } = useApp();

  const [step, setStep] = useState('login'); // 'login' | 'forgot' | 'reset'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot & Reset Password state
  const [forgotUsername, setForgotUsername] = useState('');
  const [forgotCccd, setForgotCccd] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const switchStep = (nextStep) => {
    setStep(nextStep);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleSubmitLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      await login({ username, password });
    } catch (err) {
      setErrorMsg(err.message || 'Đăng nhập thất bại. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const res = await authService.requestPasswordReset({
        username: forgotUsername,
        cccd: forgotCccd,
      });
      setResetToken(res?.resetToken || res?.token || '');
      setNewPassword('');
      setConfirmPassword('');
      switchStep('reset');
    } catch (err) {
      setErrorMsg(err.message || 'Xác thực thông tin thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (newPassword !== confirmPassword) {
      setErrorMsg('Mật khẩu xác nhận không trùng khớp.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('Mật khẩu không đáp ứng điều kiện bảo mật (tối thiểu 6 ký tự).');
      return;
    }

    setSubmitting(true);
    try {
      await authService.confirmPasswordReset({
        resetToken,
        newPassword,
        confirmPassword,
      });
      showToast('Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.');
      setUsername(forgotUsername);
      setPassword('');
      setResetToken('');
      setStep('login');
      setSuccessMsg('Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.');
    } catch (err) {
      setErrorMsg(err.message || 'Không thể đặt lại mật khẩu.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillMockAccount = (acc) => {
    setUsername(acc.username);
    setPassword(acc.password);
    setErrorMsg('');
    setSuccessMsg('');
  };

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Subtle Geometric Teal Accents */}
      <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-teal-50 border border-teal-100/80 pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-[480px] h-[480px] rounded-full bg-teal-50/70 border border-teal-100/60 pointer-events-none" />

      <div className="w-full max-w-[430px] bg-white border border-[#E2E8F0] rounded-[12px] p-8 relative z-10 animate-fade-in shadow-sm">
        {/* Logo BlueMoon */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-11 h-11 rounded-[10px] bg-[#0D9488] flex items-center justify-center text-white mb-3.5">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M19 3v4M21 5h-4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span className="text-xs font-semibold tracking-widest uppercase text-[#0D9488] mb-1">
            BlueMoon Residence
          </span>
          <h1 className="text-[22px] font-semibold text-[#0F172A] tracking-tight">
            {step === 'login' && 'Đăng nhập hệ thống'}
            {step === 'forgot' && 'Xác thực thông tin cá nhân'}
            {step === 'reset' && 'Đặt lại mật khẩu'}
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            {step === 'login' && 'Cổng quản trị vận hành & thu phí cư dân'}
            {step === 'forgot' && 'Nhập Username và số CCCD để khôi phục mật khẩu'}
            {step === 'reset' && 'Thiết lập mật khẩu mới cho tài khoản của bạn'}
          </p>
        </div>

        {/* Success Alert */}
        {successMsg && (
          <div className="mb-5 p-3 rounded-[8px] bg-[#ECFDF5] border border-emerald-200 flex items-start gap-2.5 text-xs text-[#059669]">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && (
          <div className="mb-5 p-3 rounded-[8px] bg-[#FEF2F2] border border-red-200 flex items-start gap-2.5 text-xs text-[#DC2626]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* STEP 1: LOGIN */}
        {step === 'login' && (
          <form onSubmit={handleSubmitLogin} className="space-y-4">
            <div>
              <label className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                Username <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập tên đăng nhập..."
                className="w-full h-10 px-3.5 text-sm bg-white border border-[#E2E8F0] rounded-[8px] text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-teal-100 transition"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[13px] font-medium text-[#0F172A]">
                  Password <span className="text-[#DC2626]">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotUsername(username);
                    setForgotCccd('');
                    switchStep('forgot');
                  }}
                  className="text-xs font-medium text-[#0D9488] hover:underline"
                >
                  Quên mật khẩu?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu..."
                  className="w-full h-10 pl-3.5 pr-10 text-sm bg-white border border-[#E2E8F0] rounded-[8px] text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-teal-100 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  title="Hiển thị mật khẩu"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A] p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium rounded-[8px] transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{submitting ? 'Đang xác thực...' : 'Đăng nhập'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* STEP 2: FORGOT PASSWORD (VERIFY USERNAME + CCCD) */}
        {step === 'forgot' && (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                Username <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={forgotUsername}
                onChange={(e) => setForgotUsername(e.target.value)}
                placeholder="Nhập tên đăng nhập..."
                className="w-full h-10 px-3.5 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                CCCD <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={forgotCccd}
                onChange={(e) => setForgotCccd(e.target.value)}
                placeholder="Nhập số căn cước công dân..."
                className="w-full h-10 px-3.5 text-sm tabular-nums bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-teal-100"
              />
            </div>

            {mockMode && (
              <p className="text-[11px] text-[#64748B]">
                Gợi ý CCCD mẫu: <code>admin_root</code> → <code>001085001122</code> • <code>admin02</code> →{' '}
                <code>001190002233</code>
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium rounded-[8px] transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{submitting ? 'Đang kiểm tra...' : 'Xác nhận'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => switchStep('login')}
              className="w-full h-9 text-xs font-medium text-[#475569] hover:text-[#0F172A] flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại trang đăng nhập</span>
            </button>
          </form>
        )}

        {/* STEP 3: RESET PASSWORD */}
        {step === 'reset' && (
          <form onSubmit={handleConfirmReset} className="space-y-4">
            <div>
              <label className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                Mật khẩu mới <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)..."
                  className="w-full h-10 pl-3.5 pr-10 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-teal-100"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((s) => !s)}
                  title="Hiển thị mật khẩu"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A] p-1"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                Xác nhận mật khẩu <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type={showNewPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới..."
                className="w-full h-10 px-3.5 text-sm bg-white border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium rounded-[8px] transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{submitting ? 'Đang cập nhật...' : 'Xác nhận đặt lại mật khẩu'}</span>
            </button>

            <button
              type="button"
              onClick={() => switchStep('login')}
              className="w-full h-9 text-xs font-medium text-[#475569] hover:text-[#0F172A] flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại</span>
            </button>
          </form>
        )}

        {/* Mock Quick Accounts Helper */}
        {mockMode && step === 'login' && (
          <div className="mt-5 pt-4 border-t border-[#E2E8F0] space-y-2">
            <div className="text-[11px] font-medium text-[#64748B]">
              Tài khoản mẫu kiểm thử (mật khẩu: <code className="text-[#0F172A]">123</code>):
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {MOCK_ADMIN_ACCOUNTS.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => fillMockAccount(acc)}
                  className="px-3 py-2 rounded-[8px] bg-[#F8FAFC] hover:bg-[#F0FDFA] border border-[#E2E8F0] hover:border-[#CCFBF1] text-left text-xs flex items-center justify-between transition"
                >
                  <span>
                    <strong className="text-[#0F172A]">{acc.fullName}</strong>{' '}
                    <span className="text-[#64748B]">({acc.username})</span>
                  </span>
                  <span className="text-[10px] font-semibold text-[#0D9488]">{acc.role}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
          <span className="text-[#94A3B8]">Chế độ kết nối:</span>
          <button
            type="button"
            onClick={toggleApiMode}
            className="px-2.5 py-1 rounded-[6px] font-medium bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] flex items-center gap-1.5"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{mockMode ? 'Mock API' : 'Live /api/v1'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
