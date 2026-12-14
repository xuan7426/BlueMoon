import { ApiError, buildQueryString, isMockMode, paginateList, request } from './apiClient';
import { getMockDb, saveMockDb } from './mockDatabase';

const unwrap = (response) => {
  if (response && typeof response === 'object' && 'success' in response && 'data' in response) {
    if (!response.success) throw new ApiError(400, response.message || 'Yêu cầu không thành công.', response.errors);
    return response.data;
  }
  return response;
};
const toArray = (response) => {
  const data = unwrap(response);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.content)) return data.content;
  return [];
};
const toId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : undefined;
};
const requireId = (value, label) => {
  const id = toId(value);
  if (!id) throw new ApiError(400, `Vui lòng chọn ${label} hợp lệ.`);
  return id;
};
const mapType = (item = {}) => ({
  ...item,
  id: item.id,
  code: item.code || '',
  name: item.name || '',
  unit: item.unit || '',
  unitPrice: Number(item.unitPrice || 0),
  calculationMethod: item.calculation || item.calculationMethod || 'FIXED',
  status: item.status || (item.active === false ? 'INACTIVE' : 'ACTIVE'),
  active: (item.status || (item.active === false ? 'INACTIVE' : 'ACTIVE')) === 'ACTIVE',
});
const mapReading = (item = {}) => ({
  ...item,
  apartmentCode: item.apartmentCode || '',
  serviceName: item.serviceName || '',
  period: item.periodName || '',
  startIndex: item.startValue ?? null,
  endIndex: item.endValue ?? null,
  usage: Number(item.consumption || 0),
  unitPrice: Number(item.unitPrice || 0),
  computedAmount: Number(item.estimatedAmount || 0),
});
const mapCharge = (item = {}) => ({
  ...item,
  apartmentCode: item.apartmentCode || item.apartment?.code || '',
  serviceName: item.serviceName || item.serviceType?.name || '',
  period: item.periodName || item.period || '',
  startIndex: item.startValue ?? null,
  endIndex: item.endValue ?? null,
  usage: Number(item.consumption || 0),
  amountDue: Number(item.amountDue || 0),
  amountPaid: Number(item.amountPaid || 0),
  remainingAmount: Number(item.remainingAmount ?? item.outstanding ?? (Number(item.amountDue || 0) - Number(item.amountPaid || 0))),
  status: item.status || 'UNPAID',
});

export const serviceFeeService = {
  async listServiceTypes() {
    if (!isMockMode()) return toArray(await request('/utilities/types')).map(mapType);
    const db = getMockDb();
    return (db.serviceTypes || []).map(mapType);
  },

  async createServiceType(payload = {}) {
    const body = {
      code: String(payload.code || '').trim().toUpperCase(),
      name: String(payload.name || '').trim(),
      unit: String(payload.unit || '').trim(),
      calculation: payload.calculation,
      unitPrice: Number(payload.unitPrice),
    };
    if (!body.code || !body.name || !body.unit || !['METERED', 'FIXED'].includes(body.calculation) || !Number.isFinite(body.unitPrice) || body.unitPrice < 0) {
      throw new ApiError(400, 'Vui lòng nhập đầy đủ thông tin loại dịch vụ và đơn giá hợp lệ.');
    }
    if (!isMockMode()) return unwrap(await request('/utilities/types', { method: 'POST', body: JSON.stringify(body) }));
    const db = getMockDb();
    db.serviceTypes = db.serviceTypes || [];
    if (db.serviceTypes.some((x) => String(x.code).toUpperCase() === body.code)) throw new ApiError(409, 'Mã dịch vụ đã tồn tại.');
    const saved = { id: Date.now(), ...body, status: 'ACTIVE', active: true };
    db.serviceTypes.push(saved); saveMockDb(db); return mapType(saved);
  },

  async updateServiceType(id, payload = {}) {
    const serviceTypeId = requireId(id, 'loại dịch vụ');
    const body = {
      code: String(payload.code || '').trim().toUpperCase(),
      name: String(payload.name || '').trim(),
      unit: String(payload.unit || '').trim(),
      calculation: payload.calculation,
      unitPrice: Number(payload.unitPrice),
      status: payload.status,
    };
    if (!body.code || !body.name || !body.unit || !['METERED', 'FIXED'].includes(body.calculation) || !['ACTIVE', 'INACTIVE'].includes(body.status) || !Number.isFinite(body.unitPrice) || body.unitPrice < 0) {
      throw new ApiError(400, 'Vui lòng kiểm tra thông tin và đơn giá loại dịch vụ.');
    }
    if (!isMockMode()) return unwrap(await request(`/utilities/types/${serviceTypeId}`, { method: 'PUT', body: JSON.stringify(body) }));
    const db = getMockDb(); const row = (db.serviceTypes || []).find((x) => Number(x.id) === serviceTypeId);
    if (!row) throw new ApiError(404, 'Không tìm thấy loại dịch vụ.');
    if (db.serviceTypes.some((x) => Number(x.id) !== serviceTypeId && String(x.code).toUpperCase() === body.code)) throw new ApiError(409, 'Mã dịch vụ đã tồn tại.');
    Object.assign(row, body, { active: body.status === 'ACTIVE' }); saveMockDb(db); return mapType(row);
  },

  async createReading(payload = {}) {
    const body = {
      apartmentId: requireId(payload.apartmentId, 'căn hộ'),
      serviceTypeId: requireId(payload.serviceTypeId, 'loại dịch vụ'),
      feePeriodId: requireId(payload.feePeriodId, 'kỳ thu'),
      startValue: payload.startValue === '' || payload.startValue == null ? null : Number(payload.startValue),
      endValue: payload.endValue === '' || payload.endValue == null ? null : Number(payload.endValue),
      note: String(payload.note || '').trim() || null,
    };
    if ((body.startValue != null && (!Number.isFinite(body.startValue) || body.startValue < 0)) ||
        (body.endValue != null && (!Number.isFinite(body.endValue) || body.endValue < 0)) ||
        (body.startValue != null && body.endValue != null && body.endValue < body.startValue)) {
      throw new ApiError(400, 'Chỉ số cuối kỳ phải lớn hơn hoặc bằng chỉ số đầu kỳ.');
    }
    if (!isMockMode()) return unwrap(await request('/utilities/readings', { method: 'POST', body: JSON.stringify(body) }));
    const db = getMockDb();
    db.utilityReadings = db.utilityReadings || [];
    const existing = db.utilityReadings.findIndex((x) => Number(x.apartmentId) === body.apartmentId && Number(x.serviceTypeId) === body.serviceTypeId && Number(x.feePeriodId) === body.feePeriodId);
    const saved = { id: existing >= 0 ? db.utilityReadings[existing].id : Date.now(), ...body, consumption: body.startValue == null ? 1 : body.endValue - body.startValue };
    if (existing >= 0) db.utilityReadings[existing] = saved; else db.utilityReadings.unshift(saved);
    saveMockDb(db);
    return saved;
  },

  async listReadings(params = {}) {
    const feePeriodId = requireId(params.feePeriodId, 'kỳ thu');
    if (!isMockMode()) {
      const rows = toArray(await request(`/utilities/readings${buildQueryString({ feePeriodId, serviceTypeId: toId(params.serviceTypeId), q: params.keyword || undefined })}`));
      return paginateList(rows.map(mapReading), params.page || 0, params.size || 10);
    }
    const db = getMockDb();
    const rows = (db.utilityReadings || []).filter((x) => Number(x.feePeriodId) === feePeriodId && (!params.serviceTypeId || Number(x.serviceTypeId) === Number(params.serviceTypeId)));
    return paginateList(rows.map(mapReading), params.page || 0, params.size || 10);
  },

  async listServiceFees(params = {}) {
    if (!isMockMode()) {
      const data = unwrap(await request(`/utilities/charges${buildQueryString({ feePeriodId: toId(params.feePeriodId), serviceTypeId: toId(params.serviceTypeId), status: params.status || undefined, q: params.keyword || undefined })}`));
      const rows = (data?.items || []).map(mapCharge);
      return paginateList(rows, params.page || 0, params.size || 10, Number(data?.totalElements ?? rows.length));
    }
    const db = getMockDb();
    const rows = (db.serviceFees || []).filter((x) =>
      (!params.feePeriodId || Number(x.feePeriodId) === Number(params.feePeriodId)) &&
      (!params.serviceTypeId || Number(x.serviceTypeId) === Number(params.serviceTypeId)) &&
      (!params.status || x.status === params.status) &&
      (!params.keyword || `${x.apartmentCode || ''} ${x.serviceName || ''}`.toLowerCase().includes(params.keyword.toLowerCase()))
    );
    return paginateList(rows.map(mapCharge), params.page || 0, params.size || 10);
  },

  async getServiceFeeSummary(params = {}) {
    if (!isMockMode()) {
      const data = unwrap(await request(`/utilities/charges${buildQueryString({ feePeriodId: toId(params.feePeriodId), serviceTypeId: toId(params.serviceTypeId), status: params.status || undefined, q: params.keyword || undefined })}`));
      return {
        totalAmountDue: Number(data?.totalDue || 0),
        totalAmountPaid: Number(data?.totalPaid || 0),
        totalRemainingAmount: Number(data?.totalOutstanding || 0),
        collectionRate: Number(data?.collectionRate || 0),
      };
    }
    const rows = (await this.listServiceFees({ ...params, page: 0, size: 10000 })).content;
    const totalAmountDue = rows.reduce((s, x) => s + x.amountDue, 0);
    const totalAmountPaid = rows.reduce((s, x) => s + x.amountPaid, 0);
    const totalRemainingAmount = rows.reduce((s, x) => s + x.remainingAmount, 0);
    return { totalAmountDue, totalAmountPaid, totalRemainingAmount, collectionRate: totalAmountDue ? Number((totalAmountPaid / totalAmountDue * 100).toFixed(1)) : 0 };
  },

  async previewServiceFees(payload = {}) {
    const serviceTypeId = requireId(payload.serviceTypeId, 'loại dịch vụ');
    const feePeriodId = requireId(payload.feePeriodId, 'kỳ thu');
    if (!isMockMode()) return unwrap(await request(`/utilities/charges/preview${buildQueryString({ serviceTypeId, feePeriodId })}`));
    const readings = (await this.listReadings({ feePeriodId, serviceTypeId, page: 0, size: 10000 })).content;
    const existing = (await this.listServiceFees({ feePeriodId, serviceTypeId, page: 0, size: 10000 })).content;
    const existingCodes = new Set(existing.map((x) => x.apartmentCode));
    const items = readings.filter((x) => !existingCodes.has(x.apartmentCode)).map((x) => ({ ...x, amountDue: x.computedAmount }));
    return { items, createdCount: items.length, skippedCount: readings.length - items.length, totalAmount: items.reduce((s, x) => s + x.amountDue, 0) };
  },

  async generateServiceFees(payload = {}) {
    const serviceTypeId = requireId(payload.serviceTypeId, 'loại dịch vụ');
    const feePeriodId = requireId(payload.feePeriodId, 'kỳ thu');
    if (!isMockMode()) return unwrap(await request(`/utilities/charges/generate${buildQueryString({ serviceTypeId, feePeriodId })}`, { method: 'POST' }));
    const preview = await this.previewServiceFees({ serviceTypeId, feePeriodId });
    const db = getMockDb();
    db.serviceFees = db.serviceFees || [];
    const items = preview.items.map((x, i) => ({ id: Date.now() + i, ...x, amountPaid: 0, remainingAmount: x.amountDue, status: 'UNPAID' }));
    db.serviceFees.unshift(...items);
    saveMockDb(db);
    return { created: items.length, createdCount: items.length, skipped: preview.skippedCount };
  },

  async payServiceFee(chargeId, amount) {
    const id = requireId(chargeId, 'khoản phí');
    const paymentAmount = Number(amount);
    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) throw new ApiError(400, 'Số tiền thanh toán phải lớn hơn 0.');
    if (!isMockMode()) return unwrap(await request(`/utilities/charges/${id}/payments${buildQueryString({ amount: paymentAmount })}`, { method: 'POST' }));
    const db = getMockDb();
    const row = (db.serviceFees || []).find((x) => Number(x.id) === id);
    if (!row) throw new ApiError(404, 'Không tìm thấy khoản phí dịch vụ.');
    if (paymentAmount > row.amountDue - row.amountPaid) throw new ApiError(400, 'Số tiền thanh toán vượt số tiền còn thiếu.');
    row.amountPaid += paymentAmount;
    row.remainingAmount = row.amountDue - row.amountPaid;
    row.status = row.remainingAmount === 0 ? 'PAID' : 'PARTIALLY_PAID';
    saveMockDb(db);
    return row;
  },
};
