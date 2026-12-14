import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Plus, Search, RefreshCw, Calculator, Gauge, Wallet } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { serviceFeeService } from '../../services/serviceFeeService';
import { vehicleParkingService } from '../../services/vehicleParkingService';
import { useFeePeriods } from '../../hooks/useFeePeriods';
import { formatVND } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import StateContainer from '../../components/common/StateContainer';
import Modal from '../../components/common/Modal';
import ResetFilterButton from '../../components/common/ResetFilterButton';

const PAGE_SIZE = 10;
const EMPTY_READING = { apartmentId: '', serviceTypeId: '', feePeriodId: '', startValue: '', endValue: '', note: '' };
const EMPTY_TYPE = { code: '', name: '', unit: '', calculation: 'METERED', unitPrice: '', status: 'ACTIVE' };
const getPeriodLabel = (period) => period?.month || period?.name || '';

export default function ServiceFeesPage() {
  const { showToast } = useApp();
  const { periods } = useFeePeriods();
  const [activeTab, setActiveTab] = useState('tracking');
  const [apartments, setApartments] = useState([]);
  const [serviceTypes, setServiceTypes] = useState([]);
  const activeServiceTypes = useMemo(() => serviceTypes.filter((x) => x.active !== false && x.status !== 'INACTIVE'), [serviceTypes]);
  const [typeManagerOpen, setTypeManagerOpen] = useState(false);
  const [typeFormOpen, setTypeFormOpen] = useState(false);
  const [editingTypeId, setEditingTypeId] = useState(null);
  const [typeForm, setTypeForm] = useState(EMPTY_TYPE);
  const [typeSaving, setTypeSaving] = useState(false);
  const [typeError, setTypeError] = useState('');
  const [loadingSetup, setLoadingSetup] = useState(true);
  const [setupError, setSetupError] = useState('');
  const [filters, setFilters] = useState({ feePeriodId: '', serviceTypeId: '', status: '', keyword: '', page: 0 });
  const [summary, setSummary] = useState({ totalAmountDue: 0, totalAmountPaid: 0, totalRemainingAmount: 0, collectionRate: 0 });
  const [charges, setCharges] = useState([]);
  const [chargePage, setChargePage] = useState({ page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 1 });
  const [loadingCharges, setLoadingCharges] = useState(false);
  const [chargeError, setChargeError] = useState('');

  const [readingFilters, setReadingFilters] = useState({ feePeriodId: '', serviceTypeId: '', keyword: '', page: 0 });
  const [readings, setReadings] = useState([]);
  const [readingPage, setReadingPage] = useState({ page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 1 });
  const [loadingReadings, setLoadingReadings] = useState(false);
  const [readingModalOpen, setReadingModalOpen] = useState(false);
  const [readingForm, setReadingForm] = useState(EMPTY_READING);
  const [readingError, setReadingError] = useState('');

  const [genForm, setGenForm] = useState({ feePeriodId: '', serviceTypeId: '' });
  const [preview, setPreview] = useState(null);
  const [generated, setGenerated] = useState([]);
  const [loadingGenerate, setLoadingGenerate] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoadingSetup(true);
      setSetupError('');
      try {
        const [apartmentResult, typeResult] = await Promise.all([
          vehicleParkingService.getApartmentsAndResidents(),
          serviceFeeService.listServiceTypes(),
        ]);
        if (!alive) return;
        setApartments((apartmentResult.apartments || []).filter((x) => x.id != null));
        setServiceTypes(typeResult || []);
      } catch (error) {
        if (alive) setSetupError(error.message || 'Không thể tải dữ liệu căn hộ và loại dịch vụ.');
      } finally {
        if (alive) setLoadingSetup(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!periods.length) return;
    const firstId = String(periods[0].id);
    setFilters((x) => ({ ...x, feePeriodId: x.feePeriodId || firstId }));
    setReadingFilters((x) => ({ ...x, feePeriodId: x.feePeriodId || firstId }));
    setGenForm((x) => ({ ...x, feePeriodId: x.feePeriodId || firstId }));
  }, [periods]);

  const periodLabel = useCallback((id) => getPeriodLabel(periods.find((x) => String(x.id) === String(id))), [periods]);
  const selectedType = useMemo(() => activeServiceTypes.find((x) => String(x.id) === String(readingForm.serviceTypeId)), [activeServiceTypes, readingForm.serviceTypeId]);
  const isMetered = ['METERED', 'BY_METER', 'METER'].includes(String(selectedType?.calculationMethod || '').toUpperCase());

  const loadCharges = useCallback(async () => {
    setLoadingCharges(true);
    setChargeError('');
    try {
      const params = { ...filters, page: filters.page, size: PAGE_SIZE };
      const [summaryResult, listResult] = await Promise.all([
        serviceFeeService.getServiceFeeSummary(params),
        serviceFeeService.listServiceFees(params),
      ]);
      setSummary(summaryResult);
      setCharges(listResult.content || []);
      setChargePage({ page: listResult.page || 0, size: listResult.size || PAGE_SIZE, totalElements: listResult.totalElements || 0, totalPages: listResult.totalPages || 1 });
    } catch (error) {
      setChargeError(error.message || 'Không thể tải dữ liệu theo dõi phí dịch vụ.');
    } finally {
      setLoadingCharges(false);
    }
  }, [filters]);

  const loadReadings = useCallback(async () => {
    if (!readingFilters.feePeriodId) { setReadings([]); return; }
    setLoadingReadings(true);
    try {
      const result = await serviceFeeService.listReadings({ ...readingFilters, page: readingFilters.page, size: PAGE_SIZE });
      setReadings(result.content || []);
      setReadingPage({ page: result.page || 0, size: result.size || PAGE_SIZE, totalElements: result.totalElements || 0, totalPages: result.totalPages || 1 });
    } catch (error) {
      showToast(error.message || 'Không thể tải danh sách chỉ số.', 'error');
    } finally {
      setLoadingReadings(false);
    }
  }, [readingFilters, showToast]);

  const loadGenerated = useCallback(async () => {
    if (!genForm.feePeriodId) { setGenerated([]); return; }
    try {
      const result = await serviceFeeService.listServiceFees({ feePeriodId: genForm.feePeriodId, serviceTypeId: genForm.serviceTypeId, page: 0, size: 1000 });
      setGenerated(result.content || []);
    } catch (error) {
      showToast(error.message || 'Không thể tải danh sách phí đã lập.', 'error');
    }
  }, [genForm.feePeriodId, genForm.serviceTypeId, showToast]);

  useEffect(() => { loadCharges(); }, [loadCharges]);
  useEffect(() => { if (activeTab === 'notices') loadReadings(); }, [activeTab, loadReadings]);
  useEffect(() => { if (activeTab === 'generate') loadGenerated(); }, [activeTab, loadGenerated]);

  const openReadingModal = () => {
    setReadingForm({ ...EMPTY_READING, apartmentId: apartments[0]?.id ? String(apartments[0].id) : '', serviceTypeId: activeServiceTypes[0]?.id ? String(activeServiceTypes[0].id) : '', feePeriodId: readingFilters.feePeriodId || String(periods[0]?.id || '') });
    setReadingError('');
    setReadingModalOpen(true);
  };

  const saveReading = async (event) => {
    event.preventDefault();
    setReadingError('');
    if (!isMetered) {
      setReadingError('Dịch vụ tính cố định không cần nhập chỉ số. Hãy chuyển sang tab Lập phí dịch vụ để lập phí theo đơn giá đã cấu hình.');
      return;
    }
    if (isMetered && (readingForm.startValue === '' || readingForm.endValue === '')) {
      setReadingError('Vui lòng nhập đầy đủ chỉ số đầu kỳ và cuối kỳ.');
      return;
    }
    if (isMetered && Number(readingForm.endValue) < Number(readingForm.startValue)) {
      setReadingError('Chỉ số cuối kỳ phải lớn hơn hoặc bằng chỉ số đầu kỳ.');
      return;
    }
    try {
      await serviceFeeService.createReading(readingForm);
      showToast('Đã lưu chỉ số dịch vụ.');
      setReadingModalOpen(false);
      await loadReadings();
    } catch (error) {
      setReadingError(error.message || 'Không thể lưu chỉ số dịch vụ.');
    }
  };

  const refreshServiceTypes = async () => {
    const rows = await serviceFeeService.listServiceTypes();
    setServiceTypes(rows || []);
  };

  const openCreateType = () => {
    setEditingTypeId(null);
    setTypeForm(EMPTY_TYPE);
    setTypeError('');
    setTypeFormOpen(true);
  };

  const openEditType = (type) => {
    setEditingTypeId(type.id);
    setTypeForm({
      code: type.code || '',
      name: type.name || '',
      unit: type.unit || '',
      calculation: type.calculationMethod || 'FIXED',
      unitPrice: String(type.unitPrice ?? 0),
      status: type.status || (type.active === false ? 'INACTIVE' : 'ACTIVE'),
    });
    setTypeError('');
    setTypeFormOpen(true);
  };

  const saveServiceType = async (event) => {
    event.preventDefault();
    setTypeError('');
    setTypeSaving(true);
    try {
      const payload = { ...typeForm, unitPrice: Number(typeForm.unitPrice) };
      if (editingTypeId) await serviceFeeService.updateServiceType(editingTypeId, payload);
      else await serviceFeeService.createServiceType(payload);
      await refreshServiceTypes();
      setTypeFormOpen(false);
      setEditingTypeId(null);
      setTypeForm(EMPTY_TYPE);
      showToast(editingTypeId ? 'Đã cập nhật loại dịch vụ và đơn giá.' : 'Đã tạo loại dịch vụ mới.');
    } catch (error) {
      setTypeError(error.message || 'Không thể lưu loại dịch vụ.');
    } finally {
      setTypeSaving(false);
    }
  };

  const calculatePreview = async () => {
    setLoadingGenerate(true);
    try {
      const result = await serviceFeeService.previewServiceFees(genForm);
      setPreview(result);
    } catch (error) {
      showToast(error.message || 'Không thể tính thử phí dịch vụ.', 'error');
    } finally {
      setLoadingGenerate(false);
    }
  };

  const confirmGenerate = async () => {
    setLoadingGenerate(true);
    try {
      const result = await serviceFeeService.generateServiceFees(genForm);
      showToast(`Đã lập ${result.createdCount ?? result.created ?? 0} khoản; đã tồn tại ${result.alreadyGeneratedCount ?? 0}; thiếu chỉ số ${result.missingReadingsCount ?? 0}.`);
      setPreview(null);
      await Promise.all([loadGenerated(), loadCharges()]);
    } catch (error) {
      showToast(error.message || 'Không thể lập phí dịch vụ.', 'error');
    } finally {
      setLoadingGenerate(false);
    }
  };

  const periodSelect = (value, onChange, allLabel = 'Chọn kỳ thu') => (
    <select value={value} onChange={onChange} className="h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] min-w-[160px]">
      <option value="">{allLabel}</option>
      {periods.map((period) => <option key={period.id} value={period.id}>{getPeriodLabel(period)}</option>)}
    </select>
  );
  const typeSelect = (value, onChange, allLabel = 'Tất cả loại dịch vụ') => (
    <select value={value} onChange={onChange} className="h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-[8px] min-w-[180px]">
      <option value="">{allLabel}</option>
      {activeServiceTypes.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
    </select>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A] tracking-tight">Quản lý phí dịch vụ & Chỉ số</h1>
          <p className="text-sm text-[#64748B] mt-1">Nhập chỉ số tiêu thụ, lập khoản phải thu và theo dõi thanh toán dịch vụ.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => { setTypeManagerOpen(true); setTypeFormOpen(false); }} className="h-10 px-4 border border-[#0D9488] text-[#0D9488] bg-white hover:bg-teal-50 text-sm font-medium rounded-lg flex items-center gap-2">
            <Wallet className="w-4 h-4"/>Quản lý loại dịch vụ & đơn giá
          </button>
        <div className="inline-flex flex-wrap p-1 bg-white border border-[#E2E8F0] rounded-[10px] gap-1">
          {[['tracking', 'Theo dõi thu'], ['notices', 'Thông báo & Chỉ số'], ['generate', 'Lập phí dịch vụ']].map(([key, label]) => (
            <button key={key} type="button" onClick={() => setActiveTab(key)} className={`px-3 py-2 text-xs font-medium rounded-[7px] transition ${activeTab === key ? 'bg-[#0D9488] text-white' : 'text-[#64748B] hover:text-[#0F172A]'}`}>{label}</button>
          ))}
        </div>
        </div>
      </div>

      {setupError && <div className="p-3 rounded-lg bg-red-50 text-sm text-red-700">{setupError}</div>}
      {loadingSetup && <div className="text-sm text-slate-500">Đang tải danh sách căn hộ và loại dịch vụ...</div>}

      {activeTab === 'tracking' && <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            ['Tổng phí dịch vụ phải thu', summary.totalAmountDue, 'text-[#0F172A]', Calculator],
            ['Tổng tiền đã thu', summary.totalAmountPaid, 'text-[#059669]', Wallet],
            ['Tổng tiền chưa thu', summary.totalRemainingAmount, 'text-[#DC2626]', Wallet],
          ].map(([label, amount, color, Icon]) => <div key={label} className="bg-white border border-[#E2E8F0] rounded-xl p-5"><div className="flex justify-between text-sm text-[#64748B]"><span>{label}</span><Icon className="w-4 h-4"/></div><div className={`text-2xl font-bold mt-3 tabular-nums ${color}`}>{formatVND(amount)}</div><div className="text-xs text-[#64748B] mt-1">Kỳ {periodLabel(filters.feePeriodId) || 'Tất cả'}</div></div>)}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5"><div className="flex justify-between text-sm text-[#64748B]"><span>Tỷ lệ thu phí dịch vụ</span><Gauge className="w-4 h-4"/></div><div className="text-2xl font-bold mt-3 text-[#0D9488]">{summary.collectionRate}%</div><div className="w-full h-2 bg-slate-100 rounded-full mt-3 overflow-hidden"><div className="h-full bg-[#0D9488] rounded-full" style={{ width: `${Math.min(100, summary.collectionRate)}%` }}/></div></div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"/><input value={filters.keyword} onChange={(e) => setFilters((x) => ({ ...x, keyword: e.target.value, page: 0 }))} placeholder="Tìm mã căn hộ, tên dịch vụ..." className="w-full h-10 pl-9 pr-3 text-sm border border-[#E2E8F0] rounded-lg"/></div>
          {periodSelect(filters.feePeriodId, (e) => setFilters((x) => ({ ...x, feePeriodId: e.target.value, page: 0 })), 'Tất cả kỳ thu')}
          {typeSelect(filters.serviceTypeId, (e) => setFilters((x) => ({ ...x, serviceTypeId: e.target.value, page: 0 })))}
          <select value={filters.status} onChange={(e) => setFilters((x) => ({ ...x, status: e.target.value, page: 0 }))} className="h-10 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg"><option value="">Tất cả trạng thái</option><option value="PAID">Đã thanh toán</option><option value="PARTIALLY_PAID">Thanh toán một phần</option><option value="UNPAID">Chưa thanh toán</option></select>
          <ResetFilterButton onClick={() => setFilters({ feePeriodId: '', serviceTypeId: '', status: '', keyword: '', page: 0 })} disabled={!filters.feePeriodId && !filters.serviceTypeId && !filters.status && !filters.keyword}/>
          <button type="button" onClick={loadCharges} className="h-10 px-3 border border-[#E2E8F0] rounded-lg text-slate-600" title="Tải lại"><RefreshCw className="w-4 h-4"/></button>
        </div>
        <StateContainer loading={loadingCharges} error={chargeError} isEmpty={!charges.length} emptyTitle="Chưa có dữ liệu phí dịch vụ" emptyDescription="Không tìm thấy khoản phí dịch vụ nào theo bộ lọc." onRetry={loadCharges}>
          <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-left border-collapse"><thead><tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]"><th className="py-3.5 px-5">Căn hộ</th><th className="py-3.5 px-4">Loại dịch vụ</th><th className="py-3.5 px-4 text-center">Kỳ thu</th><th className="py-3.5 px-4 text-right">Chỉ số / SL</th><th className="py-3.5 px-4 text-right">Phải đóng</th><th className="py-3.5 px-4 text-right">Đã đóng</th><th className="py-3.5 px-4 text-right">Còn thiếu</th><th className="py-3.5 px-5 text-center">Trạng thái</th></tr></thead><tbody className="divide-y divide-[#F1F5F9] text-sm">{charges.map((row) => <tr key={row.id} className="hover:bg-[#F0FDFA]/50"><td className="py-3.5 px-5 font-semibold text-[#0D9488]">{row.apartmentCode}</td><td className="py-3.5 px-4 font-medium">{row.serviceName}</td><td className="py-3.5 px-4 text-center">{row.period}</td><td className="py-3.5 px-4 text-right text-xs text-slate-500">{row.startIndex != null ? `${row.startIndex} → ${row.endIndex} (${row.usage})` : 'Trực tiếp'}</td><td className="py-3.5 px-4 text-right font-medium">{formatVND(row.amountDue)}</td><td className="py-3.5 px-4 text-right text-emerald-600">{formatVND(row.amountPaid)}</td><td className="py-3.5 px-4 text-right font-semibold text-red-600">{formatVND(row.remainingAmount)}</td><td className="py-3.5 px-5 text-center"><StatusBadge status={row.status}/></td></tr>)}</tbody></table></div><Pagination page={chargePage.page} size={chargePage.size} totalElements={chargePage.totalElements} totalPages={chargePage.totalPages} onPageChange={(page) => setFilters((x) => ({ ...x, page }))}/></div>
        </StateContainer>
      </div>}

      {activeTab === 'notices' && <div className="space-y-5">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"/><input value={readingFilters.keyword} onChange={(e) => setReadingFilters((x) => ({ ...x, keyword: e.target.value, page: 0 }))} placeholder="Tìm căn hộ hoặc dịch vụ..." className="w-full h-10 pl-9 pr-3 text-sm border border-[#E2E8F0] rounded-lg"/></div>
          {periodSelect(readingFilters.feePeriodId, (e) => setReadingFilters((x) => ({ ...x, feePeriodId: e.target.value, page: 0 })))}
          {typeSelect(readingFilters.serviceTypeId, (e) => setReadingFilters((x) => ({ ...x, serviceTypeId: e.target.value, page: 0 })))}
          <ResetFilterButton onClick={() => setReadingFilters({ feePeriodId: String(periods[0]?.id || ''), serviceTypeId: '', keyword: '', page: 0 })} disabled={!readingFilters.serviceTypeId && !readingFilters.keyword}/>
          <button type="button" onClick={openReadingModal} disabled={!periods.length || !apartments.length || !activeServiceTypes.length} className="h-10 px-4 bg-[#0D9488] text-white text-sm font-medium rounded-lg flex items-center gap-2 disabled:opacity-50"><Plus className="w-4 h-4"/>Nhập chỉ số / dịch vụ</button>
        </div>
        <StateContainer loading={loadingReadings} isEmpty={!readings.length} emptyTitle="Chưa có dữ liệu chỉ số" emptyDescription="Chọn kỳ thu và nhập chỉ số điện, nước hoặc dữ liệu dịch vụ để bắt đầu." onRetry={loadReadings}>
          <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-left"><thead><tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] uppercase text-slate-500"><th className="py-3 px-5">Căn hộ</th><th className="py-3 px-4">Dịch vụ</th><th className="py-3 px-4">Kỳ thu</th><th className="py-3 px-4 text-right">Chỉ số đầu</th><th className="py-3 px-4 text-right">Chỉ số cuối</th><th className="py-3 px-4 text-right">Tiêu thụ</th><th className="py-3 px-4 text-right">Thành tiền dự kiến</th></tr></thead><tbody className="divide-y divide-slate-100 text-sm">{readings.map((row) => <tr key={row.id}><td className="py-3 px-5 font-semibold text-teal-700">{row.apartmentCode}</td><td className="py-3 px-4">{row.serviceName}</td><td className="py-3 px-4">{row.period}</td><td className="py-3 px-4 text-right">{row.startIndex ?? '—'}</td><td className="py-3 px-4 text-right">{row.endIndex ?? '—'}</td><td className="py-3 px-4 text-right">{row.usage} {row.unit}</td><td className="py-3 px-4 text-right font-semibold">{formatVND(row.computedAmount)}</td></tr>)}</tbody></table></div><Pagination page={readingPage.page} size={readingPage.size} totalElements={readingPage.totalElements} totalPages={readingPage.totalPages} onPageChange={(page) => setReadingFilters((x) => ({ ...x, page }))}/></div>
        </StateContainer>
      </div>}

      {activeTab === 'generate' && <div className="space-y-5">
        <div className="bg-white border border-[#CCFBF1] rounded-xl p-5 space-y-4"><div className="font-semibold text-teal-700">Lập khoản phải thu từ chỉ số tiêu thụ hoặc đơn giá cố định</div><div className="flex flex-wrap gap-3">{periodSelect(genForm.feePeriodId, (e) => { setGenForm((x) => ({ ...x, feePeriodId: e.target.value })); setPreview(null); })}{typeSelect(genForm.serviceTypeId, (e) => { setGenForm((x) => ({ ...x, serviceTypeId: e.target.value })); setPreview(null); }, 'Chọn loại dịch vụ')}</div><div className="flex flex-wrap justify-end gap-2"><button type="button" disabled={loadingGenerate || !genForm.feePeriodId || !genForm.serviceTypeId} onClick={calculatePreview} className="h-10 px-4 rounded-lg border border-teal-200 bg-teal-50 text-teal-700 text-sm font-medium disabled:opacity-50"><Calculator className="w-4 h-4 inline mr-2"/>Tính thử</button><button type="button" disabled={loadingGenerate || !genForm.feePeriodId || !genForm.serviceTypeId || (preview && !preview.createdCount)} onClick={confirmGenerate} className="h-10 px-4 rounded-lg bg-[#0D9488] text-white text-sm font-medium disabled:opacity-50"><Check className="w-4 h-4 inline mr-2"/>Xác nhận lập phí</button></div></div>
        {preview && <div className="p-4 bg-teal-50 border border-teal-100 rounded-lg text-sm text-teal-800 space-y-1"><div>Có <b>{preview.createdCount}</b> khoản có thể lập, tổng tiền dự kiến <b>{formatVND(preview.totalAmount)}</b>.</div><div>Bỏ qua {preview.skippedCount || 0} trường hợp: đã lập trước đó {preview.alreadyGeneratedCount || 0}, thiếu chỉ số {preview.missingReadingsCount || 0}.</div>{(preview.alreadyGeneratedApartments || []).length > 0 && <div className="text-xs">Đã lập: {preview.alreadyGeneratedApartments.join(', ')}</div>}{(preview.apartmentsMissingReadings || []).length > 0 && <div className="text-xs">Thiếu chỉ số: {preview.apartmentsMissingReadings.join(', ')}</div>}</div>}
        <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden"><div className="px-5 py-4 border-b border-[#E2E8F0] font-semibold">Danh sách phí dịch vụ đã lập</div><div className="overflow-x-auto"><table className="w-full text-left"><thead><tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] uppercase text-slate-500"><th className="py-3 px-5">Căn hộ</th><th className="py-3 px-4">Dịch vụ</th><th className="py-3 px-4">Kỳ thu</th><th className="py-3 px-4 text-right">Tiêu thụ</th><th className="py-3 px-4 text-right">Phải thu</th><th className="py-3 px-4">Trạng thái</th></tr></thead><tbody className="divide-y divide-slate-100 text-sm">{(preview?.items || generated).map((row, index) => <tr key={row.id || `${row.apartmentCode}-${index}`}><td className="py-3 px-5 font-semibold text-teal-700">{row.apartmentCode}</td><td className="py-3 px-4">{row.serviceName}</td><td className="py-3 px-4">{row.period || row.periodName || periodLabel(genForm.feePeriodId)}</td><td className="py-3 px-4 text-right">{row.usage ?? row.consumption ?? '—'} {row.unit || ''}</td><td className="py-3 px-4 text-right font-semibold">{formatVND(row.amountDue ?? row.computedAmount)}</td><td className="py-3 px-4">{row.status ? <StatusBadge status={row.status}/> : <span className="text-xs text-slate-500">Chưa lập</span>}</td></tr>)}</tbody></table>{!preview && !generated.length && <div className="p-8 text-center text-sm text-slate-500">Chưa có khoản phí dịch vụ nào được lập cho bộ lọc này.</div>}</div></div>
      </div>}

      <Modal open={typeManagerOpen} title="Quản lý loại dịch vụ & đơn giá" maxWidth="max-w-[900px]" onClose={() => { if (!typeSaving) { setTypeManagerOpen(false); setTypeFormOpen(false); } }}>
        {!typeFormOpen ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600">Quản lý tên dịch vụ, đơn vị tính, cách tính, đơn giá và trạng thái áp dụng.</p>
              <button type="button" onClick={openCreateType} className="h-9 px-3 rounded-lg bg-[#0D9488] text-white text-sm font-medium"><Plus className="w-4 h-4 inline mr-1"/>Thêm dịch vụ</button>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Mã</th><th className="px-3 py-3">Tên dịch vụ</th><th className="px-3 py-3">Đơn vị</th><th className="px-3 py-3">Cách tính</th><th className="px-3 py-3 text-right">Đơn giá</th><th className="px-3 py-3">Trạng thái</th><th className="px-3 py-3 text-right">Thao tác</th></tr></thead>
                <tbody className="divide-y divide-slate-100">{serviceTypes.map((type) => <tr key={type.id}><td className="px-3 py-3 font-medium">{type.code}</td><td className="px-3 py-3">{type.name}</td><td className="px-3 py-3">{type.unit}</td><td className="px-3 py-3">{type.calculationMethod === 'METERED' ? 'Theo chỉ số' : 'Cố định'}</td><td className="px-3 py-3 text-right font-semibold">{formatVND(type.unitPrice)} / {type.unit || 'đơn vị'}</td><td className="px-3 py-3"><span className={`text-xs font-medium ${type.active === false ? 'text-slate-500' : 'text-emerald-700'}`}>{type.active === false ? 'Ngừng hoạt động' : 'Đang hoạt động'}</span></td><td className="px-3 py-3 text-right"><button type="button" onClick={() => openEditType(type)} className="text-teal-700 hover:underline font-medium">Chỉnh sửa</button></td></tr>)}{!serviceTypes.length && <tr><td colSpan="7" className="px-3 py-8 text-center text-slate-500">Chưa có loại dịch vụ.</td></tr>}</tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500">Đổi đơn giá chỉ áp dụng cho các khoản phí được lập sau thời điểm cập nhật. Khoản phí cũ giữ nguyên đơn giá đã chốt.</p>
          </div>
        ) : (
          <form onSubmit={saveServiceType} className="space-y-4">
            {typeError && <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">{typeError}</div>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-medium text-slate-700">Mã dịch vụ *<input required maxLength={30} value={typeForm.code} onChange={(e) => setTypeForm((x) => ({ ...x, code: e.target.value.toUpperCase() }))} className="mt-1 w-full h-10 px-3 border border-slate-200 rounded-lg" placeholder="VD: ELEC"/></label>
              <label className="text-xs font-medium text-slate-700">Tên dịch vụ *<input required maxLength={100} value={typeForm.name} onChange={(e) => setTypeForm((x) => ({ ...x, name: e.target.value }))} className="mt-1 w-full h-10 px-3 border border-slate-200 rounded-lg" placeholder="VD: Điện sinh hoạt"/></label>
              <label className="text-xs font-medium text-slate-700">Đơn vị tính *<input required maxLength={30} value={typeForm.unit} onChange={(e) => setTypeForm((x) => ({ ...x, unit: e.target.value }))} className="mt-1 w-full h-10 px-3 border border-slate-200 rounded-lg" placeholder="kWh, m³, căn hộ..."/></label>
              <label className="text-xs font-medium text-slate-700">Cách tính *<select value={typeForm.calculation} onChange={(e) => setTypeForm((x) => ({ ...x, calculation: e.target.value }))} className="mt-1 w-full h-10 px-3 border border-slate-200 rounded-lg bg-white"><option value="METERED">Theo chỉ số tiêu thụ</option><option value="FIXED">Cố định theo căn hộ</option></select></label>
              <label className="text-xs font-medium text-slate-700">Đơn giá (VNĐ / {typeForm.unit || 'đơn vị'}) *<input required type="number" min="0" step="0.01" value={typeForm.unitPrice} onChange={(e) => setTypeForm((x) => ({ ...x, unitPrice: e.target.value }))} className="mt-1 w-full h-10 px-3 border border-slate-200 rounded-lg" placeholder="Nhập đơn giá"/></label>
              {editingTypeId && <label className="text-xs font-medium text-slate-700">Trạng thái<select value={typeForm.status} onChange={(e) => setTypeForm((x) => ({ ...x, status: e.target.value }))} className="mt-1 w-full h-10 px-3 border border-slate-200 rounded-lg bg-white"><option value="ACTIVE">Đang hoạt động</option><option value="INACTIVE">Ngừng hoạt động</option></select></label>}
            </div>
            <div className="rounded-lg bg-amber-50 border border-amber-100 p-3 text-xs text-amber-800">Đơn giá bằng 0 được phép lưu để hoàn thiện cấu hình, nhưng hệ thống sẽ không cho lập phí cho đến khi đơn giá lớn hơn 0.</div>
            <div className="flex justify-between gap-2 pt-2"><button type="button" onClick={() => { setTypeFormOpen(false); setTypeError(''); }} className="h-10 px-4 border border-slate-200 rounded-lg text-sm">Quay lại danh sách</button><button type="submit" disabled={typeSaving} className="h-10 px-5 bg-[#0D9488] text-white rounded-lg text-sm font-medium disabled:opacity-50">{typeSaving ? 'Đang lưu...' : editingTypeId ? 'Lưu thay đổi' : 'Tạo dịch vụ'}</button></div>
          </form>
        )}
      </Modal>

      <Modal open={readingModalOpen} title="Nhập chỉ số / dữ liệu dịch vụ" maxWidth="max-w-[560px]" onClose={() => setReadingModalOpen(false)}>
        <form onSubmit={saveReading} className="space-y-4">
          {readingError && <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">{readingError}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs font-medium text-slate-700">Căn hộ<select required value={readingForm.apartmentId} onChange={(e) => setReadingForm((x) => ({ ...x, apartmentId: e.target.value }))} className="mt-1 w-full h-10 px-3 border border-slate-200 rounded-lg bg-white"><option value="">Chọn căn hộ</option>{apartments.map((a) => <option key={a.id} value={a.id}>{a.code || a.apartmentCode}</option>)}</select></label>
            <label className="text-xs font-medium text-slate-700">Loại dịch vụ<select required value={readingForm.serviceTypeId} onChange={(e) => setReadingForm((x) => ({ ...x, serviceTypeId: e.target.value, startValue: '', endValue: '' }))} className="mt-1 w-full h-10 px-3 border border-slate-200 rounded-lg bg-white"><option value="">Chọn dịch vụ</option>{activeServiceTypes.map((t) => <option key={t.id} value={t.id}>{t.name} ({formatVND(t.unitPrice)}/{t.unit || 'đơn vị'})</option>)}</select></label>
            <label className="text-xs font-medium text-slate-700 sm:col-span-2">Kỳ thu<select required value={readingForm.feePeriodId} onChange={(e) => setReadingForm((x) => ({ ...x, feePeriodId: e.target.value }))} className="mt-1 w-full h-10 px-3 border border-slate-200 rounded-lg bg-white"><option value="">Chọn kỳ thu</option>{periods.map((p) => <option key={p.id} value={p.id}>{getPeriodLabel(p)}</option>)}</select></label>
            {isMetered && <><label className="text-xs font-medium text-slate-700">Chỉ số đầu kỳ<input required type="number" min="0" step="0.001" value={readingForm.startValue} onChange={(e) => setReadingForm((x) => ({ ...x, startValue: e.target.value }))} className="mt-1 w-full h-10 px-3 border border-slate-200 rounded-lg"/></label><label className="text-xs font-medium text-slate-700">Chỉ số cuối kỳ<input required type="number" min="0" step="0.001" value={readingForm.endValue} onChange={(e) => setReadingForm((x) => ({ ...x, endValue: e.target.value }))} className="mt-1 w-full h-10 px-3 border border-slate-200 rounded-lg"/></label></>}
            {!isMetered && <div className="sm:col-span-2 p-3 rounded-lg bg-slate-50 text-xs text-slate-600">Dịch vụ tính cố định không cần nhập chỉ số. Hãy chuyển sang tab Lập phí dịch vụ để tính và lập khoản phải thu theo đơn giá đã cấu hình.</div>}
            <label className="text-xs font-medium text-slate-700 sm:col-span-2">Ghi chú<textarea rows={2} value={readingForm.note} onChange={(e) => setReadingForm((x) => ({ ...x, note: e.target.value }))} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" placeholder="Ghi chú thêm (nếu có)"/></label>
          </div>
          {isMetered && readingForm.startValue !== '' && readingForm.endValue !== '' && Number(readingForm.endValue) >= Number(readingForm.startValue) && <div className="p-3 rounded-lg bg-teal-50 text-sm text-teal-800">Tiêu thụ: <b>{Number(readingForm.endValue) - Number(readingForm.startValue)} {selectedType?.unit}</b> · Dự kiến: <b>{formatVND((Number(readingForm.endValue) - Number(readingForm.startValue)) * Number(selectedType?.unitPrice || 0))}</b></div>}
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setReadingModalOpen(false)} className="h-10 px-4 border border-slate-200 rounded-lg text-sm">Hủy</button><button type="submit" disabled={!isMetered} className="h-10 px-4 bg-[#0D9488] text-white rounded-lg text-sm font-medium disabled:opacity-50">Lưu chỉ số</button></div>
        </form>
      </Modal>
    </div>
  );
}
