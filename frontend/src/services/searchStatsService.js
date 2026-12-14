import { ApiError, buildQueryString, isMockMode, request } from './apiClient';
import { getMockDb } from './mockDatabase';

const delay = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms));

const liveParams = (params = {}) => ({
  fromDate: params.fromDate || undefined,
  toDate: params.toDate || undefined,
  period: params.period || undefined,
  categoryType: params.categoryType || undefined,
  status: params.status || undefined,
});

export const searchStatsService = {
  async globalSearch(params = {}) {
    if (!isMockMode()) {
      const response = await request(`/search${buildQueryString(params)}`);
      // API luôn được chuẩn hóa thành các mảng để một nhóm thiếu/null dữ liệu
      // không làm trang tra cứu lỗi khi đọc .length hoặc .map().
      return {
        apartments: Array.isArray(response?.apartments) ? response.apartments : [],
        residents: Array.isArray(response?.residents) ? response.residents : [],
        fees: Array.isArray(response?.fees) ? response.fees : [],
        payments: Array.isArray(response?.payments) ? response.payments : [],
        vehicles: Array.isArray(response?.vehicles) ? response.vehicles : [],
        serviceFees: Array.isArray(response?.serviceFees) ? response.serviceFees : [],
      };
    }
    await delay();
    const db = getMockDb();
    const q = (params.keyword || '').trim().toLowerCase();
    const categories = params.categories?.length ? params.categories : ['APARTMENTS', 'RESIDENTS', 'FEES', 'PAYMENTS'];
    const match = (value) => !q || String(value ?? '').toLowerCase().includes(q);
    return {
      apartments: categories.includes('APARTMENTS') ? db.apartments.filter((a) => match(a.code) || match(a.ownerName) || match(a.type)) : [],
      residents: categories.includes('RESIDENTS') ? db.residents.filter((r) => match(r.fullName) || match(r.phone) || match(r.apartmentCode) || match(r.cccd)) : [],
      fees: categories.includes('FEES') ? db.fees.filter((f) => match(f.id) || match(f.name) || match(f.category)) : [],
      payments: categories.includes('PAYMENTS') ? db.payments.filter((p) => match(p.paymentCode) || match(p.receiptCode) || match(p.apartmentCode) || match(p.payerName)) : [],
      vehicles: [],
      serviceFees: [],
    };
  },

  async getFeeCollectionOverview(params = {}) {
    if (!isMockMode()) {
      // Dùng endpoint dashboard chuyên biệt; response của endpoint này đã
      // có đúng các field mà FeeStatisticsPage đang sử dụng.
      const raw = await request(`/statistics/fee-collection/overview${buildQueryString(liveParams(params))}`);
      return {
        totalAmountDue: raw?.totalAmountDue ?? 0,
        totalAmountPaid: raw?.totalAmountPaid ?? 0,
        totalRemainingAmount: raw?.totalRemainingAmount ?? 0,
        collectionRate: raw?.collectionRate ?? 0,
        completedApartments: raw?.completedApartments ?? 0,
        indebtedApartments: raw?.indebtedApartments ?? 0,
      };
    }
    await delay();
    const db = getMockDb();
    const items = filterAllChargeItems(db, params);
    const due = items.reduce((sum, item) => sum + item.amountDue, 0);
    const paid = items.reduce((sum, item) => sum + item.amountPaid, 0);
    const apt = {};
    items.forEach((item) => { apt[item.apartmentCode] = (apt[item.apartmentCode] || 0) + item.remainingAmount; });
    const values = Object.values(apt);
    return { totalAmountDue: due, totalAmountPaid: paid, totalRemainingAmount: Math.max(0, due - paid), collectionRate: due ? Number((paid / due * 100).toFixed(2)) : 0, completedApartments: values.filter((v) => v === 0).length, indebtedApartments: values.filter((v) => v > 0).length };
  },

  async getFeeCollectionByPeriod(params = {}) {
    if (!isMockMode()) {
      const rows = await request(`/statistics/fee-collection/by-period${buildQueryString(liveParams(params))}`);
      return Array.isArray(rows) ? rows : [];
    }
    await delay();
    const items = filterAllChargeItems(getMockDb(), params);
    const groups = new Map();
    items.forEach((item) => {
      const row = groups.get(item.period) || { period: item.period, amountDue: 0, amountPaid: 0 };
      row.amountDue += item.amountDue; row.amountPaid += item.amountPaid; groups.set(item.period, row);
    });
    return [...groups.values()];
  },

  async getFeeCollectionByType(params = {}) {
    if (!isMockMode()) {
      const rows = await request(`/statistics/fee-collection/by-type${buildQueryString(liveParams(params))}`);
      return Array.isArray(rows) ? rows.map((row) => ({
        name: row.name,
        count: row.count ?? 0,
        due: row.due ?? 0,
        paid: row.paid ?? 0,
        remaining: row.remaining ?? 0,
        rate: row.rate ?? 0,
      })) : [];
    }
    await delay();
    const items = filterAllChargeItems(getMockDb(), params);
    const groups = new Map();
    items.forEach((item) => {
      const name = item.categoryKey === 'PARKING' ? 'Phí gửi xe hàng tháng' : item.categoryKey === 'SERVICE' ? 'Phí dịch vụ' : 'Phí quản lý & cố định';
      const row = groups.get(name) || { name, count: 0, due: 0, paid: 0 };
      row.count++; row.due += item.amountDue; row.paid += item.amountPaid; groups.set(name, row);
    });
    return [...groups.values()].map((row) => ({ ...row, remaining: Math.max(0, row.due - row.paid), rate: row.due ? Number((row.paid / row.due * 100).toFixed(1)) : 0 }));
  },

  async getFeeCollectionByStatus(params = {}) {
    if (!isMockMode()) {
      const raw = await request(`/statistics/fee-collection/by-status${buildQueryString(liveParams(params))}`);
      return {
        total: raw?.total ?? 0,
        paid: raw?.paid ?? 0,
        partiallyPaid: raw?.partiallyPaid ?? 0,
        unpaid: raw?.unpaid ?? 0,
        paidPercent: raw?.paidPercent ?? 0,
        partiallyPaidPercent: raw?.partiallyPaidPercent ?? 0,
        unpaidPercent: raw?.unpaidPercent ?? 0,
      };
    }
    await delay();
    const items = filterAllChargeItems(getMockDb(), params);
    const paid = items.filter((i) => i.status === 'PAID').length;
    const partiallyPaid = items.filter((i) => i.status === 'PARTIALLY_PAID').length;
    const unpaid = items.filter((i) => i.status === 'UNPAID').length;
    const total = items.length;
    return { total, paid, partiallyPaid, unpaid, paidPercent: total ? Number((paid / total * 100).toFixed(1)) : 0, partiallyPaidPercent: total ? Number((partiallyPaid / total * 100).toFixed(1)) : 0, unpaidPercent: total ? Number((unpaid / total * 100).toFixed(1)) : 0 };
  },

  async getContributionsOverview(params = {}) {
    if (!isMockMode()) return request(`/contributions/campaigns/overview${buildQueryString({ keyword: params.keyword || undefined, status: params.status || undefined, fromDate: params.fromDate || undefined, toDate: params.toDate || undefined })}`);
    await delay();
    const programs = filterPrograms(getMockDb().contributionPrograms, params);
    return { totalPrograms: programs.length, totalTargetAmount: programs.reduce((s, p) => s + p.targetAmount, 0), totalReceivedAmount: programs.reduce((s, p) => s + p.receivedAmount, 0), totalContributionCount: programs.reduce((s, p) => s + p.contributionCount, 0) };
  },

  async getContributionPrograms(params = {}) {
    if (!isMockMode()) {
      const rows = await request(`/contributions/campaigns${buildQueryString({ keyword: params.keyword || undefined, status: params.status || undefined, fromDate: params.fromDate || undefined, toDate: params.toDate || undefined })}`);
      return (rows || []).map((p) => ({ ...p, targetAmount: p.targetAmount ?? p.suggestedAmount ?? 0, receivedAmount: p.receivedAmount ?? 0, contributionCount: p.contributionCount ?? 0 }));
    }
    await delay();
    return filterPrograms(getMockDb().contributionPrograms, params);
  },

  async getContributionApartments() {
    if (isMockMode()) {
      throw new ApiError(400, 'Chức năng ghi nhận đóng góp cần sử dụng chế độ API thật (live).');
    }
    const all = [];
    let page = 0;
    let last = false;
    while (!last) {
      const response = await request(`/apartments?page=${page}&size=100&status=ACTIVE`);
      const data = response && typeof response === 'object' && 'data' in response
        ? response.data : response;
      if (!Array.isArray(data?.content)) {
        throw new ApiError(502, 'Dữ liệu danh sách căn hộ từ máy chủ không đúng định dạng.');
      }
      all.push(...data.content);
      last = data.last ?? (page + 1 >= (data.totalPages || 1));
      page += 1;
    }
    return all;
  },

  async createContributionCampaign(payload) {
    if (isMockMode()) {
      throw new ApiError(400, 'Chức năng tạo chương trình cần sử dụng chế độ API thật (live).');
    }
    return request('/contributions/campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateContributionCampaign(campaignId, payload) {
    if (isMockMode()) {
      throw new ApiError(400, 'Chức năng chỉnh sửa chương trình cần sử dụng chế độ API thật (live).');
    }
    return request(`/contributions/campaigns/${campaignId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async createContribution(payload) {
    if (isMockMode()) {
      throw new ApiError(400, 'Chức năng ghi nhận đóng góp cần sử dụng chế độ API thật (live).');
    }
    return request('/contributions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getContributionProgramDetail(programId) {
    if (!isMockMode()) return request(`/contributions/campaigns/${programId}`);
    await delay();
    const db = getMockDb();
    const program = db.contributionPrograms.find((p) => p.id === programId);
    if (!program) throw new ApiError(404, 'Không tìm thấy chương trình đóng góp.');
    return { program, records: db.contributionRecords.filter((r) => r.programId === programId) };
  },
};

function filterAllChargeItems(db, params = {}) {
  const combined = [
    ...db.apartmentFees.map((af) => ({ ...af, period: af.periodName, categoryKey: 'MANAGEMENT' })),
    ...db.parkingFees.map((pf) => ({ ...pf, categoryKey: 'PARKING' })),
    ...db.serviceFees.map((sf) => ({ ...sf, categoryKey: 'SERVICE' })),
  ];
  return combined.filter((item) => (!params.period || item.period === params.period)
    && (!params.categoryType || item.categoryKey === params.categoryType)
    && (!params.status || item.status === params.status));
}
function filterPrograms(programs, params = {}) {
  const q = (params.keyword || '').trim().toLowerCase();
  return programs.filter((p) => (!q || p.id.toLowerCase().includes(q) || p.name.toLowerCase().includes(q))
    && (!params.status || p.status === params.status)
    && (!params.fromDate || p.startDate >= params.fromDate)
    && (!params.toDate || p.endDate <= params.toDate));
}
