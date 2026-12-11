import { ApiError, buildQueryString, isMockMode, paginateList, request } from './apiClient';
import { formatAdminLabel, getStoredUser } from './authService';
import { getMockDb, saveMockDb } from './mockDatabase';

const delay = (ms = 220) => new Promise((r) => setTimeout(r, ms));

export const paymentService = {
  // UC24: GET /apartment-fees
  async searchApartmentFees(params = {}) {
    if (!isMockMode()) {
      return request(`/apartment-fees${buildQueryString(params)}`);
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
      return request(`/apartment-fees/${apartmentFeeId}`);
    }
    await delay(120);
    const fee = getMockDb().apartmentFees.find((af) => af.id === apartmentFeeId);
    if (!fee) throw new ApiError(404, 'Không tìm thấy khoản phí căn hộ.');
    return fee;
  },

  // UC24: POST /apartment-fees/{apartmentFeeId}/payments
  async recordPayment(apartmentFeeId, payload) {
    if (!isMockMode()) {
      return request(`/apartment-fees/${apartmentFeeId}/payments`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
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
      return request(`/payments${buildQueryString(params)}`);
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
      return request(`/payments/${paymentId}`);
    }
    await delay(140);
    const payment = getMockDb().payments.find((p) => p.id === paymentId);
    if (!payment) throw new ApiError(404, 'Không tìm thấy giao dịch thanh toán.');
    return payment;
  },

  // UC24 & UC25: GET /payments/{paymentId}/receipt
  async getReceipt(paymentId) {
    if (!isMockMode()) {
      return request(`/payments/${paymentId}/receipt`);
    }
    await delay(120);
    const payment = getMockDb().payments.find((p) => p.id === paymentId);
    if (!payment) throw new ApiError(404, 'Không tìm thấy biên lai.');
    return payment;
  },
};
