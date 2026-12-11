import { ApiError, buildQueryString, isMockMode, paginateList, request } from './apiClient';
import { getMockDb, saveMockDb } from './mockDatabase';
import { VEHICLE_DEFAULT_RATES, VEHICLE_TYPE_LABELS } from '../utils/formatters';

const delay = (ms = 220) => new Promise((r) => setTimeout(r, ms));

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
      return request(`/fees${buildQueryString(params)}`);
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
      return request(`/fees/${feeId}`);
    }
    await delay(140);
    const fee = getMockDb().fees.find((f) => f.id === feeId);
    if (!fee) throw new ApiError(404, 'Không tìm thấy khoản thu.');
    return fee;
  },

  // UC20: POST /fees
  async createFee(payload) {
    if (!isMockMode()) {
      return request('/fees', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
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
      return request(`/fees/${feeId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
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
      return request(`/fees/${feeId}`, { method: 'DELETE' });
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
      return request('/fee-periods');
    }
    await delay(140);
    return [...getMockDb().feePeriods];
  },

  // UC23: POST /fee-periods
  async createFeePeriod(payload) {
    if (!isMockMode()) {
      const created = await request('/fee-periods', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      window.dispatchEvent(new CustomEvent('bluemoon:periods-changed'));
      return created;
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
      return request(`/fee-periods/${periodId}/preview`, {
        method: 'POST',
        body: JSON.stringify({ feeIds }),
      });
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
      return request(`/fee-periods/${periodId}/generate`, {
        method: 'POST',
        body: JSON.stringify({ feeIds }),
      });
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
      return request(`/fee-periods/${periodId}/apartment-fees${buildQueryString(params)}`);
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
