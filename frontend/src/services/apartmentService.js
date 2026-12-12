import { ApiError, buildQueryString, isMockMode, paginateList, request } from './apiClient';
import { getMockDb, saveMockDb } from './mockDatabase';

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

const findApartment = (db, apartmentIdOrCode) =>
  (db.apartments || []).find(
    (apartment) =>
      String(apartment.id) === String(apartmentIdOrCode) ||
      String(apartment.code).toLowerCase() === String(apartmentIdOrCode).toLowerCase()
  );

// Backend dùng ApiResponse<T>: { success, message, data, errors }.
const unwrapResponse = (response) => {
  if (response && typeof response === 'object' && 'success' in response && 'data' in response) {
    if (!response.success) {
      throw new ApiError(400, response.message || 'Yêu cầu không thành công.', response.errors);
    }
    return response.data;
  }
  return response;
};

const normalizeStatus = (status) => {
  if (status === 'IN_USE') return 'ACTIVE';
  if (status === 'NOT_IN_USE') return 'INACTIVE';
  return status;
};

const normalizeApartment = (apartment = {}) => ({
  ...apartment,
  name: apartment.unitNumber || apartment.name || `Căn hộ ${apartment.code || ''}`,
  unitNumber: apartment.unitNumber || apartment.name || '',
  ownerName: apartment.head?.fullName || apartment.ownerName || '—',
  residentCount: apartment.memberCount ?? apartment.residentCount ?? 0,
  status: normalizeStatus(apartment.status),
});

const normalizeDetail = (response) => {
  const data = unwrapResponse(response) || {};

  // Cấu trúc backend hiện tại là ApartmentDetailResponse dạng phẳng.
  if ('unitNumber' in data || 'memberCount' in data || 'members' in data) {
    const members = (data.members || []).map((member) => ({
      id: member.residentId,
      fullName: member.fullName,
      relationship: member.relationToHead || '—',
      isOwner: Boolean(member.headOfHousehold),
      status: 'CURRENT',
      since: member.since,
    }));
    const head = members.find((member) => member.isOwner);
    return {
      apartment: {
        ...normalizeApartment(data),
        ownerName: head?.fullName || '—',
        residentCount: data.memberCount ?? members.length,
      },
      residents: members,
      // API căn hộ hiện chưa trả về phương tiện và dữ liệu tài chính.
      vehicles: [],
      finance: {
        totalDue: 0,
        totalPaid: 0,
        totalRemaining: 0,
        fees: [],
        paymentHistory: [],
        unavailable: true,
      },
    };
  }

  // Giữ tương thích với dữ liệu mock cũ.
  return {
    ...data,
    apartment: normalizeApartment(data.apartment || {}),
    residents: data.residents || [],
    vehicles: data.vehicles || [],
    finance: data.finance || {
      totalDue: 0,
      totalPaid: 0,
      totalRemaining: 0,
      fees: [],
      paymentHistory: [],
    },
  };
};

export const apartmentService = {
  async listApartments(params = {}) {
    if (!isMockMode()) {
      const response = unwrapResponse(await request(`/apartments${buildQueryString(params)}`));
      if (!response || !Array.isArray(response.content)) {
        throw new ApiError(502, 'Dữ liệu danh sách căn hộ từ máy chủ không đúng định dạng.');
      }
      return {
        ...response,
        content: response.content.map(normalizeApartment),
      };
    }

    await delay();
    const db = getMockDb();
    const keyword = (params.keyword || '').trim().toLowerCase();
    const floor = params.floor ? Number(params.floor) : null;
    const type = params.type || '';
    const status = normalizeStatus(params.status || '');

    const enriched = (db.apartments || []).map((apartment) => {
      const apartmentResidents = (db.residents || []).filter(
        (resident) => resident.apartmentCode === apartment.code && resident.status !== 'CHUYEN_DI'
      );
      const owner = apartmentResidents.find(
        (resident) => resident.isOwner || resident.relationship === 'Chủ hộ'
      );
      return normalizeApartment({
        ...apartment,
        ownerName: owner?.fullName || apartment.ownerName || '—',
        residentCount: apartmentResidents.length,
      });
    });

    const filtered = enriched.filter((apartment) => {
      const matchesKeyword =
        !keyword ||
        apartment.code.toLowerCase().includes(keyword) ||
        apartment.name.toLowerCase().includes(keyword) ||
        apartment.ownerName.toLowerCase().includes(keyword);
      return (
        matchesKeyword &&
        (!floor || apartment.floor === floor) &&
        (!type || apartment.type === type) &&
        (!status || apartment.status === status)
      );
    });

    return paginateList(filtered, params.page || 0, params.size || 10);
  },

  async createApartment(payload) {
    if (!isMockMode()) {
      return unwrapResponse(await request('/apartments', {
        method: 'POST',
        body: JSON.stringify(payload),
      }));
    }

    await delay();
    const db = getMockDb();
    const code = (payload.code || '').trim().toUpperCase();
    if (!code) throw new ApiError(400, 'Mã căn hộ là bắt buộc.');
    if ((db.apartments || []).some((apartment) => apartment.code.toUpperCase() === code)) {
      throw new ApiError(409, `Mã căn hộ "${code}" đã tồn tại trong hệ thống.`);
    }
    const floor = Number(payload.floor);
    const area = Number(payload.area);
    if (!Number.isInteger(floor) || floor < 0) throw new ApiError(400, 'Tầng căn hộ không hợp lệ.');
    if (!area || area <= 0) throw new ApiError(400, 'Diện tích căn hộ phải lớn hơn 0.');

    const id = Math.max(0, ...(db.apartments || []).map((apartment) => Number(apartment.id) || 0)) + 1;
    const apartment = {
      id,
      code,
      name: (payload.unitNumber || '').trim() || `Căn hộ ${code}`,
      floor,
      area,
      type: payload.type,
      ownerName: '—',
      residentCount: 0,
      status: normalizeStatus(payload.status || 'ACTIVE'),
    };
    db.apartments.unshift(apartment);
    saveMockDb(db);
    return apartment;
  },

  async getApartmentById(apartmentId) {
    if (!isMockMode()) {
      return normalizeApartment(unwrapResponse(await request(`/apartments/${apartmentId}`)));
    }
    await delay(140);
    const apartment = findApartment(getMockDb(), apartmentId);
    if (!apartment) throw new ApiError(404, 'Không tìm thấy căn hộ.');
    return normalizeApartment(apartment);
  },

  async updateApartment(apartmentId, payload) {
    if (!isMockMode()) {
      return unwrapResponse(await request(`/apartments/${apartmentId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }));
    }

    await delay();
    const db = getMockDb();
    const index = (db.apartments || []).findIndex((apartment) => String(apartment.id) === String(apartmentId));
    if (index === -1) throw new ApiError(404, 'Không tìm thấy căn hộ.');

    const current = db.apartments[index];
    const floor = Number(payload.floor ?? current.floor);
    const area = Number(payload.area ?? current.area);
    if (!Number.isInteger(floor) || floor < 0) throw new ApiError(400, 'Tầng căn hộ không hợp lệ.');
    if (!area || area <= 0) throw new ApiError(400, 'Diện tích căn hộ phải lớn hơn 0.');

    const updated = normalizeApartment({
      ...current,
      ...payload,
      name: (payload.unitNumber ?? current.unitNumber ?? current.name ?? '').trim(),
      floor,
      area,
      status: normalizeStatus(payload.status ?? current.status),
    });
    db.apartments[index] = updated;
    saveMockDb(db);
    return updated;
  },

  async deleteApartment(apartmentId) {
    if (!isMockMode()) {
      const response = await request(`/apartments/${apartmentId}`, { method: 'DELETE' });
      const data = unwrapResponse(response);
      return { ...(data || {}), message: response?.message || data?.message || 'Đã xử lý xóa căn hộ.' };
    }

    await delay();
    const db = getMockDb();
    const index = (db.apartments || []).findIndex((apartment) => String(apartment.id) === String(apartmentId));
    if (index === -1) throw new ApiError(404, 'Không tìm thấy căn hộ.');
    const apartment = db.apartments[index];
    const hasResidents = (db.residents || []).some(
      (resident) => resident.apartmentCode === apartment.code && resident.status !== 'CHUYEN_DI'
    );
    if (hasResidents) throw new ApiError(409, 'Căn hộ vẫn còn cư dân đang cư trú.');

    const hasHistory =
      [...(db.apartmentFees || []), ...(db.parkingFees || []), ...(db.serviceFees || [])]
        .some((fee) => fee.apartmentCode === apartment.code) ||
      (db.payments || []).some((payment) => payment.apartmentCode === apartment.code);

    if (hasHistory) {
      db.apartments[index] = { ...apartment, status: 'INACTIVE' };
      saveMockDb(db);
      return { message: `Căn hộ ${apartment.code} đã có dữ liệu liên quan nên được chuyển sang ngừng sử dụng.` };
    }

    db.apartments.splice(index, 1);
    saveMockDb(db);
    return { message: `Đã xóa căn hộ ${apartment.code}.` };
  },

  async getApartmentDetail(apartmentId) {
    if (!isMockMode()) {
      return normalizeDetail(await request(`/apartments/${apartmentId}`));
    }

    await delay(180);
    const db = getMockDb();
    const apartment = findApartment(db, apartmentId);
    if (!apartment) throw new ApiError(404, 'Không tìm thấy căn hộ.');

    const residents = (db.residents || []).filter(
      (resident) => resident.apartmentCode === apartment.code && resident.status !== 'CHUYEN_DI'
    );
    const owner = residents.find((resident) => resident.isOwner || resident.relationship === 'Chủ hộ');
    const vehicles = (db.vehicles || []).filter((vehicle) => vehicle.apartmentCode === apartment.code);
    const fees = [
      ...(db.apartmentFees || []).filter((fee) => fee.apartmentCode === apartment.code),
      ...(db.parkingFees || []).filter((fee) => fee.apartmentCode === apartment.code),
      ...(db.serviceFees || []).filter((fee) => fee.apartmentCode === apartment.code),
    ];
    const paymentHistory = (db.payments || []).filter((payment) => payment.apartmentCode === apartment.code);
    const totalDue = fees.reduce((sum, fee) => sum + Number(fee.amountDue || 0), 0);
    const totalPaid = fees.reduce((sum, fee) => sum + Number(fee.amountPaid || 0), 0);
    const totalRemaining = fees.reduce((sum, fee) => sum + Number(fee.remainingAmount || 0), 0);

    return {
      apartment: normalizeApartment({
        ...apartment,
        ownerName: owner?.fullName || apartment.ownerName || '—',
        residentCount: residents.length,
      }),
      residents,
      vehicles,
      finance: { totalDue, totalPaid, totalRemaining, fees, paymentHistory },
    };
  },
};
