import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Building2, Car, FileSpreadsheet, Receipt, Search, Users, Zap } from 'lucide-react';
import { searchStatsService } from '../../services/searchStatsService';
import { formatDateTime, formatVND, VEHICLE_TYPE_LABELS } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import StateContainer from '../../components/common/StateContainer';
import ResetFilterButton from '../../components/common/ResetFilterButton';

const CATEGORY_OPTIONS = [
  { key: 'APARTMENTS', label: 'Căn hộ', icon: Building2 },
  { key: 'RESIDENTS', label: 'Cư dân', icon: Users },
  { key: 'FEES', label: 'Khoản thu', icon: FileSpreadsheet },
  { key: 'PAYMENTS', label: 'Thanh toán', icon: Receipt },
  { key: 'VEHICLES', label: 'Phương tiện', icon: Car },
  { key: 'SERVICE_FEES', label: 'Phí dịch vụ', icon: Zap },
];

export default function GlobalSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [keyword, setKeyword] = useState(searchParams.get('q') || '');
  const [selectedCategories, setSelectedCategories] = useState(CATEGORY_OPTIONS.map((c) => c.key));
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const runSearch = useCallback(async (kw, cats) => {
    setLoading(true);
    setError(null);
    try {
      const res = await searchStatsService.globalSearch({
        keyword: kw,
        categories: cats,
      });
      setResults(res);
    } catch (err) {
      setError(err.message || 'Không thể thực hiện tra cứu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const q = searchParams.get('q') || '';
    setKeyword(q);
    runSearch(q, selectedCategories);
  }, [searchParams, selectedCategories, runSearch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSearchParams(keyword.trim() ? { q: keyword.trim() } : {});
  };

  const toggleCategory = (key) => {
    setSelectedCategories((prev) =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter((k) => k !== key)
          : prev
        : [...prev, key]
    );
  };

  const totalMatches = results
    ? results.apartments.length +
      results.residents.length +
      results.fees.length +
      results.payments.length +
      results.vehicles.length +
      results.serviceFees.length
    : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Tra cứu tìm kiếm thông tin tổng hợp</h1>
        <p className="text-sm text-[#64748B] mt-0.5">
          Tìm kiếm nhanh theo mã căn hộ, tên cư dân, số điện thoại, biển số xe, mã khoản thu hoặc mã giao dịch
        </p>
      </div>

      {/* Search Box & Category Pills */}
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-5 space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Nhập mã căn hộ (A101), tên cư dân, SĐT, biển số (29A-00001), mã giao dịch..."
              className="w-full h-10 pl-10 pr-4 text-sm border border-[#E2E8F0] rounded-[8px] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-teal-100"
            />
          </div>
          <button
            type="submit"
            className="h-10 px-5 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-medium rounded-[8px] transition"
          >
            Tìm kiếm
          </button>
          <ResetFilterButton
            onClick={() => {
              setKeyword('');
              setSelectedCategories(CATEGORY_OPTIONS.map((c) => c.key));
              setSearchParams({});
            }}
            disabled={!Boolean(keyword || selectedCategories.length !== CATEGORY_OPTIONS.length)}
            className="h-10 px-4"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#64748B] mr-1">Nhóm dữ liệu:</span>
          {CATEGORY_OPTIONS.map((cat) => {
            const active = selectedCategories.includes(cat.key);
            const Icon = cat.icon;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => toggleCategory(cat.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border flex items-center gap-1.5 transition ${
                  active
                    ? 'bg-[#F0FDFA] border-[#0D9488] text-[#0D9488]'
                    : 'bg-white border-[#E2E8F0] text-[#64748B] hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      <StateContainer
        loading={loading}
        error={error}
        isEmpty={!loading && totalMatches === 0}
        emptyTitle="Không tìm thấy kết quả phù hợp"
        emptyDescription="Thử nhập từ khóa khác hoặc bật thêm nhóm dữ liệu tìm kiếm."
        onRetry={() => runSearch(keyword, selectedCategories)}
        onResetEmpty={() => {
          setKeyword('');
          setSearchParams({});
        }}
      >
        {results && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Apartments */}
            {results.apartments.length > 0 && (
              <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#0D9488]" /> Căn hộ ({results.apartments.length})
                  </span>
                </div>
                <div className="divide-y divide-[#F1F5F9]">
                  {results.apartments.map((a) => (
                    <div
                      key={a.code}
                      onClick={() => navigate(`/apartments?detail=${encodeURIComponent(a.code)}`)}
                      className="p-4 hover:bg-[#F0FDFA]/50 cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#0F172A]">
                          Căn hộ <span className="text-[#0D9488]">{a.code}</span> • {a.ownerName}
                        </div>
                        <div className="text-xs text-[#64748B] mt-0.5">
                          Tầng {a.floor} • {a.area} m² • {a.type}
                        </div>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Residents */}
            {results.residents.length > 0 && (
              <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#0D9488]" /> Cư dân ({results.residents.length})
                  </span>
                </div>
                <div className="divide-y divide-[#F1F5F9]">
                  {results.residents.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => navigate(`/residents?q=${encodeURIComponent(r.fullName)}`)}
                      className="p-4 hover:bg-[#F0FDFA]/50 cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#0F172A]">
                          {r.fullName} <span className="text-xs font-normal text-[#64748B]">({r.relationship})</span>
                        </div>
                        <div className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                          Căn hộ {r.apartmentCode} • SĐT: {r.phone} • CCCD: {r.cccd}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#94A3B8]" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Payments */}
            {results.payments.length > 0 && (
              <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-[#0D9488]" /> Giao dịch thanh toán ({results.payments.length})
                  </span>
                </div>
                <div className="divide-y divide-[#F1F5F9]">
                  {results.payments.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => navigate(`/payments/history?q=${encodeURIComponent(p.paymentCode)}`)}
                      className="p-4 hover:bg-[#F0FDFA]/50 cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#0F172A] tabular-nums">
                          {p.paymentCode} • Căn {p.apartmentCode}
                        </div>
                        <div className="text-xs text-[#64748B] mt-0.5">
                          {p.feeName} • {formatDateTime(p.paymentDate)}
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-[#059669] tabular-nums">
                        {formatVND(p.amountReceived)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Vehicles */}
            {results.vehicles.length > 0 && (
              <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                    <Car className="w-4 h-4 text-[#0D9488]" /> Phương tiện ({results.vehicles.length})
                  </span>
                </div>
                <div className="divide-y divide-[#F1F5F9]">
                  {results.vehicles.map((v) => (
                    <div
                      key={v.id}
                      onClick={() => navigate(`/vehicles?q=${encodeURIComponent(v.licensePlate)}`)}
                      className="p-4 hover:bg-[#F0FDFA]/50 cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#0F172A] tabular-nums">
                          {v.licensePlate} • {VEHICLE_TYPE_LABELS[v.vehicleType]} ({v.brand})
                        </div>
                        <div className="text-xs text-[#64748B] mt-0.5">
                          Căn hộ {v.apartmentCode} • Chủ xe: {v.ownerName}
                        </div>
                      </div>
                      <StatusBadge status={v.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Fees */}
            {results.fees.length > 0 && (
              <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-[#0D9488]" /> Danh mục khoản thu ({results.fees.length})
                  </span>
                </div>
                <div className="divide-y divide-[#F1F5F9]">
                  {results.fees.map((f) => (
                    <div
                      key={f.id}
                      onClick={() => navigate('/fees')}
                      className="p-4 hover:bg-[#F0FDFA]/50 cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#0F172A]">
                          {f.id} • {f.name}
                        </div>
                        <div className="text-xs text-[#64748B] mt-0.5">
                          Đơn giá: <span className="font-medium text-[#0D9488]">{formatVND(f.unitPrice)}</span> / {f.unit}
                        </div>
                      </div>
                      <StatusBadge status={f.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Service Fees */}
            {results.serviceFees.length > 0 && (
              <div className="bg-white border border-[#E2E8F0] rounded-[12px] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                    <Zap className="w-4 h-4 text-[#0D9488]" /> Phí dịch vụ ({results.serviceFees.length})
                  </span>
                </div>
                <div className="divide-y divide-[#F1F5F9]">
                  {results.serviceFees.map((sf) => (
                    <div
                      key={sf.id}
                      onClick={() => navigate('/service-fees')}
                      className="p-4 hover:bg-[#F0FDFA]/50 cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#0F172A]">
                          Căn {sf.apartmentCode} • {sf.serviceName}
                        </div>
                        <div className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                          Kỳ {sf.period} • Phải đóng: {formatVND(sf.amountDue)}
                        </div>
                      </div>
                      <StatusBadge status={sf.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </StateContainer>
    </div>
  );
}
