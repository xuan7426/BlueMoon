import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Calculator,
  Car,
  ChevronDown,
  ChevronRight,
  Database,
  FileSpreadsheet,
  HandHeart,
  History,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ParkingSquare,
  Receipt,
  RefreshCw,
  Search,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { searchStatsService } from '../../services/searchStatsService';

const NAV_GROUPS = [
  {
    title: 'Thống kê & Tra cứu',
    items: [
      { to: '/statistics/fees', label: 'Thống kê thu phí (UC34)', icon: BarChart3 },
      { to: '/statistics/contributions', label: 'Đóng góp tự nguyện (UC35)', icon: HandHeart },
      { to: '/search', label: 'Tra cứu tổng hợp (UC33)', icon: Search },
    ],
  },
  {
    title: 'Khoản thu & Thu phí',
    items: [
      { to: '/fees', label: 'Danh mục khoản thu (UC20-22)', icon: FileSpreadsheet },
      { to: '/fee-periods', label: 'Lập phí phải đóng (UC23)', icon: Calculator },
      { to: '/payments/collect', label: 'Ghi nhận thu phí (UC24)', icon: Receipt },
      { to: '/payments/history', label: 'Lịch sử thu phí (UC25)', icon: History },
    ],
  },
  {
    title: 'Phương tiện & Dịch vụ',
    items: [
      { to: '/vehicles', label: 'Phương tiện đăng ký (UC26-27)', icon: Car },
      { to: '/parking-fees', label: 'Phí gửi xe tháng (UC28-29)', icon: ParkingSquare },
      { to: '/service-fees', label: 'Phí dịch vụ & Chỉ số (UC30-32)', icon: Zap },
    ],
  },
];

const ROUTE_TITLES = {
  '/fees': 'Danh mục khoản thu (UC20 – UC22)',
  '/fee-periods': 'Lập danh sách phí phải đóng (UC23)',
  '/payments/collect': 'Ghi nhận thu phí & Biên lai (UC24)',
  '/payments/history': 'Tra cứu lịch sử thu phí (UC25)',
  '/vehicles': 'Quản lý phương tiện đăng ký (UC26 – UC27)',
  '/parking-fees': 'Lập & Theo dõi phí gửi xe tháng (UC28 – UC29)',
  '/service-fees': 'Phí dịch vụ, chỉ số & Theo dõi thu (UC30 – UC32)',
  '/search': 'Tra cứu tìm kiếm thông tin tổng hợp (UC33)',
  '/statistics/fees': 'Thống kê tình hình thu phí (UC34)',
  '/statistics/contributions': 'Thống kê khoản đóng góp tự nguyện (UC35)',
};

export default function AppShell({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [quickResults, setQuickResults] = useState(null);
  const [quickOpen, setQuickOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const searchRef = useRef(null);
  const userMenuRef = useRef(null);

  const {
    mockMode,
    toggleApiMode,
    handleResetDemoData,
    uiPreviewState,
    setUiPreviewState,
    currentUser,
    logout,
    showToast,
  } = useApp();

  const breadcrumb = ROUTE_TITLES[location.pathname] || 'Hệ thống quản lý BlueMoon';

  useEffect(() => {
    const handleOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setQuickOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const q = quickQuery.trim();
    if (!q) {
      setQuickResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await searchStatsService.globalSearch({ keyword: q });
        setQuickResults(res);
      } catch {
        setQuickResults(null);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [quickQuery]);

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && quickQuery.trim()) {
      setQuickOpen(false);
      navigate(`/search?q=${encodeURIComponent(quickQuery.trim())}`);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      {/* LEFT SIDEBAR */}
      <aside
        style={{ width: collapsed ? '72px' : '256px' }}
        className="shrink-0 bg-white border-r border-[#E2E8F0] flex flex-col justify-between transition-all duration-200 z-30 no-print"
      >
        <div className="overflow-y-auto flex-1">
          {/* Brand Header */}
          <div className="h-16 px-4 border-b border-[#E2E8F0] flex items-center justify-between">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-[8px] bg-[#0D9488] flex items-center justify-center text-white shrink-0">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              {!collapsed && (
                <div className="truncate">
                  <span className="font-semibold text-[15px] tracking-tight text-[#0F172A] block leading-none">
                    BlueMoon
                  </span>
                  <span className="text-[11px] text-[#64748B] block mt-0.5">Apartment OS • UC20–35</span>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="text-[#94A3B8] hover:text-[#0F172A] p-1 rounded-[6px] hover:bg-slate-100"
              title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          </div>

          {/* Navigation Menu */}
          <nav className="p-3 space-y-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="space-y-1">
                {!collapsed && (
                  <div className="px-3 pt-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    {group.title}
                  </div>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setUiPreviewState('normal')}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `w-full flex items-center gap-3 px-3 py-2 rounded-[8px] text-[13px] transition ${
                          isActive
                            ? 'bg-[#F0FDFA] text-[#0D9488] font-semibold'
                            : 'text-[#475569] font-medium hover:bg-slate-50 hover:text-[#0F172A]'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Sidebar Footer */}
        {!collapsed && (
          <div className="p-3 border-t border-[#E2E8F0]">
            <div className="p-3 rounded-[10px] bg-[#F0FDFA] border border-[#CCFBF1] text-xs">
              <div className="flex items-center justify-between font-medium text-[#0F766E]">
                <span>Phạm vi Frontend</span>
                <span className="font-semibold">UC20 – UC35</span>
              </div>
              <p className="text-[11px] text-[#64748B] mt-1 leading-relaxed">
                Chuẩn RESTful <code className="text-[#0D9488]">/api/v1</code> • Chế độ{' '}
                <strong>{mockMode ? 'Mock Data' : 'Live API'}</strong>
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* RIGHT MAIN WRAPPER */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOP HEADER (64px) */}
        <header className="h-16 bg-white border-b border-[#E2E8F0] px-6 flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-[#94A3B8] shrink-0">BlueMoon</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
            <span className="font-medium text-[#0F172A] truncate">{breadcrumb}</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Global Search (UC33) */}
            <div ref={searchRef} className="relative hidden md:block w-72 lg:w-80">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => {
                  setQuickQuery(e.target.value);
                  setQuickOpen(true);
                }}
                onFocus={() => setQuickOpen(true)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Tra cứu căn hộ, biển số, SĐT (UC33)..."
                className="w-full h-9 pl-9 pr-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] text-[#0F172A] placeholder-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#0D9488] transition"
              />
              {quickOpen && quickQuery.trim() && quickResults && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#E2E8F0] rounded-[10px] shadow-lg p-2 z-40 text-xs max-h-80 overflow-y-auto space-y-1">
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase text-[#94A3B8] flex items-center justify-between">
                    <span>Kết quả tra cứu nhanh (UC33)</span>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickOpen(false);
                        navigate(`/search?q=${encodeURIComponent(quickQuery.trim())}`);
                      }}
                      className="text-[#0D9488] hover:underline normal-case"
                    >
                      Xem tất cả →
                    </button>
                  </div>
                  {quickResults.apartments.slice(0, 2).map((a) => (
                    <button
                      key={a.code}
                      type="button"
                      onClick={() => {
                        setQuickOpen(false);
                        navigate(`/search?q=${encodeURIComponent(a.code)}`);
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-[6px] hover:bg-[#F0FDFA] flex items-center justify-between"
                    >
                      <span>
                        <strong className="text-[#0D9488]">Căn hộ {a.code}</strong> • {a.ownerName}
                      </span>
                      <span className="text-[11px] text-[#64748B]">Tầng {a.floor} • {a.area}m²</span>
                    </button>
                  ))}
                  {quickResults.vehicles.slice(0, 2).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setQuickOpen(false);
                        navigate(`/vehicles?q=${encodeURIComponent(v.licensePlate)}`);
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-[6px] hover:bg-[#F0FDFA] flex items-center justify-between"
                    >
                      <span>
                        <strong className="text-[#0F172A]">{v.licensePlate}</strong> ({v.brand})
                      </span>
                      <span className="text-[11px] text-[#64748B]">Căn {v.apartmentCode}</span>
                    </button>
                  ))}
                  {quickResults.payments.slice(0, 2).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setQuickOpen(false);
                        navigate(`/payments/history?q=${encodeURIComponent(p.paymentCode)}`);
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-[6px] hover:bg-[#F0FDFA] flex items-center justify-between"
                    >
                      <span>
                        <strong className="text-[#0F172A]">{p.paymentCode}</strong> • Căn {p.apartmentCode}
                      </span>
                      <span className="text-[11px] text-[#059669] tabular-nums">
                        {new Intl.NumberFormat('vi-VN').format(p.amountReceived)} ₫
                      </span>
                    </button>
                  ))}
                  {quickResults.apartments.length === 0 &&
                    quickResults.vehicles.length === 0 &&
                    quickResults.payments.length === 0 && (
                      <div className="px-2.5 py-3 text-center text-[#64748B]">
                        Nhấn Enter để tra cứu chi tiết trên tất cả 6 nhóm dữ liệu.
                      </div>
                    )}
                </div>
              )}
            </div>

            {/* User Account Display */}
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((o) => !o)}
                className="flex items-center gap-2.5 pl-2 pr-2.5 py-1.5 rounded-[8px] hover:bg-slate-50 border border-transparent hover:border-[#E2E8F0] transition"
              >
                <div className="w-8 h-8 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] font-semibold text-xs flex items-center justify-center">
                  {currentUser?.initials || 'AD'}
                </div>
                <div className="text-left hidden sm:block">
                  <div className="text-xs font-semibold text-[#0F172A] leading-tight">
                    {currentUser?.fullName || currentUser?.username || 'Admin'}
                  </div>
                  <div className="text-[10px] font-semibold text-[#0D9488] tracking-wide">
                    {currentUser?.role || 'ADMIN'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-[#E2E8F0] rounded-[12px] shadow-lg py-1.5 z-40 animate-fade-in">
                  <div className="px-3.5 py-2 border-b border-[#E2E8F0]">
                    <p className="text-xs font-semibold text-[#0F172A]">
                      {currentUser?.username || 'admin'}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      {currentUser?.email || currentUser?.role || ''}
                    </p>
                  </div>
                  {mockMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        handleResetDemoData();
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs text-[#0F172A] hover:bg-[#F0FDFA] hover:text-[#0D9488] flex items-center gap-2"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Khôi phục dữ liệu mẫu</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-[#DC2626] hover:bg-[#FEF2F2] flex items-center gap-2 font-medium"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* UI STATES PREVIEW & API MODE BAR (Mục 8.6) */}
        <div className="bg-white border-b border-[#E2E8F0] px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs no-print">
          <div className="flex items-center gap-2 text-[#64748B]">
            <span className="w-2 h-2 rounded-full bg-[#0D9488]" />
            <span>Trạng thái giao diện (Mục 8.6):</span>
            <div className="flex items-center gap-1 ml-1">
              {[
                { key: 'normal', label: 'Normal' },
                { key: 'loading', label: 'Loading' },
                { key: 'empty', label: 'Empty' },
                { key: 'error', label: 'Error' },
              ].map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => setUiPreviewState(st.key)}
                  className={`px-2.5 py-1 rounded-[6px] font-medium transition ${
                    uiPreviewState === st.key
                      ? 'bg-[#0D9488] text-white'
                      : 'text-[#64748B] hover:bg-slate-100'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleApiMode}
              className={`px-2.5 py-1 rounded-[6px] font-medium border flex items-center gap-1.5 transition ${
                mockMode
                  ? 'bg-[#F0FDFA] border-[#CCFBF1] text-[#0D9488]'
                  : 'bg-[#ECFDF5] border-emerald-200 text-[#059669]'
              }`}
              title="Chuyển đổi giữa Mock API và Backend API (/api/v1)"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{mockMode ? 'Mock API Mode (Đang bật)' : 'Live Backend (/api/v1)'}</span>
            </button>
            <button
              type="button"
              onClick={() => showToast('Thao tác đồng bộ dữ liệu thành công!', 'success')}
              className="px-2.5 py-1 rounded-[6px] font-medium text-[#0D9488] bg-[#F0FDFA] border border-[#CCFBF1] hover:bg-teal-100 transition"
            >
              Test Toast
            </button>
          </div>
        </div>

        {/* MAIN WORKSPACE */}
        <main className="flex-1 p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
