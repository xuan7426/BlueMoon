import { ApiError, buildQueryString, isMockMode, paginateList, request } from './apiClient';
import { getMockDb, saveMockDb } from './mockDatabase';

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

const findApartment = (db, apartmentIdOrCode) =>
  (db.apartments || []).find(
    (a) =>
      String(a.id) === String(apartmentIdOrCode) ||
      a.code.toLowerCase() === String(apartmentIdOrCode).toLowerCase()
  );

export const apartmentService = {
  // UC15: GET /apartments
  async listApartments(params = {}) {
    if (!isMockMode()) {
      return request(`/apartments${buildQueryString(params)}`);
    }
    await delay();
    const db = getMockDb();
    const q = (params.keyword || '').trim().toLowerCase();
    const floor = params.floor ? Number(params.floor) : null;
    const type = params.type || '';
    const status = params.status || '';

    const enriched = (db.apartments || []).map((apt) => {
      const aptResidents = (db.residents || []).filter(
        (r) => r.apartmentCode === apt.code && r.status !== 'CHUYEN_DI'
      );
      const owner = aptResidents.find((r) => r.isOwner || r.relationship === 'Chủ hộ');
      return {
        ...apt,
        ownerName: owner ? owner.fullName : apt.ownerName || '—',
        residentCount: aptResidents.length,
      };
    });

    const filtered = enriched.filter((a) => {
      const mQ =
        !q ||
        a.code.toLowerCase().includes(q) ||
        (a.name || '').toLowerCase().includes(q) ||
        (a.ownerName || '').toLowerCase().includes(q);
      const mFloor = !floor || a.floor === floor;
      const mType = !type || a.type === type;
      const mStatus = !status || a.status === status;
      return mQ && mFloor && mType && mStatus;
    });

    return paginateList(filtered, params.page || 0, params.size || 5);
  },

  // UC12: POST /apartments
  async createApartment(payload) {
    if (!isMockMode()) {
      return request('/apartments', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    await delay();
    const db = getMockDb();
    const codeNorm = (payload.code || '').trim().toUpperCase();
    if (!codeNorm) throw new ApiError(400, 'Mã căn hộ là bắt buộc.');
    if ((db.apartments || []).some((a) => a.code.toUpperCase() === codeNorm)) {
      throw new ApiError(409, `Mã căn hộ "${codeNorm}" đã tồn tại trong hệ thống.`);
    }
    const floor = Number(payload.floor);
    const area = Number(payload.area);
    if (!Number.isInteger(floor) || floor < 1) {
      throw new ApiError(400, 'Tầng căn hộ phải là số nguyên dương.');
    }
    if (!area || area <= 0) {
      throw new ApiError(400, 'Diện tích căn hộ phải lớn hơn 0.');
    }

    const nextId = Math.max(0, ...(db.apartments || []).map((a) => Number(a.id) || 0)) + 1;
    const newApt = {
      id: nextId,
      code: codeNorm,
      name: (payload.name || '').trim() || `Căn hộ ${codeNorm}`,
      floor,
      area,
      type: payload.type,
      ownerName: '—',
      status: payload.status || 'NOT_IN_USE',
    };

    db.apartments.unshift(newApt);
    saveMockDb(db);
    return { ...newApt, residentCount: 0 };
  },

  // UC13: GET /apartments/{apartmentId}
  async getApartmentById(apartmentId) {
    if (!isMockMode()) {
      return request(`/apartments/${apartmentId}`);
    }
    await delay(140);
    const db = getMockDb();
    const apt = findApartment(db, apartmentId);
    if (!apt) throw new ApiError(404, 'Không tìm thấy căn hộ.');
    return { ...apt };
  },

  // UC13: PATCH /apartments/{apartmentId}
  async updateApartment(apartmentId, payload) {
    if (!isMockMode()) {
      return request(`/apartments/${apartmentId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    }
    await delay();
    const db = getMockDb();
    const idx = (db.apartments || []).findIndex((a) => String(a.id) === String(apartmentId));
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy căn hộ.');

    const current = db.apartments[idx];
    const codeNorm = (payload.code || current.code).trim().toUpperCase();
    if (db.apartments.some((a, i) => i !== idx && a.code.toUpperCase() === codeNorm)) {
      throw new ApiError(409, `Mã căn hộ "${codeNorm}" đã tồn tại.`);
    }

    const floor = Number(payload.floor ?? current.floor);
    const area = Number(payload.area ?? current.area);
    if (!Number.isInteger(floor) || floor < 1) {
      throw new ApiError(400, 'Tầng căn hộ phải là số nguyên dương.');
    }
    if (!area || area <= 0) {
      throw new ApiError(400, 'Diện tích căn hộ phải lớn hơn 0.');
    }

    const updated = {
      ...current,
      ...payload,
      code: codeNorm,
      name: (payload.name ?? current.name).trim() || `Căn hộ ${codeNorm}`,
      floor,
      area,
    };

    db.apartments[idx] = updated;
    saveMockDb(db);
    return updated;
  },

  // UC14: DELETE /apartments/{apartmentId}
  async deleteApartment(apartmentId) {
    if (!isMockMode()) {
      return request(`/apartments/${apartmentId}`, { method: 'DELETE' });
    }
    await delay();
    const db = getMockDb();
    const idx = (db.apartments || []).findIndex((a) => String(a.id) === String(apartmentId));
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy căn hộ.');

    const apt = db.apartments[idx];
    const hasResidents = (db.residents || []).some(
      (r) => r.apartmentCode === apt.code && r.status !== 'CHUYEN_DI'
    );
    const hasVehicles = (db.vehicles || []).some(
      (v) => v.apartmentCode === apt.code && v.status === 'ACTIVE'
    );
    const hasUnpaidDebt = [
      ...(db.apartmentFees || []),
      ...(db.parkingFees || []),
      ...(db.serviceFees || []),
    ].some((f) => f.apartmentCode === apt.code && Number(f.remainingAmount) > 0);

    const reasons = [];
    if (hasResidents) reasons.push('còn cư dân đang cư trú');
    if (hasVehicles) reasons.push('còn phương tiện đang đăng ký');
    if (hasUnpaidDebt) reasons.push('còn công nợ chưa thanh toán');

    if (reasons.length > 0) {
      throw new ApiError(
        409,
        `Không thể xóa căn hộ ${apt.code} vì hiện ${reasons.join(', ')}.`
      );
    }

    const hasHistory =
      (db.apartmentFees || []).some((f) => f.apartmentCode === apt.code) ||
      (db.payments || []).some((p) => p.apartmentCode === apt.code);

    if (hasHistory) {
      db.apartments[idx] = { ...apt, status: 'NOT_IN_USE' };
      saveMockDb(db);
      return {
        action: 'DEACTIVATED',
        apartment: db.apartments[idx],
        message: `Căn hộ ${apt.code} đã có lịch sử giao dịch nên được chuyển sang trạng thái NOT_IN_USE (không sử dụng).`,
      };
    }

    db.apartments.splice(idx, 1);
    saveMockDb(db);
    return {
      action: 'DELETED',
      message: `Đã xóa căn hộ ${apt.code} khỏi danh sách.`,
    };
  },

  // UC15: GET /apartments/{apartmentId}/detail
  async getApartmentDetail(apartmentId) {
    if (!isMockMode()) {
      return request(`/apartments/${apartmentId}/detail`);
    }
    await delay(180);
    const db = getMockDb();
    const apt = findApartment(db, apartmentId);
    if (!apt) throw new ApiError(404, 'Không tìm thấy căn hộ.');

    const residents = (db.residents || []).filter(
      (r) => r.apartmentCode === apt.code && r.status !== 'CHUYEN_DI'
    );
    const owner = residents.find((r) => r.isOwner || r.relationship === 'Chủ hộ');
    const vehicles = (db.vehicles || []).filter((v) => v.apartmentCode === apt.code);

    const feeItems = [
      ...(db.apartmentFees || [])
        .filter((af) => af.apartmentCode === apt.code)
        .map((af) => ({
          id: af.id,
          name: af.feeName,
          period: af.periodName,
          amountDue: af.amountDue,
          amountPaid: af.amountPaid,
          remainingAmount: af.remainingAmount,
          status: af.status,
        })),
      ...(db.parkingFees || [])
        .filter((pf) => pf.apartmentCode === apt.code)
        .map((pf) => ({
          id: pf.id,
          name: `Phí gửi xe (${pf.licensePlate})`,
          period: pf.period,
          amountDue: pf.amountDue,
          amountPaid: pf.amountPaid,
          remainingAmount: pf.remainingAmount,
          status: pf.status,
        })),
      ...(db.serviceFees || [])
        .filter((sf) => sf.apartmentCode === apt.code)
        .map((sf) => ({
          id: sf.id,
          name: `Phí dịch vụ: ${sf.serviceName}`,
          period: sf.period,
          amountDue: sf.amountDue,
          amountPaid: sf.amountPaid,
          remainingAmount: sf.remainingAmount,
          status: sf.status,
        })),
    ];

    const paymentHistory = (db.payments || []).filter((p) => p.apartmentCode === apt.code);

    const totalDue = feeItems.reduce((s, f) => s + Number(f.amountDue || 0), 0);
    const totalPaid = feeItems.reduce((s, f) => s + Number(f.amountPaid || 0), 0);
    const totalRemaining = feeItems.reduce((s, f) => s + Number(f.remainingAmount || 0), 0);

    return {
      apartment: {
        ...apt,
        ownerName: owner ? owner.fullName : apt.ownerName || '—',
        residentCount: residents.length,
      },
      residents,
      vehicles,
      finance: {
        totalDue,
        totalPaid,
        totalRemaining,
        fees: feeItems,
        paymentHistory,
      },
    };
  },
};
