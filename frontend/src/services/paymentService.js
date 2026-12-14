import { ApiError, buildQueryString, isMockMode, paginateList, request } from './apiClient';
import { formatAdminLabel, getStoredUser } from './authService';
import { getMockDb, saveMockDb } from './mockDatabase';

const delay = (ms = 220) => new Promise((r) => setTimeout(r, ms));

const unwrap = (value) => value?.data ?? value;
const mapReceivable = (r) => ({
  ...r,
  id: r.id,
  apartmentCode: r.apartmentCode,
  ownerName: r.ownerName || r.apartmentCode,
  feeName: r.feeTypeName,
  periodName: r.feePeriodName,
  amountDue: Number(r.amountDue || 0),
  amountPaid: Number(r.amountPaid || 0),
  remainingAmount: Number(r.outstanding ?? (Number(r.amountDue || 0) - Number(r.amountPaid || 0))),
  status: r.status,
});
const mapPayment = (p) => ({
  ...p,
  paymentCode: p.code,
  receiptCode: p.receiptNumber || '',
  confirmedBy: p.recordedBy || '',
  amountReceived: Number(p.amount || 0),
  paymentMethod: p.method,
  payerName: p.payerName || '',
  bankTransactionRef: p.bankTransactionRef || '',
  feeName: p.feeTypeName || '',
  periodName: p.feePeriodName || '',
  status: p.status === 'CONFIRMED' ? 'SUCCESS' : p.status,
});
const mapReceipt = (r) => ({
  ...r,
  receiptCode: r.receiptNumber,
  paymentCode: r.paymentCode,
  amountReceived: Number(r.amount || 0),
  paymentMethod: r.paymentMethod,
  payerName: r.payerName || '',
  bankTransactionRef: r.bankTransactionRef || '',
  feeName: r.feeTypeName,
  periodName: r.feePeriodName,
  confirmedBy: r.recordedBy,
});


export const paymentService = {
  // UC24: GET /apartment-fees
  async searchApartmentFees(params = {}) {
    if (!isMockMode()) {
      const raw = unwrap(await request(`/receivables${buildQueryString({ status: params.status })}`)) || [];
      const qApt = (params.apartmentCode || '').toLowerCase();
      const qOwner = (params.ownerName || '').toLowerCase();
      const qFee = (params.feeName || '').toLowerCase();
      const qPeriod = (params.periodName || '').toLowerCase();
      const filtered = raw.map(mapReceivable).filter((r) =>
        (!qApt || r.apartmentCode?.toLowerCase().includes(qApt)) &&
        (!qOwner || r.ownerName?.toLowerCase().includes(qOwner)) &&
        (!qFee || r.feeName?.toLowerCase().includes(qFee)) &&
        (!qPeriod || r.periodName?.toLowerCase().includes(qPeriod))
      );
      return paginateList(filtered, params.page || 0, params.size || 100);
    }
    await delay();
    const db = getMockDb();
    const aptQ = (params.apartmentCode || '').trim().toLowerCase();
    const ownerQ = (params.ownerName || '').trim().toLowerCase();
    const period = params.periodName || '';
    const feeQ = (params.feeName || '').trim().toLowerCase();
    const status = params.status || '';

    const filtered = db.apartmentFees.filter((af) => {
      const mApt = !aptQ || af.apartmentCode.toLowerCase().includes(aptQ);
      const mOwner = !ownerQ || af.ownerName.toLowerCase().includes(ownerQ);
      const mPeriod = !period || af.periodName === period;
      const mFee = !feeQ || af.feeName.toLowerCase().includes(feeQ);
      const mStatus = !status || af.status === status;
      return mApt && mOwner && mPeriod && mFee && mStatus;
    });

    return paginateList(filtered, params.page || 0, params.size || 20);
  },

  // UC24: GET /apartment-fees/{apartmentFeeId}
  async getApartmentFeeDetail(apartmentFeeId) {
    if (!isMockMode()) {
      return mapReceivable(unwrap(await request(`/receivables/${apartmentFeeId}`)));
    }
    await delay(120);
    const fee = getMockDb().apartmentFees.find((af) => af.id === apartmentFeeId);
    if (!fee) throw new ApiError(404, 'Không tìm thấy khoản phí căn hộ.');
    return fee;
  },

  // UC24: POST /apartment-fees/{apartmentFeeId}/payments
  async recordPayment(apartmentFeeId, payload) {
    if (!isMockMode()) {
      const response = unwrap(await request('/payments', {
        method: 'POST',
        body: JSON.stringify({
          receivableId: Number(apartmentFeeId),
          amount: Number(payload.amountReceived),
          paymentDate: String(payload.paymentDate || new Date().toISOString()).slice(0, 10),
          method: payload.paymentMethod,
          note: payload.note?.trim() || null,
          payerName: payload.payerName?.trim() || null,
          bankTransactionRef: payload.paymentMethod === 'BANK_TRANSFER' ? payload.bankTransactionRef?.trim() || null : null,
        }),
      }));
      return { payment: mapPayment(response), receivable: await this.getApartmentFeeDetail(apartmentFeeId) };
    }
    await delay(280);
    const db = getMockDb();
    const idx = db.apartmentFees.findIndex((af) => af.id === apartmentFeeId);
    if (idx === -1) throw new ApiError(404, 'Không tìm thấy khoản phí cần thanh toán.');

    const target = db.apartmentFees[idx];
    const amount = Number(payload.amountReceived);
    if (!amount || amount <= 0) {
      throw new ApiError(400, 'Số tiền thực nhận phải lớn hơn 0.');
    }
    if (amount > target.remainingAmount) {
      throw new ApiError(422, 'Số tiền thực nhận không được vượt quá số tiền còn thiếu.');
    }
    if (payload.paymentMethod === 'BANK_TRANSFER' && !payload.bankTransactionRef?.trim()) {
      throw new ApiError(400, 'Vui lòng nhập mã giao dịch ngân hàng cho thanh toán chuyển khoản.');
    }

    const newAmountPaid = target.amountPaid + amount;
    const newRemaining = target.amountDue - newAmountPaid;
    const newStatus = newRemaining <= 0 ? 'PAID' : newAmountPaid > 0 ? 'PARTIALLY_PAID' : 'UNPAID';

    db.apartmentFees[idx] = {
      ...target,
      amountPaid: newAmountPaid,
      remainingAmount: Math.max(0, newRemaining),
      status: newStatus,
    };

    const suffix = String(Math.floor(100 + Math.random() * 899));
    const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const newPayment = {
      id: `PAY-${Date.now().toString().slice(-5)}`,
      paymentCode: `TT-${dateStamp}-${suffix}`,
      receiptCode: `BL-${dateStamp}-${suffix}`,
      apartmentFeeId: target.id,
      apartmentCode: target.apartmentCode,
      residentName: target.ownerName,
      payerName: payload.payerName,
      feeName: target.feeName,
      periodName: target.periodName,
      amountReceived: amount,
      paymentMethod: payload.paymentMethod,
      bankTransactionRef: payload.paymentMethod === 'BANK_TRANSFER' ? payload.bankTransactionRef.trim() : '',
      paymentDate: payload.paymentDate || new Date().toISOString(),
      confirmedBy: payload.confirmedBy || formatAdminLabel(getStoredUser()),
      note: payload.note || '',
      status: 'SUCCESS',
    };

    db.payments.unshift(newPayment);
    saveMockDb(db);

    return {
      apartmentFee: db.apartmentFees[idx],
      payment: newPayment,
      receipt: newPayment,
    };
  },

  // UC25: GET /payments
  async listPayments(params = {}) {
    if (!isMockMode()) {
      const raw = unwrap(await request('/payments')) || [];
      const filtered = raw.map(mapPayment).filter((p) => {
        const text = `${p.payerName} ${p.code || p.paymentCode} ${p.recordedBy || ''}`.toLowerCase();
        const date = String(p.paymentDate || '').slice(0, 10);
        return (!params.apartmentCode || p.apartmentCode?.toLowerCase().includes(params.apartmentCode.toLowerCase())) &&
          (!params.residentName || text.includes(params.residentName.toLowerCase())) &&
          (!params.feeName || p.feeName?.toLowerCase().includes(params.feeName.toLowerCase())) &&
          (!params.periodName || p.periodName?.toLowerCase().includes(params.periodName.toLowerCase())) &&
          (!params.paymentMethod || p.paymentMethod === params.paymentMethod) &&
          (!params.paymentDate || date === params.paymentDate) &&
          (!params.fromDate || date >= params.fromDate) && (!params.toDate || date <= params.toDate) &&
          (!params.status || p.status === params.status || (params.status === 'CONFIRMED' && p.status === 'SUCCESS'));
      });
      return paginateList(filtered, params.page || 0, params.size || 10);
    }
    await delay();
    const db = getMockDb();
    const aptQ = (params.apartmentCode || '').trim().toLowerCase();
    const residentQ = (params.residentName || '').trim().toLowerCase();
    const feeQ = (params.feeName || '').trim().toLowerCase();
    const period = params.periodName || '';
    const method = params.paymentMethod || '';
    const paymentDate = params.paymentDate || '';
    const fromDate = params.fromDate || '';
    const toDate = params.toDate || '';
    const status = params.status || '';

    const filtered = db.payments.filter((p) => {
      const mApt = !aptQ || p.apartmentCode.toLowerCase().includes(aptQ);
      const mRes =
        !residentQ ||
        p.residentName.toLowerCase().includes(residentQ) ||
        p.payerName.toLowerCase().includes(residentQ) ||
        p.paymentCode.toLowerCase().includes(residentQ);
      const mFee = !feeQ || p.feeName.toLowerCase().includes(feeQ);
      const mPeriod = !period || p.periodName === period;
      const mMethod = !method || p.paymentMethod === method;
      const mStatus = !status || p.status === status;
      const dateOnly = p.paymentDate.slice(0, 10);
      const mExactDate = !paymentDate || dateOnly === paymentDate;
      const mFrom = !fromDate || dateOnly >= fromDate;
      const mTo = !toDate || dateOnly <= toDate;
      return mApt && mRes && mFee && mPeriod && mMethod && mStatus && mExactDate && mFrom && mTo;
    });

    return paginateList(filtered, params.page || 0, params.size || 10);
  },

  // UC25: GET /payments/{paymentId}
  async getPaymentDetail(paymentId) {
    if (!isMockMode()) {
      return mapPayment(unwrap(await request(`/payments/${paymentId}`)));
    }
    await delay(140);
    const payment = getMockDb().payments.find((p) => p.id === paymentId);
    if (!payment) throw new ApiError(404, 'Không tìm thấy giao dịch thanh toán.');
    return payment;
  },

  // UC24 & UC25: GET /payments/{paymentId}/receipt
  async getReceipt(paymentId) {
    if (!isMockMode()) {
      return mapReceipt(unwrap(await request(`/receipts/${paymentId}`)));
    }
    await delay(120);
    const payment = getMockDb().payments.find((p) => p.id === paymentId);
    if (!payment) throw new ApiError(404, 'Không tìm thấy biên lai.');
    return payment;
  },
};
