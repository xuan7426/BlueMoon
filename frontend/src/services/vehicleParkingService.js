
import {
  ApiError,
  buildQueryString,
  isMockMode,
  paginateList,
  request,
} from './apiClient';

import { getMockDb, saveMockDb } from './mockDatabase';
import { VEHICLE_DEFAULT_RATES } from '../utils/formatters';

const delay = (ms = 220) =>
  new Promise((resolve) => setTimeout(resolve, ms));

// Bóc ApiResponse.data
const unwrapApiResponse = (response) => {
  if (
    response &&
    typeof response === 'object' &&
    'success' in response &&
    'data' in response
  ) {
    if (!response.success) {
      throw new ApiError(
        400,
        response.message || 'Yêu cầu không thành công.',
        response.errors
      );
    }

    return response.data;
  }

  return response;
};

// Đọc danh sách từ response dạng mảng hoặc phân trang
const unwrapPageContent = (response) => {
  const data = unwrapApiResponse(response);

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.content)) {
    return data.content;
  }

  return [];
};

// Đồng bộ loại xe giữa frontend và backend
const mapVehicleTypeToBackend = (type) =>
  type === 'BIKE' ? 'BICYCLE' : type;

const mapVehicleTypeFromBackend = (type) =>
  type === 'BICYCLE' ? 'BIKE' : type;

// Chuẩn hóa dữ liệu phương tiện từ backend
const mapVehicleResponse = (vehicle = {}) => ({
  ...vehicle,
  id: vehicle.id,
  licensePlate: vehicle.plate ?? vehicle.licensePlate ?? '',
  vehicleType: mapVehicleTypeFromBackend(
    vehicle.type ?? vehicle.vehicleType
  ),
  apartmentId: vehicle.apartmentId ?? null,
  apartmentCode: vehicle.apartmentCode ?? '',
  ownerId:
    vehicle.ownerId == null
      ? ''
      : String(vehicle.ownerId),
  ownerName: vehicle.ownerName ?? '',
  registeredDate:
    vehicle.registeredAt ??
    vehicle.registeredDate ??
    '',
});

// Chuẩn hóa payload trước khi gửi backend
const mapVehiclePayloadToBackend = (payload = {}) => {
  const plate =
    payload.plate ??
    payload.licensePlate ??
    '';

  const type =
    payload.type ??
    payload.vehicleType ??
    '';

  const apartmentId = payload.apartmentId;

  return {
    plate: String(plate).trim().toUpperCase(),
    type: mapVehicleTypeToBackend(type),
    brand: String(payload.brand ?? '').trim() || null,
    color: String(payload.color ?? '').trim() || null,
    apartmentId: Number(apartmentId),
    ownerId: payload.ownerId
      ? Number(payload.ownerId)
      : null,
    registeredAt:
      payload.registeredAt ??
      payload.registeredDate ??
      null,
    status: payload.status || 'ACTIVE',
  };
};

// Chuẩn hóa dữ liệu căn hộ và cư dân
const normalizeApartment = (apartment = {}) => ({
  ...apartment,
  id: Number(apartment.id),
  code: apartment.code ?? apartment.apartmentCode ?? '',
  ownerName:
    apartment.head?.fullName ??
    apartment.ownerName ??
    '—',
});

const normalizeResident = (resident = {}) => {
  const currentApartment =
    resident.currentApartment || {};

  const apartmentObject =
    resident.apartment || {};

  return {
    ...resident,
    id: resident.id ?? resident.residentId,
    fullName:
      resident.fullName ??
      resident.name ??
      '',
    apartmentId:
      currentApartment.apartmentId ??
      currentApartment.id ??
      resident.apartmentId ??
      apartmentObject.id ??
      null,
    apartmentCode:
      resident.currentApartmentCode ??
      currentApartment.apartmentCode ??
      currentApartment.code ??
      resident.apartmentCode ??
      apartmentObject.code ??
      '',
    isOwner: Boolean(
      currentApartment.headOfHousehold ??
      resident.headOfHousehold ??
      resident.isOwner
    ),
    relationship:
      currentApartment.relationToHead ??
      resident.relationToHead ??
      resident.relationship ??
      '',
  };
};

export const vehicleParkingService = {
  // ==========================================
  // PARKING RATES
  // ==========================================

  // Lấy mức phí gửi xe
  async getParkingRates() {
    if (!isMockMode()) {
      try {
        const response = await request('/parking-fees/rates');
        return unwrapApiResponse(response);
      } catch {
        return { ...VEHICLE_DEFAULT_RATES };
      }
    }

    const db = getMockDb();

    return {
      ...(db.parkingRates || VEHICLE_DEFAULT_RATES),
    };
  },

  // Lưu mức phí gửi xe
  async saveParkingRates(rates) {
    const normalized = {
      BIKE: Number(
        rates?.BIKE ?? VEHICLE_DEFAULT_RATES.BIKE
      ),
      MOTORBIKE: Number(
        rates?.MOTORBIKE ??
        VEHICLE_DEFAULT_RATES.MOTORBIKE
      ),
      CAR: Number(
        rates?.CAR ?? VEHICLE_DEFAULT_RATES.CAR
      ),
    };

    if (!isMockMode()) {
      window.dispatchEvent(
        new CustomEvent('bluemoon:parking-rates-changed')
      );

      return normalized;
    }

    const db = getMockDb();

    db.parkingRates = normalized;

    db.fees = db.fees.map((fee) =>
      fee.useParkingRates ||
      (
        fee.category === 'Phí gửi xe' &&
        fee.calculationMethod === 'BY_VEHICLE'
      )
        ? {
            ...fee,
            vehicleRates: { ...normalized },
            unitPrice: normalized.MOTORBIKE,
          }
        : fee
    );

    saveMockDb(db);

    window.dispatchEvent(
      new CustomEvent('bluemoon:parking-rates-changed')
    );

    return normalized;
  },

  // ==========================================
  // APARTMENTS AND RESIDENTS
  // ==========================================

  // Lấy danh sách căn hộ và cư dân cho dropdown
  async getApartmentsAndResidents() {
    if (!isMockMode()) {
      const [
        apartmentResult,
        residentResult,
      ] = await Promise.allSettled([
        request('/apartments?page=0&size=200'),
        request('/residents?page=0&size=200'),
      ]);

      let apartments = [];
      let residents = [];

      // Lấy danh sách căn hộ
      if (apartmentResult.status === 'fulfilled') {
        apartments = unwrapPageContent(
          apartmentResult.value
        )
          .filter(
            (apartment) =>
              apartment &&
              (apartment.code || apartment.apartmentCode)
          )
          .map(normalizeApartment);
      } else {
        console.error(
          'Không tải được danh sách căn hộ:',
          apartmentResult.reason
        );
      }

      // Lấy danh sách cư dân
      if (residentResult.status === 'fulfilled') {
        residents = unwrapPageContent(
          residentResult.value
        )
          .map(normalizeResident)
          .filter(
            (resident) =>
              resident.id != null &&
              resident.apartmentCode
          );
      } else {
        console.error(
          'Không tải được danh sách cư dân:',
          residentResult.reason
        );
      }

      // Dự phòng: lấy chủ hộ từ API căn hộ
      if (residents.length === 0) {
        residents = apartments
          .filter(
            (apartment) =>
              apartment.head?.residentId != null
          )
          .map((apartment) => ({
            id: apartment.head.residentId,
            fullName: apartment.head.fullName,
            apartmentId: apartment.id,
            apartmentCode: apartment.code,
            isOwner: true,
            relationship: 'CHU_HO',
          }));
      }

      return {
        apartments,
        residents,
      };
    }

    // Mock mode
    await delay(100);

    const db = getMockDb();

    return {
      apartments: db.apartments || [],
      residents: db.residents || [],
    };
  },

  // ==========================================
  // VEHICLES
  // ==========================================

  // UC26: GET /vehicles
  async listVehicles(params = {}) {
    if (!isMockMode()) {
      const query = {
        q: params.keyword || undefined,
        type: params.vehicleType
          ? mapVehicleTypeToBackend(params.vehicleType)
          : undefined,
        status: params.status || undefined,
        page: params.page ?? 0,
        size: params.size ?? 10,
      };

      const response = await request(
        `/vehicles${buildQueryString(query)}`
      );

      // Backend hiện tại trả data là mảng
      const rows = unwrapPageContent(response).map(
        mapVehicleResponse
      );

      const page = Math.max(
        0,
        Number(params.page) || 0
      );

      const size = Math.max(
        1,
        Number(params.size) || 10
      );

      return {
        content: rows.slice(
          page * size,
          (page + 1) * size
        ),
        page,
        size,
        totalElements: rows.length,
        totalPages: Math.max(
          1,
          Math.ceil(rows.length / size)
        ),
      };
    }

    // Mock mode
    await delay();

    const db = getMockDb();

    const keyword = (params.keyword || '')
      .trim()
      .toLowerCase();

    const type = params.vehicleType || '';
    const status = params.status || '';

    const filtered = db.vehicles.filter((vehicle) => {
      const matchKeyword =
        !keyword ||
        vehicle.licensePlate
          ?.toLowerCase()
          .includes(keyword) ||
        vehicle.apartmentCode
          ?.toLowerCase()
          .includes(keyword) ||
        vehicle.ownerName
          ?.toLowerCase()
          .includes(keyword) ||
        vehicle.brand
          ?.toLowerCase()
          .includes(keyword);

      const matchType =
        !type || vehicle.vehicleType === type;

      const matchStatus =
        !status || vehicle.status === status;

      return (
        matchKeyword &&
        matchType &&
        matchStatus
      );
    });

    return paginateList(
      filtered,
      params.page || 0,
      params.size || 10
    );
  },

  // UC26: GET /vehicles/{vehicleId}
  async getVehicleDetail(vehicleId) {
    if (!isMockMode()) {
      const response = await request(
        `/vehicles/${vehicleId}`
      );

      return mapVehicleResponse(
        unwrapApiResponse(response)
      );
    }

    await delay(120);

    const vehicle = getMockDb().vehicles.find(
      (item) => item.id === vehicleId
    );

    if (!vehicle) {
      throw new ApiError(
        404,
        'Không tìm thấy phương tiện.'
      );
    }

    return vehicle;
  },

  // UC26: POST /vehicles
  async createVehicle(payload) {
    if (!isMockMode()) {
      const requestBody =
        mapVehiclePayloadToBackend(payload);

      if (
        !requestBody.plate ||
        !requestBody.type ||
        !Number.isInteger(requestBody.apartmentId)
      ) {
        throw new ApiError(
          400,
          'Vui lòng nhập biển số, loại xe và chọn căn hộ hợp lệ.'
        );
      }

      const response = await request('/vehicles', {
        method: 'POST',
        body: JSON.stringify(requestBody),
      });

      return mapVehicleResponse(
        unwrapApiResponse(response)
      );
    }

    // Mock mode
    await delay();

    const db = getMockDb();

    const plateNorm = String(
      payload.plate ?? payload.licensePlate ?? ''
    )
      .trim()
      .toUpperCase();

    if (
      db.vehicles.some(
        (vehicle) =>
          vehicle.licensePlate.toUpperCase() === plateNorm
      )
    ) {
      throw new ApiError(
        409,
        `Biển số xe ${plateNorm} đã tồn tại trong hệ thống.`
      );
    }

    const apartment = (db.apartments || []).find(
      (item) =>
        String(item.id) ===
          String(payload.apartmentId) ||
        String(item.code) ===
          String(payload.apartmentCode)
    );

    const resident = db.residents.find(
      (item) =>
        String(item.id) ===
        String(payload.ownerId)
    );

    const newVehicle = {
      id: `VEH-${String(
        db.vehicles.length + 1
      ).padStart(3, '0')}`,
      licensePlate: plateNorm,
      vehicleType:
        payload.type ??
        payload.vehicleType ??
        'MOTORBIKE',
      brand: payload.brand || '',
      color: payload.color || '',
      apartmentId:
        payload.apartmentId ??
        apartment?.id ??
        null,
      apartmentCode:
        apartment?.code ??
        payload.apartmentCode ??
        '',
      ownerId: payload.ownerId || '',
      ownerName: resident
        ? resident.fullName
        : 'Cư dân',
      registeredDate:
        payload.registeredAt ??
        payload.registeredDate ??
        new Date().toISOString().slice(0, 10),
      status: payload.status || 'ACTIVE',
    };

    db.vehicles.unshift(newVehicle);

    saveMockDb(db);

    return newVehicle;
  },

  // UC27: PUT /vehicles/{vehicleId}
  async updateVehicle(vehicleId, payload) {
    if (!isMockMode()) {
      const requestBody =
        mapVehiclePayloadToBackend(payload);

      if (
        !requestBody.plate ||
        !requestBody.type ||
        !Number.isInteger(requestBody.apartmentId)
      ) {
        throw new ApiError(
          400,
          'Vui lòng nhập biển số, loại xe và chọn căn hộ hợp lệ.'
        );
      }

      const response = await request(
        `/vehicles/${vehicleId}`,
        {
          method: 'PUT',
          body: JSON.stringify(requestBody),
        }
      );

      return mapVehicleResponse(
        unwrapApiResponse(response)
      );
    }

    // Mock mode
    await delay();

    const db = getMockDb();

    const index = db.vehicles.findIndex(
      (vehicle) => vehicle.id === vehicleId
    );

    if (index === -1) {
      throw new ApiError(
        404,
        'Không tìm thấy phương tiện.'
      );
    }

    const currentVehicle = db.vehicles[index];

    const plateNorm = String(
      payload.plate ??
      payload.licensePlate ??
      currentVehicle.licensePlate
    )
      .trim()
      .toUpperCase();

    if (
      db.vehicles.some(
        (vehicle, i) =>
          i !== index &&
          vehicle.licensePlate.toUpperCase() === plateNorm
      )
    ) {
      throw new ApiError(
        409,
        `Biển số xe ${plateNorm} đã tồn tại.`
      );
    }

    const apartment = (db.apartments || []).find(
      (item) =>
        String(item.id) ===
          String(payload.apartmentId) ||
        String(item.code) ===
          String(payload.apartmentCode)
    );

    const resident = db.residents.find(
      (item) =>
        String(item.id) ===
        String(payload.ownerId)
    );

    const updatedVehicle = {
      ...currentVehicle,
      ...payload,
      licensePlate: plateNorm,
      vehicleType:
        payload.type ??
        payload.vehicleType ??
        currentVehicle.vehicleType,
      apartmentId:
        payload.apartmentId ??
        apartment?.id ??
        currentVehicle.apartmentId,
      apartmentCode:
        apartment?.code ??
        payload.apartmentCode ??
        currentVehicle.apartmentCode,
      ownerName: resident
        ? resident.fullName
        : currentVehicle.ownerName,
      registeredDate:
        payload.registeredAt ??
        payload.registeredDate ??
        currentVehicle.registeredDate,
    };

    db.vehicles[index] = updatedVehicle;

    saveMockDb(db);

    return updatedVehicle;
  },

  // ==========================================
  // PARKING FEE PREVIEW
  // ==========================================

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

    const {
      period,
      apartmentCode = '',
      vehicleType = '',
      customRates = {},
    } = payload;

    const today = new Date()
      .toISOString()
      .slice(0, 10);

    const periodObj = db.feePeriods.find(
      (item) =>
        item.month === period ||
        item.name === period
    );

    const canReapply = Boolean(
      periodObj &&
      periodObj.startDate &&
      today < periodObj.startDate
    );

    const fallbackRates =
      db.parkingRates || VEHICLE_DEFAULT_RATES;

    const rates = {
      BIKE: Number(
        customRates.BIKE ?? fallbackRates.BIKE
      ),
      MOTORBIKE: Number(
        customRates.MOTORBIKE ??
        fallbackRates.MOTORBIKE
      ),
      CAR: Number(
        customRates.CAR ?? fallbackRates.CAR
      ),
    };

    db.parkingRates = { ...rates };

    db.fees = db.fees.map((fee) =>
      fee.useParkingRates ||
      (
        fee.category === 'Phí gửi xe' &&
        fee.calculationMethod === 'BY_VEHICLE'
      )
        ? {
            ...fee,
            vehicleRates: { ...rates },
            unitPrice: rates.MOTORBIKE,
          }
        : fee
    );

    saveMockDb(db);

    window.dispatchEvent(
      new CustomEvent('bluemoon:parking-rates-changed')
    );

    const activeVehicles = db.vehicles.filter(
      (vehicle) => {
        const matchActive =
          vehicle.status === 'ACTIVE';

        const matchApartment =
          !apartmentCode ||
          vehicle.apartmentCode === apartmentCode;

        const matchType =
          !vehicleType ||
          vehicle.vehicleType === vehicleType;

        return (
          matchActive &&
          matchApartment &&
          matchType
        );
      }
    );

    const items = activeVehicles.map((vehicle) => {
      const unitPrice =
        rates[vehicle.vehicleType] ?? 0;

      const existing = db.parkingFees.find(
        (fee) =>
          fee.vehicleId === vehicle.id &&
          fee.period === period
      );

      const isDuplicate =
        Boolean(existing) && !canReapply;

      const willUpdate =
        Boolean(existing) && canReapply;

      return {
        vehicleId: vehicle.id,
        apartmentCode: vehicle.apartmentCode,
        licensePlate: vehicle.licensePlate,
        vehicleType: vehicle.vehicleType,
        unitPrice,
        period,
        amountDue: unitPrice,
        status: existing
          ? existing.status
          : 'UNPAID',
        isDuplicate,
        willUpdate,
      };
    });

    const applicableItems = items.filter(
      (item) => !item.isDuplicate
    );

    return {
      period,
      periodStartDate:
        periodObj?.startDate || null,
      canReapply,
      items,
      totalNew: applicableItems.length,
      totalAmount: applicableItems.reduce(
        (sum, item) => sum + item.amountDue,
        0
      ),
    };
  },

  // ==========================================
  // GENERATE PARKING FEES
  // ==========================================

  // UC28: POST /parking-fees/generate
  async generateParkingFees(payload) {
    if (!isMockMode()) {
      return request('/parking-fees/generate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }

    await delay(280);

    const preview =
      await this.previewParkingFees(payload);

    const db = getMockDb();

    let createdCount = 0;
    let updatedCount = 0;

    const processedItems = [];
    const newItems = [];

    preview.items.forEach((item, index) => {
      if (item.isDuplicate) {
        return;
      }

      const existingIndex = db.parkingFees.findIndex(
        (fee) =>
          fee.vehicleId === item.vehicleId &&
          fee.period === item.period
      );

      if (
        existingIndex !== -1 &&
        preview.canReapply
      ) {
        const current =
          db.parkingFees[existingIndex];

        const newRemaining = Math.max(
          0,
          item.amountDue - current.amountPaid
        );

        const newStatus =
          newRemaining <= 0
            ? 'PAID'
            : current.amountPaid > 0
              ? 'PARTIALLY_PAID'
              : 'UNPAID';

        const updatedRecord = {
          ...current,
          apartmentCode: item.apartmentCode,
          licensePlate: item.licensePlate,
          vehicleType: item.vehicleType,
          unitPrice: item.unitPrice,
          amountDue: item.amountDue,
          remainingAmount: newRemaining,
          status: newStatus,
        };

        db.parkingFees[existingIndex] =
          updatedRecord;

        updatedCount += 1;
        processedItems.push(updatedRecord);
      } else if (existingIndex === -1) {
        const createdRecord = {
          id: `PF-${Date.now()
            .toString()
            .slice(-4)}${index}`,
          vehicleId: item.vehicleId,
          apartmentCode: item.apartmentCode,
          licensePlate: item.licensePlate,
          vehicleType: item.vehicleType,
          period: item.period,
          unitPrice: item.unitPrice,
          amountDue: item.amountDue,
          amountPaid: 0,
          remainingAmount: item.amountDue,
          status: 'UNPAID',
        };

        newItems.push(createdRecord);
        createdCount += 1;
        processedItems.push(createdRecord);
      }
    });

    if (
      createdCount === 0 &&
      updatedCount === 0
    ) {
      throw new ApiError(
        409,
        `Phí gửi xe cho kỳ ${payload.period} của các phương tiện này đã được lập trước đó.`
      );
    }

    if (newItems.length > 0) {
      db.parkingFees.unshift(...newItems);
    }

    saveMockDb(db);

    return {
      createdCount,
      updatedCount,
      items: processedItems,
    };
  },

  // ==========================================
  // PARKING FEE LIST
  // ==========================================

  // UC28: GET /parking-fees
  async listParkingFees(params = {}) {
    if (!isMockMode()) {
      return request(
        `/parking-fees${buildQueryString(params)}`
      );
    }

    await delay();

    const db = getMockDb();

    const filtered = db.parkingFees.filter((fee) => {
      const matchPeriod =
        !params.period ||
        fee.period === params.period;

      const matchType =
        !params.vehicleType ||
        fee.vehicleType === params.vehicleType;

      return matchPeriod && matchType;
    });

    return paginateList(
      filtered,
      params.page || 0,
      params.size || 10
    );
  },

  // ==========================================
  // PARKING SUMMARY
  // ==========================================

  // UC29: GET /parking-fees/summary
  async getParkingSummary(params = {}) {
    if (!isMockMode()) {
      return unwrapApiResponse(await request(
        `/parking-fees/summary${buildQueryString(params)}`
      ));
    }

    await delay(160);

    const db = getMockDb();

    const rows = db.parkingFees.filter((fee) => {
      const matchPeriod =
        !params.period ||
        fee.period === params.period;

      const matchType =
        !params.vehicleType ||
        fee.vehicleType === params.vehicleType;

      return matchPeriod && matchType;
    });

    const totalVehicles = db.vehicles.filter(
      (vehicle) => vehicle.status === 'ACTIVE'
    ).length;

    const totalDue = rows.reduce(
      (sum, row) => sum + row.amountDue,
      0
    );

    const totalPaid = rows.reduce(
      (sum, row) => sum + row.amountPaid,
      0
    );

    const totalRemaining = rows.reduce(
      (sum, row) => sum + row.remainingAmount,
      0
    );

    return {
      totalRegisteredVehicles: totalVehicles,
      totalAmountDue: totalDue,
      totalAmountPaid: totalPaid,
      totalRemainingAmount: totalRemaining,
    };
  },

  // Ghi nhận thu tiền cho một khoản phí gửi xe.
  async payParkingFee(id, payload) {
    if (!isMockMode()) {
      return unwrapApiResponse(await request(`/parking-fees/${id}/payments`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }));
    }

    await delay();
    const db = getMockDb();
    const fee = db.parkingFees.find((item) => String(item.id) === String(id));
    if (!fee) throw new ApiError(404, 'Không tìm thấy khoản phí gửi xe.');
    const amount = Number(payload.amount);
    const remaining = Number(fee.remainingAmount ?? (fee.amountDue - fee.amountPaid));
    if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) {
      throw new ApiError(400, 'Số tiền thu phải lớn hơn 0 và không vượt quá số còn thiếu.');
    }
    fee.amountPaid = Number(fee.amountPaid || 0) + amount;
    fee.remainingAmount = Number(fee.amountDue) - fee.amountPaid;
    fee.status = fee.remainingAmount <= 0 ? 'PAID' : 'PARTIALLY_PAID';
    saveMockDb(db);
    return fee;
  },

  // ==========================================
  // PARKING FEE DETAILS
  // ==========================================

  // UC29: GET /parking-fees/details
  async getParkingDetails(params = {}) {
    if (!isMockMode()) {
      return unwrapApiResponse(await request(
        `/parking-fees/details${buildQueryString(params)}`
      ));
    }

    await delay();

    const db = getMockDb();

    const keyword = (params.keyword || '')
      .trim()
      .toLowerCase();

    const filtered = db.parkingFees.filter((fee) => {
      const matchPeriod =
        !params.period ||
        fee.period === params.period;

      const matchType =
        !params.vehicleType ||
        fee.vehicleType === params.vehicleType;

      const matchStatus =
        !params.status ||
        fee.status === params.status;

      const matchKeyword =
        !keyword ||
        fee.apartmentCode
          .toLowerCase()
          .includes(keyword) ||
        fee.licensePlate
          .toLowerCase()
          .includes(keyword);

      return (
        matchPeriod &&
        matchType &&
        matchStatus &&
        matchKeyword
      );
    });

    return paginateList(
      filtered,
      params.page || 0,
      params.size || 10
    );
  },
};
