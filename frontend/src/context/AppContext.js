import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { isMockMode, setApiMode as persistApiMode } from '../services/apiClient';
import { resetMockDb } from '../services/mockDatabase';
import { authService, clearAuthSession, normalizeUser } from '../services/authService';

const AppContext = createContext(null);

export function AppProvider({ children, initialUser = null }) {
  const [toasts, setToasts] = useState([]);
  const [mockMode, setMockMode] = useState(isMockMode());
  const [uiPreviewState, setUiPreviewState] = useState('normal'); // normal | loading | empty | error
  const [currentUser, setCurrentUser] = useState(() => (initialUser ? normalizeUser(initialUser) : null));
  const [authLoading, setAuthLoading] = useState(!initialUser);

  const showToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshCurrentUser = useCallback(async () => {
    if (initialUser) {
      setCurrentUser(normalizeUser(initialUser));
      setAuthLoading(false);
      return;
    }
    setAuthLoading(true);
    try {
      const user = await authService.fetchCurrentUser();
      setCurrentUser(user);
    } finally {
      setAuthLoading(false);
    }
  }, [initialUser]);

  useEffect(() => {
    refreshCurrentUser();
  }, [refreshCurrentUser, mockMode]);

  useEffect(() => {
    const handleAuthChanged = () => {
      refreshCurrentUser();
    };
    const handleUnauthorized = () => {
      clearAuthSession();
      setCurrentUser(null);
      showToast('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.', 'error');
    };

    window.addEventListener('storage', handleAuthChanged);
    window.addEventListener('bluemoon:auth-changed', handleAuthChanged);
    window.addEventListener('bluemoon:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('storage', handleAuthChanged);
      window.removeEventListener('bluemoon:auth-changed', handleAuthChanged);
      window.removeEventListener('bluemoon:unauthorized', handleUnauthorized);
    };
  }, [refreshCurrentUser, showToast]);

  const login = useCallback(
    async (credentials) => {
      const user = await authService.login(credentials);
      setCurrentUser(user);
      showToast(`Đăng nhập thành công (${user.fullName || user.username})`, 'success');
      return user;
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setCurrentUser(null);
    showToast('Đăng xuất thành công', 'success');
  }, [showToast]);

  const toggleApiMode = useCallback(() => {
    const next = !mockMode;
    persistApiMode(next ? 'mock' : 'live');
    setMockMode(next);
    showToast(
      next
        ? 'Đã chuyển sang chế độ Dữ liệu mẫu (Mock API)'
        : 'Đã chuyển sang chế độ Kết nối Backend (/api/v1)',
      'info'
    );
  }, [mockMode, showToast]);

  const handleResetDemoData = useCallback(() => {
    resetMockDb();
    showToast('Đã khôi phục dữ liệu mẫu ban đầu!', 'success');
    window.location.reload();
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        showToast,
        mockMode,
        toggleApiMode,
        handleResetDemoData,
        uiPreviewState,
        setUiPreviewState,
        currentUser,
        authLoading,
        login,
        logout,
        refreshCurrentUser,
      }}
    >
      {children}

      {/* Global Toast Container */}
      <div className="fixed top-5 right-5 z-[60] flex flex-col gap-3 pointer-events-none">
        {toasts.map((toast) => {
          const isError = toast.type === 'error';
          const isInfo = toast.type === 'info';
          const borderColor = isError
            ? 'border-l-[#DC2626]'
            : isInfo
            ? 'border-l-amber-500'
            : 'border-l-[#0D9488]';
          const iconColor = isError
            ? 'text-[#DC2626]'
            : isInfo
            ? 'text-amber-600'
            : 'text-[#0D9488]';
          const Icon = isError ? AlertCircle : isInfo ? Info : CheckCircle2;

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto w-80 bg-white border border-[#E2E8F0] border-l-4 ${borderColor} rounded-[10px] shadow-lg p-3.5 flex items-start gap-2.5 text-xs text-[#0F172A] animate-fade-in`}
            >
              <Icon className={`w-4 h-4 ${iconColor} shrink-0 mt-0.5`} />
              <div className="flex-1 font-medium leading-relaxed">{toast.message}</div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-[#94A3B8] hover:text-[#0F172A]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
