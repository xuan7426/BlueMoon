
import {
  ApiError,
  buildQueryString,
  isMockMode,
  paginateList,
  request,
} from './apiClient';
import { getMockDb, saveMockDb } from './mockDatabase';

const delay = (ms = 220) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const unwrap = (response) => {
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

const toArray = (response) => {
  const data = unwrap(response);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

const toId = (value) => {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }

  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : undefined;
};

const mapCharge = (item = {}) => ({
  ...item,
  id: item.id,
  apartmentId: item.apartmentId,
  apartmentCode: item.apartmentCode ?? item.apartment?.code ?? '',
  serviceTypeId: item.serviceTypeId ?? item.serviceType?.id,
  serviceType:
    item.serviceType?.code ??
    item.serviceTypeCode ??
    item.serviceType ??
    '',
  serviceName:
    item.serviceType?.name ??
    item.serviceName ??
    '',
  period: item.period ?? item.feePeriod?.name ?? '',
  amountDue: Number(item.amountDue ?? item.amount ?? 0),
  amountPaid: Number(item.amountPaid ?? 0),
  remainingAmount: Number(
    item.remainingAmount ??
    Math.max(
      0,
      Number(item.amountDue ?? item.amount ?? 0) -
      Number(item.amountPaid ?? 0)
    )
  ),
  status: item.status ?? 'UNPAID',
});

const mapType = (item = {}) => ({
  ...item,
  id: item.id,
  code: item.code ?? item.typeCode ?? '',
  name: item.name ?? item.typeName ?? '',
  unit: item.unit ?? '',
  unitPrice: Number(item.unitPrice ?? 0),
  calculationMethod: item.calculationMethod ?? '',
});

const mapPeriodId = (params = {}) =>
  toId(params.feePeriodId ?? params.periodId);

const mapTypeId = (params = {}) =>
  toId(params.serviceTypeId ?? params.typeId);

const requireId = (value, label) => {
  const id = toId(value);

  if (!id) {
    throw new ApiError(400, `Vui lòng chọn ${label} hợp lệ.`);
  }

  return id;
};

export const serviceFeeService = {
  // ==========================================
  // SERVICE TYPES
  // ==========================================

  // GET /api/utilities/types
  async listServiceTypes() {
    if (!isMockMode()) {
      const response = await request('/utilities/types');
      return toArray(response).map(mapType);
    }

    await delay();

    const db = getMockDb();
    return (db.serviceTypes || []).map(mapType);
  },

  // POST /api/utilities/types
  async createServiceType(payload = {}) {
    const body = {
      code: String(payload.code ?? '').trim(),
      name: String(payload.name ?? payload.serviceName ?? '').trim(),
      unit: String(payload.unit ?? '').trim(),
      unitPrice: Number(payload.unitPrice ?? 0),
      calculationMethod: payload.calculationMethod || 'FIXED',
    };

    if (!body.code || !body.name) {
      throw new ApiError(400, 'Mã và tên dịch vụ không được để trống.');
    }

    if (!isMockMode()) {
      return unwrap(
        await request('/utilities/types', {
          method: 'POST',
          body: JSON.stringify(body),
        })
      );
    }

    await delay();

    const db = getMockDb();
    db.serviceTypes = db.serviceTypes || [];

    const duplicated = db.serviceTypes.some(
      (item) => item.code === body.code
    );

    if (duplicated) {
      throw new ApiError(409, 'Mã loại dịch vụ đã tồn tại.');
    }

    const created = {
      id: Date.now(),
      ...body,
      active: true,
    };

    db.serviceTypes.unshift(created);
    saveMockDb(db);

    return created;
  },

  // ==========================================
  // UTILITY READINGS
  // ==========================================

  // POST /api/utilities/readings
  async createReading(payload = {}) {
    const body = {
      apartmentId: requireId(
        payload.apartmentId,
        'căn hộ'
      ),
      serviceTypeId: requireId(
        payload.serviceTypeId ?? payload.typeId,
        'loại dịch vụ'
      ),
      feePeriodId: requireId(
        payload.feePeriodId ?? payload.periodId,
        'kỳ thu'
      ),
      previousIndex: Number(
        payload.previousIndex ?? payload.startIndex ?? 0
      ),
      currentIndex: Number(
        payload.currentIndex ?? payload.endIndex
      ),
    };

    if (
      !Number.isFinite(body.previousIndex) ||
      !Number.isFinite(body.currentIndex) ||
      body.previousIndex < 0 ||
      body.currentIndex < body.previousIndex
    ) {
      throw new ApiError(
        400,
        'Chỉ số hiện tại phải lớn hơn hoặc bằng chỉ số trước đó.'
      );
    }

    if (!isMockMode()) {
      return unwrap(
        await request('/utilities/readings', {
          method: 'POST',
          body: JSON.stringify(body),
        })
      );
    }

    await delay();

    const db = getMockDb();
    db.utilityReadings = db.utilityReadings || [];

    const created = {
      id: Date.now(),
      ...body,
      consumption: body.currentIndex - body.previousIndex,
      createdAt: new Date().toISOString(),
    };

    db.utilityReadings.unshift(created);
    saveMockDb(db);

    return created;
  },

  // Giữ tên cũ để các trang đang dùng createNotice không bị lỗi import.
  // Backend hiện không có API tạo notice với payload cũ.
  async createNotice(payload = {}) {
    if (payload.apartmentId && payload.serviceTypeId && payload.feePeriodId) {
      return this.createReading(payload);
    }

    throw new ApiError(
      400,
      'Dữ liệu thông báo cũ không tương thích. Cần có apartmentId, serviceTypeId, feePeriodId, previousIndex và currentIndex để nhập chỉ số.'
    );
  },

  async updateNotice() {
    throw new ApiError(
      501,
      'Backend hiện chưa hỗ trợ cập nhật thông báo dịch vụ.'
    );
  },

  async getNoticeDetail() {
    throw new ApiError(
      501,
      'Backend hiện chưa có API xem chi tiết thông báo dịch vụ.'
    );
  },

  // ==========================================
  // UTILITY NOTICES
  // ==========================================

  // GET /api/utilities/notices?feePeriodId=...
  async listNotices(params = {}) {
    const feePeriodId = mapPeriodId(params);

    if (!feePeriodId) {
      return {
        content: [],
        page: 0,
        size: params.size || 10,
        totalElements: 0,
        totalPages: 0,
      };
    }

    if (!isMockMode()) {
      const response = await request(
        `/utilities/notices${buildQueryString({ feePeriodId })}`
      );

      const rows = toArray(response);

      return {
        content: rows,
        page: 0,
        size: rows.length,
        totalElements: rows.length,
        totalPages: rows.length ? 1 : 0,
      };
    }

    await delay();

    const db = getMockDb();
    const rows = (db.serviceFeeNotices || []).filter(
      (item) =>
        Number(item.feePeriodId) === feePeriodId ||
        String(item.periodId) === String(feePeriodId)
    );

    return paginateList(
      rows,
      params.page || 0,
      params.size || 10
    );
  },

  // ==========================================
  // SERVICE CHARGES
  // ==========================================

  // GET /api/utilities/charges
  async listServiceFees(params = {}) {
    if (!isMockMode()) {
      const query = {
        feePeriodId: mapPeriodId(params),
        serviceTypeId: mapTypeId(params),
        status: params.status || undefined,
        q: params.keyword || params.q || undefined,
      };

      const response = await request(
        `/utilities/charges${buildQueryString(query)}`
      );

      const data = unwrap(response);
      const rows = toArray(data).map(mapCharge);

      return {
        content: rows,
        page: 0,
        size: rows.length,
        totalElements:
          Number(data?.totalElements ?? rows.length),
        totalPages:
          Number(data?.totalPages ?? (rows.length ? 1 : 0)),
      };
    }

    await delay();

    const db = getMockDb();
    const rows = (db.serviceFees || []).filter((item) => {
      const matchPeriod =
        !params.period ||
        item.period === params.period ||
        String(item.feePeriodId) === String(mapPeriodId(params));

      const matchType =
        !params.serviceType ||
        item.serviceType === params.serviceType ||
        String(item.serviceTypeId) === String(mapTypeId(params));

      const matchStatus =
        !params.status || item.status === params.status;

      const keyword = String(params.keyword || '').toLowerCase();

      const matchKeyword =
        !keyword ||
        String(item.apartmentCode || '').toLowerCase().includes(keyword) ||
        String(item.serviceName || '').toLowerCase().includes(keyword);

      return (
        matchPeriod &&
        matchType &&
        matchStatus &&
        matchKeyword
      );
    });

    return paginateList(
      rows,
      params.page || 0,
      params.size || 10
    );
  },

  // GET /api/utilities/charges — summary is derived from returned records.
  async getServiceFeeSummary(params = {}) {
    const result = await this.listServiceFees({
      ...params,
      page: 0,
      size: 1000,
    });

    const rows = result.content || [];

    const totalAmountDue = rows.reduce(
      (sum, item) => sum + Number(item.amountDue || 0),
      0
    );

    const totalAmountPaid = rows.reduce(
      (sum, item) => sum + Number(item.amountPaid || 0),
      0
    );

    const totalRemainingAmount = rows.reduce(
      (sum, item) => sum + Number(item.remainingAmount || 0),
      0
    );

    return {
      totalAmountDue,
      totalAmountPaid,
      totalRemainingAmount,
      collectionRate:
        totalAmountDue > 0
          ? Number(
              ((totalAmountPaid / totalAmountDue) * 100).toFixed(1)
            )
          : 0,
    };
  },

  // Alias cho trang cũ
  async getServiceFeeDetails(params = {}) {
    return this.listServiceFees(params);
  },

  // ==========================================
  // GENERATE SERVICE CHARGES
  // ==========================================

  // POST /api/utilities/charges
  async generateServiceFee(payload = {}) {
    const apartmentId = requireId(
      payload.apartmentId,
      'căn hộ'
    );

    const serviceTypeId = requireId(
      payload.serviceTypeId ?? payload.typeId,
      'loại dịch vụ'
    );

    const feePeriodId = requireId(
      payload.feePeriodId ?? payload.periodId,
      'kỳ thu'
    );

    if (!isMockMode()) {
      const query = {
        apartmentId,
        serviceTypeId,
        feePeriodId,
      };

      return unwrap(
        await request(
          `/utilities/charges${buildQueryString(query)}`,
          { method: 'POST' }
        )
      );
    }

    await delay();

    const db = getMockDb();
    db.serviceFees = db.serviceFees || [];

    const duplicated = db.serviceFees.some(
      (item) =>
        Number(item.apartmentId) === apartmentId &&
        Number(item.serviceTypeId) === serviceTypeId &&
        Number(item.feePeriodId) === feePeriodId
    );

    if (duplicated) {
      throw new ApiError(
        409,
        'Khoản phí dịch vụ cho căn hộ, loại dịch vụ và kỳ thu này đã tồn tại.'
      );
    }

    const created = {
      id: Date.now(),
      apartmentId,
      serviceTypeId,
      feePeriodId,
      amountDue: Number(payload.amountDue || 0),
      amountPaid: 0,
      remainingAmount: Number(payload.amountDue || 0),
      status: 'UNPAID',
    };

    db.serviceFees.unshift(created);
    saveMockDb(db);

    return created;
  },

  // POST /api/utilities/charges/generate?serviceTypeId=...&feePeriodId=...
  async generateServiceFees(payload = {}) {
    const serviceTypeId = requireId(
      payload.serviceTypeId ?? payload.typeId,
      'loại dịch vụ'
    );

    const feePeriodId = requireId(
      payload.feePeriodId ?? payload.periodId,
      'kỳ thu'
    );

    if (!isMockMode()) {
      const query = {
        serviceTypeId,
        feePeriodId,
      };

      return unwrap(
        await request(
          `/utilities/charges/generate${buildQueryString(query)}`,
          { method: 'POST' }
        )
      );
    }

    await delay();

    const db = getMockDb();
    const apartments = db.apartments || [];
    const created = [];

    for (const apartment of apartments) {
      const exists = (db.serviceFees || []).some(
        (item) =>
          Number(item.apartmentId) === Number(apartment.id) &&
          Number(item.serviceTypeId) === serviceTypeId &&
          Number(item.feePeriodId) === feePeriodId
      );

      if (!exists) {
        created.push({
          id: Date.now() + created.length,
          apartmentId: apartment.id,
          apartmentCode: apartment.code,
          serviceTypeId,
          feePeriodId,
          amountDue: 0,
          amountPaid: 0,
          remainingAmount: 0,
          status: 'UNPAID',
        });
      }
    }

    db.serviceFees = [
      ...created,
      ...(db.serviceFees || []),
    ];

    saveMockDb(db);

    return {
      createdCount: created.length,
      items: created,
    };
  },

  // Backend hiện không có API preview.
  async previewServiceFees() {
    throw new ApiError(
      501,
      'Backend hiện chưa hỗ trợ xem trước phí dịch vụ. Hãy dùng chức năng lập phí trực tiếp.'
    );
  },

  // ==========================================
  // PAYMENTS
  // ==========================================

  // POST /api/utilities/charges/{id}/payments?amount=...
  async payServiceFee(chargeId, amount) {
    const id = requireId(chargeId, 'khoản phí');
    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      throw new ApiError(400, 'Số tiền thanh toán phải lớn hơn 0.');
    }

    if (!isMockMode()) {
      return unwrap(
        await request(
          `/utilities/charges/${id}/payments${buildQueryString({
            amount: paymentAmount,
          })}`,
          { method: 'POST' }
        )
      );
    }

    await delay();

    const db = getMockDb();
    const index = (db.serviceFees || []).findIndex(
      (item) => Number(item.id) === id
    );

    if (index < 0) {
      throw new ApiError(404, 'Không tìm thấy khoản phí dịch vụ.');
    }

    const current = db.serviceFees[index];
    const remaining = Number(
      current.remainingAmount ??
      current.amountDue - (current.amountPaid || 0)
    );

    if (paymentAmount > remaining) {
      throw new ApiError(
        400,
        'Số tiền thanh toán vượt quá số tiền còn phải thu.'
      );
    }

    const amountPaid =
      Number(current.amountPaid || 0) + paymentAmount;

    const next = {
      ...current,
      amountPaid,
      remainingAmount: remaining - paymentAmount,
      status:
        remaining - paymentAmount <= 0
          ? 'PAID'
          : 'PARTIALLY_PAID',
    };

    db.serviceFees[index] = next;
    saveMockDb(db);

    return next;
  },
};
