import { ApiError, buildQueryString, isMockMode, paginateList, request } from './apiClient';
import { getStoredUser } from './authService';
import { getMockDb, saveMockDb } from './mockDatabase';
import { SERVICE_TYPE_LABELS } from '../utils/formatters';

const delay = (ms = 220) => new Promise((r) => setTimeout(r, ms));

export const serviceFeeService = {
  // UC30: GET /service-fee-notices
  async listNotices(params = {}) {
    if (!isMockMode()) {
      return request(`/service-fee-notices${buildQueryString(params)}`);
    }
    await delay();
    const db = getMockDb();
    const q = (params.keyword || '').trim().toLowerCase();
    const period = params.period || '';
    const serviceType = params.serviceType || '';

    const filtered = db.serviceFeeNotices.filter((n) => {
      const mQ =
        !q ||
        n.id.toLowerCase().includes(q) ||
        n.apartmentCode.toLowerCase().includes(q) ||
        n.serviceName.toLowerCase().includes(q);
      const mPeriod = !period || n.period === period;
      const mType = !serviceType || n.serviceType === serviceType;
      return mQ && mPeriod && mType;
    });

    return paginateList(filtered, params.page || 0, params.size || 10);
  },

  // UC30: GET /service-fee-notices/{noticeId}
  async getNoticeDetail(noticeId) {
    if (!isMockMode()) {
      return request(`/service-fee-notices/${noticeId}`);
    }
    await delay(120);
    const notice = getMockDb().serviceFeeNotices.find((n) => n.id === noticeId);
    if (!notice) throw new ApiError(404, 'Không tìm thấy thông báo phí dịch vụ.');
    return notice;
  },

  // UC30: POST /service-fee-notices
  async createNotice(payload) {
    if (!isMockMode()) {
      return request('/service-fee-notices', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    await delay();
    const db = getMockDb();
    let computedAmount = 0;

    if (payload.inputMode === 'METER') {
      const start = Number(payload.startIndex);
      const end = Number(payload.endIndex);
      const unitPrice = Number(payload.unitPrice);
      if (end < start) {
        throw new ApiError(400, 'Chỉ số cuối kỳ phải lớn hơn hoặc bằng chỉ số đầu kỳ.');
      }
      computedAmount = Math.max(0, (end - start) * unitPrice);
    } else {
      computedAmount = Number(payload.directAmount);
      if (computedAmount < 0) {
        throw new ApiError(400, 'Số tiền dịch vụ không được âm.');
      }
    }

    const newNotice = {
      id: `TB-${String(db.serviceFeeNotices.length + 1).padStart(3, '0')}`,
      apartmentCode: payload.apartmentCode,
      serviceType: payload.serviceType,
      serviceName: SERVICE_TYPE_LABELS[payload.serviceType] || payload.serviceName,
      period: payload.period,
      unit: payload.unit,
      inputMode: payload.inputMode,
      unitPrice: Number(payload.unitPrice || computedAmount),
      startIndex: payload.inputMode === 'METER' ? Number(payload.startIndex) : null,
      endIndex: payload.inputMode === 'METER' ? Number(payload.endIndex) : null,
      directAmount: payload.inputMode === 'DIRECT' ? Number(payload.directAmount) : null,
      computedAmount,
      note: payload.note || '',
      updatedBy: payload.updatedBy || getStoredUser()?.fullName || getStoredUser()?.username || 'Admin',
      updatedAt: new Date().toISOString(),
      periodLocked: false,
    };

    db.serviceFeeNotices.unshift(newNotice);
    saveMockDb(db);
    return newNotice;
  },

  // UC30: PATCH /service-fee-notices/{noticeId}
  async updateNotice(noticeId, payload) {
    if (!isMockMode()) {
      return request(`/service-fee-notices/${noticeId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    }
    await delay();
    const db = getMockDb();
    const idx = db.serviceFeeNotices.findIndex((n) => n.id === noticeId);
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy thông báo phí dịch vụ.');
    const cur = db.serviceFeeNotices[idx];
    if (cur.periodLocked) {
      throw new ApiError(409, 'Kỳ áp dụng đã khóa sổ, không thể chỉnh sửa trực tiếp thông báo.');
    }

    const inputMode = payload.inputMode || cur.inputMode;
    let computedAmount = cur.computedAmount;
    if (inputMode === 'METER') {
      const start = Number(payload.startIndex ?? cur.startIndex);
      const end = Number(payload.endIndex ?? cur.endIndex);
      const unitPrice = Number(payload.unitPrice ?? cur.unitPrice);
      if (end < start) {
        throw new ApiError(400, 'Chỉ số cuối kỳ phải lớn hơn hoặc bằng chỉ số đầu kỳ.');
      }
      computedAmount = (end - start) * unitPrice;
    } else {
      computedAmount = Number(payload.directAmount ?? cur.directAmount ?? 0);
    }

    const updated = {
      ...cur,
      ...payload,
      serviceName: SERVICE_TYPE_LABELS[payload.serviceType || cur.serviceType] || cur.serviceName,
      unitPrice: Number(payload.unitPrice ?? cur.unitPrice),
      startIndex: inputMode === 'METER' ? Number(payload.startIndex ?? cur.startIndex) : null,
      endIndex: inputMode === 'METER' ? Number(payload.endIndex ?? cur.endIndex) : null,
      directAmount: inputMode === 'DIRECT' ? Number(payload.directAmount ?? cur.directAmount) : null,
      computedAmount,
      updatedBy: payload.updatedBy || getStoredUser()?.fullName || getStoredUser()?.username || cur.updatedBy,
      updatedAt: new Date().toISOString(),
    };
    db.serviceFeeNotices[idx] = updated;
    saveMockDb(db);
    return updated;
  },

  // UC31: POST /service-fees/preview
  async previewServiceFees(payload) {
    if (!isMockMode()) {
      return request('/service-fees/preview', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    await delay(280);
    const db = getMockDb();
    const { period, serviceType = '', apartmentCode = '' } = payload;

    const matchingNotices = db.serviceFeeNotices.filter((n) => {
      const mP = n.period === period;
      const mT = !serviceType || n.serviceType === serviceType;
      const mA = !apartmentCode || n.apartmentCode === apartmentCode;
      return mP && mT && mA;
    });

    const items = matchingNotices.map((n) => {
      const usage = n.inputMode === 'METER' ? Math.max(0, (n.endIndex || 0) - (n.startIndex || 0)) : 1;
      const isDuplicate = db.serviceFees.some((sf) => sf.noticeId === n.id);
      return {
        noticeId: n.id,
        apartmentCode: n.apartmentCode,
        serviceType: n.serviceType,
        serviceName: n.serviceName,
        period: n.period,
        startIndex: n.startIndex,
        endIndex: n.endIndex,
        usage,
        unitPrice: n.unitPrice,
        amountDue: n.computedAmount,
        status: 'UNPAID',
        isDuplicate,
      };
    });

    const newItems = items.filter((i) => !i.isDuplicate);
    return {
      period,
      items,
      totalNew: newItems.length,
      totalAmount: newItems.reduce((s, i) => s + i.amountDue, 0),
    };
  },

  // UC31: POST /service-fees/generate
  async generateServiceFees(payload) {
    if (!isMockMode()) {
      return request('/service-fees/generate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    await delay(280);
    const preview = await this.previewServiceFees(payload);
    const db = getMockDb();
    const toCreate = preview.items
      .filter((i) => !i.isDuplicate)
      .map((i, idx) => ({
        id: `SF-${Date.now().toString().slice(-4)}${idx}`,
        noticeId: i.noticeId,
        apartmentCode: i.apartmentCode,
        serviceType: i.serviceType,
        serviceName: i.serviceName,
        period: i.period,
        startIndex: i.startIndex,
        endIndex: i.endIndex,
        usage: i.usage,
        unitPrice: i.unitPrice,
        amountDue: i.amountDue,
        amountPaid: 0,
        remainingAmount: i.amountDue,
        status: 'UNPAID',
      }));

    if (!toCreate.length) {
      throw new ApiError(409, 'Không có thông báo mới hoặc danh sách phí dịch vụ cho kỳ này đã được lập.');
    }

    db.serviceFees.unshift(...toCreate);
    saveMockDb(db);
    return { createdCount: toCreate.length, items: toCreate };
  },

  // UC31: GET /service-fees
  async listServiceFees(params = {}) {
    if (!isMockMode()) {
      return request(`/service-fees${buildQueryString(params)}`);
    }
    await delay();
    const db = getMockDb();
    const filtered = db.serviceFees.filter((sf) => {
      const mPeriod = !params.period || sf.period === params.period;
      const mType = !params.serviceType || sf.serviceType === params.serviceType;
      return mPeriod && mType;
    });
    return paginateList(filtered, params.page || 0, params.size || 10);
  },

  // UC32: GET /service-fees/summary
  async getServiceFeeSummary(params = {}) {
    if (!isMockMode()) {
      return request(`/service-fees/summary${buildQueryString(params)}`);
    }
    await delay(160);
    const db = getMockDb();
    const rows = db.serviceFees.filter((sf) => {
      const mPeriod = !params.period || sf.period === params.period;
      const mType = !params.serviceType || sf.serviceType === params.serviceType;
      return mPeriod && mType;
    });
    const totalDue = rows.reduce((s, r) => s + r.amountDue, 0);
    const totalPaid = rows.reduce((s, r) => s + r.amountPaid, 0);
    const totalRemaining = rows.reduce((s, r) => s + r.remainingAmount, 0);
    const collectionRate = totalDue > 0 ? Number(((totalPaid / totalDue) * 100).toFixed(1)) : 0;

    return {
      totalAmountDue: totalDue,
      totalAmountPaid: totalPaid,
      totalRemainingAmount: totalRemaining,
      collectionRate,
    };
  },

  // UC32: GET /service-fees/details
  async getServiceFeeDetails(params = {}) {
    if (!isMockMode()) {
      return request(`/service-fees/details${buildQueryString(params)}`);
    }
    await delay();
    const db = getMockDb();
    const q = (params.keyword || '').trim().toLowerCase();
    const filtered = db.serviceFees.filter((sf) => {
      const mPeriod = !params.period || sf.period === params.period;
      const mType = !params.serviceType || sf.serviceType === params.serviceType;
      const mStatus = !params.status || sf.status === params.status;
      const mQ = !q || sf.apartmentCode.toLowerCase().includes(q) || sf.serviceName.toLowerCase().includes(q);
      return mPeriod && mType && mStatus && mQ;
    });
    return paginateList(filtered, params.page || 0, params.size || 10);
  },
};
