import { ApiError, buildQueryString, isMockMode, paginateList, request } from './apiClient';
import { getMockDb, saveMockDb } from './mockDatabase';
import { VEHICLE_DEFAULT_RATES, VEHICLE_TYPE_LABELS } from '../utils/formatters';

const delay = (ms = 220) => new Promise((r) => setTimeout(r, ms));

const feeMethodToApi = (value) => ({ BY_AREA: 'THEO_DIEN_TICH', FIXED_AMOUNT: 'FIXED_AMOUNT', BY_VEHICLE: 'BY_VEHICLE' }[value] || value);
const feeMethodFromApi = (value) => {
  const v = String(value || '').toUpperCase();
  if (v.includes('DIEN_TICH') || v.includes('DIỆN TÍCH')) return 'BY_AREA';
  if (v === 'FIXED_AMOUNT' || v === 'CO_DINH' || v.includes('CỐ ĐỊNH')) return 'FIXED_AMOUNT';
  if (v === 'BY_VEHICLE') return 'BY_VEHICLE';
  return value || 'FIXED_AMOUNT';
};
const feeStatusFromApi = (value) => value === 'DANG_AP_DUNG' ? 'ACTIVE' : value === 'NGUNG_AP_DUNG' ? 'INACTIVE' : value;
const mapFee = async (fee) => {
  const prices = await request(`/fees/${fee.id}/prices`).catch(() => []);
  const currentPrice = [...(prices || [])].sort((a, b) => String(b.validFrom).localeCompare(String(a.validFrom)))[0];
  return { ...fee, unitPrice: currentPrice?.amount ?? 0, status: feeStatusFromApi(fee.status), calculationMethod: feeMethodFromApi(fee.calculationMethod), billingCycle: fee.collectionCycle, description: fee.description || '', hasFinancialRecords: false };
};
const makeFeeCode = (name) => `FEE-${String(name || 'NEW').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '').slice(0, 12).toUpperCase()}-${Date.now().toString().slice(-5)}`;


export const isParkingVehicleFee = (fee) =>
  Boolean(fee?.useParkingRates) ||
  (fee?.category === 'Phí gửi xe' &&
    (fee?.calculationMethod === 'BY_VEHICLE' || /phương tiện|xe/i.test(fee?.unit || '')));

const formatVehicleBreakdown = (items) => {
  if (!items || items.length === 0) return '0 xe';
  const counts = items.reduce((acc, item) => {
    const type = item.vehicleType;
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});
  const parts = Object.entries(counts).map(
    ([type, count]) => `${count} ${VEHICLE_TYPE_LABELS[type] || type}`
  );
  return `${items.length} xe (${parts.join(', ')})`;
};

export const feeService = {
  // UC20: GET /fees
  async listFees(params = {}) {
    if (!isMockMode()) {
      const raw = await request(`/fees${buildQueryString({ name: params.keyword, status: params.status ? (params.status === 'ACTIVE' ? 'DANG_AP_DUNG' : 'NGUNG_AP_DUNG') : undefined })}`);
      const mapped = await Promise.all((raw?.data ?? raw ?? []).map(mapFee));
      const filtered = mapped.filter((fee) => !params.calculationMethod || fee.calculationMethod === params.calculationMethod);
      return paginateList(filtered, params.page || 0, params.size || 10);
    }
    await delay();
    const db = getMockDb();
    const q = (params.keyword || '').trim().toLowerCase();
    const status = params.status || '';
    const method = params.calculationMethod || '';

    const filtered = db.fees.filter((f) => {
      const matchQ =
        !q ||
        f.id.toLowerCase().includes(q) ||
        f.name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q);
      const matchStatus = !status || f.status === status;
      const matchMethod = !method || f.calculationMethod === method;
      return matchQ && matchStatus && matchMethod;
    });

    return paginateList(filtered, params.page || 0, params.size || 10);
  },

  // UC21: GET /fees/{feeId}
  async getFeeDetail(feeId) {
    if (!isMockMode()) {
      const raw = await request(`/fees/${feeId}`);
      return mapFee(raw?.data ?? raw);
    }
    await delay(140);
    const fee = getMockDb().fees.find((f) => f.id === feeId);
    if (!fee) throw new ApiError(404, 'Không tìm thấy khoản thu.');
    return fee;
  },

  // UC20: POST /fees
  async createFee(payload) {
    if (!isMockMode()) {
      const mandatory = !/tự nguyện|tu nguyen/i.test(payload.category || '');
      const created = await request('/fees', {
        method: 'POST',
        body: JSON.stringify({
          code: payload.code || makeFeeCode(payload.name),
          name: payload.name.trim(),
          category: payload.category,
          unit: payload.unit || null,
          calculationMethod: feeMethodToApi(payload.calculationMethod),
          collectionCycle: payload.billingCycle || 'MONTHLY',
          mandatory,
          effectiveFrom: payload.effectiveFrom,
          initialPrice: payload.unitPrice === '' || payload.unitPrice == null ? null : Number(payload.unitPrice),
        }),
      });
      return mapFee(created?.data ?? created);
    }
    await delay();
    const db = getMockDb();
    const specialParking = isParkingVehicleFee(payload);
    const activeRates = { ...(db.parkingRates || VEHICLE_DEFAULT_RATES) };

    if (!specialParking && Number(payload.unitPrice) < 0) {
      throw new ApiError(400, 'Đơn giá không được âm.');
    }
    const newFee = {
      id: `FEE-${String(db.fees.length + 1).padStart(2, '0')}`,
      name: payload.name,
      category: payload.category,
      description: payload.description || '',
      unitPrice: specialParking ? activeRates.MOTORBIKE : Number(payload.unitPrice),
      unit: payload.unit,
      calculationMethod: payload.calculationMethod,
      billingCycle: payload.billingCycle,
      effectiveFrom: payload.effectiveFrom,
      status: payload.status || 'ACTIVE',
      hasFinancialRecords: false,
      useParkingRates: specialParking,
      vehicleRates: specialParking ? activeRates : null,
    };
    db.fees.unshift(newFee);
    saveMockDb(db);
    return newFee;
  },

  // UC21: PATCH /fees/{feeId}
  async updateFee(feeId, payload) {
    if (!isMockMode()) {
      const response = await request(`/fees/${feeId}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: payload.name.trim(),
          category: payload.category,
          unit: payload.unit || null,
          calculationMethod: feeMethodToApi(payload.calculationMethod),
          collectionCycle: payload.billingCycle || 'MONTHLY',
        }),
      });
      return mapFee(response?.data ?? response);
    }
    await delay();
    const db = getMockDb();
    const idx = db.fees.findIndex((f) => f.id === feeId);
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy khoản thu.');
    const mergedCandidate = { ...db.fees[idx], ...payload };
    const specialParking = isParkingVehicleFee(mergedCandidate);
    const activeRates = { ...(db.parkingRates || VEHICLE_DEFAULT_RATES) };

    if (!specialParking && payload.unitPrice !== undefined && Number(payload.unitPrice) < 0) {
      throw new ApiError(400, 'Đơn giá không được âm.');
    }

    const updated = {
      ...mergedCandidate,
      unitPrice: specialParking
        ? activeRates.MOTORBIKE
        : payload.unitPrice !== undefined
        ? Number(payload.unitPrice)
        : db.fees[idx].unitPrice,
      useParkingRates: specialParking,
      vehicleRates: specialParking ? activeRates : null,
    };
    db.fees[idx] = updated;
    saveMockDb(db);
    return updated;
  },

  // UC22: DELETE /fees/{feeId}
  async deleteFee(feeId) {
    if (!isMockMode()) {
      const response = await request(`/fees/${feeId}/deactivate`, { method: 'PATCH' });
      return { action: 'DEACTIVATED', message: 'Đã ngừng áp dụng khoản thu.', fee: response?.data ?? response };
    }
    await delay();
    const db = getMockDb();
    const idx = db.fees.findIndex((f) => f.id === feeId);
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy khoản thu.');

    const fee = db.fees[idx];
    const hasLinked = fee.hasFinancialRecords || db.apartmentFees.some((af) => af.feeId === feeId);
    if (hasLinked) {
      // Soft deactivate to preserve financial history
      db.fees[idx] = { ...fee, status: 'INACTIVE' };
      saveMockDb(db);
      return {
        action: 'DEACTIVATED',
        message: 'Khoản thu đã phát sinh dữ liệu tài chính nên được chuyển sang trạng thái INACTIVE (ngừng áp dụng).',
        fee: db.fees[idx],
      };
    }

    db.fees.splice(idx, 1);
    saveMockDb(db);
    return {
      action: 'DELETED',
      message: 'Đã xóa khoản thu khỏi danh mục.',
    };
  },

  // UC23: List periods
  async listFeePeriods() {
    if (!isMockMode()) {
      const raw = await request('/fee-periods');
      return (raw?.data ?? raw ?? []).map((period) => ({
        ...period,
        month: period.startDate ? `${period.startDate.slice(5, 7)}/${period.startDate.slice(0, 4)}` : '',
        dueDate: period.dueDate || '',
      }));
    }
    await delay(140);
    return [...getMockDb().feePeriods];
  },

  // UC23: POST /fee-periods
  async createFeePeriod(payload) {
    if (!isMockMode()) {
      const startDate = payload.startDate;
      const endDate = payload.endDate;
      const month = payload.month || (startDate ? `${startDate.slice(5, 7)}/${startDate.slice(0, 4)}` : '');
      const code = `PER-${month.replace('/', '')}-${Date.now().toString().slice(-5)}`;
      const createdRaw = await request('/fee-periods', {
        method: 'POST',
        body: JSON.stringify({
          code,
          name: payload.name?.trim() || `Kỳ thu tháng ${month}`,
          startDate,
          endDate,
          dueDate: payload.dueDate || null,
          periodType: 'DINH_KY',
          suggestedAmount: null,
        }),
      });
      const created = createdRaw?.data ?? createdRaw;
      // Kỳ mới tạo cần chuyển sang DANG_THU trước khi lập công nợ theo quy tắc Backend.
      const activatedRaw = await request(`/fee-periods/${created.id}/status`, {
        method: 'PATCH', body: JSON.stringify({ status: 'DANG_THU' }),
      });
      const activated = activatedRaw?.data ?? activatedRaw;
      window.dispatchEvent(new CustomEvent('bluemoon:periods-changed'));
      return { ...activated, month, dueDate: activated.dueDate || payload.dueDate || '' };
    }
    await delay();
    const db = getMockDb();
    if (payload.startDate > payload.endDate) {
      throw new ApiError(400, 'Ngày bắt đầu kỳ thu không được lớn hơn ngày kết thúc.');
    }
    const derivedMonth =
      (payload.month || '').trim() ||
      (payload.startDate ? `${payload.startDate.slice(5, 7)}/${payload.startDate.slice(0, 4)}` : '');

    const newPeriod = {
      id: `PER-${Date.now().toString().slice(-6)}`,
      name: payload.name,
      month: derivedMonth,
      startDate: payload.startDate,
      endDate: payload.endDate,
      dueDate: payload.dueDate,
      status: payload.status || 'OPEN',
    };
    db.feePeriods = [newPeriod, ...db.feePeriods];
    saveMockDb(db);
    window.dispatchEvent(new CustomEvent('bluemoon:periods-changed'));
    return newPeriod;
  },

  // UC23: POST /fee-periods/{periodId}/preview
  async previewApartmentFees(periodId, feeIds = []) {
    if (!isMockMode()) {
      const previews = await Promise.all(feeIds.map(async (feeTypeId) => {
        const [raw, feeRaw] = await Promise.all([
          request('/receivables/preview', {
            method: 'POST', body: JSON.stringify({ feePeriodId: Number(periodId), feeTypeId: Number(feeTypeId), apartmentIds: null }),
          }),
          request(`/fees/${feeTypeId}`),
        ]);
        return { preview: raw?.data ?? raw, feeName: (feeRaw?.data ?? feeRaw)?.name || `Khoản thu ${feeTypeId}` };
      }));
      const items = previews.flatMap(({ preview, feeName }) => (preview.items || []).map((item) => ({
        id: `${preview.feeTypeId}-${item.apartmentId}`,
        periodId,
        apartmentId: item.apartmentId,
        apartmentCode: item.apartmentCode,
        apartmentName: item.apartmentCode,
        ownerName: item.apartmentCode,
        feeId: preview.feeTypeId,
        feeName,
        basisLabel: item.area ? `${item.area} m²` : '1 căn hộ',
        unitPrice: item.unitPrice,
        amountDue: Number(item.amount || 0),
        amountPaid: 0,
        remainingAmount: Number(item.amount || 0),
        status: item.alreadyGenerated ? 'ALREADY_GENERATED' : 'UNPAID',
        isDuplicate: Boolean(item.alreadyGenerated),
      })));
      const valid = items.filter((item) => !item.isDuplicate);
      return { items, summary: {
        totalApartments: new Set(valid.map((item) => item.apartmentCode)).size,
        totalAmountDue: valid.reduce((sum, item) => sum + item.amountDue, 0),
        unpaidCount: valid.length, paidCount: 0, partiallyPaidCount: 0,
        duplicateCount: items.filter((item) => item.isDuplicate).length,
      } };
    }
    await delay(300);
    const db = getMockDb();
    const period = db.feePeriods.find((p) => p.id === periodId);
    if (!period) throw new ApiError(404, 'Không tìm thấy kỳ thu.');
    if (!feeIds.length) throw new ApiError(400, 'Vui lòng chọn ít nhất một khoản thu.');

    const selectedFees = db.fees.filter((f) => feeIds.includes(f.id));
    const activeApartments = db.apartments.filter((a) => a.status === 'IN_USE');
    const items = [];

    activeApartments.forEach((apt) => {
      selectedFees.forEach((fee) => {
        const duplicate = db.apartmentFees.some(
          (af) => af.periodId === periodId && af.apartmentCode === apt.code && af.feeId === fee.id
        );

        let basisLabel = '1 hộ';
        let amountDue = fee.unitPrice;
        let unitPrice = fee.unitPrice;
        let unitPriceLabel = null;

        if (fee.calculationMethod === 'BY_AREA') {
          basisLabel = `${apt.area.toFixed(1)} m²`;
          amountDue = Math.round(apt.area * fee.unitPrice);
        } else if (fee.calculationMethod === 'BY_VEHICLE' || isParkingVehicleFee(fee)) {
          const periodParkingFees = db.parkingFees.filter(
            (pf) => pf.apartmentCode === apt.code && pf.period === period.month
          );
          if (periodParkingFees.length > 0) {
            basisLabel = formatVehicleBreakdown(periodParkingFees);
            amountDue = periodParkingFees.reduce((sum, pf) => sum + Number(pf.amountDue || 0), 0);
          } else {
            const activeVehicles = db.vehicles.filter(
              (v) => v.apartmentCode === apt.code && v.status === 'ACTIVE'
            );
            const activeRates = db.parkingRates || fee.vehicleRates || VEHICLE_DEFAULT_RATES;
            basisLabel = formatVehicleBreakdown(activeVehicles);
            amountDue = activeVehicles.reduce(
              (sum, v) => sum + Number(activeRates[v.vehicleType] ?? 0),
              0
            );
          }
          unitPrice = null;
          unitPriceLabel = 'Theo phí gửi xe tháng';
        }

        items.push({
          tempKey: `${periodId}_${apt.code}_${fee.id}`,
          periodId,
          periodName: period.month,
          apartmentId: apt.id,
          apartmentCode: apt.code,
          apartmentName: apt.name,
          ownerName: apt.ownerName,
          feeId: fee.id,
          feeName: fee.name,
          basisLabel,
          unitPrice,
          unitPriceLabel,
          amountDue,
          amountPaid: 0,
          remainingAmount: amountDue,
          status: 'UNPAID',
          isDuplicate: duplicate,
        });
      });
    });

    const validItems = items.filter((i) => !i.isDuplicate && i.amountDue > 0);
    return {
      period,
      items,
      summary: {
        totalApartments: new Set(validItems.map((i) => i.apartmentCode)).size,
        totalAmountDue: validItems.reduce((sum, i) => sum + i.amountDue, 0),
        unpaidCount: validItems.length,
        paidCount: 0,
        partiallyPaidCount: 0,
        duplicateCount: items.filter((i) => i.isDuplicate).length,
      },
    };
  },

  // UC23: POST /fee-periods/{periodId}/generate
  async generateApartmentFees(periodId, feeIds = []) {
    if (!isMockMode()) {
      const generated = [];
      for (const feeTypeId of feeIds) {
        // Re-check duplicates immediately before inserting, then send only eligible apartments.
        const previewRaw = await request('/receivables/preview', {
          method: 'POST',
          body: JSON.stringify({ feePeriodId: Number(periodId), feeTypeId: Number(feeTypeId), apartmentIds: null }),
        });
        const preview = previewRaw?.data ?? previewRaw;
        const apartmentIds = (preview?.items || [])
          .filter((item) => !item.alreadyGenerated && Number(item.amount || 0) > 0)
          .map((item) => Number(item.apartmentId));
        if (!apartmentIds.length) continue;

        const raw = await request('/receivables', {
          method: 'POST',
          body: JSON.stringify({ feePeriodId: Number(periodId), feeTypeId: Number(feeTypeId), apartmentIds }),
        });
        generated.push(...(raw?.data ?? raw ?? []));
      }
      return { createdCount: generated.length, items: generated };
    }
    await delay(320);
    const preview = await this.previewApartmentFees(periodId, feeIds);
    const db = getMockDb();

    const toInsert = preview.items
      .filter((item) => !item.isDuplicate && item.amountDue > 0)
      .map((item, idx) => ({
        id: `AF-${Date.now().toString().slice(-4)}${idx}`,
        periodId: item.periodId,
        periodName: item.periodName,
        apartmentId: item.apartmentId,
        apartmentCode: item.apartmentCode,
        apartmentName: item.apartmentName,
        ownerName: item.ownerName,
        feeId: item.feeId,
        feeName: item.feeName,
        feeType: 'MANAGEMENT',
        basisLabel: item.basisLabel,
        unitPrice: item.unitPrice,
        unitPriceLabel: item.unitPriceLabel || null,
        amountDue: item.amountDue,
        amountPaid: 0,
        remainingAmount: item.amountDue,
        status: 'UNPAID',
      }));

    if (!toInsert.length) {
      throw new ApiError(409, 'Tất cả khoản phí cho kỳ thu và căn hộ đã chọn đều đã được lập trước đó.');
    }

    db.apartmentFees.unshift(...toInsert);
    saveMockDb(db);
    return { createdCount: toInsert.length, items: toInsert };
  },

  // UC23: GET /fee-periods/{periodId}/apartment-fees
  async getPeriodApartmentFees(periodId, params = {}) {
    if (!isMockMode()) {
      const raw = await request(`/receivables${buildQueryString({ feePeriodId: Number(periodId) })}`);
      const receivables = raw?.data ?? raw ?? [];
      const rows = receivables.map((r) => ({
        id: r.id, periodId: r.feePeriodId, periodName: r.feePeriodName,
        apartmentId: r.apartmentId, apartmentCode: r.apartmentCode, apartmentName: r.apartmentCode,
        ownerName: r.apartmentCode, feeId: r.feeTypeId, feeName: r.feeTypeName,
        amountDue: Number(r.amountDue || 0), amountPaid: Number(r.amountPaid || 0),
        remainingAmount: Number(r.outstanding || 0), status: r.status,
      }));
      return { ...paginateList(rows, params.page || 0, params.size || 100), summary: {
        totalApartments: new Set(rows.map((r) => r.apartmentCode)).size,
        totalAmountDue: rows.reduce((sum, r) => sum + r.amountDue, 0),
        unpaidCount: rows.filter((r) => r.status === 'UNPAID').length,
        paidCount: rows.filter((r) => r.status === 'PAID').length,
        partiallyPaidCount: rows.filter((r) => r.status === 'PARTIALLY_PAID').length,
      } };
    }
    await delay();
    const db = getMockDb();
    const rows = db.apartmentFees.filter((af) => af.periodId === periodId);
    const summary = {
      totalApartments: new Set(rows.map((r) => r.apartmentCode)).size,
      totalAmountDue: rows.reduce((s, r) => s + r.amountDue, 0),
      unpaidCount: rows.filter((r) => r.status === 'UNPAID').length,
      paidCount: rows.filter((r) => r.status === 'PAID').length,
      partiallyPaidCount: rows.filter((r) => r.status === 'PARTIALLY_PAID').length,
    };
    return {
      ...paginateList(rows, params.page || 0, params.size || 20),
      summary,
    };
  },
};
