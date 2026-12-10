import { ApiError, buildQueryString, isMockMode, paginateList, request } from './apiClient';
import { getMockDb, saveMockDb } from './mockDatabase';
import { VEHICLE_DEFAULT_RATES } from '../utils/formatters';

const delay = (ms = 220) => new Promise((r) => setTimeout(r, ms));

export const vehicleParkingService = {
  async getApartmentsAndResidents() {
    if (!isMockMode()) {
      const [apts, res] = await Promise.all([request('/apartments?size=200'), request('/residents?size=200')]);
      return { apartments: apts.content || [], residents: res.content || [] };
    }
    await delay(100);
    const db = getMockDb();
    return { apartments: db.apartments, residents: db.residents };
  },

  // UC26: GET /vehicles
  async listVehicles(params = {}) {
    if (!isMockMode()) {
      return request(`/vehicles${buildQueryString(params)}`);
    }
    await delay();
    const db = getMockDb();
    const q = (params.keyword || '').trim().toLowerCase();
    const type = params.vehicleType || '';
    const status = params.status || '';

    const filtered = db.vehicles.filter((v) => {
      const mQ =
        !q ||
        v.licensePlate.toLowerCase().includes(q) ||
        v.apartmentCode.toLowerCase().includes(q) ||
        v.ownerName.toLowerCase().includes(q) ||
        v.brand.toLowerCase().includes(q);
      const mType = !type || v.vehicleType === type;
      const mStatus = !status || v.status === status;
      return mQ && mType && mStatus;
    });

    return paginateList(filtered, params.page || 0, params.size || 10);
  },

  // UC26: GET /vehicles/{vehicleId}
  async getVehicleDetail(vehicleId) {
    if (!isMockMode()) {
      return request(`/vehicles/${vehicleId}`);
    }
    await delay(120);
    const v = getMockDb().vehicles.find((item) => item.id === vehicleId);
    if (!v) throw new ApiError(404, 'Không tìm thấy phương tiện.');
    return v;
  },

  // UC26: POST /vehicles
  async createVehicle(payload) {
    if (!isMockMode()) {
      return request('/vehicles', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    await delay();
    const db = getMockDb();
    const plateNorm = payload.licensePlate.trim().toUpperCase();
    if (db.vehicles.some((v) => v.licensePlate.toUpperCase() === plateNorm)) {
      throw new ApiError(409, `Biển số xe ${plateNorm} đã tồn tại trong hệ thống.`);
    }
    const resident = db.residents.find((r) => r.id === payload.ownerId);

    const newVehicle = {
      id: `VEH-${String(db.vehicles.length + 1).padStart(3, '0')}`,
      licensePlate: plateNorm,
      vehicleType: payload.vehicleType,
      brand: payload.brand,
      color: payload.color,
      apartmentCode: payload.apartmentCode,
      ownerId: payload.ownerId,
      ownerName: resident ? resident.fullName : payload.ownerName || 'Cư dân',
      registeredDate: payload.registeredDate,
      status: payload.status || 'ACTIVE',
    };

    db.vehicles.unshift(newVehicle);
    saveMockDb(db);
    return newVehicle;
  },

  // UC27: PATCH /vehicles/{vehicleId}
  async updateVehicle(vehicleId, payload) {
    if (!isMockMode()) {
      return request(`/vehicles/${vehicleId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    }
    await delay();
    const db = getMockDb();
    const idx = db.vehicles.findIndex((v) => v.id === vehicleId);
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy phương tiện.');

    const plateNorm = (payload.licensePlate || db.vehicles[idx].licensePlate).trim().toUpperCase();
    if (db.vehicles.some((v, i) => i !== idx && v.licensePlate.toUpperCase() === plateNorm)) {
      throw new ApiError(409, `Biển số xe ${plateNorm} đã tồn tại.`);
    }
    const resident = db.residents.find((r) => r.id === payload.ownerId);

    const updated = {
      ...db.vehicles[idx],
      ...payload,
      licensePlate: plateNorm,
      ownerName: resident ? resident.fullName : db.vehicles[idx].ownerName,
    };
    db.vehicles[idx] = updated;
    saveMockDb(db);
    return updated;
  },

  // UC28: POST /parking-fees/preview
  async previewParkingFees(payload) {
    if (!isMockMode()) {
      return request('/parking-fees/preview', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    await delay(280);
    const db = getMockDb();
    const { period, apartmentCode = '', vehicleType = '', customRates = {} } = payload;

    const rates = {
      BIKE: Number(customRates.BIKE ?? VEHICLE_DEFAULT_RATES.BIKE),
      MOTORBIKE: Number(customRates.MOTORBIKE ?? VEHICLE_DEFAULT_RATES.MOTORBIKE),
      CAR: Number(customRates.CAR ?? VEHICLE_DEFAULT_RATES.CAR),
    };

    const activeVehicles = db.vehicles.filter((v) => {
      const mActive = v.status === 'ACTIVE';
      const mApt = !apartmentCode || v.apartmentCode === apartmentCode;
      const mType = !vehicleType || v.vehicleType === vehicleType;
      return mActive && mApt && mType;
    });

    const items = activeVehicles.map((v) => {
      const unitPrice = rates[v.vehicleType] ?? 0;
      const isDuplicate = db.parkingFees.some(
        (pf) => pf.vehicleId === v.id && pf.period === period
      );
      return {
        vehicleId: v.id,
        apartmentCode: v.apartmentCode,
        licensePlate: v.licensePlate,
        vehicleType: v.vehicleType,
        unitPrice,
        period,
        amountDue: unitPrice,
        status: 'UNPAID',
        isDuplicate,
      };
    });

    return {
      period,
      items,
      totalNew: items.filter((i) => !i.isDuplicate).length,
      totalAmount: items.filter((i) => !i.isDuplicate).reduce((s, i) => s + i.amountDue, 0),
    };
  },

  // UC28: POST /parking-fees/generate
  async generateParkingFees(payload) {
    if (!isMockMode()) {
      return request('/parking-fees/generate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    await delay(280);
    const preview = await this.previewParkingFees(payload);
    const db = getMockDb();
    const newItems = preview.items
      .filter((i) => !i.isDuplicate)
      .map((i, idx) => ({
        id: `PF-${Date.now().toString().slice(-4)}${idx}`,
        vehicleId: i.vehicleId,
        apartmentCode: i.apartmentCode,
        licensePlate: i.licensePlate,
        vehicleType: i.vehicleType,
        period: i.period,
        unitPrice: i.unitPrice,
        amountDue: i.amountDue,
        amountPaid: 0,
        remainingAmount: i.amountDue,
        status: 'UNPAID',
      }));

    if (!newItems.length) {
      throw new ApiError(409, `Phí gửi xe cho kỳ ${payload.period} của các phương tiện này đã được lập trước đó.`);
    }

    db.parkingFees.unshift(...newItems);
    saveMockDb(db);
    return { createdCount: newItems.length, items: newItems };
  },

  // UC28: GET /parking-fees
  async listParkingFees(params = {}) {
    if (!isMockMode()) {
      return request(`/parking-fees${buildQueryString(params)}`);
    }
    await delay();
    const db = getMockDb();
    const filtered = db.parkingFees.filter((pf) => {
      const mPeriod = !params.period || pf.period === params.period;
      const mType = !params.vehicleType || pf.vehicleType === params.vehicleType;
      return mPeriod && mType;
    });
    return paginateList(filtered, params.page || 0, params.size || 10);
  },

  // UC29: GET /parking-fees/summary
  async getParkingSummary(params = {}) {
    if (!isMockMode()) {
      return request(`/parking-fees/summary${buildQueryString(params)}`);
    }
    await delay(160);
    const db = getMockDb();
    const rows = db.parkingFees.filter((pf) => {
      const mPeriod = !params.period || pf.period === params.period;
      const mType = !params.vehicleType || pf.vehicleType === params.vehicleType;
      return mPeriod && mType;
    });

    const totalVehicles = db.vehicles.filter((v) => v.status === 'ACTIVE').length;
    const totalDue = rows.reduce((s, r) => s + r.amountDue, 0);
    const totalPaid = rows.reduce((s, r) => s + r.amountPaid, 0);
    const totalRemaining = rows.reduce((s, r) => s + r.remainingAmount, 0);

    return {
      totalRegisteredVehicles: totalVehicles,
      totalAmountDue: totalDue,
      totalAmountPaid: totalPaid,
      totalRemainingAmount: totalRemaining,
    };
  },

  // UC29: GET /parking-fees/details
  async getParkingDetails(params = {}) {
    if (!isMockMode()) {
      return request(`/parking-fees/details${buildQueryString(params)}`);
    }
    await delay();
    const db = getMockDb();
    const q = (params.keyword || '').trim().toLowerCase();
    const filtered = db.parkingFees.filter((pf) => {
      const mPeriod = !params.period || pf.period === params.period;
      const mType = !params.vehicleType || pf.vehicleType === params.vehicleType;
      const mStatus = !params.status || pf.status === params.status;
      const mQ =
        !q ||
        pf.apartmentCode.toLowerCase().includes(q) ||
        pf.licensePlate.toLowerCase().includes(q);
      return mPeriod && mType && mStatus && mQ;
    });

    return paginateList(filtered, params.page || 0, params.size || 10);
  },
};
